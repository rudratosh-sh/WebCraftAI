'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { signIn } from 'next-auth/react';

function getPasswordStrength(pw: string): number {
  if (pw.length === 0) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

const strengthColors = ['bg-outline-variant/20', 'bg-error/60', 'bg-amber-400', 'bg-primary/60', 'bg-emerald-500'];

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get('ref') ?? '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(refCode);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; general?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  // Pre-fill referral code if ?ref= param changes
  useEffect(() => {
    if (refCode) setReferralCode(refCode);
  }, [refCode]);

  const strength = getPasswordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setIsLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, ...(referralCode ? { referralCode } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) {
        const code = data?.error?.code;
        if (code === 'auth/email_taken') setErrors({ email: 'This email is already registered.' });
        else if (code === 'auth/weak_password') setErrors({ password: 'Must be at least 8 characters.' });
        else setErrors({ general: 'Registration failed. Please try again.' });
        return;
      }
      await signIn('credentials', { email, password, redirect: false });
      router.push('/dashboard');
    } catch {
      setErrors({ general: 'Something went wrong. Please try again.' });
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
          <h1 className="text-xl font-bold text-on-surface tracking-tight">Create your account</h1>
          <p className="text-xs text-secondary mt-1">Start building AI-powered websites today</p>
        </div>
      </div>

      {/* Registration Card */}
      <div className="bg-surface border border-outline-variant/15 rounded-xl p-6 shadow-md">
        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Full Name */}
          <div className="space-y-1">
            <label className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant font-medium ml-1">
              Full Name
            </label>
            <input
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Alex Johnson"
              className="w-full h-10 px-4 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/30 transition-all duration-200 placeholder:text-outline/40 text-sm outline-none"
            />
            {errors.name && <p className="text-[10px] text-error ml-1">{errors.name}</p>}
          </div>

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
            {errors.email && <p className="text-[10px] text-error ml-1">{errors.email}</p>}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant font-medium ml-1">
              Password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Min. 8 characters"
              className="w-full h-10 px-4 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/30 transition-all duration-200 placeholder:text-outline/40 text-sm outline-none"
            />
            {/* Password strength indicator */}
            <div className="flex gap-1 mt-2 px-1">
              {[1, 2, 3, 4].map((seg) => (
                <div
                  key={seg}
                  className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                    strength >= seg ? strengthColors[strength] : 'bg-outline-variant/20'
                  }`}
                />
              ))}
            </div>
            {errors.password
              ? <p className="text-[10px] text-error ml-1">{errors.password}</p>
              : <p className="text-[10px] text-outline ml-1">Must be at least 8 characters</p>
            }
          </div>

          {/* Referral Code */}
          <div className="space-y-1">
            <label className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant font-medium ml-1">
              Referral Code{' '}
              <span className="text-[9px] opacity-60">(Optional)</span>
            </label>
            <input
              type="text"
              value={referralCode}
              onChange={(e) => !refCode && setReferralCode(e.target.value)}
              readOnly={!!refCode}
              placeholder="Enter code"
              className={`w-full h-10 px-4 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/30 transition-all duration-200 placeholder:text-outline/40 text-sm outline-none ${refCode ? 'opacity-70 cursor-not-allowed' : ''}`}
            />
          </div>

          {errors.general && (
            <p className="text-[10px] text-error ml-1">{errors.general}</p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-10 bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold rounded-lg transition-all duration-200 scale-100 active:scale-95 shadow-lg shadow-primary/10 mt-2 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Creating account…</span>
              </>
            ) : 'Create account'}
          </button>
        </form>

        {/* OAuth Divider */}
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
          Already have an account?{' '}
          <Link href="/login" className="text-primary font-bold hover:underline ml-1 transition-all">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
