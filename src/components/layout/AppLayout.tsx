import { useEffect, useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import ToastContainer from '@/components/ui/ToastContainer';
import { useUserStore } from '@/stores/userStore';
import type { Permission, UserRole } from '@/types';
import { AlertTriangle } from 'lucide-react';

const pathPermissionMap: Record<string, Permission> = {
  '/dashboard': 'dashboard',
  '/courses': 'courses',
  '/status': 'status',
  '/grades': 'grades',
  '/scholarship': 'scholarship',
  '/dormitory': 'dormitory',
  '/attendance': 'attendance',
  '/system': 'system',
  '/profile': 'profile',
};

function ForbiddenPage() {
  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-brand-red/15 border-2 border-brand-red/40 flex items-center justify-center">
          <AlertTriangle className="w-10 h-10 text-brand-red" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">403 访问被拒绝</h1>
        <p className="text-white/50 mb-6">您当前角色暂无权限访问该页面，请联系管理员或使用其他账号登录。</p>
        <button
          onClick={() => (window.location.href = '/login')}
          className="btn-primary"
        >
          返回登录
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const location = useLocation();
  const { user, isAuthenticated, token, refreshUser } = useUserStore();
  const [refreshing, setRefreshing] = useState(true);
  const [refreshDone, setRefreshDone] = useState(false);

  useEffect(() => {
    if (!token) {
      setRefreshing(false);
      setRefreshDone(true);
      return;
    }
    let cancelled = false;
    refreshUser()
      .then(() => {
        if (!cancelled) {
          setRefreshing(false);
          setRefreshDone(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRefreshing(false);
          setRefreshDone(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, refreshUser]);

  if (!refreshDone || refreshing) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="w-8 h-8 border-3 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const permission = pathPermissionMap[location.pathname];
  if (permission) {
    const hasPermission = useUserStore.getState().hasPermission(permission);
    if (!hasPermission) {
      return (
        <div className="flex min-h-screen relative z-10">
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0">
            <Header />
            <ForbiddenPage />
          </div>
          <ToastContainer />
        </div>
      );
    }
  }

  return (
    <div className="flex min-h-screen relative z-10">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
