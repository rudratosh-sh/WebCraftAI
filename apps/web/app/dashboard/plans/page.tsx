import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { PlansPageClient } from './PlansPageClient';

export const metadata = {
  title: 'Plans | Choose a Plan',
};

export default async function PlansPage() {
  const session = await auth();
  if (!session) {
    redirect('/login');
  }

  const token = (session as any).accessToken as string;

  return <PlansPageClient token={token} />;
}
