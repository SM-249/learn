'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'btn',
  {
    variants: {
      variant: {
        primary:   'btn-primary',
        secondary: 'btn-secondary',
        ghost:     'btn-ghost',
        danger:    'btn-danger',
      },
      size: {
        default: '',
        sm:  'btn-sm',
        lg:  'btn-lg',
        icon: 'btn-icon',
      },
    },
    defaultVariants: {
      variant: 'secondary',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? <span className="spinner spinner-sm" /> : children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
