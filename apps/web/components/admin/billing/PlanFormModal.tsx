'use client';

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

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

interface PlanFormModalProps {
  plan?: Plan | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

export function PlanFormModal({ plan, onClose, onSave }: PlanFormModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    price: '',
    billingPeriod: 'monthly',
    monthlyBuildCredits: '',
    maxProjects: '',
    features: [] as string[],
    isActive: true,
    isPopular: false,
    sortOrder: 0,
  });
  const [featureInput, setFeatureInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (plan) {
      setFormData({
        name: plan.name,
        slug: plan.slug,
        price: plan.price,
        billingPeriod: plan.billingPeriod,
        monthlyBuildCredits: plan.monthlyBuildCredits,
        maxProjects: plan.maxProjects?.toString() || '',
        features: plan.features || [],
        isActive: plan.isActive,
        isPopular: plan.isPopular,
        sortOrder: plan.sortOrder,
      });
    }
  }, [plan]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const handleNameChange = (name: string) => {
    setFormData((prev) => ({
      ...prev,
      name,
      slug: plan ? prev.slug : generateSlug(name), // Only auto-generate for new plans
    }));
  };

  const handleAddFeature = () => {
    if (featureInput.trim()) {
      setFormData((prev) => ({
        ...prev,
        features: [...prev.features, featureInput.trim()],
      }));
      setFeatureInput('');
    }
  };

  const handleRemoveFeature = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index),
    }));
  };

  const handleFeatureKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddFeature();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = {
        name: formData.name,
        slug: formData.slug,
        price: parseFloat(formData.price),
        billingPeriod: formData.billingPeriod,
        monthlyBuildCredits: formData.monthlyBuildCredits,
        maxProjects: formData.maxProjects ? parseInt(formData.maxProjects, 10) : null,
        features: formData.features.length > 0 ? formData.features : null,
        isActive: formData.isActive,
        isPopular: formData.isPopular,
        sortOrder: formData.sortOrder,
      };

      await onSave(payload);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save plan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-6 max-w-2xl w-full mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-2xl font-bold text-slate-900">
              {plan ? 'Edit Plan' : 'Create New Plan'}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              {plan ? 'Update plan details and pricing' : 'Add a new subscription plan'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-slate-400">close</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name */}
          <Input
            label="Plan Name"
            value={formData.name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. Professional"
            required
          />

          {/* Slug */}
          <Input
            label="Slug"
            value={formData.slug}
            onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
            placeholder="e.g. professional"
            helperText="URL-friendly identifier (auto-generated from name)"
            required
          />

          {/* Price and Billing Period */}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Price (USD)"
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
              placeholder="49.99"
              required
            />
            <Select
              label="Billing Period"
              value={formData.billingPeriod}
              onChange={(e) => setFormData((prev) => ({ ...prev, billingPeriod: e.target.value }))}
              required
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="lifetime">Lifetime</option>
            </Select>
          </div>

          {/* Credits and Projects */}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Monthly Build Credits"
              type="number"
              value={formData.monthlyBuildCredits}
              onChange={(e) => setFormData((prev) => ({ ...prev, monthlyBuildCredits: e.target.value }))}
              placeholder="1000"
              helperText="Use 9223372036854775807 for unlimited"
              required
            />
            <Input
              label="Max Projects"
              type="number"
              value={formData.maxProjects}
              onChange={(e) => setFormData((prev) => ({ ...prev, maxProjects: e.target.value }))}
              placeholder="Leave empty for unlimited"
            />
          </div>

          {/* Features (Tag Input) */}
          <div>
            <label className="text-sm font-medium text-[var(--text-primary)] mb-1.5 block">
              Features
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={featureInput}
                onChange={(e) => setFeatureInput(e.target.value)}
                onKeyDown={handleFeatureKeyDown}
                placeholder="Add a feature and press Enter"
                className="flex-1 h-9 px-3 rounded-md text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-input)] focus:outline-none focus:border-[var(--border-focus)] focus:shadow-[var(--shadow-focus)]"
              />
              <button
                type="button"
                onClick={handleAddFeature}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-md text-sm font-semibold hover:bg-slate-200 transition-all"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.features.map((feature, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium"
                >
                  {feature}
                  <button
                    type="button"
                    onClick={() => handleRemoveFeature(idx)}
                    className="hover:text-error transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Sort Order */}
          <Input
            label="Sort Order"
            type="number"
            value={formData.sortOrder.toString()}
            onChange={(e) => setFormData((prev) => ({ ...prev, sortOrder: parseInt(e.target.value, 10) || 0 }))}
            placeholder="0"
            helperText="Lower numbers appear first"
            required
          />

          {/* Toggles */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-[var(--text-primary)]">Active</label>
                <p className="text-xs text-slate-500">Plan is visible and available for subscription</p>
              </div>
              <Switch
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isActive: checked }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-[var(--text-primary)]">Most Popular</label>
                <p className="text-xs text-slate-500">Highlight this plan with special styling</p>
              </div>
              <Switch
                checked={formData.isPopular}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isPopular: checked }))}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-slate-700 bg-slate-100 font-semibold text-sm hover:bg-slate-200 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {saving && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {saving ? 'Saving...' : plan ? 'Update Plan' : 'Create Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
