import { motion } from 'framer-motion';
import {
  Line, Area, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, BarChart, Cell,
} from 'recharts';
import { Users, Award, AlertTriangle, CheckCircle2, Clock, ChevronRight } from 'lucide-react';
import { dashboard } from '@/data/dashboard';
import { useWarningStore } from '@/stores/warningStore';
import DataStatCard from '@/components/ui/DataStatCard';
import GradientCard from '@/components/ui/GradientCard';
import TagChip from '@/components/ui/TagChip';
import type { WarningItem } from '@/types';

const attTrend = [95.2, 96.1, 95.8, 96.5, 97.2, 96.8, 95.9, 96.4, 97.0, 96.6, 97.3, 96.9, 96.2, 96.8];
const scTrend = [78.6, 79.1, 78.9, 79.3, 79.8, 79.5, 78.8, 79.2, 79.6, 79.4, 80.1, 79.7, 79.0, 79.3];
const gradeData = [
  { name: '优秀', v: dashboard.gradeDistribution.excellent, c: '#00D4AA' },
  { name: '良好', v: dashboard.gradeDistribution.good, c: '#3B82F6' },
  { name: '中等', v: dashboard.gradeDistribution.medium, c: '#F59E0B' },
  { name: '及格', v: dashboard.gradeDistribution.pass, c: '#F5A623' },
  { name: '不及格', v: dashboard.gradeDistribution.fail, c: '#EF4444' },
];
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
const typeLabel = (t: WarningItem['type']) => (t === 'academic' ? '学业' : t === 'attendance' ? '考勤' : '选课');

export default function DashboardPage() {
  const { warnings, markAsRead } = useWarningStore();
  const unread = warnings.filter((w) => !w.isRead).length;
  const ttStyle = { background: 'rgba(13,27,48,0.95)', border: '1px solid rgba(0,212,170,0.25)', borderRadius: 10, color: '#fff' };
  const tickStyle = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-5 p-6">
      <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DataStatCard title="整体出勤率" value={dashboard.attendanceRate} unit="%" decimals={1} icon={<Users className="w-5 h-5" />} trend={2.1} trendData={attTrend} accentColor="#00D4AA" delay={0.05} />
        <DataStatCard title="选课冲突解决率" value={dashboard.conflictResolutionRate} unit="%" decimals={1} icon={<CheckCircle2 className="w-5 h-5" />} trend={5.6} trendData={scTrend} accentColor="#3B82F6" iconBg="from-brand-blue/20 to-brand-blue/5" delay={0.1} />
        <DataStatCard title="奖学金覆盖率" value={dashboard.scholarshipCoverage} unit="%" decimals={1} icon={<Award className="w-5 h-5" />} trend={1.8} trendData={scTrend.map(v => v - 45)} accentColor="#F5A623" iconBg="from-brand-gold/20 to-brand-gold/5" delay={0.15} />
        <DataStatCard title="学业预警人数" value={48} unit="人" icon={<AlertTriangle className="w-5 h-5" />} trend={-8.3} trendData={attTrend.map(v => 100 - v)} accentColor="#EF4444" iconBg="from-brand-red/20 to-brand-red/5" delay={0.2} />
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
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dashboard.trends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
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
          </div>
        </GradientCard>

        <GradientCard className="xl:col-span-2 p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">成绩分布</h3>
            <p className="text-xs text-white/40 mt-0.5">按等级统计学生人数</p>
          </div>
          <div className="h-64">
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
                {dashboard.colleges.slice().sort((a, b) => b.attendanceRate - a.attendanceRate).map((c, i) => (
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
                ))}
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
            {warnings.map((w) => (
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
            ))}
          </div>
        </GradientCard>
      </motion.div>
    </motion.div>
  );
}
