'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import SubscriptionTable from '@/components/admin/billing/SubscriptionTable';

interface Subscription {
  id: number;
  status: string;
  gateway: string | null;
  amount: string;
  startsAt: string | null;
  endsAt: string | null;
  adminNotes: string | null;
  user: { id: number; name: string; email: string };
  plan: { name: string; billingPeriod: string } | null;
}

const PER_PAGE = 20;

export default function AdminSubscriptionsPage() {
  const { data: session } = useSession();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [mrr, setMrr] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [gatewayFilter, setGatewayFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const token = (session as any)?.user?.accessToken;

  const fetchSubscriptions = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), perPage: String(PER_PAGE) });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (gatewayFilter) params.set('gateway', gatewayFilter);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/subscriptions?${params}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = await res.json();
      const rows: Subscription[] = data.data ?? [];
      setSubscriptions(rows);
      setTotal(data.total ?? 0);
      const active = rows.filter((s) => s.status === 'active');
      setActiveCount(active.length);
      setMrr(active.reduce((sum, s) => sum + parseFloat(s.amount), 0));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, gatewayFilter, token]);

  useEffect(() => { fetchSubscriptions(); }, [fetchSubscriptions]);

  const handleExtend = async (id: number, endsAt: string) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/subscriptions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ endsAt }),
    });
    fetchSubscriptions();
  };

  const handleCancel = async (id: number) => {
    if (!confirm('Cancel this subscription?')) return;
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/subscriptions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchSubscriptions();
  };

  const handleSaveNote = async (id: number, note: string) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/subscriptions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ adminNotes: note }),
    });
    fetchSubscriptions();
  };

  const handleExport = () => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    if (gatewayFilter) params.set('gateway', gatewayFilter);
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/subscriptions/export?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.blob())
      .then((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `subscriptions-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      });
  };

  const totalPages = Math.ceil(total / PER_PAGE);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-10 flex justify-between items-end">
        <div>
          <span className="font-mono text-xs text-[#630ed4] font-bold tracking-widest uppercase mb-2 block">
            Management Module 1.3.5
          </span>
          <h2 className="text-4xl font-bold tracking-tight text-[#151c27]">Active Subscriptions</h2>
          <p className="text-[#4a4455] mt-2 max-w-xl">
            Monitor, extend, and manage global recurring revenue cycles across all integrated payment gateways.
          </p>
        </div>
        <button
          onClick={handleExport}
          className="bg-[#dce2f3] text-[#151c27] px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-[#e2e8f8] transition-colors"
        >
          <span className="material-symbols-outlined text-base">download</span>
          Export CSV
        </button>
      </div>

      {/* Bento stats */}
      <div className="grid grid-cols-12 gap-6 mb-8">
        <div className="col-span-12 lg:col-span-3 bg-white p-6 rounded-2xl shadow-sm" style={{ border: '1px solid rgba(204,195,216,0.1)' }}>
          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-1">Monthly Recurring Revenue</p>
          <h3 className="text-3xl font-black text-[#151c27]">
            ${mrr.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </h3>
          <div className="mt-4 flex items-center gap-2 text-emerald-600">
            <span className="material-symbols-outlined text-sm">trending_up</span>
            <span className="text-xs font-bold">Live total</span>
          </div>
        </div>
        <div className="col-span-12 lg:col-span-3 bg-white p-6 rounded-2xl shadow-sm" style={{ border: '1px solid rgba(204,195,216,0.1)' }}>
          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-1">Active Subscribers</p>
          <h3 className="text-3xl font-black text-[#151c27]">{activeCount.toLocaleString()}</h3>
          <div className="mt-4 flex items-center gap-2 text-[#630ed4]">
            <span className="material-symbols-outlined text-sm">person_add</span>
            <span className="text-xs font-bold">From current filters</span>
          </div>
        </div>
        <div className="col-span-12 lg:col-span-6 p-6 rounded-2xl shadow-lg relative overflow-hidden group" style={{ backgroundColor: '#7c3aed' }}>
          <div className="relative z-10 flex h-full flex-col justify-between">
            <p className="font-mono text-[10px] uppercase tracking-widest mb-1 opacity-80" style={{ color: '#ede0ff' }}>
              Churn Rate Insight
            </p>
            <div>
              <h3 className="text-3xl font-black" style={{ color: '#ede0ff' }}>0.0%</h3>
              <p className="text-sm max-w-xs mt-1" style={{ color: 'rgba(237,224,255,0.7)' }}>
                Real-time churn analytics available in Phase 2 revenue dashboard.
              </p>
            </div>
          </div>
          <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-9xl text-white">analytics</span>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="p-4 rounded-2xl mb-6 flex flex-wrap gap-4 items-center" style={{ backgroundColor: '#f0f3ff' }}>
        <div className="flex-1 min-w-[200px] relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-lg">filter_list</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by user or plan..."
            className="w-full bg-white border-none rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none"
            style={{ boxShadow: 'none' }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white border-none rounded-xl px-4 py-2.5 text-sm outline-none min-w-[140px]"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="trialing">Trialing</option>
          <option value="pending">Past Due</option>
          <option value="cancelled">Canceled</option>
        </select>
        <select
          value={gatewayFilter}
          onChange={(e) => setGatewayFilter(e.target.value)}
          className="bg-white border-none rounded-xl px-4 py-2.5 text-sm outline-none min-w-[140px]"
        >
          <option value="">All Gateways</option>
          <option value="stripe">Stripe</option>
          <option value="paypal">PayPal</option>
          <option value="bank_transfer">Bank Transfer</option>
        </select>
        <button
          onClick={() => { setPage(1); fetchSubscriptions(); }}
          className="px-6 py-2.5 rounded-xl text-sm font-bold transition-colors"
          style={{ backgroundColor: '#151c27', color: '#ffffff' }}
        >
          Apply Filters
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-400 text-sm shadow-sm">Loading...</div>
      ) : (
        <SubscriptionTable
          subscriptions={subscriptions}
          onExtend={handleExtend}
          onCancel={handleCancel}
          onSaveNote={handleSaveNote}
          total={total}
          page={page}
          perPage={PER_PAGE}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}

      {/* Footer cards */}
      <div className="mt-8 flex gap-6">
        <div className="flex-1 p-6 rounded-2xl flex items-start gap-4" style={{ backgroundColor: '#f0f3ff' }}>
          <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 flex-shrink-0">
            <span className="material-symbols-outlined">warning</span>
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#151c27]">Pending Expansions</h4>
            <p className="text-xs mt-1" style={{ color: '#4a4455' }}>
              There are 12 enterprise contracts awaiting manual verification before activation.
            </p>
            <button className="mt-3 text-xs font-bold flex items-center gap-1 group" style={{ color: '#630ed4' }}>
              Review Queue
              <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span>
            </button>
          </div>
        </div>
        <div className="flex-1 p-6 rounded-2xl flex items-start gap-4" style={{ backgroundColor: '#f0f3ff' }}>
          <div className="h-10 w-10 rounded-xl bg-violet-100 flex items-center justify-center text-violet-700 flex-shrink-0">
            <span className="material-symbols-outlined">auto_graph</span>
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#151c27]">Auto-Growth Engine</h4>
            <p className="text-xs mt-1" style={{ color: '#4a4455' }}>
              AI has identified 84 users eligible for plan upgrades based on last month's usage spikes.
            </p>
            <button className="mt-3 text-xs font-bold flex items-center gap-1 group" style={{ color: '#630ed4' }}>
              Generate Proposals
              <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
