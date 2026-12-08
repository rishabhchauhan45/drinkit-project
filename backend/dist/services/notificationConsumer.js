"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startNotificationConsumer = exports.handleOrderEvent = exports.triggerWhatsAppWebhookStub = exports.sendEmailInvoice = exports.generatePdfInvoice = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const pdfkit_1 = __importDefault(require("pdfkit"));
const nodemailer_1 = __importDefault(require("nodemailer"));
const kafka_1 = require("../config/kafka");
const database_1 = require("../config/database");
const notificationKafkaConsumer = kafka_1.kafka.consumer({ groupId: 'notification-group' });
/**
 * Creates email transporter based on environment or Ethereal test settings.
 */
const getMailTransporter = () => {
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
        return nodemailer_1.default.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS || ''
            }
        });
    }
    // Graceful test transport fallback
    return nodemailer_1.default.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        auth: {
            user: 'ethereal.demo@ethereal.email',
            pass: 'ethereal.secret'
        }
    });
};
/**
 * Generates a GST-compliant PDF invoice with DrinkIt branding, item breakdown, and excise compliance.
 */
const generatePdfInvoice = async (orderId) => {
    const order = await database_1.prisma.order.findUnique({
        where: { id: orderId },
        include: {
            user: { select: { id: true, name: true, email: true, phone: true } },
            deliveryPartner: { select: { name: true, phone: true } }
        }
    });
    if (!order) {
        throw new Error(`Order ${orderId} not found for invoice generation`);
    }
    // Ensure invoices output folder exists
    const invoicesDir = path_1.default.join(process.cwd(), 'public', 'invoices');
    if (!fs_1.default.existsSync(invoicesDir)) {
        fs_1.default.mkdirSync(invoicesDir, { recursive: true });
    }
    const filePath = path_1.default.join(invoicesDir, `invoice-${orderId}.pdf`);
    return new Promise((resolve, reject) => {
        const doc = new pdfkit_1.default({ margin: 40, size: 'A4' });
        const writeStream = fs_1.default.createWriteStream(filePath);
        doc.pipe(writeStream);
        // --- Header ---
        doc
            .fillColor('#10B981')
            .fontSize(24)
            .font('Helvetica-Bold')
            .text('DrinkIt', 40, 40)
            .fillColor('#6B7280')
            .fontSize(9)
            .font('Helvetica')
            .text('Instant Spirits & Beverage Delivery', 40, 68)
            .text('DrinkIt Beverages Private Limited | GSTIN: 07AABCD1234E1Z5', 40, 80)
            .text('Registered Office: Sector 29, Gurugram, Haryana 122002', 40, 92);
        doc
            .fillColor('#111827')
            .fontSize(16)
            .font('Helvetica-Bold')
            .text('TAX INVOICE / BILL OF SUPPLY', 300, 40, { align: 'right' })
            .fontSize(9)
            .font('Helvetica')
            .fillColor('#4B5563')
            .text(`Invoice No: INV-${order.id.slice(-8).toUpperCase()}`, 300, 65, { align: 'right' })
            .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, 300, 78, { align: 'right' })
            .text(`Order Status: ${order.status}`, 300, 91, { align: 'right' });
        doc.moveTo(40, 115).lineTo(555, 115).strokeColor('#E5E7EB').stroke();
        // --- Customer & Delivery Info ---
        doc
            .fillColor('#111827')
            .fontSize(11)
            .font('Helvetica-Bold')
            .text('Billed & Delivered To:', 40, 130)
            .font('Helvetica')
            .fontSize(10)
            .fillColor('#374151')
            .text(`Customer Name: ${order.user.name}`, 40, 146)
            .text(`Phone: ${order.user.phone}`, 40, 160)
            .text(`Email: ${order.user.email}`, 40, 174);
        doc
            .fillColor('#111827')
            .fontSize(11)
            .font('Helvetica-Bold')
            .text('Payment & Compliance Info:', 300, 130)
            .font('Helvetica')
            .fontSize(10)
            .fillColor('#374151')
            .text(`Payment Status: ${order.paymentStatus}`, 300, 146)
            .text(`State Excise Pass: EXP-${order.id.slice(0, 6).toUpperCase()}`, 300, 160)
            .text(`Delivery Mode: Contactless Verified Delivery`, 300, 174);
        doc.moveTo(40, 200).lineTo(555, 200).strokeColor('#E5E7EB').stroke();
        // --- Items Table Header ---
        const tableTop = 215;
        doc
            .rect(40, tableTop, 515, 22)
            .fillColor('#F3F4F6')
            .fill();
        doc
            .fillColor('#1F2937')
            .font('Helvetica-Bold')
            .fontSize(9)
            .text('#', 45, tableTop + 6)
            .text('Item Description', 70, tableTop + 6)
            .text('HSN/SAC', 280, tableTop + 6)
            .text('Qty', 350, tableTop + 6, { align: 'center', width: 30 })
            .text('Rate (₹)', 395, tableTop + 6, { align: 'right', width: 60 })
            .text('Amount (₹)', 475, tableTop + 6, { align: 'right', width: 70 });
        // --- Items Rows ---
        let y = tableTop + 28;
        const items = Array.isArray(order.products) ? order.products : [];
        let subtotal = 0;
        items.forEach((item, idx) => {
            const itemTotal = (item.price || 0) * (item.quantity || 1);
            subtotal += itemTotal;
            doc
                .font('Helvetica')
                .fontSize(9)
                .fillColor('#374151')
                .text(String(idx + 1), 45, y)
                .text(item.name || 'Beverage Item', 70, y, { width: 200, ellipsis: true })
                .text('2208.90', 280, y)
                .text(String(item.quantity || 1), 350, y, { align: 'center', width: 30 })
                .text((item.price || 0).toFixed(2), 395, y, { align: 'right', width: 60 })
                .text(itemTotal.toFixed(2), 475, y, { align: 'right', width: 70 });
            y += 20;
        });
        // Delivery Fee row if applicable
        if (order.deliveryFee > 0) {
            doc
                .font('Helvetica')
                .fontSize(9)
                .fillColor('#374151')
                .text(String(items.length + 1), 45, y)
                .text('Express Cold-Chain Delivery Service', 70, y)
                .text('996812', 280, y)
                .text('1', 350, y, { align: 'center', width: 30 })
                .text(order.deliveryFee.toFixed(2), 395, y, { align: 'right', width: 60 })
                .text(order.deliveryFee.toFixed(2), 475, y, { align: 'right', width: 70 });
            y += 20;
        }
        doc.moveTo(40, y + 4).lineTo(555, y + 4).strokeColor('#E5E7EB').stroke();
        y += 15;
        // --- Financial Summary & Tax Breakdown ---
        const summaryX = 350;
        const valueX = 475;
        const valueWidth = 70;
        doc
            .fontSize(9)
            .font('Helvetica')
            .fillColor('#4B5563')
            .text('Subtotal:', summaryX, y)
            .text(`₹${subtotal.toFixed(2)}`, valueX, y, { align: 'right', width: valueWidth });
        y += 16;
        if (order.deliveryFee > 0) {
            doc
                .text('Delivery Fee:', summaryX, y)
                .text(`₹${order.deliveryFee.toFixed(2)}`, valueX, y, { align: 'right', width: valueWidth });
            y += 16;
        }
        // GST Breakdown (5%: CGST 2.5% + SGST 2.5%)
        const cgst = order.tax / 2;
        const sgst = order.tax / 2;
        doc
            .text('CGST (2.5%):', summaryX, y)
            .text(`₹${cgst.toFixed(2)}`, valueX, y, { align: 'right', width: valueWidth });
        y += 16;
        doc
            .text('SGST (2.5%):', summaryX, y)
            .text(`₹${sgst.toFixed(2)}`, valueX, y, { align: 'right', width: valueWidth });
        y += 16;
        if (order.discount > 0) {
            doc
                .fillColor('#10B981')
                .text(`Coupon Discount (${order.couponCode || 'PROMO'}):`, summaryX, y)
                .text(`-₹${order.discount.toFixed(2)}`, valueX, y, { align: 'right', width: valueWidth });
            y += 16;
        }
        doc.moveTo(summaryX, y + 2).lineTo(555, y + 2).strokeColor('#111827').stroke();
        y += 8;
        doc
            .font('Helvetica-Bold')
            .fontSize(11)
            .fillColor('#111827')
            .text('Total Amount Paid:', summaryX, y)
            .text(`₹${order.totalAmount.toFixed(2)}`, valueX, y, { align: 'right', width: valueWidth });
        // --- Footer Notice & Legal Disclaimer ---
        const footerTop = 730;
        doc
            .rect(40, footerTop, 515, 50)
            .fillColor('#FEF3C7')
            .fill();
        doc
            .fillColor('#92400E')
            .font('Helvetica-Bold')
            .fontSize(8)
            .text('STATE EXCISE & HEALTH NOTICE:', 50, footerTop + 8)
            .font('Helvetica')
            .fontSize(7.5)
            .text('Alcohol consumption is injurious to health. Be safe - don\'t drink and drive. ' +
            'This electronic invoice serves as official proof of payment and excise permit verification. ' +
            'All applicable state excise duties and GST have been deposited by DrinkIt Beverages Pvt Ltd.', 50, footerTop + 20, { width: 495 });
        doc.end();
        writeStream.on('finish', async () => {
            // Save invoiceUrl on the PostgreSQL Order model
            await database_1.prisma.order.update({
                where: { id: orderId },
                data: {
                    invoiceUrl: `/api/orders/${orderId}/invoice`
                }
            }).catch((err) => {
                console.warn(`[PDF Invoice] Failed to update invoiceUrl on order ${orderId}:`, err);
            });
            console.log(`🧾 [PDF Invoice] Generated GST invoice for order #${orderId.slice(-6).toUpperCase()} at ${filePath}`);
            resolve(filePath);
        });
        writeStream.on('error', (err) => {
            console.error('[PDF Invoice] Generation error:', err);
            reject(err);
        });
    });
};
exports.generatePdfInvoice = generatePdfInvoice;
/**
 * Sends transactional email with attached PDF invoice via Nodemailer.
 */
