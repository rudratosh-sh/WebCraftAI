'use client';

interface Gateway {
  slug: string;
  name: string;
  logo?: string;
}

interface PaymentMethodSelectorProps {
  selected: string;
  onChange: (gateway: string) => void;
  availableGateways: Gateway[];
}

const GATEWAY_ICONS: Record<string, string> = {
  stripe: 'credit_card',
  paypal: 'account_balance_wallet',
  bank_transfer: 'account_balance',
};

export function PaymentMethodSelector({ selected, onChange, availableGateways }: PaymentMethodSelectorProps) {
  // Only render if more than one gateway is active
  if (availableGateways.length <= 1) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest">Payment Method</p>
      <div className="flex flex-col gap-2">
        {availableGateways.map((gw) => (
          <button
            key={gw.slug}
            type="button"
            onClick={() => onChange(gw.slug)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left ${
              selected === gw.slug
                ? 'border-primary bg-violet-50 text-violet-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            <span className="material-symbols-outlined text-xl">
              {GATEWAY_ICONS[gw.slug] ?? 'payments'}
            </span>
            <span className="text-sm font-bold">{gw.name}</span>
            {selected === gw.slug && (
              <span className="material-symbols-outlined text-sm ml-auto text-primary">check_circle</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
