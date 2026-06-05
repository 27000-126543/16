import { Router, Request, Response } from 'express';
import db from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import { nanoid, detectTimeConflict, getStudentTotalCredits, createWarning } from '../utils/helpers';

const router = Router();

const getCourseTimeSlots = (courseId: string) => {
  return db
    .prepare('SELECT day, start, end, location FROM course_times WHERE courseId = ?')
    .all(courseId);
};

const recommendReasonByCategory = (category: string, department: string, studentDept: string): string => {
  const isMatch = department === studentDept;
  if (category === '必修课') {
    return isMatch
      ? `本专业必修核心课程，属于你所在${studentDept}的培养计划重点课程`
      : '基础必修课程，扎实掌握有助于后续专业学习';
  }
  if (category === '选修课') {
    return isMatch
      ? `与你的${studentDept}专业高度相关，拓展专业视野`
      : '热门公选课，拓宽知识面，提升综合素质';
  }
  return '优质课程推荐，由资深教师授课';
};

router.get('/recommended', authenticate, requireRole('student'), (req: Request, res: Response) => {
  const studentId = req.user!.id;
  const studentDept = req.user!.department;

  const courses = db.prepare('SELECT * FROM courses').all() as any[];

  const enriched = courses.map((c) => {
    const baseScore = 60 + Math.random() * 30;
    const deptBonus = c.department === studentDept ? 10 : 0;
    const heatBonus = (c.heat || 0) / 10;
    const matchScore = Math.round(baseScore + deptBonus + heatBonus);
    const recommendReason = recommendReasonByCategory(c.category, c.department, studentDept);
    const timeSlots = getCourseTimeSlots(c.id);
    const { conflictCourses } = detectTimeConflict(studentId, c.id);

    const enrolledRecord = db
      .prepare(
        "SELECT status FROM enrollments WHERE studentId = ? AND courseId = ? AND status IN ('enrolled','queuing','locked')"
      )
      .get(studentId, c.id) as { status: string } | undefined;

    return {
      id: c.id,
      name: c.name,
      teacher: c.teacher,
      department: c.department,
      credits: c.credits,
      category: c.category,
      heat: c.heat,
      description: c.description,
      maxStudents: c.maxStudents,
      enrolled: c.enrolled,
      matchScore,
      recommendReason,
      timeSlots,
      enrolledStatus: enrolledRecord ? enrolledRecord.status : null,
      conflicts: conflictCourses,
    };
  });

  enriched.sort((a, b) => b.matchScore - a.matchScore);
  res.json(enriched.slice(0, 8));
});

router.get('/', authenticate, (req: Request, res: Response) => {
  const { category, department, keyword, page = 1, pageSize = 10 } = req.query;
  const isStudent = req.user!.role === 'student';
  const studentDept = req.user!.department;
  const studentId = req.user!.id;

  let sql = 'SELECT * FROM courses WHERE 1=1';
  const params: any[] = [];

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (department) {
    sql += ' AND department = ?';
    params.push(department);
  }
  if (keyword) {
    sql += ' AND (name LIKE ? OR teacher LIKE ? OR description LIKE ?)';
    const kw = `%${keyword}%`;
    params.push(kw, kw, kw);
  }

  const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as count');
  const total = (db.prepare(countSql).get(...params) as { count: number }).count;

  const offset = (Number(page) - 1) * Number(pageSize);
  sql += ' ORDER BY heat DESC LIMIT ? OFFSET ?';
  params.push(Number(pageSize), offset);

  const courses = db.prepare(sql).all(...params) as any[];

  const list = courses.map((c) => {
    const timeSlots = getCourseTimeSlots(c.id);
    const item: any = {
      id: c.id,
      name: c.name,
      teacher: c.teacher,
      department: c.department,
      credits: c.credits,
      category: c.category,
      heat: c.heat,
      description: c.description,
      maxStudents: c.maxStudents,
      enrolled: c.enrolled,
      timeSlots,
    };

    if (isStudent) {
      const baseScore = 60 + Math.random() * 30;
      const deptBonus = c.department === studentDept ? 10 : 0;
      const heatBonus = (c.heat || 0) / 10;
      item.matchScore = Math.round(baseScore + deptBonus + heatBonus);
      item.recommendReason = recommendReasonByCategory(c.category, c.department, studentDept);

      const enrolledRecord = db
        .prepare(
          "SELECT status FROM enrollments WHERE studentId = ? AND courseId = ? AND status IN ('enrolled','queuing','locked')"
        )
        .get(studentId, c.id) as { status: string } | undefined;
      item.enrolledStatus = enrolledRecord ? enrolledRecord.status : null;

      const { conflictCourses } = detectTimeConflict(studentId, c.id);
      item.conflicts = conflictCourses;
    }

    return item;
  });

  res.json({
    list,
    pagination: {
      page: Number(page),
      pageSize: Number(pageSize),
      total,
      totalPages: Math.ceil(total / Number(pageSize)),
    },
  });
});

