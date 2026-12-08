import { Product } from '../models/Product';
import { invalidateProductCache } from '../utils/cache';
import { aiPairingService } from '../services/aiPairingService';
import { z } from 'zod';

const productSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  category: z.enum(['WHISKEY', 'VODKA', 'RUM', 'GIN', 'WINE', 'BEER', 'SNACKS', 'MIXERS'], {
    errorMap: () => ({ message: 'Invalid category' })
  }),
  subCategory: z.string().optional(),
  price: z.number().positive('Price must be greater than 0').or(z.string().regex(/^\d+(\.\d+)?$/).transform(Number).refine(val => val > 0, 'Price must be greater than 0')),
  mrp: z.number().optional().or(z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional()),
  discount: z.number().min(0).optional().or(z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional()),
  volume: z.string().optional(),
  abv: z.number().min(0).optional().or(z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional()),
  brand: z.string().min(1, 'Brand is required'),
  description: z.string().optional(),
  images: z.array(z.string()).optional(),
  stock: z.number().min(0, 'Stock cannot be negative').or(z.string().regex(/^\d+$/).transform(Number).refine(val => val >= 0, 'Stock cannot be negative')),
  tags: z.array(z.string()).optional(),
  pairings: z.array(z.string()).optional(),
  rating: z.number().min(0).max(5).optional(),
  reviewsCount: z.number().min(0).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const productController = {
  async getAllProducts(req: any, res: any) {
    try {
      const { category, search, minPrice, maxPrice, abvMin, abvMax, inStock, sort, page = 1, limit = 12 } = req.query;
      const filter: any = { isActive: { $ne: false } };

      if (category) filter.category = category.toUpperCase();
      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { brand: { $regex: search, $options: 'i' } },
          { tags: { $in: [new RegExp(search, 'i')] } }
        ];
      }
      if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = Number(minPrice);
        if (maxPrice) filter.price.$lte = Number(maxPrice);
      }
      if (abvMin || abvMax) {
        filter.abv = {};
        if (abvMin) filter.abv.$gte = Number(abvMin);
        if (abvMax) filter.abv.$lte = Number(abvMax);
      }
      if (inStock === 'true') filter.stock = { $gt: 0 };

      let sortConfig: any = { createdAt: -1 };
      if (sort === 'price_asc') sortConfig = { price: 1 };
      if (sort === 'price_desc') sortConfig = { price: -1 };
      if (sort === 'discount') sortConfig = { discount: -1 };
      if (sort === 'rating') sortConfig = { 'ratings.average': -1, rating: -1 };
      if (sort === 'popular') sortConfig = { 'ratings.count': -1, reviewsCount: -1 };

      const [products, total, categoryAgg] = await Promise.all([
        Product.find(filter)
          .sort(sortConfig)
          .skip((Number(page) - 1) * Number(limit))
          .limit(Number(limit))
          .populate('pairings'),
        Product.countDocuments(filter),
        Product.aggregate([
          { $match: { isActive: { $ne: false } } },
          { $group: { _id: '$category', count: { $sum: 1 } } }
        ])
      ]);

      const categoryCounts: Record<string, number> = {};
      let allCount = 0;
      for (const row of categoryAgg) {
        if (row?._id) {
          categoryCounts[row._id] = row.count;
          allCount += row.count;
        }
      }
      categoryCounts.ALL = allCount;

      res.json({
        success: true,
        data: products,
        page: Number(page),
        limit: Number(limit),
        total,
        categoryCounts
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  },

  async getDeals(req: any, res: any) {
    try {
      const { category, page = 1, limit = 12 } = req.query;
      const filter: any = { 
        isActive: { $ne: false },
        discount: { $gt: 0 }
      };

      if (category) filter.category = category.toUpperCase();

      const products = await Product.find(filter)
        .sort({ discount: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit))
        .populate('pairings');

      const total = await Product.countDocuments(filter);

      res.json({ success: true, data: products, page: Number(page), limit: Number(limit), total });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  },

  async getProductById(req: any, res: any) {
    try {
      const product = await Product.findById(req.params.id).populate('pairings');
      if (!product) return res.status(404).json({ success: false, error: 'Product not found' });
      res.json({ success: true, data: product });
    } catch (error: any) { 
      res.status(400).json({ success: false, error: error.message }); 
    }
  },

  async createProduct(req: any, res: any, next: any) {
    try {
      const validatedData = productSchema.parse(req.body);
      const product = await Product.create(validatedData);
      await invalidateProductCache();
      res.status(201).json({ success: true, message: 'Product created successfully', data: product });
    } catch (error: any) { 
      next(error); 
    }
  },

  async updateProduct(req: any, res: any, next: any) {
    try {
      const validatedData = productSchema.partial().parse(req.body);
      const product = await Product.findByIdAndUpdate(req.params.id, validatedData, { new: true });
      if (!product) return res.status(404).json({ success: false, message: 'Product not found', errors: [] });
      await invalidateProductCache();
      res.json({ success: true, message: 'Product updated successfully', data: product });
    } catch (error: any) { 
      next(error); 
    }
  },

  async deleteProduct(req: any, res: any) {
    try {
      await Product.findByIdAndUpdate(req.params.id, { isActive: false });
      await invalidateProductCache();
      res.json({ success: true, message: 'Product deactivated' });
    } catch (error: any) { 
      res.status(400).json({ success: false, error: error.message }); 
    }
  },

  async getProductPairings(req: any, res: any, next: any) {
    try {
      const pairings = await aiPairingService.getPairingsForProduct(req.params.id);
      res.json({ success: true, data: pairings });
    } catch (error: any) {
      next(error);
    }
  },

  async getCartPairings(req: any, res: any, next: any) {
    try {
      const { items, productIds } = req.body;
      const ids: string[] = Array.isArray(productIds)
        ? productIds
        : Array.isArray(items)
        ? items.map((i: any) => i.productId || i.id || i)
        : [];
      const pairings = await aiPairingService.getPairingsForCart(ids);
      res.json({ success: true, data: pairings });
    } catch (error: any) {
      next(error);
    }
  }
};
