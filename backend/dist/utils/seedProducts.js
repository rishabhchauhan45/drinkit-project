"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedProductsList = exports.RAW_CATALOG = exports.DISTINCT_CATEGORY_IMAGES = exports.PRODUCT_IMAGE_MAP = exports.SECONDARY_SNACK_IMAGE = exports.SECONDARY_WINE_IMAGE = exports.SECONDARY_WHISKEY_IMAGE = exports.HERO_BANNER_IMAGE = exports.CATEGORY_IMAGES = void 0;
exports.getSeedProducts = getSeedProducts;
exports.getSeedProductsAsync = getSeedProductsAsync;
// backend/src/utils/seedProducts.ts
const imageFetcher_1 = require("./imageFetcher");
exports.CATEGORY_IMAGES = {
    WHISKEY: "https://i.pinimg.com/736x/5f/90/da/5f90da480d9c0e0f84f1955ea7c98e50.jpg",
    BEER: "https://i.pinimg.com/736x/1c/b0/1d/1cb01d71a4e0ce1dc227ed10ffe2de97.jpg",
    WINE: "https://i.pinimg.com/736x/40/c7/36/40c73645274725de69af9c27f8d04a3d.jpg",
    VODKA: "https://i.pinimg.com/736x/af/3a/27/af3a278e9fecf6667f7ea637245b6b01.jpg",
    GIN: "https://i.pinimg.com/1200x/c1/37/0c/c1370cd7992c7df1dd77ef5d86f9b528.jpg",
    RUM: "https://i.pinimg.com/736x/af/e5/13/afe513b868fac9a117ecba7794eb5810.jpg",
    MIXERS: "https://i.pinimg.com/736x/0b/2e/ca/0b2eca549b25854f1985d96cfc3e54a8.jpg",
    SNACKS: "https://i.pinimg.com/736x/d2/11/e1/d211e1bc2426e5e00a58b2723d492893.jpg",
};
exports.HERO_BANNER_IMAGE = "https://i.pinimg.com/736x/9c/5d/45/9c5d45847e56f5b03b15bbc7519a723e.jpg";
exports.SECONDARY_WHISKEY_IMAGE = "https://i.pinimg.com/1200x/e3/de/6a/e3de6abc446c56aeacd7c4b9f053181e.jpg";
exports.SECONDARY_WINE_IMAGE = "https://i.pinimg.com/736x/9d/a3/7a/9da37aa15b6c26a7da1f2cb15058fec6.jpg";
exports.SECONDARY_SNACK_IMAGE = "https://i.pinimg.com/736x/7e/66/2a/7e662a039774aa3ece72ebc667256255.jpg";
exports.PRODUCT_IMAGE_MAP = {
    // --- WHISKEY (5 curated items) ---
    "Johnnie Walker Double Black": "https://i.pinimg.com/1200x/53/47/88/5347885b28ff558d579f12e17c12de20.jpg",
    "Jack Daniel's Old No. 7": "https://i.pinimg.com/736x/aa/d0/1f/aad01f5dd4293c88036f7f62b397ce56.jpg",
    "Jameson Black Barrel": "https://i.pinimg.com/736x/a7/d7/0b/a7d70b1698fb37a0a9a1052db1fda52e.jpg",
    "100 Pipers Deluxe 8YO": "https://i.pinimg.com/736x/b5/f2/09/b5f2095f7f38a657671e9e28226e6c84.jpg",
    "Black & White Blended Scotch": "https://i.pinimg.com/736x/3a/62/b2/3a62b2acedd1282906bc9520ea22e264.jpg",
    // --- BEER (18 items total, mapped across the 10 verified BEER links) ---
    "Corona Extra Mexican Lager (6-Pack)": "https://i.pinimg.com/736x/73/a8/cd/73a8cd34287269c488d20a0a7696e411.jpg",
    "Corona Extra Beer": "https://i.pinimg.com/736x/c4/66/19/c466198223f7daaa7574ec321c1639d5.jpg",
    "Hoegaarden Witbier (6-Pack)": "https://i.pinimg.com/736x/9c/5b/22/9c5b2241c82c98d2f3c7a7027715a10d.jpg",
    "Bira 91 White Wheat Beer (6-Pack)": "https://i.pinimg.com/736x/0c/96/7d/0c967d0f823df9ccd84341bb1f3c2e0e.jpg",
    "Bira 91 White Ale": "https://i.pinimg.com/736x/18/a7/0b/18a70b356c96354c806628d8ec86fd1a.jpg",
    "Bira 91 Blonde Summer Lager (6-Pack)": "https://i.pinimg.com/736x/6e/a9/cc/6ea9cc1fc577e9c53d778b26772d3974.jpg",
    "Kingfisher Ultra Max (6-Pack)": "https://i.pinimg.com/736x/98/29/08/98290844a715f84c8b213761ea3d25fa.jpg",
    "Simba Wit Belgian Wheat (6-Pack)": "https://i.pinimg.com/736x/e7/5b/c8/e75bc8dcdafe8cfe0fd56a80a63c7293.jpg",
    "Asahi Super Dry (6-Pack)": "https://i.pinimg.com/736x/9e/8c/12/9e8c1219b85723667438c7777f75b530.jpg",
    "Kingfisher Premium Lager": "https://i.pinimg.com/736x/ec/7b/99/ec7b99de880d7a49916466048274bc11.jpg",
    // --- VODKA (12 mapped items) ---
    "Grey Goose Original French Vodka": "https://i.pinimg.com/736x/1f/93/62/1f9362db4d7a7d28ba8f43fe73d4bf86.jpg",
    "Absolut Original Swedish Vodka": "https://i.pinimg.com/736x/e8/58/09/e8580941d8c6e5435f45f8715c8b61c9.jpg",
    "Absolut Vodka": "https://i.pinimg.com/736x/af/3a/27/af3a278e9fecf6667f7ea637245b6b01.jpg",
    "Absolut Citron Vodka": "https://i.pinimg.com/736x/36/4c/37/364c373c2b2ea818f632c986ce23c2f2.jpg",
    "Absolut Raspberri Vodka": "https://i.pinimg.com/736x/97/ab/6d/97ab6d5a8d9eed2dd795e5836b3aaed3.jpg",
    "Belvedere Pure Polish Vodka": "https://i.pinimg.com/736x/cb/a1/8b/cba18b9fa8b0f5e4c37f7ef63c7d8cae.jpg",
    "Ciroc Ultra-Premium Vodka": "https://i.pinimg.com/736x/ef/cc/f8/efccf8f96467d8dd03d0084f4c5a6377.jpg",
    "Ketel One Dutch Vodka": "https://i.pinimg.com/736x/40/67/0b/40670bc2eee936aec5c556ff6bf3262d.jpg",
    "Smirnoff No. 21 Red Vodka": "https://i.pinimg.com/736x/b2/66/ca/b266cafa1483ba1a4a956881d03e51cf.jpg",
    "Magic Moments Verve Lemon": "https://i.pinimg.com/236x/02/85/c5/0285c5b6258bd08fa7b66e83eb77145e.jpg",
    "Magic Moments Vodka": "https://i.pinimg.com/736x/9a/b6/96/9ab6969cbb41e41bd95973bcbc8ccc6f.jpg",
    "Skyy Classic Vodka": "https://i.pinimg.com/736x/3b/46/d2/3b46d2a16462a448c4e524284829fc2c.jpg",
    // --- GIN (9 mapped items) ---
    "Hendrick's Scottish Botanical Gin": "https://i.pinimg.com/236x/ac/fe/09/acfe098d08d911df420c28a751d09bdf.jpg",
    "Bombay Sapphire London Dry Gin": "https://i.pinimg.com/236x/ec/b6/9f/ecb69fa1f493486ec06889b06d90487c.jpg",
    "Bombay Sapphire": "https://i.pinimg.com/236x/ec/b6/9f/ecb69fa1f493486ec06889b06d90487c.jpg",
    "Tanqueray London Dry Gin": "https://i.pinimg.com/736x/44/a1/14/44a11493e30b362b1b90d606adff358c.jpg",
    "Beefeater London Dry Gin": "https://i.pinimg.com/736x/13/13/9d/13139d1faa28b4799e2433f7942235d4.jpg",
    "Greater Than London Dry Gin": "https://i.pinimg.com/736x/57/46/23/57462383b0b999cf371255c0ed62e559.jpg",
    "Jaisalmer Indian Craft Gin": "https://i.pinimg.com/236x/ff/47/0d/ff470d3ae73fe41ea2edba5ea02c2b86.jpg",
    "Roku Japanese Craft Gin": "https://i.pinimg.com/736x/f8/76/91/f87691749ba5ddd4e448b6e5d1e72cb6.jpg",
    "Blue Riband Premium London Dry Gin": "https://i.pinimg.com/736x/c3/b7/0c/c3b70c9a8a65a90236aaf9a867d21636.jpg",
    // --- RUM ---
    "Old Monk 7YO Very Old Vatted": "https://i.pinimg.com/736x/6e/d4/70/6ed470131c9a1fe4d742a3de7d9a7f95.jpg",
    "Old Monk XXX Rum": "https://i.pinimg.com/736x/eb/7d/17/eb7d17e2f217ea779bf7737c49e33f6d.jpg",
    "Bacardi Carta Blanca White Rum": "https://i.pinimg.com/736x/a8/20/99/a82099ac336c6ecc00d4c0829ab85f8a.jpg",
    "Bacardi Carta Blanca": "https://i.pinimg.com/736x/a8/20/99/a82099ac336c6ecc00d4c0829ab85f8a.jpg",
    "Captain Morgan Original Spiced": "https://i.pinimg.com/236x/28/62/f7/2862f7b2351efefd5088f869368d3b72.jpg",
    "Captain Morgan Original Spiced Gold": "https://i.pinimg.com/236x/28/62/f7/2862f7b2351efefd5088f869368d3b72.jpg",
    "Havana Club 7 Year Old Rum": "https://i.pinimg.com/736x/8b/6c/7a/8b6c7ab486f2cca9f4ff73944f46fb5b.jpg",
    "Mount Gay Eclipse Barbados Rum": "https://i.pinimg.com/736x/dc/b0/a4/dcb0a49de6183e4cd2964a09d5c35206.jpg",
    // --- WINE ---
    "Jacob's Creek Shiraz Cabernet": "https://i.pinimg.com/736x/c2/80/d8/c280d8ee26c77ebbb3672ef5f0f8253d.jpg",
    "Beringer Founders' Estate Cabernet": "https://i.pinimg.com/736x/4c/42/bd/4c42bd19b2453ca60e794951d5109f37.jpg",
    "Fratelli Sette Signature Blend": "https://i.pinimg.com/1200x/e3/65/ce/e365cea1d40ba772c0ee124df584be34.jpg",
    "Campo Viejo Rioja Tempranillo": "https://i.pinimg.com/736x/37/af/7a/37af7af62474626afd952616cdfc37ab.jpg",
    "Yellow Tail Cabernet Sauvignon": "https://i.pinimg.com/736x/9d/a3/7a/9da37aa15b6c26a7da1f2cb15058fec6.jpg",
    // --- MIXERS ---
    "Schweppes Indian Tonic Water (6-Pack)": "https://i.pinimg.com/736x/56/ec/5a/56ec5aa252a4d9d1fbcab7650f8411f1.jpg",
    "Schweppes Ginger Ale (6-Pack)": "https://i.pinimg.com/736x/9d/e3/cf/9de3cf913b6dd3bf31efeca0e2602a82.jpg",
    "Sepoy & Co. Indian Tonic (4-Pack)": "https://i.pinimg.com/1200x/e8/69/a9/e869a9f97ba12f61969930b606617ca8.jpg",
    "Red Bull Energy Drink (4-Pack)": "https://i.pinimg.com/736x/1f/d2/1e/1fd21e289af91fffb8f4c8036a5ba4bf.jpg",
    "Ocean Fruit Water Peach (4-Pack)": "https://i.pinimg.com/736x/1c/7f/f3/1c7ff32a6445a9f3820f647e215d2651.jpg",
    "Fever-Tree Mediterranean Tonic": "https://i.pinimg.com/236x/dc/ee/25/dcee2569a39bb88651b7b38950c3ac29.jpg",
    "Coca-Cola Original Taste (6-Pack)": "https://i.pinimg.com/736x/62/a2/87/62a2870ed9bd32e9dc0fe315be14376c.jpg",
    // --- SNACKS ---
    "Lay's Classic Salted Potato Chips": "https://i.pinimg.com/736x/e6/b9/dc/e6b9dcab128a09c17f6798062c6b1007.jpg",
    "Lay's India's Magic Masala": "https://i.pinimg.com/736x/31/0d/c2/310dc2bda7fb70e8884a01bf46baa9ec.jpg",
    "Lay's Magic Masala Chips": "https://i.pinimg.com/736x/31/0d/c2/310dc2bda7fb70e8884a01bf46baa9ec.jpg",
    "Doritos Sweet Chilli Nachos": "https://i.pinimg.com/736x/04/27/fa/0427faff2631120b6f19830d480d6922.jpg",
    "Doritos Nacho Cheese": "https://i.pinimg.com/736x/73/bc/69/73bc69512465e0adf3519f62397db5f0.jpg",
    "Pringles Sour Cream & Onion": "https://i.pinimg.com/736x/25/a0/e9/25a0e93bb8cc015ad64ee6859bc14c91.jpg",
    "Roasted Salted California Almonds": "https://i.pinimg.com/736x/2a/3c/89/2a3c89dd1edf49b4c54431c043fd7a29.jpg",
    "Roasted Salted Peanuts": "https://i.pinimg.com/736x/db/a2/d9/dba2d92f64f42e63d716dd3ac66e193b.jpg",
    "Tong Garden Wasabi Green Peas": "https://i.pinimg.com/736x/e2/58/5c/e2585cd7b58927575b996cad6a9e4245.jpg",
    "4700BC Himalayan Salt Caramel Popcorn": "https://i.pinimg.com/736x/2c/2c/b9/2c2cb97f67770c5dc230187bf42d1be9.jpg",
    "ACT II Butter Popcorn": "https://i.pinimg.com/736x/bc/6e/61/bc6e619017b96e40d34309f8e96bb891.jpg",
    "Haldiram's Punjabi Tadka Namkeen": "https://i.pinimg.com/736x/59/c8/48/59c848adbcea2cb3b26856871a8794ee.jpg",
    "Haldiram's Aloo Bhujia": "https://i.pinimg.com/736x/11/aa/85/11aa85d21806540685fcdb15d9f842bd.jpg",
    "Cornitos Cheese & Herbs Nacho Crisps": "https://i.pinimg.com/736x/06/fa/3a/06fa3a233ef1651464062d1a0676429e.jpg",
    "Kurkure Masala Munch": "https://i.pinimg.com/736x/b5/9e/75/b59e754b64c300065b245d3426ea6759.jpg",
    "Bingo Mad Angles": "https://i.pinimg.com/736x/76/8f/ed/768fed018a728c8c7afda909b819503f.jpg",
    "Diet Mixture": "https://i.pinimg.com/736x/81/cb/f1/81cbf10a4184c5a376ea37647d20c38d.jpg",
    "Too Yumm! Multigrain Chips": "https://i.pinimg.com/736x/82/bc/e1/82bce1a99b259a7a362a31cf24c1a813.jpg",
    "Bikaji Bhujia Sev": "https://i.pinimg.com/736x/ad/2e/5a/ad2e5a93f1ef3259294d472e0770409c.jpg",
    "Makhanas (Fox Nuts)": "https://i.pinimg.com/736x/db/90/4e/db904e7df1648925fb1d17a8ccd1726f.jpg",
    "Cheetos Cheese Puffs": "https://i.pinimg.com/736x/86/ac/ce/86acce16556ab0813f76e9eef23046df.jpg",
    "Roasted Salted Jumbo Cashews": "https://i.pinimg.com/736x/7e/66/2a/7e662a039774aa3ece72ebc667256255.jpg",
};
const SECONDARY_IMAGES_BY_PRODUCT = {
    "Fratelli Sette Signature Blend": "https://i.pinimg.com/736x/fd/b5/ad/fdb5ade53883d8ae3ff944f8e6b2b113.jpg",
};
exports.DISTINCT_CATEGORY_IMAGES = {
    BEER: [
        "https://i.pinimg.com/736x/73/a8/cd/73a8cd34287269c488d20a0a7696e411.jpg",
        "https://i.pinimg.com/736x/c4/66/19/c466198223f7daaa7574ec321c1639d5.jpg",
        "https://i.pinimg.com/736x/9c/5b/22/9c5b2241c82c98d2f3c7a7027715a10d.jpg",
        "https://i.pinimg.com/736x/0c/96/7d/0c967d0f823df9ccd84341bb1f3c2e0e.jpg",
        "https://i.pinimg.com/736x/18/a7/0b/18a70b356c96354c806628d8ec86fd1a.jpg",
        "https://i.pinimg.com/736x/6e/a9/cc/6ea9cc1fc577e9c53d778b26772d3974.jpg",
        "https://i.pinimg.com/736x/98/29/08/98290844a715f84c8b213761ea3d25fa.jpg",
        "https://i.pinimg.com/736x/e7/5b/c8/e75bc8dcdafe8cfe0fd56a80a63c7293.jpg",
        "https://i.pinimg.com/736x/9e/8c/12/9e8c1219b85723667438c7777f75b530.jpg",
        "https://i.pinimg.com/736x/ec/7b/99/ec7b99de880d7a49916466048274bc11.jpg",
    ],
    VODKA: [
        "https://i.pinimg.com/736x/1f/93/62/1f9362db4d7a7d28ba8f43fe73d4bf86.jpg",
        "https://i.pinimg.com/736x/e8/58/09/e8580941d8c6e5435f45f8715c8b61c9.jpg",
        "https://i.pinimg.com/736x/af/3a/27/af3a278e9fecf6667f7ea637245b6b01.jpg",
        "https://i.pinimg.com/736x/36/4c/37/364c373c2b2ea818f632c986ce23c2f2.jpg",
        "https://i.pinimg.com/736x/97/ab/6d/97ab6d5a8d9eed2dd795e5836b3aaed3.jpg",
        "https://i.pinimg.com/736x/cb/a1/8b/cba18b9fa8b0f5e4c37f7ef63c7d8cae.jpg",
        "https://i.pinimg.com/736x/ef/cc/f8/efccf8f96467d8dd03d0084f4c5a6377.jpg",
        "https://i.pinimg.com/736x/40/67/0b/40670bc2eee936aec5c556ff6bf3262d.jpg",
        "https://i.pinimg.com/736x/b2/66/ca/b266cafa1483ba1a4a956881d03e51cf.jpg",
        "https://i.pinimg.com/236x/02/85/c5/0285c5b6258bd08fa7b66e83eb77145e.jpg",
        "https://i.pinimg.com/736x/9a/b6/96/9ab6969cbb41e41bd95973bcbc8ccc6f.jpg",
        "https://i.pinimg.com/736x/3b/46/d2/3b46d2a16462a448c4e524284829fc2c.jpg",
    ],
    GIN: [
        "https://i.pinimg.com/236x/ac/fe/09/acfe098d08d911df420c28a751d09bdf.jpg",
        "https://i.pinimg.com/236x/ec/b6/9f/ecb69fa1f493486ec06889b06d90487c.jpg",
        "https://i.pinimg.com/736x/44/a1/14/44a11493e30b362b1b90d606adff358c.jpg",
        "https://i.pinimg.com/736x/13/13/9d/13139d1faa28b4799e2433f7942235d4.jpg",
        "https://i.pinimg.com/736x/57/46/23/57462383b0b999cf371255c0ed62e559.jpg",
        "https://i.pinimg.com/236x/ff/47/0d/ff470d3ae73fe41ea2edba5ea02c2b86.jpg",
        "https://i.pinimg.com/736x/f8/76/91/f87691749ba5ddd4e448b6e5d1e72cb6.jpg",
        "https://i.pinimg.com/736x/c3/b7/0c/c3b70c9a8a65a90236aaf9a867d21636.jpg",
    ],
    RUM: [
        "https://images.openfoodfacts.org/images/products/500/029/922/3017/front_de.80.400.jpg",
        "https://images.openfoodfacts.org/images/products/301/299/002/6301/front_fr.14.400.jpg",
        "https://images.openfoodfacts.org/images/products/081/349/700/6215/front_en.10.400.jpg",
        "https://images.openfoodfacts.org/images/products/500/028/103/1033/front_fr.22.400.jpg",
        "https://images.openfoodfacts.org/images/products/337/745/000/0018/front_fr.6.400.jpg",
        "https://images.openfoodfacts.org/images/products/500/029/922/3055/front_en.12.400.jpg",
        "https://images.openfoodfacts.org/images/products/480/901/515/7183/front_fr.4.400.jpg",
        "https://images.openfoodfacts.org/images/products/841/002/470/0015/front_en.34.400.jpg",
        "https://images.openfoodfacts.org/images/products/841/002/471/0328/front_fr.14.400.jpg",
        "https://images.openfoodfacts.org/images/products/325/553/750/3075/front_fr.7.400.jpg",
    ],
    WINE: [
        "https://images.openfoodfacts.org/images/products/314/859/201/0513/front_fr.24.400.jpg",
        "https://images.openfoodfacts.org/images/products/321/120/343/3220/front_fr.16.400.jpg",
        "https://images.openfoodfacts.org/images/products/405/648/964/4095/front_en.10.400.jpg",
        "https://images.openfoodfacts.org/images/products/317/552/001/8716/front_fr.3.400.jpg",
        "https://images.openfoodfacts.org/images/products/353/665/050/1002/front_en.26.400.jpg",
        "https://images.openfoodfacts.org/images/products/841/030/210/6300/front_en.14.400.jpg",
        "https://images.openfoodfacts.org/images/products/841/053/720/0422/front_es.18.400.jpg",
        "https://images.openfoodfacts.org/images/products/326/215/163/7758/front_fr.9.400.jpg",
        "https://images.openfoodfacts.org/images/products/841/026/127/1101/front_es.21.400.jpg",
        "https://images.openfoodfacts.org/images/products/000/002/013/3177/front_en.7.400.jpg",
    ],
    MIXERS: [
        "https://images.openfoodfacts.org/images/products/544/900/005/4227/front_en.563.400.jpg",
        "https://images.openfoodfacts.org/images/products/544/900/021/4799/front_en.363.400.jpg",
        "https://images.openfoodfacts.org/images/products/544/900/021/4911/front_fr.335.400.jpg",
        "https://images.openfoodfacts.org/images/products/544/900/000/0996/front_en.1129.400.jpg",
        "https://images.openfoodfacts.org/images/products/544/900/000/0439/front_en.292.400.jpg",
        "https://images.openfoodfacts.org/images/products/544/900/013/3328/front_en.316.400.jpg",
        "https://images.openfoodfacts.org/images/products/544/900/013/1805/front_en.810.400.jpg",
        "https://images.openfoodfacts.org/images/products/000/005/449/1472/front_en.801.400.jpg",
    ],
    SNACKS: [
        "https://images.openfoodfacts.org/images/products/896/600/003/9605/front_en.3.400.jpg",
        "https://images.openfoodfacts.org/images/products/762/221/044/9283/front_en.605.400.jpg",
        "https://images.openfoodfacts.org/images/products/304/692/002/9759/front_en.544.400.jpg",
        "https://images.openfoodfacts.org/images/products/000/000/617/5700/front_fr.90.400.jpg",
        "https://images.openfoodfacts.org/images/products/317/568/001/1480/front_fr.325.400.jpg",
        "https://images.openfoodfacts.org/images/products/304/692/002/2651/front_en.159.400.jpg",
        "https://images.openfoodfacts.org/images/products/304/692/002/2606/front_en.102.400.jpg",
        "https://images.openfoodfacts.org/images/products/611/103/100/5064/front_fr.56.400.jpg",
        "https://images.openfoodfacts.org/images/products/322/982/010/0234/front_fr.246.400.jpg",
        "https://images.openfoodfacts.org/images/products/328/423/000/6408/front_en.160.400.jpg",
    ],
};
// Format: [name, brand, category, subCategory, priceINR, mrpINR, volume, abv]
exports.RAW_CATALOG = [
    // --- WHISKEY (5 curated items) ---
    ["Johnnie Walker Double Black", "Johnnie Walker", "WHISKEY", "Blended Scotch", 5200, 5600, "750ml", 40],
    ["Jack Daniel's Old No. 7", "Jack Daniel's", "WHISKEY", "Tennessee Whiskey", 3450, 3750, "750ml", 40],
    ["Jameson Black Barrel", "Jameson", "WHISKEY", "Irish Whiskey", 3900, 4250, "750ml", 40],
    ["100 Pipers Deluxe 8YO", "100 Pipers", "WHISKEY", "Blended Scotch", 1750, 1920, "750ml", 42.8],
    ["Black & White Blended Scotch", "Black & White", "WHISKEY", "Blended Scotch", 1850, 2050, "750ml", 40],
    // --- BEER (EXACTLY 18 items) ---
    ["Corona Extra Mexican Lager (6-Pack)", "Corona", "BEER", "Lager", 1200, 1320, "6x330ml", 4.5],
    ["Corona Extra Beer", "Corona", "BEER", "Lager", 210, 230, "355ml", 4.5],
    ["Hoegaarden Witbier (6-Pack)", "Hoegaarden", "BEER", "Wheat Beer", 1140, 1260, "6x330ml", 4.9],
    ["Bira 91 White Wheat Beer (6-Pack)", "Bira 91", "BEER", "Wheat Beer", 840, 900, "6x330ml", 4.9],
    ["Bira 91 White Ale", "Bira 91", "BEER", "Wheat Beer", 150, 165, "330ml", 4.9],
    ["Bira 91 Blonde Summer Lager (6-Pack)", "Bira 91", "BEER", "Lager", 780, 840, "6x330ml", 4.5],
    ["Kingfisher Ultra Max (6-Pack)", "Kingfisher", "BEER", "Strong Beer", 960, 1050, "6x500ml", 6.5],
    ["Simba Wit Belgian Wheat (6-Pack)", "Simba", "BEER", "Craft Beer", 870, 960, "6x330ml", 4.5],
    ["Asahi Super Dry (6-Pack)", "Asahi", "BEER", "Japanese Lager", 1320, 1440, "6x330ml", 5.0],
    ["Kingfisher Premium Lager", "Kingfisher", "BEER", "Lager", 135, 150, "500ml", 4.8],
    ["Bira 91 Boom Super Strong (6-Pack)", "Bira 91", "BEER", "Strong Beer", 780, 840, "6x500ml", 7.0],
    ["Budweiser Magnum Strong (6-Pack)", "Budweiser", "BEER", "Strong Beer", 990, 1080, "6x500ml", 6.5],
    ["Budweiser Premium Lager (6-Pack)", "Budweiser", "BEER", "Lager", 900, 990, "6x500ml", 5.0],
    ["Heineken Silver Lager (6-Pack)", "Heineken", "BEER", "Lager", 1020, 1140, "6x330ml", 4.0],
    ["Heineken Lager Beer", "Heineken", "BEER", "Lager", 175, 195, "330ml", 5.0],
    ["Carlsberg Elephant Strong (6-Pack)", "Carlsberg", "BEER", "Strong Beer", 900, 990, "6x500ml", 7.0],
    ["Tuborg Strong Beer (6-Pack)", "Tuborg", "BEER", "Strong Beer", 840, 900, "6x500ml", 7.0],
    ["Stella Artois Premium Lager (6-Pack)", "Stella Artois", "BEER", "Lager", 1260, 1380, "6x330ml", 5.0],
    // --- VODKA (12 mapped items) ---
    ["Grey Goose Original French Vodka", "Grey Goose", "VODKA", "Premium Vodka", 4400, 4800, "750ml", 40],
    ["Absolut Original Swedish Vodka", "Absolut", "VODKA", "Imported Vodka", 2250, 2450, "750ml", 40],
    ["Absolut Vodka", "Absolut", "VODKA", "Imported Vodka", 2250, 2450, "750ml", 40],
    ["Absolut Citron Vodka", "Absolut", "VODKA", "Flavored Vodka", 2350, 2550, "750ml", 40],
    ["Absolut Raspberri Vodka", "Absolut", "VODKA", "Flavored Vodka", 2400, 2600, "750ml", 40],
    ["Belvedere Pure Polish Vodka", "Belvedere", "VODKA", "Luxury Vodka", 4500, 4950, "750ml", 40],
    ["Ciroc Ultra-Premium Vodka", "Ciroc", "VODKA", "Grape Vodka", 4300, 4700, "750ml", 40],
    ["Ketel One Dutch Vodka", "Ketel One", "VODKA", "Imported Vodka", 2800, 3050, "750ml", 40],
    ["Smirnoff No. 21 Red Vodka", "Smirnoff", "VODKA", "Classic Vodka", 1250, 1380, "750ml", 42.8],
    ["Magic Moments Verve Lemon", "Magic Moments", "VODKA", "Indian Vodka", 950, 1050, "750ml", 42.8],
    ["Magic Moments Vodka", "Radico Khaitan", "VODKA", "Indian Vodka", 750, 820, "750ml", 42.8],
    ["Skyy Classic Vodka", "Skyy", "VODKA", "Imported Vodka", 1650, 1800, "750ml", 40],
    // --- GIN (9 mapped items) ---
    ["Hendrick's Scottish Botanical Gin", "Hendrick's", "GIN", "Botanical Gin", 4600, 5000, "750ml", 41.4],
    ["Bombay Sapphire London Dry Gin", "Bombay Sapphire", "GIN", "London Dry", 2750, 3000, "750ml", 40],
    ["Bombay Sapphire", "Bombay Sapphire", "GIN", "London Dry", 2750, 3000, "750ml", 40],
    ["Tanqueray London Dry Gin", "Tanqueray", "GIN", "London Dry", 2650, 2900, "750ml", 43.1],
    ["Beefeater London Dry Gin", "Beefeater", "GIN", "London Dry", 2300, 2500, "750ml", 40],
    ["Greater Than London Dry Gin", "Greater Than", "GIN", "Indian Craft Gin", 1350, 1480, "750ml", 40],
    ["Jaisalmer Indian Craft Gin", "Jaisalmer", "GIN", "Indian Craft Gin", 3400, 3750, "750ml", 43],
    ["Roku Japanese Craft Gin", "Roku", "GIN", "Japanese Gin", 4200, 4600, "750ml", 43],
    ["Blue Riband Premium London Dry Gin", "United Spirits", "GIN", "London Dry", 750, 820, "750ml", 42.8],
    // --- RUM (All existing preserved) ---
    ["Old Monk 7YO Very Old Vatted", "Old Monk", "RUM", "Dark Rum", 680, 750, "750ml", 42.8],
    ["Old Monk XXX Rum", "Old Monk", "RUM", "Dark Rum", 620, 680, "750ml", 42.8],
    ["Old Monk Legend Reserve", "Old Monk", "RUM", "Dark Rum", 1250, 1380, "750ml", 42.8],
    ["Bacardi Carta Blanca White Rum", "Bacardi", "RUM", "White Rum", 1150, 1250, "750ml", 42.8],
    ["Bacardi Limon Citrus Rum", "Bacardi", "RUM", "Flavored Rum", 1200, 1320, "750ml", 42.8],
    ["Bacardi Black Original Dark Rum", "Bacardi", "RUM", "Dark Rum", 1180, 1290, "750ml", 42.8],
    ["Captain Morgan Original Spiced", "Captain Morgan", "RUM", "Spiced Rum", 1050, 1150, "750ml", 42.8],
    ["Malibu Caribbean Coconut Rum", "Malibu", "RUM", "Flavored Rum", 1950, 2150, "750ml", 21],
    ["Havana Club 7 Year Old Rum", "Havana Club", "RUM", "Dark Rum", 2950, 3250, "750ml", 40],
    ["Mount Gay Eclipse Barbados Rum", "Mount Gay", "RUM", "Gold Rum", 2600, 2850, "750ml", 40],
    ["Diplomático Reserva Exclusiva", "Diplomático", "RUM", "Dark Rum", 5400, 5900, "750ml", 40],
    // --- WINE (All existing preserved) ---
    ["Jacob's Creek Shiraz Cabernet", "Jacob's Creek", "WINE", "Red Wine", 1450, 1600, "750ml", 13.5],
    ["Jacob's Creek Classic Shiraz", "Jacob's Creek", "WINE", "Red Wine", 1450, 1600, "750ml", 13.5],
    ["Sula Dindori Reserve Shiraz", "Sula", "WINE", "Red Wine", 1250, 1380, "750ml", 13.5],
    ["Sula Sauvignon Blanc", "Sula", "WINE", "White Wine", 950, 1050, "750ml", 12.5],
    ["Sula Chenin Blanc", "Sula Vineyards", "WINE", "White Wine", 950, 1050, "750ml", 12.0],
    ["Beringer Founders' Estate Cabernet", "Beringer", "WINE", "Red Wine", 2100, 2350, "750ml", 13.5],
    ["Fratelli Sette Signature Blend", "Fratelli", "WINE", "Red Wine", 1950, 2150, "750ml", 14.0],
    ["Yellow Tail Cabernet Sauvignon", "Yellow Tail", "WINE", "Red Wine", 1450, 1600, "750ml", 13.5],
    ["Moët & Chandon Impérial Brut", "Moët & Chandon", "WINE", "Champagne", 6800, 7400, "750ml", 12.0],
    ["Chandon Brut Sparkling Wine", "Chandon", "WINE", "Sparkling Wine", 1650, 1850, "750ml", 12.5],
    ["Campo Viejo Rioja Tempranillo", "Campo Viejo", "WINE", "Red Wine", 2250, 2500, "750ml", 13.5],
    ["Grover La Réserve Cabernet Shiraz", "Grover Zampa", "WINE", "Red Wine", 1250, 1380, "750ml", 13.5],
    // --- MIXERS (All existing preserved) ---
    ["Schweppes Indian Tonic Water (6-Pack)", "Schweppes", "MIXERS", "Tonic Water", 360, 390, "6x250ml", 0],
    ["Schweppes Ginger Ale (6-Pack)", "Schweppes", "MIXERS", "Ginger Ale", 360, 390, "6x250ml", 0],
    ["Sepoy & Co. Indian Tonic (4-Pack)", "Sepoy & Co.", "MIXERS", "Craft Tonic", 380, 420, "4x200ml", 0],
    ["Sepoy & Co. Spiced Grapefruit (4-Pack)", "Sepoy & Co.", "MIXERS", "Craft Mixer", 380, 420, "4x200ml", 0],
    ["Red Bull Energy Drink (4-Pack)", "Red Bull", "MIXERS", "Energy Drink", 480, 520, "4x250ml", 0],
    ["Ocean Fruit Water Peach (4-Pack)", "Ocean", "MIXERS", "Flavored Water", 240, 260, "4x500ml", 0],
    ["Fever-Tree Mediterranean Tonic", "Fever-Tree", "MIXERS", "Premium Tonic", 220, 245, "4x200ml", 0],
    ["Coca-Cola Original Taste (6-Pack)", "Coca-Cola", "MIXERS", "Cola", 240, 260, "6x300ml", 0],
    // --- SNACKS (All existing preserved) ---
    ["Lay's Classic Salted Potato Chips", "Lay's", "SNACKS", "Chips", 50, 55, "115g", 0],
    ["Lay's India's Magic Masala", "Lay's", "SNACKS", "Chips", 50, 55, "115g", 0],
    ["Doritos Sweet Chilli Nachos", "Doritos", "SNACKS", "Nachos", 90, 99, "130g", 0],
    ["Doritos Nacho Cheese", "Doritos", "SNACKS", "Nachos", 90, 99, "130g", 0],
    ["Pringles Sour Cream & Onion", "Pringles", "SNACKS", "Potato Crisps", 125, 140, "107g", 0],
    ["Roasted Salted California Almonds", "Royal Crunch", "SNACKS", "Nuts", 280, 320, "200g", 0],
    ["Roasted Salted Jumbo Cashews", "Royal Crunch", "SNACKS", "Nuts", 340, 380, "200g", 0],
    ["Roasted Salted Peanuts", "Royal Crunch", "SNACKS", "Nuts", 85, 95, "150g", 0],
    ["Tong Garden Wasabi Green Peas", "Tong Garden", "SNACKS", "Bar Snacks", 140, 155, "180g", 0],
    ["4700BC Himalayan Salt Caramel Popcorn", "4700BC", "SNACKS", "Popcorn", 160, 175, "125g", 0],
    ["ACT II Butter Popcorn", "ACT II", "SNACKS", "Popcorn", 60, 65, "90g", 0],
    ["Haldiram's Punjabi Tadka Namkeen", "Haldiram's", "SNACKS", "Namkeen", 95, 105, "200g", 0],
    ["Haldiram's Aloo Bhujia", "Haldiram's", "SNACKS", "Namkeen", 95, 105, "200g", 0],
    ["Cornitos Cheese & Herbs Nacho Crisps", "Cornitos", "SNACKS", "Nachos", 95, 105, "150g", 0],
    ["Cornitos Jalapeno Nachos", "Cornitos", "SNACKS", "Nachos", 95, 105, "150g", 0],
    ["Kurkure Masala Munch", "Kurkure", "SNACKS", "Bar Snacks", 40, 45, "85g", 0],
    ["Bingo Mad Angles", "Bingo", "SNACKS", "Chips", 45, 50, "80g", 0],
    ["Diet Mixture", "Haldiram's", "SNACKS", "Namkeen", 80, 90, "200g", 0],
    ["Too Yumm! Multigrain Chips", "Too Yumm!", "SNACKS", "Chips", 45, 50, "75g", 0],
    ["Bikanervala Moong Dal", "Bikanervala", "SNACKS", "Namkeen", 90, 100, "200g", 0],
    ["Bikaji Bhujia Sev", "Bikaji", "SNACKS", "Namkeen", 95, 105, "200g", 0],
    ["Makhanas (Fox Nuts)", "Healthy Alternatives", "SNACKS", "Bar Snacks", 150, 170, "100g", 0],
    ["Cheetos Cheese Puffs", "Cheetos", "SNACKS", "Bar Snacks", 60, 65, "70g", 0],
];
function resolveProductImages(name, category, pool, cursor) {
    const primaryImage = exports.PRODUCT_IMAGE_MAP[name] || pool[cursor % pool.length];
    const categoryFallback = exports.CATEGORY_IMAGES[category] || exports.SECONDARY_WHISKEY_IMAGE;
    const secondaryOverride = SECONDARY_IMAGES_BY_PRODUCT[name];
    if (category === 'WHISKEY') {
        return [primaryImage, exports.SECONDARY_WHISKEY_IMAGE];
    }
    if (secondaryOverride) {
        return [primaryImage, secondaryOverride, categoryFallback];
    }
    if (category === 'WINE' && primaryImage !== exports.SECONDARY_WINE_IMAGE) {
        return [primaryImage, exports.SECONDARY_WINE_IMAGE, categoryFallback];
    }
    if (category === 'SNACKS' && primaryImage !== exports.SECONDARY_SNACK_IMAGE) {
        return [primaryImage, exports.SECONDARY_SNACK_IMAGE, categoryFallback];
    }
    return [primaryImage, categoryFallback];
}
function buildSeedProduct(entry, index, images) {
    const [name, brand, category, subCategory, price, mrp, volume, abv] = entry;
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
        images,
        stock,
        tags: [category.toLowerCase(), subCategory.toLowerCase(), brand.toLowerCase().replace(/[^a-z0-9]/g, '')],
        pairings: [],
        ratings: {
            average: ratingAvg,
            count: ratingCount,
        },
        isActive: true,
    };
}
function getSeedProducts() {
    const categoryCursors = {};
    return exports.RAW_CATALOG.map((entry, index) => {
        const [name, , category] = entry;
        const pool = exports.DISTINCT_CATEGORY_IMAGES[category] || [exports.CATEGORY_IMAGES[category] || exports.CATEGORY_IMAGES.WHISKEY];
        const cursor = categoryCursors[category] || 0;
        const images = resolveProductImages(name, category, pool, cursor);
        categoryCursors[category] = cursor + 1;
        return buildSeedProduct(entry, index, images);
    });
}
exports.seedProductsList = getSeedProducts();
async function getSeedProductsAsync() {
    const imagesByCategory = await (0, imageFetcher_1.getCategoryImagesMap)();
    const categoryCursors = {};
    return exports.RAW_CATALOG.map((entry, index) => {
        const [name, , category] = entry;
        const distinctPool = exports.DISTINCT_CATEGORY_IMAGES[category];
        const fallbackPool = imagesByCategory[category] || imageFetcher_1.VERIFIED_FALLBACKS[category] || [exports.CATEGORY_IMAGES[category] || exports.CATEGORY_IMAGES.WHISKEY];
        const pool = distinctPool && distinctPool.length > 0 ? distinctPool : fallbackPool;
        const cursor = categoryCursors[category] || 0;
        const images = resolveProductImages(name, category, pool, cursor);
        categoryCursors[category] = cursor + 1;
        return buildSeedProduct(entry, index, images);
    });
}
