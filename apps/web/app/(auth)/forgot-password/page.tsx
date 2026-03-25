'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      // Always show success state (security: never reveal if email exists)
      if (res.ok) {
        setIsSuccess(true);
      }
    } catch {
      // Even on error, show success state (security requirement)
      setIsSuccess(true);
    } finally {
      setIsLoading(false);
    }
  }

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
              <span className="material-symbols-outlined text-4xl">mark_email_read</span>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-bold text-on-surface mb-3">Check your inbox</h1>
          
          {/* Body Text */}
          <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
            We've sent a password reset link to <span className="font-medium text-on-surface">{email}</span>. 
            It expires in 1 hour.
          </p>

          {/* Back to Login */}
          <div className="mt-8 pt-6 border-t border-outline-variant/20">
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
            <span className="material-symbols-outlined text-4xl">lock_open</span>
          </div>
        </div>

        {/* Card Heading */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-on-surface mb-2">Reset your password</h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Enter your email and we'll send you a reset link
          </p>
        </div>

        {/* Reset Form */}
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label 
              htmlFor="email"
              className="text-sm font-medium text-on-surface flex justify-between items-center"
            >
              Email address
              <span className="font-label text-[10px] uppercase tracking-wider text-outline-variant">Required</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/20 transition-all duration-200 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary text-on-primary font-semibold py-3.5 rounded-xl hover:bg-primary-container active:scale-[0.98] transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 group disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Sending…</span>
              </>
            ) : (
              <>
                Send reset link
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
