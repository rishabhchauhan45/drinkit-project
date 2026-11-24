'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { 
  ArrowLeft, 
  Clock, 
  MapPin, 
  Package, 
  CreditCard, 
  Truck, 
  FileDown, 
  CheckCircle2, 
  Play, 
  Navigation,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { orderService } from '@/services/order.service';
import api from '@/lib/api';
import type { Order } from '@/types';

// Dynamically import Leaflet DeliveryMap with SSR disabled to prevent window is not defined
const DeliveryMap = dynamic(() => import('@/components/delivery/DeliveryMap'), {
  ssr: false,
  loading: () => (
    <div className="h-72 w-full bg-zinc-900/60 rounded-xl border border-zinc-800 flex items-center justify-center">
      <div className="text-zinc-500 text-sm animate-pulse flex items-center gap-2">
        <Navigation className="w-4 h-4 animate-spin text-amber-500" />
        Loading Live Leaflet Satellite Radar...
      </div>
    </div>
  ),
});

export default function OrderTrackingDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationStatus, setSimulationStatus] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const data = await orderService.getOrderById(id);
        setOrder(data);
      } catch (err: any) {
        console.error('Failed to load order:', err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchOrder();
  }, [id]);

  const handleSimulateGPS = async () => {
    try {
      setIsSimulating(true);
      setSimulationStatus('Broadcasting live GPS coordinates...');
      await api.post('/track/simulate', { orderId: id });
      setTimeout(() => {
        setSimulationStatus('Simulation running (20 GPS waypoints)');
      }, 1500);
    } catch (err: any) {
      setSimulationStatus('Simulator trigger error');
    } finally {
      setTimeout(() => setIsSimulating(false), 3000);
    }
  };

  const handleDownloadInvoice = async () => {
    try {
      setDownloading(true);
      await orderService.downloadInvoice(id);
    } catch (err) {
      alert('Failed to download invoice. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="container max-w-4xl py-12 flex justify-center text-zinc-400">
        <div className="flex items-center gap-2">
          <Truck className="w-5 h-5 animate-bounce text-amber-500" />
          <span>Fetching order details and live telemetry...</span>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container max-w-4xl py-12 text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Order Not Found</h2>
        <p className="text-zinc-400 mb-6">We couldn't locate order #{id.slice(-6).toUpperCase()}.</p>
        <Link href="/profile/orders">
          <Button variant="outline">Back to My Orders</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/profile/orders">
            <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              Order #{order.id.slice(-6).toUpperCase()}
              <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-xs">
                {order.status}
              </Badge>
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Placed on {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </p>
          </div>
        </div>

        {order.status !== 'CANCELLED' && order.status !== 'PENDING' && (
          <Button
            size="sm"
            onClick={handleDownloadInvoice}
            disabled={downloading}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs shadow-sm"
          >
            <FileDown className="w-4 h-4 mr-1.5" />
            {downloading ? 'Generating...' : 'GST Invoice'}
          </Button>
        )}
      </div>

      {/* Live Map Radar Section */}
      <Card className="bg-zinc-900/60 border-zinc-800 overflow-hidden shadow-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-zinc-800">
          <div>
            <CardTitle className="text-base font-semibold text-white flex items-center gap-2">
              <Navigation className="w-4 h-4 text-amber-500" />
              Live Delivery Partner Telemetry
            </CardTitle>
            <p className="text-xs text-zinc-400 mt-0.5">
              Real-time geospatial tracking via WebSocket room <span className="font-mono text-zinc-300">order:{id}</span>
            </p>
          </div>

          {/* 1-Click Simulator Button for Recruiter Testing */}
          <Button
            size="sm"
            onClick={handleSimulateGPS}
            disabled={isSimulating}
            className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-black font-semibold text-xs shadow-md"
          >
            <Play className={`w-3.5 h-3.5 mr-1.5 ${isSimulating ? 'animate-spin' : ''}`} />
            {isSimulating ? 'Starting...' : 'Simulate Rider GPS'}
          </Button>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          {simulationStatus && (
            <div className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              {simulationStatus}
            </div>
          )}
          <DeliveryMap orderId={id} />
        </CardContent>
      </Card>

      {/* Items & Price Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 bg-zinc-900/40 border-zinc-800">
          <CardHeader className="pb-3 border-b border-zinc-800">
            <CardTitle className="text-sm font-semibold text-white">Items in this Order</CardTitle>
          </CardHeader>
          <CardContent className="p-4 divide-y divide-zinc-800/60">
            {order.products.map((p, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-zinc-950 border border-zinc-800 overflow-hidden flex-shrink-0">
                    <img src={p.image} alt={p.name} className="h-full w-full object-cover mix-blend-multiply" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{p.name}</p>
                    <p className="text-xs text-zinc-400">Qty: {p.quantity} × ₹{p.price}</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-zinc-200">
                  ₹{Math.round(p.quantity * p.price).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Pricing Summary */}
        <Card className="bg-zinc-900/40 border-zinc-800">
          <CardHeader className="pb-3 border-b border-zinc-800">
            <CardTitle className="text-sm font-semibold text-white">Payment Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2.5 text-xs text-zinc-300">
            <div className="flex justify-between">
              <span className="text-zinc-400">Delivery Fee</span>
              <span>₹{Math.round(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Excise & GST (18%)</span>
              <span>₹{Math.round(order.tax)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount Applied</span>
                <span>-₹{Math.round(order.discount)}</span>
              </div>
            )}
            <div className="border-t border-zinc-800 pt-3 flex justify-between text-sm font-bold text-white">
              <span>Total Paid</span>
              <span className="text-amber-400">₹{Math.round(order.totalAmount).toLocaleString('en-IN')}</span>
            </div>
            <div className="pt-2">
              <Badge variant="outline" className="w-full justify-center text-zinc-400 border-zinc-800">
                Payment Status: {order.paymentStatus}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
