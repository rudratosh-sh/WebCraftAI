'use client';

import { UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

interface ImpersonationBannerProps {
  user: any;
}

export function ImpersonationBanner({ user }: ImpersonationBannerProps) {
  const { data: session } = useSession();
  const router = useRouter();

  const handleExitImpersonation = async () => {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/admin/impersonate/exit`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${(session as any)?.accessToken}`,
        },
      }
    );
    const data = await res.json();
    if (data.data?.token) {
      localStorage.setItem('token', data.data.token);
      router.push('/admin/users');
    }
  };

  return (
    <div className="bg-amber-500 text-white px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <UserCheck className="h-5 w-5" />
        <span>
          You are viewing as <strong>{user?.name}</strong> ({user?.email})
        </span>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={handleExitImpersonation}
        className="bg-white text-amber-900 hover:bg-amber-50"
      >
        Exit impersonation
      </Button>
    </div>
  );
}
