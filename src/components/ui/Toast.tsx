import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToastStore } from '@/stores/toastStore';
import { cn } from '@/lib/utils';
import type { ToastType } from '@/types';

const config: Record<ToastType, { icon: typeof CheckCircle2; color: string; bg: string; border: string }> = {
  success: {
    icon: CheckCircle2,
    color: 'text-brand-green',
    bg: 'from-brand-green/20 to-brand-green/5',
    border: 'border-brand-green/30',
  },
  error: {
    icon: XCircle,
    color: 'text-brand-red',
    bg: 'from-brand-red/20 to-brand-red/5',
    border: 'border-brand-red/30',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-brand-yellow',
    bg: 'from-brand-yellow/20 to-brand-yellow/5',
    border: 'border-brand-yellow/30',
  },
  info: {
    icon: Info,
    color: 'text-brand-cyan',
    bg: 'from-brand-cyan/20 to-brand-cyan/5',
    border: 'border-brand-cyan/30',
  },
};

export default function Toast() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const { icon: Icon, color, bg, border } = config[toast.type];
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={cn(
                'pointer-events-auto min-w-[280px] max-w-sm flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-xl bg-gradient-to-br shadow-xl',
                bg,
                border
              )}
            >
              <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', color)} />
              <div className="flex-1 min-w-0 pt-0.5">
                <p className="text-sm text-white font-medium leading-snug">{toast.message}</p>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="shrink-0 w-6 h-6 rounded-md flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-colors -mr-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
