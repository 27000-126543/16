import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  QrCode,
  BarChart3,
  Timer,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Phone,
  UserCheck,
  Calendar,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import GradientCard from '@/components/ui/GradientCard';
import ProgressRing from '@/components/ui/ProgressRing';
import TagChip from '@/components/ui/TagChip';
import { useToastStore } from '@/stores/toastStore';
import { cn } from '@/lib/utils';
import {
  getMyAttendance,
  getQrCode,
  scanQrCode,
  type MyAttendanceStats,
} from '@/api/attendance';

type TabType = 'scan' | 'stats';

const tabs: { key: TabType; label: string; icon: typeof QrCode }[] = [
  { key: 'scan', label: '扫码签到', icon: QrCode },
  { key: 'stats', label: '缺勤统计', icon: BarChart3 },
];

function generateCalendarDataFromStats(calendarData: Record<string, number>) {
  const data: { date: string; status: 'present' | 'absent' | 'late' | 'leave' }[] = [];
  const statusFromCount = (count: number): 'present' | 'absent' | 'late' | 'leave' => {
    if (count >= 3) return 'absent';
    if (count === 2) return 'late';
    if (count === 1) return 'leave';
    return 'present';
  };
  const baseDate = new Date();
  baseDate.setDate(1);
  for (let i = 0; i < 31; i++) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + i);
    if (d.getMonth() !== baseDate.getMonth()) break;
    const key = d.toISOString().split('T')[0];
    data.push({
      date: key,
      status: statusFromCount(calendarData[key] ?? 0),
    });
  }
  return data;
}

const getCalendarColor = (status: string) => {
  switch (status) {
    case 'absent':
      return 'bg-brand-red/60';
    case 'late':
      return 'bg-brand-yellow/60';
    case 'leave':
      return 'bg-brand-blue/60';
    default:
      return 'bg-brand-green/30';
  }
};

