import { useState, useRef, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  ChevronDown,
  Building2,
  CalendarDays,
  Download,
  Bell,
  User,
  LogOut,
  Settings,
  Shield,
  CircleDot,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserStore } from '@/stores/userStore';
import { useToastStore } from '@/stores/toastStore';

const colleges = [
  { id: 'all', name: '全部学院' },
  { id: 'cs', name: '计算机科学与技术学院', color: '#00D4AA' },
  { id: 'ee', name: '电子信息工程学院', color: '#3B82F6' },
  { id: 'me', name: '机械工程学院', color: '#F5A623' },
  { id: 'ba', name: '经济管理学院', color: '#FF5A5F' },
];

const semesters = [
  { id: '2025-2026-2', name: '2025-2026学年 第二学期' },
  { id: '2025-2026-1', name: '2025-2026学年 第一学期' },
  { id: '2024-2025-2', name: '2024-2025学年 第二学期' },
];

const mockNotifications = [
  { id: '1', title: '选课提醒', desc: '2025-2026学年第二学期选课即将开始', time: '5分钟前', unread: true },
  { id: '2', title: '成绩发布', desc: '高等数学(下)成绩已发布', time: '2小时前', unread: true },
  { id: '3', title: '奖学金申请', desc: '国家奖学金申请通道已开放', time: '1天前', unread: false },
];

