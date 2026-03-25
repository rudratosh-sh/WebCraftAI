'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { AdminPlanCard } from '@/components/admin/billing/AdminPlanCard';
import { PlanFormModal } from '@/components/admin/billing/PlanFormModal';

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

export default function AdminPlansPage() {
  const { data: session } = useSession();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [draggedPlanId, setDraggedPlanId] = useState<number | null>(null);
  const [hasReordered, setHasReordered] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const token = (session as any)?.user?.accessToken;

  const fetchPlans = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plans`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      setPlans(data.data ?? []);
    } catch {
      setPlans([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, [token]);

  const handleAddPlan = () => {
    setEditingPlan(null);
    setShowModal(true);
  };

  const handleEditPlan = (plan: Plan) => {
    setEditingPlan(plan);
    setShowModal(true);
  };

  const handleSavePlan = async (data: any) => {
    if (!token) throw new Error('Not authenticated');

    const url = editingPlan
      ? `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plans/${editingPlan.id}`
      : `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plans`;

    const method = editingPlan ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error?.message || 'Failed to save plan');
    }

    await fetchPlans();
  };

  const handleDeletePlan = async (planId: number) => {
    if (!token) return;

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plans/${planId}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) {
        const error = await res.json();
        alert(error.error?.message || 'Failed to delete plan');
        return;
      }

      await fetchPlans();
    } catch (err) {
      alert('Failed to delete plan');
    }
  };

  const handleDragStart = (e: React.DragEvent, planId: number) => {
    setDraggedPlanId(planId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetPlanId: number) => {
    e.preventDefault();
    
    if (draggedPlanId === null || draggedPlanId === targetPlanId) {
      setDraggedPlanId(null);
      return;
    }

    const draggedIndex = plans.findIndex((p) => p.id === draggedPlanId);
    const targetIndex = plans.findIndex((p) => p.id === targetPlanId);

    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggedPlanId(null);
      return;
    }

    const newPlans = [...plans];
    const [draggedPlan] = newPlans.splice(draggedIndex, 1);
    newPlans.splice(targetIndex, 0, draggedPlan);

    setPlans(newPlans);
    setHasReordered(true);
    setDraggedPlanId(null);
  };

  const handleSaveOrder = async () => {
    if (!token) return;
    setSavingOrder(true);

    try {
      const updates = plans.map((plan, index) => ({
        id: plan.id,
        sortOrder: index,
      }));

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plans/reorder`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updates),
        }
      );

      if (!res.ok) {
        throw new Error('Failed to save order');
      }

      setHasReordered(false);
      await fetchPlans();
    } catch {
      alert('Failed to save order');
    } finally {
      setSavingOrder(false);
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
            <span className="text-primary">PLANS</span>
          </nav>
          <h1 className="text-4xl font-black tracking-tight text-on-background mb-2">Plans</h1>
          <p className="text-on-surface-variant max-w-lg">
            Manage your subscription tiers, usage limits, and pricing strategy for the WebCraft ecosystem.
          </p>
        </div>
        <button
          onClick={handleAddPlan}
          className="px-6 py-3 bg-primary text-white font-bold rounded-xl flex items-center gap-2 hover:bg-primary-container transition-all shadow-lg shadow-primary/20 active:scale-95 duration-300"
        >
          <span className="material-symbols-outlined">add</span>
          Add plan
        </button>
      </div>

      {/* Plans Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-surface-container-lowest rounded-2xl p-6 h-96 animate-pulse" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="text-center py-16">
          <span className="material-symbols-outlined text-6xl text-slate-300 mb-4">payments</span>
          <p className="text-slate-400 text-sm">No plans yet. Create your first plan to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <AdminPlanCard
              key={plan.id}
              plan={plan}
              onEdit={handleEditPlan}
              onDelete={handleDeletePlan}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              isDragging={draggedPlanId === plan.id}
            />
          ))}
        </div>
      )}

      {/* Bottom Stats Row */}
      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface-container p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center">
            <span className="material-symbols-outlined">trending_up</span>
          </div>
          <div>
            <div className="text-sm font-mono text-slate-500 uppercase tracking-tighter">Plan Adoption</div>
            <div className="text-2xl font-black text-on-surface">+12.5% this mo.</div>
          </div>
        </div>
        <div className="bg-surface-container p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
            <span className="material-symbols-outlined">monetization_on</span>
          </div>
          <div>
            <div className="text-sm font-mono text-slate-500 uppercase tracking-tighter">Avg. Revenue / User</div>
            <div className="text-2xl font-black text-on-surface">$24.80</div>
          </div>
        </div>
        <div className="bg-surface-container p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 bg-violet-100 text-violet-600 rounded-full flex items-center justify-center">
            <span className="material-symbols-outlined">group_add</span>
          </div>
          <div>
            <div className="text-sm font-mono text-slate-500 uppercase tracking-tighter">Active Subscriptions</div>
            <div className="text-2xl font-black text-on-surface">1,492</div>
          </div>
        </div>
      </div>

      {/* Save Order Button */}
      {hasReordered && (
        <div className="mt-8 flex justify-center">
          <div className="inline-flex items-center gap-3 px-4 py-2 bg-surface-container-low rounded-full border border-outline-variant/20 text-xs text-on-surface-variant font-medium">
            <span className="material-symbols-outlined text-[16px]">info</span>
            Rearrange cards to change the display order on the customer pricing page.
            <button
              onClick={handleSaveOrder}
              disabled={savingOrder}
              className="text-primary font-bold hover:underline disabled:opacity-50"
            >
              {savingOrder ? 'Saving...' : 'Save Order'}
            </button>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <PlanFormModal
          plan={editingPlan}
          onClose={() => {
            setShowModal(false);
            setEditingPlan(null);
          }}
          onSave={handleSavePlan}
        />
      )}
    </div>
  );
}
