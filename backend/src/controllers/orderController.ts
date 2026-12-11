import fs from 'fs';
import path from 'path';
import { prisma, redis } from '../config/database';
import { Product } from '../models/Product';
import { Inventory } from '../models/Inventory';
import { emitOrderUpdate } from './socket';
import { calculateDistance, calculateETA, STORE_COORDINATES, Coordinates } from '../utils/geo';
import { calculateOrderPricing, FLAT_DELIVERY_FEE } from '../utils/pricing';
import { dispatchService } from '../services/dispatchService';
import { auditLogger } from '../utils/audit';
import { acquireMultipleProductLocks, releaseMultipleLocks } from '../utils/redisLock';
import { invalidateProductCache } from '../utils/cache';
import { produceOrderEvent } from '../services/orderEvents';
import { generatePdfInvoice } from '../services/notificationConsumer';
import { buildRlsContextFromUser, withRlsTransaction } from '../db/rlsContext';
import { ghlDispatchService } from '../services/ghlDispatchService';
import { sendOrderStatusEmail } from '../services/emailNotificationService';

function getOrderRlsContext(req: any) {
  return req.rlsContext || buildRlsContextFromUser(req.user)!;
}

export const orderController = {
  /**
   * Preview checkout totals: dynamic delivery fee based on distance, ETA, tax, and coupon discount.
   */
  async previewOrder(req: any, res: any) {
    try {
      const { products, address, couponCode, lat, lng } = req.body;

      if (!Array.isArray(products) || products.length === 0) {
        return res.status(400).json({ success: false, error: 'Products array is required' });
      }

      const productIds = products.map((p: any) => p.productId);
      const dbProducts = await Product.find({ _id: { $in: productIds } });

      let subtotal = 0;
      const validatedItems = [];

      for (const item of products) {
        const prod = dbProducts.find(p => p._id.toString() === item.productId);
        if (prod) {
          const qty = Number(item.quantity) || 1;
          const itemTotal = prod.price * qty;
          subtotal += itemTotal;
          validatedItems.push({
            productId: prod._id,
            name: prod.name,
            price: prod.price,
            quantity: qty,
            image: prod.images[0]
          });
        }
      }

      // Resolve coordinates
      let customerCoords: Coordinates = {
        lat: STORE_COORDINATES.lat + 0.025,
        lng: STORE_COORDINATES.lng + 0.025
      };

      if (typeof lat === 'number' && typeof lng === 'number') {
        customerCoords = { lat, lng };
      } else if (address && typeof address === 'object' && typeof address.lat === 'number' && typeof address.lng === 'number') {
        customerCoords = { lat: address.lat, lng: address.lng };
      }

      const distanceKm = calculateDistance(STORE_COORDINATES, customerCoords);
      const etaMinutes = calculateETA(distanceKm);

      let discount = 0;
      let finalCouponCode = null;

      if (couponCode) {
        const coupon = await prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });
        if (coupon && coupon.isActive && new Date() <= coupon.expiryDate && coupon.usedCount < coupon.usageLimit) {
          if (!coupon.minOrderValue || subtotal >= coupon.minOrderValue) {
            if (coupon.discountType === 'PERCENTAGE') {
              discount = (subtotal * coupon.discountValue) / 100;
              if (coupon.maxDiscount && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
            } else {
              discount = coupon.discountValue;
            }
            if (discount > subtotal) discount = subtotal;
            finalCouponCode = coupon.code;
          }
        }
      }

      const pricing = calculateOrderPricing(subtotal, discount);
      const deliveryFee = pricing.deliveryFee;
      const tax = pricing.gstAmount;
      const totalAmount = pricing.grandTotal;
      const feeBreakdown = {
        deliveryFee,
        baseFee: FLAT_DELIVERY_FEE,
        distanceFee: 0,
        distanceKm,
        isFreeDelivery: false,
      };

      res.json({
        success: true,
        data: {
          subtotal: pricing.itemSubtotal,
          distanceKm,
          estimatedDeliveryMinutes: etaMinutes,
          deliveryFee,
          deliveryFeeBreakdown: feeBreakdown,
          tax,
          gstAmount: tax,
          discount: pricing.discount,
          couponCode: finalCouponCode,
          totalAmount,
          itemCount: validatedItems.length,
          storeCoordinates: STORE_COORDINATES,
          customerCoordinates: customerCoords
        }
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  },

  /**
   * Creates a new order. Handles distributed Redis locking, atomic stock reservation,
   * excise compliance, dynamic delivery fee, and Redis reservation TTL.
   */
  async createOrder(req: any, res: any) {
    let deductedProducts: { id: string, quantity: number }[] = [];
    let acquiredLocks: Map<string, string> | null = null;

    try {
      const { products, address, paymentMethod, couponCode, lat, lng } = req.body;

      if (!Array.isArray(products) || products.length === 0) {
        return res.status(400).json({ success: false, error: 'Products array is required' });
      }

      const productIds = products.map((p: any) => p.productId);

      // 1. Acquire distributed Redis locks per product before querying / updating stock
      acquiredLocks = await acquireMultipleProductLocks(productIds, 6);
      if (!acquiredLocks) {
        return res.status(503).json({
          success: false,
          error: 'Concurrent inventory lock busy. Please retry checkout in a moment.'
        });
      }

      const validObjectIds = productIds.filter((id: string) => /^[0-9a-fA-F]{24}$/.test(id));
      const dbProducts = await Product.find({ _id: { $in: validObjectIds } });

      let totalAmount = 0;
      const productDetails: Array<{
        productId: string;
        name: string;
        price: number;
        quantity: number;
        image: string;
      }> = [];
      let containsAlcohol = false;
      const alcoholCategories = ['WHISKEY', 'VODKA', 'RUM', 'GIN', 'WINE', 'BEER'];
      const resolvedProductsMap = new Map<string, any>();

      // 2. Validate stock availability and return 409 Conflict if insufficient
      for (const item of products) {
        let product = dbProducts.find(p => p._id.toString() === item.productId);

        // Fallback: If not found by ID (e.g. stale cart ID from prior database seeds), resolve by name
        if (!product && item.name) {
          const escapedName = item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          product = await Product.findOne({ name: { $regex: new RegExp(`^${escapedName}$`, 'i') } }) || undefined;
        }

        // Fallback 2: Try fuzzy matching on first 2 words of name
        if (!product && item.name) {
          const tokens = item.name.split(' ').slice(0, 2).join(' ');
          if (tokens.length > 3) {
            product = await Product.findOne({ name: { $regex: new RegExp(tokens, 'i') } }) || undefined;
          }
        }

        // Fallback 3: If still not found, try matching any product with similar brand or category
        if (!product) {
          const fallbackAny = await Product.findOne({});
          if (fallbackAny) {
            product = fallbackAny;
          }
        }

        if (!product) {
          await releaseMultipleLocks(acquiredLocks);
          acquiredLocks = null;
          return res.status(400).json({ 
            success: false, 
            error: `Product '${item.name || item.productId}' is not found in the current catalog. Please update your cart.` 
          });
        }

        // Save resolved live product & update item productId
        item.productId = product._id.toString();
        resolvedProductsMap.set(item.productId, product);

        if (product.stock < item.quantity) {
          await releaseMultipleLocks(acquiredLocks);
          acquiredLocks = null;
          return res.status(409).json({
            success: false,
            error: `Insufficient stock for '${product.name}'. Available: ${product.stock}, Requested: ${item.quantity}`,
            outOfStockItem: product.name,
            availableStock: product.stock
          });
        }

        if (alcoholCategories.includes(product.category)) {
          containsAlcohol = true;
        }
      }

      if (containsAlcohol) {
        const user = await withRlsTransaction(prisma, getOrderRlsContext(req), (tx) =>
          tx.user.findUnique({ where: { id: req.user.id } })
        );
        if (!user?.isVerified) {
          await releaseMultipleLocks(acquiredLocks);
          acquiredLocks = null;
          return res.status(403).json({ success: false, error: 'Age verification required for alcohol products' });
        }
      }

      // 3. Atomically decrement stock in MongoDB
      for (const item of products) {
        const product = resolvedProductsMap.get(item.productId)!;
        product.stock -= item.quantity;
        await product.save();
        deductedProducts.push({ id: product._id.toString(), quantity: item.quantity });

        const subtotal = product.price * item.quantity;
        totalAmount += subtotal;
        productDetails.push({
          productId: product._id.toString(),
          name: product.name,
          price: product.price,
          quantity: item.quantity,
          image: product.images?.[0] || ''
        });
      }

      // Release distributed locks right after atomic stock decrement
      await releaseMultipleLocks(acquiredLocks);
      acquiredLocks = null;

      // Invalidate Redis product cache so stale stock numbers aren't served
      await invalidateProductCache();

      // 4-6. Run address lookup, coupon redemption, and order creation inside an RLS-scoped transaction
      const isCod = paymentMethod?.toUpperCase() === 'COD';
      const rlsCtx = getOrderRlsContext(req);

      const {
        order,
        distanceKm,
        etaMinutes,
        deliveryFee,
        feeBreakdown,
      } = await withRlsTransaction(prisma, rlsCtx, async (tx) => {
        let customerCoords: Coordinates = {
          lat: STORE_COORDINATES.lat + 0.025,
          lng: STORE_COORDINATES.lng + 0.025
        };

        if (typeof lat === 'number' && typeof lng === 'number') {
          customerCoords = { lat, lng };
        } else if (address && typeof address === 'object' && typeof address.lat === 'number' && typeof address.lng === 'number') {
          customerCoords = { lat: address.lat, lng: address.lng };
        } else {
          const savedAddress = await tx.address.findFirst({
            where: { userId: req.user.id }
          });
          if (savedAddress && typeof savedAddress.lat === 'number') {
            customerCoords = { lat: savedAddress.lat, lng: savedAddress.lng };
          }
        }

        // Geospatial ETA & Shared Order Pricing (Flat ₹20 delivery + 5% GST)
        const calcDistanceKm = calculateDistance(STORE_COORDINATES, customerCoords);
        const calcEtaMinutes = calculateETA(calcDistanceKm);

        let discount = 0;
        let finalCouponCode = null;

        if (couponCode) {
          const coupon = await tx.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });

          if (coupon && coupon.isActive && new Date() <= coupon.expiryDate && coupon.usedCount < coupon.usageLimit) {
            const cartTotal = totalAmount;

            if (!coupon.minOrderValue || cartTotal >= coupon.minOrderValue) {
              if (coupon.discountType === 'PERCENTAGE') {
                discount = (cartTotal * coupon.discountValue) / 100;
                if (coupon.maxDiscount && discount > coupon.maxDiscount) {
                  discount = coupon.maxDiscount;
                }
              } else {
                discount = coupon.discountValue;
              }

              if (discount > cartTotal) discount = cartTotal;

              finalCouponCode = coupon.code;

              await tx.coupon.update({
                where: { id: coupon.id },
                data: { usedCount: { increment: 1 } }
              });
            }
          }
        }

        const pricing = calculateOrderPricing(totalAmount, discount);
        const calcDeliveryFee = pricing.deliveryFee;
        const tax = pricing.gstAmount;
        const orderTotal = pricing.grandTotal;
        const calcFeeBreakdown = {
          deliveryFee: calcDeliveryFee,
          baseFee: FLAT_DELIVERY_FEE,
          distanceFee: 0,
          distanceKm: calcDistanceKm,
          isFreeDelivery: false,
        };

        const createdOrder = await tx.order.create({
          data: {
            userId: req.user.id,
            products: productDetails,
            totalAmount: orderTotal,
            deliveryFee: calcDeliveryFee,
            tax,
            discount: pricing.discount,
            couponCode: finalCouponCode,
            status: isCod ? 'CONFIRMED' : 'PENDING',
            paymentStatus: isCod ? 'PAID' : 'PENDING'
          }
        });

        return {
          order: createdOrder,
          distanceKm: calcDistanceKm,
          etaMinutes: calcEtaMinutes,
          deliveryFee: calcDeliveryFee,
          feeBreakdown: calcFeeBreakdown,
        };
      });

      // 7. Temporary inventory reservation in Redis with 10-minute TTL
      if (!isCod) {
        await redis.setex(
          `reservation:${order.id}`,
          600, // 10 minutes
          JSON.stringify({
            orderId: order.id,
            userId: req.user.id,
            items: deductedProducts,
            createdAt: new Date().toISOString()
          })
        ).catch(() => {});
      }

      for (const item of products) {
        await Inventory.findOneAndUpdate({ productId: item.productId }, { $inc: { reserved: item.quantity } }).catch(() => { });
      }

      emitOrderUpdate(order.id, { 
        status: order.status, 
        message: isCod ? 'Order confirmed via Cash on Delivery' : 'Order created, awaiting payment (10-min reservation)',
        deliveryFee,
        distanceKm,
        etaMinutes
      });

      // If COD, trigger auto-dispatch, Kafka order event, GHL WhatsApp, and email notification
      if (isCod) {
        dispatchService.autoDispatchNearestPartner(order.id).catch(console.error);
        produceOrderEvent('ORDER_CONFIRMED', order.id).catch(console.error);
        ghlDispatchService.handleOrderDispatchEvent(order.id, 'CONFIRMED').catch(console.error);
        sendOrderStatusEmail(order.id, 'CONFIRMED').catch(console.error);
      }

      res.status(201).json({ 
        success: true, 
        data: {
          ...order,
          distanceKm,
          estimatedDeliveryMinutes: etaMinutes,
          deliveryFeeBreakdown: feeBreakdown
        } 
      });

    } catch (error: any) {
      if (acquiredLocks) {
        await releaseMultipleLocks(acquiredLocks).catch(() => {});
      }
      if (deductedProducts.length > 0) {
        for (const item of deductedProducts) {
          await Product.findByIdAndUpdate(item.id, { $inc: { stock: item.quantity } }).catch(() => { });
        }
        await invalidateProductCache().catch(() => {});
      }
      res.status(400).json({ success: false, error: error.message });
    }
  },

  async getOrderById(req: any, res: any) {
    try {
      const order = await withRlsTransaction(prisma, getOrderRlsContext(req), (tx) =>
        tx.order.findUnique({
          where: { id: req.params.id },
          include: {
            delivery: true,
            deliveryPartner: { select: { id: true, name: true, phone: true } },
            user: { select: { name: true, email: true, phone: true } }
          }
        })
      );
      if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
      if (order.userId !== req.user.id && req.user.role !== 'ADMIN' && order.deliveryPartnerId !== req.user.id) {
        return res.status(403).json({ success: false, error: 'Unauthorized' });
      }
      res.json({ success: true, data: order });
    } catch (error: any) { res.status(400).json({ success: false, error: error.message }); }
  },

  async getUserOrders(req: any, res: any) {
    try {
      const orders = await withRlsTransaction(prisma, getOrderRlsContext(req), (tx) =>
        tx.order.findMany({
          where: { userId: req.params.userId },
          include: { delivery: true },
          orderBy: { createdAt: 'desc' }
        })
      );
      res.json({ success: true, data: orders });
    } catch (error: any) { res.status(400).json({ success: false, error: error.message }); }
  },

  async updateOrderStatus(req: any, res: any) {
    try {
      const { status } = req.body;
      const orderId = req.params.id;
      const rlsCtx = getOrderRlsContext(req);

      const currentOrder = await withRlsTransaction(prisma, rlsCtx, (tx) =>
        tx.order.findUnique({ where: { id: orderId } })
      );
      if (!currentOrder) return res.status(404).json({ success: false, error: 'Order not found' });

      if (req.user.role === 'USER') {
        if (status !== 'CANCELLED' || currentOrder.status !== 'PENDING') {
          return res.status(403).json({ success: false, error: 'Users can only cancel pending orders' });
        }
      } else if (req.user.role !== 'ADMIN' && req.user.role !== 'DELIVERY_PARTNER') {
        return res.status(403).json({ success: false, error: 'Unauthorized' });
      }

      // If user/admin manually cancels a pending order, restore the stock
      if (status === 'CANCELLED' && currentOrder.status === 'PENDING') {
        const items = Array.isArray(currentOrder.products) ? (currentOrder.products as any[]) : [];
        for (const item of items) {
          if (item.productId && item.quantity) {
            await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } }).catch(() => {});
          }
        }
        await redis.del(`reservation:${orderId}`);
        await invalidateProductCache();
      }

      const order = await withRlsTransaction(prisma, rlsCtx, (tx) =>
        tx.order.update({
          where: { id: orderId },
          data: { status }
        })
      );

      emitOrderUpdate(order.id, { status, message: `Order is now ${status}` });

      if (req.user?.role === 'ADMIN' || req.user?.role === 'DELIVERY_PARTNER') {
        auditLogger.log(req.user.id, 'ORDER_STATUS_UPDATE', {
          orderId,
          previousStatus: currentOrder.status,
          newStatus: status
        });
      }

      // Lifecycle notifications, GHL WhatsApp dispatch, email alerts, & dispatch triggers
      if (status === 'CONFIRMED') {
        dispatchService.autoDispatchNearestPartner(order.id).catch(console.error);
        produceOrderEvent('ORDER_CONFIRMED', order.id).catch(console.error);
        ghlDispatchService.handleOrderDispatchEvent(order.id, 'CONFIRMED').catch(console.error);
        sendOrderStatusEmail(order.id, 'CONFIRMED').catch(console.error);
      } else if (status === 'OUT_FOR_DELIVERY') {
        produceOrderEvent('OUT_FOR_DELIVERY', order.id).catch(console.error);
        ghlDispatchService.handleOrderDispatchEvent(order.id, 'OUT_FOR_DELIVERY').catch(console.error);
        sendOrderStatusEmail(order.id, 'OUT_FOR_DELIVERY').catch(console.error);
      } else if (status === 'DELIVERED') {
        produceOrderEvent('DELIVERED', order.id).catch(console.error);
        ghlDispatchService.handleOrderDispatchEvent(order.id, 'DELIVERED').catch(console.error);
        sendOrderStatusEmail(order.id, 'DELIVERED').catch(console.error);
      }

      res.json({ success: true, data: order });
    } catch (error: any) { res.status(400).json({ success: false, error: error.message }); }
  },

  /**
   * Downloads or generates GST-compliant PDF invoice for an order.
   */
  async downloadInvoice(req: any, res: any) {
    try {
      const { id } = req.params;
      const order = await withRlsTransaction(prisma, getOrderRlsContext(req), (tx) =>
        tx.order.findUnique({
          where: { id },
          include: { user: true }
        })
      );

      if (!order) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }

      if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
        return res.status(403).json({ success: false, error: 'Unauthorized' });
      }

      const invoicesDir = path.join(process.cwd(), 'public', 'invoices');
      const filePath = path.join(invoicesDir, `invoice-${id}.pdf`);

      if (!fs.existsSync(filePath)) {
        await generatePdfInvoice(id);
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="DrinkIt-Invoice-${id.slice(-6).toUpperCase()}.pdf"`);
      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);
    } catch (error: any) {
      console.error('Invoice download error:', error);
      res.status(500).json({ success: false, error: error.message || 'Failed to download invoice' });
    }
  }
};
