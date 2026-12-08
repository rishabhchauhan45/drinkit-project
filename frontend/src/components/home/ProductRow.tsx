'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductCardSkeleton } from '@/components/ui/skeleton';
import { useProducts } from '@/hooks/useProducts';

interface ProductRowProps {
  title: string;
  subtitle: string;
  href: string;
  filters: any;
}

export default function ProductRow({ title, subtitle, href, filters }: ProductRowProps) {
  const { data, isLoading } = useProducts(filters);
  const products = data?.data || [];

  return (
    <section className="py-8 bg-slate-50/60 dark:bg-[#090D16]/70">
      <div className="container mx-auto px-4 max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.3 }}
          className="flex items-center justify-between mb-5"
        >
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-foreground">{title}</h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{subtitle}</p>
          </div>
          <Link
            href={href}
            className="flex items-center text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 transition-colors"
          >
            See All <ChevronRight className="h-4 w-4 ml-0.5" />
          </Link>
        </motion.div>

        <div className="flex overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0 gap-4 snap-x scrollbar-hide">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="min-w-[185px] md:min-w-[230px] shrink-0 snap-start">
                <ProductCardSkeleton />
              </div>
            ))
          ) : products && products.length > 0 ? (
            products.map((product, idx) => (
              <div key={product._id} className="min-w-[185px] md:min-w-[230px] shrink-0 snap-start">
                <ProductCard product={product} index={idx} />
              </div>
            ))
          ) : (
            <div className="py-8 w-full text-center text-muted-foreground text-sm">
              No products found.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
