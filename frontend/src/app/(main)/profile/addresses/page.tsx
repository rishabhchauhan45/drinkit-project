'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Home,
  MapPin,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import {
  SavedDeliveryAddress,
  formatFullAddress,
  loadSavedAddresses,
  saveAddresses,
} from '@/lib/addresses';

interface AddressFormState {
  label: 'Home' | 'Work' | 'Other';
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  pincode: string;
  landmark: string;
  isDefault: boolean;
}

const EMPTY_FORM: AddressFormState = {
  label: 'Home',
  recipientName: '',
  phone: '',
  street: '',
  city: 'Bengaluru',
  pincode: '',
  landmark: '',
  isDefault: false,
};

export default function ProfileAddressesPage() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<SavedDeliveryAddress[]>([]);
  const [mounted, setMounted] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressFormState>(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    setMounted(true);
    setAddresses(loadSavedAddresses(user));
  }, [user]);

  const persist = (next: SavedDeliveryAddress[]) => {
    setAddresses(next);
    saveAddresses(next);
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      recipientName: user?.name || '',
      phone: user?.phone || '',
      isDefault: addresses.length === 0,
    });
    setError('');
    setShowForm(true);
  };

  const openEditForm = (addr: SavedDeliveryAddress) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label,
      recipientName: addr.recipientName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      pincode: addr.pincode,
      landmark: addr.landmark || '',
      isDefault: addr.isDefault,
    });
    setError('');
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.street.trim() || form.street.trim().length < 5) {
      setError('Please enter a valid street / building address.');
      return;
    }
    if (!form.city.trim()) {
      setError('Please enter your city.');
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }

    const id = editingId || `addr-${Date.now()}`;
    const entry: SavedDeliveryAddress = {
      id,
      label: form.label,
      recipientName: form.recipientName.trim() || user?.name || 'DrinkIt Member',
      phone: form.phone.trim() || user?.phone || '',
      street: form.street.trim(),
      city: form.city.trim(),
      pincode: form.pincode.trim(),
      landmark: form.landmark.trim(),
      isDefault: form.isDefault || addresses.length === 0,
    };

    let next: SavedDeliveryAddress[];
    if (editingId) {
      next = addresses.map((a) => (a.id === editingId ? entry : a));
    } else {
      next = [...addresses, entry];
    }

    if (entry.isDefault) {
      next = next.map((a) => ({ ...a, isDefault: a.id === entry.id }));
    }

    persist(next);
    setShowForm(false);
    setEditingId(null);
    setError('');
  };

  const handleSetDefault = (id: string) => {
    const next = addresses.map((a) => ({ ...a, isDefault: a.id === id }));
    persist(next);
  };

  const handleDelete = (id: string) => {
    const remaining = addresses.filter((a) => a.id !== id);
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    persist(remaining);
  };

  const getLabelIcon = (label: SavedDeliveryAddress['label']) => {
    if (label === 'Work') return <Briefcase className="h-3.5 w-3.5 text-cyan-500" />;
    if (label === 'Home') return <Home className="h-3.5 w-3.5 text-emerald-500" />;
    return <MapPin className="h-3.5 w-3.5 text-amber-500" />;
  };

  if (!mounted) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 max-w-3xl font-sans"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-emerald-500 transition-colors mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Profile
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Delivery Addresses
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Default address syncs automatically with your top delivery bar and checkout.
          </p>
        </div>

        <Button
          onClick={openAddForm}
          className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold gap-1.5"
        >
          <Plus className="h-4 w-4" />
          Add Address
        </Button>
      </div>

      {/* Add / Edit Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <Card className="bg-white dark:bg-[#111827] border-emerald-500/30 shadow-soft-md">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold text-foreground">
                    {editingId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted transition-colors"
                    aria-label="Close address form"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSave} className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, label: lbl }))}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                          form.label === lbl
                            ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                            : 'bg-slate-50 dark:bg-[#090D16] text-muted-foreground border-slate-200 dark:border-white/10 hover:text-foreground'
                        }`}
                      >
                        {getLabelIcon(lbl)}
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">
                        Recipient Name
                      </label>
                      <Input
                        value={form.recipientName}
                        onChange={(e) => setForm((f) => ({ ...f, recipientName: e.target.value }))}
                        placeholder="Full name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">
                        Phone Number
                      </label>
                      <Input
                        value={form.phone}
                        onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground">
                      House / Flat / Street Address *
                    </label>
                    <Input
                      value={form.street}
                      onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
                      placeholder="Flat 402, Emerald Towers, Indiranagar 100ft Rd"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">
                        City *
                      </label>
                      <Input
                        value={form.city}
                        onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                        placeholder="Bengaluru"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">
                        PIN Code *
                      </label>
                      <Input
                        value={form.pincode}
                        onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))}
                        placeholder="560038"
                        maxLength={6}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">
                        Landmark (Optional)
                      </label>
                      <Input
                        value={form.landmark}
                        onChange={(e) => setForm((f) => ({ ...f, landmark: e.target.value }))}
                        placeholder="Near Metro Station"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={form.isDefault}
                      onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-500"
                    />
                    Set as default 12-min delivery address
                  </label>

                  {error && (
                    <p className="text-xs font-semibold text-destructive">{error}</p>
                  )}

                  <div className="flex justify-end gap-2.5 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowForm(false)}
                      className="rounded-xl"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                    >
                      {editingId ? 'Save Address' : 'Add Address'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Address List */}
      {addresses.length === 0 ? (
        <Card className="bg-white dark:bg-[#111827] border-slate-200 dark:border-white/10">
          <CardContent className="p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
              <MapPin className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-foreground">No saved addresses yet</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Add your home or office address for instant 12-minute chilled checkout.
            </p>
            <Button onClick={openAddForm} className="rounded-xl bg-emerald-500 text-slate-950 font-bold">
              Add First Address
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3.5">
          {addresses.map((addr) => (
            <Card
              key={addr.id}
              className={`bg-white dark:bg-[#111827] transition-colors ${
                addr.isDefault
                  ? 'border-emerald-500/50 ring-1 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-white/10'
              }`}
            >
              <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-white/10 px-2.5 py-1 text-xs font-bold text-foreground">
                      {getLabelIcon(addr.label)}
                      {addr.label}
                    </span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Default
                      </span>
                    )}
                    <span className="text-xs font-semibold text-foreground">
                      {addr.recipientName}
                    </span>
                    {addr.phone && (
                      <span className="text-xs text-muted-foreground">• {addr.phone}</span>
                    )}
                  </div>
                  <p className="text-sm text-foreground/90 leading-snug">
                    {formatFullAddress(addr)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!addr.isDefault && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSetDefault(addr.id)}
                      className="rounded-xl text-xs h-8"
                    >
                      Set Default
                    </Button>
                  )}
                  <Button
                    size="icon-sm"
                    variant="outline"
                    onClick={() => openEditForm(addr)}
                    aria-label="Edit address"
                    className="rounded-xl"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    onClick={() => handleDelete(addr.id)}
                    aria-label="Delete address"
                    className="rounded-xl text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <Link
          href="/checkout"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Use default address in Checkout
        </Link>
      </div>
    </motion.div>
  );
}
