'use client';

import { useSession } from 'next-auth/react';

export function AdminTopbar() {
  const { data: session } = useSession();
  const user = session?.user as any;
  const name = user?.name ?? 'Admin User';
  const initials = name
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="flex justify-between items-center w-full px-8 h-16 sticky top-0 z-40 bg-white/80 backdrop-blur-xl shadow-sm shrink-0">
      <div className="flex items-center gap-8">
        <nav className="hidden md:flex items-center gap-6">
          <a className="text-slate-500 hover:text-slate-900 transition-colors text-sm font-medium" href="/admin">
            Dashboard
          </a>
          <a className="text-slate-500 hover:text-slate-900 transition-colors text-sm font-medium" href="/admin/users">
            Analytics
          </a>
          <a className="text-slate-500 hover:text-slate-900 transition-colors text-sm font-medium" href="/admin/settings">
            System Health
          </a>
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative hidden sm:block">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">
            search
          </span>
          <input
            className="pl-10 pr-4 py-1.5 bg-slate-100 border-none rounded-full text-sm w-64 focus:ring-2 focus:ring-primary/20 transition-all outline-none"
            placeholder="Global Search..."
            type="text"
          />
        </div>
        <button className="w-10 h-10 flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 transition-colors">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <button className="w-10 h-10 flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 transition-colors">
          <span className="material-symbols-outlined">help_outline</span>
        </button>
        <div className="h-8 w-px bg-slate-200 mx-2" />
        <div className="flex items-center gap-3">
          <div className="text-right hidden lg:block">
            <p className="text-xs font-bold text-slate-900">{name}</p>
            <p className="font-mono text-[10px] text-slate-500">
              ID: {user?.id ? `WC-${String(user.id).padStart(4, '0')}` : 'Admin'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm border-2 border-white shadow-sm">
            {initials}
          </div>
        </div>
      </div>
    </header>
  );
}
