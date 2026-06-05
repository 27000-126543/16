import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserRole, Permission } from '../types';
import { users } from '../data/users';

const rolePermissions: Record<UserRole, Permission[]> = {
  student: ['courses', 'status', 'grades', 'scholarship', 'dormitory', 'attendance', 'profile'],
  counselor: ['dashboard', 'status', 'grades', 'attendance', 'profile'],
  department: ['dashboard', 'status', 'grades', 'scholarship', 'attendance', 'profile'],
  academic: ['dashboard', 'status', 'grades', 'scholarship', 'attendance', 'system', 'profile'],
  leader: ['dashboard', 'grades', 'scholarship', 'attendance', 'system', 'profile'],
};

interface UserStore {
  user: User | null;
  isAuthenticated: boolean;
  login: (role?: UserRole) => void;
  logout: () => void;
  switchRole: (role: UserRole) => void;
  hasPermission: (permission: Permission) => boolean;
}

const findUserByRole = (role: UserRole): User => {
  return users.find((u) => u.role === role) ?? users[0];
};

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      user: findUserByRole('student'),
      isAuthenticated: true,
      login: (role) => {
        const targetRole = role ?? 'student';
        const user = findUserByRole(targetRole);
        set({ user, isAuthenticated: true });
      },
      logout: () => {
        set({ user: null, isAuthenticated: false });
      },
      switchRole: (role) => {
        const user = findUserByRole(role);
        set({ user });
      },
      hasPermission: (permission) => {
        const user = get().user;
        if (!user) return false;
        return rolePermissions[user.role]?.includes(permission) ?? false;
      },
    }),
    {
      name: 'user-storage',
    }
  )
);
