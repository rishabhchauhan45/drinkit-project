const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, 'drinkit/backend/src/data/real-products.json');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const getKeywordsForCategory = (category) => {
  switch (category.toUpperCase()) {
    case 'WHISKEY': return 'whiskey,bottle';
    case 'BEER': return 'beer,glass';
    case 'RUM': return 'rum,bottle';
    case 'VODKA': return 'vodka,bottle';
    case 'SNACKS': return 'snacks,chips';
    case 'GIN': return 'gin,bottle';
    case 'WINE': return 'wine,glass';
    case 'MIXERS': return 'soda,drink';
    default: return 'beverage,drink';
  }
};

const updatedData = data.map(item => {
  const keywords = getKeywordsForCategory(item.category);
  // Using a random parameter to ensure different images for different products of the same category
  const randomId = Math.floor(Math.random() * 1000);
  return {
    ...item,
    imageUrl: `https://loremflickr.com/600/600/${keywords}?random=${randomId}`
  };
});

fs.writeFileSync(dataPath, JSON.stringify(updatedData, null, 2));
console.log('Images updated with LoremFlickr URLs');
