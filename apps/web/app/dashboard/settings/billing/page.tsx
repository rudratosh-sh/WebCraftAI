import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { BillingDashboard } from '@/components/billing/BillingDashboard';

export const metadata = {
  title: 'Billing | Settings',
};

export default async function BillingPage() {
  const session = await auth();
  if (!session) {
    redirect('/login');
  }

  const token = (session as any).accessToken as string;

  return <BillingDashboard token={token} />;
}
