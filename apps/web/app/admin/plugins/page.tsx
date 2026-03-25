'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { PluginCard, type Plugin } from '@/components/admin/billing/PluginCard';
import { PluginConfigModal } from '@/components/admin/billing/PluginConfigModal';

export default function AdminPluginsPage() {
  const { data: session } = useSession();
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [loading, setLoading] = useState(true);
  const [configuringPlugin, setConfiguringPlugin] = useState<Plugin | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const token = (session as any)?.user?.accessToken;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const fetchPlugins = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plugins`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      setPlugins(data.data ?? []);
    } catch {
      setPlugins([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlugins();
  }, [token]);

  const handleToggle = async (slug: string, active: boolean) => {
    if (!token) return;
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plugins/${slug}/toggle`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ active }),
      }
    );

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error?.message || 'Failed to toggle plugin');
    }

    // Optimistic update
    setPlugins((prev) =>
      prev.map((p) =>
        p.slug === slug ? { ...p, status: active ? 'active' : 'inactive' } : p
      )
    );
    showToast(`${slug} ${active ? 'activated' : 'deactivated'}`);
  };

  const handleSaveConfig = async (slug: string, config: Record<string, string>) => {
    if (!token) throw new Error('Not authenticated');

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/plugins/${slug}/config`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      }
    );

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error?.message || 'Failed to save config');
    }

    await fetchPlugins();
    showToast('Configuration saved');
  };

  const activeCount = plugins.filter((p) => p.status === 'active').length;

  return (
    <div className="flex-1 overflow-y-auto px-8 py-10">
      {/* Header */}
      <div className="mb-10">
        <nav className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-2 font-mono">
          <span>ADMIN</span>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-primary">PLUGINS</span>
        </nav>
        <h1 className="text-4xl font-black tracking-tight text-on-background mb-2">
          Payment Gateways
        </h1>
        <p className="text-on-surface-variant max-w-2xl leading-relaxed">
          Connect and manage your global payment infrastructure. Enable specific providers to handle
          subscriptions and one-time transactions for your users.
        </p>
      </div>

      {/* Plugin Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-surface-container-lowest rounded-2xl p-6 h-64 animate-pulse" />
          ))}
        </div>
      ) : plugins.length === 0 ? (
        <div className="text-center py-16">
          <span className="material-symbols-outlined text-6xl text-slate-300 mb-4">extension</span>
          <p className="text-slate-400 text-sm">No payment gateway plugins found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plugins.map((plugin) => (
            <PluginCard
              key={plugin.slug}
              plugin={plugin}
              onToggle={handleToggle}
              onConfigure={setConfiguringPlugin}
            />
          ))}
        </div>
      )}

      {/* Footer Stats */}
      <div className="mt-16 pt-8 border-t border-surface-container-high grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500 mb-1">
            Total Plugins
          </p>
          <p className="text-2xl font-black text-on-surface">{plugins.length}</p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500 mb-1">
            Active Now
          </p>
          <p className="text-2xl font-black text-emerald-600">{activeCount}</p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500 mb-1">
            Monthly Volume
          </p>
          <p className="text-2xl font-black text-on-surface">$142.8k</p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500 mb-1">
            Success Rate
          </p>
          <p className="text-2xl font-black text-primary">99.9%</p>
        </div>
      </div>

      {/* Config Modal */}
      {configuringPlugin && (
        <PluginConfigModal
          plugin={configuringPlugin}
          onClose={() => setConfiguringPlugin(null)}
          onSave={handleSaveConfig}
        />
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-on-surface text-inverse-on-surface px-5 py-3 rounded-xl shadow-xl text-sm font-medium animate-fade-in">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
