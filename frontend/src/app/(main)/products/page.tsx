'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Filter, SlidersHorizontal, ChevronDown, Zap, RotateCcw } from 'lucide-react';
import { ProductCard } from '@/components/product/ProductCard';
import { useInfiniteProducts } from '@/hooks/useProducts';
import { useDebounce } from '@/hooks/useDebounce';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { ProductCardSkeleton } from '@/components/ui/skeleton';
import type { ProductCategory } from '@/types';
import { useInView } from 'react-intersection-observer';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

const categories = [
  { label: 'All', value: '' },
  { label: 'Whiskey', value: 'WHISKEY' },
  { label: 'Vodka', value: 'VODKA' },
  { label: 'Rum', value: 'RUM' },
  { label: 'Gin', value: 'GIN' },
  { label: 'Wine', value: 'WINE' },
  { label: 'Beer', value: 'BEER' },
  { label: 'Mixers', value: 'MIXERS' },
  { label: 'Snacks', value: 'SNACKS' },
];

const sortOptions = [
  { label: 'Most Popular', value: 'popular' },
  { label: 'Newest Arrivals', value: 'newest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Biggest Discount', value: 'discount' },
];

function ProductsContent() {
  const searchParams = useSearchParams();
  const { ref, inView } = useInView();

  const initialCategory = searchParams.get('category') as ProductCategory | null;
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'popular';

  const [category, setCategory] = useState<ProductCategory | ''>(initialCategory || '');
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState(initialSort);
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const debouncedMin = useDebounce(minPriceInput, 350);
  const debouncedMax = useDebounce(maxPriceInput, 350);

  const minPrice = debouncedMin && Number(debouncedMin) > 0 ? Number(debouncedMin) : undefined;
  const maxPrice = debouncedMax && Number(debouncedMax) > 0 ? Number(debouncedMax) : undefined;

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteProducts({
    category: category || undefined,
    search: search || undefined,
    sort: sort as any,
    minPrice,
    maxPrice,
  });

  useEffect(() => {
    if (inView && hasNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, fetchNextPage]);

  useEffect(() => {
    const cat = searchParams.get('category') as ProductCategory | null;
    const q = searchParams.get('search');
    const s = searchParams.get('sort');

    setCategory(cat || '');
    if (q !== null) setSearch(q);
    if (s !== null) setSort(s);
  }, [searchParams]);

  const products = data?.pages.flatMap((page) => page.data) || [];
  const totalProducts = data?.pages[0]?.total || 0;
  const categoryCounts = data?.pages[0]?.categoryCounts;

  const getCountFor = (val: string): number | undefined => {
    if (!categoryCounts) return undefined;
    return val === '' ? categoryCounts.ALL : categoryCounts[val];
  };

  const hasActiveFilters = Boolean(category || search || minPrice || maxPrice);

  const clearAllFilters = () => {
    setCategory('');
    setSearch('');
    setSort('popular');
    setMinPriceInput('');
    setMaxPriceInput('');
  };

  return (
    <div className="w-full px-4 md:px-6 py-5 font-sans">
      <div className="flex flex-col lg:flex-row items-start gap-5">
        {/* Compact Sticky Flush-Left Sidebar */}
        <aside className="hidden lg:block w-52 xl:w-56 shrink-0 sticky top-28">
          <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md p-4 shadow-soft-sm space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Filter className="h-3.5 w-3.5 text-emerald-500" />
                  Categories
                </h2>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-1">
                {categories.map((c) => {
                  const isActive = category === c.value;
                  const count = getCountFor(c.value);
                  return (
                    <button
                      key={c.label}
                      onClick={() => setCategory(c.value as ProductCategory | '')}
                      className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors ${
                        isActive
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-foreground font-medium'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sidebarCategoryActiveBar"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-gradient-to-b from-emerald-400 to-cyan-400"
                        />
                      )}
                      <span className="truncate pl-1">{c.label}</span>
                      {count !== undefined && (
                        <span
                          className={`ml-2 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                            isActive
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-white/10">
              <h3 className="font-bold mb-2.5 text-xs uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Price Range (₹)
              </h3>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                  placeholder="Min"
                  aria-label="Minimum price"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
                />
                <span className="text-muted-foreground text-xs">-</span>
                <input
                  type="number"
                  min={0}
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                  placeholder="Max"
                  aria-label="Maximum price"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Right Main Content — Aligned on Exact Top Baseline */}
        <div className="flex-1 min-w-0 w-full">
          {/* Sleek Merged Header + Sort Bar */}
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md px-4 py-3.5 shadow-soft-sm">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h1 className="font-sans text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  {search
                    ? `Results for "${search}"`
                    : category
                    ? `${category} Collection`
                    : 'All Products'}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <Zap className="h-3 w-3 text-amber-500" />
                  12-min dispatch
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Showing {products.length} of {totalProducts} chilled items ready for 12-min dispatch
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="lg:hidden rounded-xl h-9"
                onClick={() => setIsFilterOpen(true)}
                leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              >
                Filters
              </Button>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold whitespace-nowrap text-muted-foreground hidden sm:inline">
                  Sort by:
                </span>
                <div className="relative w-44 sm:w-48">
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Sort products"
                    className="w-full h-9 appearance-none rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 pr-8 text-xs font-semibold text-foreground focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    {sortOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* 4-to-5 Column Product Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {products.map((product, index) => (
                <ProductCard key={product._id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                <Filter className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-bold font-sans text-foreground">No products found</h3>
              <p className="text-muted-foreground max-w-md mt-1.5 text-sm">
                Try adjusting your filters or search terms to find what you&apos;re looking for.
              </p>
              <Button
                className="mt-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold"
                onClick={clearAllFilters}
              >
                Clear all filters
              </Button>
            </div>
          )}

          {/* Infinite Scroll Trigger */}
          {hasNextPage && (
            <div ref={ref} className="mt-10 flex justify-center pb-6">
              {isFetchingNextPage ? (
                <LoadingSpinner label="Loading more products..." />
              ) : (
                <Button variant="outline" className="rounded-xl" onClick={() => fetchNextPage()}>
                  Load More
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      <Drawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        title="Filters"
        side="left"
      >
        <div className="p-5 space-y-6 font-sans">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-3">
              Categories
            </h3>
            <div className="space-y-1.5">
              {categories.map((c) => {
                const count = getCountFor(c.value);
                const isActive = category === c.value;
                return (
                  <button
                    key={c.value}
                    onClick={() => {
                      setCategory(c.value as ProductCategory | '');
                      setIsFilterOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                      isActive
                        ? 'bg-emerald-500 text-slate-950 font-bold shadow-soft-sm'
                        : 'bg-muted hover:bg-muted/80 text-foreground'
                    }`}
                  >
                    <span>{c.label}</span>
                    {count !== undefined && (
                      <span className="text-xs font-bold opacity-80">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2.5">
              Price Range (₹)
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                placeholder="Min"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-sm text-foreground"
              />
              <span className="text-muted-foreground">-</span>
              <input
                type="number"
                min={0}
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                placeholder="Max"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-sm text-foreground"
              />
            </div>
          </div>

          <Button
            className="w-full rounded-xl"
            onClick={() => {
              clearAllFilters();
              setIsFilterOpen(false);
            }}
            variant="outline"
          >
            Clear Filters
          </Button>
        </div>
      </Drawer>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-8"><LoadingSpinner /></div>}>
      <ProductsContent />
    </Suspense>
  );
}
