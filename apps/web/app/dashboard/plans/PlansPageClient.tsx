'use client';

import * as React from 'react';
import { PlanCard } from '@/components/billing/PlanCard';
import { PaymentModal } from '@/components/billing/PaymentModal';

interface Plan {
  id: number;
  name: string;
  slug: string;
  price: string;
  billingPeriod: string;
  monthlyBuildCredits: string;
  maxProjects: number | null;
  features: string[] | null;
  isActive: boolean;
  isPopular: boolean;
  sortOrder: number;
}

interface Gateway {
  slug: string;
  name: string;
  logo?: string;
}

interface Subscription {
  plan: { id: number };
}

interface PlansPageClientProps {
  token: string;
}

export function PlansPageClient({ token }: PlansPageClientProps) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';

  const [plans, setPlans] = React.useState<Plan[]>([]);
  const [subscription, setSubscription] = React.useState<Subscription | null>(null);
  const [activeGateways, setActiveGateways] = React.useState<Gateway[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [billingPeriod, setBillingPeriod] = React.useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlan, setSelectedPlan] = React.useState<Plan | null>(null);

  React.useEffect(() => {
    const load = async () => {
      try {
        const [plansRes, subRes, pluginsRes] = await Promise.all([
          fetch(`${apiUrl}/api/v1/plans`),
          fetch(`${apiUrl}/api/v1/billing/subscription`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${apiUrl}/api/v1/admin/plugins`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (plansRes.ok) {
          const { data } = await plansRes.json();
          setPlans(data ?? []);
        }

        if (subRes.ok) {
          const { data } = await subRes.json();
          setSubscription(data ?? null);
        }

        if (pluginsRes.ok) {
          const { data } = await pluginsRes.json();
          const gateways: Gateway[] = (data ?? [])
            .filter((p: any) => p.status === 'active' && p.type === 'payment_gateway')
            .map((p: any) => ({ slug: p.slug, name: p.name, logo: p.metadata?.logo }));
          setActiveGateways(gateways);
        }
      } catch (err) {
        console.error('Failed to load plans page data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [token, apiUrl]);

  const currentPlanId = subscription?.plan?.id ?? null;

  if (isLoading) {
    return (
      <div className="p-12 max-w-7xl mx-auto">
        <div className="flex flex-col items-center mb-16 space-y-4">
          <div className="h-6 w-32 bg-slate-100 rounded-full animate-pulse" />
          <div className="h-12 w-64 bg-slate-100 rounded-xl animate-pulse" />
          <div className="h-4 w-96 bg-slate-100 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[500px] bg-slate-100 rounded-3xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-12 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col items-center mb-16">
        <span className="px-3 py-1 bg-violet-100 text-violet-700 rounded-full text-[10px] font-mono font-black uppercase tracking-[0.2em] mb-4">
          Billing &amp; Plans
        </span>
        <h1 className="text-5xl font-black text-on-surface tracking-tight mb-6">Choose a plan</h1>
        <p className="text-on-surface-variant max-w-lg text-center leading-relaxed">
          Scale your creative workflow with AI-powered features. Upgrade or downgrade anytime as your
          project needs change.
        </p>

        {/* Monthly / Yearly toggle (visual only in Sprint 3) */}
        <div className="mt-10 p-1 bg-surface-container-high rounded-2xl flex items-center gap-1">
          <button
            onClick={() => setBillingPeriod('monthly')}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              billingPeriod === 'monthly'
                ? 'bg-white shadow-sm text-on-surface'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingPeriod('yearly')}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              billingPeriod === 'yearly'
                ? 'bg-white shadow-sm text-on-surface'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Yearly{' '}
            <span className="ml-1 text-[10px] text-emerald-600 font-mono">-20%</span>
          </button>
        </div>
      </div>

      {/* Plans grid */}
      {plans.length === 0 ? (
        <div className="text-center py-16">
          <span className="material-symbols-outlined text-6xl text-slate-300 mb-4 block">
            payments
          </span>
          <p className="text-slate-400 text-sm">No plans available at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              isCurrent={currentPlanId === plan.id}
              onSelect={setSelectedPlan}
            />
          ))}
        </div>
      )}

      {/* Payment modal */}
      {selectedPlan && (
        <PaymentModal
          plan={selectedPlan}
          token={token}
          activeGateways={activeGateways}
          onClose={() => setSelectedPlan(null)}
        />
      )}
    </div>
  );
}
