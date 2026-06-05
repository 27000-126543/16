import { motion } from 'framer-motion';
import {
  Award,
  Trophy,
  AlertTriangle,
  BookOpen,
  TrendingUp,
} from 'lucide-react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import GradientCard from '@/components/ui/GradientCard';
import ProgressRing from '@/components/ui/ProgressRing';
import TagChip from '@/components/ui/TagChip';
import { cn } from '@/lib/utils';
import { grades, academicStats } from '@/data/grades';

const radarData = [
  { subject: '专业能力', value: 85, fullMark: 100 },
  { subject: '通识教育', value: 72, fullMark: 100 },
  { subject: '实践能力', value: 78, fullMark: 100 },
  { subject: '创新能力', value: 65, fullMark: 100 },
  { subject: '体育素质', value: 88, fullMark: 100 },
];

export default function GradesPage() {
  const gpa = 3.42;
  const rank = 23;
  const total = 128;
  const failedCount = 2;
  const rankPercent = Math.round(((total - rank + 1) / total) * 100);

  const semesterGrades = grades;

  return (
    <div className="relative z-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-white mb-1">成绩中心</h1>
        <p className="text-sm text-white/50">查看学习成绩、GPA排名与综合能力分析</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <GradientCard glow className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-cyan/20 to-brand-cyan/5 flex items-center justify-center">
                  <Award className="w-5 h-5 text-brand-cyan" />
                </div>
                <span className="text-sm font-medium text-white/70">当前 GPA</span>
              </div>
              <TagChip variant="success" icon={false}>
                <TrendingUp className="w-3 h-3" />
                +0.21
              </TagChip>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-5xl font-bold gradient-text font-mono tracking-tight">
                {gpa}
              </span>
              <span className="text-sm text-white/40 mb-2">/ 4.0</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-white/5 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-cyan to-brand-cyan2"
                style={{ width: `${(gpa / 4.0) * 100}%` }}
              />
            </div>
          </GradientCard>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <GradientCard glow className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-gold/20 to-brand-gold/5 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-brand-gold" />
                </div>
                <span className="text-sm font-medium text-white/70">专业排名</span>
              </div>
              <span className="text-xs text-white/40">前 {Math.round((rank / total) * 100)}%</span>
            </div>
            <div className="flex items-center gap-4">
              <ProgressRing
                value={rankPercent}
                size={72}
                strokeWidth={6}
                color="#F5A623"
                labelClassName="text-sm"
              />
              <div>
                <div className="text-3xl font-bold text-white font-mono">
                  {rank}
                  <span className="text-lg text-white/40 ml-1">/ {total}</span>
                </div>
                <div className="text-xs text-white/40 mt-1">超越 {total - rank} 名同学</div>
              </div>
            </div>
          </GradientCard>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <GradientCard className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-red/20 to-brand-red/5 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-brand-red" />
                </div>
                <span className="text-sm font-medium text-white/70">挂科记录</span>
              </div>
              <TagChip variant="danger">需关注</TagChip>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-5xl font-bold text-brand-red font-mono">
                {failedCount}
              </span>
              <span className="text-sm text-white/40 mb-2">门课程</span>
            </div>
            <div className="mt-3 text-xs text-white/50 flex items-center gap-1">
              <BookOpen className="w-3 h-3" />
              请及时关注补考通知
            </div>
          </GradientCard>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="mb-6"
      >
        <GradientCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">五维能力雷达图</h2>
            <span className="text-xs text-white/40">综合能力评估</span>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="70%">
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 12 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                  axisLine={false}
                />
                <Radar
                  name="能力值"
                  dataKey="value"
                  stroke="#00D4AA"
                  fill="#00D4AA"
                  fillOpacity={0.25}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </GradientCard>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
      >
        <GradientCard className="overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">学期成绩明细</h2>
            <span className="text-xs text-white/40">共 {semesterGrades.length} 门课程</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs text-white/40">
                  <th className="px-6 py-3 font-medium">课程名称</th>
                  <th className="px-6 py-3 font-medium">学分</th>
                  <th className="px-6 py-3 font-medium">成绩</th>
                  <th className="px-6 py-3 font-medium">等级</th>
                  <th className="px-6 py-3 font-medium">学期</th>
                  <th className="px-6 py-3 font-medium">状态</th>
                </tr>
              </thead>
              <tbody>
                {semesterGrades.map((g, idx) => (
                  <motion.tr
                    key={g.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                    className={cn(
                      'border-t border-white/5 transition-colors',
                      !g.isPassed && 'bg-brand-red/5'
                    )}
                  >
                    <td className="px-6 py-3.5 text-sm text-white/90">{g.courseName}</td>
                    <td className="px-6 py-3.5 text-sm text-white/60 font-mono">
                      {g.credits}
                    </td>
                    <td
                      className={cn(
                        'px-6 py-3.5 text-sm font-bold font-mono',
                        !g.isPassed ? 'text-brand-red' : 'text-brand-cyan'
                      )}
                    >
                      {g.score}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={cn(
                          'chip',
                          !g.isPassed
                            ? 'bg-brand-red/15 text-brand-red border-brand-red/30 border'
                            : 'bg-brand-cyan/15 text-brand-cyan border-brand-cyan/30 border'
                        )}
                      >
                        {g.grade}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-sm text-white/50">{g.semester}</td>
                    <td className="px-6 py-3.5">
                      {g.isPassed ? (
                        <TagChip variant="success">已通过</TagChip>
                      ) : (
                        <TagChip variant="danger">挂科</TagChip>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-3 bg-white/[0.02] border-t border-white/5 text-xs text-white/40 flex items-center justify-between">
            <span>已获得学分: {academicStats.earnedCredits} / {academicStats.totalCredits}</span>
            <span>平均分: {academicStats.averageScore}</span>
          </div>
        </GradientCard>
      </motion.div>
    </div>
  );
}
