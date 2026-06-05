import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap,
  UserCheck,
  Building2,
  ClipboardList,
  Crown,
  BookOpen,
  LineChart,
  Award,
  Home as HomeIcon,
  CalendarCheck,
  ShieldCheck,
  Sparkles,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import { useUserStore } from '@/stores/userStore';
import { useToastStore } from '@/stores/toastStore';
import type { UserRole } from '@/types';
import { cn } from '@/lib/utils';

const roleOptions: Array<{
  role: UserRole;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
  defaultAccount: string;
}> = [
  { role: 'student', name: '学生', icon: GraduationCap, desc: '课程、成绩、学籍', defaultAccount: '张小明' },
  { role: 'counselor', name: '辅导员', icon: UserCheck, desc: '班级管理、考勤', defaultAccount: '李辅导员' },
  { role: 'department', name: '院系教务', icon: Building2, desc: '院系教学管理', defaultAccount: '王教务' },
  { role: 'academic', name: '教务处', icon: ClipboardList, desc: '全校教务统筹', defaultAccount: '赵主任' },
  { role: 'leader', name: '校领导', icon: Crown, desc: '全局数据决策', defaultAccount: '钱校长' },
];

const coreFeatures = [
  { icon: BookOpen, name: '课程管理', desc: '选课排课一站式' },
  { icon: LineChart, name: '成绩分析', desc: '多维数据洞察' },
  { icon: Award, name: '奖助学金', desc: '评审流程透明' },
  { icon: HomeIcon, name: '宿舍管理', desc: '智能匹配分配' },
  { icon: CalendarCheck, name: '考勤签到', desc: '实时预警提醒' },
  { icon: ShieldCheck, name: '学籍异动', desc: '多级审批流转' },
];

