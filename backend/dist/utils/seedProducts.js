"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedProductsList = exports.RAW_CATALOG = exports.CATEGORY_IMAGES = void 0;
exports.getSeedProducts = getSeedProducts;
exports.getSeedProductsAsync = getSeedProductsAsync;
// backend/src/utils/seedProducts.ts
const imageFetcher_1 = require("./imageFetcher");
exports.CATEGORY_IMAGES = {
    WHISKEY: "https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=800&q=80",
    BEER: "https://images.unsplash.com/photo-1600788886242-5c96aabe3757?w=800&q=80",
    VODKA: "https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=800&q=80",
    GIN: "https://images.unsplash.com/photo-1609825488888-3a766db05542?w=800&q=80",
    RUM: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&q=80",
    WINE: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&q=80",
    MIXERS: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=800&q=80",
    SNACKS_CHIPS: "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=800&q=80",
    SNACKS_NUTS: "https://images.unsplash.com/photo-1508061252224-237ff54ed5a8?w=800&q=80",
};
// Format: [name, brand, category, subCategory, priceINR, mrpINR, volume, abv]
exports.RAW_CATALOG = [
    // --- WHISKEY (25) ---
    ["Johnnie Walker Black Label 12YO", "Johnnie Walker", "WHISKEY", "Blended Scotch", 3450, 3700, "750ml", 40],
    ["Johnnie Walker Red Label", "Johnnie Walker", "WHISKEY", "Blended Scotch", 1850, 2000, "750ml", 40],
    ["Johnnie Walker Double Black", "Johnnie Walker", "WHISKEY", "Blended Scotch", 4100, 4400, "750ml", 40],
    ["Jack Daniel's Old No. 7", "Jack Daniel's", "WHISKEY", "Tennessee Whiskey", 3250, 3500, "750ml", 40],
    ["Jack Daniel's Tennessee Honey", "Jack Daniel's", "WHISKEY", "Flavored Whiskey", 3350, 3600, "750ml", 35],
    ["Chivas Regal 12 Year Old", "Chivas Regal", "WHISKEY", "Blended Scotch", 3600, 3900, "750ml", 40],
    ["Chivas Regal 18 Year Old", "Chivas Regal", "WHISKEY", "Blended Scotch", 7200, 7600, "750ml", 40],
    ["Jameson Irish Whiskey", "Jameson", "WHISKEY", "Irish Whiskey", 2450, 2650, "750ml", 40],
    ["Jameson Black Barrel", "Jameson", "WHISKEY", "Irish Whiskey", 3900, 4200, "750ml", 40],
    ["Glenfiddich 12 Year Old", "Glenfiddich", "WHISKEY", "Single Malt", 5400, 5800, "750ml", 40],
    ["Glenlivet 12 Year Old", "The Glenlivet", "WHISKEY", "Single Malt", 5250, 5600, "750ml", 40],
    ["Monkey Shoulder Blended Malt", "Monkey Shoulder", "WHISKEY", "Blended Malt", 4350, 4600, "750ml", 40],
    ["Ballantine's Finest Scotch", "Ballantine's", "WHISKEY", "Blended Scotch", 1750, 1900, "750ml", 40],
    ["Teacher's Highland Cream", "Teacher's", "WHISKEY", "Blended Scotch", 1650, 1800, "750ml", 42.8],
    ["Teacher's 50 12 Year Old", "Teacher's", "WHISKEY", "Blended Scotch", 2300, 2500, "750ml", 42.8],
    ["100 Pipers Deluxe 8YO", "100 Pipers", "WHISKEY", "Blended Scotch", 1600, 1750, "750ml", 42.8],
    ["Black & White Blended Scotch", "Black & White", "WHISKEY", "Blended Scotch", 1700, 1850, "750ml", 40],
    ["Black Dog Black Reserve", "Black Dog", "WHISKEY", "Blended Scotch", 1850, 2000, "750ml", 42.8],
    ["Black Dog Triple Gold Reserve", "Black Dog", "WHISKEY", "Blended Scotch", 2400, 2600, "750ml", 42.8],
    ["Indri Trini Single Malt", "Indri", "WHISKEY", "Indian Single Malt", 3600, 3900, "750ml", 46],
    ["Paul John Brilliance", "Paul John", "WHISKEY", "Indian Single Malt", 3850, 4100, "750ml", 46],
    ["Amrut Fusion Single Malt", "Amrut", "WHISKEY", "Indian Single Malt", 4200, 4500, "750ml", 50],
    ["Blenders Pride Reserve Collection", "Blenders Pride", "WHISKEY", "Indian Whiskey", 1050, 1150, "750ml", 42.8],
    ["Royal Stag Barrel Select", "Royal Stag", "WHISKEY", "Indian Whiskey", 780, 850, "750ml", 42.8],
    ["Jim Beam Kentucky Straight Bourbon", "Jim Beam", "WHISKEY", "Bourbon", 2350, 2550, "750ml", 40],
    // --- BEER (15) ---
    ["Corona Extra Mexican Lager (6-Pack)", "Corona", "BEER", "Lager", 1150, 1260, "6x330ml", 4.5],
    ["Hoegaarden Witbier (6-Pack)", "Hoegaarden", "BEER", "Wheat Beer", 1250, 1380, "6x330ml", 4.9],
    ["Bira 91 White Wheat Beer (6-Pack)", "Bira 91", "BEER", "Wheat Beer", 780, 840, "6x330ml", 4.9],
    ["Bira 91 Blonde Summer Lager (6-Pack)", "Bira 91", "BEER", "Lager", 720, 780, "6x330ml", 4.5],
    ["Bira 91 Boom Super Strong (6-Pack)", "Bira 91", "BEER", "Strong Beer", 750, 810, "6x500ml", 7.0],
    ["Budweiser Magnum Strong (6-Pack)", "Budweiser", "BEER", "Strong Beer", 960, 1020, "6x500ml", 6.5],
    ["Budweiser Premium Lager (6-Pack)", "Budweiser", "BEER", "Lager", 840, 900, "6x500ml", 5.0],
    ["Heineken Silver Lager (6-Pack)", "Heineken", "BEER", "Lager", 880, 960, "6x330ml", 4.0],
    ["Kingfisher Ultra Max (6-Pack)", "Kingfisher", "BEER", "Strong Beer", 900, 960, "6x500ml", 6.5],
    ["Kingfisher Premium Lager (6-Pack)", "Kingfisher", "BEER", "Lager", 690, 750, "6x500ml", 4.8],
    ["Carlsberg Elephant Strong (6-Pack)", "Carlsberg", "BEER", "Strong Beer", 870, 930, "6x500ml", 7.0],
    ["Tuborg Strong Beer (6-Pack)", "Tuborg", "BEER", "Strong Beer", 750, 810, "6x500ml", 7.0],
    ["Simba Wit Belgian Wheat (6-Pack)", "Simba", "BEER", "Craft Beer", 840, 900, "6x330ml", 4.5],
    ["Stella Artois Premium Lager (6-Pack)", "Stella Artois", "BEER", "Lager", 1320, 1440, "6x330ml", 5.0],
    ["Asahi Super Dry (6-Pack)", "Asahi", "BEER", "Japanese Lager", 1450, 1560, "6x330ml", 5.0],
    // --- VODKA (12) ---
    ["Grey Goose Original French Vodka", "Grey Goose", "VODKA", "Premium Vodka", 4400, 4700, "750ml", 40],
    ["Absolut Original Swedish Vodka", "Absolut", "VODKA", "Imported Vodka", 2150, 2350, "750ml", 40],
    ["Absolut Citron Vodka", "Absolut", "VODKA", "Flavored Vodka", 2250, 2450, "750ml", 40],
    ["Absolut Raspberri Vodka", "Absolut", "VODKA", "Flavored Vodka", 2250, 2450, "750ml", 40],
    ["Belvedere Pure Polish Vodka", "Belvedere", "VODKA", "Luxury Vodka", 4800, 5100, "750ml", 40],
    ["Ciroc Ultra-Premium Vodka", "Ciroc", "VODKA", "Grape Vodka", 4500, 4800, "750ml", 40],
    ["Ketel One Dutch Vodka", "Ketel One", "VODKA", "Imported Vodka", 2600, 2800, "750ml", 40],
    ["Smirnoff No. 21 Red Vodka", "Smirnoff", "VODKA", "Classic Vodka", 950, 1050, "750ml", 42.8],
    ["Smirnoff Green Apple Vodka", "Smirnoff", "VODKA", "Flavored Vodka", 1020, 1100, "750ml", 37.5],
    ["Magic Moments Verve Lemon", "Magic Moments", "VODKA", "Indian Vodka", 850, 920, "750ml", 42.8],
    ["Skyy Classic Vodka", "Skyy", "VODKA", "Imported Vodka", 1950, 2100, "750ml", 40],
    ["Finlandia Classic Vodka", "Finlandia", "VODKA", "Imported Vodka", 2100, 2250, "750ml", 40],
    // --- GIN (10) ---
    ["Hendrick's Scottish Botanical Gin", "Hendrick's", "GIN", "Botanical Gin", 4200, 4500, "750ml", 41.4],
    ["Bombay Sapphire London Dry Gin", "Bombay Sapphire", "GIN", "London Dry", 2550, 2750, "750ml", 40],
    ["Tanqueray London Dry Gin", "Tanqueray", "GIN", "London Dry", 2400, 2600, "750ml", 43.1],
    ["Beefeater London Dry Gin", "Beefeater", "GIN", "London Dry", 2100, 2250, "750ml", 40],
    ["Greater Than London Dry Gin", "Greater Than", "GIN", "Indian Craft Gin", 1150, 1250, "750ml", 40],
    ["Hapusa Himalayan Dry Gin", "Hapusa", "GIN", "Indian Craft Gin", 2650, 2850, "750ml", 43],
    ["Stranger & Sons Indian Craft Gin", "Stranger & Sons", "GIN", "Indian Craft Gin", 2200, 2400, "750ml", 42.8],
    ["Jaisalmer Indian Craft Gin", "Jaisalmer", "GIN", "Indian Craft Gin", 3400, 3650, "750ml", 43],
    ["Roku Japanese Craft Gin", "Roku", "GIN", "Japanese Gin", 4600, 4900, "750ml", 43],
    ["Gordon's Premium Pink Gin", "Gordon's", "GIN", "Flavored Gin", 2150, 2300, "750ml", 37.5],
    // --- RUM (10) ---
    ["Old Monk 7YO Very Old Vatted", "Old Monk", "RUM", "Dark Rum", 650, 700, "750ml", 42.8],
    ["Old Monk Legend Reserve", "Old Monk", "RUM", "Dark Rum", 1250, 1350, "750ml", 42.8],
    ["Bacardi Carta Blanca White Rum", "Bacardi", "RUM", "White Rum", 1150, 1250, "750ml", 42.8],
    ["Bacardi Limon Citrus Rum", "Bacardi", "RUM", "Flavored Rum", 1200, 1300, "750ml", 42.8],
    ["Bacardi Black Original Dark Rum", "Bacardi", "RUM", "Dark Rum", 1180, 1280, "750ml", 42.8],
    ["Captain Morgan Original Spiced", "Captain Morgan", "RUM", "Spiced Rum", 980, 1080, "750ml", 42.8],
    ["Malibu Caribbean Coconut Rum", "Malibu", "RUM", "Flavored Rum", 2100, 2250, "750ml", 21],
    ["Havana Club 7 Year Old Rum", "Havana Club", "RUM", "Dark Rum", 2350, 2550, "750ml", 40],
    ["Mount Gay Eclipse Barbados Rum", "Mount Gay", "RUM", "Gold Rum", 2800, 3050, "750ml", 40],
    ["Diplomático Reserva Exclusiva", "Diplomático", "RUM", "Dark Rum", 4900, 5200, "750ml", 40],
    // --- WINE (10) ---
    ["Jacob's Creek Shiraz Cabernet", "Jacob's Creek", "WINE", "Red Wine", 1350, 1500, "750ml", 13.5],
    ["Sula Dindori Reserve Shiraz", "Sula", "WINE", "Red Wine", 1450, 1600, "750ml", 13.5],
    ["Sula Sauvignon Blanc", "Sula", "WINE", "White Wine", 850, 950, "750ml", 12.5],
    ["Beringer Founders' Estate Cabernet", "Beringer", "WINE", "Red Wine", 2400, 2650, "750ml", 13.5],
    ["Fratelli Sette Signature Blend", "Fratelli", "WINE", "Red Wine", 1950, 2150, "750ml", 14.0],
    ["Yellow Tail Cabernet Sauvignon", "Yellow Tail", "WINE", "Red Wine", 1450, 1600, "750ml", 13.5],
    ["Moët & Chandon Impérial Brut", "Moët & Chandon", "WINE", "Champagne", 8200, 8800, "750ml", 12.0],
    ["Chandon Brut Sparkling Wine", "Chandon", "WINE", "Sparkling Wine", 2250, 2500, "750ml", 12.5],
    ["Campo Viejo Rioja Tempranillo", "Campo Viejo", "WINE", "Red Wine", 1750, 1950, "750ml", 13.5],
    ["Grover La Réserve Cabernet Shiraz", "Grover Zampa", "WINE", "Red Wine", 1250, 1400, "750ml", 13.5],
    // --- MIXERS (8) ---
    ["Schweppes Indian Tonic Water (6-Pack)", "Schweppes", "MIXERS", "Tonic Water", 390, 420, "6x250ml", 0],
    ["Schweppes Ginger Ale (6-Pack)", "Schweppes", "MIXERS", "Ginger Ale", 390, 420, "6x250ml", 0],
    ["Sepoy & Co. Indian Tonic (4-Pack)", "Sepoy & Co.", "MIXERS", "Craft Tonic", 380, 420, "4x200ml", 0],
    ["Sepoy & Co. Spiced Grapefruit (4-Pack)", "Sepoy & Co.", "MIXERS", "Craft Mixer", 380, 420, "4x200ml", 0],
    ["Red Bull Energy Drink (4-Pack)", "Red Bull", "MIXERS", "Energy Drink", 480, 500, "4x250ml", 0],
    ["Ocean Fruit Water Peach (4-Pack)", "Ocean", "MIXERS", "Flavored Water", 240, 260, "4x500ml", 0],
    ["Fever-Tree Mediterranean Tonic", "Fever-Tree", "MIXERS", "Premium Tonic", 520, 560, "4x200ml", 0],
    ["Coca-Cola Original Taste (6-Pack)", "Coca-Cola", "MIXERS", "Cola", 240, 240, "6x300ml", 0],
    // --- SNACKS (10) ---
    ["Lay's Classic Salted Potato Chips", "Lay's", "SNACKS", "Chips", 50, 50, "115g", 0],
    ["Lay's India's Magic Masala", "Lay's", "SNACKS", "Chips", 50, 50, "115g", 0],
    ["Doritos Sweet Chilli Nachos", "Doritos", "SNACKS", "Nachos", 60, 60, "130g", 0],
    ["Pringles Sour Cream & Onion", "Pringles", "SNACKS", "Potato Crisps", 115, 120, "107g", 0],
    ["Roasted Salted California Almonds", "Royal Crunch", "SNACKS", "Nuts", 350, 399, "200g", 0],
    ["Roasted Salted Jumbo Cashews", "Royal Crunch", "SNACKS", "Nuts", 390, 449, "200g", 0],
    ["Tong Garden Wasabi Green Peas", "Tong Garden", "SNACKS", "Bar Snacks", 160, 180, "180g", 0],
    ["4700BC Himalayan Salt Caramel Popcorn", "4700BC", "SNACKS", "Popcorn", 140, 150, "125g", 0],
    ["Haldiram's Punjabi Tadka Namkeen", "Haldiram's", "SNACKS", "Namkeen", 65, 70, "200g", 0],
    ["Cornitos Cheese & Herbs Nacho Crisps", "Cornitos", "SNACKS", "Nachos", 85, 90, "150g", 0],
];
function getSeedProducts() {
    return exports.RAW_CATALOG.map(([name, brand, category, subCategory, price, mrp, volume, abv], index) => {
        let imageUrl = exports.CATEGORY_IMAGES[category] || exports.CATEGORY_IMAGES.WHISKEY;
        if (category === 'SNACKS') {
            const isNut = subCategory.toLowerCase().includes('nut') || name.toLowerCase().includes('almond') || name.toLowerCase().includes('cashew');
            imageUrl = isNut ? exports.CATEGORY_IMAGES.SNACKS_NUTS : exports.CATEGORY_IMAGES.SNACKS_CHIPS;
        }
        const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
        const stock = 40 + ((index * 7) % 60); // 40-100 stock
        const ratingAvg = Number((4.3 + ((index * 13) % 7) * 0.1).toFixed(1)); // 4.3 - 4.9
        const ratingCount = 20 + ((index * 17) % 150);
        return {
            name,
            brand,
            category,
            subCategory,
            price,
            mrp,
            discount,
            volume,
            abv,
            description: `Premium ${name} by ${brand}. Carefully curated for DrinkIt connoisseurs with smooth notes and verified state excise compliance.`,
            images: [imageUrl],
            stock,
            tags: [category.toLowerCase(), subCategory.toLowerCase(), brand.toLowerCase().replace(/[^a-z0-9]/g, '')],
            pairings: [],
            ratings: {
                average: ratingAvg,
                count: ratingCount,
            },
            isActive: true,
        };
    });
}
exports.seedProductsList = getSeedProducts();
async function getSeedProductsAsync() {
    const imagesByCategory = await (0, imageFetcher_1.getCategoryImagesMap)();
    const categoryCursors = {};
    return exports.RAW_CATALOG.map(([name, brand, category, subCategory, price, mrp, volume, abv], index) => {
        const pool = imagesByCategory[category] || imageFetcher_1.VERIFIED_FALLBACKS[category] || [exports.CATEGORY_IMAGES[category] || exports.CATEGORY_IMAGES.WHISKEY];
        const cursor = categoryCursors[category] || 0;
        const imageUrl = pool[cursor % pool.length];
        categoryCursors[category] = cursor + 1;
        const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
        const stock = 40 + ((index * 7) % 60); // 40-100 stock
        const ratingAvg = Number((4.3 + ((index * 13) % 7) * 0.1).toFixed(1)); // 4.3 - 4.9
        const ratingCount = 20 + ((index * 17) % 150);
        return {
            name,
            brand,
            category,
            subCategory,
            price,
            mrp,
            discount,
            volume,
            abv,
            description: `Premium ${name} by ${brand}. Carefully curated for DrinkIt connoisseurs with smooth notes and verified state excise compliance.`,
            images: [imageUrl],
            stock,
            tags: [category.toLowerCase(), subCategory.toLowerCase(), brand.toLowerCase().replace(/[^a-z0-9]/g, '')],
            pairings: [],
            ratings: {
                average: ratingAvg,
                count: ratingCount,
            },
            isActive: true,
        };
    });
}
