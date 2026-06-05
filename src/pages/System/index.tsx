import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  Settings,
  Save,
  Clock,
  AlertTriangle,
  Award,
  UserCheck,
  Building2,
  GraduationCap,
  Crown,
  ChevronDown,
} from 'lucide-react';
import GradientCard from '@/components/ui/GradientCard';
import TagChip from '@/components/ui/TagChip';
import { cn } from '@/lib/utils';

type TabType = 'permission' | 'rules';

const tabs: { key: TabType; label: string; icon: typeof Shield }[] = [
  { key: 'permission', label: '权限配置', icon: Shield },
  { key: 'rules', label: '规则中心', icon: Settings },
];

const roles = [
  { key: 'student', label: '学生', icon: UserCheck },
  { key: 'counselor', label: '辅导员', icon: UserCheck },
  { key: 'department', label: '院系', icon: Building2 },
  { key: 'academic', label: '教务处', icon: GraduationCap },
  { key: 'leader', label: '校领导', icon: Crown },
];

const modules = [
  { key: 'dashboard', label: '数据看板' },
  { key: 'courses', label: '课程管理' },
  { key: 'status', label: '学籍异动' },
  { key: 'grades', label: '成绩中心' },
  { key: 'scholarship', label: '奖学金' },
  { key: 'dormitory', label: '宿舍管理' },
  { key: 'attendance', label: '考勤中心' },
  { key: 'system', label: '系统管理' },
];

const defaultPermissions: Record<string, Record<string, boolean>> = {
  student: {
    dashboard: true, courses: true, status: true, grades: true,
    scholarship: true, dormitory: true, attendance: true, system: false,
  },
  counselor: {
    dashboard: true, courses: true, status: true, grades: true,
    scholarship: true, dormitory: true, attendance: true, system: false,
  },
  department: {
    dashboard: true, courses: true, status: true, grades: true,
    scholarship: true, dormitory: true, attendance: true, system: false,
  },
  academic: {
    dashboard: true, courses: true, status: true, grades: true,
    scholarship: true, dormitory: true, attendance: true, system: true,
  },
  leader: {
    dashboard: true, courses: true, status: true, grades: true,
    scholarship: true, dormitory: true, attendance: true, system: true,
  },
};

