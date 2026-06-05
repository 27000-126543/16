import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award,
  Crown,
  Clock,
  Users,
  Medal,
  MessageCircle,
  Send,
  Timer,
  TrendingUp,
  AlertOctagon,
  CheckCircle2,
} from 'lucide-react';
import GradientCard from '@/components/ui/GradientCard';
import TagChip from '@/components/ui/TagChip';
import Modal from '@/components/ui/Modal';
import { useToastStore } from '@/stores/toastStore';
import { cn } from '@/lib/utils';
import {
  getScholarships,
  applyScholarship,
  getScholarshipRanking,
  type Scholarship,
  type ScholarshipRankingItem,
} from '@/api/scholarships';

const levelConfig: Record<string, { label: string; color: string; bg: string; border: string; text: string }> = {
  national: { label: '国家级', color: '#F5A623', bg: 'from-brand-gold/20 to-brand-gold/5', border: 'border-brand-gold/40', text: 'text-brand-gold' },
  provincial: { label: '省级', color: '#A78BFA', bg: 'from-purple-500/20 to-purple-500/5', border: 'border-purple-400/40', text: 'text-purple-300' },
  school: { label: '校级', color: '#3B82F6', bg: 'from-brand-blue/20 to-brand-blue/5', border: 'border-brand-blue/40', text: 'text-brand-blue' },
};

function getLevel(name: string) {
  if (name.includes('国家')) return 'national';
  if (name.includes('省级')) return 'provincial';
  if (name.includes('励志')) return 'provincial';
  return 'school';
}

function deadlineLabel(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const diff = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diff > 0) return `${d.toLocaleDateString()} · ${diff}天后截止`;
  if (diff === 0) return `今天截止`;
  return d.toLocaleDateString();
}

function ScholarshipCard({
  item,
  index,
  onApply,
  applying,
}: {
  item: Scholarship;
  index: number;
  onApply: (id: string) => void;
  applying: boolean;
}) {
  const level = getLevel(item.name);
  const cfg = levelConfig[level];
  const appliedPercent = Math.round((item.applied / item.quota) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <GradientCard glow className="p-5 h-full flex flex-col">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div
                className={cn('w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center', cfg.bg)}
                style={{ color: cfg.color }}
              >
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">{item.name}</h3>
              </div>
            </div>
            <TagChip
              variant={level === 'national' ? 'warning' : level === 'provincial' ? 'info' : 'info'}
              icon={false}
              className={cn(cfg.text)}
            >
              <Crown className="w-3 h-3" />
              {cfg.label}
            </TagChip>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold gradient-text-gold font-mono">
              ¥{item.amount.toLocaleString()}
            </div>
            <div className="text-xs text-white/40 mt-0.5">奖金金额</div>
          </div>
        </div>

        <p className="text-xs text-white/50 mb-4 line-clamp-2 min-h-[2.5rem]">
          {item.description}
        </p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white/[0.03] rounded-lg p-3 border border-white/5">
            <div className="flex items-center gap-1.5 text-white/40 text-xs mb-1">
              <Users className="w-3 h-3" />
              名额
            </div>
            <div className="text-white font-semibold">
              {item.quota}
              <span className="text-white/40 text-sm font-normal">
                {' '}人 / 剩余 {item.remaining}
              </span>
            </div>
          </div>
          <div className="bg-white/[0.03] rounded-lg p-3 border border-white/5">
            <div className="flex items-center gap-1.5 text-white/40 text-xs mb-1">
              <Clock className="w-3 h-3" />
              截止日期
            </div>
            <div className="text-white text-sm font-medium">{deadlineLabel(item.deadline)}</div>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-white/50">申请进度</span>
            <span className="text-white/70 font-medium">
              {item.applied}/{item.quota} 人申请
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(appliedPercent, 100)}%`,
                background: `linear-gradient(90deg, ${cfg.color}cc, ${cfg.color})`,
              }}
            />
          </div>
        </div>

        <div className="mt-auto">
          {item.hasApplied ? (
            <button disabled className="btn-primary w-full text-sm py-2 opacity-60 cursor-not-allowed flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              已申请
            </button>
          ) : (
            <button onClick={() => onApply(item.id)} disabled={applying} className="btn-primary w-full text-sm py-2 flex items-center justify-center gap-1.5">
              {applying ? '申请中...' : '立即申请'}
            </button>
          )}
        </div>
      </GradientCard>
    </motion.div>
  );
}

function ApplicationProgress({ items }: { items: ScholarshipRankingItem[] }) {
  if (!items.length) {
    return (
      <GradientCard className="p-5">
        <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-brand-cyan" />
          我的申请进度
        </h3>
        <div className="text-center py-6">
          <Medal className="w-10 h-10 text-white/20 mx-auto mb-2" />
          <p className="text-sm text-white/40">暂无申请记录</p>
        </div>
      </GradientCard>
    );
  }
  const mine = items.find((i) => i.comprehensiveScore > 0);
  const stages = [
    { name: '院系公示', progress: 100, done: true },
    { name: '校级公示', progress: 60, done: false },
  ];
  return (
    <GradientCard className="p-5">
      <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-brand-cyan" />
        我的申请进度
      </h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-1">
          <div>
            <div className="text-sm text-white/80">国家奖学金</div>
            <div className="text-xs text-white/40 mt-0.5">
              当前排名：第 {mine?.rank ?? '—'} 名 / 共 {items.length} 人
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-white/40">公示剩余</div>
            <div className="text-sm font-semibold text-brand-gold flex items-center gap-1">
              <Timer className="w-3 h-3" />3 天 12 小时
            </div>
          </div>
        </div>
        <div className="relative">
          {stages.map((stage, idx) => (
            <div key={stage.name} className="flex items-center gap-3 mb-3 last:mb-0">
              <div
                className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
                  stage.done
                    ? 'bg-brand-green text-brand-green/30 border border-brand-green text-white'
                    : 'bg-white/10 border border-white/20 text-white/50'
                )}
              >
                {stage.done ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3 h-3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  idx + 1
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-white/80">{stage.name}</span>
                  <span className="text-xs text-white/40">{stage.progress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${stage.progress}%`,
                      background: stage.done
                        ? 'linear-gradient(90deg, #4CAF50, #4CAF50)'
                        : 'linear-gradient(90deg, #00D4AA, #00D4AA)',
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </GradientCard>
  );
}

