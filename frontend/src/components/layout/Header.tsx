'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import {
  Search,
  ShoppingCart,
  User,
  Menu,
  X,
  Heart,
  ChevronDown,
  MapPin,
  LogOut,
  Package,
  Settings,
  LayoutDashboard,
  Sun,
  Moon,
  Zap,
  Check,
  Navigation,
  Radio,
  Bike,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { RootState } from '@/store/store';
import { setCartDrawerOpen, setMobileMenuOpen, setSearchOpen, openTrackingForOrder } from '@/store/slices/uiSlice';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/components/ThemeProvider';

const categories = [
  { name: 'Whiskey', href: '/products?category=WHISKEY' },
  { name: 'Beer', href: '/products?category=BEER' },
  { name: 'Wine', href: '/products?category=WINE' },
  { name: 'Vodka', href: '/products?category=VODKA' },
  { name: 'Gin', href: '/products?category=GIN' },
  { name: 'Rum', href: '/products?category=RUM' },
  { name: 'Mixers', href: '/products?category=MIXERS' },
  { name: 'Snacks', href: '/products?category=SNACKS' },
];

const searchPlaceholders = [
  "Search 'Single Malt Whiskey'...",
  "Search 'Chilled Craft Beer'...",
  "Search 'Gin & Tonic Combos'...",
  "Search 'Party Mixers & Ice'...",
  "Search 'Old Monk' or 'Sula Wine'...",
];

const quickLocations = [
  { name: 'Indiranagar, Bengaluru', eta: '12 mins' },
  { name: 'Koramangala 4th Block', eta: '10 mins' },
  { name: 'Cyber City, Gurugram', eta: '12 mins' },
  { name: 'Bandra West, Mumbai', eta: '14 mins' },
  { name: 'Connaught Place, Delhi', eta: '12 mins' },
];

