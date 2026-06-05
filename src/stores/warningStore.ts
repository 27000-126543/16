import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WarningItem } from '../types';
import { mockWarnings } from '../data/warnings';

interface WarningStore {
  warnings: WarningItem[];
  addWarning: (
    warning: Omit<WarningItem, 'id' | 'createdAt' | 'isRead'>
  ) => void;
  markAsRead: (warningId: string) => void;
  setWarnings: (warnings: WarningItem[]) => void;
}

export const useWarningStore = create<WarningStore>()(
  persist(
    (set) => ({
      warnings: mockWarnings,
      addWarning: (warning) => {
        const newWarning: WarningItem = {
          ...warning,
          id: `W${Date.now()}`,
          createdAt: Date.now(),
          isRead: false,
        };
        set((s) => ({
          warnings: [newWarning, ...s.warnings],
        }));
      },
      markAsRead: (warningId) => {
        set((s) => ({
          warnings: s.warnings.map((w) =>
            w.id === warningId ? { ...w, isRead: true } : w
          ),
        }));
      },
      setWarnings: (warnings) => {
        set({ warnings });
      },
    }),
    {
      name: 'warning-storage',
    }
  )
);
