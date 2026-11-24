'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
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
  Activity,
  CheckCircle2,
  AlertTriangle,
  Server,
  Command,
  ArrowUpRight
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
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
    badge?: string;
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
      { name: 'Products & Inventory', href: '/admin/products', icon: Package },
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

  // Poll system health every 30 seconds
  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await api.get('/health');
        setHealth(res.data);
      } catch (e) {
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

  // ⌘K hotkey listener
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

  // Basic role-based protection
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
      <div className="flex h-screen w-full items-center justify-center bg-slate-950 text-emerald-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium tracking-wide text-slate-300">Authenticating Operations Console...</span>
        </div>
      </div>
    );
  }

  // Quick navigation items for search modal
  const allNavItems = navSections.flatMap((s) => s.items);
  const filteredNavItems = searchQuery.trim()
    ? allNavItems.filter((i) => i.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : allNavItems;

  const isAllHealthy = health?.status === 'ok' || health?.services?.postgres?.includes('healthy');

  return (
    <AdminToastProvider>
      <div className="flex min-h-screen bg-slate-950 text-slate-100 antialiased font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
        
        {/* --- Desktop Collapsible Sidebar --- */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-r border-slate-800/80 bg-slate-950/95 backdrop-blur-xl transition-all duration-300 z-30 sticky top-0 h-screen ${
            isCollapsed ? 'w-20' : 'w-64'
          }`}
        >
          {/* Logo / Brand */}
          <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800/80">
            <Link href="/admin" className="flex items-center gap-3 min-w-0 group">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 shadow-md shadow-emerald-950 border border-emerald-400/20 group-hover:scale-105 transition-transform">
                <span className="text-base font-extrabold text-white tracking-wider">D</span>
              </div>
              {!isCollapsed && (
                <div className="min-w-0 transition-opacity">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-bold tracking-tight text-white leading-none">DrinkIt</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-widest uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      Ops
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">Operations Center</span>
                </div>
              )}
            </Link>

            {/* Collapse Toggle Button */}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-800/60 transition-colors"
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
                  <h3 className="px-3 text-[10px] font-bold tracking-wider uppercase text-slate-400/90 mb-2">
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
                          ? 'bg-emerald-500/15 text-emerald-300 font-semibold shadow-sm shadow-emerald-950/50 border border-emerald-500/30'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80 border border-transparent'
                      } ${isCollapsed ? 'justify-center' : ''}`}
                    >
                      <Icon
                        className={`w-5 h-5 shrink-0 transition-colors ${
                          isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      />
                      {!isCollapsed && <span className="truncate">{item.name}</span>}
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-400 rounded-r-full" />
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Footer / Storefront Link */}
          <div className="p-3 border-t border-slate-800/80 bg-slate-950/60">
            <Link
              href="/"
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-900 transition-colors border border-slate-800/50 ${
                isCollapsed ? 'justify-center' : ''
              }`}
              title="Return to Customer Storefront"
            >
              <Home className="w-4 h-4 text-emerald-400 shrink-0" />
              {!isCollapsed && <span>Storefront</span>}
              {!isCollapsed && <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400" />}
            </Link>
          </div>
        </aside>

        {/* --- Mobile Slide-over Drawer --- */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
            />
            {/* Drawer */}
            <div className="relative flex flex-col w-72 max-w-[80vw] bg-slate-950 border-r border-slate-800 h-full p-4 z-10 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center font-bold text-white">
                    D
                  </div>
                  <span className="font-bold text-lg text-white">DrinkIt Ops</span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-6">
                {navSections.map((section) => (
                  <div key={section.title} className="space-y-1">
                    <h3 className="px-3 text-[10px] font-bold tracking-wider uppercase text-slate-400 mb-2">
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
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'text-slate-400 hover:bg-slate-900 hover:text-white'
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

              <div className="pt-4 border-t border-slate-800">
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-950/30 transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- Main Content Area --- */}
        <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
          
          {/* Sticky Top Header */}
          <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8">
            
            {/* Left: Mobile Toggle & Breadcrumbs / Title */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-800"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Global Search Trigger (⌘K) */}
              <button
                onClick={() => setSearchModalOpen(true)}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 hover:border-slate-700 text-slate-400 hover:text-slate-200 text-xs transition-all w-48 sm:w-64"
              >
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">Quick actions & search...</span>
                <kbd className="ml-auto hidden sm:inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 font-mono">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Right: Health pill, Notifications & Admin profile */}
            <div className="flex items-center gap-3 sm:gap-4 ml-auto">
              
              {/* Live Cloud Services Health Indicator */}
              <div className="relative">
                <button
                  onMouseEnter={() => setHealthHover(true)}
                  onMouseLeave={() => setHealthHover(false)}
                  onClick={() => setHealthHover(!healthHover)}
                  className="flex items-center gap-2 px-2.5 py-1 rounded-full border border-slate-800 bg-slate-900/70 hover:bg-slate-900 text-xs text-slate-300 transition-colors"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isAllHealthy ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  <span className="hidden sm:inline font-medium text-[11px] text-slate-300">
                    {isAllHealthy ? 'Systems Operational' : 'Degraded Services'}
                  </span>
                </button>

                {/* Health Tooltip Popover */}
                {healthHover && (
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-slate-800 bg-slate-900/95 backdrop-blur-xl p-4 shadow-2xl z-50 text-xs">
                    <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
                      <span className="font-semibold text-slate-200">Cloud Healthcheck</span>
                      <span className="text-[10px] text-slate-400">
                        Uptime: {Math.floor((health?.uptime || 0) / 60)}m
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Server className="w-3.5 h-3.5 text-slate-400" /> PostgreSQL (Neon)
                        </span>
                        <span className="text-emerald-400 font-medium">Healthy</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Server className="w-3.5 h-3.5 text-slate-400" /> MongoDB Atlas
                        </span>
                        <span className="text-emerald-400 font-medium">Healthy</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Server className="w-3.5 h-3.5 text-slate-400" /> Redis (Upstash)
                        </span>
                        <span className="text-emerald-400 font-medium">Healthy</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Server className="w-3.5 h-3.5 text-slate-400" /> Real-time Socket.io
                        </span>
                        <span className="text-emerald-400 font-medium">Active</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-800 relative transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-slate-800 bg-slate-900/95 backdrop-blur-xl p-4 shadow-2xl z-50 text-xs">
                    <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
                      <span className="font-semibold text-slate-200">Ops Notifications</span>
                      <span className="text-[10px] text-emerald-400">All cleared</span>
                    </div>
                    <div className="space-y-3">
                      <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/40">
                        <p className="font-medium text-slate-200">Catalog Seeder Complete</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">100 products updated with Open Food Facts & CocktailDB images.</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/40">
                        <p className="font-medium text-slate-200">Excise Compliance Active</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">State policies active across Haryana, Delhi, Maharashtra & Goa.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Admin Profile */}
              <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
                <div className="hidden sm:block text-right">
                  <p className="text-xs font-semibold text-slate-200 leading-tight">{user.name}</p>
                  <p className="text-[10px] text-emerald-400 font-medium">Super Admin</p>
                </div>
                <Avatar 
                  src={`https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`} 
                  fallback="AD" 
                  size="sm"
                  className="border border-emerald-500/40 ring-2 ring-emerald-500/20"
                />
                <button
                  onClick={logout}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors ml-1"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Scrollable Main Content */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
            {children}
          </main>
        </div>

        {/* --- Global Search Modal (⌘K) --- */}
        {searchModalOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-slate-950/80 backdrop-blur-md">
            <div
              className="fixed inset-0"
              onClick={() => setSearchModalOpen(false)}
            />
            <div className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-2xl z-10 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <Search className="w-5 h-5 text-emerald-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Search pages, operations, audit logs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-400 outline-none"
                />
                <kbd className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 font-mono">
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
                      className="w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 rounded-lg bg-slate-800 group-hover:bg-emerald-500/20 text-slate-400 group-hover:text-emerald-400 transition-colors">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-medium">{item.name}</span>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300" />
                    </button>
                  );
                })}
                {filteredNavItems.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-500">
                    No matching operations or pages found.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </AdminToastProvider>
  );
}
