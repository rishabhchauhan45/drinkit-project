import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'accent' | 'discount' | 'new' | 'trending' | 'outOfStock';
}

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-primary text-primary-foreground',
    secondary: 'bg-secondary text-secondary-foreground',
    destructive: 'bg-destructive text-destructive-foreground',
    outline: 'border border-input text-foreground bg-background',
    success: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
    accent: 'bg-accent text-accent-foreground',
    discount: 'bg-rose-500 text-white font-bold',
    new: 'bg-emerald-500 text-slate-950 font-semibold',
    trending: 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-semibold',
    outOfStock: 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium transition-colors border border-transparent',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
