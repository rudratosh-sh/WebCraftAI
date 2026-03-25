'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { TransactionTable } from './TransactionTable';

interface Plan {
  id: number;
  name: string;
  slug: string;
  price: string;
  billingPeriod: string;
  monthlyBuildCredits: string;
}

interface Subscription {
  id: number;
  status: string;
  amount: string;
  endsAt: string | null;
  startsAt: string | null;
  plan: Plan;
}

interface Transaction {
  id: number;
  transactionId: string;
  createdAt: string;
  amount: string;
  status: string;
  type: string;
  plan?: { name: string } | null;
}

interface BillingDashboardProps {
  token: string;
}

const FREE_PLAN_FALLBACK: Plan = {
  id: 0,
  name: 'Free',
  slug: 'free',
  price: '0',
  billingPeriod: 'monthly',
  monthlyBuildCredits: '10',
};

function formatRenewalDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatBillingPeriod(period: string): string {
  if (period === 'monthly') return 'Billed monthly';
  if (period === 'yearly') return 'Billed annually';
  if (period === 'lifetime') return 'Lifetime access';
  return period;
}

const PAGE_SIZE = 10;

export function BillingDashboard({ token }: BillingDashboardProps) {
  const router = useRouter();
  const [subscription, setSubscription] = React.useState<Subscription | null>(null);
  const [buildCredits, setBuildCredits] = React.useState<number>(0);
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(false);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';

  // Load subscription + user credits
  React.useEffect(() => {
    const load = async () => {
      try {
        const [subRes, profileRes] = await Promise.all([
          fetch(`${apiUrl}/api/v1/billing/subscription`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${apiUrl}/api/v1/profile`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (subRes.ok) {
          const { data } = await subRes.json();
          setSubscription(data);
        }

        if (profileRes.ok) {
          const { data } = await profileRes.json();
          setBuildCredits(Number(data.user?.buildCredits ?? 0));
        }
      } catch (err) {
        console.error('Failed to load billing data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [token, apiUrl]);

  // Load transactions
  React.useEffect(() => {
    const loadTx = async () => {
      try {
        const res = await fetch(
          `${apiUrl}/api/v1/billing/transactions?page=1&perPage=${PAGE_SIZE}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok) {
          const { data, total } = await res.json();
          setTransactions(data ?? []);
          setHasMore((data?.length ?? 0) < (total ?? 0));
        }
      } catch {
        // Transactions endpoint may not exist yet — silently ignore
      }
    };
    loadTx();
  }, [token, apiUrl]);

  const handleLoadMore = async () => {
    setIsLoadingMore(true);
    const nextPage = page + 1;
    try {
      const res = await fetch(
        `${apiUrl}/api/v1/billing/transactions?page=${nextPage}&perPage=${PAGE_SIZE}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const { data, total } = await res.json();
        const merged = [...transactions, ...(data ?? [])];
        setTransactions(merged);
        setPage(nextPage);
        setHasMore(merged.length < (total ?? 0));
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleDownloadInvoice = async (transactionId: string) => {
    try {
      const res = await fetch(`${apiUrl}/api/v1/billing/invoice/${transactionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${transactionId}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Invoice download failed:', err);
    }
  };

  const plan = subscription?.plan ?? FREE_PLAN_FALLBACK;
  const totalCredits = Number(plan.monthlyBuildCredits) || 1;
  const usedCredits = Math.max(0, totalCredits - buildCredits);
  const creditPct = Math.min(100, Math.round((usedCredits / totalCredits) * 100));
  const remainingCredits = Math.max(0, buildCredits);

  if (isLoading) {
    return (
      <div className="p-10 max-w-6xl mx-auto space-y-10">
        <div className="h-8 w-48 bg-slate-100 rounded animate-pulse" />
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-8 h-72 bg-slate-100 rounded-2xl animate-pulse" />
          <div className="col-span-4 space-y-6">
            <div className="h-36 bg-slate-100 rounded-2xl animate-pulse" />
            <div className="h-36 bg-slate-100 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-10 max-w-6xl mx-auto space-y-10">
      {/* Header */}
      <section className="space-y-2">
        <span className="text-xs font-mono font-bold text-primary uppercase tracking-widest">
          Account &amp; Billing
        </span>
        <h2 className="text-4xl font-black text-on-surface tracking-tight">
          Manage your workspace finances
        </h2>
      </section>

      {/* Top Cards Layout — asymmetric 8/12 + 4/12 */}
      <div className="grid grid-cols-12 gap-6">
        {/* Current Plan Card — 8 cols */}
        <div className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-2xl p-8 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[300px]">
          {/* Decorative blur */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />

          <div className="flex justify-between items-start z-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 bg-violet-100 text-violet-700 text-[10px] font-black uppercase tracking-widest rounded">
                  Current Plan
                </span>
                {subscription && (
                  <span
                    className="material-symbols-outlined text-violet-600 text-sm"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    verified
                  </span>
                )}
              </div>
              <h3 className="text-3xl font-extrabold text-on-surface">{plan.name}</h3>
              <p className="text-slate-500 text-sm mt-1">
                {formatBillingPeriod(plan.billingPeriod)}
                {subscription?.endsAt && (
                  <>
                    {' '}• Next renewal{' '}
                    <span className="font-bold text-slate-700">
                      {formatRenewalDate(subscription.endsAt)}
                    </span>
                  </>
                )}
              </p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-black text-on-surface">
                ${parseFloat(plan.price).toFixed(0)}
                <span className="text-lg font-medium text-slate-400">
                  /{plan.billingPeriod === 'yearly' ? 'yr' : plan.billingPeriod === 'lifetime' ? '' : 'mo'}
                </span>
              </p>
              {!subscription && (
                <p className="text-[10px] font-mono text-slate-400 font-bold uppercase mt-1">Free tier</p>
              )}
            </div>
          </div>

          {/* Credits bar — inline, no separate component */}
          <div className="space-y-6 z-10">
            <div className="space-y-2">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-xs font-mono font-bold text-slate-900 uppercase">Build Credits</p>
                  <p className="text-slate-500 text-[11px]">
                    {remainingCredits.toLocaleString()} remaining
                  </p>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {remainingCredits.toLocaleString()}{' '}
                  <span className="text-slate-400 font-normal">/ {totalCredits.toLocaleString()}</span>
                </p>
              </div>
              {/* Gradient credits bar */}
              <div className="h-2 w-full bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-primary-container rounded-full relative transition-all duration-500"
                  style={{ width: `${Math.max(2, 100 - creditPct)}%` }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-pulse" />
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => router.push('/dashboard/plans')}
                className="px-6 py-2.5 bg-on-surface text-surface text-xs font-bold rounded-xl hover:bg-slate-800 transition-all"
              >
                Change Plan
              </button>
              <button
                onClick={() => router.push('/dashboard/plans')}
                className="px-6 py-2.5 bg-surface-container-high text-on-surface text-xs font-bold rounded-xl hover:bg-surface-container-highest transition-all"
              >
                Buy Add-ons
              </button>
            </div>
          </div>
        </div>

        {/* Right column — 4 cols */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* Payment Method card */}
          <div className="bg-surface-container-high rounded-2xl p-6 flex flex-col justify-between h-[140px]">
            <div>
              <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                Payment Method
              </p>
              {subscription ? (
                <div className="flex items-center gap-3 mt-3">
                  <div className="w-10 h-6 bg-slate-900 rounded flex items-center justify-center">
                    <span className="text-[8px] font-bold text-white italic uppercase">
                      {subscription.plan?.slug === 'stripe' ? 'VISA' : 'PAY'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-on-surface capitalize">
                      {(subscription as any).paymentMethod?.replace('_', ' ') ?? 'Card'}
                    </p>
                    <p className="text-[10px] text-slate-500 uppercase font-mono">Active</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-400 mt-3">No payment method</p>
              )}
            </div>
            <button
              onClick={() => router.push('/dashboard/plans')}
              className="text-xs font-bold text-primary hover:underline text-left"
            >
              {subscription ? 'Update method' : 'Add payment method'}
            </button>
          </div>

          {/* Promo / savings card */}
          <div className="bg-violet-50 rounded-2xl p-6 border border-violet-100 h-[140px] flex flex-col justify-center">
            <span className="material-symbols-outlined text-violet-600 mb-2">auto_awesome</span>
            <p className="text-sm font-bold text-violet-900 leading-tight">
              Upgrade to Pro and unlock unlimited build credits.
            </p>
            <button
              onClick={() => router.push('/dashboard/plans')}
              className="text-[10px] text-violet-600 font-mono mt-2 uppercase font-bold tracking-tight text-left hover:underline"
            >
              View Plans
            </button>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <section className="space-y-6 pt-4">
        <div className="flex justify-between items-end">
          <div>
            <h4 className="text-xl font-bold text-on-surface">Transaction History</h4>
            <p className="text-slate-500 text-xs">Recent invoices and payment activity</p>
          </div>
        </div>

        <TransactionTable
          transactions={transactions}
          onLoadMore={handleLoadMore}
          hasMore={hasMore}
          isLoadingMore={isLoadingMore}
          onDownloadInvoice={handleDownloadInvoice}
        />
      </section>
    </div>
  );
}
