'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

/* ─── Shared shell components ─────────────────────────────────────── */
function TopNav() {
  return (
    <nav className="w-full border-b border-slate-100 bg-white py-3 sticky top-0 z-50">
      <div className="flex justify-between items-center px-6 w-full max-w-screen-2xl mx-auto">
        <div className="flex items-center gap-2">
          <Image src="/assets/images/logo-without-tagline.png" alt="WebCraft AI" width={130} height={36} className="object-contain h-8 w-auto" />
          <span className="bg-purple-50 text-[#630ed4] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Setup</span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          {['Documentation', 'Support', 'Community'].map((l) => (
            <a key={l} href="#" className="font-sans text-sm tracking-tight font-medium text-slate-500 hover:text-slate-900 transition-colors duration-200">{l}</a>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <button className="material-symbols-outlined text-slate-500 hover:bg-slate-50 p-2 rounded-full transition-all">help_outline</button>
          <button className="material-symbols-outlined text-slate-500 hover:bg-slate-50 p-2 rounded-full transition-all">settings</button>
        </div>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="w-full py-8 mt-auto border-t border-slate-100">
      <div className="flex flex-col md:flex-row justify-between items-center px-8 w-full max-w-7xl mx-auto gap-4">
        <p className="font-mono text-[10px] uppercase tracking-widest text-slate-400">© 2024 WebSwiftAI. All rights reserved.</p>
        <div className="flex gap-6">
          {['Privacy Policy', 'Terms of Service', 'Status'].map((l) => (
            <a key={l} href="#" className="font-mono text-[10px] uppercase tracking-widest text-slate-400 hover:text-violet-500 transition-opacity duration-300">{l}</a>
          ))}
        </div>
      </div>
    </footer>
  );
}

