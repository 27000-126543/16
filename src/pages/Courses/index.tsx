import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Clock,
  MapPin,
  AlertTriangle,
  User,
  Flame,
  GraduationCap,
  CalendarDays,
  ListOrdered,
  Sparkles,
  X,
  Check,
  Users,
  Timer,
  Trash2,
  LogIn,
} from 'lucide-react';
import { useToastStore } from '@/stores/toastStore';
import ProgressRing from '@/components/ui/ProgressRing';
import TagChip from '@/components/ui/TagChip';
import GradientCard from '@/components/ui/GradientCard';
import Modal from '@/components/ui/Modal';
import {
  getRecommended,
  getCourses,
  enrollCourse,
  dropCourse,
  confirmCourse,
  getMyEnrollments,
  type CourseWithMeta,
  type EnrollmentItem,
} from '@/api/courses';
import type { Course, TimeSlot } from '@/types';
import { cn } from '@/lib/utils';

type TabKey = 'ai' | 'all' | 'schedule' | 'queue';

const TABS: { key: TabKey; label: string; icon: typeof Sparkles }[] = [
  { key: 'ai', label: 'AI推荐课程', icon: Sparkles },
  { key: 'all', label: '全部课程', icon: GraduationCap },
  { key: 'schedule', label: '我的课表', icon: CalendarDays },
  { key: 'queue', label: '排队队列', icon: ListOrdered },
];

const CATEGORIES = ['全部', '计算机', '数学', '英语', '物理', '必修课', '选修课'];
const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五'];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];
const PERIOD_TIMES: Record<number, string> = {
  1: '08:00-09:40',
  2: '10:00-11:40',
  3: '14:00-15:40',
  4: '16:00-17:40',
  5: '19:00-20:40',
  6: '21:00-21:45',
  7: '08:00-09:40',
  8: '10:00-11:40',
};

const CATEGORY_COLORS: Record<string, string> = {
  计算机: 'from-brand-cyan/80 to-brand-navy',
  数学: 'from-brand-blue/80 to-brand-navy',
  英语: 'from-brand-gold/80 to-brand-orange',
  物理: 'from-brand-purple/80 to-brand-navy',
  必修课: 'from-brand-cyan/80 to-brand-navy',
  选修课: 'from-brand-blue/80 to-brand-navy',
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 22 } },
};

function timeToPeriod(start: string): number {
  const h = parseInt(start.split(':')[0]);
  if (h < 10) return 1;
  if (h < 12) return 2;
  if (h < 16) return 3;
  if (h < 18) return 4;
  return 5;
}

