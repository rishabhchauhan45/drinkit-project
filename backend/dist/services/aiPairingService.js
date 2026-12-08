"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiPairingService = void 0;
const Product_1 = require("../models/Product");
const database_1 = require("../config/database");
const openai_1 = __importDefault(require("openai"));
const crypto_1 = __importDefault(require("crypto"));
let openaiClient = null;
const getOpenAI = () => {
    if (!openaiClient && process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your-openai')) {
        openaiClient = new openai_1.default({ apiKey: process.env.OPENAI_API_KEY });
    }
    return openaiClient;
};
/**
 * Heuristic pairings based on beverage flavor profiles.
 * Used when LLM API keys are not provided or rate limited.
 */
const getHeuristicPairingReason = (drinkCategory, snackName) => {
    const cat = (drinkCategory || '').toUpperCase();
    const name = (snackName || '').toLowerCase();
    if (cat.includes('WHISKEY')) {
        if (name.includes('almond') || name.includes('nut'))
            return 'Smoky oak and peat notes harmonize with toasted nutty crunch.';
        if (name.includes('ginger') || name.includes('ale'))
            return 'Zesty ginger cuts through rich caramel and peat undertones.';
        if (name.includes('tonic') || name.includes('soda'))
            return 'Effervescent fizz opens up subtle malt aroma and grain finish.';
        return 'Savory richness complements deep aged oak and spice notes.';
    }
    if (cat.includes('GIN')) {
        if (name.includes('tonic'))
            return 'Classic botanical blend: crisp quinine highlights juniper and citrus peel.';
        if (name.includes('cashew') || name.includes('nut'))
            return 'Creamy salted nuts balance crisp botanical astringency.';
        if (name.includes('wafer') || name.includes('chip'))
            return 'Light, airy crunch that never overpowers delicate floral notes.';
        return 'Refreshing, clean palate cleanser that elevates aromatic botanicals.';
    }
    if (cat.includes('BEER')) {
        if (name.includes('nacho') || name.includes('chip') || name.includes('crisp'))
            return 'Salty crunch and corn savoriness amplify crisp hop bitterness.';
        if (name.includes('peanut') || name.includes('nut'))
            return 'Classic bar crunch that brings out roasted malt sweetness.';
        return 'Salty, savory bite made for cold, refreshing sips.';
    }
    if (cat.includes('VODKA')) {
        if (name.includes('tonic') || name.includes('soda') || name.includes('cranberry'))
            return 'Clean effervescence with a tart twist that highlights smooth distillation.';
        if (name.includes('chip') || name.includes('crisp'))
            return 'Crisp salted crunch enhances clean, high-proof clarity.';
        return 'Neutral, savory crunch that complements neat or on-the-rocks pours.';
    }
    if (cat.includes('WINE')) {
        if (name.includes('cheese') || name.includes('biscuit') || name.includes('cracker'))
            return 'Rich dairy creaminess softens tannins and reveals fruit-forward notes.';
        if (name.includes('nut') || name.includes('almond'))
            return 'Earthy notes match aged barrel depth and gentle acidity.';
        return 'Elegant savory pairing that balances natural acidity and bouquet.';
    }
    if (cat.includes('RUM')) {
        if (name.includes('cola') || name.includes('ginger'))
            return 'Sweet molasses and warm spices combine for high-energy tropical refreshment.';
        return 'Spiced, crunchy textures complement caramelized sugarcane notes.';
    }
    return 'Complementary flavor contrast that refreshes your palate between sips.';
};
exports.aiPairingService = {
    /**
     * Generates AI sommelier pairings for a single product with 24-hour Redis caching.
     */
    async getPairingsForProduct(productId) {
        const cacheKey = `pairing:product:${productId}`;
        // 1. Check Redis cache first (TTL: 24h = 86400s)
        try {
            const cached = await database_1.redis.get(cacheKey);
            if (cached) {
                return JSON.parse(cached);
            }
        }
        catch (err) {
            console.warn(`[AIPairing] Redis cache read failed for ${cacheKey}:`, err);
        }
        // 2. Fetch target beverage from MongoDB
        const targetProduct = await Product_1.Product.findById(productId);
        if (!targetProduct) {
            return [];
        }
        // If product is already a mixer/snack, suggest complementary beverages or snacks
        const isAlcohol = ['WHISKEY', 'VODKA', 'RUM', 'GIN', 'WINE', 'BEER'].includes(targetProduct.category);
        // 3. Fetch in-stock Mixers & Snacks from MongoDB
        const inStockPairingPool = await Product_1.Product.find({
            category: isAlcohol ? { $in: ['MIXERS', 'SNACKS'] } : { $in: ['WHISKEY', 'GIN', 'BEER', 'VODKA', 'SNACKS', 'MIXERS'] },
            _id: { $ne: targetProduct._id },
            stock: { $gt: 0 },
            isActive: true
        }).limit(20);
        if (inStockPairingPool.length === 0) {
            return [];
        }
        let recommendations = [];
        // 4. Attempt AI Sommelier Recommendation via OpenAI if configured
        const openai = getOpenAI();
        if (openai) {
            try {
                const poolItems = inStockPairingPool.map(p => ({
                    id: p._id.toString(),
                    name: p.name,
                    category: p.category,
                    brand: p.brand
                }));
                const prompt = `You are DrinkIt's master AI Sommelier and Mixologist.
The customer is viewing:
Name: "${targetProduct.name}"
Category: "${targetProduct.category}"
ABV: ${targetProduct.abv || 0}%
Description: "${targetProduct.description || ''}"

Choose the top 3 best matching items from this exact available inventory pool:
${JSON.stringify(poolItems)}

For each of the 3 chosen items, provide a punchy, sophisticated 1-sentence tasting/pairing reason explaining why the flavor profiles complement each other.
Return strict JSON with this shape:
{
  "recommendations": [
    { "id": "<matching_item_id>", "pairingReason": "<1-line sommelier tasting note>" }
  ]
}`;
                const completion = await openai.chat.completions.create({
                    model: 'gpt-4o-mini',
                    messages: [{ role: 'user', content: prompt }],
                    response_format: { type: 'json_object' },
                    temperature: 0.7,
                });
                const parsed = JSON.parse(completion.choices[0].message.content || '{}');
                if (Array.isArray(parsed.recommendations)) {
                    for (const rec of parsed.recommendations) {
                        const matchedProduct = inStockPairingPool.find(p => p._id.toString() === rec.id);
                        if (matchedProduct) {
                            recommendations.push({
                                product: matchedProduct,
                                pairingReason: rec.pairingReason,
                                category: matchedProduct.category
                            });
                        }
                    }
                }
            }
            catch (err) {
                console.warn(`[AIPairing] OpenAI sommelier call failed (${err?.message}). Falling back to heuristic pairings.`);
            }
        }
        // 5. Heuristic Fallback if AI not configured or failed
        if (recommendations.length < 3) {
            // Pick mixers and snacks balancing both categories
            const remainingSlots = 3 - recommendations.length;
            const existingIds = new Set(recommendations.map(r => r.product._id.toString()));
            const availableCandidates = inStockPairingPool.filter(p => !existingIds.has(p._id.toString()));
            for (let i = 0; i < Math.min(remainingSlots, availableCandidates.length); i++) {
                const candidate = availableCandidates[i];
                recommendations.push({
                    product: candidate,
                    pairingReason: getHeuristicPairingReason(targetProduct.category, candidate.name),
                    category: candidate.category
                });
            }
        }
        // 6. Cache in Redis for 24 hours (86,400 seconds)
        try {
            await database_1.redis.setex(cacheKey, 86400, JSON.stringify(recommendations));
        }
        catch (err) {
            const msg = err?.message || String(err);
            if (!msg.includes('NOPERM') && !msg.includes('READONLY')) {
                console.warn(`[AIPairing] Redis cache write failed for ${cacheKey}:`, msg);
            }
        }
        return recommendations;
    },
    /**
     * Generates AI pairings for an entire cart.
     */
    async getPairingsForCart(productIds) {
        if (!Array.isArray(productIds) || productIds.length === 0) {
            return [];
        }
        // Create stable hash for cart items
        const sortedIds = [...new Set(productIds)].sort();
        const hash = crypto_1.default.createHash('md5').update(sortedIds.join(',')).digest('hex');
        const cacheKey = `pairing:cart:${hash}`;
        try {
            const cached = await database_1.redis.get(cacheKey);
            if (cached) {
                return JSON.parse(cached);
            }
        }
        catch (err) { }
        // Find all cart products
        const cartProducts = await Product_1.Product.find({ _id: { $in: sortedIds } });
        const cartCategories = cartProducts.map(p => p.category);
        // Fetch candidate Mixers & Snacks that are NOT currently in the cart
        const candidates = await Product_1.Product.find({
            category: { $in: ['MIXERS', 'SNACKS'] },
            _id: { $nin: sortedIds },
            stock: { $gt: 0 },
            isActive: true
        }).limit(15);
        if (candidates.length === 0) {
            return [];
        }
        // Pick top 3 matching items
        const dominantCategory = cartCategories.find(c => ['WHISKEY', 'GIN', 'BEER', 'VODKA', 'WINE', 'RUM'].includes(c)) || 'BEER';
        const results = candidates.slice(0, 3).map(candidate => ({
            product: candidate,
            pairingReason: getHeuristicPairingReason(dominantCategory, candidate.name),
            category: candidate.category
        }));
        try {
            await database_1.redis.setex(cacheKey, 86400, JSON.stringify(results));
        }
        catch (err) { }
        return results;
    }
};
