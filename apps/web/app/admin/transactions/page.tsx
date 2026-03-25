'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import TransactionAdminTable from '@/components/admin/billing/TransactionAdminTable';
import DateRangePicker from '@/components/admin/billing/DateRangePicker';

interface Transaction {
  id: number;
  transactionId: string;
  status: string;
  paymentMethod: string;
  amount: string;
  currency: string;
  transactionDate: string;
  type: string;
  user: { id: number; name: string; email: string };
  subscription: { plan: { name: string } | null } | null;
}

interface Plan { id: number; name: string; slug: string; }

const PER_PAGE = 20;

export default function AdminTransactionsPage() {
  const { data: session } = useSession();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [pendingBTCount, setPendingBTCount] = useState(0);

  // Stats
  const [monthlyRevenue, setMonthlyRevenue] = useState(0);
  const [totalVolume, setTotalVolume] = useState(0);
  const [successRate, setSuccessRate] = useState(0);
  const [failedCount, setFailedCount] = useState(0);

  // Applied filters
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [methodFilter, setMethodFilter] = useState('');
  const [planSlugs, setPlanSlugs] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [amountMin, setAmountMin] = useState('');
  const [amountMax, setAmountMax] = useState('');

  // Draft filters (in panel)
  const [draftStatus, setDraftStatus] = useState<string[]>([]);
  const [draftMethod, setDraftMethod] = useState('');
  const [draftPlanSlugs, setDraftPlanSlugs] = useState<string[]>([]);
  const [draftDateFrom, setDraftDateFrom] = useState('');
  const [draftDateTo, setDraftDateTo] = useState('');
  const [draftAmountMin, setDraftAmountMin] = useState('');
  const [draftAmountMax, setDraftAmountMax] = useState('');
  const [activePreset, setActivePreset] = useState('');

  const token = (session as any)?.user?.accessToken;

  useEffect(() => {
    if (!token) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plans`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => setPlans(d.data ?? [])).catch(() => {});
  }, [token]);

  const fetchTransactions = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), perPage: String(PER_PAGE) });
      if (statusFilters.length) params.set('status', statusFilters.join(','));
      if (methodFilter) params.set('paymentMethod', methodFilter);
      if (planSlugs.length === 1) params.set('planSlug', planSlugs[0]);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      if (amountMin) params.set('amountMin', amountMin);
      if (amountMax) params.set('amountMax', amountMax);

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/transactions?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const txs: Transaction[] = data.data ?? [];
      setTransactions(txs);
      setTotal(data.total ?? 0);
      const completed = txs.filter(t => t.status === 'completed');
      const failed = txs.filter(t => t.status === 'failed');
      setPendingBTCount(txs.filter(t => t.status === 'pending' && t.paymentMethod === 'bank_transfer').length);
      setMonthlyRevenue(completed.reduce((s, t) => s + parseFloat(t.amount), 0));
      setTotalVolume(data.total ?? 0);
      setSuccessRate(txs.length > 0 ? Math.round((completed.length / txs.length) * 1000) / 10 : 0);
      setFailedCount(failed.length);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page, statusFilters, methodFilter, planSlugs, dateFrom, dateTo, amountMin, amountMax, token]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const handleApprove = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/transactions/${id}/approve`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    fetchTransactions();
  };
  const handleReject = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/transactions/${id}/reject`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    fetchTransactions();
  };

  const handleExportCsv = () => {
    const headers = ['ID','User','Email','Amount','Currency','Status','Method','Date'];
    const rows = transactions.map(t => [t.transactionId,t.user.name,t.user.email,t.amount,t.currency,t.status,t.paymentMethod,new Date(t.transactionDate).toISOString()]);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([[headers,...rows].map(r=>r.join(',')).join('\n')],{type:'text/csv'}));
    a.download = `transactions-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  };

  function openPanel() {
    setDraftStatus([...statusFilters]);
    setDraftMethod(methodFilter);
    setDraftPlanSlugs([...planSlugs]);
    setDraftDateFrom(dateFrom);
    setDraftDateTo(dateTo);
    setDraftAmountMin(amountMin);
    setDraftAmountMax(amountMax);
    setActivePreset('');
    setPanelOpen(true);
  }

  function applyFilters() {
    setStatusFilters(draftStatus);
    setMethodFilter(draftMethod);
    setPlanSlugs(draftPlanSlugs);
    setDateFrom(draftDateFrom);
    setDateTo(draftDateTo);
    setAmountMin(draftAmountMin);
    setAmountMax(draftAmountMax);
    setPage(1);
    setPanelOpen(false);
  }

  function resetFilters() {
    setDraftStatus([]); setDraftMethod(''); setDraftPlanSlugs([]);
    setDraftDateFrom(''); setDraftDateTo(''); setDraftAmountMin(''); setDraftAmountMax('');
    setActivePreset('');
  }

  function toggleStatus(v: string) {
    setDraftStatus(p => p.includes(v) ? p.filter(s => s !== v) : [...p, v]);
  }
  function togglePlan(slug: string) {
    setDraftPlanSlugs(p => p.includes(slug) ? p.filter(s => s !== slug) : [...p, slug]);
  }

  const totalPages = Math.ceil(total / PER_PAGE);
  const activeFilterCount = [statusFilters.length>0, methodFilter, planSlugs.length>0, dateFrom||dateTo, amountMin||amountMax].filter(Boolean).length;

  return (
    <div className="p-8">
      {/* Stitch animation styles */}
      <style>{`
        .filter-panel {
          max-height: 0;
          overflow: hidden;
          opacity: 0;
          margin-top: 0;
          transition: max-height 0.4s cubic-bezier(0.4,0,0.2,1), opacity 0.3s ease, margin-top 0.4s ease;
        }
        .filter-panel.open {
          max-height: 1000px;
          opacity: 1;
          margin-top: 1.5rem;
        }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-8">

        {/* Page Header + filter panel wrapper — gap-0 like stitch */}
        <div className="flex flex-col gap-0">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-black tracking-tight text-[#151c27]">Transactions</h2>
              <p className="text-slate-500 font-mono text-xs uppercase tracking-widest mt-1">Module 1.3.5 / Revenue Ledger</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleExportCsv}
                className="px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-[#e2e8f8] transition-colors"
                style={{ backgroundColor: '#e2e8f8', color: '#4a4455' }}
              >
                <span className="material-symbols-outlined text-lg">download</span>
                Export CSV
              </button>
              <button
                onClick={() => panelOpen ? setPanelOpen(false) : openPanel()}
                className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg hover:opacity-90 transition-opacity relative ${panelOpen ? 'ring-2 ring-[#630ed466]' : ''}`}
                style={{ backgroundColor: '#630ed4', color: '#ffffff', boxShadow: '0 4px 14px rgba(99,14,212,0.2)' }}
              >
                <span className="material-symbols-outlined text-lg">filter_alt</span>
                Advanced Filters
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-white text-[#630ed4] rounded-full text-[10px] font-black flex items-center justify-center shadow">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Filter panel — exact stitch animation */}
          <div className={`filter-panel${panelOpen ? ' open' : ''}`}>
            <div className="bg-white border border-slate-100 rounded-2xl shadow-xl p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">

                {/* Date Range — custom picker */}
                <div className="space-y-2 relative">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold">Date Range</label>
                  <DateRangePicker
                    from={draftDateFrom}
                    to={draftDateTo}
                    onChange={(f, t) => { setDraftDateFrom(f); setDraftDateTo(t); }}
                    activePreset={activePreset}
                    onPreset={(label, f, t) => { setActivePreset(label); setDraftDateFrom(f); setDraftDateTo(t); }}
                  />
                </div>

                {/* Amount Range */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold">Amount Range ($)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={draftAmountMin}
                      onChange={e => setDraftAmountMin(e.target.value)}
                      placeholder="Min"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-[#630ed433] outline-none"
                    />
                    <span className="text-slate-300 font-bold">—</span>
                    <input
                      type="number"
                      value={draftAmountMax}
                      onChange={e => setDraftAmountMax(e.target.value)}
                      placeholder="Max"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-[#630ed433] outline-none"
                    />
                  </div>
                </div>

                {/* Payment Gateway */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold">Payment Gateway</label>
                  <select
                    value={draftMethod}
                    onChange={e => setDraftMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-[#4a4455] focus:ring-2 focus:ring-[#630ed433] outline-none"
                  >
                    <option value="">All Gateways</option>
                    <option value="stripe">Stripe</option>
                    <option value="paypal">PayPal</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>

                {/* User Plan */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold">User Plan</label>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
                    {plans.map(plan => (
                      <label key={plan.slug} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftPlanSlugs.includes(plan.slug)}
                          onChange={() => togglePlan(plan.slug)}
                          className="w-4 h-4 rounded border-slate-300 accent-[#630ed4]"
                        />
                        <span className="text-xs text-slate-600">{plan.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Status multi-select pills — full width row */}
                <div className="md:col-span-3 lg:col-span-4 space-y-3">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold">Transaction Status</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { v: 'completed', label: 'Succeeded', on: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100', off: 'border-slate-200 bg-white text-slate-500 hover:border-slate-300' },
                      { v: 'pending',   label: 'Pending',   on: 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100',         off: 'border-slate-200 bg-white text-slate-500 hover:border-slate-300' },
                      { v: 'failed',    label: 'Failed',    on: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',             off: 'border-slate-200 bg-white text-slate-500 hover:border-slate-300' },
                      { v: 'refunded',  label: 'Refunded',  on: 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200',        off: 'border-slate-200 bg-white text-slate-500 hover:border-slate-300' },
                    ].map(s => (
                      <button
                        key={s.v}
                        onClick={() => toggleStatus(s.v)}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-colors ${draftStatus.includes(s.v) ? s.on : s.off}`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Filter actions */}
              <div className="flex items-center justify-between pt-8 mt-8 border-t border-slate-100">
                <button
                  onClick={resetFilters}
                  className="text-xs font-bold text-slate-400 hover:text-rose-500 transition-colors flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">restart_alt</span>
                  Reset All Filters
                </button>
                <div className="flex gap-3">
                  <button
                    onClick={() => setPanelOpen(false)}
                    className="px-6 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={applyFilters}
                    className="px-8 py-2 rounded-xl text-xs font-bold text-white transition-all active:scale-95 hover:opacity-90"
                    style={{ backgroundColor: '#630ed4', boxShadow: '0 4px 14px rgba(99,14,212,0.25)' }}
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pending Bank Transfers Banner */}
        {pendingBTCount > 0 && (
          <div className="bg-amber-50 border-l-4 border-amber-400 p-6 rounded-xl flex items-center justify-between gap-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center text-amber-700 flex-shrink-0">
                <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance</span>
              </div>
              <div>
                <h3 className="font-bold text-amber-900 leading-tight">Pending Bank Transfers</h3>
                <p className="text-sm text-amber-800 opacity-80">
                  There are {pendingBTCount} wire transfer{pendingBTCount > 1 ? 's' : ''} awaiting manual verification and approval.
                </p>
              </div>
            </div>
            <button
              onClick={() => { setMethodFilter('bank_transfer'); setStatusFilters(['pending']); setPage(1); }}
              className="bg-amber-900 text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-amber-950 transition-colors whitespace-nowrap"
            >
              Review Now
            </button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Monthly Revenue', value: `$${monthlyRevenue.toLocaleString('en-US',{minimumFractionDigits:2})}`, sub: 'Live total', subColor: 'text-emerald-600', icon: 'trending_up' },
            { label: 'Total Volume', value: totalVolume.toLocaleString(), sub: 'All transactions', subColor: 'text-slate-500', icon: 'sync' },
            { label: 'Success Rate', value: `${successRate}%`, sub: 'Current page', subColor: 'text-emerald-600', icon: 'check_circle' },
            { label: 'Failed Charges', value: String(failedCount), sub: failedCount > 0 ? 'Action required' : 'All clear', subColor: 'text-rose-600', icon: 'warning', valueColor: failedCount > 0 ? 'text-rose-600' : 'text-[#151c27]' },
          ].map(c => (
            <div key={c.label} className="p-6 rounded-2xl" style={{ backgroundColor: '#f0f3ff' }}>
              <p className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-2">{c.label}</p>
              <h4 className={`text-2xl font-black ${c.valueColor ?? 'text-[#151c27]'}`}>{c.value}</h4>
              <div className={`mt-2 flex items-center gap-1 text-xs font-bold ${c.subColor}`}>
                <span className="material-symbols-outlined text-sm">{c.icon}</span> {c.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div className="bg-white rounded-[2rem] p-12 text-center text-slate-400 text-sm shadow-sm">Loading...</div>
        ) : (
          <TransactionAdminTable
            transactions={transactions}
            onApprove={handleApprove}
            onReject={handleReject}
            total={total}
            page={page}
            perPage={PER_PAGE}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )}

        {/* Footer cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="p-6 rounded-2xl" style={{ backgroundColor: '#f0f3ff' }}>
            <h5 className="text-sm font-black mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#630ed4] text-xl">history</span>
              Recent Activity
            </h5>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#151c27]">Payout processing initiated</p>
                  <p className="text-[10px] text-slate-500 font-mono">Audit log available in a future sprint</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-2 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#151c27]">System automatic reconciliation complete</p>
                  <p className="text-[10px] text-slate-500 font-mono">Audit log available in a future sprint</p>
                </div>
              </li>
            </ul>
          </div>
          <div className="p-6 rounded-2xl relative overflow-hidden group" style={{ backgroundColor: '#f0f3ff' }}>
            <div className="relative z-10">
              <h5 className="text-sm font-black mb-2 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#630ed4] text-xl">support_agent</span>
                Need Assistance?
              </h5>
              <p className="text-xs text-slate-600 mb-4 max-w-xs leading-relaxed">
                For complex reconciliation issues or large-scale transaction reversals, contact the finance support team.
              </p>
              <button className="text-xs font-bold text-[#630ed4] flex items-center gap-1 group-hover:gap-2 transition-all">
                Open Finance Dashboard
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </div>
            <span className="material-symbols-outlined absolute -bottom-4 -right-4 text-8xl select-none" style={{ color: 'rgba(99,14,212,0.05)', fontVariationSettings: "'wght' 700" }}>
              account_balance_wallet
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