router.get('/:id', authenticate, (req: Request, res: Response) => {
  const id = req.params.id as string;
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id) as any;

  if (!course) {
    res.status(404).json({ error: '课程不存在' });
    return;
  }

  const timeSlots = getCourseTimeSlots(id);
  const result: any = {
    ...course,
    timeSlots,
  };

  if (req.user!.role === 'student') {
    const studentId = req.user!.id;
    const enrolledRecord = db
      .prepare(
        "SELECT status, position, lockedUntil FROM enrollments WHERE studentId = ? AND courseId = ? AND status IN ('enrolled','queuing','locked')"
      )
      .get(studentId, id) as any;
    result.enrollmentStatus = enrolledRecord || null;

    const { conflict, conflictCourses } = detectTimeConflict(studentId, id);
    result.timeConflict = conflict;
    result.conflictCourses = conflictCourses;

    if (course.prerequisites) {
      try {
        const prereqs = JSON.parse(course.prerequisites) as string[];
        const prereqInfo = prereqs.map((pid: string) => {
          const pc = db.prepare('SELECT name FROM courses WHERE id = ?').get(pid) as { name: string } | undefined;
          const passed = db
            .prepare(
              'SELECT isPassed FROM grades WHERE studentId = ? AND courseId = ? ORDER BY createdAt DESC LIMIT 1'
            )
            .get(studentId, pid) as { isPassed: number } | undefined;
          return {
            id: pid,
            name: pc?.name || pid,
            passed: passed ? passed.isPassed === 1 : false,
          };
        });
        result.prerequisites = prereqInfo;
      } catch {
        result.prerequisites = [];
      }
    }
  }

  res.json(result);
});