function ScanSignIn() {
  const [countdown, setCountdown] = useState(60);
  const [qrKey, setQrKey] = useState(0);
  const [signedIn, setSignedIn] = useState(false);
  const [qrToken, setQrToken] = useState<string>('');
  const [courseName, setCourseName] = useState<string>('数据结构与算法');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToastStore();

  const refreshQr = async () => {
    setLoading(true);
    try {
      const res = await getQrCode('c001');
      setQrToken(res.qrToken);
      setCourseName(res.courseName);
      setCountdown(Math.max(5, Math.floor((res.expireAt - Date.now()) / 1000)));
      setQrKey((k) => k + 1);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '获取二维码失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshQr();
  }, []);

  useEffect(() => {
    if (signedIn) return;
    if (countdown <= 0) {
      refreshQr();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, signedIn]);

  const handleRefresh = () => {
    refreshQr();
  };

  const handleSignIn = async () => {
    if (!qrToken) {
      showToast('warning', '二维码未加载');
      return;
    }
    setLoading(true);
    try {
      await scanQrCode({ qrToken, courseId: 'c001' });
      setSignedIn(true);
      showToast('success', '签到成功');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '签到失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-md mx-auto"
    >
      <GradientCard className="p-8 text-center">
        <AnimatePresence mode="wait">
          {!signedIn ? (
            <motion.div
              key="qr"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
            >
              <h2 className="text-lg font-semibold text-white mb-1">课堂签到</h2>
              <p className="text-sm text-white/50 mb-6">
                {courseName} · 请使用微信扫描下方二维码完成签到
              </p>

              <div className="relative inline-block mb-6">
                <div className="p-5 rounded-2xl bg-white border-4 border-brand-cyan/30 animate-pulseGlow min-h-[250px] min-w-[250px] flex items-center justify-center">
                  {loading && !qrToken ? (
                    <div className="w-8 h-8 border-3 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
                  ) : (
                    <QRCodeSVG
                      key={qrKey}
                      value={qrToken || `attendance-sign-${Date.now()}-${qrKey}`}
                      size={200}
                      level="H"
                      fgColor="#0A1628"
                      bgColor="#ffffff"
                    />
                  )}
                </div>
                <div className="absolute -top-3 -right-3">
                  <ProgressRing
                    value={countdown}
                    max={60}
                    size={42}
                    strokeWidth={4}
                    color="#00D4AA"
                    showLabel={false}
                  />
                  <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-brand-cyan">
                    {countdown}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 mb-6 text-sm text-white/50">
                <Timer className="w-4 h-4 text-brand-cyan" />
                <span>二维码将在</span>
                <span className="text-brand-cyan font-semibold font-mono">{countdown}s</span>
                <span>后自动刷新</span>
              </div>

              <div className="flex gap-3 justify-center">
                <button
                  onClick={handleRefresh}
                  disabled={loading}
                  className="btn-ghost flex items-center gap-2 text-sm"
                >
                  <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
                  手动刷新
                </button>
                <button onClick={handleSignIn} disabled={loading || !qrToken} className="btn-primary flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  {loading ? '签到中...' : '模拟签到'}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, type: 'spring' }}
              className="py-8"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.1 }}
                className="w-24 h-24 mx-auto mb-5 rounded-full bg-brand-green/20 border-4 border-brand-green flex items-center justify-center"
              >
                <CheckCircle2 className="w-14 h-14 text-brand-green" />
              </motion.div>
              <h2 className="text-xl font-bold text-brand-green mb-2">签到成功</h2>
              <p className="text-sm text-white/50">
                {courseName} · {new Date().toLocaleString('zh-CN')}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </GradientCard>
    </motion.div>
  );
}

function AbsenceStats({ stats, loading: loadingStats }: { stats: MyAttendanceStats | null; loading: boolean }) {
  const absent = stats?.absentCount ?? 0;
  const threshold = 5;
  const percent = Math.min((absent / threshold) * 100, 100);
  const calendarData = stats ? generateCalendarDataFromStats(stats.calendarData) : [];

  if (loadingStats || !stats) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-3 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-5"
    >
      <GradientCard className="p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-brand-orange" />
            缺勤预警
          </h3>
          <TagChip variant={absent >= threshold ? 'danger' : 'warning'}>
            {absent >= threshold ? '已触发预警' : stats.warningTriggered ? '注意' : '正常'}
          </TagChip>
        </div>

        <div className="flex items-center gap-6">
          <ProgressRing
            value={absent}
            max={threshold}
            size={100}
            strokeWidth={8}
            color={absent >= threshold ? '#EF4444' : absent >= 3 ? '#F59E0B' : '#00D4AA'}
            showLabel={false}
          />
          <div className="flex-1">
            <div className="text-sm text-white/50 mb-1">累计缺勤</div>
            <div className="text-4xl font-bold font-mono mb-1"
              style={{ color: absent >= threshold ? '#EF4444' : absent >= 3 ? '#F59E0B' : '#00D4AA' }}
            >
              {absent}
              <span className="text-lg text-white/40 ml-1">/ {threshold} 次</span>
            </div>
            <div className="relative h-3 rounded-full bg-white/5 overflow-hidden">
              <div
                className="absolute h-full rounded-full transition-all"
                style={{
                  width: `${percent}%`,
                  background:
                    absent >= threshold
                      ? 'linear-gradient(90deg, #EF4444, #FF5A5F)'
                      : absent >= 3
                        ? 'linear-gradient(90deg, #F59E0B, #F5A623)'
                        : 'linear-gradient(90deg, #00D4AA, #00E5BC)',
                }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-brand-red z-10"
                style={{ left: `${threshold}%` }}
              />
            </div>
            <div className="mt-2 text-xs text-white/40">
              红线：5次达到警戒线
            </div>
          </div>
        </div>

        <div className="divider-glow my-5" />

        <div className="grid grid-cols-4 gap-3">
          <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/5">
            <div className="text-xs text-white/40">应出勤</div>
            <div className="text-xl font-bold text-white font-mono mt-1">
              {stats.totalClasses}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/5">
            <div className="text-xs text-white/40">缺勤</div>
            <div className="text-xl font-bold text-brand-red font-mono mt-1">
              {absent}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/5">
            <div className="text-xs text-white/40">迟到</div>
            <div className="text-xl font-bold text-brand-yellow font-mono mt-1">
              {stats.lateCount}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/5">
            <div className="text-xs text-white/40">出勤率</div>
            <div className="text-xl font-bold text-brand-cyan font-mono mt-1">
              {Math.round(stats.attendanceRate * 100) / 100}%
            </div>
          </div>
        </div>

        <div className="divider-glow my-5" />

        <div className="flex flex-wrap gap-3">
          <TagChip variant={stats.counselorNotified ? 'success' : 'warning'}>
            <UserCheck className="w-3 h-3" />
            {stats.counselorNotified ? '已通知辅导员' : '待通知辅导员'}
          </TagChip>
          <TagChip variant={stats.parentNotified ? 'success' : 'danger'}>
            <Phone className="w-3 h-3" />
            {stats.parentNotified ? '已通知家长' : '待通知家长'}
          </TagChip>
        </div>
      </GradientCard>

      <GradientCard className="p-6">
        <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-brand-cyan" />
          考勤日历热力图
        </h3>
        <div className="grid grid-cols-7 gap-1.5 mb-3">
          {['一', '二', '三', '四', '五', '六', '日'].map((d) => (
            <div key={d} className="text-center text-xs text-white/40 py-1">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {calendarData.map((d, idx) => (
            <div
              key={d.date}
              className={cn(
                'aspect-square rounded-md flex items-center justify-center text-[10px] transition-all',
                getCalendarColor(d.status)
              )}
              title={`${d.date}: ${d.status}`}
              style={{ opacity: d.status === 'present' ? 0.3 + (idx % 3) * 0.2 : 1 }}
            >
              {idx + 1}
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-end gap-3 text-xs text-white/40">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-brand-green/30 inline-block" /> 出勤
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-brand-yellow/60 inline-block" /> 迟到
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-brand-blue/60 inline-block" /> 请假
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-brand-red/60 inline-block" /> 缺勤
          </span>
        </div>
      </GradientCard>
    </motion.div>
  );
}

export default function AttendancePage() {
  const [activeTab, setActiveTab] = useState<TabType>('scan');
  const [stats, setStats] = useState<MyAttendanceStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab === 'stats') {
      getMyAttendance()
        .then((s) => setStats(s))
        .finally(() => setLoading(false));
    }
  }, [activeTab]);

  return (
    <div className="relative z-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-white mb-1">考勤中心</h1>
        <p className="text-sm text-white/50">课堂签到与缺勤统计</p>
      </motion.div>

      <div className="glass-card p-1.5 inline-flex gap-1 mb-6">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all',
                active
                  ? 'bg-gradient-to-r from-brand-cyan/20 to-brand-cyan/10 text-brand-cyan shadow-glow'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'scan' && <ScanSignIn />}
      {activeTab === 'stats' && <AbsenceStats stats={stats} loading={loading} />}
    </div>
  );
}
