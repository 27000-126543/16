import type { WarningItem } from '../types';

export const mockWarnings: WarningItem[] = [
  {
    id: 'W001',
    type: 'academic',
    level: 'yellow',
    title: '学业预警提醒',
    description: '您上学期高等数学成绩低于60分，请及时关注并参加补考',
    targetUser: 'S2023001',
    createdAt: Date.now() - 86400000 * 2,
    isRead: false,
  },
  {
    id: 'W002',
    type: 'attendance',
    level: 'blue',
    title: '考勤提醒',
    description: '本月您已有2次缺勤记录，请注意课程出勤',
    targetUser: 'S2023001',
    createdAt: Date.now() - 86400000,
    isRead: false,
  },
  {
    id: 'W003',
    type: 'course_conflict',
    level: 'red',
    title: '选课时间冲突',
    description: '您选择的「操作系统原理」与已选课程存在时间冲突，请及时调整',
    targetUser: 'S2023001',
    createdAt: Date.now() - 3600000,
    isRead: false,
  },
];
