'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [isProcessing, setIsProcessing] = useState(true);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    const email = searchParams.get('email');
    
    // Auto-submit verification on mount
    async function verifyEmail() {
      if (!token || !email) {
        setIsProcessing(false);
        setIsError(true);
        setErrorMessage('Invalid verification link');
        return;
      }
      
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/verify-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, email }),
        });
        
        if (res.ok) {
          const data = await res.json();
          const { user, token: jwtToken, refreshToken: refreshTokenValue } = data.data;
          
          // Auto-login by calling NextAuth signIn with a special flow
          // We'll pass the tokens as credentials and modify the authorize function to handle this
          const result = await signIn('credentials', {
            email: user.email,
            password: '__VERIFIED__', // Special marker for verified users
            token: jwtToken,
            refreshToken: refreshTokenValue,
            userId: user.id,
            name: user.name,
            role: user.role,
            redirect: false,
          });
          
          if (result?.error) {
            // If auto-login fails, redirect to login page
            setIsProcessing(false);
            setIsSuccess(true);
            setTimeout(() => {
              router.push('/login?verified=true');
            }, 2000);
          } else {
            setIsProcessing(false);
            setIsSuccess(true);
            
            // Redirect to dashboard after 2 seconds
            setTimeout(() => {
              router.push('/dashboard');
            }, 2000);
          }
        } else {
          const data = await res.json();
          setIsProcessing(false);
          setIsError(true);
          setErrorMessage(data?.error?.message || 'Failed to verify email');
        }
      } catch {
        setIsProcessing(false);
        setIsError(true);
        setErrorMessage('Something went wrong. Please try again.');
      }
    }
    
    verifyEmail();
  }, [searchParams, router]);

  // Processing state
  if (isProcessing) {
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

        {/* Processing Card */}
        <div className="bg-surface border border-outline-variant/15 rounded-xl p-8 shadow-md text-center">
          {/* Spinner */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-primary-container/10 flex items-center justify-center">
              <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-bold text-on-surface mb-3">Verifying your email</h1>
          
          {/* Body Text */}
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Please wait while we verify your email address...
          </p>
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
          <h1 className="text-2xl font-bold text-on-surface mb-3">Email verified</h1>
          
          {/* Body Text */}
          <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
            Your email has been successfully verified. Redirecting you to your dashboard...
          </p>

          {/* Progress indicator */}
          <div className="flex justify-center">
            <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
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

  // Error state
  if (isError) {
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

        {/* Error Card */}
        <div className="bg-surface border border-outline-variant/15 rounded-xl p-8 shadow-md text-center">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-error-container/10 flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-4xl">error</span>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-bold text-on-surface mb-3">Verification failed</h1>
          
          {/* Body Text */}
          <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
            {errorMessage}
          </p>

          {/* Actions */}
          <div className="space-y-3">
            <Link 
              href="/login"
              className="inline-flex items-center justify-center gap-2 w-full bg-primary text-on-primary font-semibold py-3.5 rounded-xl hover:bg-primary-container active:scale-[0.98] transition-all shadow-lg shadow-primary/20"
            >
              Go to sign in
              <span className="material-symbols-outlined text-lg">east</span>
            </Link>
            
            <p className="text-xs text-on-surface-variant">
              Need help?{' '}
              <Link href="/register" className="text-primary font-semibold hover:underline">
                Create a new account
              </Link>
            </p>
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

  return null;
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailForm />
    </Suspense>
  );
}
