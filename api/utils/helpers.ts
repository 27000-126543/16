import db from '../db';

export const nanoid = (len = 8): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
};

export const createWarning = (data: {
  type: string;
  level: 'blue' | 'yellow' | 'red';
  title: string;
  description: string;
  targetUser: string;
}) => {
  db.prepare(
    'INSERT INTO warnings (id, type, level, title, description, targetUser, createdAt, isRead) VALUES (?, ?, ?, ?, ?, ?, ?, 0)'
  ).run(
    'w_' + nanoid(10),
    data.type,
    data.level,
    data.title,
    data.description,
    data.targetUser,
    Date.now()
  );
};

export const calculateGPA = (grades: { score: number; credit: number }[]): number => {
  if (grades.length === 0) return 0;
  let totalGP = 0;
  let totalCredits = 0;
  for (const g of grades) {
    const gp = scoreToGP(g.score);
    totalGP += gp * g.credit;
    totalCredits += g.credit;
  }
  return totalCredits > 0 ? Math.round((totalGP / totalCredits) * 100) / 100 : 0;
};

export const scoreToGP = (score: number): number => {
  if (score >= 90) return 4.0;
  if (score >= 85) return 3.7;
  if (score >= 80) return 3.3;
  if (score >= 75) return 3.0;
  if (score >= 70) return 2.7;
  if (score >= 65) return 2.3;
  if (score >= 60) return 2.0;
  return 0;
};

export const detectTimeConflict = (
  studentId: string,
  courseId: string
): { conflict: boolean; conflictCourses: string[] } => {
  const targetTimes = db
    .prepare('SELECT day, start, end FROM course_times WHERE courseId = ?')
    .all(courseId) as { day: string; start: string; end: string }[];

  const enrolled = db
    .prepare(
      "SELECT e.courseId FROM enrollments e WHERE e.studentId = ? AND e.status IN ('enrolled','locked')"
    )
    .all(studentId) as { courseId: string }[];

  const conflicts: string[] = [];
  for (const ec of enrolled) {
    if (ec.courseId === courseId) continue;
    const ecTimes = db
      .prepare('SELECT day, start, end FROM course_times WHERE courseId = ?')
      .all(ec.courseId) as { day: string; start: string; end: string }[];
    for (const t1 of targetTimes) {
      for (const t2 of ecTimes) {
        if (t1.day === t2.day && !(t1.end <= t2.start || t1.start >= t2.end)) {
          const c = db.prepare('SELECT name FROM courses WHERE id = ?').get(ec.courseId) as {
            name: string;
          } | undefined;
          if (c && !conflicts.includes(c.name)) conflicts.push(c.name);
        }
      }
    }
  }
  return { conflict: conflicts.length > 0, conflictCourses: conflicts };
};

export const getStudentTotalCredits = (studentId: string): number => {
  const rows = db
    .prepare(
      `SELECT c.credits FROM enrollments e 
       JOIN courses c ON e.courseId = c.id 
       WHERE e.studentId = ? AND e.status IN ('enrolled','locked')`
    )
    .all(studentId) as { credits: number }[];
  return rows.reduce((s, r) => s + r.credits, 0);
};
