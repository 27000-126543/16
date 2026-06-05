import type { ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

type TagChipVariant = 'success' | 'warning' | 'danger' | 'info';

interface TagChipProps {
  children: ReactNode;
  variant?: TagChipVariant;
  icon?: boolean;
  className?: string;
}

const variantStyles: Record<TagChipVariant, string> = {
  success: 'bg-brand-green/15 text-brand-green border-brand-green/30',
  warning: 'bg-brand-yellow/15 text-brand-yellow border-brand-yellow/30',
  danger: 'bg-brand-red/15 text-brand-red border-brand-red/30',
  info: 'bg-brand-cyan/15 text-brand-cyan border-brand-cyan/30',
};

const IconMap: Record<TagChipVariant, typeof CheckCircle2> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  info: Info,
};

export default function TagChip({ children, variant = 'info', icon = true, className }: TagChipProps) {
  const Icon = IconMap[variant];
  return (
    <span
      className={cn(
        'chip border',
        variantStyles[variant],
        className
      )}
    >
      {icon && <Icon className="w-3 h-3" />}
      {children}
    </span>
  );
}
