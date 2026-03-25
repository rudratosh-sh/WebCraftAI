'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { SettingsTabs } from '@/components/admin/SettingsTabs';

export default function AdminSettingsPage() {
  const { data: session } = useSession();
  const [settings, setSettings] = useState<Record<string, Record<string, any>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!(session as any)?.user?.accessToken) return;

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/settings`, {
      headers: { Authorization: `Bearer ${(session as any).user.accessToken}` },
    })
      .then((r) => r.json())
      .then((body) => setSettings(body.data ?? {}))
      .catch(() => setSettings({}))
      .finally(() => setLoading(false));
  }, [session]);

  if (loading) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-6">System Settings</h1>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-[var(--bg-surface-raised)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">System Settings</h1>
      <SettingsTabs initialSettings={settings ?? {}} />
    </div>
  );
}