export default function Header() {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useAuth();
  const { theme, toggleTheme, mounted: themeMounted } = useTheme();
  const cartItems = useSelector((state: RootState) => state.cart.items);
  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);
  const { logout } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [customLocation, setCustomLocation] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  useEffect(() => {
    setMounted(true);
    const syncLocation = () => {
      try {
        const savedLoc = localStorage.getItem('drinkit_location');
        if (savedLoc) setSelectedLocation(savedLoc);
      } catch {
        // ignore
      }
    };
    syncLocation();
    window.addEventListener('drinkit:location-updated', syncLocation);

    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('drinkit:location-updated', syncLocation);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % searchPlaceholders.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const handleSelectLocation = (loc: string) => {
    setSelectedLocation(loc);
    try {
      localStorage.setItem('drinkit_location', loc);
    } catch {
      // ignore
    }
    setShowLocationModal(false);
  };

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 w-full transition-all duration-300',
          scrolled
            ? 'bg-white/85 dark:bg-[#090D16]/85 backdrop-blur-xl shadow-soft-md border-b border-slate-200/80 dark:border-white/10'
            : 'bg-white/75 dark:bg-[#090D16]/75 backdrop-blur-xl border-b border-slate-200/60 dark:border-white/10'
        )}
      >
        {/* Main Header */}
        <motion.div
          style={{ scaleX }}
          className="h-[2px] w-full origin-left bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400"
        />
        <div className="flex w-full h-16 items-center justify-between gap-3 px-4 md:px-6">
          {/* Left: Logo & Live ETA Pill */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              className="lg:hidden rounded-xl p-2 text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              onClick={() => dispatch(setMobileMenuOpen(true))}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="flex items-center gap-2 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-cyan-500 shadow-lg shadow-emerald-500/25 group-hover:scale-105 transition-transform">
                <span className="text-lg font-black text-slate-950">D</span>
              </div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white hidden sm:block">
                Drink<span className="text-emerald-500 dark:text-emerald-400">It</span>
              </span>
            </Link>

            {/* Live Delivery ETA Pill */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowLocationModal(true)}
              className="flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 dark:bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 dark:hover:border-emerald-400/40 transition-all max-w-[200px] sm:max-w-[240px]"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <Zap className="h-3 w-3 text-amber-500 dark:text-amber-400 shrink-0 hidden xs:inline" />
              <span className="truncate">
                12 mins • {selectedLocation || 'Select Location'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </motion.button>
          </div>

          {/* Center: Animated Cycling Search Bar */}
          <div className="flex-1 max-w-xl mx-2 hidden md:block">
            <button
              onClick={() => dispatch(setSearchOpen(true))}
              className="relative flex w-full h-10 items-center gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-[#111827]/90 px-3.5 text-sm text-slate-500 dark:text-slate-400 hover:border-emerald-500/40 dark:hover:border-emerald-400/40 hover:bg-white dark:hover:bg-[#161F30] transition-all overflow-hidden group"
            >
              <Search className="h-4 w-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
              <div className="relative flex-1 h-5 overflow-hidden text-left">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={placeholderIndex}
                    initial={{ y: 14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -14, opacity: 0 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    className="block truncate text-sm text-slate-500 dark:text-slate-400"
                  >
                    {searchPlaceholders[placeholderIndex]}
                  </motion.span>
                </AnimatePresence>
              </div>
              <kbd className="ml-auto hidden rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#090D16] px-2 py-0.5 text-[10px] font-mono text-slate-500 dark:text-slate-400 lg:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Mobile Search */}
            <button
              className="md:hidden rounded-xl p-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              onClick={() => dispatch(setSearchOpen(true))}
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>

            {/* Theme Toggle */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={themeMounted && theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-[#111827] text-slate-700 dark:text-amber-300 hover:border-emerald-500/40 dark:hover:border-white/20 transition-colors"
            >
              <AnimatePresence mode="wait" initial={false}>
                {!themeMounted || theme === 'dark' ? (
                  <motion.span
                    key="sun"
                    initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Sun className="h-4 w-4" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.18 }}
                    className="text-slate-700"
                  >
                    <Moon className="h-4 w-4" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            {/* Wishlist */}
            <Link href="/profile/wishlist" className="hidden sm:flex">
              <Button
                variant="ghost"
                size="icon"
                className="relative h-9 w-9 rounded-xl border border-transparent hover:border-slate-200 dark:hover:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <Heart className="h-4 w-4" />
                {mounted && wishlistItems.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-slate-950">
                    {wishlistItems.length}
                  </span>
                )}
              </Button>
            </Link>

            {/* Cart Button with Badge */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => dispatch(setCartDrawerOpen(true))}
              aria-label="Open cart"
              className="relative flex h-9 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-500/15 px-3 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-all"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden lg:inline text-xs font-bold">Cart</span>
              <AnimatePresence>
                {mounted && cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                    className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-extrabold text-slate-950 shadow-sm"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            {/* User */}
            {!mounted ? (
              <div className="hidden md:flex w-[110px] h-9" />
            ) : isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-[#111827] px-2 py-1 hover:border-emerald-500/40 transition-colors"
                >
                  <Avatar fallback={user?.name} size="sm" className="h-7 w-7" />
                  <span className="hidden lg:block text-xs font-semibold max-w-[90px] truncate text-foreground">
                    {user?.name?.split(' ')[0]}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground hidden lg:block" />
                </button>

                {/* User Dropdown */}
                {showUserMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowUserMenu(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 z-50 w-56 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-2 shadow-soft-lg animate-scale-in">
                      <div className="px-3 py-2 border-b border-slate-200 dark:border-white/10 mb-1">
                        <p className="text-sm font-semibold text-foreground">{user?.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                      </div>
                      <Link
                        href="/profile"
                        className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                      >
                        <User className="h-4 w-4 text-emerald-500" />
                        My Profile
                      </Link>
                      <Link
                        href="/profile/orders"
                        className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                      >
                        <Package className="h-4 w-4 text-cyan-500" />
                        My Orders
                      </Link>
                      <Link
                        href="/profile/wishlist"
                        className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                      >
                        <Heart className="h-4 w-4 text-amber-500" />
                        Wishlist
                      </Link>
                      <Link
                        href="/profile/addresses"
                        className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                      >
                        <MapPin className="h-4 w-4 text-emerald-500" />
                        Addresses
                      </Link>
                      <Link
                        href="/profile/settings"
                        className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                      >
                        <Settings className="h-4 w-4 text-muted-foreground" />
                        Settings
                      </Link>
                      {user?.role === 'ADMIN' ? (
                        <Link
                          href="/admin"
                          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <LayoutDashboard className="h-4 w-4 text-emerald-500" />
                          Admin Dashboard
                        </Link>
                      ) : user?.role !== 'DELIVERY_PARTNER' ? (
                        <Link
                          href="/profile"
                          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <LayoutDashboard className="h-4 w-4 text-emerald-500" />
                          Dashboard
                        </Link>
                      ) : null}
                      <Link
                        href={user?.role === 'DELIVERY_PARTNER' ? '/rider' : '/rider/login'}
                        className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                      >
                        <Bike className="h-4 w-4 text-cyan-500" />
                        Rider Portal
                      </Link>
                      <div className="border-t border-slate-200 dark:border-white/10 mt-1 pt-1">
                        <button
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                          onClick={() => {
                            setShowUserMenu(false);
                            logout();
                          }}
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="rounded-xl">
                    Login
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Category Navigation */}
        <div className="border-t border-slate-200/60 dark:border-white/10 hidden lg:block">
          <div className="w-full px-4 md:px-6">
            <nav className="flex items-center justify-between h-10">
              <div className="flex items-center gap-1">
                <Link
                  href="/products"
                  className="px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors rounded-lg hover:bg-emerald-500/10"
                >
                  All Products
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.name}
                    href={cat.href}
                    className="px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors rounded-lg hover:bg-emerald-500/10"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={mounted && user?.role === 'DELIVERY_PARTNER' ? '/rider' : '/rider/login'}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                >
                  <Bike className="h-3 w-3" />
                  Rider Portal
                </Link>
                <button
                  onClick={() => dispatch(openTrackingForOrder('DEMO-894210'))}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-[11px] font-bold text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 transition-colors"
                >
                  <Radio className="h-3 w-3 animate-pulse" />
                  Live Rider Demo
                </button>
                <Link
                  href="/products?sort=discount"
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-colors"
                >
                  🔥 Flash Deals
                </Link>
              </div>
            </nav>
          </div>
        </div>
      </header>

      {/* Location Selector Modal */}
      <AnimatePresence>
        {showLocationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLocationModal(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-soft-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">Delivery Location</h3>
                    <p className="text-xs text-muted-foreground">Express 12-min dark stores near you</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowLocationModal(false)}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Custom Location Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (customLocation.trim()) {
                    handleSelectLocation(customLocation.trim());
                    setCustomLocation('');
                  }
                }}
                className="flex gap-2 mb-4"
              >
                <input
                  type="text"
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  placeholder="Enter area, street, or pincode..."
                  className="flex-1 h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <Button
                  type="submit"
                  size="sm"
                  className="h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold"
                >
                  Set
                </Button>
              </form>

              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Active Dark Store Hubs
              </p>
              <div className="space-y-2">
                {quickLocations.map((loc) => {
                  const active = selectedLocation === loc.name;
                  return (
                    <button
                      key={loc.name}
                      onClick={() => handleSelectLocation(loc.name)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all',
                        active
                          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#090D16]/60 hover:border-emerald-500/30 text-foreground'
                      )}
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <Navigation className="h-3.5 w-3.5 text-emerald-500" />
                        {loc.name}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {loc.eta}
                        {active && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
