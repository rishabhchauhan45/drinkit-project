'use client';

import Link from 'next/link';
import { Heart, Plus, Minus, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PriceDisplay } from '@/components/ui/price-display';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { CATEGORY_IMAGE_MAP, SAFE_FALLBACK_IMAGE } from '@/lib/images';
import type { Product } from '@/types';
import { useCart } from '@/hooks/useCart';
import { useDispatch, useSelector } from 'react-redux';
import { toggleWishlist } from '@/store/slices/wishlistSlice';
import type { RootState } from '@/store/store';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const { addItem, isInCart, getItemQuantity, setQuantity } = useCart();
  const dispatch = useDispatch();
  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);
  const isWishlisted = wishlistItems.includes(product._id);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      productId: product._id,
      name: product.name,
      price: product.price,
      mrp: product.mrp,
      quantity: 1,
      image: product.images[0],
      stock: product.stock,
      volume: product.volume,
      brand: product.brand,
    });
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(toggleWishlist(product._id));
  };

  const isOutOfStock = product.stock <= 0;
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const inCart = isInCart(product._id);
  const qty = getItemQuantity(product._id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.28) }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      className="h-full"
    >
      <Link href={`/product/${product._id}`} className="block h-full group">
        <div className="h-full flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111827] shadow-soft-sm hover:shadow-soft-md hover:border-emerald-500/40 dark:hover:border-emerald-400/40 transition-all duration-300">
          {/* Image Stage */}
          <div className="relative aspect-[4/3] overflow-hidden bg-slate-100/80 dark:bg-[#0B111E] p-2.5 border-b border-slate-200/70 dark:border-white/10">
            {/* Badges */}
            <div className="absolute left-2.5 top-2.5 z-10 flex flex-col gap-1">
              {discountPct > 0 && (
                <div className="bg-cyan-500 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-sm tracking-tight">
                  {discountPct}% OFF
                </div>
              )}
              {product.tags?.includes('Trending') && (
                <div className="bg-amber-400 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-sm">
                  TRENDING
                </div>
              )}
            </div>

            {/* Wishlist Button */}
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={handleToggleWishlist}
              className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 dark:bg-[#111827]/90 border border-slate-200/80 dark:border-white/10 shadow-sm transition-transform hover:scale-110"
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-400 dark:text-slate-300'
                }`}
              />
            </motion.button>

            {/* ETA Tag */}
            <div className="absolute left-2.5 bottom-2 z-10 inline-flex items-center gap-1 rounded-full bg-white/90 dark:bg-[#111827]/90 border border-slate-200/70 dark:border-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-emerald-300">
              <Zap className="h-2.5 w-2.5 text-amber-500" /> 12m
            </div>

            {/* Product Image */}
            <div className="relative h-full w-full rounded-xl bg-slate-900/5 dark:bg-[#090D16] flex items-center justify-center overflow-hidden">
              <ImageWithFallback
                src={
                  product.images?.[0] && !product.images[0].includes('placehold.co')
                    ? product.images[0]
                    : CATEGORY_IMAGE_MAP[product.category] || SAFE_FALLBACK_IMAGE
                }
                fallbackSrc={CATEGORY_IMAGE_MAP[product.category] || SAFE_FALLBACK_IMAGE}
                alt={product.name}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>

            {/* Out of Stock Overlay */}
            {isOutOfStock && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center z-20">
                <span className="bg-slate-900 border border-white/15 text-white text-xs font-bold px-3 py-1 rounded-full">
                  Out of Stock
                </span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 p-3.5 pb-2 flex flex-col font-sans">
            <div className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 mb-1 tracking-wider">
              {product.brand}
            </div>
            <h3 className="font-sans font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 min-h-[2.4rem] text-sm leading-snug">
              {product.name}
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
              <span>{product.volume}</span>
              {product.abv > 0 && <span>• {product.abv}% ABV</span>}
            </div>
          </div>

          {/* Price & Morphing Add/Stepper */}
          <div className="p-3.5 pt-1 flex items-center justify-between gap-2">
            <PriceDisplay price={product.price} mrp={product.mrp} size="sm" />

            <div
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className="shrink-0"
            >
              <AnimatePresence mode="wait" initial={false}>
                {inCart ? (
                  <motion.div
                    key="stepper"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                    className="flex items-center bg-emerald-500 text-slate-950 rounded-xl overflow-hidden h-8 shadow-md shadow-emerald-500/25"
                  >
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      onClick={() => setQuantity(product._id, qty - 1)}
                      className="w-7 h-full flex items-center justify-center hover:bg-emerald-400 transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
                    </motion.button>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={qty}
                        initial={{ y: -6, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 6, opacity: 0 }}
                        transition={{ duration: 0.12 }}
                        className="w-6 text-center font-extrabold text-xs"
                      >
                        {qty}
                      </motion.span>
                    </AnimatePresence>
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      onClick={() => setQuantity(product._id, Math.min(product.stock, qty + 1))}
                      disabled={qty >= product.stock}
                      className="w-7 h-full flex items-center justify-center hover:bg-emerald-400 disabled:opacity-40 transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.button
                    key="add-btn"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                    disabled={isOutOfStock}
                    onClick={handleAddToCart}
                    className="h-8 px-4 rounded-xl border border-emerald-500/50 bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold hover:bg-emerald-500 hover:text-slate-950 dark:hover:bg-emerald-500 dark:hover:text-slate-950 disabled:opacity-40 disabled:pointer-events-none uppercase text-xs tracking-wide transition-colors"
                  >
                    ADD
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
