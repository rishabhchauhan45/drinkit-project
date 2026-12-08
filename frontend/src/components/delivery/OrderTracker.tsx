'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Package,
  UserCheck,
  Bike,
  Home,
  Play,
  Square,
  Navigation,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';

const DeliveryMap = dynamic(() => import('@/components/delivery/DeliveryMap'), {
  ssr: false,
  loading: () => (
    <div className="h-72 w-full bg-slate-100 dark:bg-[#090D16] rounded-2xl border border-slate-200 dark:border-white/10 flex items-center justify-center">
      <div className="text-muted-foreground text-xs sm:text-sm animate-pulse flex items-center gap-2">
        <Navigation className="w-4 h-4 animate-spin text-emerald-500" />
        Loading Live Leaflet Radar...
      </div>
    </div>
  ),
});

export interface OrderTrackerProps {
  orderId: string;
  initialStatus?: string;
}

const TIMELINE_STEPS = [
  { key: 'PENDING', label: 'Order Placed', sub: 'Aadhaar 21+ & Payment verified', icon: CheckCircle2 },
  { key: 'CONFIRMED', label: 'Cold Store Packed', sub: 'Chilled bottles sealed at 4°C', icon: Package },
  { key: 'PREPARING', label: 'Rider Assigned', sub: 'Vikram S. picked up order', icon: UserCheck },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', sub: 'En route via Express Corridor', icon: Bike },
  { key: 'DELIVERED', label: 'Delivered', sub: 'Handed over safely at doorstep', icon: Home },
];

const ROUTE_WAYPOINTS: [number, number][] = [
  [28.4595, 77.0266],
  [28.4602, 77.0273],
  [28.4611, 77.0281],
  [28.4620, 77.0290],
  [28.4631, 77.0298],
  [28.4642, 77.0309],
  [28.4651, 77.0318],
  [28.4662, 77.0329],
  [28.4673, 77.0340],
  [28.4685, 77.0352],
];

function mapStatusToIndex(status?: string): number {
  const norm = (status || 'PENDING').toUpperCase();
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === norm);
  return idx >= 0 ? idx : 0;
}

export default function OrderTracker({ orderId, initialStatus = 'CONFIRMED' }: OrderTrackerProps) {
  const [activeStepIndex, setActiveStepIndex] = useState<number>(() =>
    mapStatusToIndex(initialStatus)
  );
  const [isSimulating, setIsSimulating] = useState(false);
  const [waypointIdx, setWaypointIdx] = useState(0);
  const [etaMinutes, setEtaMinutes] = useState(12);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setActiveStepIndex(mapStatusToIndex(initialStatus));
  }, [initialStatus]);

  const stopSimulation = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsSimulating(false);
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleToggleSimulation = async () => {
    if (isSimulating) {
      stopSimulation();
      setStatusMessage('Live rider simulation paused.');
      return;
    }

    setIsSimulating(true);
    setWaypointIdx(0);
    setActiveStepIndex(1);
    setEtaMinutes(12);
    setStatusMessage('Connecting to Socket.io & starting live route telemetry...');

    // Fire backend simulator in parallel (non-blocking if offline)
    api.post('/track/simulate', { orderId }).catch(() => {
      // Fallback runs cleanly on client interval
    });

    let step = 0;
    intervalRef.current = setInterval(() => {
      step += 1;
      const nextWp = Math.min(ROUTE_WAYPOINTS.length - 1, step);
      setWaypointIdx(nextWp);

      const remainingEta = Math.max(0, Math.round(12 - (step / (ROUTE_WAYPOINTS.length - 1)) * 12));
      setEtaMinutes(remainingEta);

      if (step === 1) {
        setActiveStepIndex(2);
        setStatusMessage('Rider assigned • Heading out from Climate Dark Store');
      } else if (step >= 2 && step < ROUTE_WAYPOINTS.length - 1) {
        setActiveStepIndex(3);
        setStatusMessage(`Rider live in transit • ${remainingEta} min${remainingEta === 1 ? '' : 's'} away`);
      } else if (step >= ROUTE_WAYPOINTS.length - 1) {
        setActiveStepIndex(4);
        setStatusMessage('Order delivered! Enjoy chilled responsibly.');
        stopSimulation();
      }
    }, 1300);
  };

  const currentWaypoint = useMemo(
    () => ROUTE_WAYPOINTS[waypointIdx] || ROUTE_WAYPOINTS[0],
    [waypointIdx]
  );

  const progressPercentage = (activeStepIndex / (TIMELINE_STEPS.length - 1)) * 100;

  return (
    <div className="space-y-5">
      {/* Top ETA & Simulator Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-soft-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-500 shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-foreground">
                {activeStepIndex === 4
                  ? 'Delivered!'
                  : `Arriving in ${etaMinutes} min${etaMinutes === 1 ? '' : 's'}`}
              </span>
              {isSimulating && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                  LIVE
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {statusMessage || `Order #${orderId.slice(-6).toUpperCase()} • Socket room order:${orderId}`}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          onClick={handleToggleSimulation}
          className={`rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-all ${
            isSimulating
              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/25'
              : 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-md shadow-emerald-500/20'
          }`}
        >
          {isSimulating ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop Simulation
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              Simulate Live Delivery
            </>
          )}
        </Button>
      </div>

      {/* Animated Status Timeline */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 shadow-soft-sm">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
            Live Fulfillment Pipeline
          </span>
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            {TIMELINE_STEPS[activeStepIndex]?.label}
          </span>
        </div>

        {/* Horizontal Progress Bar (Desktop) */}
        <div className="relative mb-6 hidden sm:block px-4">
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10" />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
            className="absolute left-4 top-0 h-1.5 rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400"
            style={{ maxWidth: 'calc(100% - 2rem)' }}
          />
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {TIMELINE_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isDone = idx <= activeStepIndex;
            const isCurrent = idx === activeStepIndex;

            return (
              <motion.div
                key={step.key}
                animate={{
                  scale: isCurrent ? 1.02 : 1,
                  opacity: isDone ? 1 : 0.5,
                }}
                transition={{ duration: 0.25 }}
                className={`relative rounded-xl border p-3 transition-colors ${
                  isCurrent
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : isDone
                    ? 'border-emerald-500/20 bg-emerald-500/5'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#090D16]/60'
                }`}
              >
                <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      isDone
                        ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30'
                        : 'bg-slate-200 dark:bg-white/10 text-muted-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground leading-tight flex items-center gap-1.5">
                      {step.label}
                      {isCurrent && idx < 4 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                      )}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">
                      {step.sub}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Live Map */}
      <DeliveryMap
        orderId={orderId}
        initialLat={ROUTE_WAYPOINTS[0][0]}
        initialLng={ROUTE_WAYPOINTS[0][1]}
        simulatedPosition={isSimulating || waypointIdx > 0 ? currentWaypoint : null}
        routeWaypoints={ROUTE_WAYPOINTS}
      />
    </div>
  );
}
