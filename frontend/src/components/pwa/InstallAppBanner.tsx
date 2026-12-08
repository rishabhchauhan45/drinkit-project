'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Share, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'drinkit_pwa_install_dismissed';

export default function InstallAppBanner() {
  const [mounted, setMounted] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) return;

    let wasDismissed = false;
    try {
      wasDismissed = localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      wasDismissed = false;
    }
    if (wasDismissed) return;

    setDismissed(false);

    // Detect iOS Safari (no beforeinstallprompt support)
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    if (isIos && isSafari) {
      setShowIosHint(true);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowIosHint(false);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setDismissed(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    setDeferredPrompt(null);
    setShowIosHint(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        handleDismiss();
      } else {
        setDeferredPrompt(null);
      }
    } catch {
      setDeferredPrompt(null);
    }
  };

  if (!mounted || dismissed || (!deferredPrompt && !showIosHint)) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="fixed bottom-16 left-3 md:bottom-12 md:left-3 z-40 max-w-[300px] font-sans"
      >
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xl p-2.5 pl-3 shadow-soft-lg">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 font-black text-sm">
            {showIosHint ? <Smartphone className="h-4 w-4" /> : 'D'}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-foreground truncate">
              Install DrinkIt App
            </p>
            {showIosHint ? (
              <p className="text-[10px] text-muted-foreground leading-tight mt-0.5 flex items-center gap-1">
                Tap <Share className="h-2.5 w-2.5 inline text-emerald-500 shrink-0" /> → Add to Home Screen
              </p>
            ) : (
              <p className="text-[10px] text-muted-foreground truncate">
                12-min express ordering
              </p>
            )}
          </div>

          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950 transition-colors shrink-0"
            >
              <Download className="h-3 w-3" />
              Install
            </button>
          )}

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="rounded-lg p-1 text-muted-foreground hover:bg-slate-100 dark:hover:bg-white/10 hover:text-foreground transition-colors shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
