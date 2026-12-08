'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { useCart } from '@/hooks/useCart';
import { setCartDrawerOpen } from '@/store/slices/uiSlice';
import type { RootState } from '@/store/store';
import { ChevronRight, ShoppingBag, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function StickyCartStrip() {
  const pathname = usePathname();
  const dispatch = useDispatch();
  const [isMounted, setIsMounted] = useState(false);
  const isCartDrawerOpen = useSelector((state: RootState) => state.ui.isCartDrawerOpen);
  const { itemCount, total, deliveryFee } = useCart();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }

  // Hide on checkout, cart, admin routes, or while drawer is open
  if (
    isCartDrawerOpen ||
    pathname === '/checkout' ||
    pathname === '/cart' ||
    pathname?.startsWith('/admin')
  ) {
    return null;
  }

  return (
    <AnimatePresence>
      {itemCount > 0 && (
        <motion.div
          initial={{ y: 110, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 110, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', damping: 24, stiffness: 320 }}
          className="fixed bottom-4 left-4 right-4 z-40 md:bottom-6 md:left-auto md:right-6 md:w-[410px] max-w-full"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => dispatch(setCartDrawerOpen(true))}
            className="w-full text-left rounded-2xl border border-emerald-400/30 bg-gradient-to-r from-emerald-500 via-emerald-500 to-teal-500 text-slate-950 shadow-2xl shadow-emerald-500/30 p-3.5 sm:p-4 flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="bg-slate-950/15 p-2.5 rounded-xl shrink-0">
                <ShoppingBag className="h-5 w-5 text-slate-950" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-black truncate">
                    {itemCount} {itemCount === 1 ? 'Item' : 'Items'} • ₹{Math.round(total).toLocaleString('en-IN')}
                  </p>
                </div>
                <p className="text-[11px] font-bold opacity-85 truncate flex items-center gap-1 mt-0.5">
                  <Zap className="h-3 w-3 shrink-0" />
                  12-min express • Flat ₹{deliveryFee} delivery
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-slate-950 text-white px-3 py-2 font-bold text-xs whitespace-nowrap shrink-0 ml-2 shadow-sm">
              View Cart <ChevronRight className="h-3.5 w-3.5" />
            </div>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
