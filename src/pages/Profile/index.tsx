import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Calendar,
  Download,
  Bell,
  FileText,
  Award,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Settings,
  Eye,
} from 'lucide-react';
import GradientCard from '@/components/ui/GradientCard';
import TagChip from '@/components/ui/TagChip';
import ProgressRing from '@/components/ui/ProgressRing';
import { cn } from '@/lib/utils';

const notifications = [
  {
    id: 'n1',
    type: 'scholarship',
    title: '奖学金申请结果公示',
    content: '您申请的校级一等奖学金已进入校级公示阶段，排名第18名',
    time: '10分钟前',
    read: false,
  },
  {
    id: 'n2',
    type: 'grade',
    title: '期末考试成绩已发布',
    content: '2023-2024学年第二学期成绩已全部录入，请注意查看',
    time: '2小时前',
    read: false,
  },
  {
    id: 'n3',
    type: 'warning',
    title: '考勤预警提醒',
    content: '您本月已累计缺勤5次，已达到预警阈值，请按时出勤',
    time: '昨天',
    read: true,
  },
  {
    id: 'n4',
    type: 'status',
    title: '转专业申请审核进度',
    content: '您的转专业申请已通过辅导员审批，等待院系审核',
    time: '2天前',
    read: true,
  },
  {
    id: 'n5',
    type: 'system',
    title: '系统维护通知',
    content: '教务系统将于本周六00:00-06:00进行维护升级',
    time: '3天前',
    read: true,
  },
];

const getNotificationConfig = (type: string) => {
  switch (type) {
    case 'scholarship':
      return { icon: Award, color: '#F5A623', variant: 'warning' as const };
    case 'grade':
      return { icon: FileText, color: '#00D4AA', variant: 'success' as const };
    case 'warning':
      return { icon: AlertTriangle, color: '#EF4444', variant: 'danger' as const };
    case 'status':
      return { icon: FileText, color: '#3B82F6', variant: 'info' as const };
    default:
      return { icon: Bell, color: '#00D4AA', variant: 'info' as const };
  }
};

function ProfileHeader() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <GradientCard glow className="p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-brand-cyan/40 bg-gradient-to-br from-brand-cyan/20 to-brand-navy/30 flex items-center justify-center">
              <User className="w-12 h-12 text-brand-cyan/70" />
            </div>
            <div className="absolute -bottom-1 -right-1">
              <ProgressRing value={87} size={32} strokeWidth={3} color="#00D4AA" showLabel={false} />
            </div>
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-2xl font-bold text-white">张小明</h2>
              <TagChip variant="success" icon={false}>
                <CheckCircle2 className="w-3 h-3" />
                在读
              </TagChip>
            </div>
            <p className="text-sm text-white/50 mb-4">
              2023001001 · 计算机科学与技术学院 · 软件工程专业 · 大二
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="w-4 h-4 text-white/40" />
                <span className="text-white/60">zhangxm@stu.edu.cn</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="w-4 h-4 text-white/40" />
                <span className="text-white/60">138****1234</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-white/40" />
                <span className="text-white/60">学生公寓3号楼302</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-white/40" />
                <span className="text-white/60">入学：2023年9月</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button className="btn-primary flex items-center gap-2">
              <Download className="w-4 h-4" />
              导出综合档案
            </button>
            <button className="btn-ghost flex items-center gap-2 text-sm">
              <Settings className="w-4 h-4" />
              编辑资料
            </button>
          </div>
        </div>

        <div className="divider-glow my-6" />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <div className="text-xs text-white/40 mb-1">当前 GPA</div>
            <div className="text-2xl font-bold gradient-text font-mono">3.42</div>
          </div>
          <div className="text-center p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <div className="text-xs text-white/40 mb-1">专业排名</div>
            <div className="text-2xl font-bold text-brand-gold font-mono">23/128</div>
          </div>
          <div className="text-center p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <div className="text-xs text-white/40 mb-1">已修学分</div>
            <div className="text-2xl font-bold text-white font-mono">78/140</div>
          </div>
          <div className="text-center p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <div className="text-xs text-white/40 mb-1">出勤率</div>
            <div className="text-2xl font-bold text-brand-cyan font-mono">68.8%</div>
          </div>
        </div>
      </GradientCard>
    </motion.div>
  );
}