export default function Login() {
  const navigate = useNavigate();
  const login = useUserStore((s) => s.login);
  const { showToast } = useToastStore();

  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('123456');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    const opt = roleOptions.find((o) => o.role === role);
    if (opt) {
      setAccount(opt.defaultAccount);
      setPassword('123456');
    }
  };

  const handleLogin = async () => {
    if (!selectedRole) return;
    if (!account.trim()) {
      showToast('error', '请输入账号');
      return;
    }
    if (!password) {
      showToast('error', '请输入密码');
      return;
    }
    setLoading(true);
    try {
      await login({ name: account.trim(), password, role: selectedRole });
      showToast('success', '登录成功');
      navigate(selectedRole === 'student' ? '/courses' : '/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '登录失败';
      showToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-brand-navy/40 rounded-full blur-3xl -translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 right-0 w-[700px] h-[700px] bg-brand-cyan/20 rounded-full blur-3xl translate-x-1/4 translate-y-1/4" />
        <div className="absolute top-1/2 left-1/2 w-[500px] h-[500px] bg-brand-navy/25 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      </div>

      <div className="relative min-h-screen flex items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8"
        >
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
            className="hidden lg:flex flex-col justify-between p-10 glass-card relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-brand-cyan/20 to-transparent rounded-full blur-3xl -translate-y-1/3 translate-x-1/3" />
            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex items-center gap-3 mb-8"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-brand-cyan to-brand-navy flex items-center justify-center shadow-glow">
                  <Sparkles className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold gradient-text">智慧教务学工平台</h1>
                  <p className="text-sm text-white/50">Smart Academic Service Platform</p>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.45 }}
                className="space-y-4"
              >
                <h2 className="text-4xl font-bold leading-tight">
                  数据驱动的
                  <br />
                  <span className="gradient-text">智慧校园生态</span>
                </h2>
                <p className="text-white/60 text-lg leading-relaxed max-w-md">
                  一站式整合课程、成绩、奖助、考勤、宿舍、学籍等核心业务，
                  让教学管理更高效、更智能、更透明。
                </p>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="relative z-10 grid grid-cols-3 gap-3"
            >
              {coreFeatures.map((f, i) => (
                <motion.div
                  key={f.name}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.7 + i * 0.08 }}
                  className="p-3 rounded-xl bg-white/5 border border-white/10 text-center"
                >
                  <f.icon className="w-6 h-6 text-brand-cyan mx-auto mb-2" />
                  <p className="text-sm font-medium text-white/90">{f.name}</p>
                  <p className="text-xs text-white/40 mt-0.5">{f.desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
            className="glass-card p-8 lg:p-10 relative overflow-hidden"
          >
            <div className="lg:hidden flex items-center gap-3 mb-8">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-cyan to-brand-navy flex items-center justify-center shadow-glow">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold gradient-text">智慧教务学工平台</h1>
                <p className="text-xs text-white/50">Smart Academic Service Platform</p>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.3 }}
            >
              <h3 className="text-2xl font-bold mb-1">欢迎登录</h3>
              <p className="text-white/50 mb-6">请选择您的身份后继续</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4 }}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-7"
            >
              {roleOptions.map((opt, i) => {
                const Icon = opt.icon;
                const active = selectedRole === opt.role;
                return (
                  <motion.button
                    key={opt.role}
                    type="button"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, delay: 0.45 + i * 0.06 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleRoleSelect(opt.role)}
                    className={cn(
                      'relative group p-3 rounded-xl border transition-all duration-300 flex flex-col items-center gap-1.5 text-left',
                      active
                        ? 'bg-brand-cyan/10 border-brand-cyan/60 shadow-glow'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/20'
                    )}
                  >
                    <AnimatePresence>
                      {active && (
                        <motion.div
                          layoutId="role-active"
                          className="absolute inset-0 rounded-xl border border-brand-cyan/50"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                    </AnimatePresence>
                    <Icon
                      className={cn(
                        'w-6 h-6 relative z-10 transition-colors',
                        active ? 'text-brand-cyan' : 'text-white/70 group-hover:text-white/90'
                      )}
                    />
                    <span
                      className={cn(
                        'text-sm font-semibold relative z-10',
                        active ? 'text-white' : 'text-white/85'
                      )}
                    >
                      {opt.name}
                    </span>
                    <span className="text-[11px] text-white/40 relative z-10 leading-tight text-center">
                      {opt.desc}
                    </span>
                  </motion.button>
                );
              })}
            </motion.div>

            <AnimatePresence mode="wait">
              {selectedRole && (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <div className="space-y-4">
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.05 }}
                    >
                      <label className="block text-sm text-white/70 mb-1.5">账号</label>
                      <input
                        type="text"
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                        placeholder="请输入账号"
                        className="input-field"
                      />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.12 }}
                    >
                      <label className="block text-sm text-white/70 mb-1.5">密码</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="请输入密码"
                          className="input-field pr-11"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.18 }}
                      className="flex items-center justify-between"
                    >
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <span
                          onClick={() => setRemember((v) => !v)}
                          className={cn(
                            'w-4 h-4 rounded border flex items-center justify-center transition-all',
                            remember
                              ? 'bg-brand-cyan border-brand-cyan'
                              : 'bg-transparent border-white/30 hover:border-white/50'
                          )}
                        >
                          {remember && <CheckCircle2 className="w-3.5 h-3.5 text-brand-deep" />}
                        </span>
                        <span className="text-sm text-white/70">记住密码</span>
                      </label>
                      <a href="#" className="text-sm text-brand-cyan hover:text-brand-cyan2 transition-colors">
                        忘记密码?
                      </a>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.24 }}
                    >
                      <button
                        type="button"
                        onClick={handleLogin}
                        disabled={loading}
                        className="btn-primary w-full py-2.5 flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <>
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                              className="w-4 h-4 border-2 border-brand-deep/40 border-t-brand-deep rounded-full"
                            />
                            登录中...
                          </>
                        ) : (
                          <>登 录</>
                        )}
                      </button>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.85 }}
              className="mt-7 text-center text-xs text-white/35"
            >
              登录即代表您同意《服务协议》与《隐私政策》
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