function formatTimeLeft(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

export default function Courses() {
  const [activeTab, setActiveTab] = useState<TabKey>('ai');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('全部');
  const [dropConfirm, setDropConfirm] = useState<Course | null>(null);
  const [, forceTick] = useState(0);

  const { showToast } = useToastStore();

  const [recommended, setRecommended] = useState<CourseWithMeta[]>([]);
  const [allCourses, setAllCourses] = useState<CourseWithMeta[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [loading, setLoading] = useState({ ai: true, all: true, me: true });

  const loadAll = async () => {
    try {
      const [rec, courses, myEnr] = await Promise.all([
        getRecommended().catch(() => [] as CourseWithMeta[]),
        getCourses().then(r => r.list).catch(() => [] as CourseWithMeta[]),
        getMyEnrollments().catch(() => [] as EnrollmentItem[]),
      ]);
      setRecommended(rec);
      setAllCourses(courses);
      setEnrollments(myEnr);
    } finally {
      setLoading({ ai: false, all: false, me: false });
    }
  };

  const refreshEnrollments = async () => {
    try {
      const myEnr = await getMyEnrollments();
      setEnrollments(myEnr);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => forceTick((x) => x + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const enrolledIds = useMemo(
    () => enrollments.filter(e => e.status === 'enrolled').map(e => e.course?.id).filter(Boolean) as string[],
    [enrollments]
  );

  const enrolledCourses = useMemo(
    () => enrollments
      .filter(e => e.status === 'enrolled' && e.course)
      .map(e => e.course!)
      .filter((c): c is Course => !!c),
    [enrollments]
  );

  const myQueueItems = useMemo(
    () => enrollments.filter(e => e.status === 'queuing' || e.status === 'locked'),
    [enrollments]
  );

  const hasConflict = (course: Course): boolean => {
    for (const enrolled of enrolledCourses) {
      if (enrolled.id === course.id) continue;
      for (const t1 of course.timeSlots) {
        for (const t2 of enrolled.timeSlots) {
          if (t1.day === t2.day && timeToPeriod(t1.start) === timeToPeriod(t2.start)) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const getMyQueueItem = (courseId: string): EnrollmentItem | undefined => {
    return myQueueItems.find(q => q.course?.id === courseId);
  };

  const handleEnroll = async (course: Course) => {
    if (enrolledIds.includes(course.id)) {
      showToast('warning', '你已经选了这门课');
      return;
    }
    if (hasConflict(course)) {
      showToast('error', `与已选课程存在时间冲突：${course.name}`);
      return;
    }
    try {
      const result = await enrollCourse(course.id);
      if (result.status === 'queuing') {
        showToast('info', `课程已满，已加入排队队列：${course.name}`);
      } else {
        showToast('success', `选课成功：${course.name}`);
      }
      await refreshEnrollments();
      // 刷新推荐和全部课程以更新状态
      const [rec, all] = await Promise.all([
        getRecommended().catch(() => [] as CourseWithMeta[]),
        getCourses().then(r => r.list).catch(() => [] as CourseWithMeta[]),
      ]);
      setRecommended(rec);
      setAllCourses(all);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '选课失败';
      showToast('error', msg);
    }
  };

  const handleConfirmSeat = async (courseId: string) => {
    try {
      await confirmCourse(courseId);
      const course = allCourses.find(c => c.id === courseId);
      showToast('success', `确认选课成功：${course?.name}`);
      await refreshEnrollments();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '确认失败';
      showToast('error', msg);
    }
  };

  const handleDropCourse = async (course: Course) => {
    try {
      await dropCourse(course.id);
      setDropConfirm(null);
      showToast('success', `已退课：${course.name}`);
      await refreshEnrollments();
      const [rec, all] = await Promise.all([
        getRecommended().catch(() => [] as CourseWithMeta[]),
        getCourses().then(r => r.list).catch(() => [] as CourseWithMeta[]),
      ]);
      setRecommended(rec);
      setAllCourses(all);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '退课失败';
      showToast('error', msg);
    }
  };

  const handleCancelQueue = async (courseId: string) => {
    try {
      await dropCourse(courseId);
      const course = allCourses.find(c => c.id === courseId);
      showToast('info', `已退出排队：${course?.name}`);
      await refreshEnrollments();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '退出失败';
      showToast('error', msg);
    }
  };

  const filteredAllCourses = useMemo(() => {
    return allCourses.filter((c) => {
      const catOk = activeCategory === '全部' || c.category === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.teacher.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [allCourses, activeCategory, searchQuery]);

  const aiRecommended = useMemo(() => {
    return [...recommended]
      .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
  }, [recommended]);

  const scheduleCells = useMemo(() => {
    const cells: Record<string, Course> = {};
    for (const course of enrolledCourses) {
      for (const slot of course.timeSlots) {
        const period = timeToPeriod(slot.start);
        cells[`${slot.day}-${period}`] = course;
      }
    }
    return cells;
  }, [enrolledCourses]);

  const LoadingSpinner = () => (
    <div className="flex items-center justify-center py-16">
      <div className="w-8 h-8 border-3 border-brand-cyan/30 border-t-brand-cyan rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen p-6 md:p-8 relative z-10">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 gradient-text">选课中心</h1>
          <p className="text-white/50 text-sm">智能选课 · 个性化推荐 · 实时队列</p>
        </div>

        <div className="glass-card p-2 mb-6 inline-flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-5 py-2.5 rounded-xl flex items-center gap-2 font-medium text-sm transition-all duration-300',
                  isActive
                    ? 'bg-gradient-to-r from-brand-cyan/25 to-brand-navy/40 text-brand-cyan shadow-glow border border-brand-cyan/30'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {tab.key === 'queue' && myQueueItems.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-brand-orange text-white text-[10px] font-bold">
                    {myQueueItems.length}
                  </span>
                )}
                {tab.key === 'schedule' && enrolledCourses.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-brand-cyan text-brand-deep text-[10px] font-bold">
                    {enrolledCourses.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'ai' && (
            <motion.div
              key="ai"
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0 }}
              variants={containerVariants}
            >
              {loading.ai ? (
                <LoadingSpinner />
              ) : aiRecommended.length === 0 ? (
                <div className="glass-card p-16 text-center">
                  <Sparkles className="w-16 h-16 text-white/20 mx-auto mb-4" />
                  <p className="text-white/50 text-lg">暂无推荐课程</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {aiRecommended.map((course, idx) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      index={idx}
                      enrolled={enrolledIds.includes(course.id)}
                      queued={!!getMyQueueItem(course.id)}
                      conflict={hasConflict(course)}
                      onEnroll={() => handleEnroll(course)}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'all' && (
            <motion.div
              key="all"
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0 }}
              variants={containerVariants}
            >
              <div className="glass-card p-5 mb-5">
                <div className="flex flex-col md:flex-row gap-4 md:items-center">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type="text"
                      placeholder="搜索课程名称、教师、学院..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="input-field pl-10 pr-10"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={cn(
                          'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                          activeCategory === cat
                            ? 'bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40'
                            : 'bg-white/5 text-white/60 border border-white/10 hover:bg-white/10'
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="glass-card overflow-hidden">
                {loading.all ? (
                  <LoadingSpinner />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-white/50 text-xs uppercase tracking-wider">
                          <th className="text-left px-5 py-4 font-medium">课程名称</th>
                          <th className="text-left px-5 py-4 font-medium">教师</th>
                          <th className="text-left px-5 py-4 font-medium">学院</th>
                          <th className="text-left px-5 py-4 font-medium">分类</th>
                          <th className="text-center px-5 py-4 font-medium">学分</th>
                          <th className="text-center px-5 py-4 font-medium">已选/容量</th>
                          <th className="text-left px-5 py-4 font-medium">上课时间</th>
                          <th className="text-center px-5 py-4 font-medium">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAllCourses.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-5 py-12 text-center text-white/40">
                              暂无匹配的课程
                            </td>
                          </tr>
                        ) : (
                          filteredAllCourses.map((course, idx) => {
                            const isEnrolled = enrolledIds.includes(course.id);
                            const queued = !!getMyQueueItem(course.id);
                            const full = course.enrolled >= course.maxStudents;
                            const conflict = hasConflict(course);
                            return (
                              <motion.tr
                                key={course.id}
                                variants={itemVariants}
                                className={cn(
                                  'border-t border-white/5 transition-colors hover:bg-white/[0.03]',
                                  idx % 2 === 0 ? 'bg-white/[0.015]' : ''
                                )}
                              >
                                <td className="px-5 py-3.5">
                                  <div className="font-medium text-white">{course.name}</div>
                                  {conflict && (
                                    <div className="flex items-center gap-1 mt-1 text-brand-red text-xs">
                                      <AlertTriangle className="w-3 h-3" />
                                      时间冲突
                                    </div>
                                  )}
                                </td>
                                <td className="px-5 py-3.5">
                                  <div className="flex items-center gap-1.5 text-white/80">
                                    <User className="w-3.5 h-3.5 text-white/40" />
                                    {course.teacher}
                                  </div>
                                </td>
                                <td className="px-5 py-3.5 text-white/50">{course.department}</td>
                                <td className="px-5 py-3.5">
                                  <span className="chip bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/25">
                                    {course.category}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 text-center text-white/80 font-medium">
                                  {course.credits}
                                </td>
                                <td className="px-5 py-3.5 text-center">
                                  <div className="text-white/80">
                                    <span className={full ? 'text-brand-orange font-semibold' : ''}>
                                      {course.enrolled}
                                    </span>
                                    <span className="text-white/30 mx-1">/</span>
                                    <span>{course.maxStudents}</span>
                                  </div>
                                  <div className="mt-1.5 h-1.5 w-24 mx-auto bg-white/5 rounded-full overflow-hidden">
                                    <div
                                      className={cn(
                                        'h-full rounded-full',
                                        full
                                          ? 'bg-gradient-to-r from-brand-orange to-brand-red'
                                          : 'bg-gradient-to-r from-brand-cyan to-brand-navy'
                                      )}
                                      style={{ width: `${(course.enrolled / Math.max(1, course.maxStudents)) * 100}%` }}
                                    />
                                  </div>
                                </td>
                                <td className="px-5 py-3.5">
                                  <div className="space-y-1">
                                    {course.timeSlots.map((slot, i) => (
                                      <div key={i} className="flex items-center gap-1.5 text-xs text-white/50">
                                        <Clock className="w-3 h-3" />
                                        {slot.day} {slot.start}-{slot.end}
                                        <MapPin className="w-3 h-3 ml-1" />
                                        {slot.location}
                                      </div>
                                    ))}
                                  </div>
                                </td>
                                <td className="px-5 py-3.5 text-center">
                                  {isEnrolled ? (
                                    <TagChip variant="success" icon>
                                      已选课
                                    </TagChip>
                                  ) : queued ? (
                                    <TagChip variant="warning" icon>
                                      排队中
                                    </TagChip>
                                  ) : (
                                    <button
                                      onClick={() => handleEnroll(course)}
                                      disabled={conflict}
                                      className={cn(
                                        'px-4 py-1.5 rounded-lg text-sm font-medium transition-all',
                                        conflict
                                          ? 'bg-brand-red/15 text-brand-red border border-brand-red/30 cursor-not-allowed'
                                          : full
                                          ? 'bg-brand-gold/20 text-brand-gold border border-brand-gold/40 hover:bg-brand-gold/30'
                                          : 'btn-primary !py-1.5 !px-4 text-sm'
                                      )}
                                    >
                                      {conflict ? '时间冲突' : full ? '加入排队' : '立即选课'}
                                    </button>
                                  )}
                                </td>
                              </motion.tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'schedule' && (
            <motion.div
              key="schedule"
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0 }}
              variants={containerVariants}
            >
              {loading.me ? (
                <LoadingSpinner />
              ) : (
                <>
                  <div className="glass-card overflow-hidden">
                    <div className="p-5 border-b border-white/5 flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-white">本周课表</h3>
                        <p className="text-sm text-white/40 mt-0.5">
                          已选 {enrolledCourses.length} 门课程 · 共{' '}
                          {enrolledCourses.reduce((s, c) => s + c.credits, 0)} 学分
                        </p>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[800px]">
                        <thead>
                          <tr>
                            <th className="w-16 p-3 text-center text-white/40 text-xs font-medium">节次</th>
                            {WEEKDAYS.map((d) => (
                              <th key={d} className="p-3 text-center text-white/70 text-sm font-medium">
                                {d}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {PERIODS.slice(0, 5).map((period) => (
                            <tr key={period} className="border-t border-white/5">
                              <td className="p-2 text-center">
                                <div className="text-white/70 font-semibold text-sm">第{period}节</div>
                                <div className="text-white/30 text-[10px] mt-0.5">{PERIOD_TIMES[period]}</div>
                              </td>
                              {WEEKDAYS.map((day) => {
                                const course = scheduleCells[`${day}-${period}`];
                                return (
                                  <td key={`${day}-${period}`} className="p-1.5 align-top" style={{ height: 96 }}>
                                    {course ? (
                                      <motion.div
                                        layout
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                                        onClick={() => setDropConfirm(course)}
                                        className={cn(
                                          'h-full rounded-lg p-2.5 cursor-pointer relative overflow-hidden group',
                                          'bg-gradient-to-br',
                                          CATEGORY_COLORS[course.category] || 'from-brand-cyan/80 to-brand-navy'
                                        )}
                                        style={{ boxShadow: '0 4px 14px rgba(0,0,0,0.25)' }}
                                      >
                                        <div className="relative z-10">
                                          <div className="text-white font-semibold text-[13px] leading-tight line-clamp-2">
                                            {course.name}
                                          </div>
                                          <div className="text-white/80 text-[11px] mt-1.5 flex items-center gap-1">
                                            <User className="w-3 h-3" />
                                            {course.teacher}
                                          </div>
                                          <div className="text-white/70 text-[11px] mt-0.5 flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            {course.timeSlots.find((s) => s.day === day)?.location}
                                          </div>
                                        </div>
                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100 z-20">
                                          <span className="text-white text-xs font-medium bg-brand-red/80 px-3 py-1 rounded-full">
                                            点击退课
                                          </span>
                                        </div>
                                      </motion.div>
                                    ) : (
                                      <div className="h-full rounded-lg bg-white/[0.02] border border-dashed border-white/5" />
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {enrolledCourses.length > 0 && (
                    <motion.div variants={itemVariants} className="mt-6">
                      <h3 className="text-base font-semibold text-white mb-4">已选课程列表</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {enrolledCourses.map((course) => (
                          <GradientCard key={course.id} className="p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-white truncate">{course.name}</div>
                                <div className="text-sm text-white/50 mt-1 flex items-center gap-1.5">
                                  <User className="w-3.5 h-3.5" />
                                  {course.teacher}
                                </div>
                                <div className="flex items-center gap-2 mt-2">
                                  <span className="chip bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/25">
                                    {course.credits} 学分
                                  </span>
                                  <span className="chip bg-white/5 text-white/60 border border-white/10">
                                    {course.category}
                                  </span>
                                </div>
                                <div className="mt-3 space-y-1">
                                  {course.timeSlots.map((slot, i) => (
                                    <div key={i} className="text-xs text-white/40 flex items-center gap-1.5">
                                      <Clock className="w-3 h-3" />
                                      {slot.day} {slot.start}-{slot.end} · {slot.location}
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <button
                                onClick={() => setDropConfirm(course)}
                                className="p-2 rounded-lg bg-brand-red/10 text-brand-red hover:bg-brand-red/20 transition-colors"
                                title="退课"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </GradientCard>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </>
              )}
            </motion.div>
          )}

          {activeTab === 'queue' && (
            <motion.div
              key="queue"
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0 }}
              variants={containerVariants}
            >
              {loading.me ? (
                <LoadingSpinner />
              ) : myQueueItems.length === 0 ? (
                <div className="glass-card p-16 text-center">
                  <ListOrdered className="w-16 h-16 text-white/20 mx-auto mb-4" />
                  <p className="text-white/50 text-lg">暂无排队中的课程</p>
                  <p className="text-white/30 text-sm mt-1">去选课中心加入心仪课程的排队队列</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {myQueueItems.map((qi, idx) => {
                    const course = qi.course;
                    if (!course) return null;
                    const now = Date.now();
                    const isLocked = qi.status === 'locked';
                    const timeLeft = qi.lockedRemaining ?? 0;
                    const totalLock = 15 * 60 * 1000;
                    const pct = Math.max(0, Math.min(100, (timeLeft / totalLock) * 100));
                    const urgent = timeLeft > 0 && timeLeft <= 3 * 60 * 1000;

                    return (
                      <motion.div key={`${course.id}-${idx}`} variants={itemVariants}>
                        <GradientCard className="p-5">
                          <div className="flex items-start gap-4">
                            <div className="relative flex-shrink-0">
                              {isLocked ? (
                                <div className={cn(urgent && 'animate-pulseGlow', 'rounded-full')}>
                                  <ProgressRing
                                    value={pct}
                                    size={72}
                                    strokeWidth={6}
                                    color={urgent ? '#FF5A5F' : timeLeft > 0 ? '#00D4AA' : '#EF4444'}
                                    showLabel={false}
                                  />
                                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <Timer className={cn('w-5 h-5', urgent ? 'text-brand-orange animate-blink' : 'text-brand-cyan')} />
                                    <div
                                      className={cn(
                                        'text-[11px] font-bold mt-0.5 font-mono',
                                        urgent ? 'text-brand-orange animate-blink' : 'text-white/80'
                                      )}
                                    >
                                      {timeLeft > 0 ? formatTimeLeft(timeLeft) : '已过期'}
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="w-[72px] h-[72px] rounded-full bg-gradient-to-br from-brand-gold/20 to-brand-orange/10 flex flex-col items-center justify-center border border-brand-gold/30">
                                  <Users className="w-5 h-5 text-brand-gold" />
                                  <div className="text-xs font-bold text-brand-gold mt-1">#{qi.position?.current ?? 0}</div>
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="font-semibold text-white truncate">{course.name}</h4>
                                <TagChip variant={isLocked ? 'success' : 'warning'} icon>
                                  {isLocked ? '座位已锁定' : '排队中'}
                                </TagChip>
                              </div>
                              <div className="text-sm text-white/50 mt-1 flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5" />
                                {course.teacher}
                                <span className="mx-1 text-white/20">·</span>
                                <GraduationCap className="w-3.5 h-3.5" />
                                {course.credits} 学分
                              </div>
                              <div className="mt-3 flex items-center gap-4 text-sm">
                                {isLocked ? (
                                  <div className="text-white/60">
                                    剩余 <span className={cn('font-bold', urgent ? 'text-brand-orange' : 'text-brand-cyan')}>{formatTimeLeft(timeLeft)}</span> 确认座位
                                  </div>
                                ) : (
                                  <div className="text-white/60">
                                    当前位次 <span className="text-brand-gold font-bold">#{qi.position?.current ?? 0}</span>
                                    <span className="mx-1 text-white/20">/</span>
                                    共 {qi.position?.total ?? 0} 人
                                  </div>
                                )}
                              </div>
                              <div className="mt-4 flex items-center gap-2">
                                {isLocked ? (
                                  <>
                                    <button
                                      onClick={() => handleConfirmSeat(course.id)}
                                      disabled={timeLeft <= 0}
                                      className="btn-primary flex items-center gap-1.5 !py-2 !px-4 text-sm"
                                    >
                                      <Check className="w-4 h-4" />
                                      确认选课
                                    </button>
                                    <button
                                      onClick={() => handleCancelQueue(course.id)}
                                      className="btn-ghost flex items-center gap-1.5 !py-2 !px-4 text-sm"
                                    >
                                      <X className="w-4 h-4" />
                                      放弃
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    onClick={() => handleCancelQueue(course.id)}
                                    className="btn-ghost flex items-center gap-1.5 !py-2 !px-4 text-sm"
                                  >
                                    <X className="w-4 h-4" />
                                    退出排队
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </GradientCard>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Modal
        open={!!dropConfirm}
        onClose={() => setDropConfirm(null)}
        title="确认退课"
        width="max-w-md"
        footer={
          <>
            <button onClick={() => setDropConfirm(null)} className="btn-ghost">
              取消
            </button>
            <button onClick={() => dropConfirm && handleDropCourse(dropConfirm)} className="btn-primary" style={{ background: 'linear-gradient(135deg, #FF5A5F 0%, #C0392B 100%)' }}>
              确认退课
            </button>
          </>
        }
      >
        {dropConfirm && (
          <div>
            <div className="flex items-start gap-3 p-4 rounded-xl bg-brand-red/10 border border-brand-red/20">
              <AlertTriangle className="w-5 h-5 text-brand-red flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-white font-medium">确定要退选以下课程吗？</p>
                <p className="text-white/60 text-sm mt-1">退课后名额将释放给排队中的学生</p>
              </div>
            </div>
            <div className="mt-4 p-4 rounded-xl bg-white/[0.03] border border-white/5">
              <div className="font-semibold text-white">{dropConfirm.name}</div>
              <div className="text-sm text-white/50 mt-1">{dropConfirm.teacher} · {dropConfirm.credits}学分</div>
              <div className="mt-2 space-y-1">
                {dropConfirm.timeSlots.map((slot, i) => (
                  <div key={i} className="text-xs text-white/40 flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    {slot.day} {slot.start}-{slot.end} · {slot.location}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

interface CourseCardProps {
  course: CourseWithMeta;
  index: number;
  enrolled: boolean;
  queued: boolean;
  conflict: boolean;
  onEnroll: () => void;
}

function CourseCard({ course, index, enrolled, queued, conflict, onEnroll }: CourseCardProps) {
  const full = course.enrolled >= course.maxStudents;
  const queueCount = 0;

  return (
    <motion.div variants={itemVariants} style={{ animationDelay: `${index * 0.04}s` }}>
      <GradientCard className="p-5 h-full flex flex-col relative">
        {conflict && (
          <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-brand-red/20 border border-brand-red/40 flex items-center justify-center z-10 group/conflict">
            <AlertTriangle className="w-4 h-4 text-brand-red" />
            <div className="absolute right-full mr-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-md bg-brand-red text-white text-xs whitespace-nowrap opacity-0 pointer-events-none group-hover/conflict:opacity-100 transition-opacity">
              时间冲突
            </div>
          </div>
        )}

        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="chip bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/25">
                {course.category}
              </span>
              {course.heat >= 90 && (
                <span className="chip bg-brand-orange/15 text-brand-orange border border-brand-orange/30 flex items-center gap-1">
                  <Flame className="w-3 h-3" />
                  热门
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-white leading-snug line-clamp-2">{course.name}</h3>
            <div className="flex items-center gap-1.5 text-sm text-white/50 mt-1.5">
              <User className="w-3.5 h-3.5" />
              {course.teacher}
              <span className="mx-1 text-white/20">·</span>
              <GraduationCap className="w-3.5 h-3.5" />
              {course.credits}学分
            </div>
          </div>
          <div className="relative flex-shrink-0">
            <ProgressRing
              value={course.matchScore ?? 0}
              size={64}
              strokeWidth={5}
              color={
                (course.matchScore ?? 0) >= 90
                  ? '#00D4AA'
                  : (course.matchScore ?? 0) >= 75
                  ? '#F5A623'
                  : '#3B82F6'
              }
              showLabel={false}
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div
                className="text-xs font-bold text-center"
                style={{
                  color:
                    (course.matchScore ?? 0) >= 90
                      ? '#00D4AA'
                      : (course.matchScore ?? 0) >= 75
                      ? '#F5A623'
                      : '#3B82F6',
                }}
              >
                AI
                <br />
                <span className="text-[10px]">{course.matchScore ?? 0}%</span>
              </div>
            </div>
          </div>
        </div>

        {course.recommendReason && (
          <div className="mb-4 p-3 rounded-lg bg-gradient-to-r from-brand-cyan/10 to-brand-navy/10 border border-brand-cyan/15">
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-brand-cyan flex-shrink-0 mt-0.5" />
              <p className="text-xs text-white/70 leading-relaxed">{course.recommendReason}</p>
            </div>
          </div>
        )}

        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-white/50 mb-1.5">
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              选课人数
            </span>
            <span>
              <span className={cn(full ? 'text-brand-orange font-semibold' : 'text-white/80')}>
                {course.enrolled}
              </span>
              <span className="text-white/30 mx-1">/</span>
              {course.maxStudents}
            </span>
          </div>
          <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(course.enrolled / Math.max(1, course.maxStudents)) * 100}%`,
                background: full
                  ? 'linear-gradient(90deg, #F5A623, #FF5A5F)'
                  : 'linear-gradient(90deg, #00D4AA, #0B3D91)',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-white/50 mt-3 mb-1.5">
            <span className="flex items-center gap-1">
              <Flame className="w-3 h-3" />
              热度
            </span>
            <span className="text-white/70 font-medium">{course.heat}%</span>
          </div>
          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${course.heat}%`,
                background:
                  course.heat >= 90
                    ? 'linear-gradient(90deg, #FF5A5F, #F5A623)'
                    : course.heat >= 70
                    ? 'linear-gradient(90deg, #F5A623, #FFD700)'
                    : 'linear-gradient(90deg, #00D4AA, #67e8f9)',
              }}
            />
          </div>
        </div>

        <div className="mb-4 text-xs text-white/50 space-y-1">
          {course.timeSlots.map((slot, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">
                {slot.day} {slot.start}-{slot.end}
              </span>
              <MapPin className="w-3 h-3 flex-shrink-0 ml-1" />
              <span className="truncate">{slot.location}</span>
            </div>
          ))}
        </div>

        <div className="mt-auto pt-3 border-t border-white/5">
          {enrolled ? (
            <button disabled className="w-full py-2.5 rounded-lg bg-brand-green/15 text-brand-green border border-brand-green/30 font-medium text-sm flex items-center justify-center gap-1.5 cursor-default">
              <Check className="w-4 h-4" />
              已选课
            </button>
          ) : queued ? (
            <button disabled className="w-full py-2.5 rounded-lg bg-brand-gold/15 text-brand-gold border border-brand-gold/30 font-medium text-sm flex items-center justify-center gap-1.5 cursor-default">
              <ListOrdered className="w-4 h-4" />
              排队中
            </button>
          ) : conflict ? (
            <button disabled className="w-full py-2.5 rounded-lg bg-brand-red/10 text-brand-red border border-brand-red/30 font-medium text-sm flex items-center justify-center gap-1.5 cursor-not-allowed">
              <AlertTriangle className="w-4 h-4" />
              时间冲突
            </button>
          ) : full ? (
            <button
              onClick={onEnroll}
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-brand-gold/25 to-brand-orange/25 text-brand-gold border border-brand-gold/40 font-medium text-sm flex items-center justify-center gap-1.5 hover:from-brand-gold/35 hover:to-brand-orange/35 transition-all"
            >
              <LogIn className="w-4 h-4" />
              加入排队 {queueCount > 0 && `(${queueCount}人排队)`}
            </button>
          ) : (
            <button onClick={onEnroll} className="btn-primary w-full !py-2.5 text-sm flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4" />
              立即选课
            </button>
          )}
        </div>
      </GradientCard>
    </motion.div>
  );
}
