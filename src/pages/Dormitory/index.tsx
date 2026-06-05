import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Home,
  Users,
  MapPin,
  Bed,
  Layers,
  Repeat,
  UserCheck,
  UserX,
  Send,
  Moon,
  Sun,
  Heart,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import GradientCard from '@/components/ui/GradientCard';
import ProgressRing from '@/components/ui/ProgressRing';
import TagChip from '@/components/ui/TagChip';
import { cn } from '@/lib/utils';
import { dormitory } from '@/data/dormitory';

const sleepScheduleData = [
  { time: '22:00', label: '早睡', value: 15 },
  { time: '23:00', label: '', value: 45 },
  { time: '00:00', label: '晚睡', value: 30 },
  { time: '01:00', label: '', value: 10 },
];

function RoommateCard({
  roommate,
  index,
}: {
  roommate: (typeof dormitory.roommates)[number];
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <GradientCard className="p-5">
        <div className="flex items-start gap-4">
          <div className="relative">
            <img
              src={roommate.avatar}
              alt={roommate.name}
              className="w-16 h-16 rounded-xl border-2 border-white/10 bg-white/5"
            />
            <div className="absolute -bottom-1 -right-1">
              <ProgressRing
                value={roommate.matchScore}
                size={28}
                strokeWidth={3}
                color="#00D4AA"
                showLabel={false}
              />
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <div>
                <h3 className="text-white font-semibold">{roommate.name}</h3>
                <p className="text-xs text-white/40">
                  {roommate.major} · {roommate.grade}
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs text-white/40">匹配度</div>
                <div className="text-lg font-bold gradient-text font-mono">
                  {roommate.matchScore}%
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="text-xs text-white/50 mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            性格标签
          </div>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {roommate.habits?.slice(0, 5).map((h) => (
              <span
                key={h}
                className="chip bg-brand-cyan/10 text-brand-cyan/80 border border-brand-cyan/20"
              >
                {h}
              </span>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-white/50 mb-2 flex items-center gap-1">
            <Moon className="w-3 h-3" />
            作息习惯
          </div>
          <div className="flex items-end gap-2 h-14">
            {sleepScheduleData.map((s) => (
              <div key={s.time} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full rounded-t bg-gradient-to-t from-brand-cyan/60 to-brand-cyan/30"
                  style={{ height: `${s.value}%` }}
                />
                <span className="text-[10px] text-white/30 mt-1">{s.time}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-[10px] text-white/30 flex items-center gap-1">
              <Sun className="w-3 h-3" /> 早起型
            </span>
            <span className="text-[10px] text-white/30 flex items-center gap-1">
              <Moon className="w-3 h-3" /> 晚睡型
            </span>
          </div>
        </div>
      </GradientCard>
    </motion.div>
  );
}

export default function DormitoryPage() {
  const [formData, setFormData] = useState({
    reason: '',
    targetRoom: '',
    roommatesApproved: {} as Record<string, boolean>,
  });

  const allApproved = Object.values(formData.roommatesApproved).filter(Boolean).length;

  return (
    <div className="relative z-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-white mb-1">宿舍管理</h1>
        <p className="text-sm text-white/50">查看宿舍信息、室友匹配与换宿申请</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="lg:col-span-2"
        >
          <GradientCard glow className="p-6">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Home className="w-5 h-5 text-brand-cyan" />
                  {dormitory.building}
                </h2>
                <div className="mt-2 flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1.5 text-white/60">
                    <MapPin className="w-4 h-4" />
                    房间 {dormitory.roomNumber}
                  </div>
                  <div className="flex items-center gap-1.5 text-white/60">
                    <Layers className="w-4 h-4" />
                    {dormitory.floor} 楼
                  </div>
                  <div className="flex items-center gap-1.5 text-white/60">
                    <Bed className="w-4 h-4" />
                    {dormitory.currentResidents}/{dormitory.capacity} 人
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-white/40 mb-1">整体匹配度</div>
                <div className="text-2xl font-bold gradient-text font-mono">
                  {dormitory.overallMatchScore}%
                </div>
              </div>
            </div>

            <div className="divider-glow my-4" />

            <div>
              <div className="text-sm font-medium text-white/70 mb-3 flex items-center gap-2">
                <Heart className="w-4 h-4 text-brand-red" />
                房间设施
              </div>
              <div className="flex flex-wrap gap-2">
                {dormitory.facilities?.map((f) => (
                  <span
                    key={f}
                    className="chip bg-white/5 text-white/70 border border-white/10"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </GradientCard>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <GradientCard className="p-6 h-full">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
              <Users className="w-5 h-5 text-brand-gold" />
              室友概览
            </h2>
            <div className="space-y-3">
              {dormitory.roommates?.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5 hover:bg-white/[0.05] transition-colors"
                >
                  <img
                    src={r.avatar}
                    alt={r.name}
                    className="w-10 h-10 rounded-lg border border-white/10 bg-white/5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-white truncate">
                      {r.name}
                    </div>
                    <div className="text-xs text-white/40 truncate">
                      {r.major}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-white/30" />
                </div>
              ))}
            </div>
          </GradientCard>
        </motion.div>
      </div>

      <div className="mb-6">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Users className="w-4 h-4 text-brand-cyan" />
          室友详情
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dormitory.roommates?.map((r, idx) => (
            <RoommateCard key={r.id ?? r.studentId} roommate={r} index={idx} />
          ))}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <GradientCard className="p-6">
          <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
            <Repeat className="w-5 h-5 text-brand-cyan" />
            换宿申请
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  目标房间
                </label>
                <input
                  type="text"
                  value={formData.targetRoom}
                  onChange={(e) =>
                    setFormData({ ...formData, targetRoom: e.target.value })
                  }
                  placeholder="请输入目标房间号，如 405"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  申请原因
                </label>
                <textarea
                  value={formData.reason}
                  onChange={(e) =>
                    setFormData({ ...formData, reason: e.target.value })
                  }
                  rows={4}
                  placeholder="请说明换宿原因..."
                  className="input-field resize-none"
                />
              </div>

              <div>
                <div className="block text-sm font-medium text-white/70 mb-2">
                  室友同意状态
                </div>
                <div className="space-y-2">
                  {dormitory.roommates
                    ?.filter((r) => r.studentId !== '2023001001')
                    .map((r) => (
                      <label
                        key={r.studentId}
                        className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5"
                      >
                        <input
                          type="checkbox"
                          checked={formData.roommatesApproved[r.studentId] ?? false}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              roommatesApproved: {
                                ...formData.roommatesApproved,
                                [r.studentId]: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 rounded border-white/20 bg-white/5 text-brand-cyan focus:ring-brand-cyan"
                        />
                        <img
                          src={r.avatar}
                          alt={r.name}
                          className="w-8 h-8 rounded border border-white/10 bg-white/5"
                        />
                        <span className="text-sm text-white/80 flex-1">{r.name}</span>
                        {formData.roommatesApproved[r.studentId] ? (
                          <TagChip variant="success" icon={false}>
                            <CheckCircle2 className="w-3 h-3" /> 已同意
                          </TagChip>
                        ) : (
                          <span className="text-xs text-white/40">待确认</span>
                        )}
                      </label>
                    ))}
                </div>
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-white/70 mb-3">审批进度</div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div
                  className="w-9 h-9 rounded-full flex items-center justify-center bg-brand-green/20 border border-brand-green/40"
                  >
                    <UserCheck className="w-4 h-4 text-brand-green" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-white/80">室友同意</div>
                    <div className="text-xs text-white/40">
                      {allApproved}/
                      {(dormitory.roommates?.length ?? 1) - 1} 人已同意
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'w-9 h-9 rounded-full flex items-center justify-center border',
                      allApproved >= 1
                        ? 'bg-brand-green/20 border-brand-green/40'
                        : 'bg-white/5 border-white/20'
                    )}
                  >
                    <UserCheck
                      className={cn(
                        'w-4 h-4',
                        allApproved >= 1 ? 'text-brand-green' : 'text-white/40'
                      )}
                    />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-white/80">辅导员审批</div>
                    <div className="text-xs text-white/40">
                      {allApproved >= 1 ? '待审批' : '等待室友同意后开启'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center bg-white/5 border border-white/20">
                    <UserX className="w-4 h-4 text-white/40" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-white/80">宿管中心</div>
                    <div className="text-xs text-white/40">最终审批</div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex gap-3">
                <button className="btn-primary flex items-center gap-2">
                  <Send className="w-4 h-4" />
                  提交申请
                </button>
                <button className="btn-ghost flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  查看历史
                </button>
              </div>
            </div>
          </div>
        </GradientCard>
      </motion.div>
    </div>
  );
}
