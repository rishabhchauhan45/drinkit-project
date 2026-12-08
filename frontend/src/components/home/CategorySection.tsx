'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useProducts } from '@/hooks/useProducts';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductCardSkeleton } from '@/components/ui/skeleton';
import { CATEGORY_IMAGE_MAP, handleImageError } from '@/lib/images';
import type { ProductCategory } from '@/types';

const categories = [
  { name: 'Whiskey', value: 'WHISKEY', emoji: '🥃', image: CATEGORY_IMAGE_MAP.WHISKEY, href: '/products?category=WHISKEY' },
  { name: 'Beer', value: 'BEER', emoji: '🍺', image: CATEGORY_IMAGE_MAP.BEER, href: '/products?category=BEER' },
  { name: 'Wine', value: 'WINE', emoji: '🍷', image: CATEGORY_IMAGE_MAP.WINE, href: '/products?category=WINE' },
  { name: 'Vodka', value: 'VODKA', emoji: '🍸', image: CATEGORY_IMAGE_MAP.VODKA, href: '/products?category=VODKA' },
  { name: 'Gin', value: 'GIN', emoji: '🌿', image: CATEGORY_IMAGE_MAP.GIN, href: '/products?category=GIN' },
  { name: 'Rum', value: 'RUM', emoji: '🏴‍☠️', image: CATEGORY_IMAGE_MAP.RUM, href: '/products?category=RUM' },
  { name: 'Mixers', value: 'MIXERS', emoji: '🧊', image: CATEGORY_IMAGE_MAP.MIXERS, href: '/products?category=MIXERS' },
  { name: 'Snacks', value: 'SNACKS', emoji: '🥨', image: CATEGORY_IMAGE_MAP.SNACKS, href: '/products?category=SNACKS' },
];

const filterPills: Array<{ label: string; value: ProductCategory | '' }> = [
  { label: 'All Picks', value: '' },
  { label: 'Whiskey', value: 'WHISKEY' },
  { label: 'Beer', value: 'BEER' },
  { label: 'Wine', value: 'WINE' },
  { label: 'Vodka', value: 'VODKA' },
  { label: 'Gin', value: 'GIN' },
  { label: 'Rum', value: 'RUM' },
  { label: 'Mixers', value: 'MIXERS' },
  { label: 'Snacks', value: 'SNACKS' },
];

export default function CategorySection() {
  const [activeCategory, setActiveCategory] = useState<ProductCategory | ''>('');
  const { data, isLoading, isFetching } = useProducts({
    category: activeCategory || undefined,
    limit: 8,
    sort: 'popular',
  });

  const products = data?.data || [];

  return (
    <section className="py-8 bg-slate-50/75 dark:bg-[#090D16]/75 backdrop-blur-sm border-b border-slate-200/70 dark:border-white/10">
      <div className="container mx-auto px-4 max-w-7xl space-y-10">
        {/* Explore Categories Tiles */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-foreground">
                Shop by Category
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Instant access to every shelf in our dark store
              </p>
            </div>
            <Link
              href="/products"
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              Browse All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-4 md:grid-cols-8 gap-3 sm:gap-4">
            {categories.map((category, idx) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.28, delay: idx * 0.03 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.96 }}
              >
                <Link href={category.href} className="block">
                  <div className="flex flex-col items-center gap-2 cursor-pointer group">
                    <div className="relative w-full aspect-square overflow-hidden rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-white/10 shadow-soft-sm group-hover:border-emerald-500/40 group-hover:shadow-soft-md transition-all flex items-center justify-center">
                      <img
                        src={category.image}
                        alt={category.name}
                        onError={handleImageError}
                        className="w-full h-full object-cover opacity-95 group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <span className="text-xs sm:text-sm font-semibold text-foreground text-center leading-tight group-hover:text-emerald-500 transition-colors">
                      {category.name}
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Interactive Category Filter Pills (Framer Motion layoutId) + Grid */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              <h2 className="text-xl font-extrabold tracking-tight text-foreground">
                Quick Shelf Explorer
              </h2>
            </div>

            <Link
              href={activeCategory ? `/products?category=${activeCategory}` : '/products'}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
            >
              View {activeCategory || 'All'} Catalog <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Animated Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-2 mb-6">
            {filterPills.map((pill) => {
              const isActive = activeCategory === pill.value;
              return (
                <button
                  key={pill.label}
                  onClick={() => setActiveCategory(pill.value)}
                  className={`relative px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${isActive
                    ? 'text-slate-950'
                    : 'text-muted-foreground hover:text-foreground border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]'
                    }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeCategoryPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 shadow-md shadow-emerald-500/20"
                    />
                  )}
                  <span className="relative z-10">{pill.label}</span>
                </button>
              );
            })}
          </div>

          {/* Staggered Product Grid with Skeleton Shimmer */}
          {isLoading || (isFetching && products.length === 0) ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((product, index) => (
                <ProductCard key={product._id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] py-12 text-center text-sm text-muted-foreground">
              No products available in this category right now.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
