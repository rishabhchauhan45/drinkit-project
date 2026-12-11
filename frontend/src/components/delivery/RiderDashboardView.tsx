'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDispatch } from 'react-redux';
import { io, Socket } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Bike,
  Bell,
  CheckCircle2,
  Clock,
  LogOut,
  MapPin,
  Moon,
  Navigation,
  Package,
  Phone,
  Power,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sun,
  Truck,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import AmbientBackground from '@/components/layout/AmbientBackground';
import LiveTrackingDrawer from '@/components/layout/LiveTrackingDrawer';
import { deliveryService } from '@/services/delivery.service';
import { authService } from '@/services/auth.service';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/components/ThemeProvider';
import { logout as logoutAction } from '@/store/slices/authSlice';
import { openTrackingForOrder } from '@/store/slices/uiSlice';
import { cn } from '@/lib/utils';

type TabFilter = 'ACTIVE' | 'DELIVERED' | 'ALL';

function formatItemsSummary(products: unknown): string {
  if (!Array.isArray(products) || products.length === 0) {
    return 'Chilled order items';
  }
  return products
    .map((item: any) => {
      const qty = Number(item?.quantity) || 1;
      const name = String(item?.name || 'Beverage Item');
      return `${qty}x ${name}`;
    })
    .join(' • ');
}

function getDeliveryAddressText(order: any): string {
  const addr = order?.user?.addresses?.[0];
  if (addr?.address) {
    return addr.landmark ? `${addr.address} (${addr.landmark})` : addr.address;
  }
  if (order?.shippingAddress) {
    return String(order.shippingAddress);
  }
  return 'Verified doorstep delivery address (Bangalore Hub Zone)';
}

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  } catch {
    // Audio playback may be blocked prior to user gesture
  }
}

