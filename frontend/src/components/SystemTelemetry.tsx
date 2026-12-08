'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Database,
  Server,
  Zap,
  RefreshCw,
  ChevronDown,
  Cpu,
  Radio,
} from 'lucide-react';
import api from '@/lib/api';

interface TelemetryState {
  status: 'online' | 'degraded' | 'offline';
  latencyMs: number | null;
  uptimeSec: number;
  postgres: string;
  mongodb: string;
  redis: string;
  redisCacheHit: string;
  kafka: string;
  lastChecked: string;
}

export default function SystemTelemetry() {
  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [telemetry, setTelemetry] = useState<TelemetryState>({
    status: 'online',
    latencyMs: null,
    uptimeSec: 0,
    postgres: 'checking...',
    mongodb: 'checking...',
    redis: 'checking...',
    redisCacheHit: 'checking...',
    kafka: 'Socket.io Direct',
    lastChecked: '',
  });

  const probeBackend = useCallback(async () => {
    setRefreshing(true);
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const healthPromise = api.get('/health', { timeout: 6000 });
      const cacheProbePromise = api
        .get('/products?limit=1', { timeout: 6000 })
        .catch(() => null);

      const [healthRes, cacheRes] = await Promise.all([healthPromise, cacheProbePromise]);
      const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const latency = Math.max(1, Math.round(end - start));

      const data = healthRes.data || {};
      const services = data.services || {};
      const xCache =
        cacheRes?.headers?.['x-cache'] ||
        cacheRes?.headers?.['X-Cache'] ||
        (cacheRes?.data?.cached ? 'HIT' : 'MISS');

      setTelemetry({
        status: data.status === 'ok' ? 'online' : 'degraded',
        latencyMs: latency,
        uptimeSec: data.uptime || 0,
        postgres: services.postgres || 'healthy',
        mongodb: services.mongodb || 'healthy',
        redis: services.redis || 'healthy',
        redisCacheHit: String(xCache).toUpperCase(),
        kafka: services.kafka || 'Socket.io active',
        lastChecked: new Date().toLocaleTimeString(),
      });
    } catch {
      const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
      setTelemetry({
        status: 'offline',
        latencyMs: Math.round(end - start),
        uptimeSec: 0,
        postgres: 'standby / unreachable',
        mongodb: 'standby / unreachable',
        redis: 'standby / unreachable',
        redisCacheHit: 'FALLBACK',
        kafka: 'Client Simulator Ready',
        lastChecked: new Date().toLocaleTimeString(),
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    probeBackend();
    const interval = setInterval(probeBackend, 45000);
    return () => clearInterval(interval);
  }, [probeBackend]);

  if (!mounted) return null;

  const isHealthy = telemetry.status === 'online';
  const isDegraded = telemetry.status === 'degraded';

  const statusColor = isHealthy
    ? 'bg-emerald-400'
    : isDegraded
    ? 'bg-amber-400'
    : 'bg-rose-400';

  const statusLabel = isHealthy
    ? `API ${telemetry.latencyMs ?? '--'}ms`
    : isDegraded
    ? 'Degraded'
    : 'Offline Mode';

  return (
    <div className="fixed bottom-3 left-3 z-30 hidden md:block">
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 320 }}
            className="mb-2 w-76 sm:w-80 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-2xl p-4 shadow-soft-lg text-xs"
          >
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-emerald-500" />
                <span className="font-extrabold text-foreground tracking-tight">
                  System Telemetry
                </span>
              </div>
              <button
                onClick={probeBackend}
                disabled={refreshing}
                className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2 py-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin text-emerald-500' : ''}`} />
                Ping
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-amber-500" /> API Gateway Latency
                </span>
                <span className="font-mono font-bold text-foreground">
                  {telemetry.latencyMs !== null ? `${telemetry.latencyMs} ms` : '—'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-cyan-500" /> PostgreSQL (Neon)
                </span>
                <span
                  className={`font-semibold capitalize ${
                    telemetry.postgres.includes('healthy')
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-500'
                  }`}
                >
                  {telemetry.postgres}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Server className="h-3.5 w-3.5 text-emerald-500" /> MongoDB Atlas
                </span>
                <span
                  className={`font-semibold capitalize ${
                    telemetry.mongodb.includes('healthy')
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-500'
                  }`}
                >
                  {telemetry.mongodb}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-rose-500" /> Redis Cache
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold ${
                      telemetry.redisCacheHit === 'HIT'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
                    }`}
                  >
                    X-Cache: {telemetry.redisCacheHit}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Radio className="h-3.5 w-3.5 text-emerald-500" /> Event Bus
                </span>
                <span className="text-[11px] font-medium text-foreground truncate max-w-[140px]">
                  {telemetry.kafka}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>Uptime: {Math.floor(telemetry.uptimeSec / 60)}m {telemetry.uptimeSec % 60}s</span>
              <span>Checked {telemetry.lastChecked || 'now'}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Tucked Collapsible Chip */}
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setExpanded((prev) => !prev)}
        title="Toggle System Telemetry"
        className="flex items-center gap-1.5 rounded-full border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-[#111827]/75 backdrop-blur-xl px-2.5 py-1 text-[10px] font-semibold text-foreground/85 hover:text-foreground shadow-sm hover:border-emerald-500/40 opacity-75 hover:opacity-100 transition-all"
      >
        <span className="relative flex h-1.5 w-1.5">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${statusColor} opacity-75`} />
          <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${statusColor}`} />
        </span>
        <span className="font-mono text-emerald-600 dark:text-emerald-400">{statusLabel}</span>
        <ChevronDown
          className={`h-3 w-3 text-muted-foreground transition-transform duration-200 ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </motion.button>
    </div>
  );
}