export default function Header() {
  const location = useLocation();
  const { user, logout, switchRole } = useUserStore();
  const { showToast } = useToastStore();

  const [collegeOpen, setCollegeOpen] = useState(false);
  const [semesterOpen, setSemesterOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [selectedCollege, setSelectedCollege] = useState(colleges[0]);
  const [selectedSemester, setSelectedSemester] = useState(semesters[0]);

  const collegeRef = useRef<HTMLDivElement>(null);
  const semesterRef = useRef<HTMLDivElement>(null);
  const notifyRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (collegeRef.current && !collegeRef.current.contains(e.target as Node)) setCollegeOpen(false);
      if (semesterRef.current && !semesterRef.current.contains(e.target as Node)) setSemesterOpen(false);
      if (notifyRef.current && !notifyRef.current.contains(e.target as Node)) setNotifyOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const pathSegments = location.pathname.split('/').filter(Boolean);
  const breadcrumbMap: Record<string, string> = {
    dashboard: 'Dashboard',
    courses: '选课中心',
    status: '学籍异动',
    grades: '成绩中心',
    scholarship: '奖学金',
    dormitory: '宿舍管理',
    attendance: '考勤中心',
    system: '系统管理',
    profile: '个人中心',
  };

  const unreadCount = mockNotifications.filter((n) => n.unread).length;

  const handleExport = () => {
    showToast('success', '报告导出成功，正在下载...');
  };

  return (
    <header className="h-16 shrink-0 flex items-center gap-4 px-6 border-b border-white/5 bg-[#0a1628]/70 backdrop-blur-xl sticky top-0 z-40">
      <nav className="flex items-center gap-1.5 text-sm">
        <Link to="/dashboard" className="text-white/50 hover:text-white transition-colors">
          首页
        </Link>
        {pathSegments.map((seg, idx) => (
          <div key={seg} className="flex items-center gap-1.5">
            <ChevronRight className="w-3.5 h-3.5 text-white/25" />
            <span className={cn(idx === pathSegments.length - 1 ? 'text-white font-medium' : 'text-white/50')}>
              {breadcrumbMap[seg] || seg}
            </span>
          </div>
        ))}
      </nav>

      <div className="ml-6 flex items-center gap-2">
        <div className="relative" ref={collegeRef}>
          <button
            onClick={() => {
              setCollegeOpen(!collegeOpen);
              setSemesterOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/8 hover:border-brand-cyan/40 hover:bg-white/10 transition-all text-sm"
          >
            <Building2 className="w-4 h-4 text-brand-cyan" />
            <span className="text-white/80 max-w-[160px] truncate">{selectedCollege.name}</span>
            {selectedCollege.color && (
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: selectedCollege.color }}
              />
            )}
            <ChevronDown className={cn('w-3.5 h-3.5 text-white/40 transition-transform', collegeOpen && 'rotate-180')} />
          </button>
          <AnimatePresence>
            {collegeOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full left-0 mt-2 w-64 glass-card p-1.5 z-50"
              >
                {colleges.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedCollege(c);
                      setCollegeOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-left transition-colors',
                      selectedCollege.id === c.id
                        ? 'bg-brand-cyan/15 text-brand-cyan'
                        : 'text-white/75 hover:bg-white/5 hover:text-white'
                    )}
                  >
                    {c.color && (
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                    )}
                    {c.name}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative" ref={semesterRef}>
          <button
            onClick={() => {
              setSemesterOpen(!semesterOpen);
              setCollegeOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/8 hover:border-brand-cyan/40 hover:bg-white/10 transition-all text-sm"
          >
            <CalendarDays className="w-4 h-4 text-brand-cyan" />
            <span className="text-white/80">{selectedSemester.name}</span>
            <ChevronDown className={cn('w-3.5 h-3.5 text-white/40 transition-transform', semesterOpen && 'rotate-180')} />
          </button>
          <AnimatePresence>
            {semesterOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full left-0 mt-2 w-64 glass-card p-1.5 z-50"
              >
                {semesters.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedSemester(s);
                      setSemesterOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-left transition-colors',
                      selectedSemester.id === s.id
                        ? 'bg-brand-cyan/15 text-brand-cyan'
                        : 'text-white/75 hover:bg-white/5 hover:text-white'
                    )}
                  >
                    {selectedSemester.id === s.id && <CircleDot className="w-3.5 h-3.5 shrink-0" />}
                    <span className={cn(selectedSemester.id !== s.id && 'ml-6')}>{s.name}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg btn-gold text-sm"
        >
          <Download className="w-4 h-4" />
          <span>导出报告</span>
        </button>

        <div className="relative" ref={notifyRef}>
          <button
            onClick={() => {
              setNotifyOpen(!notifyOpen);
              setUserMenuOpen(false);
            }}
            className="relative w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/8 hover:border-brand-cyan/40 hover:bg-white/10 transition-all"
          >
            <Bell className="w-[18px] h-[18px] text-white/70" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-orange animate-pulseGlow" />
            )}
          </button>
          <AnimatePresence>
            {notifyOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full right-0 mt-2 w-80 glass-card overflow-hidden z-50"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
                  <h3 className="text-sm font-semibold text-white">通知消息</h3>
                  <span className="text-[11px] text-brand-cyan">{unreadCount} 条未读</span>
                </div>
                <div className="max-h-80 overflow-y-auto p-1.5">
                  {mockNotifications.map((n) => (
                    <div
                      key={n.id}
                      className="flex gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <div className="relative mt-0.5">
                        <div className="w-7 h-7 rounded-full bg-brand-cyan/15 flex items-center justify-center">
                          <Bell className="w-3.5 h-3.5 text-brand-cyan" />
                        </div>
                        {n.unread && (
                          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-brand-orange" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-white font-medium truncate">{n.title}</p>
                        <p className="text-[12px] text-white/50 mt-0.5 line-clamp-2">{n.desc}</p>
                        <p className="text-[11px] text-white/30 mt-1">{n.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-2.5 border-t border-white/5">
                  <button className="w-full text-center text-xs text-brand-cyan hover:underline">查看全部通知</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => {
              setUserMenuOpen(!userMenuOpen);
              setNotifyOpen(false);
            }}
            className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-lg bg-white/5 border border-white/8 hover:border-brand-cyan/40 hover:bg-white/10 transition-all"
          >
            <img
              src={user?.avatar}
              alt={user?.name}
              className="w-7 h-7 rounded-md object-cover ring-1 ring-brand-cyan/30"
            />
            <div className="text-left">
              <p className="text-sm text-white font-medium leading-tight">{user?.name}</p>
              <p className="text-[10px] text-white/40 leading-tight">{user?.department}</p>
            </div>
            <ChevronDown className={cn('w-3.5 h-3.5 text-white/40 transition-transform', userMenuOpen && 'rotate-180')} />
          </button>
          <AnimatePresence>
            {userMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full right-0 mt-2 w-56 glass-card p-1.5 z-50"
              >
                <div className="px-3 py-2.5 border-b border-white/5 mb-1">
                  <p className="text-sm font-semibold text-white">切换角色</p>
                  <p className="text-[11px] text-white/40 mt-0.5">当前角色决定可见菜单</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {(['student', 'counselor', 'department', 'academic', 'leader'] as const).map((role) => (
                      <button
                        key={role}
                        onClick={() => switchRole(role)}
                        className={cn(
                          'px-2 py-1 rounded-md text-[11px] transition-colors',
                          user?.role === role
                            ? 'bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40'
                            : 'bg-white/5 text-white/60 border border-transparent hover:text-white hover:bg-white/10'
                        )}
                      >
                        {role === 'student'
                          ? '学生'
                          : role === 'counselor'
                          ? '辅导员'
                          : role === 'department'
                          ? '院系'
                          : role === 'academic'
                          ? '教务处'
                          : '校领导'}
                      </button>
                    ))}
                  </div>
                </div>
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-white/75 hover:bg-white/5 hover:text-white transition-colors"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <User className="w-4 h-4" />
                  个人中心
                </Link>
                <button
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-white/75 hover:bg-white/5 hover:text-white transition-colors text-left"
                >
                  <FileText className="w-4 h-4" />
                  我的档案
                </button>
                <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-white/75 hover:bg-white/5 hover:text-white transition-colors text-left">
                  <Shield className="w-4 h-4" />
                  安全设置
                </button>
                <Link
                  to="/system"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-white/75 hover:bg-white/5 hover:text-white transition-colors"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <Settings className="w-4 h-4" />
                  系统设置
                </Link>
                <div className="h-px bg-white/5 my-1" />
                <button
                  onClick={() => {
                    logout();
                    setUserMenuOpen(false);
                    showToast('info', '已退出登录');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-brand-orange hover:bg-brand-orange/10 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4" />
                  退出登录
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
