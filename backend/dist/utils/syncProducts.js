"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const mongoose_1 = __importDefault(require("mongoose"));
const Product_1 = require("../models/Product");
const seedProducts_1 = require("./seedProducts");
const cache_1 = require("./cache");
const database_1 = require("../config/database");
const STRICT_CATEGORY_ALLOWLISTS = {
    WHISKEY: seedProducts_1.seedProductsList.filter((p) => p.category === 'WHISKEY').map((p) => p.name),
    BEER: seedProducts_1.seedProductsList.filter((p) => p.category === 'BEER').map((p) => p.name),
    VODKA: seedProducts_1.seedProductsList.filter((p) => p.category === 'VODKA').map((p) => p.name),
    GIN: seedProducts_1.seedProductsList.filter((p) => p.category === 'GIN').map((p) => p.name),
};
async function syncProducts() {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
        throw new Error('MONGODB_URI is not set in backend/.env');
    }
    await mongoose_1.default.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    console.log('✅ Connected to MongoDB');
    // 1. Remove unlisted items only for strictly curated categories (WHISKEY, BEER, VODKA, GIN).
    //    Never delete any RUM, WINE, MIXERS, or SNACKS products.
    for (const [category, keptNames] of Object.entries(STRICT_CATEGORY_ALLOWLISTS)) {
        const deleteRes = await Product_1.Product.deleteMany({
            category,
            name: { $nin: keptNames },
        });
        console.log(`🗑️ Deleted unlisted ${category} products: ${deleteRes.deletedCount}`);
    }
    // 2. Idempotent upsert by name (no duplicates)
    const ops = seedProducts_1.seedProductsList.map((item) => ({
        updateOne: {
            filter: { name: item.name },
            update: {
                $set: {
                    brand: item.brand,
                    category: item.category,
                    subCategory: item.subCategory,
                    price: item.price,
                    mrp: item.mrp,
                    discount: item.discount,
                    volume: item.volume,
                    abv: item.abv,
                    description: item.description,
                    images: item.images,
                    tags: item.tags,
                    ratings: item.ratings,
                    isActive: item.isActive,
                },
                $setOnInsert: {
                    stock: item.stock,
                    pairings: item.pairings,
                },
            },
            upsert: true,
        },
    }));
    const bulkRes = await Product_1.Product.bulkWrite(ops);
    console.log(`✅ Upserted products — matched: ${bulkRes.matchedCount}, modified: ${bulkRes.modifiedCount}, upserted: ${bulkRes.upsertedCount}`);
    // 3. Invalidate Redis product cache so API serves fresh product images
    try {
        await (0, cache_1.invalidateProductCache)();
        console.log('✅ Invalidated Redis products:* cache');
    }
    catch (err) {
        console.warn('⚠️ Redis cache invalidation skipped:', err?.message || err);
    }
    // 4. Print verified DB summary
    const summary = await Product_1.Product.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
    ]);
    console.log('📊 MongoDB Product counts by category:', summary);
    await mongoose_1.default.disconnect();
    try {
        database_1.redis.disconnect();
    }
    catch { }
}
syncProducts()
    .then(() => {
    console.log('🎉 Product sync complete');
    process.exit(0);
})
    .catch((err) => {
    console.error('❌ Product sync failed:', err);
    process.exit(1);
});
