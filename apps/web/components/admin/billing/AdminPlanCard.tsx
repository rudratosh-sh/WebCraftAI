'use client';

import { useState } from 'react';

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

interface AdminPlanCardProps {
  plan: Plan;
  onEdit: (plan: Plan) => void;
  onDelete: (planId: number) => void;
  onDragStart: (e: React.DragEvent, planId: number) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, targetPlanId: number) => void;
  isDragging?: boolean;
}

export function AdminPlanCard({
  plan,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
}: AdminPlanCardProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = () => {
    onDelete(plan.id);
    setShowDeleteConfirm(false);
  };

  const getIcon = () => {
    if (plan.slug === 'starter' || plan.slug === 'free') return 'rocket_launch';
    if (plan.slug === 'enterprise') return 'corporate_fare';
    return 'bolt';
  };

  // Popular card uses border-2 border-[var(--brand-primary)] wrapper with scale-105
  const cardClasses = plan.isPopular
    ? 'group relative bg-surface-container-lowest rounded-2xl shadow-xl shadow-primary/20 transform scale-105 z-10 cursor-grab active:cursor-grabbing border-2 border-[var(--brand-primary)] p-6 flex flex-col'
    : 'group relative bg-surface-container-lowest p-1 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-grab active:cursor-grabbing border border-transparent hover:border-primary/10';

  return (
    <>
      <div
        draggable
        onDragStart={(e) => onDragStart(e, plan.id)}
        onDragOver={onDragOver}
        onDrop={(e) => onDrop(e, plan.id)}
        className={`${cardClasses} ${isDragging ? 'opacity-50' : ''}`}
      >
        {plan.isPopular ? (
          // Popular card - direct content (no inner wrapper)
          <>
            {/* Header with icon and actions */}
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 bg-primary-container rounded-lg flex items-center justify-center shadow-lg shadow-primary/10">
                <span className="material-symbols-outlined text-white">{getIcon()}</span>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => onEdit(plan)}
                  className="p-1.5 hover:bg-slate-100 rounded-md transition-colors text-slate-400 hover:text-primary"
                >
                  <span className="material-symbols-outlined text-lg">edit</span>
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-1.5 hover:bg-slate-100 rounded-md transition-colors text-slate-400 hover:text-error"
                >
                  <span className="material-symbols-outlined text-lg">delete</span>
                </button>
              </div>
            </div>

            {/* Plan name with popular badge */}
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-xl font-bold">{plan.name}</h3>
              <span className="bg-primary/10 text-primary text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                Most Popular
              </span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-4xl font-black">
                ${parseFloat(plan.price).toFixed(0)}
              </span>
              <span className="text-on-surface-variant text-sm font-mono">
                /{plan.billingPeriod === 'monthly' ? 'mo' : plan.billingPeriod === 'yearly' ? 'yr' : 'lifetime'}
              </span>
            </div>

            {/* Stats */}
            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-center py-2 border-b border-outline-variant/30">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-500">Credits</span>
                <span className="text-sm font-bold">
                  {plan.monthlyBuildCredits === '9223372036854775807' ? 'Unlimited' : Number(plan.monthlyBuildCredits).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-outline-variant/30">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-500">Projects</span>
                <span className="text-sm font-bold">
                  {plan.maxProjects === null ? 'Unlimited' : plan.maxProjects}
                </span>
              </div>
            </div>

            {/* Features */}
            <div className="space-y-3 mb-8 flex-1">
              {plan.features && plan.features.length > 0 ? (
                plan.features.slice(0, 4).map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-on-surface-variant font-medium">
                    <span className="material-symbols-outlined text-emerald-600 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    {feature}
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <span className="material-symbols-outlined text-[18px]">info</span>
                  No features listed
                </div>
              )}
            </div>

            {/* Footer with drag indicator and status */}
            <div className="mt-auto pt-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-400">
                <span className="material-symbols-outlined text-sm">drag_indicator</span>
                <span className="text-[10px] font-mono uppercase">Drag to reorder</span>
              </div>
              <span className="px-2 py-0.5 bg-primary/10 rounded text-[10px] font-bold text-primary uppercase">
                Public
              </span>
            </div>
          </>
        ) : (
          // Regular card - with inner wrapper
          <div className="bg-surface-container-highest rounded-xl p-6 h-full flex flex-col">
            {/* Header with icon and actions */}
            <div className="flex justify-between items-start mb-6">
              <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined text-slate-600">{getIcon()}</span>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => onEdit(plan)}
                  className="p-1.5 hover:bg-white rounded-md transition-colors text-slate-400 hover:text-primary"
                >
                  <span className="material-symbols-outlined text-lg">edit</span>
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-1.5 hover:bg-white rounded-md transition-colors text-slate-400 hover:text-error"
                >
                  <span className="material-symbols-outlined text-lg">delete</span>
                </button>
              </div>
            </div>

            {/* Plan name */}
            <h3 className="text-xl font-bold mb-1">{plan.name}</h3>

            {/* Price */}
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-3xl font-black">
                ${parseFloat(plan.price).toFixed(0)}
              </span>
              <span className="text-on-surface-variant text-sm font-mono">
                /{plan.billingPeriod === 'monthly' ? 'mo' : plan.billingPeriod === 'yearly' ? 'yr' : 'lifetime'}
              </span>
            </div>

            {/* Stats */}
            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-center py-2 border-b border-outline-variant/30">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-500">Credits</span>
                <span className="text-sm font-bold">
                  {plan.monthlyBuildCredits === '9223372036854775807' ? 'Unlimited' : Number(plan.monthlyBuildCredits).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-outline-variant/30">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-500">Projects</span>
                <span className="text-sm font-bold">
                  {plan.maxProjects === null ? 'Unlimited' : plan.maxProjects}
                </span>
              </div>
            </div>

            {/* Features */}
            <div className="space-y-3 mb-8 flex-1">
              {plan.features && plan.features.length > 0 ? (
                plan.features.slice(0, 4).map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-emerald-600 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    {feature}
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <span className="material-symbols-outlined text-[18px]">info</span>
                  No features listed
                </div>
              )}
            </div>

            {/* Footer with drag indicator and status */}
            <div className="mt-auto pt-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-400">
                <span className="material-symbols-outlined text-sm">drag_indicator</span>
                <span className="text-[10px] font-mono uppercase">Drag to reorder</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                plan.isActive ? 'bg-slate-200 text-slate-600' : 'bg-rose-100 text-rose-600'
              }`}>
                {plan.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-rose-600">warning</span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Delete Plan</h3>
                <p className="text-sm text-slate-500">This action cannot be undone</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to delete <span className="font-bold">{plan.name}</span>? 
              This will fail if there are active subscriptions.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-lg text-slate-700 bg-slate-100 font-semibold text-sm hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 rounded-lg bg-error text-white font-bold text-sm hover:opacity-90 transition-all"
              >
                Delete Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
