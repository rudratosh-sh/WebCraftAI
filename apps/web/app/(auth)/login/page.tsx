'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { signIn } from 'next-auth/react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isExpired = searchParams.get('expired') === 'true';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const result = await signIn('credentials', { email, password, redirect: false });
      if (result?.error) {
        setError('Invalid email or password. Please try again.');
      } else {
        router.push('/dashboard');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[400px] flex flex-col gap-6">
      {/* Branding Header */}
      <div className="flex flex-col items-center gap-3">
        <Image
          src="/assets/images/logo-without-tagline.png"
          alt="WebCraft AI"
          width={160}
          height={87}
          className="object-contain w-[160px] h-auto"
          priority
        />
        <div className="text-center">
          <h1 className="text-xl font-bold text-on-surface tracking-tight">Welcome back</h1>
          <p className="text-xs text-secondary mt-1">Sign in to your account to continue</p>
        </div>
      </div>

      {/* Session expired banner */}
      {isExpired && (
        <div className="flex items-center gap-3 p-4 w-full bg-amber-100 text-amber-900 font-medium rounded-xl border border-amber-200 shadow-sm opacity-90 transition-all duration-200">
          <span className="material-symbols-outlined">history</span>
          <span className="text-sm">Your session has expired. Please log in again.</span>
        </div>
      )}

      {/* Login Card */}
      <div className="bg-surface border border-outline-variant/15 rounded-xl p-6 shadow-md">
        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Email */}
          <div className="space-y-1">
            <label className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant font-medium ml-1">
              Email Address
            </label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full h-10 px-4 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/30 transition-all duration-200 placeholder:text-outline/40 text-sm outline-none"
            />
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant font-medium ml-1">
              Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full h-10 px-4 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/30 transition-all duration-200 placeholder:text-outline/40 text-sm outline-none"
            />
            <div className="flex justify-end mt-1">
              <Link href="/forgot-password" className="text-[10px] font-semibold text-primary hover:text-primary-container transition-colors">
                Forgot password?
              </Link>
            </div>
          </div>

          {error && (
            <p className="text-[10px] text-error ml-1">{error}</p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-10 bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold rounded-lg transition-all duration-200 scale-100 active:scale-95 shadow-lg shadow-primary/10 mt-2 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Signing in…</span>
              </>
            ) : 'Sign in'}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-outline-variant/20"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-surface px-4 font-label text-outline text-[9px] tracking-widest font-medium">
              Or continue with
            </span>
          </div>
        </div>

        {/* Google Button */}
        <button
          type="button"
          onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
          className="w-full h-10 bg-surface-container-lowest border border-outline-variant/30 text-on-surface text-sm font-medium rounded-lg flex items-center justify-center gap-3 hover:bg-surface-container-high transition-all duration-200 active:scale-[0.98]"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span>Google</span>
        </button>
      </div>

      {/* Bottom link */}
      <div className="text-center">
        <p className="text-xs text-on-surface-variant">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-primary font-bold hover:underline ml-1 transition-all">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
