import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Exclude maintenance page, API routes, and install from maintenance check
  if (
    pathname === '/maintenance' ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/install')
  ) {
    return NextResponse.next();
  }

  // Check maintenance mode
  try {
    const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    const statusRes = await fetch(
      `${apiUrl}/api/v1/system/status`,
      {
        next: { revalidate: 60 }, // Cache for 60 seconds
      }
    );
    const statusData = await statusRes.json();

    if (statusData.data?.maintenance) {
      // Check if user is admin
      const session = await auth();
      const isAdmin = (session?.user as any)?.role === 'admin';

      // Redirect non-admin users to maintenance page
      if (!isAdmin) {
        return NextResponse.redirect(new URL('/maintenance', request.url));
      }
    }
  } catch (error) {
    // If status check fails, allow request to proceed
    console.error('Maintenance check failed:', error);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
