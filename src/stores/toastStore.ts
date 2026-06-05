import { create } from 'zustand';
import type { ToastItem, ToastType } from '@/types';

interface ToastState {
  toasts: ToastItem[];
  showToast: (type: ToastType, message: string, duration?: number) => void;
  removeToast: (id: string) => void;
  clearAll: () => void;
}

let idCounter = 0;
const generateId = () => `toast_${++idCounter}_${Date.now()}`;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  showToast: (type, message, duration = 3000) => {
    const id = generateId();
    set((state) => ({ toasts: [...state.toasts, { id, type, message, duration }] }));
    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      }, duration);
    }
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clearAll: () => set({ toasts: [] }),
}));
