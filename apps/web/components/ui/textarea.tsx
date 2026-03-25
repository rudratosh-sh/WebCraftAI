import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, helperText, error, id, required, ...props }, ref) => {
    const textareaId = id ?? React.useId();
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={textareaId} className="text-sm font-medium text-[var(--text-primary)]">
            {label}
            {required && <span className="text-[var(--text-danger)] ml-0.5">*</span>}
          </label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          className={cn(
            'w-full min-h-[80px] px-3 py-2 rounded-md text-sm',
            'bg-[var(--bg-surface)] text-[var(--text-primary)]',
            'border border-[var(--border-input)]',
            'placeholder:text-[var(--text-tertiary)]',
            'transition-colors duration-150',
            'hover:border-[var(--border-strong)]',
            'focus:outline-none focus:border-[var(--border-focus)] focus:shadow-[var(--shadow-focus)]',
            'disabled:bg-[var(--bg-canvas)] disabled:opacity-60 disabled:cursor-not-allowed',
            'resize-y',
            error && 'border-[var(--border-danger)] focus:border-[var(--border-danger)] focus:shadow-[0_0_0_3px_rgb(225_29_72_/_0.15)]',
            className
          )}
          aria-invalid={!!error}
          aria-describedby={error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined}
          required={required}
          {...props}
        />
        {error ? (
          <p id={`${textareaId}-error`} className="text-xs text-[var(--text-danger)]">{error}</p>
        ) : helperText ? (
          <p id={`${textareaId}-helper`} className="text-xs text-[var(--text-tertiary)]">{helperText}</p>
        ) : null}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
