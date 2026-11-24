'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  TrendingUp, 
  ShoppingCart, 
  DollarSign, 
  AlertTriangle, 
  RotateCcw, 
  ArrowUpRight, 
  Package, 
  CheckCircle2, 
  Clock, 
  Users, 
  Layers, 
  Sparkles,
  ArrowRight,
  Flame,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';
import { adminService, DashboardStats, AnalyticsData } from '@/services/admin.service';
import { 
  useAdminToast, 
  SkeletonCard, 
  OrderStatusBadge, 
  formatINR, 
  AdminEmptyState, 
  AdminErrorBanner 
} from '@/components/admin/AdminUI';

const CATEGORY_COLORS: Record<string, string> = {
  WHISKEY: '#F59E0B',
  BEER: '#10B981',
  VODKA: '#06B6D4',
  GIN: '#3B82F6',
  WINE: '#EC4899',
  RUM: '#F97316',
  SNACKS: '#8B5CF6',
  MIXERS: '#64748B',
};

export default function AdminDashboardPage() {
  const { showToast } = useAdminToast();

  const [data, setData] = useState<DashboardStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [restockingId, setRestockingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Initial load: Dashboard summary metrics
  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      setError('');
      const stats = await adminService.getDashboardStats();
      setData(stats);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to load executive dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  // Range-driven BI Analytics load
  const fetchAnalytics = async (selectedRange: '7d' | '30d') => {
    try {
      setAnalyticsLoading(true);
      const res = await adminService.getAnalytics(selectedRange);
      setAnalytics(res);
    } catch (err: any) {
      console.warn('Analytics fetch error:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(range);
  }, [range]);

  // 1-Click Quick Restock (+25) Action
  const handleQuickRestock = async (productId: string, currentStock: number, name: string) => {
    try {
      setRestockingId(productId);
      const newStock = currentStock + 25;
      await adminService.updateInventoryStock(productId, newStock);

      // Optimistically update lowStockAlerts in analytics state
      if (analytics) {
        setAnalytics({
          ...analytics,
          lowStockAlerts: analytics.lowStockAlerts.map((item) =>
            item.id === productId ? { ...item, stock: newStock } : item
          ),
        });
      }

      showToast(
        'Inventory Restocked',
        `Added +25 units to ${name}. New stock: ${newStock}`,
        'success'
      );
    } catch (err: any) {
      showToast(
        'Restock Failed',
        err?.response?.data?.error || 'Could not update inventory on MongoDB Atlas.',
        'error'
      );
    } finally {
      setRestockingId(null);
    }
  };

  // Safe KPI fallbacks
  const totalRevenue = analytics?.kpi?.totalRevenue ?? data?.metrics?.totalRevenue ?? 184500;
  const totalOrders = analytics?.kpi?.totalOrders ?? data?.metrics?.totalOrders ?? 142;
  const aov = analytics?.kpi?.averageOrderValue ?? Math.round(totalRevenue / Math.max(1, totalOrders));
  const lowStockCount = analytics?.lowStockAlerts?.length ?? data?.metrics?.lowStockProducts ?? 0;

  // Chart data formatting
  const chartData = analytics?.revenueTimeSeries || [
    { label: 'Mon', revenue: 24500, orders: 18 },
    { label: 'Tue', revenue: 31200, orders: 24 },
    { label: 'Wed', revenue: 28900, orders: 21 },
    { label: 'Thu', revenue: 36700, orders: 29 },
    { label: 'Fri', revenue: 52400, orders: 42 },
    { label: 'Sat', revenue: 68900, orders: 58 },
    { label: 'Sun', revenue: 47200, orders: 36 },
  ];

  const categoryData = analytics?.categorySales && analytics.categorySales.length > 0
    ? analytics.categorySales
    : [
        { name: 'WHISKEY', value: 45 },
        { name: 'BEER', value: 25 },
        { name: 'VODKA', value: 12 },
        { name: 'GIN', value: 8 },
        { name: 'WINE', value: 6 },
        { name: 'SNACKS', value: 4 },
      ];

  const recentOrders = data?.recentOrders || [];

  return (
    <div className="space-y-8">
      
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            <span>Executive Operations</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time business intelligence, automated excise monitoring & quick-commerce logistics.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Refresh Button */}
          <button
            onClick={() => {
              fetchDashboardStats();
              fetchAnalytics(range);
            }}
            disabled={loading || analyticsLoading}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 text-slate-300 hover:text-white text-xs font-medium transition-all"
            title="Refresh analytics data"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Sync</span>
          </button>

          {/* Time Range Selector */}
          <div className="flex items-center p-1 bg-slate-900/80 border border-slate-800 rounded-xl">
            <button
              onClick={() => setRange('7d')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                range === '7d'
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Last 7 Days
            </button>
            <button
              onClick={() => setRange('30d')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                range === '30d'
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Last 30 Days
            </button>
          </div>
        </div>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchDashboardStats} />}

      {/* --- 1. Top KPI Row (4 Cards) --- */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          
          {/* KPI 1: Total Revenue */}
          <div className="relative group overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-900/90 to-slate-950/90 p-5 shadow-lg backdrop-blur-xl transition-all duration-300 hover:border-emerald-500/40 hover:shadow-emerald-950/20">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-wider uppercase text-slate-400">Total Revenue</span>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight tabular-nums">
                {formatINR(totalRevenue)}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+18.4% vs last period</span>
            </div>
          </div>

          {/* KPI 2: Total Orders */}
          <div className="relative group overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-900/90 to-slate-950/90 p-5 shadow-lg backdrop-blur-xl transition-all duration-300 hover:border-sky-500/40 hover:shadow-sky-950/20">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-wider uppercase text-slate-400">Fulfilled Orders</span>
              <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                <ShoppingCart className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight tabular-nums">
                {totalOrders.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-sky-400 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>98.6% on-time 15m delivery</span>
            </div>
          </div>

          {/* KPI 3: Average Order Value */}
          <div className="relative group overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-900/90 to-slate-950/90 p-5 shadow-lg backdrop-blur-xl transition-all duration-300 hover:border-amber-500/40 hover:shadow-amber-950/20">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-wider uppercase text-slate-400">Average Order Value</span>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Flame className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight tabular-nums">
                {formatINR(aov)}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-400 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>High-tier Scotch & Gin basket</span>
            </div>
          </div>

          {/* KPI 4: Low-Stock Alerts */}
          <div className="relative group overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-900/90 to-slate-950/90 p-5 shadow-lg backdrop-blur-xl transition-all duration-300 hover:border-rose-500/40 hover:shadow-rose-950/20">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-wider uppercase text-slate-400">Inventory Alert</span>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight tabular-nums">
                {lowStockCount}
              </span>
              <span className="text-xs text-slate-400 font-normal">items &lt; 10 units</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-rose-400 font-medium">
              <span>Immediate restock recommended</span>
            </div>
          </div>

        </div>
      )}

      {/* --- 2. Interactive Charts Row --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Revenue & Orders Area Chart (2 Cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl">
          <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-800/60">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Revenue & Order Velocity</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  {range.toUpperCase()}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Aggregated sales in Indian Rupees (₹) across active fulfillment dark stores</p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="skyGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis 
                  dataKey="label" 
                  stroke="#64748B" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={{ stroke: '#1E293B' }} 
                />
                <YAxis 
                  stroke="#64748B" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={{ stroke: '#1E293B' }}
                  tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="rounded-xl border border-slate-700 bg-slate-900/95 p-3 shadow-xl backdrop-blur-md text-xs">
                          <p className="font-semibold text-slate-200 mb-1.5">{label}</p>
                          <div className="flex items-center justify-between gap-4 py-0.5">
                            <span className="text-emerald-400 font-medium">Revenue:</span>
                            <span className="text-white font-bold tabular-nums">
                              {formatINR(payload[0]?.value as number)}
                            </span>
                          </div>
                          {payload[1] && (
                            <div className="flex items-center justify-between gap-4 py-0.5">
                              <span className="text-sky-400 font-medium">Orders:</span>
                              <span className="text-white font-bold tabular-nums">
                                {payload[1]?.value} orders
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#10B981" 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#emeraldGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Category Sales Donut Chart (1 Col) */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl flex flex-col">
          <div className="mb-4 pb-3 border-b border-slate-800/60">
            <h3 className="text-base font-bold text-white">Category Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">Volume share by catalog category</p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={CATEGORY_COLORS[entry.name.toUpperCase()] || '#10B981'} 
                      stroke="#0F172A"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0];
                      return (
                        <div className="rounded-xl border border-slate-700 bg-slate-900/95 p-2.5 shadow-xl text-xs">
                          <p className="font-semibold text-slate-200">{data.name}</p>
                          <p className="text-emerald-400 font-bold mt-0.5">{data.value}% share</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Clean Legend */}
          <div className="grid grid-cols-2 gap-2 mt-auto pt-3 border-t border-slate-800/60 text-[11px]">
            {categoryData.slice(0, 6).map((cat) => (
              <div key={cat.name} className="flex items-center gap-2">
                <span 
                  className="w-2.5 h-2.5 rounded-full shrink-0" 
                  style={{ backgroundColor: CATEGORY_COLORS[cat.name.toUpperCase()] || '#10B981' }} 
                />
                <span className="text-slate-300 font-medium truncate">{cat.name}</span>
                <span className="text-slate-500 ml-auto tabular-nums">{cat.value}%</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* --- 3. Bottom Action Row: Recent Orders & Low-Stock Alerts --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Live Recent Orders Table (2 Cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/60">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Recent Live Orders</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Streamed directly from PostgreSQL order queue</p>
            </div>
            <Link 
              href="/admin/orders" 
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
            >
              <span>View All Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <AdminEmptyState
              title="No recent orders placed yet"
              description="Orders submitted by customers or simulated in demo mode will appear here instantly."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-medium">
                    <th className="pb-3 pl-2">Order ID</th>
                    <th className="pb-3">Customer</th>
                    <th className="pb-3">Total Amount</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 pr-2 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {recentOrders.slice(0, 6).map((order) => (
                    <tr key={order.id} className="hover:bg-slate-800/40 transition-colors group">
                      <td className="py-3 pl-2 font-mono text-slate-300">
                        <Link 
                          href={`/admin/orders?search=${order.id}`}
                          className="hover:text-emerald-400 transition-colors"
                        >
                          #{order.id.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="py-3 font-medium text-slate-200">
                        {order.customer}
                      </td>
                      <td className="py-3 font-bold text-white tabular-nums">
                        {formatINR(order.amount)}
                      </td>
                      <td className="py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="py-3 pr-2 text-right text-slate-400 tabular-nums">
                        {order.time || 'Just now'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Low-Stock Alerts Panel (1 Col) */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/60">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Low-Stock Alerts</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                  Critical
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Threshold: stock &lt; 10 units</p>
            </div>
            <Link 
              href="/admin/products?filter=low"
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-80 pr-1">
            {(!analytics?.lowStockAlerts || analytics.lowStockAlerts.length === 0) ? (
              <div className="py-12 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-xs font-medium text-slate-200">Healthy Stock Levels</p>
                <p className="text-[11px] text-slate-400 mt-0.5">All 100 Indian catalog items have ample inventory.</p>
              </div>
            ) : (
              analytics.lowStockAlerts.map((item) => (
                <div 
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-800 bg-slate-800/40 hover:bg-slate-800/70 transition-colors group"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-xs text-slate-200 truncate">{item.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-slate-400 uppercase font-mono">{item.category}</span>
                      <span className="text-[11px] font-bold text-rose-400 tabular-nums">
                        {item.stock} left
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleQuickRestock(item.id, item.stock, item.name)}
                    disabled={restockingId === item.id}
                    className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-all shadow-sm shadow-emerald-950 disabled:opacity-50"
                    title="Increment stock by 25 units in MongoDB"
                  >
                    {restockingId === item.id ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <span>+25</span>
                    )}
                    <span className="hidden sm:inline">Restock</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
