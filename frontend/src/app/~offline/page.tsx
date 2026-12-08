'use client';

import Link from 'next/link';
import { RefreshCw, Home, WifiOff, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070d16] px-4 py-12 font-sans">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-8 text-center shadow-soft-lg">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 text-emerald-500">
          <WifiOff className="h-8 w-8" />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 mb-4">
          <Zap className="h-3 w-3" />
          Connection Lost
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-foreground mb-2">
          You&apos;re offline right now
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-7">
          DrinkIt needs an active internet connection to fetch live chilled stock, prices, and 12-min delivery availability.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={() => window.location.reload()}
            className="flex-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold h-11 gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
          <Link href="/" className="flex-1">
            <Button
              variant="outline"
              className="w-full rounded-xl h-11 gap-2"
            >
              <Home className="h-4 w-4" />
              Go to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
