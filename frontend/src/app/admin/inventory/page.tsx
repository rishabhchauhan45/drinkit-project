'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Save, X, Plus, Minus, RotateCcw, Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { adminService, InventoryItem } from '@/services/admin.service';
import {
  useAdminToast,
  SkeletonTable,
  AdminEmptyState,
  AdminErrorBanner,
  formatINR,
} from '@/components/admin/AdminUI';

const CATEGORIES = ['ALL', 'WHISKEY', 'BEER', 'VODKA', 'GIN', 'WINE', 'RUM', 'MIXERS', 'SNACKS'];

export default function AdminInventoryPage() {
  const { showToast } = useAdminToast();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStock, setEditStock] = useState<string>('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminService.getInventory({
        page,
        limit: 15,
        search: search.trim() || undefined,
        category: category !== 'ALL' ? category : undefined,
      });
      setItems(res.data || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to load inventory items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [page, search, category]);

  const handleAdjustStock = async (item: InventoryItem, delta: number) => {
    const newStock = Math.max(0, item.stock + delta);
    if (newStock === item.stock) return;
    try {
      setSavingId(item._id);
      const updated = await adminService.updateInventoryStock(item._id, newStock);
      setItems((prev) =>
        prev.map((row) =>
          row._id === item._id
            ? { ...row, stock: updated.stock, stockStatus: updated.stockStatus }
            : row
        )
      );
      showToast('Stock Updated', `${item.name} → ${updated.stock} units`, 'success');
    } catch (err: any) {
      showToast('Update Failed', err?.response?.data?.error || 'Could not update stock', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveStock = async (id: string) => {
    const stockVal = Number(editStock);
    if (isNaN(stockVal) || stockVal < 0) {
      showToast('Invalid Value', 'Stock quantity must be 0 or higher.', 'error');
      return;
    }

    try {
      setSavingId(id);
      const updatedItem = await adminService.updateInventoryStock(id, stockVal);
      setItems((prev) =>
        prev.map((item) =>
          item._id === id
            ? { ...item, stock: updatedItem.stock, stockStatus: updatedItem.stockStatus }
            : item
        )
      );
      setEditingId(null);
      showToast('Stock Saved', `Updated stock level to ${updatedItem.stock} units.`, 'success');
    } catch (err: any) {
      showToast('Save Failed', err?.response?.data?.error || 'Failed to update stock', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const getStockBadge = (stock: number, status: string) => {
    if (stock <= 0 || status === 'OUT_OF_STOCK') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30">
          Out of Stock
        </span>
      );
    }
    if (stock <= 20 || status === 'LOW_STOCK') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
          Low Stock
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
        In Stock
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
            <Boxes className="h-7 w-7 text-emerald-500" />
            Inventory Management
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Monitor dark-store stock levels and adjust SKU quantities instantaneously.
          </p>
        </div>

        <button
          onClick={fetchInventory}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] hover:border-emerald-500/40 text-xs font-semibold text-foreground transition-colors self-start"
        >
          <RotateCcw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Category Filter Pills & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'text-slate-950'
                    : 'border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-muted-foreground hover:text-foreground'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="inventoryCategoryPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search SKUs..."
            className="pl-9 h-10 rounded-xl bg-white dark:bg-[#111827] border-slate-200 dark:border-white/10"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchInventory} />}

      {loading ? (
        <SkeletonTable rows={8} cols={5} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No inventory SKUs found"
          description="Try clearing your search or selecting another beverage category."
          actionLabel="Clear Filters"
          onAction={() => {
            setSearch('');
            setCategory('ALL');
            setPage(1);
          }}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] shadow-soft-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="p-4 font-bold">Product</th>
                  <th className="p-4 font-bold">Category</th>
                  <th className="p-4 font-bold">Price</th>
                  <th className="p-4 font-bold text-center">Status</th>
                  <th className="p-4 font-bold text-right">Stock Level & Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {items.map((item) => {
                  const isSaving = savingId === item._id;
                  return (
                    <tr
                      key={item._id}
                      className="group hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
                    >
                      <td className="p-4 font-bold text-foreground">{item.name}</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded-md bg-muted text-[11px] font-bold uppercase text-muted-foreground">
                          {item.category}
                        </span>
                      </td>
                      <td className="p-4 font-semibold text-foreground tabular-nums">
                        {formatINR(item.price)}
                      </td>
                      <td className="p-4 text-center">{getStockBadge(item.stock, item.stockStatus)}</td>
                      <td className="p-4 text-right">
                        {editingId === item._id ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <Input
                              type="number"
                              min="0"
                              className="w-24 text-right h-8 rounded-lg"
                              value={editStock}
                              onChange={(e) => setEditStock(e.target.value)}
                            />
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-emerald-500 hover:bg-emerald-500/15"
                              onClick={() => handleSaveStock(item._id)}
                              disabled={isSaving}
                            >
                              <Save className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-rose-500 hover:bg-rose-500/15"
                              onClick={() => {
                                setEditingId(null);
                                setEditStock('');
                              }}
                              disabled={isSaving}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              disabled={isSaving || item.stock <= 0}
                              onClick={() => handleAdjustStock(item, -1)}
                              className="h-8 w-8 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] flex items-center justify-center hover:border-rose-500/50 hover:text-rose-500 disabled:opacity-40 transition-colors"
                              title="Decrement 1"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setEditingId(item._id);
                                setEditStock(item.stock.toString());
                              }}
                              className="min-w-[3rem] px-2 h-8 rounded-lg font-extrabold text-sm tabular-nums text-foreground hover:bg-muted transition-colors"
                              title="Click to edit exact stock"
                            >
                              {item.stock}
                            </button>
                            <button
                              disabled={isSaving}
                              onClick={() => handleAdjustStock(item, 1)}
                              className="h-8 w-8 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] flex items-center justify-center hover:border-emerald-500/50 hover:text-emerald-500 disabled:opacity-40 transition-colors"
                              title="Increment 1"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              disabled={isSaving}
                              onClick={() => handleAdjustStock(item, 10)}
                              className="ml-1 h-8 px-2.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500 hover:text-slate-950 font-bold text-xs disabled:opacity-40 transition-colors"
                            >
                              +10
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-xs sm:text-sm text-muted-foreground">
          Showing {items.length} of {total} products
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={items.length < 15}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
