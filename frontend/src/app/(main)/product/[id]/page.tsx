'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  Share2,
  Minus,
  Plus,
  Check,
  ShieldCheck,
  Truck,
  Info,
  Star,
  ChevronRight,
  Zap,
  ShoppingCart,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useProduct, useProducts } from '@/hooks/useProducts';
import { useCart } from '@/hooks/useCart';
import { toggleWishlist } from '@/store/slices/wishlistSlice';
import type { RootState } from '@/store/store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Rating } from '@/components/ui/rating';
import { PriceDisplay } from '@/components/ui/price-display';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { PageLoader } from '@/components/ui/loading-spinner';
import { ProductCard } from '@/components/product/ProductCard';
import { CATEGORY_IMAGE_MAP, SAFE_FALLBACK_IMAGE, handleImageError } from '@/lib/images';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;

  const dispatch = useDispatch();
  const { addItem, setCartDrawerOpen } = useCart();
  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);
  const isWishlisted = wishlistItems.includes(productId);

  const { data: product, isLoading, isError } = useProduct(productId);
  const { data: relatedProductsData } = useProducts({
    category: product?.category,
    limit: 5,
  });

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'details' | 'reviews'>('description');
  const [copiedShare, setCopiedShare] = useState(false);

  if (isLoading) return <PageLoader />;
  if (isError || !product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 font-sans">
        <h2 className="text-2xl font-bold mb-2">Product not found</h2>
        <p className="text-muted-foreground mb-6 text-sm">
          The product you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Button onClick={() => router.push('/products')}>Back to Products</Button>
      </div>
    );
  }

  const isOutOfStock = product.stock <= 0;
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const fallbackImg = CATEGORY_IMAGE_MAP[product.category] || SAFE_FALLBACK_IMAGE;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem({
      productId: product._id,
      name: product.name,
      price: product.price,
      mrp: product.mrp,
      quantity,
      image: product.images?.[0] || fallbackImg,
      stock: product.stock,
      volume: product.volume,
      brand: product.brand,
    });
    setCartDrawerOpen(true);
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: shareUrl });
        return;
      }
      if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2000);
      }
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }
  };

  const relatedProducts =
    relatedProductsData?.data.filter((p) => p._id !== productId).slice(0, 4) || [];

  return (
    <div className="bg-background pb-20 font-sans overflow-x-hidden">
      <div className="w-full px-4 md:px-6 lg:px-8 pt-5 pb-8">
        {/* Clean Top Breadcrumb Trail */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <Link
            href="/products"
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            All Products
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
          <Link
            href={`/products?category=${product.category}`}
            className="uppercase tracking-wide hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            {product.category}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
          <span className="text-foreground font-semibold truncate max-w-[260px] sm:max-w-md">
            {product.name}
          </span>
        </nav>

        {/* 2-Column Product Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Product Image Showcase */}
          <div className="lg:col-span-5 space-y-3.5 min-w-0">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="relative aspect-square rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-100/80 dark:bg-[#0B111E] shadow-soft-sm overflow-hidden"
            >
              {/* Discount & Trending Badges */}
              <div className="absolute left-3.5 top-3.5 z-10 flex flex-col gap-1.5">
                {discountPct > 0 && (
                  <span className="inline-flex items-center rounded-lg bg-cyan-500 px-2.5 py-1 text-xs font-extrabold text-slate-950 shadow-sm">
                    -{discountPct}%
                  </span>
                )}
                {product.tags?.includes('Trending') && (
                  <span className="inline-flex items-center rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-slate-950 shadow-sm">
                    TRENDING
                  </span>
                )}
              </div>

              {/* Glassmorphic Floating Wishlist & Share Actions */}
              <div className="absolute right-3.5 top-3.5 z-10 flex flex-col gap-2">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => dispatch(toggleWishlist(product._id))}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 dark:bg-slate-900/75 backdrop-blur-md text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-slate-800 shadow-sm transition-colors"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      isWishlisted ? 'fill-rose-500 text-rose-500' : ''
                    }`}
                  />
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleShare}
                  aria-label="Share product"
                  title="Copy link"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 dark:bg-slate-900/75 backdrop-blur-md text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-slate-800 shadow-sm transition-colors"
                >
                  {copiedShare ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Share2 className="h-4 w-4" />
                  )}
                </motion.button>
              </div>

              {/* Express ETA Pill */}
              <div className="absolute left-3.5 bottom-3.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-emerald-300 shadow-sm">
                <Zap className="h-3 w-3 text-amber-500" />
                12-Min Chilled Delivery
              </div>

              <ImageWithFallback
                src={product.images?.[activeImage] || product.images?.[0] || fallbackImg}
                fallbackSrc={fallbackImg}
                alt={product.name}
                fill
                className="object-cover transition-transform duration-300 hover:scale-[1.03]"
              />
            </motion.div>

            {/* Thumbnails */}
            {product.images && product.images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-slate-100 dark:bg-[#0B111E] transition-all ${
                      activeImage === idx
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 dark:border-white/10 hover:border-emerald-500/40'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} ${idx + 1}`}
                      onError={(e) => handleImageError(e, fallbackImg)}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Details & Purchase Box */}
          <div className="lg:col-span-7 flex flex-col min-w-0">
            <div className="mb-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              {product.brand}
            </div>
            <h1 className="font-sans text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground mb-3.5 leading-tight tracking-tight">
              {product.name}
            </h1>

            {/* Rating Pill + Specs */}
            <div className="flex flex-wrap items-center gap-3 mb-5">
              {product.ratings?.count > 0 ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 dark:border-amber-500/30 px-3 py-1">
                  <Rating value={product.ratings.average} size="sm" interactive={false} />
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    {product.ratings.average.toFixed(1)}
                  </span>
                  <span className="text-xs text-amber-700/75 dark:text-amber-200/75">
                    ({product.ratings.count} reviews)
                  </span>
                </div>
              ) : (
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <Star className="h-3.5 w-3.5" /> No reviews yet
                </div>
              )}

              <div className="h-1 w-1 rounded-full bg-border hidden sm:block" />
              <div className="text-xs font-semibold text-muted-foreground">{product.volume}</div>
              {product.abv > 0 && (
                <>
                  <div className="h-1 w-1 rounded-full bg-border hidden sm:block" />
                  <div className="text-xs font-semibold text-muted-foreground">
                    {product.abv}% ABV
                  </div>
                </>
              )}
            </div>

            {/* Price */}
            <div className="mb-6">
              <PriceDisplay price={product.price} mrp={product.mrp} size="lg" />
              <p className="text-xs text-muted-foreground mt-1.5">Inclusive of all taxes</p>
            </div>

            {/* Add to Cart Card — Overflow-Safe Flex Row */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111827] p-4 sm:p-5 shadow-soft-sm mb-6 w-full max-w-full overflow-hidden">
              {isOutOfStock ? (
                <div className="text-center py-3">
                  <Badge variant="outOfStock" className="mb-2.5 text-xs px-3.5 py-1">
                    Out of Stock
                  </Badge>
                  <p className="text-xs text-muted-foreground">
                    This item is currently unavailable.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full max-w-full">
                  <div className="flex items-center justify-between sm:justify-center gap-2.5 bg-slate-100 dark:bg-[#090D16] p-1.5 rounded-xl border border-slate-200 dark:border-white/10 shrink-0 w-full sm:w-auto">
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="h-10 w-10 rounded-lg bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-white/10 shadow-sm flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40 shrink-0"
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </motion.button>
                    <span className="w-8 text-center font-bold text-base tabular-nums">
                      {quantity}
                    </span>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      className="h-10 w-10 rounded-lg bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-white/10 shadow-sm flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40 shrink-0"
                      disabled={quantity >= product.stock}
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </motion.button>
                  </div>

                  <motion.div whileTap={{ scale: 0.98 }} className="flex-1 min-w-0 w-full">
                    <Button
                      size="lg"
                      onClick={handleAddToCart}
                      className="w-full min-w-0 shrink h-[52px] px-5 flex items-center justify-center gap-2 text-center text-sm sm:text-base font-extrabold rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/20"
                    >
                      <ShoppingCart className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        Add to Cart • ₹{(product.price * quantity).toLocaleString('en-IN')}
                      </span>
                    </Button>
                  </motion.div>
                </div>
              )}
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3.5">
                <ShieldCheck className="h-5 w-5 text-emerald-500 mt-0.5 shrink-0" />
                <div>
                  <div className="font-sans font-semibold text-foreground text-sm">
                    100% Authentic
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Sourced directly from brands
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/20 bg-cyan-500/10 p-3.5">
                <Truck className="h-5 w-5 text-cyan-500 mt-0.5 shrink-0" />
                <div>
                  <div className="font-sans font-semibold text-foreground text-sm">
                    12-Min Express
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Delivered chilled to your door
                  </div>
                </div>
              </div>
            </div>

            {/* Description / Details / Reviews Tabs */}
            <div className="border-b border-slate-200 dark:border-white/10 flex gap-6 mb-5">
              {(['description', 'details', 'reviews'] as const).map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`relative pb-3 text-sm font-semibold capitalize transition-colors ${
                      isActive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tab}
                    {isActive && (
                      <motion.span
                        layoutId="productDetailTabUnderline"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full bg-emerald-500"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="text-sm text-foreground/85 leading-relaxed font-sans"
              >
                {activeTab === 'description' && (
                  <p>{product.description || 'No description available for this product.'}</p>
                )}
                {activeTab === 'details' && (
                  <div className="space-y-2.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-[#111827]/60 p-4">
                    <div className="grid grid-cols-3 border-b border-slate-200/70 dark:border-white/10 pb-2">
                      <span className="text-muted-foreground">Brand</span>
                      <span className="col-span-2 font-semibold text-foreground">
                        {product.brand}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 border-b border-slate-200/70 dark:border-white/10 pb-2">
                      <span className="text-muted-foreground">Category</span>
                      <span className="col-span-2 font-semibold text-foreground">
                        {product.category}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 border-b border-slate-200/70 dark:border-white/10 pb-2">
                      <span className="text-muted-foreground">Volume</span>
                      <span className="col-span-2 font-semibold text-foreground">
                        {product.volume}
                      </span>
                    </div>
                    <div className="grid grid-cols-3">
                      <span className="text-muted-foreground">ABV</span>
                      <span className="col-span-2 font-semibold text-foreground">
                        {product.abv}%
                      </span>
                    </div>
                  </div>
                )}
                {activeTab === 'reviews' && (
                  <div className="text-center py-6 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-[#111827]/50">
                    <Info className="h-7 w-7 text-muted-foreground mx-auto mb-2.5" />
                    <p className="text-muted-foreground">Verified buyer reviews coming soon.</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="pt-10 mt-12 border-t border-slate-200 dark:border-white/10">
            <h2 className="font-sans text-xl sm:text-2xl font-extrabold tracking-tight mb-6 text-foreground">
              Similar Products You Might Like
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {relatedProducts.map((p, index) => (
                <ProductCard key={p._id} product={p} index={index} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