function PermissionMatrix() {
  const [permissions, setPermissions] = useState(defaultPermissions);

  const toggle = (role: string, module: string) => {
    setPermissions({
      ...permissions,
      [role]: {
        ...permissions[role],
        [module]: !permissions[role][module],
      },
    });
  };

  const toggleRoleAll = (role: string) => {
    const allOn = Object.values(permissions[role]).every(Boolean);
    setPermissions({
      ...permissions,
      [role]: Object.fromEntries(modules.map((m) => [m.key, !allOn])),
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <GradientCard className="overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-brand-cyan" />
            权限矩阵配置
          </h2>
          <button className="btn-primary text-sm py-2 flex items-center gap-1.5">
            <Save className="w-4 h-4" />
            保存配置
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="text-left text-xs text-white/40 border-b border-white/5 bg-white/[0.02]">
                <th className="px-5 py-3 font-medium">功能模块</th>
                {roles.map((r) => (
                  <th key={r.key} className="px-3 py-3 font-medium text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <r.icon className="w-3.5 h-3.5" />
                      {r.label}
                    </div>
                    <button
                      onClick={() => toggleRoleAll(r.key)}
                      className="mt-1 text-[10px] text-brand-cyan hover:underline"
                    >
                      全选/反选
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {modules.map((m, idx) => (
                <motion.tr
                  key={m.key}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <span className="text-sm text-white/80">{m.label}</span>
                  </td>
                  {roles.map((r) => (
                    <td key={r.key} className="px-3 py-3.5 text-center">
                      <label className="inline-flex cursor-pointer">
                        <input
                          type="checkbox"
                          checked={permissions[r.key]?.[m.key] ?? false}
                          onChange={() => toggle(r.key, m.key)}
                          className="w-4 h-4 rounded border-white/20 bg-white/5 text-brand-cyan focus:ring-brand-cyan focus:ring-offset-0"
                        />
                      </label>
                    </td>
                  ))}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </GradientCard>
    </motion.div>
  );
}

interface RuleSliderProps {
  label: string;
  icon: typeof Clock;
  iconColor: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (v: number) => void;
  color?: string;
}

function RuleSlider({
  label,
  icon: Icon,
  iconColor,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  color = '#00D4AA',
}: RuleSliderProps) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div className="p-5 rounded-xl bg-white/[0.03] border border-white/5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center"
            style={{ background: `${iconColor}15` }}
          >
            <Icon className="w-4 h-4" style={{ color: iconColor }} />
          </div>
          <span className="text-sm font-medium text-white/80">{label}</span>
        </div>
        <div className="text-lg font-bold font-mono" style={{ color }}>
          {value}
          <span className="text-xs text-white/40 ml-0.5 font-normal">{unit}</span>
        </div>
      </div>
      <div className="relative">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-2 appearance-none rounded-full bg-white/5 outline-none cursor-pointer"
          style={{
            background: `linear-gradient(90deg, ${color} 0%, ${color} ${percent}%, rgba(255,255,255,0.05) ${percent}%, rgba(255,255,255,0.05) 100%)`,
          }}
        />
        <div className="flex justify-between mt-1.5 text-[10px] text-white/30">
          <span>{min}{unit}</span>
          <span>{max}{unit}</span>
        </div>
      </div>
    </div>
  );
}

function RuleCenter() {
  const [approvalTimeout, setApprovalTimeout] = useState(48);
  const [absentThreshold, setAbsentThreshold] = useState(5);
  const [failedThreshold, setFailedThreshold] = useState(2);
  const [scholarshipGpa, setScholarshipGpa] = useState(3.0);
  const [scholarshipRank, setScholarshipRank] = useState(30);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-5"
    >
      <GradientCard>
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-cyan" />
            审批规则
          </h2>
          <TagChip variant="info" icon={false}>
            当前生效
          </TagChip>
        </div>
        <div className="p-5">
          <RuleSlider
            label="审批超时时长"
            icon={Clock}
            iconColor="#00D4AA"
            value={approvalTimeout}
            min={12}
            max={96}
            unit="h"
            onChange={setApprovalTimeout}
          />
          <p className="text-xs text-white/40 mt-3 px-1">
            说明：各级审批节点最长处理时间，超时将自动进入下一级或触发提醒
          </p>
        </div>
      </GradientCard>

      <GradientCard>
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-brand-orange" />
            预警阈值
          </h2>
          <TagChip variant="warning" icon={false}>
            触发自动通知
          </TagChip>
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <RuleSlider
            label="缺勤预警阈值"
            icon={AlertTriangle}
            iconColor="#F59E0B"
            value={absentThreshold}
            min={1}
            max={15}
            unit="次"
            onChange={setAbsentThreshold}
            color="#F59E0B"
          />
          <RuleSlider
            label="挂科预警阈值"
            icon={AlertTriangle}
            iconColor="#EF4444"
            value={failedThreshold}
            min={1}
            max={8}
            unit="门"
            onChange={setFailedThreshold}
            color="#EF4444"
          />
        </div>
      </GradientCard>

      <GradientCard>
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-brand-gold" />
            奖学金规则
          </h2>
          <button className="text-xs text-brand-cyan hover:underline flex items-center gap-1">
            <ChevronDown className="w-3 h-3" />
            展开全部
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <RuleSlider
              label="最低GPA要求"
              icon={Award}
              iconColor="#F5A623"
              value={scholarshipGpa}
              min={2.0}
              max={4.0}
              step={0.1}
              unit=""
              onChange={setScholarshipGpa}
              color="#F5A623"
            />
            <RuleSlider
              label="专业排名前"
              icon={Award}
              iconColor="#F5A623"
              value={scholarshipRank}
              min={5}
              max={50}
              unit="%"
              onChange={setScholarshipRank}
              color="#F5A623"
            />
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <div className="text-sm font-medium text-white/80 mb-2.5">评定细则</div>
            <ul className="space-y-1.5 text-xs text-white/55">
              <li className="flex gap-2">
                <span className="text-brand-cyan mt-0.5">•</span>
                GPA {scholarshipGpa} 及以上，且专业排名前 {scholarshipRank}%
              </li>
              <li className="flex gap-2">
                <span className="text-brand-cyan mt-0.5">•</span>
                当学年无挂科记录
              </li>
              <li className="flex gap-2">
                <span className="text-brand-cyan mt-0.5">•</span>
                综合素质测评不低于良
              </li>
              <li className="flex gap-2">
                <span className="text-brand-cyan mt-0.5">•</span>
                无违纪处分记录
              </li>
            </ul>
          </div>
        </div>
      </GradientCard>

      <div className="flex justify-end gap-3">
        <button className="btn-ghost text-sm py-2.5">恢复默认</button>
        <button className="btn-primary text-sm py-2.5 flex items-center gap-1.5">
          <Save className="w-4 h-4" />
          保存所有规则
        </button>
      </div>
    </motion.div>
  );
}

export default function SystemPage() {
  const [activeTab, setActiveTab] = useState<TabType>('permission');

  return (
    <div className="relative z-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-white mb-1">系统管理</h1>
        <p className="text-sm text-white/50">权限配置与平台规则管理</p>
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

      {activeTab === 'permission' && <PermissionMatrix />}
      {activeTab === 'rules' && <RuleCenter />}
    </div>
  );
}
