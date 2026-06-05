import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserRole, Permission } from '../types';
import { login as apiLogin, getMe as apiGetMe } from '../api/auth';

const rolePermissions: Record<UserRole, Permission[]> = {
  student: ['courses', 'status', 'grades', 'scholarship', 'dormitory', 'attendance', 'profile'],
  counselor: ['dashboard', 'status', 'grades', 'attendance', 'profile'],
  department: ['dashboard', 'status', 'grades', 'scholarship', 'attendance', 'profile'],
  academic: ['dashboard', 'status', 'grades', 'scholarship', 'attendance', 'system', 'profile'],
  leader: ['dashboard', 'grades', 'scholarship', 'attendance', 'system', 'profile'],
};

interface UserStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (params: { name: string; password: string; role?: UserRole }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
  switchRole: (role: UserRole) => void;
}

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: async (params) => {
        const result = await apiLogin(params);
        set({
          user: result.user,
          token: result.token,
          isAuthenticated: true,
        });
      },
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false });
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      },
      refreshUser: async () => {
        try {
          const user = await apiGetMe();
          set({ user });
        } catch (err) {
          set({ user: null, token: null, isAuthenticated: false });
        }
      },
      hasPermission: (permission) => {
        const user = get().user;
        if (!user) return false;
        return rolePermissions[user.role]?.includes(permission) ?? false;
      },
      switchRole: (role) => {
        const user = get().user;
        if (user) {
          set({ user: { ...user, role } });
        }
      },
    }),
    {
      name: 'user-storage',
    }
  )
);