function NotificationsList() {
  const [list, setList] = useState(notifications);

  const markAllRead = () => {
    setList(list.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = list.filter((n) => !n.read).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <GradientCard className="overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-brand-cyan" />
            消息通知
            {unreadCount > 0 && (
              <span className="text-[10px] bg-brand-red text-white px-1.5 py-0.5 rounded-full font-bold">
                {unreadCount}
              </span>
            )}
          </h2>
          <button
            onClick={markAllRead}
            className="text-xs text-brand-cyan hover:underline"
          >
            全部已读
          </button>
        </div>
        <div className="divide-y divide-white/5">
          {list.map((n, idx) => {
            const cfg = getNotificationConfig(n.type);
            const Icon = cfg.icon;
            return (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className={cn(
                  'px-6 py-4 flex items-start gap-4 hover:bg-white/[0.02] transition-colors cursor-pointer',
                  !n.read && 'bg-brand-cyan/[0.03]'
                )}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: `${cfg.color}15` }}
                >
                  <Icon className="w-5 h-5" style={{ color: cfg.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-white/90">{n.title}</span>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-brand-cyan shrink-0 animate-blink" />
                    )}
                  </div>
                  <p className="text-xs text-white/50 line-clamp-2">{n.content}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-white/30">{n.time}</span>
                  <ChevronRight className="w-4 h-4 text-white/20" />
                </div>
              </motion.div>
            );
          })}
        </div>
      </GradientCard>
    </motion.div>
  );
}

function ProfileStats() {
  const stats = [
    { icon: FileText, label: '学籍异动申请', value: '1', color: '#3B82F6' },
    { icon: Award, label: '奖学金记录', value: '2', color: '#F5A623' },
    { icon: AlertTriangle, label: '预警记录', value: '3', color: '#EF4444' },
    { icon: GraduationCap, label: '已修课程', value: '24', color: '#00D4AA' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="grid grid-cols-2 md:grid-cols-4 gap-4"
    >
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <GradientCard key={s.label} className="p-5">
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center"
                style={{ background: `${s.color}15` }}
              >
                <Icon className="w-5 h-5" style={{ color: s.color }} />
              </div>
              <div>
                <div className="text-xs text-white/40">{s.label}</div>
                <div
                  className="text-2xl font-bold font-mono"
                  style={{ color: s.color }}
                >
                  {s.value}
                </div>
              </div>
            </div>
          </GradientCard>
        );
      })}
    </motion.div>
  );
}

function ArchiveExport() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <GradientCard className="p-6">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4 text-brand-cyan" />
          学生综合档案
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          {[
            { name: '成绩单', desc: '所有学期成绩汇总' },
            { name: '学籍档案', desc: '个人学籍与异动记录' },
            { name: '综合测评', desc: '德智体美劳综合评价' },
          ].map((item) => (
            <div
              key={item.name}
              className="p-4 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between hover:bg-white/[0.05] transition-colors cursor-pointer group"
            >
              <div>
                <div className="text-sm font-medium text-white/90">{item.name}</div>
                <div className="text-xs text-white/40 mt-0.5">{item.desc}</div>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-white/30 group-hover:text-brand-cyan transition-colors" />
                <Download className="w-4 h-4 text-white/30 group-hover:text-brand-cyan transition-colors" />
              </div>
            </div>
          ))}
        </div>
        <button className="btn-primary w-full flex items-center justify-center gap-2 py-3">
          <Download className="w-5 h-5" />
          一键导出全部档案（PDF）
        </button>
      </GradientCard>
    </motion.div>
  );
}

export default function ProfilePage() {
  return (
    <div className="relative z-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-white mb-1">个人中心</h1>
        <p className="text-sm text-white/50">个人信息、消息通知与档案管理</p>
      </motion.div>

      <div className="space-y-5">
        <ProfileHeader />
        <ProfileStats />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <NotificationsList />
          </div>
          <div>
            <ArchiveExport />
          </div>
        </div>
      </div>
    </div>
  );
}
