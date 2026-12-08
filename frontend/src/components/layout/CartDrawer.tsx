'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag,
  ArrowRight,
  Trash2,
  Tag,
  X,
  Plus,
  Truck,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { QuantitySelector } from '@/components/ui/quantity-selector';
import { PriceDisplay } from '@/components/ui/price-display';
import { EmptyState } from '@/components/ui/empty-state';
import { setCartDrawerOpen } from '@/store/slices/uiSlice';
import type { RootState } from '@/store/store';
import { useCart } from '@/hooks/useCart';
import { couponService } from '@/services/coupon.service';
import { CATEGORY_IMAGE_MAP, SAFE_FALLBACK_IMAGE, handleImageError } from '@/lib/images';
import api from '@/lib/api';

export default function CartDrawer() {
  const dispatch = useDispatch();
  const isOpen = useSelector((state: RootState) => state.ui.isCartDrawerOpen);
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    tax,
    total,
    savings,
    coupon,
    couponDiscount,
    setCoupon,
    clearCoupon,
    removeItem,
    setQuantity,
    addItem,
    isEmpty,
  } = useCart();

  const [pairings, setPairings] = useState<any[]>([]);
  const [loadingPairings, setLoadingPairings] = useState(false);

  // Promo code state
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  useEffect(() => {
    if (!isOpen || items.length === 0) {
      setPairings([]);
      return;
    }

    const fetchCartPairings = async () => {
      setLoadingPairings(true);
      try {
        const productIds = items.map((i) => i.productId);
        const res = await api.post('/cart/pairings', { productIds });
        if (res.data?.success && Array.isArray(res.data.data)) {
          setPairings(res.data.data);
        }
      } catch (err) {
        console.warn('Cart pairings fetch failed:', err);
      } finally {
        setLoadingPairings(false);
      }
    };

    fetchCartPairings();
  }, [isOpen, items.length]);

  const handleClose = () => dispatch(setCartDrawerOpen(false));

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = promoCode.trim().toUpperCase();
    if (!trimmed) return;
    setIsApplyingPromo(true);
    setPromoError('');
    try {
      const res = await couponService.applyCoupon(trimmed, subtotal);
      setCoupon(res.data.couponCode, res.data.discountAmount);
      setPromoCode('');
    } catch (err: any) {
      setPromoError(err?.response?.data?.error || err?.response?.data?.message || 'Invalid or ineligible promo code');
    } finally {
      setIsApplyingPromo(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={handleClose}
      title={`Your Cart (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`}
      side="right"
      width="max-w-md"
    >
      <div className="flex h-full flex-col bg-slate-50 dark:bg-[#090D16]">
        {/* Express Delivery Info Bar */}
        {!isEmpty && (
          <div className="bg-white dark:bg-[#111827] px-6 py-3 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-foreground">
                <Truck className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  12-min chilled express delivery
                </span>
              </span>
              <span className="text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                Flat ₹{deliveryFee} fee
              </span>
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto scrollbar-thin p-5 sm:p-6">
          {isEmpty ? (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon="cart"
                title="Your cart is empty"
                description="Looks like you haven't added anything yet. Explore our chilled spirits, craft beers, and snacks."
                actionLabel="Start Shopping"
                onAction={handleClose}
              />
            </div>
          ) : (
            <div className="space-y-5">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={item.productId}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0, scale: 0.95 }}
                    className="flex gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-3"
                  >
                    {/* Product Image */}
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white p-1.5 flex items-center justify-center">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          onError={handleImageError}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          <ShoppingBag className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm leading-tight text-foreground line-clamp-1">
                            {item.name}
                          </h4>
                          {item.volume && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {item.volume}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => removeItem(item.productId)}
                          className="text-muted-foreground hover:text-destructive transition-colors p-1 shrink-0"
                          title="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <PriceDisplay price={item.price} mrp={item.mrp} size="sm" />
                        <QuantitySelector
                          value={item.quantity}
                          onChange={(val) => setQuantity(item.productId, val)}
                          max={item.stock}
                          size="sm"
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* AI Sommelier: Pairs Well With 🍸 */}
              {!loadingPairings && pairings.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-white/10">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-base">🍸</span>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                        Pairs Well With
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 dark:text-amber-300 bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 rounded-full font-bold">
                      <Sparkles className="h-2.5 w-2.5" /> AI Sommelier
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {pairings.map((rec: any, idx: number) => {
                      const p = rec.product;
                      if (!p) return null;
                      return (
                        <div
                          key={p._id || idx}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] hover:border-emerald-500/40 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="h-10 w-10 rounded-lg bg-white border border-slate-200 dark:border-white/10 p-1 overflow-hidden shrink-0 flex items-center justify-center">
                              <img
                                src={(p.images && p.images[0]) || CATEGORY_IMAGE_MAP[p.category] || SAFE_FALLBACK_IMAGE}
                                alt={p.name}
                                onError={(e) => handleImageError(e, CATEGORY_IMAGE_MAP[p.category] || SAFE_FALLBACK_IMAGE)}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground truncate">{p.name}</p>
                              <p className="text-[10px] text-muted-foreground italic truncate max-w-[170px]">
                                “{rec.pairingReason}”
                              </p>
                              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">₹{p.price}</p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              addItem({
                                productId: p._id,
                                name: p.name,
                                price: p.price,
                                mrp: p.mrp,
                                quantity: 1,
                                image: (p.images && p.images[0]) || '',
                                stock: p.stock,
                                volume: p.volume,
                                brand: p.brand,
                              })
                            }
                            className="h-7 px-2.5 text-xs font-bold gap-1 shrink-0 rounded-lg border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-slate-950"
                          >
                            <Plus className="h-3 w-3" /> Add
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bill Details, Promo Input & Checkout */}
        {!isEmpty && (
          <div className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]">
            {/* Promo Code Input */}
            <div className="mb-4">
              {coupon ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>
                      {coupon} applied (-₹{couponDiscount.toLocaleString('en-IN')})
                    </span>
                  </div>
                  <button
                    onClick={clearCoupon}
                    className="rounded-lg p-1 text-muted-foreground hover:text-destructive transition-colors"
                    aria-label="Remove promo code"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="space-y-1.5">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-emerald-500" />
                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) => {
                          setPromoCode(e.target.value);
                          setPromoError('');
                        }}
                        placeholder="Enter promo code (e.g. DRINKIT10)"
                        className="w-full h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] pl-8 pr-3 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 uppercase"
                      />
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      isLoading={isApplyingPromo}
                      disabled={!promoCode.trim() || isApplyingPromo}
                      className="h-9 px-3.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500 hover:text-slate-950 font-bold text-xs"
                    >
                      Apply
                    </Button>
                  </div>
                  {promoError && (
                    <p className="text-[11px] font-medium text-destructive px-1">{promoError}</p>
                  )}
                </form>
              )}
            </div>

            {/* Bill Details */}
            <div className="mb-5 space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Item Total</span>
                <span className="font-semibold text-foreground tabular-nums">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery Fee</span>
                <span className="font-semibold text-foreground tabular-nums">₹{deliveryFee}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">GST (5%)</span>
                <span className="font-semibold text-foreground tabular-nums">₹{Math.round(tax).toLocaleString('en-IN')}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span>Total Savings</span>
                  <span className="tabular-nums">-₹{savings.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="my-2 border-t border-dashed border-slate-200 dark:border-white/10" />
              <div className="flex justify-between text-base font-extrabold text-foreground">
                <span>Grand Total</span>
                <span className="tabular-nums">₹{Math.max(0, Math.round(total)).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Checkout Button */}
            <Link href="/checkout" onClick={handleClose} className="block w-full">
              <Button
                size="lg"
                className="w-full gap-2 text-sm sm:text-base font-extrabold rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/25 h-12"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}
      </div>
    </Drawer>
  );
}
