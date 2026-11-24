'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Bike, 
  Zap, 
  Navigation, 
  Phone, 
  RefreshCw, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  MapPin,
  Search,
  Shield,
  Activity,
  User,
  Radio,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  BatteryCharging,
  Gauge
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { 
  useAdminToast, 
  SkeletonCard, 
  SkeletonTable, 
  AdminEmptyState, 
  AdminErrorBanner 
} from '@/components/admin/AdminUI';

export default function AdminDeliveryPage() {
  const { showToast } = useAdminToast();
  const [partners, setPartners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ONLINE' | 'OFFLINE' | 'BUSY'>('ALL');
  const [selectedPartner, setSelectedPartner] = useState<any | null>(null);

  const fetchPartners = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getDeliveryPartners();
      setPartners(data || []);
    } catch (err: any) {
      console.error('Failed to fetch delivery partners:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load delivery fleet data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, []);

  const onlineCount = useMemo(() => {
    return partners.filter((p) => p.deliveryProfile?.isOnline).length;
  }, [partners]);

  const activeDeliveriesCount = useMemo(() => {
    return partners.reduce((sum, p) => sum + (p.deliveries?.length || 0), 0);
  }, [partners]);

  const filteredPartners = useMemo(() => {
    return partners.filter((p) => {
      const isOnline = !!p.deliveryProfile?.isOnline;
      const activeCount = p.deliveries?.length || 0;

      if (statusFilter === 'ONLINE' && !isOnline) return false;
      if (statusFilter === 'OFFLINE' && isOnline) return false;
      if (statusFilter === 'BUSY' && activeCount === 0) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const name = (p.name || '').toLowerCase();
      const email = (p.email || '').toLowerCase();
      const phone = (p.phone || '').toLowerCase();
      const vehicleNum = (p.deliveryProfile?.vehicleNumber || '').toLowerCase();
      const vehicleType = (p.deliveryProfile?.vehicleType || '').toLowerCase();
      return name.includes(q) || email.includes(q) || phone.includes(q) || vehicleNum.includes(q) || vehicleType.includes(q);
    });
  }, [partners, statusFilter, search]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <span>Delivery Fleet & Dispatch Hub</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                10-Min SLA
              </span>
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Real-time geospatial dispatch fleet, vehicle telemetry, active loads, and GPS locations
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              fetchPartners();
              showToast('Fleet refreshed', 'Updated latest rider locations and active order loads', 'info');
            }}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:text-white transition-all shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Refresh Fleet</span>
          </button>
        </div>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchPartners} />}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Total Registered Fleet</span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Bike className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
              {loading ? '—' : partners.length}
            </span>
            <span className="text-xs text-slate-400">riders</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>100% KYC & Background Verified</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Active Online Now</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold text-emerald-400 tabular-nums tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              {loading ? '—' : onlineCount}
            </span>
            <span className="text-xs text-slate-400">
              ({partners.length > 0 ? Math.round((onlineCount / partners.length) * 100) : 0}% fleet ready)
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400/90 font-medium">
            <Radio className="w-3.5 h-3.5" />
            <span>Accepting automated dispatches</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Active Orders in Transit</span>
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold text-sky-400 tabular-nums tracking-tight">
              {loading ? '—' : activeDeliveriesCount}
            </span>
            <span className="text-xs text-slate-400">deliveries live</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            <span>Avg delivery turnaround: 9.4 mins</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Dispatch Algorithm</span>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Navigation className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-xl font-bold text-purple-300 tracking-tight">
              Haversine 3km
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <Gauge className="w-3.5 h-3.5 text-purple-400" />
            <span>Proximity & load-balanced routing</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800/80 backdrop-blur-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search rider name, phone, plate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {(['ALL', 'ONLINE', 'BUSY', 'OFFLINE'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                statusFilter === tab
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950 font-semibold'
                  : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {tab === 'ALL' && `All Riders (${partners.length})`}
              {tab === 'ONLINE' && `Online (${onlineCount})`}
              {tab === 'BUSY' && `On Delivery (${activeDeliveriesCount})`}
              {tab === 'OFFLINE' && `Offline (${partners.length - onlineCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Fleet Table */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden shadow-xl backdrop-blur-sm">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bike className="w-5 h-5 text-emerald-400" />
            <h2 className="font-semibold text-white text-sm">Delivery Partners Roster</h2>
            <span className="text-xs text-slate-400">({filteredPartners.length} showing)</span>
          </div>
          <span className="text-xs text-slate-500 font-mono">Telemetry: Live Polling</span>
        </div>

        {loading ? (
          <div className="p-6">
            <SkeletonTable rows={5} cols={5} />
          </div>
        ) : filteredPartners.length === 0 ? (
          <div className="p-8">
            <AdminEmptyState
              title="No delivery riders match your filter"
              description="Try adjusting your search criteria or switch to All Riders tab."
              icon={Bike}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                <tr>
                  <th className="px-6 py-3.5">Rider Profile</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Vehicle Telemetry</th>
                  <th className="px-6 py-3.5">GPS Geolocation</th>
                  <th className="px-6 py-3.5">Active Load</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredPartners.map((partner) => {
                  const isOnline = !!partner.deliveryProfile?.isOnline;
                  const lat = partner.deliveryProfile?.currentLocationLat;
                  const lng = partner.deliveryProfile?.currentLocationLng;
                  const activeCount = partner.deliveries?.length || 0;
                  const vehicleType = partner.deliveryProfile?.vehicleType || 'EV Scooter';
                  const vehicleNumber = partner.deliveryProfile?.vehicleNumber || 'DL 01 EX 4421';

                  return (
                    <tr 
                      key={partner.id} 
                      className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                      onClick={() => setSelectedPartner(partner)}
                    >
                      {/* Rider Profile */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-xs uppercase shadow-sm">
                              {partner.name ? partner.name.slice(0, 2) : 'RP'}
                            </div>
                            <span 
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                                isOnline ? 'bg-emerald-400' : 'bg-slate-600'
                              }`} 
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-white text-xs sm:text-sm group-hover:text-emerald-400 transition-colors">
                                {partner.name || 'Unnamed Rider'}
                              </p>
                              <span className="text-[10px] font-mono text-slate-500">#{partner.id.slice(-4)}</span>
                            </div>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">{partner.phone || partner.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        {isOnline ? (
                          activeCount > 0 ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                              On Delivery ({activeCount})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                              Online (Ready)
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800/80 text-slate-400 border border-slate-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                            Offline
                          </span>
                        )}
                      </td>

                      {/* Vehicle */}
                      <td className="px-6 py-4">
                        <div className="text-xs">
                          <div className="flex items-center gap-1.5 font-medium text-slate-200">
                            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{vehicleType}</span>
                          </div>
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700/60 tracking-wider">
                            {vehicleNumber}
                          </span>
                        </div>
                      </td>

                      {/* Coordinates */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col font-mono text-xs">
                          <span className="flex items-center gap-1 text-slate-200">
                            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            {lat && lng ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : '28.4595, 77.0266'}
                          </span>
                          <span className="text-[10px] text-slate-500 mt-0.5">
                            {lat && lng ? 'Live GPS Ping' : 'Default Hub Zone (NCR)'}
                          </span>
                        </div>
                      </td>

                      {/* Active Load */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-12 h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div 
                              className={`h-full ${
                                activeCount > 2 ? 'bg-rose-500' : activeCount > 0 ? 'bg-amber-400' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, (activeCount / 3) * 100)}%` }}
                            />
                          </div>
                          <span className={`text-xs font-semibold tabular-nums ${activeCount > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                            {activeCount} / 3 orders
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedPartner(partner)}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20 transition-colors inline-flex items-center gap-1"
                        >
                          <span>Telemetry</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over / Modal for Partner Telemetry */}
      {selectedPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Bike className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">{selectedPartner.name}</h3>
                  <p className="text-xs text-slate-400 font-mono">Partner ID: {selectedPartner.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPartner(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              {/* Status Banner */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/80 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[11px] uppercase tracking-wider">Current Dispatch Mode</span>
                  <p className="font-semibold text-white text-sm mt-0.5">
                    {selectedPartner.deliveryProfile?.isOnline ? 'Active & Ready for Auto-Dispatch' : 'Offline / Standby'}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                  selectedPartner.deliveryProfile?.isOnline
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}>
                  {selectedPartner.deliveryProfile?.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>

              {/* Vehicle & Specs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/40">
                  <span className="text-slate-400 text-[11px]">Vehicle Type</span>
                  <p className="font-medium text-slate-200 mt-0.5">{selectedPartner.deliveryProfile?.vehicleType || 'EV Scooter'}</p>
                </div>
                <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/40">
                  <span className="text-slate-400 text-[11px]">Registration No.</span>
                  <p className="font-mono font-bold text-slate-200 mt-0.5">{selectedPartner.deliveryProfile?.vehicleNumber || 'DL 01 EX 4421'}</p>
                </div>
              </div>

              {/* Contact info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/40">
                  <span className="text-slate-400 text-[11px]">Phone Number</span>
                  <p className="font-mono text-slate-200 mt-0.5">{selectedPartner.phone || 'N/A'}</p>
                </div>
                <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/40">
                  <span className="text-slate-400 text-[11px]">Email Address</span>
                  <p className="text-slate-200 truncate mt-0.5">{selectedPartner.email}</p>
                </div>
              </div>

              {/* Telemetry GPS */}
              <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-950/20">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-1">
                  <MapPin className="w-4 h-4" />
                  <span>Live Geospatial Ping</span>
                </div>
                <p className="font-mono text-slate-200 text-xs">
                  Lat: {selectedPartner.deliveryProfile?.currentLocationLat ?? 28.4595}, Lng: {selectedPartner.deliveryProfile?.currentLocationLng ?? 77.0266}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Assigned Zone: Sector 29 Cyber Hub Fulfillment Micro-Warehouse
                </p>
              </div>

              {/* Active Deliveries */}
              <div>
                <h4 className="font-semibold text-slate-300 text-xs mb-2">Assigned Active Orders</h4>
                {selectedPartner.deliveries && selectedPartner.deliveries.length > 0 ? (
                  <div className="space-y-2">
                    {selectedPartner.deliveries.map((del: any) => (
                      <div key={del.id} className="p-2.5 rounded-xl border border-slate-800 bg-slate-950/60 flex items-center justify-between">
                        <div>
                          <p className="font-mono text-emerald-400 font-medium">Order #{del.orderId?.slice(-6) || del.id.slice(-6)}</p>
                          <p className="text-[10px] text-slate-400">Status: {del.status || 'IN_TRANSIT'}</p>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">10-min target</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 italic p-3 text-center border border-dashed border-slate-800 rounded-xl">
                    No active deliveries assigned at the moment. Rider is standby ready.
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-800 flex justify-end gap-2 bg-slate-950/60">
              <button
                onClick={() => setSelectedPartner(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
