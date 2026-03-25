'use client';

import { useState } from 'react';

interface ConfigSchemaField {
  name: string;
  label: string;
  type: 'text' | 'password';
  required?: boolean;
  sensitive?: boolean;
}

interface PluginMetadata {
  configSchema?: ConfigSchemaField[];
  description?: string;
}

export interface Plugin {
  id: number;
  name: string;
  slug: string;
  type: string;
  status: string;
  version?: string;
  config: Record<string, string> | null;
  metadata: PluginMetadata | null;
}

interface PluginCardProps {
  plugin: Plugin;
  onToggle: (slug: string, active: boolean) => Promise<void>;
  onConfigure: (plugin: Plugin) => void;
}

const PLUGIN_ICONS: Record<string, { icon: string; color: string; bgColor: string }> = {
  stripe: { icon: 'payments', color: 'text-primary', bgColor: 'bg-surface-container-high' },
  paypal: { icon: 'account_balance_wallet', color: 'text-secondary', bgColor: 'bg-surface-container-high' },
  'bank-transfer': { icon: 'account_balance', color: 'text-on-surface-variant', bgColor: 'bg-surface-container-high' },
  'bank_transfer': { icon: 'account_balance', color: 'text-on-surface-variant', bgColor: 'bg-surface-container-high' },
};

const PLUGIN_DESCRIPTIONS: Record<string, string> = {
  stripe: 'Accept credit cards, digital wallets, and local payment methods worldwide.',
  paypal: 'Enable fast checkout with PayPal, Venmo, and PayPal Credit globally.',
  'bank-transfer': 'Manual wire transfers and SEPA payments for enterprise clients.',
  'bank_transfer': 'Manual wire transfers and SEPA payments for enterprise clients.',
};

export function PluginCard({ plugin, onToggle, onConfigure }: PluginCardProps) {
  const [toggling, setToggling] = useState(false);

  const isActive = plugin.status === 'active';
  const isConfigured = plugin.config !== null && Object.keys(plugin.config).length > 0;

  const iconInfo = PLUGIN_ICONS[plugin.slug] ?? {
    icon: 'extension',
    color: 'text-on-surface-variant',
    bgColor: 'bg-surface-container-high',
  };

  const description =
    (plugin.metadata as any)?.description ||
    PLUGIN_DESCRIPTIONS[plugin.slug] ||
    'Payment gateway plugin.';

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggle(plugin.slug, !isActive);
    } finally {
      setToggling(false);
    }
  };

  const configureLabel = isConfigured ? (isActive ? 'Configure' : 'Edit Details') : 'Configure Now';
  const configureBtnClass = isConfigured
    ? 'w-full py-2.5 bg-surface-container-high text-on-surface font-semibold rounded-xl hover:bg-surface-container-highest transition-colors flex items-center justify-center gap-2 text-sm'
    : 'w-full py-2.5 bg-secondary text-on-secondary font-semibold rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2 text-sm';
  const configureIcon = isConfigured ? 'settings_input_component' : 'rocket_launch';

  return (
    <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden">
      {/* Decorative circle */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 group-hover:bg-primary/10 transition-colors pointer-events-none" />

      {/* Header: icon + toggle */}
      <div className="flex justify-between items-start mb-6">
        <div className={`h-12 w-12 ${iconInfo.bgColor} rounded-xl flex items-center justify-center ${iconInfo.color}`}>
          <span
            className="material-symbols-outlined text-3xl"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            {iconInfo.icon}
          </span>
        </div>

        <div className="flex flex-col items-end">
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={isActive}
              disabled={toggling}
              onChange={handleToggle}
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
          </label>
          <span
            className={`font-mono text-[9px] mt-1 uppercase font-bold ${
              isActive ? 'text-primary' : 'text-slate-400'
            }`}
          >
            {toggling ? '...' : isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Name + description */}
      <h3 className="text-lg font-bold text-on-surface mb-1">{plugin.name}</h3>
      <p className="text-sm text-on-surface-variant mb-4 line-clamp-2">{description}</p>

      {/* Status dot */}
      <div className="flex items-center gap-2 mb-6">
        <span
          className={`flex h-2 w-2 rounded-full ${
            isConfigured ? 'bg-emerald-500' : 'bg-amber-400'
          }`}
        />
        <span
          className={`font-mono text-[10px] font-medium tracking-tight ${
            isConfigured ? 'text-emerald-600' : 'text-amber-600'
          }`}
        >
          {isConfigured ? 'Configured' : 'Not configured'}
        </span>
      </div>

      {/* Configure button */}
      <button onClick={() => onConfigure(plugin)} className={configureBtnClass}>
        <span className="material-symbols-outlined text-sm">{configureIcon}</span>
        {configureLabel}
      </button>
    </div>
  );
}
