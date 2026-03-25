'use client';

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

interface PlanCardProps {
  plan: Plan;
  isCurrent: boolean;
  onSelect: (plan: Plan) => void;
}

export function PlanCard({ plan, isCurrent, onSelect }: PlanCardProps) {
  const price = parseFloat(plan.price);
  const isPopular = plan.isPopular;
  const features: string[] = Array.isArray(plan.features) ? plan.features : [];

  const cardBase =
    'relative rounded-3xl p-8 flex flex-col transition-all duration-300';
  const cardStyle = isPopular
    ? `${cardBase} bg-white border-2 border-primary shadow-2xl shadow-primary/10 hover:scale-[1.02]`
    : `${cardBase} bg-surface-container-low hover:bg-white hover:shadow-2xl hover:shadow-primary/5`;

  return (
    <div className={cardStyle}>
      {/* Most Popular badge */}
      {isPopular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-white px-4 py-1.5 rounded-full text-[10px] font-mono font-black uppercase tracking-widest shadow-lg shadow-primary/30">
          Most popular
        </div>
      )}

      {/* Plan name + description */}
      <div className="mb-8">
        <h4 className={`text-xl font-bold mb-2 ${isPopular ? 'text-primary' : ''}`}>
          {plan.name}
        </h4>
        <p className="text-sm text-on-surface-variant leading-snug">
          {plan.slug === 'free'
            ? 'Essential tools for individuals and side projects.'
            : isPopular
            ? 'Advanced features for power users and creators.'
            : 'Tailored solutions for large teams and agencies.'}
        </p>
      </div>

      {/* Price */}
      <div className="mb-8">
        {price === 0 ? (
          <>
            <span className="text-4xl font-black tracking-tight">$0</span>
            <span className="text-on-surface-variant text-sm font-medium">/mo</span>
          </>
        ) : (
          <>
            <span className="text-4xl font-black tracking-tight">${price.toFixed(0)}</span>
            <span className="text-on-surface-variant text-sm font-medium">
              /{plan.billingPeriod === 'yearly' ? 'yr' : 'mo'}
            </span>
          </>
        )}
      </div>

      {/* Features list */}
      <div className="flex-1 space-y-4 mb-10">
        {features.length > 0 ? (
          features.map((feature, i) => (
            <div key={i} className="flex items-start gap-3">
              <span
                className={`material-symbols-outlined text-lg ${
                  isPopular ? 'text-primary' : 'text-emerald-500'
                }`}
                style={isPopular ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {isPopular ? 'verified' : 'check_circle'}
              </span>
              <span className={`text-sm ${isPopular ? 'font-semibold text-on-surface' : 'text-on-surface'}`}>
                {feature}
              </span>
            </div>
          ))
        ) : (
          <>
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-emerald-500 text-lg">check_circle</span>
              <span className="text-sm text-on-surface">
                {plan.maxProjects ? `${plan.maxProjects} active projects` : 'Unlimited projects'}
              </span>
            </div>
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-emerald-500 text-lg">check_circle</span>
              <span className="text-sm text-on-surface">
                {Number(plan.monthlyBuildCredits).toLocaleString()} build credits/mo
              </span>
            </div>
          </>
        )}
      </div>

      {/* CTA button */}
      {isCurrent ? (
        <button
          disabled
          className="w-full py-4 rounded-2xl border-2 border-outline-variant text-sm font-black tracking-wide uppercase opacity-60 cursor-not-allowed"
        >
          Current Plan
        </button>
      ) : isPopular ? (
        <button
          onClick={() => onSelect(plan)}
          className="w-full py-4 rounded-2xl bg-primary text-white text-sm font-black tracking-wide uppercase shadow-xl shadow-primary/25 hover:bg-primary-container hover:-translate-y-1 transition-all"
        >
          Get {plan.name}
        </button>
      ) : (
        <button
          onClick={() => onSelect(plan)}
          className="w-full py-4 rounded-2xl border-2 border-outline-variant text-sm font-black tracking-wide uppercase hover:bg-surface-container-high transition-all"
        >
          Subscribe
        </button>
      )}
    </div>
  );
}
