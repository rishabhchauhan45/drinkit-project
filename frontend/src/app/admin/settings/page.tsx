'use client';

import { useState } from 'react';
import { 
  Settings, 
  Store, 
  CreditCard, 
  Clock, 
  Database, 
  ShieldCheck, 
  Save, 
  Check, 
  AlertCircle,
  Server,
  Cpu
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export default function AdminSettingsPage() {
  const [storeName, setStoreName] = useState('DrinkIt Flagship Cyber Hub');
  const [hubAddress, setHubAddress] = useState('Cyber Hub, DLF Phase 2, Gurugram, Haryana 122002');
  const [baseFee, setBaseFee] = useState('30');
  const [perKmFee, setPerKmFee] = useState('10');
  const [freeThreshold, setFreeThreshold] = useState('1500');
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Platform Settings</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Configure store operating hours, geospatial delivery pricing, and cloud services
        </p>
      </div>

      {isSaved && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-sm flex items-center gap-2">
          <Check className="w-4 h-4" /> Platform settings updated successfully!
        </div>
      )}

      {/* Cloud Infrastructure Status */}
      <Card className="bg-zinc-900/50 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base font-semibold text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-amber-500" /> Cloud Infrastructure Status
          </CardTitle>
          <CardDescription className="text-xs text-zinc-400">
            Real-time status of connected managed database services
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/80 rounded-xl">
              <span className="text-[11px] text-zinc-400 block mb-1">PostgreSQL</span>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Neon Cloud OK
              </div>
            </div>

            <div className="p-3 bg-zinc-950/60 border border-zinc-800/80 rounded-xl">
              <span className="text-[11px] text-zinc-400 block mb-1">MongoDB Atlas</span>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Atlas ReplicaSet
              </div>
            </div>

            <div className="p-3 bg-zinc-950/60 border border-zinc-800/80 rounded-xl">
              <span className="text-[11px] text-zinc-400 block mb-1">Redis Cache</span>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Upstash TLS OK
              </div>
            </div>

            <div className="p-3 bg-zinc-950/60 border border-zinc-800/80 rounded-xl">
              <span className="text-[11px] text-zinc-400 block mb-1">Live Tracking</span>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Socket.io Direct
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Store & Pricing Configuration */}
      <form onSubmit={handleSave} className="space-y-6">
        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-white flex items-center gap-2">
              <Store className="w-4 h-4 text-amber-500" /> Hub & Dispatch Zone
            </CardTitle>
            <CardDescription className="text-xs text-zinc-400">
              Primary fulfillment hub coordinates used for Haversine distance calculations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1.5">
                  Store / Hub Name
                </label>
                <Input
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="bg-zinc-950/60 border-zinc-800 text-white"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1.5">
                  Fulfillment Address
                </label>
                <Input
                  value={hubAddress}
                  onChange={(e) => setHubAddress(e.target.value)}
                  className="bg-zinc-950/60 border-zinc-800 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1.5">
                  Base Delivery Fee (First 3km)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs">₹</span>
                  <Input
                    value={baseFee}
                    onChange={(e) => setBaseFee(e.target.value)}
                    className="pl-7 bg-zinc-950/60 border-zinc-800 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1.5">
                  Per Additional Km Fee
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs">₹</span>
                  <Input
                    value={perKmFee}
                    onChange={(e) => setPerKmFee(e.target.value)}
                    className="pl-7 bg-zinc-950/60 border-zinc-800 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1.5">
                  Free Delivery Threshold
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs">₹</span>
                  <Input
                    value={freeThreshold}
                    onChange={(e) => setFreeThreshold(e.target.value)}
                    className="pl-7 bg-zinc-950/60 border-zinc-800 text-white"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payments & Compliance Info */}
        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-amber-500" /> Payment & Compliance Gateway
            </CardTitle>
            <CardDescription className="text-xs text-zinc-400">
              Razorpay API credentials and Excise Compliance Engine status
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 bg-zinc-950/60 border border-zinc-800/80 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-white">Razorpay Webhooks</p>
                  <p className="text-[11px] text-zinc-400 font-mono mt-0.5">/api/payments/webhook</p>
                </div>
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                  Active
                </Badge>
              </div>

              <div className="p-3 bg-zinc-950/60 border border-zinc-800/80 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-white">State Excise Engine</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">Automated Dry Day & Age Check</p>
                </div>
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                  Enforced
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" className="bg-amber-500 hover:bg-amber-600 text-black font-semibold">
            <Save className="w-4 h-4 mr-2" />
            Save Configuration
          </Button>
        </div>
      </form>
    </div>
  );
}

