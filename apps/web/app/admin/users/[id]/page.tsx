'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Skeleton } from '@/components/ui/skeleton';

type Tab = 'profile' | 'activity' | 'projects' | 'billing' | 'plugins';

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function AdminUserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const userId = params.id as string;
  const token = (session as any)?.user?.accessToken;

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('profile');

  // Edit User Modal
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [saving, setSaving] = useState(false);

  // Suspend / Activate confirmation modals
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [activateOpen, setActivateOpen] = useState(false);
  const [actioning, setActioning] = useState(false);

  // Grant Credits Modal
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [creditAmount, setCreditAmount] = useState('');
  const [creditReason, setCreditReason] = useState('');
  const [grantingCredits, setGrantingCredits] = useState(false);

  useEffect(() => {
    if (token) fetchUser();
  }, [userId, token]);

  const fetchUser = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (data.data) {
        setUser(data.data);
      }
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = () => {
    setEditName(user.name ?? '');
    setEditEmail(user.email ?? '');
    setEditRole(user.role ?? 'user');
    setEditStatus(user.status ?? 'active');
    setEditOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users/${userId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ name: editName, email: editEmail, role: editRole, status: editStatus }),
        }
      );
      await fetchUser();
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const confirmSuspend = async () => {
    setActioning(true);
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users/${userId}/suspend`,
        { method: 'POST', headers: { Authorization: `Bearer ${token}` } }
      );
      setSuspendOpen(false);
      await fetchUser();
    } finally {
      setActioning(false);
    }
  };

  const confirmActivate = async () => {
    setActioning(true);
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users/${userId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status: 'active' }),
        }
      );
      setActivateOpen(false);
      await fetchUser();
    } finally {
      setActioning(false);
    }
  };

  const handleImpersonate = async () => {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users/${userId}/impersonate`,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json();
    if (data.data?.token) router.push('/dashboard');
  };

  const handleGrantCredits = async () => {
    if (!creditAmount || !creditReason) return;
    setGrantingCredits(true);
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/users/${userId}/build-credits/adjust`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ amount: Number(creditAmount), reason: creditReason }),
        }
      );
      setCreditAmount('');
      setCreditReason('');
      setCreditsOpen(false);
      await fetchUser();
    } finally {
      setGrantingCredits(false);
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'profile', label: 'Profile Details' },
    { key: 'activity', label: 'Activity Logs' },
    { key: 'projects', label: 'Build Projects' },
    { key: 'billing', label: 'Billing History' },
    { key: 'plugins', label: 'Connected Plugins' },
  ];

  if (loading) {
    return (
      <div className="px-8 py-10 max-w-6xl mx-auto space-y-8">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid grid-cols-12 gap-8">
          <div className="col-span-8 space-y-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
          <div className="col-span-4 space-y-6">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="px-8 py-10 flex items-center justify-center h-96">
        <p className="text-slate-400 font-mono text-sm">User not found.</p>
      </div>
    );
  }

  const credits = Number(user.buildCredits ?? 0);
  const planCredits = user.plan?.monthlyBuildCredits ?? credits;
  const creditPct = planCredits > 0 ? Math.min(Math.round((credits / planCredits) * 100), 100) : 0;
  const isActive = user.status === 'active';

  return (
    <div className="px-8 py-10 max-w-6xl mx-auto">
      {/* Edit User Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-on-surface">Edit User</h2>
              <button onClick={() => setEditOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <span className="material-symbols-outlined text-slate-400">close</span>
              </button>
            </div>
            <div className="px-8 py-8 overflow-y-auto max-h-[calc(100vh-200px)]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                <div className="space-y-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Full Name</label>
                  <input
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                    type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Email Address</label>
                  <input
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                    type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">User Role</label>
                  <select
                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all outline-none appearance-none"
                    value={editRole} onChange={(e) => setEditRole(e.target.value)}
                  >
                    <option value="admin">Administrator</option>
                    <option value="user">Member</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Account Status</label>
                  <select
                    className={`w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary/20 transition-all outline-none appearance-none ${editStatus === 'active' ? 'text-emerald-600' : 'text-rose-600'}`}
                    value={editStatus} onChange={(e) => setEditStatus(e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Subscription Plan
                    <span className="ml-2 text-amber-500 normal-case font-normal">— Not available (Sprint 3)</span>
                  </label>
                  <input
                    className="w-full bg-slate-100 border-none rounded-xl px-4 py-3 text-sm font-medium text-slate-400 outline-none cursor-not-allowed"
                    type="text" value={user.plan?.name ?? 'No Plan'} disabled
                  />
                </div>
              </div>
            </div>
            <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button onClick={() => setEditOpen(false)} className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-200/50 transition-all active:scale-95">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2.5 rounded-xl font-bold text-sm bg-primary text-on-primary hover:opacity-90 shadow-md shadow-primary/20 transition-all active:scale-95 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grant Credits Modal */}
      {creditsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Adjust Credits</h3>
              <button onClick={() => setCreditsOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Adjustment Amount</label>
                <div className="relative">
                  <input
                    className="w-full bg-slate-50 border-none rounded-xl pl-4 pr-12 py-3 text-sm font-bold focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                    type="number" placeholder="e.g. 500 or -200"
                    value={creditAmount} onChange={(e) => setCreditAmount(e.target.value)}
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 font-mono">CR</span>
                </div>
                <p className="text-[10px] text-slate-400">Use negative values to deduct credits from the user account.</p>
              </div>
              <div className="space-y-2">
                <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Reason for Adjustment</label>
                <textarea
                  className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-primary/20 transition-all outline-none min-h-[100px] resize-none"
                  placeholder="Required: Provide a brief explanation for this credit change..."
                  value={creditReason} onChange={(e) => setCreditReason(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="px-6 py-5 bg-slate-50/50 flex gap-3">
              <button
                onClick={() => setCreditsOpen(false)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleGrantCredits}
                disabled={grantingCredits || !creditAmount || !creditReason}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-on-primary bg-primary hover:opacity-90 transition-all shadow-md shadow-primary/20 active:scale-95 disabled:opacity-50"
              >
                {grantingCredits ? 'Applying...' : 'Apply Adjustment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend Confirmation Modal */}
      {suspendOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="material-symbols-outlined text-rose-600 text-3xl">warning</span>
              </div>
              <h3 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">Suspend Account?</h3>
              <p className="text-slate-500 font-medium leading-relaxed">
                This will prevent the user from logging in and building projects. Their active sites will remain live. You can activate the account at any time.
              </p>
            </div>
            <div className="p-6 bg-slate-50 flex flex-col sm:flex-row-reverse gap-3">
              <button
                onClick={confirmSuspend}
                disabled={actioning}
                className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-colors shadow-lg shadow-rose-200 active:scale-95 disabled:opacity-60"
              >
                {actioning ? 'Suspending...' : 'Suspend User'}
              </button>
              <button
                onClick={() => setSuspendOpen(false)}
                className="flex-1 py-3 px-4 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors active:scale-95"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Activate Confirmation Modal */}
      {activateOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/40 backdrop-blur-sm">
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-50 flex-shrink-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-emerald-600">how_to_reg</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-extrabold text-slate-900 mb-2">Activate Account?</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    This will restore full platform access for the user immediately. They will be able to log in and resume their build projects.
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 px-6 py-4 flex flex-row-reverse gap-3">
              <button
                onClick={confirmActivate}
                disabled={actioning}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-all active:scale-95 shadow-lg shadow-emerald-200 disabled:opacity-60"
              >
                {actioning ? 'Activating...' : 'Activate User'}
              </button>
              <button
                onClick={() => setActivateOpen(false)}
                className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-bold rounded-xl transition-all active:scale-95"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-8 font-mono text-xs text-slate-400 font-semibold uppercase tracking-wider">
        <button onClick={() => router.push('/admin/users')} className="hover:text-primary transition-colors">
          Users
        </button>
        <span className="material-symbols-outlined text-[10px]">chevron_right</span>
        <span className="text-slate-900">User Details</span>
        <span className="material-symbols-outlined text-[10px]">chevron_right</span>
        <span className="text-slate-400">#{String(user.id).padStart(5, '0')}</span>
      </nav>

      {/* Profile Header */}
      <div className="relative mb-10 flex flex-col md:flex-row items-start md:items-center gap-8">
        <div className="relative shrink-0">
          <div className="w-32 h-32 rounded-2xl bg-surface-container-highest overflow-hidden p-1 shadow-lg ring-4 ring-white flex items-center justify-center">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className={`w-full h-full object-cover rounded-xl ${!isActive ? 'grayscale opacity-75' : ''}`} />
            ) : (
              <span className={`text-4xl font-black ${isActive ? 'text-primary' : 'text-slate-400'}`}>{getInitials(user.name)}</span>
            )}
          </div>
          {isActive ? (
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-emerald-500 rounded-full border-4 border-white flex items-center justify-center shadow-md">
              <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
            </div>
          ) : (
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-rose-500 rounded-full border-4 border-white flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-white text-[12px]">block</span>
            </div>
          )}
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="text-4xl font-extrabold tracking-tight text-on-surface">{user.name}</h1>
            {user.plan?.name && (
              <span className="px-3 py-1 bg-violet-100 text-violet-700 text-[10px] font-mono font-bold uppercase rounded-full">
                {user.plan.name}
              </span>
            )}
            <span className={`px-3 py-1 text-[10px] font-mono font-bold uppercase rounded-full ${isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'}`}>
              {user.status}
            </span>
          </div>
          <p className="text-slate-500 font-medium mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">mail</span>
            {user.email}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={openEditModal}
              className="bg-primary text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all hover:opacity-90 active:scale-95 shadow-md shadow-primary/20"
            >
              <span className="material-symbols-outlined text-sm">edit</span>
              Edit User
            </button>
            <button
              onClick={handleImpersonate}
              className="bg-surface-container-highest text-on-surface px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all hover:bg-surface-container-high active:scale-95"
            >
              <span className="material-symbols-outlined text-sm">personal_video</span>
              Impersonate
            </button>
            <button
              onClick={isActive ? () => setSuspendOpen(true) : () => setActivateOpen(true)}
              className={`px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95 ${
                isActive
                  ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                  : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
              }`}
            >
              <span className="material-symbols-outlined text-sm">
                {isActive ? 'block' : 'check_circle'}
              </span>
              {isActive ? 'Suspend Account' : 'Activate Account'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-8 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-6 py-4 text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
              tab === t.key ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Profile Details */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left col */}
          <div className="lg:col-span-8 space-y-8">
            {/* Personal Info */}
            <div className="bg-surface-container-lowest p-8 rounded-2xl shadow-sm">
              <h2 className="text-xl font-extrabold text-on-surface mb-8">Personal Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                <div className="space-y-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Full Name</label>
                  <div className="w-full bg-slate-50 rounded-xl px-4 py-3 text-sm font-medium text-slate-700">{user.name}</div>
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Email Address</label>
                  <div className="w-full bg-slate-50 rounded-xl px-4 py-3 text-sm font-medium text-slate-700">{user.email}</div>
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">User Role</label>
                  <div className="w-full bg-slate-50 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 capitalize">{user.role}</div>
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Account Status</label>
                  <div className="flex items-center gap-3 py-3">
                    <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    <span className={`text-sm font-bold ${isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Plan + Credits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-surface-container-lowest p-8 rounded-2xl shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Current Plan</h3>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-violet-600 flex items-center justify-center text-white">
                      <span className="material-symbols-outlined">rocket_launch</span>
                    </div>
                    <div>
                      <div className="text-lg font-black text-slate-900 leading-tight">{user.plan?.name ?? 'No Plan'}</div>
                      <div className="text-xs text-slate-500 font-medium">
                        {user.plan ? 'Active subscription' : 'No active subscription'}
                      </div>
                    </div>
                  </div>
                </div>
                <button className="w-full py-3 rounded-xl border border-slate-100 text-sm font-bold hover:bg-slate-50 transition-colors">
                  Manage Subscription
                </button>
              </div>

              <div className="bg-surface-container-lowest p-8 rounded-2xl shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Build Credits</h3>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-black text-slate-900">
                      {credits.toLocaleString()}{' '}
                      <span className="text-slate-400 text-sm font-normal">/ {planCredits.toLocaleString()}</span>
                    </span>
                    <span className="text-emerald-600 text-xs font-bold bg-emerald-50 px-2 py-1 rounded">{creditPct}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${creditPct}%` }} />
                  </div>
                </div>
                <button
                  onClick={() => setCreditsOpen(true)}
                  className="w-full py-3 rounded-xl border border-slate-100 text-sm font-bold hover:bg-slate-50 transition-colors"
                >
                  Grant Credits
                </button>
              </div>
            </div>
          </div>

          {/* Right col */}
          <div className="lg:col-span-4 space-y-8">
            {/* System Statistics */}
            <div className="bg-slate-900 text-white p-8 rounded-2xl shadow-xl">
              <h3 className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6">System Statistics</h3>
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-slate-300">Total Projects</span>
                  <span className="font-mono text-sm font-bold">
                    {user._count?.projects ?? <span className="text-slate-500">—</span>}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-slate-300">Uptime Rate</span>
                  <span className="font-mono text-xs font-bold text-slate-500">Not available — Sprint 6</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-slate-300">API Calls (24h)</span>
                  <span className="font-mono text-xs font-bold text-slate-500">Not available — Sprint 6</span>
                </div>
                <div className="pt-4 border-t border-slate-800">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-slate-400">Account Health</span>
                    <span className={`text-xs font-mono ${isActive ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>
                  <div className="w-full h-1 bg-slate-800 rounded-full">
                    <div className={`h-full rounded-full ${isActive ? 'bg-emerald-500 w-full' : 'bg-rose-500 w-1/3'}`} />
                  </div>
                </div>
              </div>
            </div>

            {/* Security Context */}
            <div className="bg-surface-container-lowest p-8 rounded-2xl shadow-sm">
              <h3 className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6">Security Context</h3>
              <div className="space-y-6">
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Last Login</div>
                  <div className="text-sm font-bold text-slate-900">
                    Not available — Sprint 5+
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    IP tracking not implemented
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Email Verified</div>
                  <div className={`flex items-center gap-2 ${user.emailVerifiedAt ? 'text-emerald-600' : 'text-amber-500'}`}>
                    <span className="material-symbols-outlined text-sm">
                      {user.emailVerifiedAt ? 'verified_user' : 'pending'}
                    </span>
                    <span className="text-sm font-bold">
                      {user.emailVerifiedAt ? 'Verified' : 'Not verified'}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Member Since</div>
                  <div className="text-sm font-bold text-slate-900">
                    {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
                  </div>
                </div>
                <div className="relative group">
                  <button
                    disabled
                    title="2FA not implemented — R&D Sprint 6+"
                    className="w-full py-3 rounded-xl bg-slate-100 text-slate-400 text-sm font-bold cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    Reset Security Keys
                    <span className="px-1.5 py-0.5 bg-amber-100 text-amber-600 text-[9px] font-mono font-bold rounded uppercase">R&D</span>
                  </button>
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-slate-800 text-white text-[10px] rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    2FA not implemented — R&D Sprint 6+
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Other tabs — not available yet */}
      {tab !== 'profile' && (
        <div className="flex items-center justify-center h-64 bg-surface-container-lowest rounded-2xl">
          <div className="text-center space-y-2">
            <span className="material-symbols-outlined text-4xl text-slate-300">hourglass_empty</span>
            <p className="text-slate-400 font-mono text-sm">Not available — Sprint 4/6</p>
          </div>
        </div>
      )}
    </div>
  );
}
