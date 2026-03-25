'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { AdminStatsDto } from '@/types/admin';

interface SystemHealth {
  db: 'connected' | 'error';
  redis: 'connected' | 'error';
  nodeVersion: string;
  buildId: string;
}

export default function AdminOverviewPage() {
  const { data: session, status } = useSession();
  const [stats, setStats] = useState<AdminStatsDto | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = (session?.user as any)?.accessToken;
        const headers = { Authorization: `Bearer ${token}` };
        const base = process.env.NEXT_PUBLIC_API_URL;

        const [statsRes, healthRes] = await Promise.all([
          fetch(`${base}/api/v1/admin/stats/overview`, { headers }),
          fetch(`${base}/api/v1/admin/stats/system-health`, { headers }),
        ]);

        if (statsRes.ok) {
          const data = await statsRes.json();
          setStats(data.data);
        } else {
          setError(true);
        }

        if (healthRes.ok) {
          const data = await healthRes.json();
          setHealth(data.data);
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    if ((session?.user as any)?.accessToken) {
      fetchStats();
    } else if (status !== 'loading') {
      setLoading(false);
    }
  }, [session, status]);

  if (loading) {
    return (
      <div className="px-8 py-10 space-y-8">
        <div className="flex justify-between items-end">
          <div>
            <div className="h-9 w-48 bg-surface-container-high rounded-xl animate-pulse" />
            <div className="h-4 w-64 bg-surface-container rounded-lg animate-pulse mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-3xl bg-surface-container-highest" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-on-surface-variant font-mono text-sm">Failed to load stats</p>
      </div>
    );
  }

  // Derive real X-axis labels from dailyRevenue dates
  const revenueLabels = deriveMonthLabels(stats.dailyRevenue.map((d) => d.date));
  // Derive real Y-axis max from revenue data
  const revenueMax = stats.dailyRevenue.length > 0
    ? Math.max(...stats.dailyRevenue.map((d) => d.amount), 1)
    : null;

  return (
    <div className="px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-on-background">System Pulse</h2>
          <p className="text-on-surface-variant font-mono text-sm mt-1">Real-time infrastructure &amp; business metrics.</p>
        </div>
      </div>

      {/* Stats Cards — all values from API */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon="group"
          iconColor="text-primary"
          label="Total Users"
          value={stats.totalUsers.toLocaleString()}
        />
        <StatCard
          icon="credit_card"
          iconColor="text-secondary"
          label="Active Subs"
          value={stats.activeSubscriptions.toLocaleString()}
        />
        <StatCard
          icon="payments"
          iconColor="text-tertiary"
          label="MRR (USD)"
          value={`$${stats.mrr.toLocaleString()}`}
        />
        <StatCard
          icon="bolt"
          iconColor="text-white"
          label="Builds Today"
          value={stats.buildsToday.toLocaleString()}
          highlight
        />
      </div>

      {/* Charts — real data only, no fallback curves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Revenue Over Time */}
        <div className="bg-surface-container-low p-6 rounded-3xl flex flex-col gap-6">
          <div>
            <h3 className="text-lg font-bold">Revenue Over Time</h3>
            <p className="text-xs text-on-surface-variant font-mono uppercase">Daily revenue — last 30 days</p>
          </div>
          {stats.dailyRevenue.length === 0 ? (
            <NoData label="No revenue data yet" />
          ) : (
            <div className="flex-1 min-h-[240px] relative px-2">
              <div className="absolute inset-x-6 bottom-12 top-6">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={buildAreaPath(stats.dailyRevenue.map((d) => d.amount))} fill="url(#revenueGradient)" />
                  <path d={buildLinePath(stats.dailyRevenue.map((d) => d.amount))} fill="none" stroke="#7c3aed" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="100" cy={getLastY(stats.dailyRevenue.map((d) => d.amount))} r="3" fill="#7c3aed" />
                </svg>
              </div>
              {/* X-axis: real month labels derived from data */}
              <div className="absolute inset-x-6 bottom-2 flex justify-between text-[10px] font-mono text-slate-400">
                {revenueLabels.map((l, i) => <span key={i}>{l}</span>)}
              </div>
              {/* Y-axis: real max value */}
              <div className="absolute left-0 top-6 bottom-12 flex flex-col justify-between text-[10px] font-mono text-slate-400">
                <span>{formatAmount(revenueMax!)}</span>
                <span>{formatAmount(revenueMax! / 2)}</span>
                <span>0</span>
              </div>
            </div>
          )}
        </div>

        {/* Builds Per Day */}
        <div className="bg-surface-container-low p-6 rounded-3xl flex flex-col gap-6">
          <div>
            <h3 className="text-lg font-bold">Builds Per Day</h3>
            <p className="text-xs text-on-surface-variant font-mono uppercase">Daily builds — last 7 days</p>
          </div>
          {stats.dailyBuilds.length === 0 ? (
            <NoData label="No build data yet" />
          ) : (
            <div className="flex-1 min-h-[240px] flex items-end justify-between gap-3 px-2">
              {buildBarData(stats.dailyBuilds).map((bar, i) => (
                <div key={i} className="flex flex-col items-center gap-2 flex-1">
                  <div
                    className={`w-full rounded-t-lg relative group ${bar.isHighest ? 'bg-primary shadow-lg' : 'bg-surface-container-highest'}`}
                    style={{ height: `${bar.heightPct}%`, minHeight: '4px' }}
                  >
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {bar.label}
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono ${bar.isHighest ? 'font-bold text-primary' : 'text-slate-400'}`}>{bar.day}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Weekly Performance — real data, no fake sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Live Activity Feed — NOT available from API yet */}
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold">Live Activity Feed</h3>
            <span className="text-[10px] font-mono text-slate-400 bg-surface-container px-2 py-1 rounded">Not available — Sprint 6</span>
          </div>
          <div className="bg-surface-container-low rounded-3xl p-6 flex items-center justify-center min-h-[200px]">
            <div className="text-center space-y-2">
              <span className="material-symbols-outlined text-3xl text-on-surface-variant">history</span>
              <p className="text-sm text-on-surface-variant font-mono">Activity feed coming in Sprint 6</p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-xl font-bold">Weekly Performance</h3>
          <div className="bg-surface-container-highest rounded-3xl p-6 space-y-6">
            {/* New Users — real data */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-slate-400">group</span>
                  <span className="text-sm font-medium">New users this week</span>
                </div>
                <span className="text-sm font-bold text-primary">{stats.newUsersThisWeek.toLocaleString()}</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: stats.totalUsers > 0 ? `${Math.min((stats.newUsersThisWeek / stats.totalUsers) * 100 * 10, 100)}%` : '0%' }}
                />
              </div>
            </div>

            {/* Credits Used — real data */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-slate-400">token</span>
                  <span className="text-sm font-medium">Credits used today</span>
                </div>
                <span className="text-sm font-bold text-secondary">{formatCredits(stats.creditsUsedToday)}</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-secondary rounded-full"
                  style={{ width: stats.creditsUsedToday > 0 ? `${Math.min((stats.creditsUsedToday / 400000) * 100, 100)}%` : '0%' }}
                />
              </div>
            </div>

            {/* API Health — not available from API */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-slate-400">dns</span>
                  <span className="text-sm font-medium">API Health</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400 bg-surface-container px-2 py-0.5 rounded">Not available</span>
              </div>
              <p className="text-[10px] text-on-surface-variant font-mono uppercase">Health monitoring — Sprint 5</p>
            </div>
          </div>

          {/* AI Processing Load — not available from API */}
          <div className="bg-surface-container-highest rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-on-surface-variant">memory</span>
              <h4 className="font-bold text-sm">AI Processing Load</h4>
            </div>
            <p className="text-xs text-on-surface-variant font-mono">Not available — Sprint 4</p>
          </div>
        </div>
      </div>
      {/* System Health Footer — real data from /admin/stats/system-health */}
      <div className="bg-surface-container-low p-4 rounded-2xl flex flex-wrap gap-8 items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${!health ? 'bg-slate-300 animate-pulse' : health.db === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span className="text-xs font-mono">
              DB: {!health ? '...' : health.db === 'connected' ? 'Connected' : 'Error'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${!health ? 'bg-slate-300 animate-pulse' : health.redis === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span className="text-xs font-mono">
              Redis: {!health ? '...' : health.redis === 'connected' ? 'Connected' : 'Error'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${!health ? 'bg-slate-300' : 'bg-emerald-500'}`} />
            <span className="text-xs font-mono">Auth: OK</span>
          </div>
        </div>
        <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
          {health
            ? `Node version: ${health.nodeVersion} • Build ID: ${health.buildId}`
            : <span className="animate-pulse">Loading...</span>
          }
        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────

function StatCard({
  icon, iconColor, label, value, highlight,
}: {
  icon: string; iconColor: string; label: string; value: string; highlight?: boolean;
}) {
  if (highlight) {
    return (
      <div className="bg-primary text-white p-6 rounded-3xl transition-all duration-300">
        <div className="flex justify-between items-start mb-4">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-white">
            <span className="material-symbols-outlined">{icon}</span>
          </div>
        </div>
        <p className="text-on-primary-container text-xs font-mono uppercase tracking-wider">{label}</p>
        <h3 className="text-2xl font-black mt-1">{value}</h3>
      </div>
    );
  }
  return (
    <div className="bg-surface-container-highest p-6 rounded-3xl hover:bg-surface-container-high transition-all duration-300">
      <div className="flex justify-between items-start mb-4">
        <div className={`w-12 h-12 bg-white rounded-2xl flex items-center justify-center ${iconColor} shadow-sm`}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
      </div>
      <p className="text-on-surface-variant text-xs font-mono uppercase tracking-wider">{label}</p>
      <h3 className="text-2xl font-black mt-1">{value}</h3>
    </div>
  );
}

function NoData({ label }: { label: string }) {
  return (
    <div className="flex-1 min-h-[200px] flex items-center justify-center">
      <div className="text-center space-y-2">
        <span className="material-symbols-outlined text-3xl text-on-surface-variant">bar_chart</span>
        <p className="text-xs text-on-surface-variant font-mono">{label}</p>
      </div>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────

function formatCredits(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toString();
}

function formatAmount(n: number): string {
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(0)}k`;
  return `$${Math.round(n)}`;
}

function deriveMonthLabels(dates: string[]): string[] {
  if (!dates.length) return [];
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  // Pick ~6 evenly spaced labels
  const step = Math.max(1, Math.floor(dates.length / 5));
  const indices = [0];
  for (let i = step; i < dates.length - 1; i += step) indices.push(i);
  indices.push(dates.length - 1);
  return [...new Set(indices)].map((i) => {
    const d = new Date(dates[i]);
    return months[d.getMonth()];
  });
}

function getLastY(values: number[]): number {
  if (!values.length) return 50;
  const max = Math.max(...values, 1);
  return 100 - (values[values.length - 1] / max) * 90;
}

function buildBarData(dailyBuilds: Array<{ date: string; count: number }>) {
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const last7 = dailyBuilds.slice(-7);
  const values = last7.map((d) => d.count ?? 0);
  const max = Math.max(...values, 1);
  return last7.map((d, i) => {
    const date = new Date(d.date);
    const dayLabel = days[date.getDay() === 0 ? 6 : date.getDay() - 1];
    return {
      day: dayLabel ?? days[i % 7],
      heightPct: Math.max(Math.round((d.count / max) * 90), 2),
      isHighest: d.count === max,
      label: d.count.toLocaleString(),
    };
  });
}

function buildLinePath(values: number[]): string {
  if (values.length < 2) return '';
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 100;
    const y = 100 - (v / max) * 90;
    return `${x},${y}`;
  });
  return `M${pts.join(' L')}`;
}

function buildAreaPath(values: number[]): string {
  const line = buildLinePath(values);
  if (!line) return '';
  return `${line} L100,100 L0,100 Z`;
}