/* ─── Step 1 — Welcome ────────────────────────────────────────────── */
function Step1({ onNext }: { onNext: () => void }) {
  return (
    <main className="flex-grow flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute inset-0 -z-10 opacity-20 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[#630ed4] blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-[#c4a7ff] blur-[120px]" />
      </div>

      <div className="w-full max-w-[480px] bg-white rounded-2xl shadow-xl p-8 md:p-10" style={{ animation: 'deliberateFade 500ms cubic-bezier(0.4,0,0.2,1) forwards' }}>
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 bg-[#f0f3ff] rounded-2xl flex items-center justify-center mb-6">
            <span className="material-symbols-outlined text-[#630ed4] text-[48px]" style={{ fontVariationSettings: "'FILL' 1" }}>rocket_launch</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tighter text-[#151c27] mb-2">WebSwiftAI Setup</h1>
          <p className="text-[#4a4455] text-sm leading-relaxed max-w-[320px]">
            Welcome to the next generation of automated deployments. Let's get your environment ready.
          </p>
        </div>

        {/* Progress */}
        <div className="mb-10">
          <div className="flex justify-between items-end mb-3">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#630ed4] font-bold">Step 1 of 4</span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#4a4455]">Initialization</span>
          </div>
          <div className="h-1.5 w-full bg-[#e2e8f8] rounded-full overflow-hidden">
            <div className="h-full w-1/4 bg-gradient-to-r from-[#630ed4] to-[#7c3aed] rounded-full shadow-[0_0_12px_rgba(99,14,212,0.3)]" />
          </div>
        </div>

        {/* Prerequisites checklist */}
        <div className="space-y-3 mb-10">
          <h3 className="font-mono text-[11px] uppercase tracking-widest text-[#4a4455] font-semibold mb-4">Prerequisites Check</h3>
          {[
            { icon: 'database', color: 'text-emerald-600', label: 'PostgreSQL', sub: 'v14.0 or higher', done: true },
            { icon: 'memory', color: 'text-amber-600', label: 'Redis Cache', sub: 'Instance connection', done: false },
            { icon: 'cloud', color: 'text-violet-600', label: 'R2 Storage', sub: 'Bucket configuration', done: false },
          ].map((item) => (
            <div key={item.label} className="flex items-center p-4 bg-[#f0f3ff] rounded-xl hover:bg-[#e2e8f8] transition-colors">
              <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center mr-4">
                <span className={`material-symbols-outlined ${item.color} text-[20px]`}>{item.icon}</span>
              </div>
              <div className="flex-grow">
                <p className="text-sm font-semibold text-[#151c27]">{item.label}</p>
                <p className="text-[11px] text-[#4a4455] font-mono">{item.sub}</p>
              </div>
              <span className={`material-symbols-outlined ${item.done ? 'text-emerald-500' : 'text-[#ccc3d8]'}`} style={item.done ? { fontVariationSettings: "'FILL' 1" } : {}}>
                {item.done ? 'check_circle' : 'radio_button_unchecked'}
              </span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-4">
          <button onClick={onNext} className="w-full bg-[#630ed4] hover:bg-[#7c3aed] text-white font-semibold py-4 rounded-xl transition-all duration-200 active:scale-[0.98] shadow-lg shadow-purple-200">
            Begin setup
          </button>
          <button className="w-full bg-transparent hover:bg-[#e2e8f8] text-[#4a4455] font-mono text-[12px] uppercase tracking-widest py-3 rounded-xl transition-all">
            Read installation guide
          </button>
        </div>
      </div>
    </main>
  );
}

/* ─── Step 2 — Database ───────────────────────────────────────────── */
function Step2({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const [dbUrl, setDbUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState('');

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/install/database`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ databaseUrl: dbUrl }),
      });
      if (res.ok) { onNext(); }
      else setError('Connection failed. Check your URL and try again.');
    } catch {
      setError('Connection failed. Check your URL and try again.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <main className="flex-grow flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[480px]">
        {/* Progress */}
        <div className="mb-8 flex flex-col gap-3">
          <div className="flex justify-between items-end">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#630ed4] font-bold">Step 2 of 4</span>
              <h1 className="text-2xl font-bold text-[#151c27] tracking-tight mt-1">Database Connection</h1>
            </div>
            <span className="font-mono text-xs text-[#7b7487]">50% Complete</span>
          </div>
          <div className="h-1.5 w-full bg-[#e2e8f8] rounded-full overflow-hidden">
            <div className="h-full bg-[#630ed4] w-1/2 rounded-full transition-all duration-500" />
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl p-8 shadow-sm ring-1 ring-black/[0.04]">
          <form className="space-y-6" onSubmit={handleTest}>
            <div className="space-y-2">
              <label className="font-mono text-xs font-semibold text-[#4a4455] uppercase tracking-wider block" htmlFor="db_url">Database URL</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-[#7b7487] group-focus-within:text-[#630ed4] transition-colors">database</span>
                </div>
                <input
                  id="db_url"
                  type="text"
                  value={dbUrl}
                  onChange={(e) => setDbUrl(e.target.value)}
                  placeholder="postgresql://user:password@localhost:5432/dbname"
                  className="w-full pl-12 pr-4 py-3.5 bg-[#f0f3ff] border-none rounded-xl text-[#151c27] placeholder:text-[#7b7487]/60 focus:ring-2 focus:ring-[#630ed4]/30 transition-all duration-150 outline-none"
                />
              </div>
              <p className="text-xs text-[#7b7487] leading-relaxed px-1">Use a standard connection string format. Ensure your firewall allows inbound traffic.</p>
            </div>

            {/* Testing state indicator */}
            {testing && (
              <div className="p-4 bg-[#e7eefe] rounded-xl flex items-center gap-4">
                <div className="flex-shrink-0 relative w-6 h-6">
                  <div className="absolute inset-0 border-2 border-[#630ed4]/20 rounded-full" />
                  <div className="absolute inset-0 border-2 border-[#630ed4] border-t-transparent rounded-full animate-spin" />
                </div>
                <div className="flex-grow">
                  <p className="text-sm font-medium text-[#151c27]">Testing connection...</p>
                  <div className="h-1 w-full bg-[#dce2f3] rounded-full mt-1.5 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-[#630ed4] to-[#d2bbff] w-1/3 animate-pulse rounded-full" />
                  </div>
                </div>
              </div>
            )}

            {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>}

            <div className="pt-2 space-y-3">
              <button type="submit" disabled={testing || !dbUrl} className="w-full bg-[#630ed4] text-white font-semibold py-4 rounded-xl hover:bg-[#7c3aed] active:scale-[0.98] transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                <span>Test &amp; continue</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </button>
              <button type="button" onClick={onBack} className="w-full bg-transparent text-[#7b7487] font-mono text-xs uppercase tracking-widest py-3 hover:text-[#151c27] transition-colors duration-150">
                Back to configuration
              </button>
            </div>
          </form>
        </div>

        {/* Help */}
        <div className="mt-8 flex items-center gap-3 px-4 py-3 rounded-xl bg-[#f0f3ff] border border-[#ccc3d8]/10">
          <span className="material-symbols-outlined text-[#7d3d00]">info</span>
          <p className="text-xs text-[#4a4455] leading-tight">
            Need help? Check our <a href="#" className="text-[#630ed4] font-semibold hover:underline">Database Setup Guide</a> for managed providers like AWS or Supabase.
          </p>
        </div>
      </div>
    </main>
  );
}

/* ─── Step 3 — Admin Account ──────────────────────────────────────── */
function Step3({ onNext, onBack }: { onNext: (appName: string, appUrl: string) => void; onBack: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ appName: '', appUrl: '', email: '', password: '', name: '' });

  const passwordStrength = form.password.length === 0 ? 0 : form.password.length < 6 ? 1 : form.password.length < 10 ? 2 : form.password.length < 12 ? 3 : 4;
  const strengthColors = ['bg-[#e2e8f8]', 'bg-red-400', 'bg-amber-400', 'bg-yellow-400', 'bg-emerald-500'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/install/admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/install/complete`, { method: 'POST' });
        onNext(form.appName, form.appUrl);
      }
    } finally {
      setLoading(false);
    }
  };

  const field = (id: keyof typeof form, label: string, placeholder: string, type = 'text') => (
    <div className="space-y-2">
      <label className="font-mono text-[11px] uppercase tracking-wider text-[#7b7487] block" htmlFor={id}>{label}</label>
      <input
        id={id} type={type} value={form[id]} placeholder={placeholder}
        onChange={(e) => setForm({ ...form, [id]: e.target.value })}
        className="w-full bg-[#f0f3ff] border-none rounded-xl px-4 py-3 text-[#151c27] focus:ring-2 focus:ring-[#630ed4]/30 transition-all duration-100 placeholder:text-[#ccc3d8] outline-none"
      />
    </div>
  );

  return (
    <main className="flex-grow flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#630ed4]/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#6a4fa0]/5 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-xl z-10">
        {/* Progress */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#630ed4] font-bold">Step 03 — 04</span>
            <h1 className="text-4xl font-extrabold tracking-tight text-[#151c27] mt-1">Admin Account</h1>
          </div>
          <div className="flex gap-1.5">
            {[false, false, true, false].map((active, i) => (
              <div key={i} className={`h-1.5 rounded-full ${active ? 'w-12 bg-[#630ed4]' : i < 2 ? 'w-6 bg-[#630ed4]/20' : 'w-6 bg-[#dce2f3]'}`} />
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden p-8 md:p-10">
          <p className="text-[#4a4455] leading-relaxed mb-8">
            Configure your application details and create the primary administrator account to begin using WebSwiftAI.
          </p>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {field('appName', 'App name', 'My WebSwiftAI Instance')}
              {field('appUrl', 'App URL', 'https://app.webswiftai.com', 'url')}
            </div>

            {field('name', 'Your name', 'John Doe')}

            {/* Email with icon */}
            <div className="space-y-2">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#7b7487] block" htmlFor="admin-email">Admin email</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#ccc3d8] text-xl">alternate_email</span>
                <input id="admin-email" type="email" value={form.email} placeholder="admin@example.com"
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-[#f0f3ff] border-none rounded-xl pl-12 pr-4 py-3 text-[#151c27] focus:ring-2 focus:ring-[#630ed4]/30 transition-all duration-100 placeholder:text-[#ccc3d8] outline-none"
                />
              </div>
            </div>

            {/* Password with toggle + strength */}
            <div className="space-y-2">
              <label className="font-mono text-[11px] uppercase tracking-wider text-[#7b7487] block" htmlFor="admin-password">Admin password</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#ccc3d8] text-xl">lock</span>
                <input id="admin-password" type={showPassword ? 'text' : 'password'} value={form.password} placeholder="••••••••••••"
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-[#f0f3ff] border-none rounded-xl pl-12 pr-12 py-3 text-[#151c27] focus:ring-2 focus:ring-[#630ed4]/30 transition-all duration-100 placeholder:text-[#ccc3d8] outline-none"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-[#ccc3d8] hover:text-[#630ed4] transition-colors duration-100">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </button>
              </div>
              <div className="flex gap-1 mt-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= passwordStrength ? strengthColors[passwordStrength] : 'bg-[#e2e8f8]'}`} />
                ))}
              </div>
              <span className="font-mono text-[10px] text-[#7b7487]">Minimum 12 characters required.</span>
            </div>

            <div className="pt-4">
              <button type="submit" disabled={loading}
                className="w-full bg-[#630ed4] text-white font-semibold py-4 rounded-xl shadow-lg shadow-purple-200 hover:bg-[#7c3aed] active:scale-[0.98] transition-all duration-100 flex items-center justify-center gap-2 disabled:opacity-50">
                <span>{loading ? 'Creating...' : 'Create account'}</span>
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>
          </form>

          <div className="mt-8 pt-6 border-t border-[#e2e8f8] flex items-center justify-center">
            <button type="button" onClick={onBack}
              className="text-[#7b7487] hover:text-[#151c27] font-mono text-[11px] uppercase tracking-widest transition-all duration-100 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">arrow_back</span>
              Go back to Database settings
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ─── Step 4 — Complete ───────────────────────────────────────────── */
function Step4({ appName, appUrl }: { appName: string; appUrl: string }) {
  const router = useRouter();
  return (
    <main className="flex-grow flex items-center justify-center p-6 bg-gradient-to-br from-[#f9f9ff] to-[#f0f3ff]">
      <div className="max-w-lg w-full" style={{ animation: 'slideUpFade 500ms cubic-bezier(0.16,1,0.3,1) forwards' }}>
        {/* Step dots */}
        <div className="flex justify-center mb-8 gap-3">
          {[false, false, false, true].map((active, i) => (
            <div key={i} className={`h-1.5 rounded-full ${active ? 'w-12 bg-[#630ed4] shadow-[0_0_12px_rgba(99,14,212,0.4)]' : 'w-8 bg-[#eaddff]'}`} />
          ))}
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-[#630ed4]/5 rounded-full blur-3xl" />

          <div className="relative flex flex-col items-center text-center">
            {/* Icon */}
            <div className="mb-6">
              <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center relative">
                <span className="material-symbols-outlined text-emerald-600 text-[48px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                <div className="absolute inset-0 rounded-full border-4 border-emerald-100 animate-ping opacity-20" />
              </div>
            </div>

            <div className="font-mono text-[10px] uppercase tracking-widest text-[#6a4fa0] font-semibold mb-2">Step 4 of 4</div>
            <h1 className="text-3xl font-extrabold tracking-tighter text-[#151c27] mb-4">Installation complete!</h1>
            <p className="text-[#4a4455] leading-relaxed mb-8 max-w-sm">
              Everything is set up and ready to go. You can now start managing your platform with WebSwiftAI.
            </p>

            {/* Summary */}
            <div className="w-full bg-[#f0f3ff] rounded-xl p-6 mb-10 text-left border border-[#ccc3d8]/10">
              <div className="font-mono text-[11px] text-[#7b7487] uppercase tracking-widest mb-4">Application Details</div>
              <div className="space-y-4">
                {[
                  { label: 'App Name', value: appName || 'WebSwiftAI', mono: true },
                  { label: 'App URL', value: appUrl || 'localhost:3000', mono: false },
                  { label: 'System Status', value: 'Optimal', dot: true },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between items-center">
                    <span className="text-sm text-[#4a4455]">{row.label}</span>
                    {row.dot ? (
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="font-mono text-xs font-medium text-[#151c27]">{row.value}</span>
                      </div>
                    ) : (
                      <span className={`${row.mono ? 'font-mono bg-[#e2e8f8] px-2 py-1 rounded' : 'font-mono'} text-xs font-medium text-[#151c27]`}>{row.value}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button onClick={() => router.push('/login')}
              className="w-full bg-[#630ed4] text-white py-4 rounded-xl font-semibold text-lg hover:bg-[#7c3aed] active:scale-[0.98] transition-all flex items-center justify-center gap-2 group shadow-lg shadow-purple-200">
              Go to sign in
              <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
            </button>

            <button className="mt-6 font-mono text-[12px] text-[#7b7487] hover:text-[#630ed4] transition-colors uppercase tracking-widest">
              Download Install Log
            </button>
          </div>
        </div>

        <p className="mt-8 text-center text-[#4a4455] text-sm">
          Need help? <a href="#" className="text-[#630ed4] font-medium hover:underline">Contact our technical team</a>
        </p>
      </div>
    </main>
  );
}

/* ─── Root page ───────────────────────────────────────────────────── */
export default function InstallPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [appName, setAppName] = useState('');
  const [appUrl, setAppUrl] = useState('');

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/install/status`)
      .then((r) => { if (r.status === 403) router.push('/login'); })
      .catch(() => {});
  }, []);

  return (
    <>
      <style>{`
        @keyframes deliberateFade { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        @keyframes slideUpFade { from { opacity:0; transform:translateY(20px) scale(0.98); } to { opacity:1; transform:translateY(0) scale(1); } }
      `}</style>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      <div className="bg-[#f9f9ff] text-[#151c27] min-h-screen flex flex-col font-sans">
        <TopNav />
        {step === 1 && <Step1 onNext={() => setStep(2)} />}
        {step === 2 && <Step2 onNext={() => setStep(3)} onBack={() => setStep(1)} />}
        {step === 3 && <Step3 onNext={(name, url) => { setAppName(name); setAppUrl(url); setStep(4); }} onBack={() => setStep(2)} />}
        {step === 4 && <Step4 appName={appName} appUrl={appUrl} />}
        <Footer />
      </div>
    </>
  );
}
