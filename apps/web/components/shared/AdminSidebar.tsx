'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { cn } from '@/lib/utils';

const navItems = [
  { title: 'Overview',      href: '/admin',              icon: 'dashboard' },
  { title: 'Users',         href: '/admin/users',        icon: 'group' },
  { title: 'Plans',         href: '/admin/plans',        icon: 'payments' },
  { title: 'Plugins',       href: '/admin/plugins',      icon: 'extension' },
  { title: 'Subscriptions', href: '/admin/subscriptions',icon: 'receipt_long' },
  { title: 'Transactions',  href: '/admin/transactions', icon: 'swap_horiz' },
  { title: 'AI Builders',   href: '/admin/ai-builders',  icon: 'architecture' },
  { title: 'AI Providers',  href: '/admin/ai-providers', icon: 'settings_input_component' },
  { title: 'Templates',     href: '/admin/templates',    icon: 'description' },
  { title: 'Settings',      href: '/admin/settings',     icon: 'settings' },
  { title: 'Landing Editor',href: '/admin/landing',      icon: 'web' },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside className="w-64 h-screen bg-slate-50 flex flex-col py-6 px-4 sticky top-0 shrink-0">
      {/* Logo */}
      <div className="mb-10 px-2">
        <Image
          src="/assets/images/logo-without-tagline.png"
          alt="WebCraft AI"
          width={140}
          height={40}
          className="object-contain w-[140px] h-auto"
          priority
        />
        <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mt-1 px-1">Enterprise Admin</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all duration-300',
                isActive
                  ? 'text-violet-700 font-bold border-r-2 border-violet-600 bg-slate-100'
                  : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-900'
              )}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="font-mono text-sm">{item.title}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="mt-auto space-y-4">
        <button className="w-full bg-primary text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-primary-container transition-all">
          <span className="material-symbols-outlined text-sm">help_outline</span>
          Support Ticket
        </button>
        <div className="pt-4 border-t border-slate-200">
          <a href="#" className="flex items-center gap-3 px-3 py-2 text-slate-500 font-medium hover:text-slate-900 transition-colors">
            <span className="material-symbols-outlined">menu_book</span>
            <span className="font-mono text-sm">Documentation</span>
          </a>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="w-full flex items-center gap-3 px-3 py-2 text-slate-500 font-medium hover:text-error transition-colors"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="font-mono text-sm">Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