export default function RiderDashboardView() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, token, isAuthenticated } = useAuth();
  const { theme, toggleTheme, mounted: themeMounted } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [activeTab, setActiveTab] = useState<TabFilter>('ACTIVE');
  const [isOnline, setIsOnline] = useState(true);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [incomingAlert, setIncomingAlert] = useState<any | null>(null);
  const [busyOrderAction, setBusyOrderAction] = useState<Record<string, string>>({});
  const [activeGpsSimulations, setActiveGpsSimulations] = useState<Record<string, boolean>>({});
  const [bannerMessage, setBannerMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const socketRef = useRef<Socket | null>(null);

  // Strict rider-only guard for standalone /rider panel
  const isValidRiderSession = mounted && isAuthenticated && user?.role === 'DELIVERY_PARTNER';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && (!isAuthenticated || user?.role !== 'DELIVERY_PARTNER')) {
      router.replace('/rider/login');
    }
  }, [mounted, isAuthenticated, user?.role, router]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setBannerMessage({ type, text });
    setTimeout(() => {
      setBannerMessage((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  }, []);

  const fetchAssignedOrders = useCallback(async () => {
    if (!isValidRiderSession) return;
    try {
      setLoadingOrders(true);
      const data = await deliveryService.getAssignedOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Could not fetch assigned rider orders';
      showToast('error', msg);
    } finally {
      setLoadingOrders(false);
    }
  }, [isValidRiderSession, showToast]);

  useEffect(() => {
    if (isValidRiderSession) {
      fetchAssignedOrders();
    }
  }, [isValidRiderSession, fetchAssignedOrders]);

  // Connect to Socket.io partner room for real-time `newOrderAssigned` pushes
  useEffect(() => {
    if (!isValidRiderSession || !user?.id) return;

    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') ||
      'http://localhost:5000';

    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('join-partner', { partnerId: user.id, token });
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('newOrderAssigned', (payload: any) => {
      setIncomingAlert(payload);
      playNotificationChime();
      fetchAssignedOrders();
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [isValidRiderSession, user?.id, token, fetchAssignedOrders]);

  const handleRiderSignOut = async () => {
    await authService.logout();
    dispatch(logoutAction());
    router.push('/rider/login');
  };

  const handleToggleOnline = async () => {
    try {
      setTogglingOnline(true);
      const nextOnline = !isOnline;
      await deliveryService.toggleOnlineStatus(nextOnline);
      setIsOnline(nextOnline);
      showToast('success', nextOnline ? 'You are now ONLINE for 12-min dispatch' : 'You are now OFFLINE');
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'Failed to update availability');
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleOrderStatus = async (orderId: string, nextStatus: 'OUT_FOR_DELIVERY' | 'DELIVERED') => {
    try {
      setBusyOrderAction((prev) => ({ ...prev, [orderId]: nextStatus }));
      const updated = await deliveryService.updateOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: updated?.status || nextStatus } : o)));
      if (incomingAlert?.orderId === orderId) {
        setIncomingAlert(null);
      }
      showToast(
        'success',
        nextStatus === 'OUT_FOR_DELIVERY'
          ? `Order #${orderId.slice(-6).toUpperCase()} marked Out for Delivery (WhatsApp & Email triggered)`
          : `Order #${orderId.slice(-6).toUpperCase()} marked Delivered!`
      );
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || `Failed to mark order as ${nextStatus}`);
    } finally {
      setBusyOrderAction((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  };

  const handleSimulateGps = async (orderId: string) => {
    try {
      setBusyOrderAction((prev) => ({ ...prev, [orderId]: 'GPS' }));
      await deliveryService.simulateLiveGps(orderId);
      setActiveGpsSimulations((prev) => ({ ...prev, [orderId]: true }));
      showToast(
        'success',
        `Live GPS stream started for Order #${orderId.slice(-6).toUpperCase()} — pin updating every 2s`
      );
      setTimeout(() => {
        setActiveGpsSimulations((prev) => {
          const next = { ...prev };
          delete next[orderId];
          return next;
        });
      }, 42000);
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'Failed to start GPS simulator');
    } finally {
      setBusyOrderAction((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  };

  if (!mounted || !isValidRiderSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090D16] p-4">
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 text-center max-w-sm w-full space-y-3">
          <Bike className="h-8 w-8 text-emerald-500 mx-auto" />
          <p className="text-sm font-semibold text-foreground">
            Redirecting to Rider Login...
          </p>
          <Link href="/rider/login">
            <Button size="sm" className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold">
              Open Rider Login
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const activeOrders = orders.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED');
  const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED');
  const visibleOrders =
    activeTab === 'ACTIVE' ? activeOrders : activeTab === 'DELIVERED' ? deliveredOrders : orders;

  const tabs: Array<{ key: TabFilter; label: string; count: number }> = [
    { key: 'ACTIVE', label: 'Active', count: activeOrders.length },
    { key: 'DELIVERED', label: 'Delivered', count: deliveredOrders.length },
    { key: 'ALL', label: 'All Assigned', count: orders.length },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-slate-50 dark:bg-[#090D16] text-foreground">
      <AmbientBackground variant="main" />

      {/* Standalone Rider Shell Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#090D16]/85 backdrop-blur-xl">
        <div className="container mx-auto max-w-5xl px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-md shadow-emerald-500/20">
              <Bike className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-foreground">
                Drink<span className="text-emerald-500">It</span> Rider
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold text-muted-foreground">
                Standalone Dispatch Console
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Storefront
            </Link>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-700 dark:text-amber-300"
            >
              {!themeMounted || theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRiderSignOut}
              className="rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 gap-1.5 text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 container mx-auto max-w-5xl px-4 py-6 sm:py-8 space-y-6 flex-1">
        {/* Rider Status Bar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-xl p-5 shadow-soft-md"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                  Assigned Deliveries
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3 w-3" /> RLS Scoped
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                    socketConnected
                      ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                      : 'border-slate-300 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-muted-foreground'
                  )}
                >
                  <Radio className={cn('h-3 w-3', socketConnected && 'animate-pulse')} />
                  {socketConnected ? 'Socket Live' : 'Reconnecting'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Signed in as <span className="font-semibold text-foreground">{user?.name}</span> ({user?.email})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={handleToggleOnline}
                disabled={togglingOnline}
                className={cn(
                  'rounded-xl font-bold text-xs sm:text-sm gap-2 transition-all',
                  isOnline
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                )}
              >
                <Power className="h-4 w-4" />
                {togglingOnline ? 'Updating...' : isOnline ? 'Online • Accepting' : 'Offline'}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={fetchAssignedOrders}
                disabled={loadingOrders}
                title="Refresh assigned orders"
                className="rounded-xl border-slate-200 dark:border-white/10"
              >
                <RefreshCw className={cn('h-4 w-4', loadingOrders && 'animate-spin')} />
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Action / Status Toast */}
        <AnimatePresence>
          {bannerMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={cn(
                'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium',
                bannerMessage.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              )}
            >
              <span>{bannerMessage.text}</span>
              <button onClick={() => setBannerMessage(null)} className="opacity-70 hover:opacity-100">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Socket.io `newOrderAssigned` Toast Banner */}
        <AnimatePresence>
          {incomingAlert && (
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -10 }}
              className="rounded-2xl border-2 border-emerald-500 bg-emerald-500/10 dark:bg-emerald-950/50 p-4 sm:p-5 shadow-lg shadow-emerald-500/10"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 animate-bounce">
                    <Bell className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        New Order Assigned!
                      </span>
                      <Badge className="bg-emerald-500 text-slate-950 font-bold text-[10px]">
                        #{String(incomingAlert.orderId || '').slice(-6).toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-foreground mt-0.5">
                      {incomingAlert.customerName || 'Customer'} • ₹{Number(incomingAlert.totalAmount || 0).toFixed(0)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      ETA {incomingAlert.estimatedTimeMinutes || 12} mins • {incomingAlert.distanceToStoreKm || '2.0'} km from hub
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {incomingAlert.orderId && (
                    <Button
                      size="sm"
                      onClick={() => handleOrderStatus(incomingAlert.orderId, 'OUT_FOR_DELIVERY')}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold gap-1.5"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Mark Out for Delivery
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIncomingAlert(null)}
                    className="rounded-xl"
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filter Pills */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-[#111827] p-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors',
                    isActive ? 'text-slate-950' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="riderTabPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400"
                    />
                  )}
                  <span className="relative z-10">
                    {tab.label} ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground">
            Showing orders strictly assigned to your Rider ID
          </p>
        </div>

        {/* Orders List */}
        {loadingOrders && orders.length === 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-48 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-[#111827]/60 animate-pulse" />
            ))}
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/60 dark:bg-[#111827]/60 p-10 text-center">
            <Package className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-base font-bold text-foreground">No {activeTab.toLowerCase()} rider orders</h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              Keep your status <strong>Online</strong>. Newly dispatched orders assigned to you will pop up here in real time via Socket.io.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {visibleOrders.map((order, idx) => {
              const shortId = order.id.slice(-6).toUpperCase();
              const isDelivered = order.status === 'DELIVERED';
              const isOutForDelivery = order.status === 'OUT_FOR_DELIVERY';
              const busyAction = busyOrderAction[order.id];
              const gpsActive = Boolean(activeGpsSimulations[order.id]);
              const etaMins = order.delivery?.estimatedTime || 12;

              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#111827]/95 p-4 sm:p-6 shadow-soft-sm hover:border-emerald-500/40 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base sm:text-lg font-extrabold text-foreground">
                        Order #{shortId}
                      </span>
                      <span className="text-[11px] font-mono text-muted-foreground bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md">
                        {order.id}
                      </span>
                      <Badge
                        className={cn(
                          'font-bold text-[11px]',
                          isDelivered
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                            : isOutForDelivery
                            ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                        )}
                      >
                        {order.status}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <Clock className="h-3.5 w-3.5" />
                        ETA {etaMins} mins
                      </span>
                      <span className="text-base sm:text-lg font-black text-foreground">
                        ₹{Number(order.totalAmount || 0).toFixed(0)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4 text-xs sm:text-sm">
                    <div className="flex items-start gap-2.5">
                      <User className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
                          Customer
                        </p>
                        <p className="font-semibold text-foreground">{order.user?.name || 'Valued Customer'}</p>
                        {order.user?.phone && (
                          <a
                            href={`tel:${order.user.phone}`}
                            className="inline-flex items-center gap-1 text-xs text-cyan-600 dark:text-cyan-400 hover:underline mt-0.5"
                          >
                            <Phone className="h-3 w-3" /> {order.user.phone}
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <MapPin className="h-4 w-4 text-cyan-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
                          Delivery Address
                        </p>
                        <p className="text-foreground leading-snug">{getDeliveryAddressText(order)}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Package className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
                          Items Summary
                        </p>
                        <p className="text-foreground leading-snug">{formatItemsSummary(order.products)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10">
                    {!isOutForDelivery && !isDelivered && (
                      <Button
                        size="sm"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleOrderStatus(order.id, 'OUT_FOR_DELIVERY')}
                        className="rounded-xl bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold gap-1.5"
                      >
                        <Truck className="h-4 w-4" />
                        {busyAction === 'OUT_FOR_DELIVERY' ? 'Updating...' : 'Mark Out for Delivery'}
                      </Button>
                    )}

                    {!isDelivered && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleSimulateGps(order.id)}
                        className={cn(
                          'rounded-xl font-bold gap-1.5 border-slate-200 dark:border-white/15',
                          gpsActive && 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                        )}
                      >
                        <Navigation className={cn('h-4 w-4', gpsActive && 'animate-pulse text-emerald-500')} />
                        {busyAction === 'GPS'
                          ? 'Starting GPS...'
                          : gpsActive
                          ? 'GPS Streaming Live'
                          : 'Simulate Live GPS'}
                      </Button>
                    )}

                    {!isDelivered && (
                      <Button
                        size="sm"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleOrderStatus(order.id, 'DELIVERED')}
                        className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold gap-1.5"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {busyAction === 'DELIVERED' ? 'Completing...' : 'Mark Delivered'}
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => dispatch(openTrackingForOrder(order.id))}
                      className="rounded-xl text-xs text-muted-foreground hover:text-foreground ml-auto gap-1"
                    >
                      <Radio className="h-3.5 w-3.5 text-cyan-500" />
                      Preview Customer Map
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      <LiveTrackingDrawer />
    </div>
  );
}
