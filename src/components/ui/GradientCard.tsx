import type { ReactNode, HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface GradientCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  hover?: boolean;
  glow?: boolean;
}

export default function GradientCard({ children, hover = true, glow = false, className, ...rest }: GradientCardProps) {
  return (
    <div
      className={cn(
        'glass-card relative overflow-hidden',
        hover && 'glass-card-hover',
        glow && 'before:absolute before:inset-0 before:bg-gradient-to-br before:from-brand-cyan/10 before:via-transparent before:to-brand-navy/10 before:pointer-events-none',
        className
      )}
      {...rest}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}
