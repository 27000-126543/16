import { Router, Request, Response } from 'express';
import db from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import { nanoid, createWarning } from '../utils/helpers';

const router = Router();

interface QrCodeStore {
  token: string;
  courseId: string;
  courseName: string;
  date: string;
  expireAt: number;
}

interface AttendanceRow {
  id: string;
  courseId: string;
  courseName: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  scannedAt: number;
  reason: string | null;
}

interface UserRow {
  id: string;
  name: string;
  role: string;
  department: string | null;
  studentId: string | null;
  major: string | null;
  classId: string | null;
}

interface CourseRow {
  id: string;
  name: string;
  teacher: string | null;
  department: string | null;
}

interface AttendanceWithStudent extends AttendanceRow {
  studentName: string;
  studentNo: string | null;
  classId: string | null;
}

const qrCodeStore = new Map<string, QrCodeStore>();

const checkAttendanceWarning = (studentId: string) => {
  const absentCount = (
    db.prepare("SELECT COUNT(*) as count FROM attendance WHERE studentId = ? AND status = 'absent'").get(studentId) as {
      count: number;
    }
  ).count;

  if (absentCount >= 5) {
    const student = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as
      | {
          id: string;
          name: string;
          department: string | null;
        }
      | undefined;

    if (!student) return;

    const counselorNotified = db
      .prepare("SELECT value FROM settings WHERE key = ?")
      .get(`counselor_notified_${studentId}`) as { value: string } | undefined;
    const parentNotified = db
      .prepare("SELECT value FROM settings WHERE key = ?")
      .get(`parent_notified_${studentId}`) as { value: string } | undefined;

    createWarning({
      type: 'attendance',
      level: 'red',
      title: '考勤预警',
      description: `累计缺勤${absentCount}次，已触发预警`,
      targetUser: studentId,
    });

    if (!counselorNotified) {
      const counselors = db
        .prepare("SELECT * FROM users WHERE role = 'counselor' AND department = ?")
        .all(student.department || '') as Array<{
        id: string;
        name: string;
      }>;

      for (const counselor of counselors) {
        createWarning({
          type: 'attendance',
          level: 'yellow',
          title: '学生考勤预警',
          description: `学生${student.name}已缺勤${absentCount}次`,
          targetUser: counselor.id,
        });
      }

      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
        `counselor_notified_${studentId}`,
        'true'
      );
    }

    if (!parentNotified) {
      createWarning({
        type: 'attendance',
        level: 'yellow',
        title: '家长通知',
        description: `您的孩子${student.name}缺勤已达${absentCount}次，请关注`,
        targetUser: `${studentId}_parent`,
      });

      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
        `parent_notified_${studentId}`,
        'true'
      );
    }
  }
};

router.get('/qrcode/:courseId', authenticate, requireRole('counselor', 'department', 'academic', 'leader'), (req: Request, res: Response) => {
  const courseId = String(req.params.courseId);

  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as
    | {
        id: string;
        name: string;
      }
    | undefined;

  if (!course) {
    res.status(404).json({ error: '课程不存在' });
    return;
  }

  const now = Date.now();
  const today = new Date().toISOString().split('T')[0];
  const qrToken = nanoid(16);
  const expireAt = now + 10 * 60 * 1000;

  qrCodeStore.set(qrToken, {
    token: qrToken,
    courseId,
    courseName: course.name,
    date: today,
    expireAt,
  });

  res.json({
    qrToken,
    expireAt,
    courseName: course.name,
  });
});

