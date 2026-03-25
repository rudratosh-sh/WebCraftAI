'use client';

import { useState, useEffect } from 'react';
import type { Plugin } from './PluginCard';

interface ConfigSchemaField {
  name: string;
  label: string;
  type: 'text' | 'password';
  required?: boolean;
  sensitive?: boolean;
}

interface PluginConfigModalProps {
  plugin: Plugin;
  onClose: () => void;
  onSave: (slug: string, config: Record<string, string>) => Promise<void>;
  domain?: string;
}

const PLUGIN_ICONS: Record<string, string> = {
  stripe: 'payments',
  paypal: 'account_balance_wallet',
  'bank-transfer': 'account_balance',
  'bank_transfer': 'account_balance',
};

export function PluginConfigModal({ plugin, onClose, onSave, domain }: PluginConfigModalProps) {
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const schema: ConfigSchemaField[] =
    (plugin.metadata as any)?.configSchema ?? [];

  const webhookDomain = domain || (typeof window !== 'undefined' ? window.location.hostname : 'yourdomain.com');
  const webhookUrl = `https://${webhookDomain}/api/v1/webhooks/${plugin.slug}`;

  // Pre-fill with existing config (masked values stay as-is)
  useEffect(() => {
    if (plugin.config) {
      const prefilled: Record<string, string> = {};
      for (const field of schema) {
        prefilled[field.name] = plugin.config[field.name] ?? '';
      }
      setFormData(prefilled);
    } else {
      const empty: Record<string, string> = {};
      for (const field of schema) {
        empty[field.name] = '';
      }
      setFormData(empty);
    }
  }, [plugin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Strip masked placeholder values — don't overwrite with ****
    const payload: Record<string, string> = {};
    for (const field of schema) {
      const val = formData[field.name] ?? '';
      // If the field is sensitive and the value is still the masked placeholder, skip it
      if (field.sensitive && val === '****') {
        // Keep existing value — send empty string to signal "no change"
        // The API should handle this; we omit the field
        continue;
      }
      payload[field.name] = val;
    }

    setSaving(true);
    try {
      await onSave(plugin.slug, payload);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const icon = PLUGIN_ICONS[plugin.slug] ?? 'extension';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/20 backdrop-blur-sm px-4">
      <div className="bg-surface-container-lowest w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5">
        {/* Header */}
        <div className="p-6 border-b border-surface-container-high flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
              <span className="material-symbols-outlined">{icon}</span>
            </div>
            <div>
              <h4 className="font-bold text-lg text-on-surface">Configure {plugin.name}</h4>
              <p className="text-xs text-on-surface-variant">Secure Gateway Connection</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit}>
          <div className="p-8 space-y-5">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-600">
                {error}
              </div>
            )}

            {schema.length === 0 ? (
              <p className="text-sm text-on-surface-variant text-center py-4">
                No configuration fields defined for this plugin.
              </p>
            ) : (
              schema.map((field) => (
                <div key={field.name} className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase tracking-wider text-slate-500 font-bold px-1">
                    {field.label}
                    {field.required && <span className="text-error ml-1">*</span>}
                  </label>
                  <input
                    type={field.type === 'password' ? 'password' : 'text'}
                    value={formData[field.name] ?? ''}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, [field.name]: e.target.value }))
                    }
                    required={field.required}
                    placeholder={field.sensitive && formData[field.name] === '****' ? '••••••••' : ''}
                    className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 text-sm font-mono focus:ring-2 focus:ring-primary/30 transition-all outline-none"
                  />
                </div>
              ))
            )}

            {/* Webhook URL hint */}
            <div className="bg-primary/5 p-4 rounded-xl flex gap-3">
              <span className="material-symbols-outlined text-primary text-xl shrink-0">info</span>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Set your Webhook URL to{' '}
                <span className="font-mono text-primary font-bold break-all">{webhookUrl}</span>{' '}
                in your {plugin.name} dashboard to receive payment confirmations.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 bg-surface-container-low flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:text-on-surface transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-2.5 bg-primary text-on-primary rounded-xl text-sm font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {saving && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