router.post('/:id/enroll', authenticate, requireRole('student'), (req: Request, res: Response) => {
  const studentId = req.user!.id;
  const courseId = req.params.id as string;

  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as any;
  if (!course) {
    res.status(404).json({ error: '课程不存在' });
    return;
  }

  const existing = db
    .prepare(
      "SELECT status FROM enrollments WHERE studentId = ? AND courseId = ? AND status IN ('enrolled','queuing','locked')"
    )
    .get(studentId, courseId) as { status: string } | undefined;

  if (existing) {
    if (existing.status === 'enrolled') {
      res.status(400).json({ error: '已选修该课程' });
      return;
    }
    if (existing.status === 'queuing') {
      res.status(400).json({ error: '已在排队中' });
      return;
    }
    if (existing.status === 'locked') {
      res.status(400).json({ error: '座位已锁定，请前往确认' });
      return;
    }
  }

  const { conflict, conflictCourses } = detectTimeConflict(studentId, courseId);
  if (conflict) {
    res.status(400).json({ error: '时间冲突', conflicts: conflictCourses });
    return;
  }

  const currentCredits = getStudentTotalCredits(studentId);
  if (currentCredits + course.credits > 25) {
    res.status(400).json({ error: '超学分上限' });
    return;
  }

  if (course.prerequisites) {
    try {
      const prereqs = JSON.parse(course.prerequisites) as string[];
      for (const pid of prereqs) {
        const passed = db
          .prepare(
            'SELECT isPassed FROM grades WHERE studentId = ? AND courseId = ? ORDER BY createdAt DESC LIMIT 1'
          )
          .get(studentId, pid) as { isPassed: number } | undefined;
        if (!passed || passed.isPassed !== 1) {
          const pc = db.prepare('SELECT name FROM courses WHERE id = ?').get(pid) as { name: string } | undefined;
          res.status(400).json({ error: `先修课${pc?.name || pid}未通过` });
          return;
        }
      }
    } catch {
      // ignore
    }
  }

  if (course.enrolled < course.maxStudents) {
    const tx = db.transaction(() => {
      db.prepare(
        'INSERT INTO enrollments (id, studentId, courseId, status, position, lockedUntil, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run('e_' + nanoid(10), studentId, courseId, 'enrolled', null, null, Date.now());

      db.prepare('UPDATE courses SET enrolled = enrolled + 1 WHERE id = ?').run(courseId);
    });
    tx();
    res.json({ ok: true, status: 'enrolled' });
  } else {
    const queuingCount = db
      .prepare("SELECT COUNT(*) as count FROM enrollments WHERE courseId = ? AND status = 'queuing'")
      .get(courseId) as { count: number };
    const position = queuingCount.count + 1;

    db.prepare(
      'INSERT INTO enrollments (id, studentId, courseId, status, position, lockedUntil, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run('e_' + nanoid(10), studentId, courseId, 'queuing', position, null, Date.now());

    res.json({ ok: true, status: 'queuing', position });
  }
});

const tryLockNextInQueue = (courseId: string) => {
  const next = db
    .prepare(
      "SELECT * FROM enrollments WHERE courseId = ? AND status = 'queuing' ORDER BY position ASC LIMIT 1"
    )
    .get(courseId) as any;
  if (!next) return;

  const lockedUntil = Date.now() + 15 * 60 * 1000;
  db.prepare(
    "UPDATE enrollments SET status = 'locked', lockedUntil = ?, position = NULL WHERE id = ?"
  ).run(lockedUntil, next.id);

  const course = db.prepare('SELECT name FROM courses WHERE id = ?').get(courseId) as { name: string };
  createWarning({
    type: 'course_selection',
    level: 'yellow',
    title: '座位已锁定',
    description: `课程「${course?.name || courseId}」的座位已为您锁定，请在15分钟内确认选课`,
    targetUser: next.studentId,
  });
};

router.post('/:id/drop', authenticate, requireRole('student'), (req: Request, res: Response) => {
  const studentId = req.user!.id;
  const courseId = req.params.id as string;

  const enrollment = db
    .prepare(
      "SELECT * FROM enrollments WHERE studentId = ? AND courseId = ? AND status IN ('enrolled','queuing','locked')"
    )
    .get(studentId, courseId) as any;

  if (!enrollment) {
    res.status(400).json({ error: '未选修该课程' });
    return;
  }

  const tx = db.transaction(() => {
    db.prepare("UPDATE enrollments SET status = 'dropped' WHERE id = ?").run(enrollment.id);

    if (enrollment.status === 'enrolled') {
      db.prepare('UPDATE courses SET enrolled = enrolled - 1 WHERE id = ?').run(courseId);
    }

    if (enrollment.status === 'queuing') {
      db.prepare(
        "UPDATE enrollments SET position = position - 1 WHERE courseId = ? AND status = 'queuing' AND position > ?"
      ).run(courseId, enrollment.position);
    }
  });
  tx();

  if (enrollment.status === 'enrolled') {
    tryLockNextInQueue(courseId);
  }

  res.json({ ok: true });
});

router.post('/:id/confirm', authenticate, requireRole('student'), (req: Request, res: Response) => {
  const studentId = req.user!.id;
  const courseId = req.params.id as string;
  const now = Date.now();

  const enrollment = db
    .prepare(
      "SELECT * FROM enrollments WHERE studentId = ? AND courseId = ? AND status IN ('locked', 'queuing')"
    )
    .get(studentId, courseId) as any;

  if (!enrollment) {
    res.status(400).json({ error: '无待确认的选课记录' });
    return;
  }

  if (enrollment.status !== 'locked') {
    res.status(400).json({ error: '座位未锁定' });
    return;
  }

  if (enrollment.lockedUntil < now) {
    db.prepare("UPDATE enrollments SET status = 'expired' WHERE id = ?").run(enrollment.id);
    tryLockNextInQueue(courseId);
    res.status(400).json({ error: '锁定已超时，请重新排队' });
    return;
  }

  const tx = db.transaction(() => {
    db.prepare(
      "UPDATE enrollments SET status = 'enrolled', lockedUntil = NULL WHERE id = ?"
    ).run(enrollment.id);
    db.prepare('UPDATE courses SET enrolled = enrolled + 1 WHERE id = ?').run(courseId);
  });
  tx();

  res.json({ ok: true, status: 'enrolled' });
});

router.get('/me/enrollments', authenticate, requireRole('student'), (req: Request, res: Response) => {
  const studentId = req.user!.id;
  const now = Date.now();

  const enrollments = db
    .prepare(
      "SELECT * FROM enrollments WHERE studentId = ? AND status IN ('enrolled','queuing','locked') ORDER BY createdAt DESC"
    )
    .all(studentId) as any[];

  const result = enrollments.map((e) => {
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(e.courseId) as any;
    const timeSlots = course ? getCourseTimeSlots(course.id) : [];

    const lockedRemaining =
      e.status === 'locked' && e.lockedUntil ? Math.max(0, Math.ceil((e.lockedUntil - now) / 1000)) : null;

    const { conflictCourses } = detectTimeConflict(studentId, e.courseId);

    let position = null;
    if (e.status === 'queuing') {
      const queuingCount = db
        .prepare("SELECT COUNT(*) as count FROM enrollments WHERE courseId = ? AND status = 'queuing'")
        .get(e.courseId) as { count: number };
      position = {
        current: e.position,
        total: queuingCount.count,
      };
    }

    return {
      enrollmentId: e.id,
      status: e.status,
      position,
      lockedRemaining,
      createdAt: e.createdAt,
      course: course
        ? {
            id: course.id,
            name: course.name,
            teacher: course.teacher,
            department: course.department,
            credits: course.credits,
            category: course.category,
            heat: course.heat,
            description: course.description,
            maxStudents: course.maxStudents,
            enrolled: course.enrolled,
            timeSlots,
          }
        : null,
      conflicts: conflictCourses,
    };
  });

  res.json(result);
});

router.post('/cleanup-locks', (_req: Request, res: Response) => {
  const now = Date.now();
  const expired = db
    .prepare("SELECT * FROM enrollments WHERE status = 'locked' AND lockedUntil < ?")
    .all(now) as any[];

  const expiredIds = expired.map((e) => e.id);
  const courseIds: string[] = [];
  for (const e of expired) {
    if (!courseIds.includes(e.courseId)) {
      courseIds.push(e.courseId);
    }
  }

  if (expiredIds.length > 0) {
    const placeholders = expiredIds.map(() => '?').join(',');
    db.prepare(`UPDATE enrollments SET status = 'expired' WHERE id IN (${placeholders})`).run(...expiredIds);
  }

  for (const cid of courseIds) {
    tryLockNextInQueue(cid);
  }

  res.json({ ok: true, cleaned: expiredIds.length });
});

export default router;
