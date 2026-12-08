"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productController = void 0;
const Product_1 = require("../models/Product");
const cache_1 = require("../utils/cache");
const aiPairingService_1 = require("../services/aiPairingService");
const zod_1 = require("zod");
const productSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Name is required'),
    category: zod_1.z.enum(['WHISKEY', 'VODKA', 'RUM', 'GIN', 'WINE', 'BEER', 'SNACKS', 'MIXERS'], {
        errorMap: () => ({ message: 'Invalid category' })
    }),
    subCategory: zod_1.z.string().optional(),
    price: zod_1.z.number().positive('Price must be greater than 0').or(zod_1.z.string().regex(/^\d+(\.\d+)?$/).transform(Number).refine(val => val > 0, 'Price must be greater than 0')),
    mrp: zod_1.z.number().optional().or(zod_1.z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional()),
    discount: zod_1.z.number().min(0).optional().or(zod_1.z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional()),
    volume: zod_1.z.string().optional(),
    abv: zod_1.z.number().min(0).optional().or(zod_1.z.string().regex(/^\d+(\.\d+)?$/).transform(Number).optional()),
    brand: zod_1.z.string().min(1, 'Brand is required'),
    description: zod_1.z.string().optional(),
    images: zod_1.z.array(zod_1.z.string()).optional(),
    stock: zod_1.z.number().min(0, 'Stock cannot be negative').or(zod_1.z.string().regex(/^\d+$/).transform(Number).refine(val => val >= 0, 'Stock cannot be negative')),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
    pairings: zod_1.z.array(zod_1.z.string()).optional(),
    rating: zod_1.z.number().min(0).max(5).optional(),
    reviewsCount: zod_1.z.number().min(0).optional(),
    isFeatured: zod_1.z.boolean().optional(),
    isActive: zod_1.z.boolean().optional(),
});
exports.productController = {
    async getAllProducts(req, res) {
        try {
            const { category, search, minPrice, maxPrice, abvMin, abvMax, inStock, sort, page = 1, limit = 12 } = req.query;
            const filter = { isActive: { $ne: false } };
            if (category)
                filter.category = category.toUpperCase();
            if (search) {
                filter.$or = [
                    { name: { $regex: search, $options: 'i' } },
                    { brand: { $regex: search, $options: 'i' } },
                    { tags: { $in: [new RegExp(search, 'i')] } }
                ];
            }
            if (minPrice || maxPrice) {
                filter.price = {};
                if (minPrice)
                    filter.price.$gte = Number(minPrice);
                if (maxPrice)
                    filter.price.$lte = Number(maxPrice);
            }
            if (abvMin || abvMax) {
                filter.abv = {};
                if (abvMin)
                    filter.abv.$gte = Number(abvMin);
                if (abvMax)
                    filter.abv.$lte = Number(abvMax);
            }
            if (inStock === 'true')
                filter.stock = { $gt: 0 };
            let sortConfig = { createdAt: -1 };
            if (sort === 'price_asc')
                sortConfig = { price: 1 };
            if (sort === 'price_desc')
                sortConfig = { price: -1 };
            if (sort === 'discount')
                sortConfig = { discount: -1 };
            if (sort === 'rating')
                sortConfig = { 'ratings.average': -1, rating: -1 };
            if (sort === 'popular')
                sortConfig = { 'ratings.count': -1, reviewsCount: -1 };
            const [products, total, categoryAgg] = await Promise.all([
                Product_1.Product.find(filter)
                    .sort(sortConfig)
                    .skip((Number(page) - 1) * Number(limit))
                    .limit(Number(limit))
                    .populate('pairings'),
                Product_1.Product.countDocuments(filter),
                Product_1.Product.aggregate([
                    { $match: { isActive: { $ne: false } } },
                    { $group: { _id: '$category', count: { $sum: 1 } } }
                ])
            ]);
            const categoryCounts = {};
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
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    },
    async getDeals(req, res) {
        try {
            const { category, page = 1, limit = 12 } = req.query;
            const filter = {
                isActive: { $ne: false },
                discount: { $gt: 0 }
            };
            if (category)
                filter.category = category.toUpperCase();
            const products = await Product_1.Product.find(filter)
                .sort({ discount: -1 })
                .skip((Number(page) - 1) * Number(limit))
                .limit(Number(limit))
                .populate('pairings');
            const total = await Product_1.Product.countDocuments(filter);
            res.json({ success: true, data: products, page: Number(page), limit: Number(limit), total });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    },
    async getProductById(req, res) {
        try {
            const product = await Product_1.Product.findById(req.params.id).populate('pairings');
            if (!product)
                return res.status(404).json({ success: false, error: 'Product not found' });
            res.json({ success: true, data: product });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    },
    async createProduct(req, res, next) {
        try {
            const validatedData = productSchema.parse(req.body);
            const product = await Product_1.Product.create(validatedData);
            await (0, cache_1.invalidateProductCache)();
            res.status(201).json({ success: true, message: 'Product created successfully', data: product });
        }
        catch (error) {
            next(error);
        }
    },
    async updateProduct(req, res, next) {
        try {
            const validatedData = productSchema.partial().parse(req.body);
            const product = await Product_1.Product.findByIdAndUpdate(req.params.id, validatedData, { new: true });
            if (!product)
                return res.status(404).json({ success: false, message: 'Product not found', errors: [] });
            await (0, cache_1.invalidateProductCache)();
            res.json({ success: true, message: 'Product updated successfully', data: product });
        }
        catch (error) {
            next(error);
        }
    },
    async deleteProduct(req, res) {
        try {
            await Product_1.Product.findByIdAndUpdate(req.params.id, { isActive: false });
            await (0, cache_1.invalidateProductCache)();
            res.json({ success: true, message: 'Product deactivated' });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    },
    async getProductPairings(req, res, next) {
        try {
            const pairings = await aiPairingService_1.aiPairingService.getPairingsForProduct(req.params.id);
            res.json({ success: true, data: pairings });
        }
        catch (error) {
            next(error);
        }
    },
    async getCartPairings(req, res, next) {
        try {
            const { items, productIds } = req.body;
            const ids = Array.isArray(productIds)
                ? productIds
                : Array.isArray(items)
                    ? items.map((i) => i.productId || i.id || i)
                    : [];
            const pairings = await aiPairingService_1.aiPairingService.getPairingsForCart(ids);
            res.json({ success: true, data: pairings });
        }
        catch (error) {
            next(error);
        }
    }
};
