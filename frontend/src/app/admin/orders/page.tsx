'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  Search, 
  ShoppingCart, 
  Clock, 
  ChevronRight, 
  X, 
  FileText, 
  MapPin, 
  Navigation, 
  User, 
  Phone, 
  Mail, 
  CheckCircle2, 
  RotateCcw, 
  Truck,
  ArrowUpRight,
  Filter,
  DollarSign
} from 'lucide-react';
import { adminService, AdminOrder } from '@/services/admin.service';
import { 
  useAdminToast, 
  SkeletonTable, 
  OrderStatusBadge, 
  formatINR, 
  AdminEmptyState, 
  AdminErrorBanner 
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
  const [total, setTotal] = useState(0);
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
      setTotal(res.total || 0);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to fetch customer orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  // Client-side search filtering by ID or Customer Name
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

      // Optimistic update
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
      }

      showToast('Order Status Updated', `Order #${orderId.slice(0, 8)} updated to ${newStatus}`, 'success');
    } catch (err: any) {
      showToast('Status Update Failed', err?.response?.data?.error || 'Could not update status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            <span>Orders Management</span>
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Live Feed
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Manage quick-commerce order queue, advance fulfillment stages, and monitor delivery status.
          </p>
        </div>

        <button
          onClick={fetchOrders}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 text-slate-300 hover:text-white text-xs font-medium transition-all"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchOrders} />}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full no-scrollbar">
          {STATUS_TABS.map((tab) => {
            const isSelected = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950 border border-emerald-500/40'
                    : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:bg-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by ID or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/80 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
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
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden shadow-xl backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 pl-6">Order ID</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total Amount</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Status & Next Action</th>
                  <th className="py-3.5 pr-6 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredOrders.map((order) => {
                  const itemCount = Array.isArray(order.products) ? order.products.length : 1;
                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="hover:bg-slate-800/40 transition-colors cursor-pointer group"
                    >
                      {/* ID */}
                      <td className="py-4 pl-6 font-mono font-medium text-slate-300">
                        <span className="group-hover:text-emerald-400 transition-colors">
                          #{order.id.slice(0, 8)}
                        </span>
                      </td>

                      {/* Customer */}
                      <td className="py-4 px-4">
                        <p className="font-semibold text-white leading-tight">
                          {order.user?.name || 'Guest Connoisseur'}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {order.user?.phone || order.user?.email || 'Demo Customer'}
                        </p>
                      </td>

                      {/* Items */}
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-medium">
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </span>
                      </td>

                      {/* Total */}
                      <td className="py-4 px-4 font-bold text-white tabular-nums text-sm">
                        {formatINR(order.totalAmount)}
                      </td>

                      {/* Payment */}
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            order.paymentStatus === 'PAID'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>

                      {/* Status Stepper / Dropdown */}
                      <td className="py-4 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <OrderStatusBadge status={order.status} />
                          <select
                            value={order.status}
                            disabled={updatingId === order.id}
                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-white focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer"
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

                      {/* Detail arrow */}
                      <td className="py-4 pr-6 text-right">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-1 rounded-lg text-slate-500 group-hover:text-emerald-400 group-hover:bg-emerald-500/10 transition-colors"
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

      {/* --- Slide-over Order Detail Drawer --- */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm transition-opacity"
            onClick={() => setSelectedOrder(null)}
          />

          {/* Drawer Body */}
          <div className="relative w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col p-6 z-10 shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-200">
            
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 font-mono">
                  Order Details
                </span>
                <h3 className="text-xl font-bold text-white font-mono mt-0.5">
                  #{selectedOrder.id.slice(0, 8)}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Placed on {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status & Stepper */}
            <div className="py-4 border-b border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Current Status</span>
                <OrderStatusBadge status={selectedOrder.status} />
              </div>

              {/* Progress Dots */}
              <div className="flex items-center justify-between gap-1 pt-2">
                {ORDER_STEPS.map((step, idx) => {
                  const currentIdx = ORDER_STEPS.indexOf(selectedOrder.status);
                  const isDone = currentIdx >= idx;
                  const isCurrent = currentIdx === idx;
                  return (
                    <div key={step} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className={`w-full h-1.5 rounded-full transition-colors ${
                          isDone ? 'bg-emerald-500' : 'bg-slate-800'
                        } ${isCurrent ? 'animate-pulse' : ''}`}
                      />
                      <span className="text-[9px] text-slate-400 font-mono truncate max-w-[45px]">
                        {step.slice(0, 4)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Customer Contact */}
            <div className="py-4 border-b border-slate-800 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Customer</h4>
              <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-slate-200">
                  <User className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{selectedOrder.user?.name || 'Demo Customer'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{selectedOrder.user?.email || 'customer@drinkit.com'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{selectedOrder.user?.phone || '+91 98765 43210'}</span>
                </div>
              </div>
            </div>

            {/* Itemized Products */}
            <div className="py-4 border-b border-slate-800 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Itemized Catalog Items</h4>
              <div className="space-y-2">
                {Array.isArray(selectedOrder.products) && selectedOrder.products.length > 0 ? (
                  selectedOrder.products.map((item: any, i: number) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/40 border border-slate-700/30 text-xs"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="font-semibold text-slate-200 truncate">{item.name || `Catalog Item ${i+1}`}</p>
                        <p className="text-[11px] text-slate-400">Qty: {item.quantity || 1}</p>
                      </div>
                      <span className="font-bold text-white tabular-nums">
                        {formatINR((item.price || 500) * (item.quantity || 1))}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Itemized list saved in PostgreSQL payload.</p>
                )}
              </div>
            </div>

            {/* Billing & GST Breakdown */}
            <div className="py-4 border-b border-slate-800 space-y-2 text-xs">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">GST Breakdown</h4>
              <div className="space-y-1 text-slate-400">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="text-slate-200 font-medium tabular-nums">
                    {formatINR(Math.round(selectedOrder.totalAmount * 0.82))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Excise & GST (18%):</span>
                  <span className="text-slate-200 font-medium tabular-nums">
                    {formatINR(Math.round(selectedOrder.totalAmount * 0.18))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Dynamic Quick-Commerce Delivery Fee:</span>
                  <span className="text-emerald-400 font-medium">FREE</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-800 text-sm font-bold text-white">
                  <span>Total Amount:</span>
                  <span className="text-emerald-400 tabular-nums">{formatINR(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions Footer */}
            <div className="mt-auto pt-6 space-y-2">
              <Link
                href={`/track/${selectedOrder.id}`}
                target="_blank"
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-950"
              >
                <Navigation className="w-4 h-4" />
                <span>Open Live Map Tracking</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>

              <button
                onClick={() => {
                  window.open(`/api/orders/${selectedOrder.id}/invoice`, '_blank');
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors border border-slate-700"
              >
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Download GST Tax Invoice (PDF)</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
