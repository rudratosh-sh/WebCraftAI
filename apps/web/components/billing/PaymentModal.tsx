'use client';

import * as React from 'react';
import { PaymentMethodSelector } from './PaymentMethodSelector';

interface Plan {
  id: number;
  name: string;
  slug: string;
  price: string;
  billingPeriod: string;
}

interface Gateway {
  slug: string;
  name: string;
  logo?: string;
}

interface PaymentModalProps {
  plan: Plan;
  token: string;
  activeGateways: Gateway[];
  onClose: () => void;
}

export function PaymentModal({ plan, token, activeGateways, onClose }: PaymentModalProps) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';
  const price = parseFloat(plan.price);

  // Auto-select the only gateway if there's just one
  const defaultGateway = activeGateways.length === 1 ? activeGateways[0].slug : '';
  const [selectedGateway, setSelectedGateway] = React.useState(defaultGateway);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = React.useState(false);
  const [isCancelling, setIsCancelling] = React.useState(false);

  const handleConfirmUpgrade = async () => {
    if (!selectedGateway) {
      setError('Please select a payment method.');
      return;
    }
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`${apiUrl}/api/v1/billing/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ planId: plan.id, gateway: selectedGateway }),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error?.message ?? json.error ?? 'Failed to initiate checkout.');
        return;
      }

      const checkoutUrl = json.data?.checkoutUrl ?? json.data?.url;
      if (checkoutUrl) {
        window.location.href = checkoutUrl;
      } else {
        setError('No checkout URL returned. Please try again.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelSubscription = async () => {
    setIsCancelling(true);
    setError(null);

    try {
      const res = await fetch(`${apiUrl}/api/v1/billing/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const json = await res.json();
        setError(json.error?.message ?? 'Failed to cancel subscription.');
        return;
      }

      onClose();
      window.location.reload();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsCancelling(false);
      setShowCancelConfirm(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-8 pb-0 flex justify-between items-start">
          <div>
            <h5 className="text-2xl font-black tracking-tight mb-1">Payment Method</h5>
            <p className="text-sm text-on-surface-variant">
              Securely upgrade to {plan.name} Plan
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-surface-container rounded-full transition-colors"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-8 space-y-6">
          {/* Gateway selector — only shown when multiple gateways */}
          {activeGateways.length > 1 && (
            <PaymentMethodSelector
              selected={selectedGateway}
              onChange={setSelectedGateway}
              availableGateways={activeGateways}
            />
          )}

          {/* No gateways configured */}
          {activeGateways.length === 0 && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
              No payment methods are currently active. Please contact support.
            </div>
          )}

          {/* Plan summary */}
          <div className="p-4 bg-violet-50 rounded-2xl border border-violet-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-mono font-black text-violet-700 uppercase">Selected Plan</p>
              <p className="text-lg font-bold">
                {plan.name}{' '}
                <span className="text-sm font-normal text-on-surface-variant capitalize">
                  {plan.billingPeriod}
                </span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black text-primary">${price.toFixed(0)}</p>
              <p className="text-[10px] font-mono text-on-surface-variant uppercase">
                USD / {plan.billingPeriod === 'yearly' ? 'Year' : 'Month'}
              </p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3 pt-2">
            <button
              onClick={handleConfirmUpgrade}
              disabled={isSubmitting || activeGateways.length === 0}
              className="w-full py-4 bg-primary text-white rounded-2xl text-sm font-black tracking-widest uppercase shadow-xl shadow-primary/30 hover:bg-primary-container transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span
                className="material-symbols-outlined text-lg"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                lock
              </span>
              {isSubmitting ? 'Processing...' : 'Confirm Upgrade'}
            </button>

            <p className="text-[10px] text-center text-on-surface-variant leading-relaxed">
              By confirming, you authorize us to charge your selected payment method for the selected
              plan subscription until cancelled.
            </p>

            {/* Cancel subscription link */}
            {!showCancelConfirm ? (
              <button
                onClick={() => setShowCancelConfirm(true)}
                className="w-full text-xs text-center text-slate-400 hover:text-red-500 transition-colors py-1"
              >
                Cancel subscription
              </button>
            ) : (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3">
                <p className="text-sm font-bold text-red-800">
                  Are you sure you want to cancel your subscription?
                </p>
                <p className="text-xs text-red-600">
                  Your plan will remain active until the end of the current billing period.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleCancelSubscription}
                    disabled={isCancelling}
                    className="flex-1 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 transition-all disabled:opacity-60"
                  >
                    {isCancelling ? 'Cancelling...' : 'Yes, cancel'}
                  </button>
                  <button
                    onClick={() => setShowCancelConfirm(false)}
                    className="flex-1 py-2 border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all"
                  >
                    Keep plan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
