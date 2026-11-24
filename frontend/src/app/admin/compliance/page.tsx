'use client';

import { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Clock, 
  Calendar, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  RotateCcw, 
  Building2, 
  CalendarOff,
  ToggleLeft,
  ToggleRight,
  Info
} from 'lucide-react';
import { adminService, type StatePolicy, type DryDay } from '@/services/admin.service';
import { 
  useAdminToast, 
  SkeletonTable, 
  AdminEmptyState, 
  AdminErrorBanner 
} from '@/components/admin/AdminUI';

export default function AdminCompliancePage() {
  const { showToast } = useAdminToast();

  const [activeTab, setActiveTab] = useState<'policies' | 'dry-days'>('policies');
  const [policies, setPolicies] = useState<StatePolicy[]>([]);
  const [dryDays, setDryDays] = useState<DryDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // New Dry Day Form
  const [newDryDate, setNewDryDate] = useState('');
  const [newDryReason, setNewDryReason] = useState('');
  const [newDryState, setNewDryState] = useState('');
  const [submittingDryDay, setSubmittingDryDay] = useState(false);
  const [error, setError] = useState('');

  const fetchComplianceData = async () => {
    try {
      setLoading(true);
      setError('');
      const [policiesData, dryDaysData] = await Promise.all([
        adminService.getStatePolicies(),
        adminService.getDryDays(),
      ]);
      setPolicies(policiesData || []);
      setDryDays(dryDaysData || []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to fetch excise compliance configuration.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplianceData();
  }, []);

  // Toggle State Delivery Allowed
  const handleToggleDelivery = async (policy: StatePolicy) => {
    try {
      setUpdatingId(policy.id);
      const updatedAllowed = !policy.isDeliveryAllowed;
      await adminService.updateStatePolicy(policy.id, { isDeliveryAllowed: updatedAllowed });

      setPolicies((prev) =>
        prev.map((p) => (p.id === policy.id ? { ...p, isDeliveryAllowed: updatedAllowed } : p))
      );

      showToast(
        'Policy Updated',
        `Alcohol delivery in ${policy.stateName} is now ${updatedAllowed ? 'PERMITTED' : 'PROHIBITED'}.`,
        'success'
      );
    } catch (err: any) {
      showToast('Policy Update Failed', err?.response?.data?.error || 'Could not update policy.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  // Create Dry Day
  const handleCreateDryDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDryDate || !newDryReason.trim()) {
      showToast('Validation Error', 'Date and Reason are required for Dry Days.', 'error');
      return;
    }

    try {
      setSubmittingDryDay(true);
      const created = await adminService.createDryDay({
        date: newDryDate,
        reason: newDryReason.trim(),
        stateCode: newDryState ? newDryState.toUpperCase() : null,
      });

      setDryDays((prev) => [...prev, created]);
      setNewDryDate('');
      setNewDryReason('');
      setNewDryState('');
      showToast('Dry Day Scheduled', `Added official dry day: ${newDryReason}`, 'success');
    } catch (err: any) {
      showToast('Create Failed', err?.response?.data?.error || 'Could not schedule dry day.', 'error');
    } finally {
      setSubmittingDryDay(false);
    }
  };

  // Delete Dry Day
  const handleDeleteDryDay = async (id: string, reason: string) => {
    if (confirm(`Remove '${reason}' from official Dry Days?`)) {
      try {
        await adminService.deleteDryDay(id);
        setDryDays((prev) => prev.filter((d) => d.id !== id));
        showToast('Dry Day Removed', `Removed ${reason} from excise schedule.`, 'info');
      } catch (err: any) {
        showToast('Delete Failed', err?.response?.data?.error || 'Could not delete dry day.', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            <span>State Excise & Compliance Engine</span>
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Excise Regulated
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Configure state alcohol sales policies, legal drinking ages, 10:00–22:00 IST windows, and dry day calendar blocks.
          </p>
        </div>

        <button
          onClick={fetchComplianceData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 text-slate-300 hover:text-white text-xs font-medium transition-all"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          <span>Sync Excise DB</span>
        </button>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchComplianceData} />}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('policies')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'policies'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950 border border-emerald-500/40'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:bg-slate-900'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>State Excise Policies ({policies.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('dry-days')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'dry-days'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950 border border-emerald-500/40'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:bg-slate-900'
          }`}
        >
          <CalendarOff className="w-4 h-4" />
          <span>Dry Days Calendar ({dryDays.length})</span>
        </button>
      </div>

      {/* TAB 1: State Policies Table */}
      {activeTab === 'policies' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 flex items-start gap-3">
            <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">Excise Engine Rules: </span>
              <span>All 7 seeded states are configured with </span>
              <span className="font-mono text-emerald-400">10:00 – 22:00 IST</span>
              <span> operating hours and active delivery permission. Any unlisted state automatically inherits the universal default policy (Age 21+, Delivery Allowed).</span>
            </div>
          </div>

          {loading ? (
            <SkeletonTable rows={7} cols={5} />
          ) : (
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden shadow-xl backdrop-blur-xl">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 pl-6">State Name & Code</th>
                    <th className="py-3.5 px-4">Min Legal Age</th>
                    <th className="py-3.5 px-4">Operating Hours (IST)</th>
                    <th className="py-3.5 px-4">Excise Delivery Allowed</th>
                    <th className="py-3.5 pr-6 text-right">Quick Toggle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {policies.map((p) => {
                    const isAllowed = p.isDeliveryAllowed;
                    return (
                      <tr key={p.id} className="hover:bg-slate-800/40 transition-colors">
                        
                        {/* State & Code */}
                        <td className="py-4 pl-6">
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400 font-mono text-xs">
                              {p.stateCode}
                            </span>
                            <div>
                              <p className="font-bold text-white text-xs">{p.stateName}</p>
                              <p className="text-[10px] text-slate-400 font-mono">Code: {p.stateCode}</p>
                            </div>
                          </div>
                        </td>

                        {/* Min Age */}
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border tabular-nums ${
                              p.minDrinkingAge === 25
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                : p.minDrinkingAge === 18
                                ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            }`}
                          >
                            {p.minDrinkingAge}+ years
                          </span>
                        </td>

                        {/* Hours */}
                        <td className="py-4 px-4 font-mono text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {p.openHour.toString().padStart(2, '0')}:00 – {p.closeHour.toString().padStart(2, '0')}:00 IST
                            </span>
                          </div>
                        </td>

                        {/* Status Badge */}
                        <td className="py-4 px-4">
                          {isAllowed ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Delivery Allowed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                              <XCircle className="w-3.5 h-3.5" />
                              Delivery Blocked
                            </span>
                          )}
                        </td>

                        {/* Toggle Action */}
                        <td className="py-4 pr-6 text-right">
                          <button
                            onClick={() => handleToggleDelivery(p)}
                            disabled={updatingId === p.id}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                              isAllowed
                                ? 'bg-slate-800 text-slate-300 hover:text-rose-400 hover:bg-rose-950/40 border-slate-700'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500/40 shadow-sm shadow-emerald-950'
                            }`}
                          >
                            {updatingId === p.id ? (
                              <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                            ) : isAllowed ? (
                              <ToggleRight className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <ToggleLeft className="w-4 h-4 text-slate-400" />
                            )}
                            <span>{isAllowed ? 'Block State' : 'Enable Delivery'}</span>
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
      )}

      {/* TAB 2: Dry Days Calendar */}
      {activeTab === 'dry-days' && (
        <div className="space-y-6">
          
          {/* Add Dry Day Inline Form */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl backdrop-blur-xl">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>Schedule Official Dry Day Block</span>
            </h3>

            <form onSubmit={handleCreateDryDay} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={newDryDate}
                  onChange={(e) => setNewDryDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">State / Scope</label>
                <select
                  value={newDryState}
                  onChange={(e) => setNewDryState(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="">Nationwide (All India)</option>
                  {policies.map((p) => (
                    <option key={p.stateCode} value={p.stateCode}>
                      {p.stateName} ({p.stateCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Reason / Festival *</label>
                  <input
                    type="text"
                    required
                    value={newDryReason}
                    onChange={(e) => setNewDryReason(e.target.value)}
                    placeholder="e.g. Gandhi Jayanti, State Election Day"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingDryDay}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all shadow-md shadow-emerald-950 shrink-0 disabled:opacity-50"
                >
                  {submittingDryDay ? 'Adding...' : 'Schedule Day'}
                </button>
              </div>
            </form>
          </div>

          {/* Dry Days Table */}
          {dryDays.length === 0 ? (
            <AdminEmptyState
              title="No upcoming dry days scheduled"
              description="Alcohol deliveries proceed without holiday restrictions."
            />
          ) : (
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden shadow-xl backdrop-blur-xl">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 pl-6">Holiday Date</th>
                    <th className="py-3.5 px-4">Scope</th>
                    <th className="py-3.5 px-4">Excise Reason</th>
                    <th className="py-3.5 pr-6 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {dryDays.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-4 pl-6 font-semibold text-white">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-emerald-400" />
                          <span>
                            {new Date(d.date).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            d.stateCode
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          }`}
                        >
                          {d.stateCode ? `State: ${d.stateCode}` : 'Nationwide (India)'}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-medium text-slate-200">
                        {d.reason}
                      </td>
                      <td className="py-4 pr-6 text-right">
                        <button
                          onClick={() => handleDeleteDryDay(d.id, d.reason)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                          title="Remove dry day"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