router.post('/scan', authenticate, requireRole('student'), (req: Request, res: Response) => {
  const studentId = req.user!.id;
  const { qrToken, courseId } = req.body;

  const stored = qrCodeStore.get(qrToken);
  const now = Date.now();

  if (!stored) {
    res.status(400).json({ error: '签到码无效' });
    return;
  }

  if (stored.expireAt < now) {
    qrCodeStore.delete(qrToken);
    res.status(400).json({ error: '签到码已过期' });
    return;
  }

  if (stored.courseId !== courseId) {
    res.status(400).json({ error: '签到码与课程不匹配' });
    return;
  }

  const existing = db
    .prepare(
      'SELECT * FROM attendance WHERE studentId = ? AND courseId = ? AND date = ?'
    )
    .get(studentId, courseId, stored.date) as AttendanceRow | undefined;

  if (existing) {
    res.status(400).json({ error: '已完成签到，请勿重复签到' });
    return;
  }

  const id = 'a_' + nanoid(10);
  db.prepare(
    'INSERT INTO attendance (id, courseId, courseName, studentId, date, status, scannedAt, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, courseId, stored.courseName, studentId, stored.date, 'present', now, null);

  res.json({ ok: true, status: 'present' });
});

router.post('/manual-record', authenticate, requireRole('counselor', 'department', 'academic', 'leader'), (req: Request, res: Response) => {
  const { courseId, courseName, studentId, date, status, reason } = req.body;

  if (!['present', 'absent', 'late', 'leave'].includes(status)) {
    res.status(400).json({ error: '无效的考勤状态' });
    return;
  }

  const student = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as UserRow | undefined;
  if (!student) {
    res.status(404).json({ error: '学生不存在' });
    return;
  }

  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as CourseRow | undefined;
  if (!course) {
    res.status(404).json({ error: '课程不存在' });
    return;
  }

  const existing = db
    .prepare('SELECT * FROM attendance WHERE studentId = ? AND courseId = ? AND date = ?')
    .get(studentId, courseId, date) as AttendanceRow | undefined;

  const id = existing ? existing.id : 'a_' + nanoid(10);
  const now = Date.now();

  if (existing) {
    db.prepare(
      'UPDATE attendance SET status = ?, reason = ?, scannedAt = ? WHERE id = ?'
    ).run(status, reason || null, now, id);
  } else {
    db.prepare(
      'INSERT INTO attendance (id, courseId, courseName, studentId, date, status, scannedAt, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, courseId, courseName, studentId, date, status, now, reason || null);
  }

  if (status === 'absent') {
    checkAttendanceWarning(studentId);
  } else {
    const absentCount = (
      db.prepare("SELECT COUNT(*) as count FROM attendance WHERE studentId = ? AND status = 'absent'").get(studentId) as {
        count: number;
      }
    ).count;
    if (absentCount >= 3) {
      checkAttendanceWarning(studentId);
    }
  }

  res.json({ ok: true, id });
});

router.get('/me', authenticate, requireRole('student'), (req: Request, res: Response) => {
  const studentId = req.user!.id;

  const allRecords = db
    .prepare('SELECT * FROM attendance WHERE studentId = ? ORDER BY date DESC')
    .all(studentId) as AttendanceRow[];

  const totalClasses = allRecords.length;
  const presentCount = allRecords.filter((r) => r.status === 'present').length;
  const absentCount = allRecords.filter((r) => r.status === 'absent').length;
  const lateCount = allRecords.filter((r) => r.status === 'late').length;
  const leaveCount = allRecords.filter((r) => r.status === 'leave').length;

  const attendanceRate = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 10000) / 100 : 0;

  const courseMap = new Map<string, { courseName: string; absent: number; present: number; late: number; leave: number }>();
  for (const r of allRecords) {
    if (!courseMap.has(r.courseId)) {
      courseMap.set(r.courseId, { courseName: r.courseName, absent: 0, present: 0, late: 0, leave: 0 });
    }
    const course = courseMap.get(r.courseId)!;
    course[r.status as 'absent' | 'present' | 'late' | 'leave']++;
  }

  const courseDetails = Array.from(courseMap.entries()).map(([courseId, data]) => ({
    courseId,
    courseName: data.courseName,
    absent: data.absent,
    present: data.present,
    late: data.late,
    leave: data.leave,
  }));

  const calendarData: Record<string, number> = {};
  for (const r of allRecords) {
    if (r.status === 'absent' || r.status === 'late') {
      calendarData[r.date] = (calendarData[r.date] || 0) + 1;
    }
  }

  const counselorNotified = db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get(`counselor_notified_${studentId}`) as { value: string } | undefined;
  const parentNotified = db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get(`parent_notified_${studentId}`) as { value: string } | undefined;

  res.json({
    attendanceRate,
    totalClasses,
    presentCount,
    absentCount,
    lateCount,
    leaveCount,
    warningTriggered: absentCount >= 5,
    counselorNotified: !!counselorNotified,
    parentNotified: !!parentNotified,
    courseDetails,
    calendarData,
  });
});

router.get('/course/:courseId', authenticate, requireRole('counselor', 'department', 'academic', 'leader'), (req: Request, res: Response) => {
  const courseId = String(req.params.courseId);
  const date = req.query.date ? String(req.query.date) : undefined;

  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as CourseRow | undefined;
  if (!course) {
    res.status(404).json({ error: '课程不存在' });
    return;
  }

  let sql = 'SELECT a.*, u.name as studentName, u.studentId as studentNo, u.classId FROM attendance a JOIN users u ON a.studentId = u.id WHERE a.courseId = ?';
  const params: (string | number)[] = [courseId];

  if (date) {
    sql += ' AND a.date = ?';
    params.push(date);
  }

  sql += ' ORDER BY a.date DESC, u.name ASC';

  const records = db.prepare(sql).all(...params) as AttendanceWithStudent[];

  res.json({
    course: {
      id: course.id,
      name: course.name,
      teacher: course.teacher,
      department: course.department,
    },
    records,
  });
});

router.get('/class/:classId', authenticate, requireRole('counselor', 'department', 'academic', 'leader'), (req: Request, res: Response) => {
  const { classId } = req.params;
  const { sort = 'attendanceRate', order = 'desc' } = req.query;

  const students = db
    .prepare("SELECT * FROM users WHERE role = 'student' AND classId = ? ORDER BY name ASC")
    .all(classId) as UserRow[];

  const stats = students.map((student) => {
    const allRecords = db
      .prepare('SELECT * FROM attendance WHERE studentId = ?')
      .all(student.id) as AttendanceRow[];

    const totalClasses = allRecords.length;
    const presentCount = allRecords.filter((r) => r.status === 'present').length;
    const absentCount = allRecords.filter((r) => r.status === 'absent').length;
    const lateCount = allRecords.filter((r) => r.status === 'late').length;
    const leaveCount = allRecords.filter((r) => r.status === 'leave').length;

    const attendanceRate = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 10000) / 100 : 0;

    return {
      studentId: student.id,
      studentName: student.name,
      studentNo: student.studentId,
      major: student.major,
      attendanceRate,
      totalClasses,
      presentCount,
      absentCount,
      lateCount,
      leaveCount,
    };
  });

  stats.sort((a, b) => {
    const sortKey = sort as string;
    const orderDir = order === 'asc' ? 1 : -1;
    const aVal = (a as Record<string, number | string>)[sortKey] as number || 0;
    const bVal = (b as Record<string, number | string>)[sortKey] as number || 0;
    return (aVal - bVal) * orderDir;
  });

  res.json({
    classId,
    totalStudents: students.length,
    stats,
  });
});

export default router;
