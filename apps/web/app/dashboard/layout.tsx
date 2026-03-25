import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { Sidebar } from '@/components/shared/Sidebar';
import { Topbar } from '@/components/shared/Topbar';
import { ImpersonationBanner } from '@/components/admin/ImpersonationBanner';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) {
    redirect('/login');
  }

  // Check if user is being impersonated
  const isImpersonating = !!(session as any).impersonatedBy;

  return (
    <div className="bg-surface text-on-surface antialiased">
      <Sidebar userName={session.user?.name} planName="Free" />
      <Topbar />
      <main className="ml-64 pt-16 min-h-screen bg-surface">
        {isImpersonating && <ImpersonationBanner user={session.user} />}
        {children}
      </main>
    </div>
  );
}
