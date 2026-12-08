'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ChevronRight,
  X,
  FileText,
  Navigation,
  User,
  Phone,
  Mail,
  RotateCcw,
  ArrowUpRight,
} from 'lucide-react';
import { adminService, AdminOrder } from '@/services/admin.service';
import {
  useAdminToast,
  SkeletonTable,
  OrderStatusBadge,
  formatINR,
  AdminEmptyState,
  AdminErrorBanner,
} from '@/components/admin/AdminUI';

const STATUS_TABS = [
  { label: 'All Orders', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Confirmed', value: 'CONFIRMED' },
  { label: 'Preparing', value: 'PREPARING' },
  { label: 'Out for Delivery', value: 'OUT_FOR_DELIVERY' },
  { label: 'Delivered', value: 'DELIVERED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const ORDER_STEPS = ['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export default function AdminOrdersPage() {
  const { showToast } = useAdminToast();

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminService.getOrders({
        page,
        limit: 20,
        status: statusFilter || undefined,
      });
      setOrders(res.data || []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to fetch customer orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  const filteredOrders = useMemo(() => {
    if (!search.trim()) return orders;
    const q = search.toLowerCase();
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.user?.name?.toLowerCase().includes(q) ||
        o.user?.email?.toLowerCase().includes(q) ||
        o.user?.phone?.includes(q)
    );
  }, [orders, search]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      setUpdatingId(orderId);
      await adminService.updateOrderStatus(orderId, newStatus);

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
      }

      showToast(
        'Order Status Updated',
        `Order #${orderId.slice(0, 8)} updated to ${newStatus}`,
        'success'
      );
    } catch (err: any) {
      showToast(
        'Status Update Failed',
        err?.response?.data?.error || 'Could not update status.',
        'error'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
            <span>Orders Management</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              Live Feed
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Manage quick-commerce order queue, advance fulfillment stages, and monitor delivery status.
          </p>
        </div>

        <button
          onClick={fetchOrders}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] hover:border-emerald-500/40 text-foreground text-xs font-semibold transition-all self-start"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchOrders} />}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-hide">
          {STATUS_TABS.map((tab) => {
            const isSelected = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'text-slate-950'
                    : 'bg-white dark:bg-[#111827] text-muted-foreground hover:text-foreground border border-slate-200 dark:border-white/10'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="adminOrdersTabPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by ID or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 rounded-xl pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
      </div>

      {/* Orders Table */}
      {loading ? (
        <SkeletonTable rows={8} cols={6} />
      ) : filteredOrders.length === 0 ? (
        <AdminEmptyState
          title="No orders found"
          description={
            statusFilter
              ? `There are currently no orders in ${statusFilter} status.`
              : 'Customer orders will appear here in real time as they are placed.'
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] overflow-hidden shadow-soft-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 pl-6">Order ID</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total Amount</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Status & Next Action</th>
                  <th className="py-3.5 pr-6 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filteredOrders.map((order) => {
                  const itemCount = Array.isArray(order.products) ? order.products.length : 1;
                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer group"
                    >
                      <td className="py-4 pl-6 font-mono font-bold text-foreground">
                        <span className="group-hover:text-emerald-500 transition-colors">
                          #{order.id.slice(0, 8)}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-bold text-foreground leading-tight">
                          {order.user?.name || 'Guest Connoisseur'}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {order.user?.phone || order.user?.email || 'Demo Customer'}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted text-foreground text-[11px] font-semibold">
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </span>
                      </td>

                      <td className="py-4 px-4 font-extrabold text-foreground tabular-nums text-sm">
                        {formatINR(order.totalAmount)}
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            order.paymentStatus === 'PAID'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>

                      <td className="py-4 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <OrderStatusBadge status={order.status} />
                          <select
                            value={order.status}
                            disabled={updatingId === order.id}
                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            className="bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
                          >
                            <option value="PENDING">Pending</option>
                            <option value="CONFIRMED">Confirmed</option>
                            <option value="PREPARING">Preparing</option>
                            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                            <option value="DELIVERED">Delivered</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                        </div>
                      </td>

                      <td className="py-4 pr-6 text-right">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 rounded-lg text-muted-foreground group-hover:text-emerald-500 group-hover:bg-emerald-500/10 transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- Framer Motion Slide-over Order Detail Drawer --- */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setSelectedOrder(null)}
            />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative w-full max-w-md bg-white dark:bg-[#090D16] border-l border-slate-200 dark:border-white/10 h-full flex flex-col p-6 z-10 shadow-2xl overflow-y-auto"
            >
              <div className="flex items-start justify-between pb-4 border-b border-slate-200 dark:border-white/10">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 font-mono">
                    Order Details
                  </span>
                  <h3 className="text-xl font-extrabold text-foreground font-mono mt-0.5">
                    #{selectedOrder.id.slice(0, 8)}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Placed on {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-4 border-b border-slate-200 dark:border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground font-medium">Current Status</span>
                  <OrderStatusBadge status={selectedOrder.status} />
                </div>

                <div className="flex items-center justify-between gap-1 pt-2">
                  {ORDER_STEPS.map((step, idx) => {
                    const currentIdx = ORDER_STEPS.indexOf(selectedOrder.status);
                    const isDone = currentIdx >= idx;
                    const isCurrent = currentIdx === idx;
                    return (
                      <div key={step} className="flex-1 flex flex-col items-center gap-1">
                        <div
                          className={`w-full h-1.5 rounded-full transition-colors ${
                            isDone ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-white/10'
                          } ${isCurrent ? 'animate-pulse' : ''}`}
                        />
                        <span className="text-[9px] text-muted-foreground font-mono truncate max-w-[45px]">
                          {step.slice(0, 4)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="py-4 border-b border-slate-200 dark:border-white/10 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Customer
                </h4>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/10 space-y-1.5 text-xs">
                  <div className="flex items-center gap-2 font-bold text-foreground">
                    <User className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{selectedOrder.user?.name || 'Demo Customer'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{selectedOrder.user?.email || 'customer@drinkit.com'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{selectedOrder.user?.phone || '+91 98765 43210'}</span>
                  </div>
                </div>
              </div>

              <div className="py-4 border-b border-slate-200 dark:border-white/10 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Itemized Catalog Items
                </h4>
                <div className="space-y-2">
                  {Array.isArray(selectedOrder.products) && selectedOrder.products.length > 0 ? (
                    selectedOrder.products.map((item: any, i: number) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/10 text-xs"
                      >
                        <div className="min-w-0 pr-3">
                          <p className="font-semibold text-foreground truncate">
                            {item.name || `Catalog Item ${i + 1}`}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Qty: {item.quantity || 1}
                          </p>
                        </div>
                        <span className="font-bold text-foreground tabular-nums">
                          {formatINR((item.price || 500) * (item.quantity || 1))}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Itemized list saved in PostgreSQL payload.
                    </p>
                  )}
                </div>
              </div>

              <div className="py-4 border-b border-slate-200 dark:border-white/10 space-y-2 text-xs">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  GST Breakdown
                </h4>
                <div className="space-y-1 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Item Subtotal:</span>
                    <span className="text-foreground font-semibold tabular-nums">
                      {formatINR(
                        Math.max(
                          0,
                          Math.round(
                            selectedOrder.totalAmount -
                              (selectedOrder.deliveryFee ?? 20) -
                              (selectedOrder.tax ?? Math.round(selectedOrder.totalAmount * 0.05))
                          )
                        )
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST (5%):</span>
                    <span className="text-foreground font-semibold tabular-nums">
                      {formatINR(selectedOrder.tax ?? Math.round(selectedOrder.totalAmount * 0.05))}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Fee:</span>
                    <span className="text-foreground font-semibold tabular-nums">
                      {formatINR(selectedOrder.deliveryFee ?? 20)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-white/10 text-sm font-extrabold text-foreground">
                    <span>Total Amount:</span>
                    <span className="text-emerald-500 tabular-nums">
                      {formatINR(selectedOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-auto pt-6 space-y-2">
                <Link
                  href={`/track/${selectedOrder.id}`}
                  target="_blank"
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold transition-all"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Open Live Map Tracking</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>

                <button
                  onClick={() => {
                    window.open(`/api/orders/${selectedOrder.id}/invoice`, '_blank');
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold transition-colors border border-slate-200 dark:border-white/10"
                >
                  <FileText className="w-4 h-4 text-emerald-500" />
                  <span>Download GST Tax Invoice (PDF)</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
