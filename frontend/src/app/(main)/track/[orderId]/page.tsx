'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { orderService } from '@/services/order.service';
import OrderTracker from '@/components/delivery/OrderTracker';
import type { Order } from '@/types';

export default function TrackOrderPage() {
  const params = useParams();
  const orderId = (params.orderId || params.id) as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const data = await orderService.getOrderById(orderId);
        setOrder(data);
      } catch (err) {
        console.warn('Order fetch fallback to simulator mode:', err);
      } finally {
        setLoading(false);
      }
    };
    if (orderId) fetchOrder();
  }, [orderId]);

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/profile/orders">
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground flex items-center gap-2">
              Live Order Radar #{orderId ? orderId.slice(-6).toUpperCase() : ''}
              <Badge variant="success" className="text-xs">
                {order?.status || (loading ? 'SYNCING...' : 'SIMULATOR READY')}
              </Badge>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Real-time WebSocket GPS feed • 12-Minute Rapid Delivery Fleet
            </p>
          </div>
        </div>
      </div>

      <OrderTracker orderId={orderId || 'DEMO-894210'} initialStatus={order?.status || 'CONFIRMED'} />
    </div>
  );
}
