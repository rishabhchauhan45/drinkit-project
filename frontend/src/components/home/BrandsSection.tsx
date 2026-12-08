'use client';

import Link from 'next/link';

import { CATEGORY_IMAGE_MAP, handleImageError } from '@/lib/images';

const brands = [
  {
    name: 'Johnnie Walker',
    category: 'WHISKEY',
    image: 'https://i.pinimg.com/1200x/53/47/88/5347885b28ff558d579f12e17c12de20.jpg',
  },
  {
    name: "Jack Daniel's",
    category: 'WHISKEY',
    image: 'https://i.pinimg.com/736x/aa/d0/1f/aad01f5dd4293c88036f7f62b397ce56.jpg',
  },
  {
    name: 'Heineken',
    category: 'BEER',
    image: 'https://images.openfoodfacts.org/images/products/611/104/500/5920/front_fr.3.400.jpg',
  },
  {
    name: 'Grey Goose',
    category: 'VODKA',
    image: 'https://images.openfoodfacts.org/images/products/008/048/028/0017/front_en.18.400.jpg',
  },
  {
    name: 'Sula',
    category: 'WINE',
    image: 'https://images.openfoodfacts.org/images/products/351/412/010/6384/front_fr.11.400.jpg',
  },
  {
    name: 'Bacardi',
    category: 'RUM',
    image: 'https://images.openfoodfacts.org/images/products/339/421/596/1483/front_fr.11.400.jpg',
  },
];

export default function BrandsSection() {
  return (
    <section className="py-16 bg-white border-y border-border/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold tracking-tight">Premium Brands We House</h2>
          <p className="text-muted-foreground mt-2">Authentic spirits straight from the source</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {brands.map((brand) => (
            <Link 
              key={brand.name} 
              href={`/products?brand=${encodeURIComponent(brand.name)}`}
              className="group flex flex-col items-center justify-center p-6 rounded-2xl border bg-muted/20 hover:bg-white hover:border-primary/30 hover:shadow-soft-md transition-all duration-300"
            >
              <div className="h-16 w-16 mb-4 rounded-full overflow-hidden bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-white/10 shadow-sm">
                <img 
                  src={brand.image} 
                  alt={brand.name} 
                  onError={(e) => handleImageError(e, CATEGORY_IMAGE_MAP[brand.category])}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </div>
              <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground text-center">
                {brand.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
