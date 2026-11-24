'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  ClipboardList, 
  Search, 
  RefreshCw, 
  Clock, 
  User, 
  ChevronLeft, 
  ChevronRight, 
  ShieldCheck, 
  Package, 
  Truck,
  Activity,
  FileCode,
  Copy,
  Check,
  Shield,
  Layers,
  Sparkles,
  Filter,
  Eye
} from 'lucide-react';
import { adminService, type AuditLog } from '@/services/admin.service';
import { 
  useAdminToast, 
  SkeletonTable, 
  AdminEmptyState, 
  AdminErrorBanner 
} from '@/components/admin/AdminUI';

export default function AdminAuditLogsPage() {
  const { showToast } = useAdminToast();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedAction, setSelectedAction] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Selected Log for detail modal
  const [activeLog, setActiveLog] = useState<AuditLog | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: any = { page, limit: 15 };
      if (search.trim()) params.search = search.trim();
      else if (selectedAction !== 'ALL') params.search = selectedAction;

      const res = await adminService.getAuditLogs(params);
      setLogs(res.data || []);
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages || 1);
        setTotalCount(res.pagination.total || 0);
      }
    } catch (err: any) {
      console.error('Failed to load audit logs:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to retrieve immutable audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, selectedAction]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleCopyJson = () => {
    if (!activeLog) return;
    navigator.clipboard.writeText(JSON.stringify(activeLog.details, null, 2));
    setCopied(true);
    showToast('Copied to Clipboard', 'Raw JSON event payload copied', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const getActionBadge = (action: string) => {
    const act = (action || '').toUpperCase();
    if (act.includes('INVENTORY') || act.includes('STOCK')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
          <Package className="h-3 w-3" />
          {action}
        </span>
      );
    }
    if (act.includes('EXCISE') || act.includes('DRY_DAY') || act.includes('POLICY')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <ShieldCheck className="h-3 w-3" />
          {action}
        </span>
      );
    }
    if (act.includes('ORDER')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
          <Activity className="h-3 w-3" />
          {action}
        </span>
      );
    }
    if (act.includes('DELIVERY') || act.includes('RIDER')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <Truck className="h-3 w-3" />
          {action}
        </span>
      );
    }
    if (act.includes('USER') || act.includes('KYC') || act.includes('AUTH')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold font-mono bg-rose-500/10 text-rose-400 border border-rose-500/20">
          <Shield className="h-3 w-3" />
          {action}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold font-mono bg-slate-800 text-slate-300 border border-slate-700">
        <Layers className="h-3 w-3 text-slate-400" />
        {action}
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Detail Modal for Event Payload */}
      {activeLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                  <FileCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm font-mono">
                    Audit Event #{activeLog.id.slice(-8)}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Recorded at {new Date(activeLog.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveLog(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              {/* Event Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-800 bg-slate-950/70">
                <div>
                  <span className="text-[11px] text-slate-400 uppercase tracking-wider">Action Name</span>
                  <div className="mt-1">{getActionBadge(activeLog.action)}</div>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 uppercase tracking-wider">Actor ID</span>
                  <p className="font-mono text-slate-200 mt-1 font-semibold">{activeLog.userId}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-[11px] text-slate-400 uppercase tracking-wider">Log ID</span>
                  <p className="font-mono text-slate-400 mt-0.5 text-[11px]">{activeLog.id}</p>
                </div>
              </div>

              {/* Payload JSON View */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Payload Data (JSON Schema)</span>
                  </span>
                  <button
                    onClick={handleCopyJson}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-mono text-emerald-400 overflow-x-auto max-h-72 leading-relaxed selection:bg-emerald-900 selection:text-white">
                  {JSON.stringify(activeLog.details, null, 2)}
                </pre>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-800 flex justify-end gap-2 bg-slate-950/60">
              <button
                onClick={() => setActiveLog(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <span>Platform Audit Trail & Security Logs</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
                Immutable
              </span>
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Tamper-proof administrative event log: order status changes, stock adjustments, and excise policy updates
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              fetchLogs();
              showToast('Audit trail refreshed', 'Fetched latest administrative events', 'info');
            }}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:text-white transition-all shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />
            <span>Refresh Logs</span>
          </button>
        </div>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchLogs} />}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Total Recorded Events</span>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <ClipboardList className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
              {loading ? '—' : totalCount}
            </span>
            <span className="text-xs text-slate-400">events</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Append-only compliance log</p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Inventory Adjustments</span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold text-blue-400 tabular-nums tracking-tight">
              {loading ? '—' : logs.filter(l => l.action.includes('INVENTORY') || l.action.includes('STOCK')).length}
            </span>
            <span className="text-xs text-slate-400">on this page</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Stock restocks & edits</p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Excise & Dry Days</span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold text-amber-400 tabular-nums tracking-tight">
              {loading ? '—' : logs.filter(l => l.action.includes('EXCISE') || l.action.includes('DRY_DAY')).length}
            </span>
            <span className="text-xs text-slate-400">on this page</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Legal hours & policy enforcement</p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Order State Machine</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold text-emerald-400 tabular-nums tracking-tight">
              {loading ? '—' : logs.filter(l => l.action.includes('ORDER')).length}
            </span>
            <span className="text-xs text-slate-400">on this page</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Status transitions & dispatches</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800/80 backdrop-blur-sm">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search action, actor ID, or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500/50 transition-colors"
          />
        </form>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {['ALL', 'INVENTORY', 'EXCISE', 'ORDER', 'USER'].map((filter) => (
            <button
              key={filter}
              onClick={() => {
                setSelectedAction(filter);
                setSearch('');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                selectedAction === filter
                  ? 'bg-purple-600 text-white shadow-sm shadow-purple-950 font-semibold'
                  : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden shadow-xl backdrop-blur-sm">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-purple-400" />
            <h2 className="font-semibold text-white text-sm">Logged Events Trail</h2>
            <span className="text-xs text-slate-400">({totalCount} total)</span>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            Page {page} of {totalPages}
          </span>
        </div>

        {loading ? (
          <div className="p-6">
            <SkeletonTable rows={8} cols={5} />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8">
            <AdminEmptyState
              title="No audit events found"
              description="No administrative actions or events match your current filter criteria."
              icon={ClipboardList}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                <tr>
                  <th className="px-6 py-3.5">Timestamp (IST)</th>
                  <th className="px-6 py-3.5">Action Executed</th>
                  <th className="px-6 py-3.5">Actor</th>
                  <th className="px-6 py-3.5">Payload Summary</th>
                  <th className="px-6 py-3.5 text-right">Inspection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {logs.map((log) => {
                  const formattedDate = new Date(log.createdAt).toLocaleString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                  });

                  const detailSnippet = JSON.stringify(log.details || {});
                  const truncatedDetail = detailSnippet.length > 55 
                    ? detailSnippet.slice(0, 55) + '...' 
                    : detailSnippet;

                  return (
                    <tr 
                      key={log.id} 
                      className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                      onClick={() => setActiveLog(log)}
                    >
                      {/* Timestamp */}
                      <td className="px-6 py-3.5 whitespace-nowrap text-xs font-mono text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>{formattedDate}</span>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="px-6 py-3.5">
                        {getActionBadge(log.action)}
                      </td>

                      {/* Actor */}
                      <td className="px-6 py-3.5 text-xs font-mono">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-slate-300">
                            <User className="w-3 h-3" />
                          </div>
                          <span className="text-slate-300 font-semibold">
                            {log.userId ? log.userId.slice(-6).toUpperCase() : 'SYSTEM'}
                          </span>
                        </div>
                      </td>

                      {/* Payload Summary */}
                      <td className="px-6 py-3.5 text-xs font-mono text-slate-400 max-w-xs truncate">
                        {truncatedDetail}
                      </td>

                      {/* Inspection button */}
                      <td className="px-6 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setActiveLog(log)}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 border border-purple-500/20 transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800/80 bg-slate-950/40">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors border border-slate-700/60"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs text-slate-400 font-mono">
              Page {page} of {totalPages} ({totalCount} total)
            </span>

            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors border border-slate-700/60"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
