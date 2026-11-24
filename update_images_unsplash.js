const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, 'drinkit/backend/src/data/real-products.json');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const getValidUnsplashForCategory = (category) => {
  switch (category.toUpperCase()) {
    case 'WHISKEY': return 'https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=600&q=80';
    case 'BEER': return 'https://images.unsplash.com/photo-1600788886242-5c96aabe3757?w=600&q=80';
    case 'RUM': return 'https://images.unsplash.com/photo-1614316719543-98404a743b18?w=600&q=80';
    case 'VODKA': return 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=600&q=80';
    case 'SNACKS': return 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=600&q=80';
    case 'GIN': return 'https://images.unsplash.com/photo-1609825488888-3a766db05542?w=600&q=80';
    case 'WINE': return 'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=600&q=80';
    case 'MIXERS': return 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600&q=80';
    default: return 'https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=600&q=80';
  }
};

const updatedData = data.map(item => {
  return {
    ...item,
    images: [getValidUnsplashForCategory(item.category)],
    imageUrl: getValidUnsplashForCategory(item.category)
  };
});

fs.writeFileSync(dataPath, JSON.stringify(updatedData, null, 2));
console.log('Images updated with perfectly valid Unsplash IDs');
