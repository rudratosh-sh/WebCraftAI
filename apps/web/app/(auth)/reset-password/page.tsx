'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isInvalidToken, setIsInvalidToken] = useState(false);

  useEffect(() => {
    const tokenParam = searchParams.get('token');
    const emailParam = searchParams.get('email');
    
    setToken(tokenParam);
    setEmail(emailParam);
    
    // If no token or email, show invalid token state immediately
    if (!tokenParam || !emailParam) {
      setIsInvalidToken(true);
    }
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    
    if (password !== passwordConfirmation) {
      setError('Passwords do not match');
      return;
    }
    
    setIsLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, email, password, passwordConfirmation }),
      });
      
      if (res.ok) {
        setIsSuccess(true);
      } else {
        const data = await res.json();
        const errorCode = data?.error?.code;
        
        if (errorCode === 'auth/invalid_reset_token' || errorCode === 'auth/reset_token_expired') {
          setIsInvalidToken(true);
        } else {
          setError(data?.error?.message || 'Failed to reset password');
        }
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  // Invalid token state
  if (isInvalidToken) {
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
        </div>

        {/* Invalid Token Card */}
        <div className="bg-surface border border-outline-variant/15 rounded-xl p-8 shadow-md text-center">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-error-container/10 flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-4xl">error</span>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-bold text-on-surface mb-3">Invalid or expired link</h1>
          
          {/* Body Text */}
          <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
            This password reset link is invalid or has expired. Reset links are valid for 1 hour.
          </p>

          {/* Request New Link */}
          <Link 
            href="/forgot-password"
            className="inline-flex items-center justify-center gap-2 w-full bg-primary text-on-primary font-semibold py-3.5 rounded-xl hover:bg-primary-container active:scale-[0.98] transition-all shadow-lg shadow-primary/20"
          >
            Request new link
            <span className="material-symbols-outlined text-lg">east</span>
          </Link>

          {/* Back to Login */}
          <div className="mt-6 pt-6 border-t border-outline-variant/20">
            <Link 
              href="/login"
              className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-sm">arrow_back</span>
              Back to sign in
            </Link>
          </div>
        </div>

        {/* Footer Accent */}
        <div className="flex justify-center items-center gap-4 text-[10px] font-label uppercase tracking-[0.2em] text-outline">
          <span>Secure</span>
          <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
          <span>Encrypted</span>
          <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
          <span>AI Guided</span>
        </div>
      </div>
    );
  }

  // Success state
  if (isSuccess) {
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
        </div>

        {/* Success Card */}
        <div className="bg-surface border border-outline-variant/15 rounded-xl p-8 shadow-md text-center">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <span className="material-symbols-outlined text-4xl">check_circle</span>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-bold text-on-surface mb-3">Password updated</h1>
          
          {/* Body Text */}
          <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
            Your password has been successfully updated. You can now sign in with your new password.
          </p>

          {/* Sign In Button */}
          <Link 
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full bg-primary text-on-primary font-semibold py-3.5 rounded-xl hover:bg-primary-container active:scale-[0.98] transition-all shadow-lg shadow-primary/20"
          >
            Sign in
            <span className="material-symbols-outlined text-lg">east</span>
          </Link>
        </div>

        {/* Footer Accent */}
        <div className="flex justify-center items-center gap-4 text-[10px] font-label uppercase tracking-[0.2em] text-outline">
          <span>Secure</span>
          <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
          <span>Encrypted</span>
          <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
          <span>AI Guided</span>
        </div>
      </div>
    );
  }

  // Reset password form
  return (
    <div className="w-full max-w-[400px] flex flex-col gap-6">
      {/* Back Link */}
      <Link 
        href="/login"
        className="inline-flex items-center gap-2 text-sm font-label text-primary hover:text-primary-container transition-colors group"
      >
        <span className="material-symbols-outlined text-sm group-hover:-translate-x-1 transition-transform">arrow_back</span>
        Back to sign in
      </Link>

      {/* Auth Card */}
      <div className="bg-surface border border-outline-variant/15 rounded-xl p-10 shadow-md">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-primary-container/10 flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-4xl">lock_reset</span>
          </div>
        </div>

        {/* Card Heading */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-on-surface mb-2">Set new password</h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Enter a new password for {email}
          </p>
        </div>

        {/* Reset Form */}
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label 
              htmlFor="password"
              className="text-sm font-medium text-on-surface flex justify-between items-center"
            >
              New password
              <span className="font-label text-[10px] uppercase tracking-wider text-outline-variant">Required</span>
            </label>
            <input
              type="password"
              id="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="At least 8 characters"
              className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/20 transition-all duration-200 outline-none"
            />
          </div>

          <div className="space-y-2">
            <label 
              htmlFor="passwordConfirmation"
              className="text-sm font-medium text-on-surface flex justify-between items-center"
            >
              Confirm password
              <span className="font-label text-[10px] uppercase tracking-wider text-outline-variant">Required</span>
            </label>
            <input
              type="password"
              id="passwordConfirmation"
              name="passwordConfirmation"
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              required
              placeholder="Re-enter your password"
              className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/20 transition-all duration-200 outline-none"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-error-container/10 text-error rounded-lg">
              <span className="material-symbols-outlined text-sm">error</span>
              <p className="text-sm">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary text-on-primary font-semibold py-3.5 rounded-xl hover:bg-primary-container active:scale-[0.98] transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 group disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Updating password…</span>
              </>
            ) : (
              <>
                Update password
                <span className="material-symbols-outlined text-lg group-hover:translate-x-0.5 transition-transform">east</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Footer Accent */}
      <div className="flex justify-center items-center gap-4 text-[10px] font-label uppercase tracking-[0.2em] text-outline">
        <span>Secure</span>
        <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
        <span>Encrypted</span>
        <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
        <span>AI Guided</span>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
