'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { UserActionsMenu } from '@/components/admin/UserActionsMenu';
import { Skeleton } from '@/components/ui/skeleton';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  buildCredits: string;
  createdAt: string;
  plan?: { name: string };
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getInitialsBg(name: string) {
  const colors = [
    'bg-violet-100 text-violet-700',
    'bg-amber-100 text-amber-700',
    'bg-emerald-100 text-emerald-700',
    'bg-sky-100 text-sky-700',
    'bg-rose-100 text-rose-700',
  ];
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
}

function StatusDot({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: 'bg-emerald-500',
    suspended: 'bg-rose-500',
  };
  const label: Record<string, string> = {
    active: 'Active',
    suspended: 'Suspended',
  };
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-1.5 h-1.5 rounded-full ${map[status] ?? 'bg-slate-300'}`} />
      <span className="text-xs font-semibold text-slate-600">{label[status] ?? status}</span>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const isAdmin = role === 'admin';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tighter ${
        isAdmin ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-600'
      }`}
    >
      {role}
    </span>
  );
}

export default function AdminUsersPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const perPage = 10;
  const token = (session as any)?.user?.accessToken;
  const currentAdminId = (session as any)?.user?.id as number | undefined;

  const fetchUsers = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        perPage: String(perPage),
        ...(search && { search }),
        ...(roleFilter && { role: roleFilter }),
        ...(statusFilter && { status: statusFilter }),
      });
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users?${params}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      setUsers(data.data ?? []);
      setTotal(data.meta?.total ?? 0);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, search, roleFilter, statusFilter, token]);

  const handleImpersonate = async (userId: number) => {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users/${userId}/impersonate`,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json();
    if (data.data?.token) router.push('/dashboard');
  };

  const handleSuspend = async (userId: number) => {
    await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users/${userId}/suspend`,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` } }
    );
    fetchUsers();
  };

  const totalPages = Math.ceil(total / perPage);
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setRoleFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setSearch(searchInput);
      setPage(1);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-2 font-mono">
            <span>ADMIN</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary">USERS</span>
          </nav>
          <h2 className="text-4xl font-black text-on-background tracking-tight">Users</h2>
          <p className="text-slate-500 mt-2 max-w-xl">
            Manage your organization&apos;s members, control their roles and monitor build credit usage across all projects.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-5 py-2.5 rounded-xl text-slate-700 bg-surface-container-highest font-semibold text-sm hover:bg-surface-container-high transition-all flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">file_download</span>
            Export CSV
          </button>
          <button
            onClick={() => router.push('/admin/users/new')}
            className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[20px]">person_add</span>
            Add user
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-container-lowest rounded-2xl p-4 mb-6 shadow-sm flex flex-wrap items-center gap-4">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
          <input
            className="w-[280px] pl-10 pr-4 py-2 bg-surface-container-low border-none rounded-xl text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
            placeholder="Search by name or email..."
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
        </div>
        <select
          className="px-4 py-2 bg-surface-container-low border-none rounded-xl text-sm font-medium text-slate-600 focus:ring-2 focus:ring-primary/20 min-w-[140px] outline-none"
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Roles</option>
          <option value="admin">Administrator</option>
          <option value="user">User</option>
        </select>
        <select
          className="px-4 py-2 bg-surface-container-low border-none rounded-xl text-sm font-medium text-slate-600 focus:ring-2 focus:ring-primary/20 min-w-[140px] outline-none"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <button
          onClick={clearFilters}
          className="ml-auto text-slate-500 hover:text-primary flex items-center gap-1 text-sm font-bold px-3 py-2 rounded-lg hover:bg-slate-50 transition-all"
        >
          <span className="material-symbols-outlined text-[20px]">filter_list</span>
          Clear Filters
        </button>
      </div>

      {/* Users Table */}
      <div className="bg-surface-container-lowest rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50">
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">User</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Role</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Status</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Plan</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono text-right">Credits</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Joined</th>
              <th className="px-6 py-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td className="px-6 py-4" colSpan={7}>
                    <Skeleton className="h-10 w-full rounded-xl" />
                  </td>
                </tr>
              ))
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-16 text-center text-slate-400 text-sm">
                  No users found.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${getInitialsBg(user.name)}`}>
                        {getInitials(user.name)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <RoleBadge role={user.role} />
                  </td>
                  <td className="px-6 py-4">
                    <StatusDot status={user.status} />
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium text-slate-600">{user.plan?.name ?? 'None'}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {Number(user.buildCredits).toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-[11px] text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="opacity-0 group-hover:opacity-100 transition-all">
                      {currentAdminId !== undefined && user.id === currentAdminId ? (
                        <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">You</span>
                      ) : (
                        <UserActionsMenu
                          userId={user.id}
                          status={user.status}
                          onEdit={() => router.push(`/admin/users/${user.id}`)}
                          onSuspend={() => handleSuspend(user.id)}
                          onImpersonate={() => handleImpersonate(user.id)}
                          onAdjustCredits={() => router.push(`/admin/users/${user.id}`)}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="px-6 py-4 bg-slate-50/50 flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">
            Showing <span className="text-slate-900">{from}</span> to{' '}
            <span className="text-slate-900">{to}</span> of{' '}
            <span className="text-slate-900">{total}</span> users
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-400 bg-white hover:bg-slate-50 transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <div className="flex items-center gap-1">
              {(() => {
                const delta = 2;
                const pages: (number | 'ellipsis')[] = [];
                const left = Math.max(2, page - delta);
                const right = Math.min(totalPages - 1, page + delta);

                pages.push(1);
                if (left > 2) pages.push('ellipsis');
                for (let i = left; i <= right; i++) pages.push(i);
                if (right < totalPages - 1) pages.push('ellipsis');
                if (totalPages > 1) pages.push(totalPages);

                return pages.map((p, idx) =>
                  p === 'ellipsis' ? (
                    <span key={`ellipsis-${idx}`} className="text-slate-400 px-1">...</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${
                        page === p ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-200/50'
                      }`}
                    >
                      {p}
                    </button>
                  )
                );
              })()}
            </div>
            <button
              disabled={page === totalPages || totalPages === 0}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* User Ecosystem Health — Not available until Sprint 6 */}
      <div className="mt-12">
        <h3 className="text-lg font-bold text-on-background mb-6">User Ecosystem Health</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* New Registrations */}
          <div className="bg-surface-container-highest/40 p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="material-symbols-outlined text-violet-600 bg-white p-2 rounded-xl shadow-sm">trending_up</span>
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">Not available — Sprint 6</span>
            </div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">New Registrations</p>
            <p className="text-3xl font-black text-slate-300 mt-1">—</p>
            <p className="text-[11px] text-slate-400 mt-2">Analytics available in Sprint 6</p>
          </div>
          {/* Avg Credit Consumption */}
          <div className="bg-surface-container-highest/40 p-6 rounded-2xl relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <span className="material-symbols-outlined text-amber-600 bg-white p-2 rounded-xl shadow-sm">token</span>
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">Not available — Sprint 4</span>
              </div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Avg. Credit Consumption</p>
              <p className="text-3xl font-black text-slate-300 mt-1">—</p>
              <p className="text-[11px] text-slate-400 mt-2">Credits per user/mo</p>
            </div>
          </div>
          {/* Enterprise Retention */}
          <div className="bg-surface-container-highest/40 p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="material-symbols-outlined text-violet-600 bg-white p-2 rounded-xl shadow-sm">workspace_premium</span>
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">Not available — Sprint 6</span>
            </div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Enterprise Retention</p>
            <p className="text-3xl font-black text-slate-300 mt-1">—</p>
            <p className="text-[11px] text-slate-400 mt-2">Analytics available in Sprint 6</p>
          </div>
        </div>
      </div>
    </div>
  );
}
