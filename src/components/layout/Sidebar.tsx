import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  FileSpreadsheet,
  GraduationCap,
  Award,
  Home,
  ClipboardCheck,
  Settings,
  UserCircle2,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserStore } from '@/stores/userStore';
import type { Permission } from '@/types';

interface MenuItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission;
}

const menuItems: MenuItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard' },
  { path: '/courses', label: '选课中心', icon: BookOpen, permission: 'courses' },
  { path: '/status', label: '学籍异动', icon: FileSpreadsheet, permission: 'status' },
  { path: '/grades', label: '成绩中心', icon: GraduationCap, permission: 'grades' },
  { path: '/scholarship', label: '奖学金', icon: Award, permission: 'scholarship' },
  { path: '/dormitory', label: '宿舍管理', icon: Home, permission: 'dormitory' },
  { path: '/attendance', label: '考勤中心', icon: ClipboardCheck, permission: 'attendance' },
  { path: '/system', label: '系统管理', icon: Settings, permission: 'system' },
  { path: '/profile', label: '个人中心', icon: UserCircle2, permission: 'profile' },
];

export default function Sidebar() {
  const location = useLocation();
  const { user, hasPermission } = useUserStore();

  const visibleItems = menuItems.filter((item) => hasPermission(item.permission));

  return (
    <aside className="w-64 shrink-0 h-screen sticky top-0 flex flex-col border-r border-white/5 bg-gradient-to-b from-[#0d1f38]/95 to-[#0a1628]/95 backdrop-blur-xl">
      <div className="h-16 flex items-center gap-3 px-6 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-cyan to-brand-navy flex items-center justify-center shadow-glow">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-[15px] font-bold gradient-text leading-tight">智慧教务</h1>
          <p className="text-[11px] text-white/40 leading-tight">Smart Edu Platform</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {visibleItems.map((item, idx) => {
          const Icon = item.icon;
          const isActive =
            location.pathname === item.path ||
            (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className="relative block"
              style={{ animationDelay: `${idx * 30}ms` }}
            >
              <div
                className={cn(
                  'group relative flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-all duration-250',
                  isActive
                    ? 'text-white bg-gradient-to-r from-brand-cyan/20 to-transparent'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-gradient-to-b from-brand-cyan to-brand-cyan/50 shadow-glow"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon
                  className={cn(
                    'w-[18px] h-[18px] shrink-0 transition-colors',
                    isActive ? 'text-brand-cyan' : 'text-white/50 group-hover:text-brand-cyan/80'
                  )}
                />
                <span className="font-medium">{item.label}</span>
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-cyan shadow-glow" />
                )}
              </div>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/5">
        <div className="glass-card p-3">
          <div className="flex items-center gap-3">
            <img
              src={user?.avatar}
              alt={user?.name}
              className="w-9 h-9 rounded-lg object-cover ring-2 ring-brand-cyan/30"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-[11px] text-white/40 truncate">
                {user?.role === 'student'
                  ? '学生'
                  : user?.role === 'counselor'
                  ? '辅导员'
                  : user?.role === 'department'
                  ? '院系教务'
                  : user?.role === 'academic'
                  ? '教务处'
                  : '校领导'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
