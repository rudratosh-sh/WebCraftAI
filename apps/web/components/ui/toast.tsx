'use client';
import * as React from 'react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'default' | 'success' | 'warning' | 'danger';

export interface ToastProps {
  message: string;
  variant?: ToastVariant;
  onClose?: () => void;
}

const variantStyles: Record<ToastVariant, string> = {
  default: 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]',
  success: 'bg-[var(--bg-success)] border-[var(--color-emerald-200)] text-[var(--text-success)]',
  warning: 'bg-[var(--bg-warning)] border-[var(--color-amber-200)] text-[var(--text-warning)]',
  danger:  'bg-[var(--bg-error)] border-[var(--color-rose-200)] text-[var(--text-danger)]',
};

export function Toast({ message, variant = 'default', onClose }: ToastProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-center justify-between gap-3 px-4 py-3 rounded-lg border shadow-md text-sm',
        variantStyles[variant]
      )}
    >
      <span>{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          aria-label="Close notification"
          className="opacity-60 hover:opacity-100 transition-opacity"
        >
          ✕
        </button>
      )}
    </div>
  );
}
