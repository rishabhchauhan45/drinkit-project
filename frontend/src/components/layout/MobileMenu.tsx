'use client';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, Home, ShoppingBag, Heart, Phone, Sun, Moon, Bike } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '@/store/store';
import { setMobileMenuOpen } from '@/store/slices/uiSlice';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { useTheme } from '@/components/ThemeProvider';

const categories = [
  { name: 'All Products', href: '/products' },
  { name: 'Whiskey & Spirits', href: '/products?category=WHISKEY' },
  { name: 'Beer & Cider', href: '/products?category=BEER' },
  { name: 'Wine & Champagne', href: '/products?category=WINE' },
  { name: 'Vodka', href: '/products?category=VODKA' },
  { name: 'Gin', href: '/products?category=GIN' },
  { name: 'Rum', href: '/products?category=RUM' },
  { name: 'Mixers & Cocktails', href: '/products?category=MIXERS' },
  { name: 'Snacks & Accompaniments', href: '/products?category=SNACKS' },
];

export default function MobileMenu() {
  const dispatch = useDispatch();
  const isOpen = useSelector((state: RootState) => state.ui.isMobileMenuOpen);
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { theme, toggleTheme } = useTheme();

  const handleClose = () => dispatch(setMobileMenuOpen(false));

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={handleClose}
          />
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed inset-y-0 left-0 z-50 w-full max-w-xs bg-white dark:bg-[#090D16] border-r border-slate-200 dark:border-white/10 shadow-soft-lg lg:hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-4 py-4">
              <Link href="/" className="flex items-center gap-2" onClick={handleClose}>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500">
                  <span className="text-sm font-black text-slate-950">D</span>
                </div>
                <span className="text-lg font-extrabold text-foreground">
                  Drink<span className="text-emerald-500">It</span>
                </span>
              </Link>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={toggleTheme}
                  className="rounded-xl border border-slate-200 dark:border-white/10 p-2 hover:bg-muted transition-colors"
                  aria-label="Toggle theme"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
                </button>
                <button
                  onClick={handleClose}
                  className="rounded-xl p-2 hover:bg-muted transition-colors"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* User Section */}
            <div className="border-b border-slate-200 dark:border-white/10 px-4 py-4">
              {isAuthenticated ? (
                <Link href="/profile" onClick={handleClose} className="flex items-center gap-3">
                  <Avatar fallback={user?.name} size="md" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{user?.name}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </Link>
              ) : (
                <div className="flex gap-2">
                  <Link href="/login" onClick={handleClose} className="flex-1">
                    <Button variant="outline" className="w-full rounded-xl" size="sm">
                      Login
                    </Button>
                  </Link>
                  <Link href="/register" onClick={handleClose} className="flex-1">
                    <Button className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold" size="sm">
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="flex-1 overflow-y-auto py-4 scrollbar-thin">
              <div className="px-4 space-y-1">
                <Link
                  href="/"
                  onClick={handleClose}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
                >
                  <Home className="h-4 w-4 text-emerald-500" />
                  Home
                </Link>

                <div className="pt-3 pb-1">
                  <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Categories
                  </p>
                </div>
                {categories.map((cat) => (
                  <Link
                    key={cat.name}
                    href={cat.href}
                    onClick={handleClose}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm hover:bg-muted transition-colors"
                  >
                    {cat.name}
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}

                <div className="pt-3 pb-1">
                  <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Account
                  </p>
                </div>
                <Link
                  href="/profile/orders"
                  onClick={handleClose}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-muted transition-colors"
                >
                  <ShoppingBag className="h-4 w-4 text-cyan-500" />
                  My Orders
                </Link>
                <Link
                  href="/profile/wishlist"
                  onClick={handleClose}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-muted transition-colors"
                >
                  <Heart className="h-4 w-4 text-amber-500" />
                  Wishlist
                </Link>
                <Link
                  href={user?.role === 'DELIVERY_PARTNER' ? '/rider' : '/rider/login'}
                  onClick={handleClose}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                >
                  <Bike className="h-4 w-4 text-emerald-500" />
                  Rider Portal
                </Link>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-slate-200 dark:border-white/10 px-4 py-4">
              <a
                href="tel:1800-DRINKIT"
                className="flex items-center gap-3 text-sm text-muted-foreground"
              >
                <Phone className="h-4 w-4 text-emerald-500" />
                Need help? 1800-DRINKIT
              </a>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
