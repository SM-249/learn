'use client';

import * as React from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { cn } from '@/lib/utils';

const TooltipProvider = TooltipPrimitive.Provider;
const Tooltip = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 6, ...props }, ref) => (
  <TooltipPrimitive.Content
    ref={ref}
    sideOffset={sideOffset}
    className={cn(className)}
    style={{
      background: 'var(--bg-overlay)',
      color: 'var(--text-primary)',
      border: '1px solid var(--bg-border-strong)',
      borderRadius: 7,
      fontSize: 12,
      fontWeight: 500,
      padding: '5px 10px',
      boxShadow: 'var(--shadow)',
      zIndex: 9999,
      userSelect: 'none',
      animationDuration: '120ms',
    }}
    {...props}
  />
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
