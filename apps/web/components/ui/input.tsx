import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, helperText, error, id, required, ...props }, ref) => {
    const inputId = id ?? React.useId();
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-[var(--text-primary)]">
            {label}
            {required && <span className="text-[var(--text-danger)] ml-0.5">*</span>}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'w-full h-9 px-3 rounded-md text-sm',
            'bg-[var(--bg-surface)] text-[var(--text-primary)]',
            'border border-[var(--border-input)]',
            'placeholder:text-[var(--text-tertiary)]',
            'transition-colors duration-150',
            'hover:border-[var(--border-strong)]',
            'focus:outline-none focus:border-[var(--border-focus)] focus:shadow-[var(--shadow-focus)]',
            'disabled:bg-[var(--bg-canvas)] disabled:opacity-60 disabled:cursor-not-allowed',
            error && 'border-[var(--border-danger)] focus:border-[var(--border-danger)] focus:shadow-[0_0_0_3px_rgb(225_29_72_/_0.15)]',
            className
          )}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
          required={required}
          {...props}
        />
        {error ? (
          <p id={`${inputId}-error`} className="text-xs text-[var(--text-danger)]">{error}</p>
        ) : helperText ? (
          <p id={`${inputId}-helper`} className="text-xs text-[var(--text-tertiary)]">{helperText}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
