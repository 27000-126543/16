import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Line, Area, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, BarChart, Cell,
} from 'recharts';
import { Users, Award, AlertTriangle, CheckCircle2, Clock, ChevronRight, FileDown, Filter } from 'lucide-react';
import { useWarningStore } from '@/stores/warningStore';
import DataStatCard from '@/components/ui/DataStatCard';
import GradientCard from '@/components/ui/GradientCard';
import TagChip from '@/components/ui/TagChip';
import { useToastStore } from '@/stores/toastStore';
import { getStats, exportTeachingReport, type StatsFilters, type DashboardWarning } from '@/api/dashboard';
import type { WarningItem } from '@/types';

const levelColor: Record<WarningItem['level'], string> = {
  blue: 'border-brand-blue/40 bg-brand-blue/10',
  yellow: 'border-brand-yellow/40 bg-brand-yellow/10',
  red: 'border-brand-red/40 bg-brand-red/10',
};
const levelDot: Record<WarningItem['level'], string> = {
  blue: 'bg-brand-blue', yellow: 'bg-brand-yellow', red: 'bg-brand-red',
};
const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45 } } };
const getAttVar = (r: number) => (r >= 97 ? 'success' : r >= 95 ? 'warning' : 'danger');
const fmtTime = (ts: number) => {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 60) return `${m}分钟前`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}小时前` : `${Math.floor(h / 24)}天前`;
};
const typeLabel = (t: string) => (t === '学业预警' ? '学业' : t === '考勤预警' ? '考勤' : t === '系统通知' ? '通知' : t === '活动通知' ? '活动' : '其他');

const gradeColorMap: Record<string, string> = {
  '优秀': '#00D4AA',
  '良好': '#3B82F6',
  '中等': '#F59E0B',
  '及格': '#F5A623',
  '不及格': '#EF4444',
};

export default function DashboardPage() {
  const { warnings, markAsRead, setWarnings } = useWarningStore();
  const { showToast } = useToastStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getStats>> | null>(null);
  const [filters, setFilters] = useState<StatsFilters>({});
  const [collegeFilter, setCollegeFilter] = useState('全部学院');
  const [gradeFilter, setGradeFilter] = useState('全部年级');
  const [semesterFilter, setSemesterFilter] = useState('2023-2024-2');
  const [exporting, setExporting] = useState(false);

  const colleges = ['全部学院', '计算机学院', '数学学院', '外语学院', '马克思主义学院', '体育学院'];
  const grades = ['全部年级', '2020级', '2021级', '2022级', '2023级', '2024级'];
  const semesters = ['2023-2024-1', '2023-2024-2', '2024-2025-1', '2024-2025-2'];

  const unread = warnings.filter((w) => !w.isRead).length;
  const ttStyle = { background: 'rgba(13,27,48,0.95)', border: '1px solid rgba(0,212,170,0.25)', borderRadius: 10, color: '#fff' };
  const tickStyle = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 };

  const loadStats = async () => {
    setLoading(true);
    try {
      const params: StatsFilters = {
        semester: semesterFilter,
      };
      if (collegeFilter !== '全部学院') params.college = collegeFilter;
      if (gradeFilter !== '全部年级') params.grade = gradeFilter;
      const result = await getStats(params);
      setStats(result);
      if (result.warnings) {
        const mapped: WarningItem[] = result.warnings.map((w: DashboardWarning) => ({
          id: w.id,
          type: (w.type === '学业预警' ? 'academic' : w.type === '考勤预警' ? 'attendance' : 'course_conflict') as WarningItem['type'],
          level: w.level,
          title: w.title,
          description: w.description,
          targetUser: w.targetUser || '',
          createdAt: w.createdAt,
          isRead: !!w.isRead,
        }));
        setWarnings(mapped);
      }
    } catch (err) {
      showToast('error', '加载统计数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [collegeFilter, gradeFilter, semesterFilter]);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const params: StatsFilters = { semester: semesterFilter };
      if (collegeFilter !== '全部学院') params.college = collegeFilter;
      if (gradeFilter !== '全部年级') params.grade = gradeFilter;
      const blob = await exportTeachingReport(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `教学报告_${semesterFilter}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('success', '报告已导出');
    } catch (err) {
      showToast('error', '导出失败');
    } finally {
      setExporting(false);
    }
  };

  const attTrend = useMemo(() => stats?.trends?.map(t => t.attendance) ?? [], [stats]);
  const scTrend = useMemo(() => stats?.trends?.map(t => t.avgGPA) ?? [], [stats]);
  const trendChart = useMemo(() => stats?.trends?.map(t => ({
    date: t.date,
    attendanceRate: t.attendance,
    averageScore: t.avgGPA,
  })) ?? [], [stats]);

  const gradeData = useMemo(() => (stats?.gradeDistribution ?? []).map(g => ({
    name: g.range,
    v: g.count,
    c: gradeColorMap[g.range] || '#3B82F6',
  })), [stats]);

  const collegeRows = useMemo(() => {
    if (!stats?.collegeStats) return [];
    return stats.collegeStats.map(c => ({
      name: c.college,
      studentCount: 0,
      attendanceRate: c.attendanceRate,
      averageScore: c.avgGPA,
      scholarshipRate: 0,
    }));
  }, [stats]);

  const displayAttendance = stats?.attendanceRate ?? 96.5;
  const displayConflict = stats?.conflictResolutionRate ?? 89.2;
  const displayScholarship = stats?.scholarshipCoverage ?? 35.6;
  const warningCount = stats?.warnings?.length ?? 48;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-5 p-6">
      <motion.div variants={item} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-white/50" />
          <select value={collegeFilter} onChange={e => setCollegeFilter(e.target.value)} className="input-field py-2 text-sm w-auto">
            {colleges.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={gradeFilter} onChange={e => setGradeFilter(e.target.value)} className="input-field py-2 text-sm w-auto">
            {grades.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <select value={semesterFilter} onChange={e => setSemesterFilter(e.target.value)} className="input-field py-2 text-sm w-auto">
            {semesters.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button onClick={handleExport} disabled={exporting || loading} className="btn-primary py-2 px-4 text-sm flex items-center gap-2">
          <FileDown className="w-4 h-4" />
          {exporting ? '导出中...' : '导出教学报告'}
        </button>
      </motion.div>

      <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DataStatCard title="整体出勤率" value={displayAttendance} unit="%" decimals={1} icon={<Users className="w-5 h-5" />} trend={2.1} trendData={attTrend} accentColor="#00D4AA" delay={0.05} loading={loading} />
        <DataStatCard title="选课冲突解决率" value={displayConflict} unit="%" decimals={1} icon={<CheckCircle2 className="w-5 h-5" />} trend={5.6} trendData={scTrend} accentColor="#3B82F6" iconBg="from-brand-blue/20 to-brand-blue/5" delay={0.1} loading={loading} />
        <DataStatCard title="奖学金覆盖率" value={displayScholarship} unit="%" decimals={1} icon={<Award className="w-5 h-5" />} trend={1.8} trendData={scTrend.map(v => v - 45)} accentColor="#F5A623" iconBg="from-brand-gold/20 to-brand-gold/5" delay={0.15} loading={loading} />
        <DataStatCard title="学业预警人数" value={warningCount} unit="人" icon={<AlertTriangle className="w-5 h-5" />} trend={-8.3} trendData={attTrend.map(v => 100 - v)} accentColor="#EF4444" iconBg="from-brand-red/20 to-brand-red/5" delay={0.2} loading={loading} />
      </motion.div>

      <motion.div variants={item} className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <GradientCard className="xl:col-span-3 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">14天趋势分析</h3>
              <p className="text-xs text-white/40 mt-0.5">出勤率 & 平均分走势</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-white/60"><span className="w-2.5 h-2.5 rounded-sm bg-brand-cyan" />出勤率</span>
              <span className="flex items-center gap-1.5 text-white/60"><span className="w-2.5 h-2.5 rounded-sm bg-brand-blue" />平均分</span>
            </div>
          </div>
          <div className="h-64">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendChart} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cyanGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00D4AA" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#00D4AA" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" tick={tickStyle} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={tickStyle} axisLine={false} tickLine={false} domain={[90, 100]} />
                  <YAxis yAxisId="right" orientation="right" tick={tickStyle} axisLine={false} tickLine={false} domain={[70, 85]} />
                  <Tooltip contentStyle={ttStyle} labelStyle={{ color: '#8bf5d8' }} />
                  <Area yAxisId="left" type="monotone" dataKey="attendanceRate" stroke="#00D4AA" strokeWidth={2.5} fill="url(#cyanGrad)" />
                  <Line yAxisId="right" type="monotone" dataKey="averageScore" stroke="#3B82F6" strokeWidth={2.5} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </GradientCard>

        <GradientCard className="xl:col-span-2 p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">成绩分布</h3>
            <p className="text-xs text-white/40 mt-0.5">按等级统计学生人数</p>
          </div>
          <div className="h-64">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gradeData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    {gradeData.map((g, i) => (
                      <linearGradient key={i} id={`bg${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={g.c} stopOpacity={1} />
                        <stop offset="100%" stopColor={g.c} stopOpacity={0.35} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="name" tick={tickStyle} axisLine={false} tickLine={false} />
                  <YAxis tick={tickStyle} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(0,212,170,0.06)' }} contentStyle={ttStyle} />
                  <Bar dataKey="v" radius={[6, 6, 0, 0]}>
                    {gradeData.map((_, i) => <Cell key={i} fill={`url(#bg${i})`} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </GradientCard>
      </motion.div>

      <motion.div variants={item} className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <GradientCard className="xl:col-span-3 p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">各学院数据概览</h3>
            <p className="text-xs text-white/40 mt-0.5">按出勤率排序</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-white/40 text-xs border-b border-white/5">
                  <th className="text-left font-medium py-2.5 px-2">学院名称</th>
                  <th className="text-right font-medium py-2.5 px-2">学生数</th>
                  <th className="text-right font-medium py-2.5 px-2">出勤率</th>
                  <th className="text-right font-medium py-2.5 px-2">平均分</th>
                  <th className="text-right font-medium py-2.5 px-2">奖学金率</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="py-8 text-center text-white/40">加载中...</td></tr>
                ) : (
                  collegeRows.slice().sort((a, b) => b.attendanceRate - a.attendanceRate).map((c, i) => (
                    <tr key={c.name} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-2 text-white/85 font-medium">
                        <span className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-gradient-to-br from-brand-cyan/20 to-brand-navy/20 flex items-center justify-center text-[10px] text-brand-cyan font-bold">{i + 1}</span>
                          {c.name}
                        </span>
                      </td>
                      <td className="text-right py-3 px-2 text-white/70 font-mono">{c.studentCount.toLocaleString()}</td>
                      <td className="text-right py-3 px-2"><TagChip variant={getAttVar(c.attendanceRate)} icon={false}>{c.attendanceRate}%</TagChip></td>
                      <td className="text-right py-3 px-2 text-white/70 font-mono">{c.averageScore}</td>
                      <td className="text-right py-3 px-2 text-white/70 font-mono">{c.scholarshipRate}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </GradientCard>

        <GradientCard className="xl:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">实时预警</h3>
              <p className="text-xs text-white/40 mt-0.5">共 {warnings.length} 条预警，{unread} 条未读</p>
            </div>
            <span className="text-xs text-brand-cyan/80 flex items-center gap-1 cursor-pointer hover:text-brand-cyan transition-colors">查看全部 <ChevronRight className="w-3.5 h-3.5" /></span>
          </div>
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {loading ? (
              <div className="py-8 text-center text-white/40">加载中...</div>
            ) : warnings.length === 0 ? (
              <div className="py-8 text-center text-white/40">暂无预警</div>
            ) : (
              warnings.map((w) => (
                <motion.div key={w.id} layout onClick={() => !w.isRead && markAsRead(w.id)}
                  className={['rounded-xl border p-3 cursor-pointer transition-all', levelColor[w.level], w.isRead ? 'opacity-60' : 'hover:scale-[1.01]'].join(' ')}>
                  <div className="flex items-start gap-3">
                    <span className="pt-0.5">
                      <span className={['w-2.5 h-2.5 rounded-full inline-block', levelDot[w.level], w.level === 'red' && !w.isRead ? 'animate-pulseGlow' : ''].join(' ')} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-white/90 truncate">{w.title}</p>
                        <span className="text-[10px] text-white/35 flex items-center gap-1 shrink-0"><Clock className="w-3 h-3" />{fmtTime(w.createdAt)}</span>
                      </div>
                      <p className="text-xs text-white/50 mt-1 line-clamp-2">{w.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-white/40">{typeLabel(w.type)}</span>
                        {!w.isRead && <span className="text-[10px] text-brand-cyan/70">点击标记已读</span>}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </GradientCard>
      </motion.div>
    </motion.div>
  );
}
