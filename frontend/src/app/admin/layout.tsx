'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Truck,
  ShieldAlert,
  ClipboardList,
  Search,
  Bell,
  Home,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Server,
  ArrowUpRight,
  Boxes,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/components/ThemeProvider';
import { Avatar } from '@/components/ui/avatar';
import { AdminToastProvider } from '@/components/admin/AdminUI';
import api from '@/lib/api';

interface NavSection {
  title: string;
  items: Array<{
    name: string;
    href: string;
    icon: any;
    exact?: boolean;
  }>;
}

const navSections: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: 'Operations',
    items: [
      { name: 'Orders', href: '/admin/orders', icon: ShoppingCart },
      { name: 'Inventory Control', href: '/admin/inventory', icon: Boxes },
      { name: 'Products Catalog', href: '/admin/products', icon: Package },
      { name: 'Delivery Fleet', href: '/admin/delivery', icon: Truck },
    ],
  },
  {
    title: 'Trust & Safety',
    items: [
      { name: 'Users & KYC', href: '/admin/users', icon: Users },
      { name: 'Excise Compliance', href: '/admin/compliance', icon: ShieldAlert },
      { name: 'Audit Logs', href: '/admin/audit-logs', icon: ClipboardList },
    ],
  },
];

interface HealthStatus {
  status: string;
  uptime: number;
  services: {
    postgres: string;
    mongodb: string;
    redis: string;
    kafka?: string;
  };
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user, logout } = useAuth();
  const { theme, toggleTheme, mounted: themeMounted } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthHover, setHealthHover] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await api.get('/health');
        setHealth(res.data);
      } catch {
        setHealth({
          status: 'degraded',
          uptime: 0,
          services: { postgres: 'unreachable', mongodb: 'unreachable', redis: 'unreachable' },
        });
      }
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchModalOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!isAuthenticated) {
      router.push('/login?returnUrl=/admin');
    } else if (user?.role !== 'ADMIN') {
      router.push('/');
    }
  }, [isAuthenticated, user, router, mounted]);

  if (!mounted || !isAuthenticated || user?.role !== 'ADMIN') {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50 dark:bg-[#090D16] text-emerald-500">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium tracking-wide text-muted-foreground">
            Authenticating Operations Console...
          </span>
        </div>
      </div>
    );
  }

  const allNavItems = navSections.flatMap((s) => s.items);
  const filteredNavItems = searchQuery.trim()
    ? allNavItems.filter((i) => i.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : allNavItems;

  const isAllHealthy = health?.status === 'ok' || health?.services?.postgres?.includes('healthy');

  return (
    <AdminToastProvider>
      <div className="flex min-h-screen bg-slate-50 dark:bg-[#090D16] text-foreground antialiased font-sans">
        {/* --- Desktop Collapsible Sidebar --- */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-xl transition-all duration-300 z-30 sticky top-0 h-screen ${
            isCollapsed ? 'w-20' : 'w-64'
          }`}
        >
          {/* Logo / Brand */}
          <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-white/10">
            <Link href="/admin" className="flex items-center gap-3 min-w-0 group">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-400 to-cyan-500 shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                <span className="text-base font-black text-slate-950 tracking-wider">D</span>
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-extrabold tracking-tight text-foreground leading-none">
                      DrinkIt
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-widest uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      Ops
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground block mt-0.5">
                    Operations Center
                  </span>
                </div>
              )}
            </Link>

            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted border border-slate-200 dark:border-white/10 transition-colors"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Nav Links */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            {navSections.map((section) => (
              <div key={section.title} className="space-y-1">
                {!isCollapsed && (
                  <h3 className="px-3 text-[10px] font-bold tracking-wider uppercase text-muted-foreground mb-2">
                    {section.title}
                  </h3>
                )}
                {section.items.map((item) => {
                  const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={isCollapsed ? item.name : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30'
                          : 'text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-white/5 border border-transparent'
                      } ${isCollapsed ? 'justify-center' : ''}`}
                    >
                      <Icon
                        className={`w-5 h-5 shrink-0 transition-colors ${
                          isActive ? 'text-emerald-500' : 'text-muted-foreground group-hover:text-foreground'
                        }`}
                      />
                      {!isCollapsed && <span className="truncate">{item.name}</span>}
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-500 rounded-r-full" />
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Storefront Link */}
          <div className="p-3 border-t border-slate-200 dark:border-white/10">
            <Link
              href="/"
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors border border-slate-200 dark:border-white/10 ${
                isCollapsed ? 'justify-center' : ''
              }`}
              title="Return to Customer Storefront"
            >
              <Home className="w-4 h-4 text-emerald-500 shrink-0" />
              {!isCollapsed && <span>Storefront</span>}
              {!isCollapsed && <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-muted-foreground" />}
            </Link>
          </div>
        </aside>

        {/* --- Mobile Slide-over Drawer --- */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="relative flex flex-col w-72 max-w-[80vw] bg-white dark:bg-[#090D16] border-r border-slate-200 dark:border-white/10 h-full p-4 z-10 shadow-2xl"
              >
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-400 to-cyan-500 flex items-center justify-center font-black text-slate-950">
                      D
                    </div>
                    <span className="font-extrabold text-lg text-foreground">DrinkIt Ops</span>
                  </div>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-6">
                  {navSections.map((section) => (
                    <div key={section.title} className="space-y-1">
                      <h3 className="px-3 text-[10px] font-bold tracking-wider uppercase text-muted-foreground mb-2">
                        {section.title}
                      </h3>
                      {section.items.map((item) => {
                        const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                              isActive
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                          >
                            <Icon className="w-5 h-5 shrink-0" />
                            <span>{item.name}</span>
                          </Link>
                        );
                      })}
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    <Home className="w-4 h-4 text-emerald-500" />
                    <span>Back to Storefront</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* --- Main Content Area --- */}
        <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
          {/* Sticky Top Header */}
          <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 dark:border-white/10 bg-white/85 dark:bg-[#090D16]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted border border-slate-200 dark:border-white/10"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                onClick={() => setSearchModalOpen(true)}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-[#111827] hover:border-emerald-500/40 text-muted-foreground hover:text-foreground text-xs transition-all w-44 sm:w-64"
              >
                <Search className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">Quick actions & search...</span>
                <kbd className="ml-auto hidden sm:inline-flex items-center gap-0.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#090D16] px-1.5 py-0.5 text-[10px] font-mono">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-[#111827] text-foreground dark:text-amber-300 hover:border-emerald-500/40 transition-colors"
              >
                {!themeMounted || theme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              {/* Live Cloud Health Pill */}
              <div className="relative">
                <button
                  onMouseEnter={() => setHealthHover(true)}
                  onMouseLeave={() => setHealthHover(false)}
                  onClick={() => setHealthHover(!healthHover)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-[#111827] text-xs text-foreground transition-colors"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isAllHealthy ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  <span className="hidden sm:inline font-semibold text-[11px]">
                    {isAllHealthy ? 'Systems Operational' : 'Standby / Degraded'}
                  </span>
                </button>

                <AnimatePresence>
                  {healthHover && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-2xl z-50 text-xs"
                    >
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200 dark:border-white/10">
                        <span className="font-bold text-foreground">Cloud Healthcheck</span>
                        <span className="text-[10px] text-muted-foreground">
                          Uptime: {Math.floor((health?.uptime || 0) / 60)}m
                        </span>
                      </div>
                      <div className="space-y-2">
                        {[
                          { label: 'PostgreSQL (Neon)', val: health?.services?.postgres },
                          { label: 'MongoDB Atlas', val: health?.services?.mongodb },
                          { label: 'Redis (Upstash)', val: health?.services?.redis },
                        ].map((svc) => (
                          <div key={svc.label} className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1.5">
                              <Server className="w-3.5 h-3.5" /> {svc.label}
                            </span>
                            <span
                              className={`font-semibold capitalize ${
                                svc.val?.includes('healthy')
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-500'
                              }`}
                            >
                              {svc.val || 'checking'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted border border-slate-200 dark:border-white/10 relative transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
                </button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-2xl z-50 text-xs"
                    >
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200 dark:border-white/10">
                        <span className="font-bold text-foreground">Ops Notifications</span>
                        <span className="text-[10px] text-emerald-500 font-semibold">Live</span>
                      </div>
                      <div className="space-y-2.5">
                        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                          <p className="font-semibold text-foreground">Catalog Seeder Complete</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            100 products active across Whiskey, Beer, Wine & Mixers.
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                          <p className="font-semibold text-foreground">Excise Compliance Active</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            21+ Aadhaar e-KYC & dry-day guardrails active.
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Admin Profile */}
              <div className="flex items-center gap-2.5 pl-2.5 border-l border-slate-200 dark:border-white/10">
                <div className="hidden sm:block text-right">
                  <p className="text-xs font-bold text-foreground leading-tight">{user.name}</p>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                    Super Admin
                  </p>
                </div>
                <Avatar fallback={user.name} size="sm" className="border border-emerald-500/40" />
                <button
                  onClick={logout}
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
            {children}
          </main>
        </div>

        {/* --- Global Search Modal (⌘K) --- */}
        <AnimatePresence>
          {searchModalOpen && (
            <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setSearchModalOpen(false)}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                className="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-2xl z-10"
              >
                <div className="flex items-center gap-3 border-b border-slate-200 dark:border-white/10 pb-3">
                  <Search className="w-5 h-5 text-emerald-500 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search pages, operations, audit logs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                    className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
                  />
                  <kbd className="rounded border border-slate-200 dark:border-white/10 bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground font-mono">
                    ESC
                  </kbd>
                </div>

                <div className="mt-3 max-h-72 overflow-y-auto space-y-1">
                  {filteredNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href}
                        onClick={() => {
                          router.push(item.href);
                          setSearchModalOpen(false);
                        }}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs text-foreground hover:bg-muted transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 rounded-lg bg-muted group-hover:bg-emerald-500/15 text-muted-foreground group-hover:text-emerald-500 transition-colors">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="font-semibold">{item.name}</span>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground" />
                      </button>
                    );
                  })}
                  {filteredNavItems.length === 0 && (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                      No matching operations or pages found.
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </AdminToastProvider>
  );
}
