import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  PlusCircle,
  Clock,
  UserCheck,
  Building2,
  GraduationCap,
  Upload,
  Send,
  RefreshCw,
} from 'lucide-react';
import GradientCard from '@/components/ui/GradientCard';
import ProgressRing from '@/components/ui/ProgressRing';
import TagChip from '@/components/ui/TagChip';
import { cn } from '@/lib/utils';
import { statusChanges } from '@/data/statusChanges';

type TabType = 'my' | 'apply' | 'approve';

const tabs: { key: TabType; label: string; icon: typeof FileText }[] = [
  { key: 'my', label: '我的申请', icon: FileText },
  { key: 'apply', label: '发起申请', icon: PlusCircle },
  { key: 'approve', label: '待我审批', icon: UserCheck },
];

const approvalStages = [
  { key: 'counselor', label: '辅导员', icon: UserCheck },
  { key: 'department', label: '院系', icon: Building2 },
  { key: 'academic', label: '教务处', icon: GraduationCap },
];

const changeTypes = [
  { value: 'major_change', label: '转专业申请' },
  { value: 'suspend', label: '休学申请' },
  { value: 'resume', label: '复学申请' },
];

const getStageColor = (status: string) => {
  switch (status) {
    case 'approved':
      return '#4CAF50';
    case 'overdue':
      return '#FF5A5F';
    default:
      return 'rgba(255,255,255,0.3)';
  }
};

const getStageLabel = (status: string) => {
  switch (status) {
    case 'approved':
      return '已通过';
    case 'overdue':
      return '已超时';
    default:
      return '待审核';
  }
};

function StatusCard({ item, index }: { item: typeof statusChanges[number]; index: number }) {
  const displayStages = item.steps.filter((s) => s.role !== 'student');

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <GradientCard className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-lg font-semibold text-white">{item.studentName}</span>
              <TagChip
                variant={
                  item.type === 'major_change'
                    ? 'info'
                    : item.type === 'suspend'
                      ? 'warning'
                      : 'success'
                }
              >
                {item.typeName}
              </TagChip>
            </div>
            <div className="flex items-center gap-2 text-sm text-white/50">
              <Clock className="w-3.5 h-3.5" />
              <span>申请日期：{item.applyDate}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-white/40 mb-1">当前进度</div>
            <div className="text-brand-cyan font-semibold">
              {item.currentStep}/{item.steps.length}
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="flex items-center justify-between">
            {displayStages.map((stage, idx) => {
              const StageIcon = approvalStages[idx]?.icon || Clock;
              const color = getStageColor(stage.status);
              const hoursLeft = Math.max(0, 48 - idx * 12);
              const progress = (hoursLeft / 48) * 100;
              return (
                <div key={stage.role} className="flex flex-col items-center relative z-10">
                  <div className="relative">
                    <div
                      className={cn(
                        'w-11 h-11 rounded-full flex items-center justify-center border-2',
                        stage.status === 'approved'
                          ? 'bg-brand-green/20 border-brand-green'
                          : stage.status === 'overdue'
                            ? 'bg-brand-orange/20 border-brand-orange'
                            : 'bg-white/5 border-white/20'
                      )}
                      style={{ color }}
                    >
                      <StageIcon className="w-5 h-5" />
                    </div>
                    <div className="absolute -top-1 -right-1">
                      <ProgressRing
                        value={progress}
                        size={24}
                        strokeWidth={3}
                        color={stage.status === 'overdue' ? '#FF5A5F' : color}
                        showLabel={false}
                      />
                    </div>
                  </div>
                  <div className="mt-2 text-xs font-medium text-white/80">
                    {approvalStages[idx]?.label}
                  </div>
                  <div className="mt-0.5 text-[10px]" style={{ color }}>
                    {getStageLabel(stage.status)}
                  </div>
                  <div className="mt-0.5 text-[10px] text-white/30">
                    {hoursLeft}h 剩余
                  </div>
                </div>
              );
            })}
          </div>
          <div className="absolute top-5 left-0 right-0 flex items-center justify-between px-11 z-0">
            {[0, 1].map((idx) => {
              const completed = displayStages[idx + 1]?.status === 'approved';
              return (
                <div
                  key={idx}
                  className="flex-1 h-0.5 mx-2"
                  style={{
                    background: completed
                      ? 'linear-gradient(90deg, #4CAF50, #4CAF50)'
                      : 'linear-gradient(90deg, rgba(255,255,255,0.1), rgba(255,255,255,0.1))',
                  }}
                />
              );
            })}
          </div>
        </div>
      </GradientCard>
    </motion.div>
  );
}

export default function StatusPage() {
  const [activeTab, setActiveTab] = useState<TabType>('my');
  const [formData, setFormData] = useState({
    type: '',
    reason: '',
  });

  return (
    <div className="relative z-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-white mb-1">学籍异动</h1>
        <p className="text-sm text-white/50">管理转专业、休学、复学等学籍变动申请</p>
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

      {activeTab === 'my' && (
        <div className="space-y-4">
          {statusChanges.map((item, idx) => (
            <StatusCard key={item.id} item={item} index={idx} />
          ))}
        </div>
      )}

      {activeTab === 'apply' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <GradientCard className="p-6">
            <h2 className="text-lg font-semibold text-white mb-5">发起学籍异动申请</h2>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  异动类型
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {changeTypes.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => setFormData({ ...formData, type: t.value })}
                      className={cn(
                        'p-4 rounded-xl border text-sm font-medium transition-all text-left',
                        formData.type === t.value
                          ? 'border-brand-cyan/60 bg-brand-cyan/10 text-brand-cyan'
                          : 'border-white/10 bg-white/[0.03] text-white/70 hover:border-white/20'
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  申请原因
                </label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  rows={5}
                  placeholder="请详细说明申请原因..."
                  className="input-field resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  上传材料
                </label>
                <div className="border-2 border-dashed border-white/15 rounded-xl p-8 text-center hover:border-brand-cyan/40 transition-colors cursor-pointer">
                  <Upload className="w-8 h-8 text-white/30 mx-auto mb-2" />
                  <p className="text-sm text-white/50">点击或拖拽文件到此处上传</p>
                  <p className="text-xs text-white/30 mt-1">支持 PDF、JPG、PNG，单文件不超过 10MB</p>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button className="btn-primary flex items-center gap-2">
                  <Send className="w-4 h-4" />
                  提交申请
                </button>
                <button className="btn-ghost flex items-center gap-2">
                  <RefreshCw className="w-4 h-4" />
                  重置
                </button>
              </div>
            </div>
          </GradientCard>
        </motion.div>
      )}

      {activeTab === 'approve' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <GradientCard className="p-6">
            <div className="text-center py-12">
              <UserCheck className="w-16 h-16 text-white/20 mx-auto mb-4" />
              <p className="text-white/50">暂无待审批的申请</p>
            </div>
          </GradientCard>
        </motion.div>
      )}
    </div>
  );
}
