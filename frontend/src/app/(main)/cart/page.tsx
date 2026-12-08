'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/useCart';
import { handleImageError } from '@/lib/images';

export default function CartPage() {
  const router = useRouter();
  const {
    items,
    subtotal,
    deliveryFee,
    tax,
    total,
    savings,
    coupon,
    couponDiscount,
    isEmpty,
    setQuantity,
    removeItem,
  } = useCart();

  if (isEmpty) {
    return (
      <div className="container mx-auto px-4 py-20 min-h-[70vh] flex flex-col items-center justify-center text-center">
        <div className="h-32 w-32 bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-white/10 rounded-full flex items-center justify-center mb-6 shadow-inner">
          <ShoppingBag className="h-12 w-12 text-slate-400" />
        </div>
        <h1 className="text-3xl font-extrabold text-foreground mb-3 tracking-tight">Your cart is empty</h1>
        <p className="text-muted-foreground max-w-md mx-auto mb-8 text-base">
          Looks like you haven&apos;t added anything to your cart yet. Discover our chilled selection of drinks and snacks.
        </p>
        <Button
          size="lg"
          onClick={() => router.push('/products')}
          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold shadow-md hover:shadow-lg transition-all rounded-full px-8"
        >
          Continue Shopping
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-background min-h-screen pb-24 lg:pb-12">
      <div className="container mx-auto px-4 py-6 lg:py-10 max-w-5xl">
        <h1 className="text-2xl font-extrabold text-foreground mb-6 lg:mb-8">My Cart</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Cart Items List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-200 dark:border-white/10 overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#090D16]/60">
                <h2 className="font-bold text-foreground flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-emerald-500" />
                  Items ({items.length})
                </h2>
              </div>
              <div className="p-4 sm:p-6 space-y-6">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex flex-col sm:flex-row gap-4 sm:items-center relative pb-6 border-b border-slate-100 dark:border-white/10 last:border-0 last:pb-0"
                  >
                    {/* Item Image */}
                    <div className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-xl border border-slate-200 dark:border-white/10 bg-white p-2 flex items-center justify-center relative">
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={handleImageError}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    {/* Item Details */}
                    <div className="flex-1">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <Link
                            href={`/product/${item.productId}`}
                            className="font-bold text-foreground hover:text-emerald-500 transition-colors line-clamp-2 text-sm sm:text-base"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 uppercase font-bold tracking-wider">
                            {item.brand}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">{item.volume}</p>
                        </div>
                        <button
                          onClick={() => removeItem(item.productId)}
                          className="text-muted-foreground hover:text-destructive transition-colors p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        {/* Price */}
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-foreground text-lg">
                            ₹{item.price.toLocaleString('en-IN')}
                          </span>
                          {item.mrp > item.price && (
                            <span className="text-sm text-muted-foreground line-through">
                              ₹{item.mrp.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center bg-emerald-500 text-slate-950 rounded-xl overflow-hidden shadow-sm h-9 font-bold">
                          <button
                            onClick={() => setQuantity(item.productId, item.quantity - 1)}
                            className="w-9 h-full flex items-center justify-center hover:bg-emerald-400 transition-colors"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center font-extrabold text-sm">{item.quantity}</span>
                          <button
                            onClick={() => setQuantity(item.productId, item.quantity + 1)}
                            className="w-9 h-full flex items-center justify-center hover:bg-emerald-400 transition-colors"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Cart Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-200 dark:border-white/10 p-5 sm:p-6 sticky top-24">
              <h3 className="font-extrabold text-foreground mb-5">Bill Summary</h3>

              <div className="space-y-3.5 text-sm text-muted-foreground mb-6">
                <div className="flex justify-between items-center">
                  <span>Item Total</span>
                  <span className="font-semibold text-foreground tabular-nums">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-foreground tabular-nums">₹{deliveryFee.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span>GST (5%)</span>
                  <span className="font-semibold text-foreground tabular-nums">₹{Math.round(tax).toLocaleString('en-IN')}</span>
                </div>

                {coupon && couponDiscount > 0 && (
                  <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span>Promo ({coupon})</span>
                    <span className="tabular-nums">-₹{couponDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}

                {savings > 0 && (
                  <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span>Total Savings</span>
                    <span className="tabular-nums">-₹{savings.toLocaleString('en-IN')}</span>
                  </div>
                )}

                <div className="border-t border-dashed border-slate-200 dark:border-white/10 my-2 pt-3 flex justify-between items-center">
                  <span className="font-extrabold text-foreground text-base">Grand Total</span>
                  <span className="font-extrabold text-foreground text-lg tabular-nums">
                    ₹{Math.max(0, Math.round(total)).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {savings > 0 && (
                <div className="mb-6 rounded-xl bg-emerald-500/10 p-3 text-center text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                  🎉 You are saving ₹{savings.toLocaleString('en-IN')} on this order!
                </div>
              )}

              <Button
                onClick={() => router.push('/checkout')}
                size="lg"
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-base h-12 rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
              >
                Proceed to Checkout
                <ArrowRight className="h-5 w-5" />
              </Button>
              <div className="mt-4 flex justify-center">
                <p className="text-[10px] text-muted-foreground font-semibold tracking-wide uppercase">
                  100% SECURE PAYMENTS VIA RAZORPAY
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
