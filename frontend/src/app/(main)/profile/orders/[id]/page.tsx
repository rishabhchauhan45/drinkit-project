'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, FileDown, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { orderService } from '@/services/order.service';
import OrderTracker from '@/components/delivery/OrderTracker';
import { handleImageError } from '@/lib/images';
import type { Order } from '@/types';

export default function OrderTrackingDetailPage() {
  const { id } = useParams() as { id: string };
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const data = await orderService.getOrderById(id);
        setOrder(data);
      } catch (err) {
        console.error('Failed to load order:', err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchOrder();
  }, [id]);

  const handleDownloadInvoice = async () => {
    try {
      setDownloading(true);
      await orderService.downloadInvoice(id);
    } catch {
      alert('Failed to download invoice. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-12 flex justify-center text-muted-foreground">
        <div className="flex items-center gap-2">
          <Truck className="w-5 h-5 animate-bounce text-emerald-500" />
          <span>Fetching order details and live telemetry...</span>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-12 text-center">
        <h2 className="text-2xl font-bold text-foreground mb-2">Order Not Found</h2>
        <p className="text-muted-foreground mb-6">
          We couldn&apos;t locate order #{id.slice(-6).toUpperCase()}.
        </p>
        <Link href="/profile/orders">
          <Button variant="outline" className="rounded-xl">Back to My Orders</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/profile/orders">
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground flex items-center gap-2">
              Order #{order.id.slice(-6).toUpperCase()}
              <Badge variant="success" className="text-xs">
                {order.status}
              </Badge>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Placed on{' '}
              {new Date(order.createdAt).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          </div>
        </div>

        {order.status !== 'CANCELLED' && order.status !== 'PENDING' && (
          <Button
            size="sm"
            onClick={handleDownloadInvoice}
            disabled={downloading}
            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl shadow-sm"
          >
            <FileDown className="w-4 h-4 mr-1.5" />
            {downloading ? 'Generating...' : 'GST Invoice'}
          </Button>
        )}
      </div>

      {/* Live Order Tracker & Rider Simulator */}
      <OrderTracker orderId={id} initialStatus={order.status} />

      {/* Items & Price Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 bg-white dark:bg-[#111827] border-slate-200 dark:border-white/10">
          <CardHeader className="pb-3 border-b border-slate-200 dark:border-white/10">
            <CardTitle className="text-sm font-bold text-foreground">Items in this Order</CardTitle>
          </CardHeader>
          <CardContent className="p-4 divide-y divide-slate-200 dark:divide-white/10">
            {order.products.map((p, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 dark:border-white/10 overflow-hidden flex-shrink-0 p-1">
                    <img src={p.image} alt={p.name} onError={handleImageError} className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Qty: {p.quantity} × ₹{p.price}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-foreground">
                  ₹{Math.round(p.quantity * p.price).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Pricing Summary */}
        <Card className="bg-white dark:bg-[#111827] border-slate-200 dark:border-white/10">
          <CardHeader className="pb-3 border-b border-slate-200 dark:border-white/10">
            <CardTitle className="text-sm font-bold text-foreground">Payment Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2.5 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>Item Total</span>
              <span className="text-foreground font-semibold tabular-nums">
                ₹{Math.round(order.products.reduce((sum, item) => sum + item.price * item.quantity, 0)).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span className="text-foreground font-semibold tabular-nums">₹{Math.round(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between">
              <span>GST (5%)</span>
              <span className="text-foreground font-semibold tabular-nums">₹{Math.round(order.tax)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Discount Applied</span>
                <span className="tabular-nums">-₹{Math.round(order.discount)}</span>
              </div>
            )}
            <div className="border-t border-slate-200 dark:border-white/10 pt-3 flex justify-between text-sm font-extrabold text-foreground">
              <span>Total Paid</span>
              <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                ₹{Math.round(order.totalAmount).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="pt-2">
              <Badge variant="outline" className="w-full justify-center">
                Payment Status: {order.paymentStatus}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
