'use client';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', label: 'Projects', icon: 'folder_open' },
  { href: '/dashboard/files', label: 'Files', icon: 'description' },
  { href: '/dashboard/billing', label: 'Billing', icon: 'payments' },
  { href: '/dashboard/settings', label: 'Settings', icon: 'settings' },
];

interface SidebarProps {
  userName?: string | null;
  planName?: string | null;
}

export function Sidebar({ userName, planName }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="h-screen w-64 fixed left-0 top-0 flex flex-col bg-slate-50 py-6 z-50 overflow-y-auto">
      {/* Brand */}
      <div className="px-6 mb-8">
        <Image
          src="/assets/images/logo-without-tagline.png"
          alt="WebCraft AI"
          width={140}
          height={76}
          className="object-contain w-[140px] h-auto"
          priority
        />
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-2 transition-all',
                isActive
                  ? 'text-violet-700 font-semibold border-r-4 border-violet-600'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50 transition-colors duration-200'
              )}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="font-mono text-xs tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="mt-auto px-4 space-y-1">
        <Link
          href="/dashboard"
          className="w-full mb-6 bg-primary text-white py-3 px-4 rounded-xl font-semibold text-sm hover:bg-primary-container transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-95 duration-300"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          New Project
        </Link>
        <Link
          href="/dashboard/profile"
          className="flex items-center gap-3 px-4 py-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/50 transition-colors duration-200"
        >
          <span className="material-symbols-outlined">account_circle</span>
          <span className="font-mono text-xs tracking-tight">
            {userName ?? 'Profile'}
          </span>
        </Link>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full flex items-center gap-3 px-4 py-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/50 transition-colors duration-200"
        >
          <span className="material-symbols-outlined">logout</span>
          <span className="font-mono text-xs tracking-tight">Logout</span>
        </button>
      </div>
    </aside>
  );
}
