"use strict";
// backend/src/utils/imageFetcher.ts
/**
 * DrinkIt Image Fetcher
 * Fetches real, unique product & beverage images using 100% keyless public APIs:
 * 1. Open Food Facts API (real bottle & snack images by category)
 * 2. TheCocktailDB (aesthetic drink & cocktail photos backup)
 * 3. Verified Unsplash CDN URLs (safe, instant zero-downtime fallback)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VERIFIED_FALLBACKS = exports.CATEGORY_TAG_MAP = void 0;
exports.fetchCocktailBackupImages = fetchCocktailBackupImages;
exports.fetchOpenFoodFactsImages = fetchOpenFoodFactsImages;
exports.getCategoryImagesMap = getCategoryImagesMap;
exports.CATEGORY_TAG_MAP = {
    WHISKEY: 'whiskeys',
    BEER: 'beers',
    VODKA: 'vodkas',
    GIN: 'gins',
    RUM: 'rums',
    WINE: 'wines',
    MIXERS: 'sodas',
    SNACKS: 'snacks',
};
// Verified high-res fallback URLs per category
exports.VERIFIED_FALLBACKS = {
    WHISKEY: [
        "https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=800&q=80",
        "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&q=80",
        "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800&q=80",
        "https://images.unsplash.com/photo-1508253578933-20b529302151?w=800&q=80",
        "https://images.unsplash.com/photo-1614313511387-1436a4480ebb?w=800&q=80",
        "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=800&q=80",
        "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?w=800&q=80",
        "https://images.unsplash.com/photo-1595981267035-7b04ca84a82d?w=800&q=80",
    ],
    BEER: [
        "https://images.unsplash.com/photo-1600788886242-5c96aabe3757?w=800&q=80",
        "https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=800&q=80",
        "https://images.unsplash.com/photo-1566633806327-68e152aaf26d?w=800&q=80",
        "https://images.unsplash.com/photo-1608270119299-a681284d7d11?w=800&q=80",
        "https://images.unsplash.com/photo-1571613316887-6f8d5cbf7ef7?w=800&q=80",
        "https://images.unsplash.com/photo-1584225064785-c62a8b43d148?w=800&q=80",
    ],
    VODKA: [
        "https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=800&q=80",
        "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800&q=80",
        "https://images.unsplash.com/photo-1613478223719-2ab802602423?w=800&q=80",
        "https://images.unsplash.com/photo-1560512823-829485b8bf24?w=800&q=80",
    ],
    GIN: [
        "https://images.unsplash.com/photo-1609825488888-3a766db05542?w=800&q=80",
        "https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=800&q=80",
        "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&q=80",
        "https://images.unsplash.com/photo-1556881286-fc6915169721?w=800&q=80",
    ],
    RUM: [
        "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&q=80",
        "https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=800&q=80",
        "https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=800&q=80",
        "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&q=80",
    ],
    WINE: [
        "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&q=80",
        "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=800&q=80",
        "https://images.unsplash.com/photo-1558001373-4b93452086ac?w=800&q=80",
        "https://images.unsplash.com/photo-1586370434639-0fe43b2d32e6?w=800&q=80",
    ],
    MIXERS: [
        "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=800&q=80",
        "https://images.unsplash.com/photo-1556881286-fc6915169721?w=800&q=80",
        "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&q=80",
    ],
    SNACKS: [
        "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=800&q=80",
        "https://images.unsplash.com/photo-1508061252224-237ff54ed5a8?w=800&q=80",
        "https://images.unsplash.com/photo-1621447504864-d8686e12698c?w=800&q=80",
        "https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=800&q=80",
        "https://images.unsplash.com/photo-1576483525282-3714f3b6147a?w=800&q=80",
    ],
};
/**
 * Fetch aesthetic drink photos from TheCocktailDB (keyless, free public endpoint)
 */
async function fetchCocktailBackupImages() {
    try {
        const res = await fetch('https://www.thecocktaildb.com/api/json/v1/1/filter.php?a=Alcoholic', {
            signal: AbortSignal.timeout(5000),
        });
        if (!res.ok)
            return [];
        const data = await res.json();
        if (!Array.isArray(data?.drinks))
            return [];
        return data.drinks
            .map((d) => d.strDrinkThumb)
            .filter((url) => typeof url === 'string' && url.startsWith('http'));
    }
    catch (err) {
        console.warn(`[ImageFetcher] CocktailDB backup fetch note: ${err?.message || err}`);
        return [];
    }
}
/**
 * Fetch product images from Open Food Facts API by category tag
 */
async function fetchOpenFoodFactsImages(tag, count = 30) {
    try {
        const url = `https://world.openfoodfacts.org/api/v2/search?categories_tags_en=${encodeURIComponent(tag)}&fields=image_front_url&page_size=${count}`;
        const res = await fetch(url, {
            headers: {
                'User-Agent': 'DrinkIt-App/1.0 (contact@drinkit.com)',
                'Accept': 'application/json',
            },
            signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) {
            console.warn(`[ImageFetcher] OpenFoodFacts returned HTTP ${res.status} for '${tag}'`);
            return [];
        }
        const data = await res.json();
        if (!Array.isArray(data?.products))
            return [];
        const urls = data.products
            .map((p) => p.image_front_url)
            .filter((url) => typeof url === 'string' && url.startsWith('http'));
        return Array.from(new Set(urls));
    }
    catch (err) {
        console.warn(`[ImageFetcher] OpenFoodFacts fetch failed for '${tag}': ${err?.message || err}`);
        return [];
    }
}
/**
 * Fetch and construct unique image pools for every catalog category
 */
async function getCategoryImagesMap() {
    console.log('🖼️  [ImageFetcher] Fetching real images from Open Food Facts & TheCocktailDB...');
    // 1. Fetch CocktailDB backup images once
    const cocktailPool = await fetchCocktailBackupImages();
    let cocktailCursor = 0;
    const result = {};
    for (const [category, tag] of Object.entries(exports.CATEGORY_TAG_MAP)) {
        // 2. Fetch Open Food Facts images for this category
        const offImages = await fetchOpenFoodFactsImages(tag, 30);
        const fallbacks = exports.VERIFIED_FALLBACKS[category] || exports.VERIFIED_FALLBACKS.WHISKEY;
        // 3. Assemble pool: Open Food Facts + CocktailDB (for beverages) + Verified Unsplash
        const combined = [...offImages];
        if (category !== 'SNACKS' && cocktailPool.length > 0) {
            const slice = cocktailPool.slice(cocktailCursor, cocktailCursor + 15);
            cocktailCursor = (cocktailCursor + 15) % cocktailPool.length;
            combined.push(...slice);
        }
        combined.push(...fallbacks);
        // Filter duplicates and invalid entries
        const deduped = Array.from(new Set(combined.filter(u => typeof u === 'string' && u.startsWith('http'))));
        result[category] = deduped;
        console.log(`   🏷️  ${category}: ${offImages.length} OFF images + ${deduped.length - offImages.length} backup/fallbacks (${deduped.length} total unique)`);
    }
    return result;
}
