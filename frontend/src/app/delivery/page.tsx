'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { 
  Package, 
  Clock, 
  MapPin, 
  Navigation2, 
  CheckCircle2, 
  Bell, 
  Radio, 
  AlertCircle,
  Truck,
  Volume2,
  X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { deliveryService } from '@/services/delivery.service';
import { useAuth } from '@/hooks/useAuth';

export default function DeliveryDashboardPage() {
  const router = useRouter();
  const { user, token } = useAuth();

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [isTogglingOnline, setIsTogglingOnline] = useState(false);

  // New Incoming Assignment State
  const [incomingAssignment, setIncomingAssignment] = useState<any | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Play a synthesized notification chime
  const playNotificationChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12); // A5
      osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.24); // D6

      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } catch (e) {
      console.log('Audio notification bypassed');
    }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await deliveryService.getAssignedOrders();
      setOrders(data);
    } catch (err) {
      console.error('Failed to load orders', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Connect to Socket.io for Real-Time Dispatch Alerts
  useEffect(() => {
    if (!user?.id) return;

    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('🛵 Connected to dispatch socket server');
      socket.emit('join-partner', { partnerId: user.id, token });
    });

    // Listen for Automated Dispatch Events
    socket.on('newOrderAssigned', (data: any) => {
      console.log('🚨 New Order Assigned via Auto-Dispatch:', data);
      setIncomingAssignment(data);
      playNotificationChime();
      fetchOrders();
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [user?.id, token]);

  const handleToggleOnline = async () => {
    try {
      setIsTogglingOnline(true);
      const newStatus = !isOnline;
      await deliveryService.toggleOnlineStatus(newStatus);
      setIsOnline(newStatus);
    } catch (err) {
      console.error('Failed to toggle status:', err);
    } finally {
      setIsTogglingOnline(false);
    }
  };

  const handleAcceptAssignment = async (orderId: string) => {
    try {
      await deliveryService.updateOrderStatus(orderId, 'OUT_FOR_DELIVERY');
      setIncomingAssignment(null);
      router.push(`/delivery/orders/${orderId}`);
    } catch (err) {
      console.error('Failed to accept order:', err);
      router.push(`/delivery/orders/${orderId}`);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading assigned deliveries...</div>;
  }

  const activeOrders = orders.filter(o => ['OUT_FOR_DELIVERY', 'CONFIRMED', 'PREPARING'].includes(o.status));
  const pastOrders = orders.filter(o => ['DELIVERED', 'CANCELLED'].includes(o.status));

  const OrderCard = ({ order }: { order: any }) => (
    <Card className="hover:border-emerald-500/50 transition-colors">
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-bold text-lg">Order #{order.id.slice(-6).toUpperCase()}</span>
              {order.status === 'OUT_FOR_DELIVERY' && (
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">In Progress</Badge>
              )}
              {order.status === 'CONFIRMED' && (
                <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/30">New Assignment</Badge>
              )}
              {order.status === 'DELIVERED' && (
                <Badge variant="outline" className="border-emerald-500/30 text-emerald-400">Delivered</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="text-right sm:text-left text-xl font-bold font-mono">
            ₹{order.totalAmount}
          </div>
        </div>

        <div className="bg-muted/30 border border-border/40 rounded-lg p-3 sm:p-4 mb-4">
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">{order.user?.name || 'Customer'}</p>
              <p className="text-xs text-muted-foreground font-mono">Phone: {order.user?.phone || 'Not available'}</p>
              {order.distanceKm && (
                <p className="text-xs text-emerald-400 mt-1">Est. Distance: {order.distanceKm} km</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {order.products?.length || 0} items
          </p>
          <Link href={`/delivery/orders/${order.id}`}>
            <Button 
              size="sm"
              variant={order.status === 'OUT_FOR_DELIVERY' ? 'default' : 'outline'} 
              className={order.status === 'OUT_FOR_DELIVERY' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}
            >
              <Navigation2 className="h-4 w-4 mr-1.5" />
              {order.status === 'OUT_FOR_DELIVERY' ? 'Live GPS Active' : 'View & Deliver'}
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-8">
      {/* Incoming Order Flash Alert Modal */}
      {incomingAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <Card className="w-full max-w-md border-emerald-500 bg-card shadow-2xl shadow-emerald-500/20">
            <CardHeader className="bg-emerald-500/10 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-3 w-3 rounded-full bg-emerald-500 animate-ping" />
                  <CardTitle className="text-lg text-emerald-400 flex items-center gap-2">
                    <Truck className="h-5 w-5" />
                    New Order Auto-Assigned!
                  </CardTitle>
                </div>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  onClick={() => setIncomingAssignment(null)}
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <span className="text-sm text-muted-foreground">Order ID</span>
                <span className="font-mono font-bold text-sm">#{incomingAssignment.orderId.slice(-6).toUpperCase()}</span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <span className="text-sm text-muted-foreground">Order Payout / Total</span>
                <span className="font-mono font-bold text-base text-emerald-400">₹{incomingAssignment.totalAmount}</span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <span className="text-sm text-muted-foreground">Distance to Hub</span>
                <span className="text-sm font-semibold">{incomingAssignment.distanceToStoreKm} km</span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <span className="text-sm text-muted-foreground">Customer</span>
                <span className="text-sm font-semibold">{incomingAssignment.customerName}</span>
              </div>

              <div className="pt-2 flex gap-3">
                <Button 
                  variant="outline" 
                  className="w-1/3" 
                  onClick={() => setIncomingAssignment(null)}
                >
                  Dismiss
                </Button>
                <Button 
                  className="w-2/3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2"
                  onClick={() => handleAcceptAssignment(incomingAssignment.orderId)}
                >
                  <Navigation2 className="h-4 w-4" />
                  Accept & Start GPS
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Header and Online Status Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Delivery Partner Portal</h1>
          <p className="text-sm text-muted-foreground">Manage order assignments and real-time GPS telemetry.</p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant={isOnline ? 'default' : 'outline'}
            size="sm"
            onClick={handleToggleOnline}
            disabled={isTogglingOnline}
            className={`gap-2 ${isOnline ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-muted-foreground'}`}
          >
            <Radio className={`h-4 w-4 ${isOnline ? 'animate-pulse text-white' : ''}`} />
            {isOnline ? 'Online (Ready for Dispatch)' : 'Offline'}
          </Button>
        </div>
      </div>

      {/* Active Orders Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Navigation2 className="h-5 w-5 text-emerald-500" /> 
          Active Deliveries ({activeOrders.length})
        </h2>
        {activeOrders.length === 0 ? (
          <div className="p-8 border border-dashed rounded-xl text-center text-muted-foreground space-y-2">
            <Radio className="h-8 w-8 mx-auto text-muted-foreground/50 animate-pulse" />
            <p className="text-sm font-medium">No active deliveries right now.</p>
            <p className="text-xs text-muted-foreground">Keep your status Online. New orders will automatically be dispatched to you via Nearest-Driver algorithm.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {activeOrders.map(order => <OrderCard key={order.id} order={order} />)}
          </div>
        )}
      </div>

      {/* Past Deliveries Section */}
      <div className="space-y-4 pt-4">
        <h2 className="text-lg font-semibold flex items-center gap-2 text-muted-foreground">
          <CheckCircle2 className="h-5 w-5" /> 
          Completed Deliveries ({pastOrders.length})
        </h2>
        {pastOrders.length > 0 && (
          <div className="grid gap-4 opacity-70">
            {pastOrders.map(order => <OrderCard key={order.id} order={order} />)}
          </div>
        )}
      </div>
    </div>
  );
}
