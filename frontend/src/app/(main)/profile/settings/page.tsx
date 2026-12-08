'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Check,
  KeyRound,
  MapPin,
  Moon,
  ShieldCheck,
  Sliders,
  Sun,
  UserCheck,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/ThemeProvider';
import { useAuth } from '@/hooks/useAuth';

interface SettingsState {
  orderUpdates: boolean;
  deliveryAlerts: boolean;
  promoDrops: boolean;
  compactCards: boolean;
  showEtaPill: boolean;
}

const SETTINGS_STORAGE_KEY = 'drinkit_account_settings';

const DEFAULT_SETTINGS: SettingsState = {
  orderUpdates: true,
  deliveryAlerts: true,
  promoDrops: false,
  compactCards: false,
  showEtaPill: true,
};

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
          checked
            ? 'bg-emerald-500'
            : 'bg-slate-200 dark:bg-white/15'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function ProfileSettingsPage() {
  const { theme, setTheme, mounted } = useTheme();
  const { user } = useAuth();
  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
      }
    } catch {
      // ignore invalid JSON
    }
  }, []);

  const updateSetting = (key: keyof SettingsState) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 1800);
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 max-w-3xl font-sans"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-emerald-500 transition-colors mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Profile
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Account Settings
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Customize your DrinkIt theme, delivery notifications, and account security.
          </p>
        </div>

        {savedToast && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-300">
            <Check className="h-3.5 w-3.5" />
            Preferences saved
          </span>
        )}
      </div>

      {/* Appearance / Theme */}
      <Card className="bg-white dark:bg-[#111827] border-slate-200 dark:border-white/10">
        <CardHeader className="border-b border-slate-200 dark:border-white/10 px-6 py-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            {mounted && theme === 'dark' ? (
              <Moon className="h-4 w-4 text-emerald-500" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            Appearance &amp; Display
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-foreground">Color Theme</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Switch between Obsidian Dark Mode and Crisp Light Mode (synced globally).
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#090D16] p-1 shrink-0">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  !mounted || theme === 'dark'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  mounted && theme === 'light'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-white/10 pt-4 divide-y divide-slate-200/70 dark:divide-white/10">
            <ToggleRow
              label="Show 12-Min Express ETA Badges"
              description="Highlight live quick-commerce dispatch timers on product cards."
              checked={settings.showEtaPill}
              onToggle={() => updateSetting('showEtaPill')}
            />
            <ToggleRow
              label="Compact Catalog Density"
              description="Prefer tighter card spacing when browsing categories."
              checked={settings.compactCards}
              onToggle={() => updateSetting('compactCards')}
            />
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card className="bg-white dark:bg-[#111827] border-slate-200 dark:border-white/10">
        <CardHeader className="border-b border-slate-200 dark:border-white/10 px-6 py-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Bell className="h-4 w-4 text-cyan-500" />
            Order &amp; Delivery Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 divide-y divide-slate-200/70 dark:divide-white/10">
          <ToggleRow
            label="Order Confirmation &amp; Invoice Alerts"
            description="Receive instant receipts and GST invoice links via email."
            checked={settings.orderUpdates}
            onToggle={() => updateSetting('orderUpdates')}
          />
          <ToggleRow
            label="Live Rider &amp; Arrival Updates"
            description="Get notified when your delivery partner is 2 minutes away."
            checked={settings.deliveryAlerts}
            onToggle={() => updateSetting('deliveryAlerts')}
          />
          <ToggleRow
            label="Flash Deals &amp; Weekend Combos"
            description="Occasional alerts on curated discounts and bottle drops."
            checked={settings.promoDrops}
            onToggle={() => updateSetting('promoDrops')}
          />
        </CardContent>
      </Card>

      {/* Security & Quick Links */}
      <Card className="bg-white dark:bg-[#111827] border-slate-200 dark:border-white/10">
        <CardHeader className="border-b border-slate-200 dark:border-white/10 px-6 py-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Sliders className="h-4 w-4 text-amber-500" />
            Security &amp; Account Links
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] p-4">
            <div className="flex items-start gap-3">
              <UserCheck className="h-5 w-5 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {user?.email || 'Account Member'}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {user?.isVerified ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      21+ Excise Verified
                    </span>
                  ) : (
                    'Complete 21+ KYC verification on your profile for alcohol orders.'
                  )}
                </p>
              </div>
            </div>
            <Link href="/profile">
              <Button variant="outline" size="sm" className="rounded-xl">
                View Profile
              </Button>
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <Link href="/forgot-password" className="flex-1">
              <Button
                variant="outline"
                className="w-full justify-center gap-2 rounded-xl h-10"
              >
                <KeyRound className="h-4 w-4 text-amber-500" />
                Reset / Update Password
              </Button>
            </Link>
            <Link href="/profile/addresses" className="flex-1">
              <Button
                variant="outline"
                className="w-full justify-center gap-2 rounded-xl h-10"
              >
                <MapPin className="h-4 w-4 text-emerald-500" />
                Manage Saved Addresses
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
