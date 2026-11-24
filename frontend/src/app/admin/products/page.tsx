'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Package,
  Layers,
  RotateCcw,
  Check,
  X,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  Percent
} from 'lucide-react';
import { productService } from '@/services/product.service';
import { adminService } from '@/services/admin.service';
import type { Product, ProductCategory } from '@/types';
import {
  useAdminToast,
  SkeletonTable,
  formatINR,
  AdminEmptyState,
  AdminErrorBanner
} from '@/components/admin/AdminUI';

const CATEGORIES = ['ALL', 'WHISKEY', 'BEER', 'VODKA', 'GIN', 'RUM', 'WINE', 'MIXERS', 'SNACKS'];

const CATEGORY_STYLES: Record<string, string> = {
  WHISKEY: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  BEER: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  VODKA: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
  GIN: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  RUM: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
  WINE: 'bg-pink-500/10 text-pink-400 border-pink-500/30',
  MIXERS: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
  SNACKS: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
};

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=800&q=80';

export default function AdminProductsPage() {
  const { showToast } = useAdminToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW' | 'OUT'>('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockInputVal, setStockInputVal] = useState<number>(0);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category: 'WHISKEY',
    subCategory: '',
    price: 999,
    mrp: 1199,
    volume: '750ml',
    abv: 40,
    stock: 50,
    imageUrl: '',
    description: '',
  });

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await productService.getProducts({
        page,
        limit: 100, // Fetch catalog items for responsive client filtering
        search: search.trim() || undefined,
        category: categoryFilter !== 'ALL' ? (categoryFilter as ProductCategory) : undefined,
      });
      setProducts(res.data || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      showToast('Error Loading Products', err?.response?.data?.error || 'Could not fetch catalog.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [categoryFilter, search]);

  // Client-side stock filtering
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (stockFilter === 'LOW') return p.stock > 0 && p.stock < 10;
      if (stockFilter === 'OUT') return p.stock === 0;
      if (stockFilter === 'IN_STOCK') return p.stock >= 10;
      return true;
    });
  }, [products, stockFilter]);

  // Open Modal for Create or Edit
  const handleOpenModal = (prod?: Product) => {
    if (prod) {
      setEditingProduct(prod);
      setFormData({
        name: prod.name,
        brand: prod.brand,
        category: prod.category,
        subCategory: prod.subCategory || '',
        price: prod.price,
        mrp: prod.mrp || prod.price,
        volume: prod.volume || '750ml',
        abv: prod.abv || 0,
        stock: prod.stock,
        imageUrl: prod.images?.[0] || DEFAULT_IMAGE,
        description: prod.description || '',
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        brand: '',
        category: 'WHISKEY',
        subCategory: 'Blended Scotch',
        price: 2400,
        mrp: 2600,
        volume: '750ml',
        abv: 40,
        stock: 50,
        imageUrl: DEFAULT_IMAGE,
        description: 'Exquisite blended whiskey with notes of oak, smoke, and honey.',
      });
    }
    setModalOpen(true);
  };

  // Submit Product Create or Edit
  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.brand.trim()) {
      showToast('Validation Error', 'Product Name and Brand are required.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: Partial<Product> = {
        name: formData.name.trim(),
        brand: formData.brand.trim(),
        category: formData.category as ProductCategory,
        subCategory: formData.subCategory.trim(),
        price: Number(formData.price),
        mrp: Number(formData.mrp),
        volume: formData.volume.trim(),
        abv: Number(formData.abv),
        stock: Number(formData.stock),
        images: [formData.imageUrl.trim() || DEFAULT_IMAGE],
        description: formData.description.trim(),
        discount: formData.mrp > formData.price
          ? Math.round(((formData.mrp - formData.price) / formData.mrp) * 100)
          : 0,
      };

      if (editingProduct) {
        await productService.updateProduct(editingProduct._id, payload);
        showToast('Product Updated', `${formData.name} successfully updated.`, 'success');
      } else {
        await productService.createProduct(payload);
        showToast('Product Created', `${formData.name} added to live catalog.`, 'success');
      }

      setModalOpen(false);
      fetchProducts();
    } catch (err: any) {
      showToast('Save Failed', err?.response?.data?.error || 'Could not save product.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Inline Stock Counter update
  const handleUpdateStock = async (productId: string, newStock: number) => {
    if (newStock < 0) return;
    try {
      await adminService.updateInventoryStock(productId, newStock);
      setProducts((prev) =>
        prev.map((p) => (p._id === productId ? { ...p, stock: newStock } : p))
      );
      setEditingStockId(null);
      showToast('Stock Updated', `Stock updated to ${newStock} units.`, 'success');
    } catch (err: any) {
      showToast('Stock Update Failed', err?.response?.data?.error || 'Could not update stock.', 'error');
    }
  };

  // Delete product
  const handleDeleteProduct = async (productId: string, name: string) => {
    if (confirm(`Are you sure you want to delete '${name}' from MongoDB catalog?`)) {
      try {
        await productService.deleteProduct(productId);
        setProducts((prev) => prev.filter((p) => p._id !== productId));
        showToast('Product Removed', `${name} deleted from catalog.`, 'info');
      } catch (err: any) {
        showToast('Delete Failed', err?.response?.data?.error || 'Could not delete product.', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            <span>Products & Inventory</span>
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              {products.length} Items Live
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time catalog pricing, live MongoDB inventory counters, and automated ABV compliance.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-950 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${categoryFilter === cat
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950 border border-emerald-500/40'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:bg-slate-900'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Right Search & Stock Filter */}
        <div className="flex items-center gap-2.5 shrink-0">

          {/* Stock Level Selector */}
          <select
            value={stockFilter}
            onChange={(e: any) => setStockFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 font-medium focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Stock Levels</option>
            <option value="IN_STOCK">In Stock (&ge; 10)</option>
            <option value="LOW">Low Stock (&lt; 10)</option>
            <option value="OUT">Out of Stock (0)</option>
          </select>

          {/* Search Box */}
          <div className="relative w-48 sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search by name or brand..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900/80 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
        </div>

      </div>

      {/* Product Catalog Table */}
      {loading ? (
        <SkeletonTable rows={8} cols={7} />
      ) : filteredProducts.length === 0 ? (
        <AdminEmptyState
          title="No products match your criteria"
          description="Try broadening your category or stock level filter, or add a new bottle to the catalog."
          actionLabel="Add Product"
          onAction={() => handleOpenModal()}
        />
      ) : (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden shadow-xl backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 pl-6">Product & Brand</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Volume & ABV</th>
                  <th className="py-3.5 px-4">Price vs MRP</th>
                  <th className="py-3.5 px-4">Live Stock</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredProducts.map((p) => {
                  const isLow = p.stock > 0 && p.stock < 10;
                  const isOut = p.stock === 0;
                  const categoryStyle = CATEGORY_STYLES[p.category?.toUpperCase()] || 'bg-slate-500/10 text-slate-400 border-slate-500/30';
                  const thumbnail = p.images?.[0] || DEFAULT_IMAGE;

                  return (
                    <tr key={p._id} className="hover:bg-slate-800/40 transition-colors group">

                      {/* Thumbnail & Name */}
                      <td className="py-3.5 pl-6">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl border border-slate-800 overflow-hidden bg-slate-800 shrink-0 relative">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={thumbnail}
                              alt={p.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              onError={(e: any) => {
                                e.target.src = DEFAULT_IMAGE;
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-white text-xs truncate max-w-xs">{p.name}</p>
                            <p className="text-[11px] text-slate-400 font-medium">{p.brand}</p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wider ${categoryStyle}`}>
                          {p.category}
                        </span>
                        {p.subCategory && (
                          <span className="block text-[10px] text-slate-400 mt-0.5 truncate max-w-[120px]">
                            {p.subCategory}
                          </span>
                        )}
                      </td>

                      {/* Volume & ABV */}
                      <td className="py-3.5 px-4 text-slate-300 font-mono">
                        <div>{p.volume || '750ml'}</div>
                        <div className="text-[10px] text-slate-400">
                          {p.abv !== undefined && p.abv > 0 ? `${p.abv}% ABV` : 'Non-alcoholic'}
                        </div>
                      </td>

                      {/* Price vs MRP */}
                      <td className="py-3.5 px-4 tabular-nums">
                        <div className="font-bold text-white text-sm">{formatINR(p.price)}</div>
                        {p.mrp && p.mrp > p.price ? (
                          <div className="flex items-center gap-1.5 text-[10px]">
                            <span className="line-through text-slate-400">{formatINR(p.mrp)}</span>
                            <span className="text-emerald-400 font-bold">
                              {Math.round(((p.mrp - p.price) / p.mrp) * 100)}% off
                            </span>
                          </div>
                        ) : null}
                      </td>

                      {/* Live Stock Counter */}
                      <td className="py-3.5 px-4 tabular-nums">
                        {editingStockId === p._id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              value={stockInputVal}
                              onChange={(e) => setStockInputVal(parseInt(e.target.value) || 0)}
                              className="w-16 bg-slate-950 border border-emerald-500 rounded px-2 py-1 text-xs text-white"
                              autoFocus
                            />
                            <button
                              onClick={() => handleUpdateStock(p._id, stockInputVal)}
                              className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingStockId(null)}
                              className="p-1 rounded bg-slate-800 text-slate-400"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-extrabold text-xs px-2 py-0.5 rounded-md ${isOut
                                ? 'bg-rose-500/20 text-rose-400'
                                : isLow
                                  ? 'bg-amber-500/20 text-amber-400'
                                  : 'bg-slate-800 text-slate-200'
                                }`}
                            >
                              {p.stock}
                            </span>
                            <button
                              onClick={() => {
                                setEditingStockId(p._id);
                                setStockInputVal(p.stock);
                              }}
                              className="text-[10px] text-slate-400 hover:text-emerald-400 underline underline-offset-2"
                              title="Click to edit stock count"
                            >
                              Edit
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          Active
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 pr-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenModal(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
                            title="Edit product details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p._id, p.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                            title="Delete product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- Add / Edit Product Modal --- */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div
            className="fixed inset-0"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl z-10 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">

            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingProduct ? 'Edit Catalog Product' : 'Add New Bottle or Mixer'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Live pricing, image preview & state excise compliance attributes
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="space-y-4 text-xs">

              {/* Image Preview & URL */}
              <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <div className="w-16 h-16 rounded-xl border border-slate-700 bg-slate-950 overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={formData.imageUrl || DEFAULT_IMAGE}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onError={(e: any) => {
                      e.target.src = DEFAULT_IMAGE;
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Image URL (Open Food Facts / Unsplash)
                  </label>
                  <input
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://images.openfoodfacts.org/..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Name & Brand */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Johnnie Walker Black Label"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Johnnie Walker"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Category & SubCategory */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  >
                    {CATEGORIES.filter((c) => c !== 'ALL').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Subcategory</label>
                  <input
                    type="text"
                    value={formData.subCategory}
                    onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                    placeholder="e.g. Single Malt, Craft Beer, Tonic"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Pricing (INR) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Selling Price (₹ INR) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">MRP Price (₹ INR)</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.mrp}
                    onChange={(e) => setFormData({ ...formData, mrp: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>
              </div>

              {/* Volume, ABV & Initial Stock */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Volume</label>
                  <input
                    type="text"
                    value={formData.volume}
                    onChange={(e) => setFormData({ ...formData, volume: e.target.value })}
                    placeholder="750ml"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">ABV (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={formData.abv}
                    onChange={(e) => setFormData({ ...formData, abv: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Initial Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Tasting Notes & Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Notes of vanilla, peat smoke, and charred oak..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all shadow-md shadow-emerald-950 disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving to Database...' : editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