const sendEmailInvoice = async (orderId, pdfPath) => {
    try {
        const order = await database_1.prisma.order.findUnique({
            where: { id: orderId },
            include: { user: true }
        });
        if (!order || !order.user?.email)
            return;
        const transporter = getMailTransporter();
        const mailOptions = {
            from: process.env.EMAIL_FROM || '"DrinkIt Orders" <orders@drinkit.com>',
            to: order.user.email,
            subject: `DrinkIt Order Confirmed #${order.id.slice(-6).toUpperCase()} - Tax Invoice Attached`,
            text: `Hello ${order.user.name},\n\nThank you for ordering with DrinkIt! Your order #${order.id.slice(-6).toUpperCase()} has been confirmed. Attached is your official GST tax invoice.\n\nTotal Paid: ₹${order.totalAmount}\n\nCheers,\nTeam DrinkIt`,
            html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #10B981; margin-bottom: 8px;">Order Confirmed! 🥂</h2>
          <p>Hi <strong>${order.user.name}</strong>,</p>
          <p>Thank you for choosing DrinkIt! We have received your payment and our fulfillment team is preparing your package for express dispatch.</p>
          <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <p style="margin: 4px 0;"><strong>Order ID:</strong> #${order.id.slice(-6).toUpperCase()}</p>
            <p style="margin: 4px 0;"><strong>Total Paid:</strong> ₹${order.totalAmount.toFixed(2)}</p>
            <p style="margin: 4px 0;"><strong>Status:</strong> Confirmed & Age Verified</p>
          </div>
          <p>Your official GST Tax Invoice is attached to this email. You can also download it anytime from your order history.</p>
          <p style="color: #6b7280; font-size: 12px; margin-top: 30px;">DrinkIt Beverages Private Limited. Please enjoy responsibly.</p>
        </div>
      `,
            attachments: [
                {
                    filename: `DrinkIt-Invoice-${order.id.slice(-6).toUpperCase()}.pdf`,
                    path: pdfPath
                }
            ]
        };
        await transporter.sendMail(mailOptions);
        console.log(`📧 [Email Notification] Invoice email successfully sent to ${order.user.email} for order #${order.id.slice(-6).toUpperCase()}`);
    }
    catch (err) {
        console.warn(`⚠️ [Email Notification] Email dispatch failed:`, err?.message || err);
    }
};
exports.sendEmailInvoice = sendEmailInvoice;
/**
 * WhatsApp Twilio-ready webhook stub for real-time customer mobile alerts.
 */
const triggerWhatsAppWebhookStub = async (eventType, orderId, phone, customerName, partnerName) => {
    const shortId = orderId.slice(-6).toUpperCase();
    let messageBody = '';
    if (eventType === 'OUT_FOR_DELIVERY') {
        messageBody = `🚀 Hey ${customerName}, your DrinkIt order #${shortId} is OUT FOR DELIVERY! Our delivery partner ${partnerName || 'Rider'} is en route with your package. Track live: http://localhost:3000/orders`;
    }
    else if (eventType === 'DELIVERED') {
        messageBody = `🥂 Delivered! Order #${shortId} has arrived. Please enjoy responsibly! Thank you for choosing DrinkIt.`;
    }
    console.log(`\n======================================================`);
    console.log(`📱 [WhatsApp Twilio Webhook Dispatched]`);
    console.log(`   To: ${phone}`);
    console.log(`   Type: ${eventType}`);
    console.log(`   Message: "${messageBody}"`);
    console.log(`======================================================\n`);
};
exports.triggerWhatsAppWebhookStub = triggerWhatsAppWebhookStub;
/**
 * Handles incoming order event payload (from Kafka or direct internal fallback).
 */
const handleOrderEvent = async (payload) => {
    const { event, orderId } = payload;
    console.log(`🔔 [OrderEvent Pipeline] Processing '${event}' for order #${orderId.slice(-6).toUpperCase()}`);
    try {
        const order = await database_1.prisma.order.findUnique({
            where: { id: orderId },
            include: {
                user: true,
                deliveryPartner: true
            }
        });
        if (!order) {
            console.warn(`[OrderEvent Pipeline] Order ${orderId} not found`);
            return;
        }
        if (event === 'ORDER_CONFIRMED') {
            // 1. Generate GST PDF invoice
            const pdfPath = await (0, exports.generatePdfInvoice)(orderId);
            // 2. Send email with attached PDF invoice
            await (0, exports.sendEmailInvoice)(orderId, pdfPath);
        }
        else if (event === 'OUT_FOR_DELIVERY') {
            // Trigger WhatsApp Twilio alert
            if (order.user?.phone) {
                await (0, exports.triggerWhatsAppWebhookStub)('OUT_FOR_DELIVERY', orderId, order.user.phone, order.user.name, order.deliveryPartner?.name || undefined);
            }
        }
        else if (event === 'DELIVERED') {
            // Trigger WhatsApp Twilio alert
            if (order.user?.phone) {
                await (0, exports.triggerWhatsAppWebhookStub)('DELIVERED', orderId, order.user.phone, order.user.name);
            }
        }
    }
    catch (error) {
        console.error(`[OrderEvent Pipeline] Error handling event '${event}' for order ${orderId}:`, error);
    }
};
exports.handleOrderEvent = handleOrderEvent;
/**
 * Starts the Kafka notification consumer listening to 'order-events'.
 */
const startNotificationConsumer = async () => {
    if (process.env.ENABLE_KAFKA === 'false') {
        return;
    }
    try {
        await notificationKafkaConsumer.connect();
        await notificationKafkaConsumer.subscribe({ topic: 'order-events', fromBeginning: false });
        await notificationKafkaConsumer.run({
            eachMessage: async ({ message }) => {
                if (!message.value)
                    return;
                try {
                    const payload = JSON.parse(message.value.toString());
                    await (0, exports.handleOrderEvent)(payload);
                }
                catch (err) {
                    console.error('[NotificationConsumer] Message parsing error:', err);
                }
            }
        });
        console.log('✅ Kafka Consumer listening to topic: order-events (group: notification-group)');
    }
    catch (error) {
        console.error('❌ Failed to start Kafka consumer for order-events:', error);
    }
};
exports.startNotificationConsumer = startNotificationConsumer;
