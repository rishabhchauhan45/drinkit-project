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
  Navigation 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { orderService } from '@/services/order.service';
import api from '@/lib/api';
import type { Order } from '@/types';

// Dynamically import Leaflet DeliveryMap with SSR disabled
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

export default function TrackOrderPage() {
  const params = useParams();
  const orderId = (params.orderId || params.id) as string;
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationStatus, setSimulationStatus] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const data = await orderService.getOrderById(orderId);
        setOrder(data);
      } catch (err: any) {
        console.error('Failed to load order:', err);
      } finally {
        setLoading(false);
      }
    };
    if (orderId) fetchOrder();
  }, [orderId]);

  const handleSimulateGPS = async () => {
    try {
      setIsSimulating(true);
      setSimulationStatus('Broadcasting live GPS coordinates...');
      await api.post('/track/simulate', { orderId });
      setTimeout(() => {
        setSimulationStatus('Simulation running (20 GPS waypoints)');
      }, 1500);
    } catch (err: any) {
      setSimulationStatus('Simulator trigger error');
    } finally {
      setTimeout(() => setIsSimulating(false), 3000);
    }
  };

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
              Live Order Radar #{orderId ? orderId.slice(-6).toUpperCase() : ''}
              {order && (
                <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-xs">
                  {order.status}
                </Badge>
              )}
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Real-time WebSocket GPS feed • 10-Minute Rapid Delivery Fleet
            </p>
          </div>
        </div>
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
              Room <span className="font-mono text-zinc-300">order:{orderId}</span>
            </p>
          </div>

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
          <DeliveryMap orderId={orderId} />
        </CardContent>
      </Card>
    </div>
  );
}