export default function ScholarshipPage() {
  const [appealOpen, setAppealOpen] = useState(false);
  const [appealForm, setAppealForm] = useState({ scholarshipId: '', reason: '' });
  const [list, setList] = useState<Scholarship[]>([]);
  const [ranking, setRanking] = useState<ScholarshipRankingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const { showToast } = useToastStore();

  useEffect(() => {
    Promise.all([getScholarships()])
      .then(([s]) => setList(s))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (list.length > 0) {
      getScholarshipRanking(list[0].id)
        .then((r) => setRanking(r))
        .catch(() => setRanking([]));
    }
  }, [list]);

  const handleApply = async (id: string) => {
    setApplyingId(id);
    try {
      await applyScholarship(id);
      showToast('success', '申请已提交');
      const updated = await getScholarships();
      setList(updated);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '申请失败';
      showToast('error', msg);
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="relative z-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-white mb-1">奖学金</h1>
        <p className="text-sm text-white/50">奖学金申请、进度公示与申诉</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2">
          {loading ? (
            <div className="flex items-center justify-center py-24">
              <div className="w-8 h-8 border-3 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {list.map((s, idx) => (
                <ScholarshipCard
                  key={s.id}
                  item={s}
                  index={idx}
                  onApply={handleApply}
                  applying={applyingId === s.id}
                />
              ))}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <ApplicationProgress items={ranking} />
          <GradientCard className="p-5">
            <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
              <Medal className="w-4 h-4 text-brand-gold" />
              申请须知
            </h3>
            <ul className="space-y-2 text-sm text-white/60">
              <li className="flex gap-2">
                <span className="text-brand-cyan mt-0.5">•</span>
                申请前请确认GPA达到要求
              </li>
              <li className="flex gap-2">
                <span className="text-brand-cyan mt-0.5">•</span>
                材料需真实有效
              </li>
              <li className="flex gap-2">
                <span className="text-brand-cyan mt-0.5">•</span>
                公示期为7个工作日
              </li>
              <li className="flex gap-2">
                <span className="text-brand-cyan mt-0.5">•</span>
                申诉需在公示期内提交
              </li>
            </ul>
          </GradientCard>
        </div>
      </div>

      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setAppealOpen(true)}
        className="fixed right-8 bottom-8 w-14 h-14 rounded-full bg-gradient-to-br from-brand-orange to-brand-red text-white shadow-glow-orange flex items-center justify-center z-20"
      >
        <AlertOctagon className="w-6 h-6" />
      </motion.button>

      <AnimatePresence>
        {appealOpen && (
          <Modal
            open={appealOpen}
            onClose={() => setAppealOpen(false)}
            title="奖学金申诉"
            width="max-w-xl"
            footer={
              <>
                <button onClick={() => setAppealOpen(false)} className="btn-ghost text-sm py-2">
                  取消
                </button>
                <button
                  onClick={() => {
                    showToast('success', '申诉已提交');
                    setAppealOpen(false);
                  }}
                  className="btn-primary text-sm py-2 flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  提交申诉
                </button>
              </>
            }
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  选择奖学金
                </label>
                <select
                  value={appealForm.scholarshipId}
                  onChange={(e) =>
                    setAppealForm({ ...appealForm, scholarshipId: e.target.value })
                  }
                  className="input-field"
                >
                  <option value="">请选择</option>
                  {list.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  申诉理由
                </label>
                <textarea
                  value={appealForm.reason}
                  onChange={(e) =>
                    setAppealForm({ ...appealForm, reason: e.target.value })
                  }
                  rows={5}
                  placeholder="请详细说明申诉理由..."
                  className="input-field resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/70 mb-2">
                  <MessageCircle className="w-3.5 h-3.5 inline mr-1" />
                  上传证明材料
                </label>
                <div className="border-2 border-dashed border-white/15 rounded-xl p-6 text-center hover:border-brand-cyan/40 transition-colors cursor-pointer">
                  <div className="text-sm text-white/50">点击上传相关证明材料</div>
                  <div className="text-xs text-white/30 mt-1">支持 PDF、JPG、PNG</div>
                </div>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
