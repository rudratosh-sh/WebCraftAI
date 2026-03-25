import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options?: Array<{ value: string; label: string }>;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, helperText, error, id, required, options, children, ...props }, ref) => {
    const selectId = id ?? React.useId();
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={selectId} className="text-sm font-medium text-[var(--text-primary)]">
            {label}
            {required && <span className="text-[var(--text-danger)] ml-0.5">*</span>}
          </label>
        )}
        <select
          id={selectId}
          ref={ref}
          className={cn(
            'w-full h-9 px-3 rounded-md text-sm',
            'bg-[var(--bg-surface)] text-[var(--text-primary)]',
            'border border-[var(--border-input)]',
            'transition-colors duration-150',
            'hover:border-[var(--border-strong)]',
            'focus:outline-none focus:border-[var(--border-focus)] focus:shadow-[var(--shadow-focus)]',
            'disabled:bg-[var(--bg-canvas)] disabled:opacity-60 disabled:cursor-not-allowed',
            'cursor-pointer',
            error && 'border-[var(--border-danger)] focus:border-[var(--border-danger)] focus:shadow-[0_0_0_3px_rgb(225_29_72_/_0.15)]',
            className
          )}
          aria-invalid={!!error}
          aria-describedby={error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined}
          required={required}
          {...props}
        >
          {options
            ? options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))
            : children}
        </select>
        {error ? (
          <p id={`${selectId}-error`} className="text-xs text-[var(--text-danger)]">{error}</p>
        ) : helperText ? (
          <p id={`${selectId}-helper`} className="text-xs text-[var(--text-tertiary)]">{helperText}</p>
        ) : null}
      </div>
    );
  }
);
Select.displayName = 'Select';

export { Select };
