'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
  RotateCcw,
  Truck,
  Search,
  Plus,
  Minus,
  X,
  ArrowRight,
  Navigation,
  FileText,
  Package,
  BarChart3,
  PieChart as PieChartIcon,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  adminService,
  DashboardStats,
  AnalyticsData,
  InventoryItem,
  AdminOrder,
} from '@/services/admin.service';
import {
  useAdminToast,
  AnimatedCounter,
  SkeletonCard,
  SkeletonTable,
  OrderStatusBadge,
  formatINR,
  AdminEmptyState,
  AdminErrorBanner,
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

const INVENTORY_CATEGORIES = [
  'ALL',
  'WHISKEY',
  'BEER',
  'VODKA',
  'GIN',
  'WINE',
  'RUM',
  'MIXERS',
  'SNACKS',
];

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

export default function AdminDashboardPage() {
  const { showToast } = useAdminToast();

  // Dashboard & Analytics state
  const [data, setData] = useState<DashboardStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [trendMetric, setTrendMetric] = useState<'revenue' | 'orders'>('revenue');
  const [categoryChartMode, setCategoryChartMode] = useState<'donut' | 'bar'>('donut');
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [error, setError] = useState('');

  // Modular Ops Table state
  const [opsTab, setOpsTab] = useState<'inventory' | 'orders'>('inventory');

  // Inventory table state
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [inventoryError, setInventoryError] = useState('');
  const [invSearch, setInvSearch] = useState('');
  const [invCategory, setInvCategory] = useState('ALL');
  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);

  // Orders table state
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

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

  const fetchAnalytics = async (selectedRange: '7d' | '30d') => {
    try {
      setAnalyticsLoading(true);
      const res = await adminService.getAnalytics(selectedRange);
      setAnalytics(res);
    } catch (err) {
      console.warn('Analytics fetch error:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchInventory = async () => {
    try {
      setInventoryLoading(true);
      setInventoryError('');
      const res = await adminService.getInventory({
        page: 1,
        limit: 50,
        category: invCategory !== 'ALL' ? invCategory : undefined,
        search: invSearch.trim() || undefined,
      });
      setInventory(res.data || []);
    } catch (err: any) {
      setInventoryError(err?.response?.data?.error || 'Could not load inventory.');
    } finally {
      setInventoryLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      setOrdersLoading(true);
      setOrdersError('');
      const res = await adminService.getOrders({
        page: 1,
        limit: 25,
        status: orderStatusFilter || undefined,
      });
      setOrders(res.data || []);
    } catch (err: any) {
      setOrdersError(err?.response?.data?.error || 'Could not load orders.');
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
    fetchOrders();
  }, []);

  useEffect(() => {
    fetchAnalytics(range);
  }, [range]);

  useEffect(() => {
    fetchInventory();
  }, [invCategory, invSearch]);

  useEffect(() => {
    fetchOrders();
  }, [orderStatusFilter]);

  // Instant stock adjust (-1, +1, +25)
  const handleAdjustStock = async (item: InventoryItem, delta: number) => {
    const nextStock = Math.max(0, item.stock + delta);
    if (nextStock === item.stock) return;
    try {
      setUpdatingStockId(item._id);
      const updated = await adminService.updateInventoryStock(item._id, nextStock);
      setInventory((prev) =>
        prev.map((row) =>
          row._id === item._id
            ? { ...row, stock: updated.stock, stockStatus: updated.stockStatus }
            : row
        )
      );
      showToast(
        'Stock Updated',
        `${item.name} stock updated to ${updated.stock} units`,
        'success'
      );
    } catch (err: any) {
      showToast(
        'Stock Update Failed',
        err?.response?.data?.error || 'Failed to update product stock.',
        'error'
      );
    } finally {
      setUpdatingStockId(null);
    }
  };

  // Order status update
  const handleOrderStatusChange = async (orderId: string, newStatus: string) => {
    try {
      setUpdatingOrderId(orderId);
      await adminService.updateOrderStatus(orderId, newStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      showToast(
        'Order Updated',
        `Order #${orderId.slice(0, 8)} moved to ${newStatus}`,
        'success'
      );
    } catch (err: any) {
      showToast(
        'Update Failed',
        err?.response?.data?.error || 'Could not update order status.',
        'error'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    if (!orderSearch.trim()) return orders;
    const q = orderSearch.toLowerCase();
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.user?.name?.toLowerCase().includes(q) ||
        o.user?.email?.toLowerCase().includes(q)
    );
  }, [orders, orderSearch]);

  // Derived KPIs
  const totalOrders = analytics?.kpi?.totalOrders ?? data?.metrics?.totalOrders ?? 0;
  const totalRevenue = analytics?.kpi?.totalRevenue ?? data?.metrics?.totalRevenue ?? 0;
  const activeDeliveriesFromOrders = orders.filter(
    (o) => o.status === 'OUT_FOR_DELIVERY' || o.status === 'PREPARING' || o.status === 'CONFIRMED'
  ).length;
  const activeDeliveries =
    activeDeliveriesFromOrders > 0
      ? activeDeliveriesFromOrders
      : (data?.metrics?.pendingOrders ?? 0) + (data?.metrics?.confirmedOrders ?? 0);
  const lowStockSkus =
    data?.metrics?.lowStockProducts ??
    analytics?.lowStockAlerts?.length ??
    inventory.filter((i) => i.stock <= 20).length;

  const chartData = analytics?.revenueTimeSeries || [
    { label: 'Mon', revenue: 24500, orders: 18 },
    { label: 'Tue', revenue: 31200, orders: 24 },
    { label: 'Wed', revenue: 28900, orders: 21 },
    { label: 'Thu', revenue: 36700, orders: 29 },
    { label: 'Fri', revenue: 52400, orders: 42 },
    { label: 'Sat', revenue: 68900, orders: 58 },
    { label: 'Sun', revenue: 47200, orders: 36 },
  ];

  const categoryData =
    analytics?.categorySales && analytics.categorySales.length > 0
      ? analytics.categorySales
      : [
          { name: 'WHISKEY', value: 45 },
          { name: 'BEER', value: 25 },
          { name: 'VODKA', value: 12 },
          { name: 'GIN', value: 8 },
          { name: 'WINE', value: 6 },
          { name: 'SNACKS', value: 4 },
        ];

  const getStockBadge = (stock: number, stockStatus?: string) => {
    if (stock <= 0 || stockStatus === 'OUT_OF_STOCK') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30">
          Out of Stock
        </span>
      );
    }
    if (stock <= 20 || stockStatus === 'LOW_STOCK') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
          Low Stock
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
        Healthy
      </span>
    );
  };

  return (
    <div className="space-y-7 max-w-7xl mx-auto">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
            <span>Executive Operations</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Real-time quick-commerce telemetry, inventory velocity & live order dispatch.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              fetchDashboardStats();
              fetchAnalytics(range);
              fetchInventory();
              fetchOrders();
            }}
            disabled={loading || analyticsLoading}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] hover:border-emerald-500/40 text-foreground text-xs font-semibold transition-all"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin text-emerald-500' : ''}`} />
            <span>Sync All</span>
          </button>

          <div className="flex items-center p-1 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 rounded-xl">
            {(['7d', '30d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  range === r
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {r === '7d' ? 'Last 7 Days' : 'Last 30 Days'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchDashboardStats} />}

      {/* --- 1. Top KPI Metric Cards --- */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* KPI 1: Total Orders */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            whileHover={{ y: -3 }}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-soft-sm hover:border-cyan-500/40 transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-wider uppercase text-muted-foreground">
                Total Orders
              </span>
              <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-500 border border-cyan-500/25">
                <ShoppingCart className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              <AnimatedCounter value={totalOrders} />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-600 dark:text-cyan-300">
                <TrendingUp className="w-3 h-3" /> +14.2%
              </span>
              <span className="text-[11px] text-muted-foreground">98.6% on-time</span>
            </div>
          </motion.div>

          {/* KPI 2: Active Deliveries */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            whileHover={{ y: -3 }}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-soft-sm hover:border-emerald-500/40 transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-wider uppercase text-muted-foreground">
                Active Deliveries
              </span>
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              <AnimatedCounter value={activeDeliveries} />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                Live Fleet
              </span>
              <span className="text-[11px] text-muted-foreground">12 min avg ETA</span>
            </div>
          </motion.div>

          {/* KPI 3: Revenue */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            whileHover={{ y: -3 }}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-soft-sm hover:border-amber-500/40 transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-wider uppercase text-muted-foreground">
                Revenue
              </span>
              <div className="p-2 rounded-xl bg-amber-500/15 text-amber-500 border border-amber-500/25">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              <AnimatedCounter value={Math.round(totalRevenue)} prefix="₹" />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                <TrendingUp className="w-3 h-3" /> +18.4%
              </span>
              <span className="text-[11px] text-muted-foreground">vs last period</span>
            </div>
          </motion.div>

          {/* KPI 4: Low-Stock SKUs */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15 }}
            whileHover={{ y: -3 }}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-soft-sm hover:border-rose-500/40 transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-wider uppercase text-muted-foreground">
                Low-Stock SKUs
              </span>
              <div className="p-2 rounded-xl bg-rose-500/15 text-rose-500 border border-rose-500/25">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                <AnimatedCounter value={lowStockSkus} />
              </span>
              <span className="text-xs text-muted-foreground">SKUs ≤ 20</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">
                {lowStockSkus > 0 ? 'Action Needed' : 'All Stocked'}
              </span>
              <Link href="/admin/inventory" className="text-[11px] font-bold text-emerald-500 hover:underline">
                Restock →
              </Link>
            </div>
          </motion.div>
        </div>
      )}

      {/* --- 2. Interactive Recharts Row --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Orders & Revenue Trends */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-soft-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-3 border-b border-slate-200 dark:border-white/10">
            <div>
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <span>Orders & Revenue Trends</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  {range.toUpperCase()}
                </span>
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Aggregated dark-store velocity across active hubs
              </p>
            </div>

            <div className="flex items-center p-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#090D16] self-start">
              <button
                onClick={() => setTrendMetric('revenue')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  trendMetric === 'revenue'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Revenue (₹)
              </button>
              <button
                onClick={() => setTrendMetric('orders')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  trendMetric === 'orders'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Orders
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="cyanGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) =>
                    trendMetric === 'revenue' ? `₹${Math.round(val / 1000)}k` : `${val}`
                  }
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const point = payload[0]?.payload;
                      return (
                        <div className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#090D16] p-3 shadow-xl text-xs">
                          <p className="font-bold text-foreground mb-1.5">{label}</p>
                          <div className="flex items-center justify-between gap-4 py-0.5">
                            <span className="text-emerald-500 font-semibold">Revenue:</span>
                            <span className="text-foreground font-bold tabular-nums">
                              {formatINR(point?.revenue || 0)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 py-0.5">
                            <span className="text-cyan-500 font-semibold">Orders:</span>
                            <span className="text-foreground font-bold tabular-nums">
                              {point?.orders || 0} orders
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={trendMetric}
                  stroke={trendMetric === 'revenue' ? '#10B981' : '#06B6D4'}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill={trendMetric === 'revenue' ? 'url(#emeraldGradient)' : 'url(#cyanGradient)'}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Top-Selling Categories */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-soft-sm flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 dark:border-white/10">
            <div>
              <h3 className="text-base font-extrabold text-foreground">Top-Selling Categories</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Volume share by category</p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#090D16]">
              <button
                onClick={() => setCategoryChartMode('donut')}
                className={`p-1.5 rounded-lg transition-colors ${
                  categoryChartMode === 'donut'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-label="Donut view"
              >
                <PieChartIcon className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setCategoryChartMode('bar')}
                className={`p-1.5 rounded-lg transition-colors ${
                  categoryChartMode === 'bar'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-label="Bar view"
              >
                <BarChart3 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              {categoryChartMode === 'donut' ? (
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CATEGORY_COLORS[entry.name.toUpperCase()] || '#10B981'}
                        stroke="transparent"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0];
                        return (
                          <div className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#090D16] p-2.5 shadow-xl text-xs">
                            <p className="font-bold text-foreground">{d.name}</p>
                            <p className="text-emerald-500 font-bold mt-0.5">{d.value}% share</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              ) : (
                <BarChart data={categoryData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748B" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0];
                        return (
                          <div className="rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#090D16] p-2.5 shadow-xl text-xs">
                            <p className="font-bold text-foreground">{d.payload.name}</p>
                            <p className="text-emerald-500 font-bold">{d.value}% share</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {categoryData.map((entry, index) => (
                      <Cell
                        key={`bar-${index}`}
                        fill={CATEGORY_COLORS[entry.name.toUpperCase()] || '#10B981'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-auto pt-3 border-t border-slate-200 dark:border-white/10 text-[11px]">
            {categoryData.slice(0, 6).map((cat) => (
              <div key={cat.name} className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: CATEGORY_COLORS[cat.name.toUpperCase()] || '#10B981' }}
                />
                <span className="text-foreground font-semibold truncate">{cat.name}</span>
                <span className="text-muted-foreground ml-auto tabular-nums">{cat.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- 3. Modular Inventory & Order Management Table --- */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-soft-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
          {/* Tab Switcher with Framer Motion layoutId */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#090D16] self-start">
            {[
              { id: 'inventory', label: 'Inventory Control', icon: Package },
              { id: 'orders', label: 'Order Management', icon: ShoppingCart },
            ].map((t) => {
              const Icon = t.icon;
              const active = opsTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setOpsTab(t.id as 'inventory' | 'orders')}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                    active ? 'text-slate-950' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="adminDashboardOpsTab"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          <Link
            href={opsTab === 'inventory' ? '/admin/inventory' : '/admin/orders'}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            Open Full {opsTab === 'inventory' ? 'Inventory' : 'Orders'} View
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <AnimatePresence mode="wait">
          {opsTab === 'inventory' ? (
            <motion.div
              key="inventory-panel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Search & Category Filter */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                  {INVENTORY_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setInvCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors ${
                        invCategory === cat
                          ? 'bg-emerald-500 text-slate-950'
                          : 'border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative w-full lg:w-72 shrink-0">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search SKU by name..."
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              {inventoryError ? (
                <AdminErrorBanner message={inventoryError} onRetry={fetchInventory} />
              ) : inventoryLoading ? (
                <SkeletonTable rows={5} cols={5} />
              ) : inventory.length === 0 ? (
                <AdminEmptyState
                  title="No matching SKUs"
                  description="Try clearing your search term or switching category filters."
                  actionLabel="Reset Filters"
                  onAction={() => {
                    setInvSearch('');
                    setInvCategory('ALL');
                  }}
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-3 pl-4">SKU Name</th>
                        <th className="py-3 px-3">Category</th>
                        <th className="py-3 px-3">Price</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 pr-4 text-right">Instant Stock Control</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {inventory.slice(0, 10).map((item) => {
                        const busy = updatingStockId === item._id;
                        return (
                          <tr key={item._id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                            <td className="py-3 pl-4 font-bold text-foreground max-w-[220px] truncate">
                              {item.name}
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-bold uppercase text-muted-foreground">
                                {item.category}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-semibold text-foreground tabular-nums">
                              {formatINR(item.price)}
                            </td>
                            <td className="py-3 px-3">{getStockBadge(item.stock, item.stockStatus)}</td>
                            <td className="py-3 pr-4">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  disabled={busy || item.stock <= 0}
                                  onClick={() => handleAdjustStock(item, -1)}
                                  className="h-7 w-7 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] flex items-center justify-center hover:border-rose-500/50 hover:text-rose-500 disabled:opacity-40 transition-colors"
                                  title="Decrement 1"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-10 text-center font-extrabold text-sm tabular-nums text-foreground">
                                  {item.stock}
                                </span>
                                <button
                                  disabled={busy}
                                  onClick={() => handleAdjustStock(item, 1)}
                                  className="h-7 w-7 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] flex items-center justify-center hover:border-emerald-500/50 hover:text-emerald-500 disabled:opacity-40 transition-colors"
                                  title="Increment 1"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => handleAdjustStock(item, 25)}
                                  className="ml-1 h-7 px-2.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500 hover:text-slate-950 font-bold text-[11px] disabled:opacity-40 transition-colors"
                                  title="Quick Restock +25"
                                >
                                  +25
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="orders-panel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Order Search & Status Filter */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                  {['', ...ORDER_STATUSES].map((st) => (
                    <button
                      key={st || 'ALL'}
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors ${
                        orderStatusFilter === st
                          ? 'bg-cyan-500 text-slate-950'
                          : 'border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {st ? st.replace(/_/g, ' ') : 'ALL ORDERS'}
                    </button>
                  ))}
                </div>

                <div className="relative w-full lg:w-72 shrink-0">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search order ID or customer..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              {ordersError ? (
                <AdminErrorBanner message={ordersError} onRetry={fetchOrders} />
              ) : ordersLoading ? (
                <SkeletonTable rows={5} cols={5} />
              ) : filteredOrders.length === 0 ? (
                <AdminEmptyState
                  title="No orders match filters"
                  description="Orders placed by customers will stream here in real time."
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-3 pl-4">Order ID</th>
                        <th className="py-3 px-3">Customer</th>
                        <th className="py-3 px-3">Amount</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 pr-4 text-right">Update Stage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {filteredOrders.slice(0, 10).map((order) => (
                        <tr
                          key={order.id}
                          onClick={() => setSelectedOrder(order)}
                          className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                        >
                          <td className="py-3 pl-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            #{order.id.slice(0, 8)}
                          </td>
                          <td className="py-3 px-3">
                            <p className="font-semibold text-foreground">
                              {order.user?.name || 'Customer'}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {order.user?.email || '—'}
                            </p>
                          </td>
                          <td className="py-3 px-3 font-extrabold text-foreground tabular-nums">
                            {formatINR(order.totalAmount)}
                          </td>
                          <td className="py-3 px-3">
                            <OrderStatusBadge status={order.status} />
                          </td>
                          <td className="py-3 pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <select
                              value={order.status}
                              disabled={updatingOrderId === order.id}
                              onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                              className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] px-2.5 py-1.5 text-[11px] font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s.replace(/_/g, ' ')}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Smooth Framer Motion Order Detail Drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative z-10 w-full max-w-md bg-white dark:bg-[#090D16] border-l border-slate-200 dark:border-white/10 h-full flex flex-col p-6 shadow-2xl overflow-y-auto"
            >
              <div className="flex items-start justify-between pb-4 border-b border-slate-200 dark:border-white/10">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 font-mono">
                    Order Inspector
                  </span>
                  <h3 className="text-xl font-extrabold text-foreground font-mono mt-0.5">
                    #{selectedOrder.id.slice(0, 8)}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Live Status</span>
                <OrderStatusBadge status={selectedOrder.status} />
              </div>

              <div className="py-4 border-b border-slate-200 dark:border-white/10 space-y-2 text-xs">
                <h4 className="font-bold uppercase tracking-wider text-muted-foreground">Customer</h4>
                <p className="font-semibold text-foreground">{selectedOrder.user?.name || 'Customer'}</p>
                <p className="text-muted-foreground">{selectedOrder.user?.email}</p>
                <p className="text-muted-foreground">{selectedOrder.user?.phone}</p>
              </div>

              <div className="py-4 border-b border-slate-200 dark:border-white/10 space-y-2 text-xs">
                <h4 className="font-bold uppercase tracking-wider text-muted-foreground">Order Total</h4>
                <p className="text-2xl font-black text-emerald-500 tabular-nums">
                  {formatINR(selectedOrder.totalAmount)}
                </p>
              </div>

              <div className="mt-auto pt-6 space-y-2.5">
                <Link
                  href={`/track/${selectedOrder.id}`}
                  target="_blank"
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Open Live Tracking Radar</span>
                </Link>
                <button
                  onClick={() => window.open(`/api/orders/${selectedOrder.id}/invoice`, '_blank')}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-muted/50 hover:bg-muted text-foreground text-xs font-semibold transition-colors"
                >
                  <FileText className="w-4 h-4 text-emerald-500" />
                  <span>Download GST Tax Invoice</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
