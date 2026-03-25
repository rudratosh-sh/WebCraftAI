import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:   'bg-[var(--bg-primary)] text-[var(--text-on-primary)] shadow-sm hover:bg-[var(--bg-primary-hover)] active:bg-[var(--bg-primary-active)]',
        secondary: 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-secondary-hover)]',
        ghost:     'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]',
        danger:    'bg-[var(--bg-danger)] text-[var(--text-on-primary)] shadow-sm hover:bg-[var(--bg-danger-hover)]',
        link:      'bg-transparent text-[var(--text-link)] underline-offset-4 hover:underline hover:text-[var(--text-link-hover)] p-0 h-auto',
      },
      size: {
        sm:   'h-8  px-3 text-xs  gap-1.5 rounded-md',
        md:   'h-9  px-4 text-sm  gap-2   rounded-md',
        lg:   'h-11 px-5 text-sm  gap-2   rounded-md',
        icon: 'h-9  w-9  p-0             rounded-md',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
