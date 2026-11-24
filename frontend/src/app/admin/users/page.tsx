'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Users, 
  Search, 
  ShieldCheck, 
  ShieldAlert, 
  RotateCcw, 
  CheckCircle, 
  XCircle, 
  Shield, 
  User as UserIcon,
  Filter,
  Check,
  X,
  Phone,
  Mail,
  Calendar,
  Lock,
  ChevronLeft,
  ChevronRight,
  Bike
} from 'lucide-react';
import { adminService, type AdminUser } from '@/services/admin.service';
import { 
  useAdminToast, 
  SkeletonTable, 
  AdminEmptyState, 
  AdminErrorBanner 
} from '@/components/admin/AdminUI';

const ROLE_TABS = ['ALL', 'USER', 'ADMIN', 'DELIVERY_PARTNER'];

export default function AdminUsersPage() {
  const { showToast } = useAdminToast();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [error, setError] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await adminService.getAllUsers({
        search: searchTerm.trim() || undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
        page,
        limit: 25,
      });

      if (res && res.data) {
        setUsers(res.data);
        if (res.pagination) {
          setTotalPages(res.pagination.pages || 1);
          setTotalUsers(res.pagination.total || res.data.length);
        }
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to fetch user directory.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, roleFilter, page]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Toggle KYC Age Verification
  const handleToggleVerification = async (userId: string, currentStatus: boolean, userName: string) => {
    try {
      setActionLoadingId(userId);
      const newStatus = !currentStatus;
      await adminService.toggleUserVerification(userId, newStatus);

      // Optimistic update
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, isVerified: newStatus } : u))
      );

      showToast(
        newStatus ? 'KYC Verified' : 'KYC Revoked',
        `User ${userName || 'connoisseur'} is now ${newStatus ? 'VERIFIED (Excise Approved)' : 'UNVERIFIED'}.`,
        newStatus ? 'success' : 'info'
      );
    } catch (err: any) {
      showToast('KYC Update Failed', err?.response?.data?.error || 'Could not update verification status.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            <span>Users & AI KYC Directory</span>
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Excise Gate
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            State legal drinking age verification, government photo ID compliance & delivery partner roles.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 text-slate-300 hover:text-white text-xs font-medium transition-all"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          <span>Sync Directory</span>
        </button>
      </div>

      {error && <AdminErrorBanner message={error} onRetry={fetchUsers} />}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Role Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full no-scrollbar">
          {ROLE_TABS.map((role) => {
            const isSelected = roleFilter === role;
            return (
              <button
                key={role}
                onClick={() => {
                  setRoleFilter(role);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950 border border-emerald-500/40'
                    : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:bg-slate-900'
                }`}
              >
                {role === 'ALL' ? 'All Roles' : role.replace('_', ' ')}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full bg-slate-900/80 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <SkeletonTable rows={8} cols={6} />
      ) : users.length === 0 ? (
        <AdminEmptyState
          title="No users match your criteria"
          description="Try clearing your search query or selecting a different role filter."
        />
      ) : (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden shadow-xl backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 pl-6">User & Contact</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Verified Age</th>
                  <th className="py-3.5 px-4">AI Age Verification</th>
                  <th className="py-3.5 px-4">Joined Date</th>
                  <th className="py-3.5 pr-6 text-right">KYC Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => {
                  const initials = u.name
                    ? u.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                        .slice(0, 2)
                    : 'U';

                  return (
                    <tr key={u.id} className="hover:bg-slate-800/40 transition-colors group">
                      
                      {/* Name & Contact */}
                      <td className="py-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-slate-800 to-slate-750 border border-slate-700/60 flex items-center justify-center font-bold text-xs text-slate-200 shrink-0 shadow-inner">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-white text-xs truncate max-w-xs">{u.name || 'DrinkIt User'}</p>
                            <p className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                              <span>{u.email}</span>
                              {u.phone && <span>&bull; {u.phone}</span>}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            u.role === 'ADMIN'
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                              : u.role === 'DELIVERY_PARTNER'
                              ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {u.role === 'ADMIN' && <Shield className="w-3 h-3" />}
                          {u.role === 'DELIVERY_PARTNER' && <Bike className="w-3 h-3" />}
                          <span>{u.role.replace('_', ' ')}</span>
                        </span>
                      </td>

                      {/* Age */}
                      <td className="py-4 px-4 tabular-nums text-slate-300 font-semibold">
                        {u.age ? `${u.age} yrs` : '21+ default'}
                      </td>

                      {/* KYC Status Badge */}
                      <td className="py-4 px-4">
                        {u.isVerified ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                            {u.aadhaarLast4 ? `Aadhaar Verified (XXXX-${u.aadhaarLast4})` : 'Aadhaar Verified (21+)'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                            Pending Aadhaar KYC
                          </span>
                        )}
                      </td>

                      {/* Joined Date */}
                      <td className="py-4 px-4 text-slate-400 text-[11px] tabular-nums">
                        {new Date(u.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      {/* KYC Action Button */}
                      <td className="py-4 pr-6 text-right">
                        <button
                          onClick={() => handleToggleVerification(u.id, u.isVerified, u.name)}
                          disabled={actionLoadingId === u.id}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border shadow-sm ${
                            u.isVerified
                              ? 'bg-slate-800/80 hover:bg-rose-950/40 text-slate-300 hover:text-rose-400 border-slate-700 hover:border-rose-500/40'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500/40 shadow-emerald-950'
                          } disabled:opacity-50`}
                          title={u.isVerified ? 'Click to revoke age verification' : 'Click to approve age verification'}
                        >
                          {actionLoadingId === u.id ? (
                            <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                          ) : u.isVerified ? (
                            <X className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>{u.isVerified ? 'Revoke KYC' : 'Verify Age'}</span>
                        </button>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-900/90 text-xs text-slate-400">
              <span>
                Page {page} of {totalPages} ({totalUsers} total users)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
