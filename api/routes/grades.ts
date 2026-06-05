import { Router } from 'express';
import db from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import { nanoid, calculateGPA, scoreToGP, createWarning } from '../utils/helpers';

const router = Router();

interface GradeRow {
  id: string;
  studentId: string;
  courseId: string;
  courseName: string;
  score: number;
  gradePoint: number;
  credit: number;
  semester: string;
  isPassed: number;
}

interface UserRow {
  id: string;
  name: string;
  role: string;
  department: string;
  major: string;
  grade: string;
  classId: string;
  studentId: string;
}

const CATEGORY_MAP: Record<string, keyof AbilityRadar> = {
  '专业必修': 'professional',
  '专业': 'professional',
  '通识': 'general',
  '通识教育': 'general',
  '体育': 'sports',
  '实践': 'practice',
  '实习': 'practice',
  '创新': 'innovation',
  '创新创业': 'innovation',
};

interface AbilityRadar {
  professional: number;
  general: number;
  sports: number;
  practice: number;
  innovation: number;
}

const computeStudentStats = (studentId: string) => {
  const grades = db
    .prepare('SELECT * FROM grades WHERE studentId = ?')
    .all(studentId) as GradeRow[];

  const passedGrades = grades.filter((g) => g.isPassed === 1);
  const gpa = calculateGPA(passedGrades.map((g) => ({ score: g.score, credit: g.credit })));
  const earnedCredits = passedGrades.reduce((s, g) => s + g.credit, 0);
  const totalCredits = grades.reduce((s, g) => s + g.credit, 0);
  const failedCourses = grades.filter((g) => g.score < 60).length;

  const student = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(studentId) as UserRow | undefined;

  let majorRank = 0;
  let totalStudents = 0;

  if (student && student.grade && student.major) {
    const sameMajorStudents = db
      .prepare(
        "SELECT id FROM users WHERE role = 'student' AND grade = ? AND major = ?"
      )
      .all(student.grade, student.major) as { id: string }[];

    totalStudents = sameMajorStudents.length;

    const studentGPAs: { id: string; gpa: number }[] = [];
    for (const s of sameMajorStudents) {
      const sGrades = db
        .prepare('SELECT * FROM grades WHERE studentId = ?')
        .all(s.id) as GradeRow[];
      const sPassed = sGrades.filter((g) => g.isPassed === 1);
      const sGpa = calculateGPA(sPassed.map((g) => ({ score: g.score, credit: g.credit })));
      studentGPAs.push({ id: s.id, gpa: sGpa });
    }

    studentGPAs.sort((a, b) => b.gpa - a.gpa);
    majorRank = studentGPAs.findIndex((s) => s.id === studentId) + 1;
  }

  const warningLevel: 'none' | 'blue' | 'yellow' | 'red' =
    failedCourses >= 2 ? 'red' : failedCourses === 1 ? 'blue' : 'none';

  return {
    gpa,
    earnedCredits,
    totalCredits,
    failedCourses,
    majorRank,
    totalStudents,
    warningLevel,
  };
};

const computeAbilityRadar = (studentId: string): AbilityRadar => {
  const grades = db
    .prepare(
      `SELECT g.score, c.category 
       FROM grades g 
       LEFT JOIN courses c ON g.courseId = c.id 
       WHERE g.studentId = ?`
    )
    .all(studentId) as { score: number; category?: string }[];

  const categoryScores: Record<keyof AbilityRadar, number[]> = {
    professional: [],
    general: [],
    sports: [],
    practice: [],
    innovation: [],
  };

  for (const g of grades) {
    if (g.category) {
      const key = CATEGORY_MAP[g.category];
      if (key) {
        categoryScores[key].push(g.score);
      }
    }
  }

  const avg = (arr: number[]): number => {
    if (arr.length === 0) return 0;
    return Math.round((arr.reduce((s, v) => s + v, 0) / arr.length) * 10) / 10;
  };

  return {
    professional: avg(categoryScores.professional),
    general: avg(categoryScores.general),
    sports: avg(categoryScores.sports),
    practice: avg(categoryScores.practice),
    innovation: avg(categoryScores.innovation),
  };
};

const computeAndWarn = (studentId: string) => {
  const grades = db
    .prepare('SELECT * FROM grades WHERE studentId = ?')
    .all(studentId) as GradeRow[];

  const failed = grades.filter((g) => g.score < 60).length;
  const student = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(studentId) as UserRow | undefined;

  if (failed >= 2 && student) {
    createWarning({
      type: 'academic',
      level: 'red',
      title: '学业预警',
      description: `本学期挂科${failed}门，请注意`,
      targetUser: studentId,
    });

    const counselors = db
      .prepare(
        "SELECT * FROM users WHERE role = 'counselor' AND department = ?"
      )
      .all(student.department) as UserRow[];

    for (const counselor of counselors) {
      createWarning({
        type: 'academic',
        level: 'yellow',
        title: '学生挂科预警',
        description: `学生${student.name}挂科${failed}门，请关注`,
        targetUser: counselor.id,
      });
    }
  } else if (failed === 1) {
    createWarning({
      type: 'academic',
      level: 'blue',
      title: '学业提醒',
      description: '本学期有1门课程挂科，请及时补考',
      targetUser: studentId,
    });
  }

  const stats = computeStudentStats(studentId);
  return stats;
};

router.post(
  '/',
  authenticate,
  requireRole('department', 'academic'),
  (req, res) => {
    const { studentId, courseId, courseName, score, credit, semester } = req.body;

    if (!studentId || !courseId || !courseName || score === undefined || !credit || !semester) {
      res.status(400).json({ error: '缺少必要参数' });
      return;
    }

    const gradePoint = scoreToGP(score);
    const isPassed = score >= 60 ? 1 : 0;
    const id = 'g_' + nanoid(10);

    db.prepare(
      `INSERT INTO grades (id, studentId, courseId, courseName, score, gradePoint, credit, semester, isPassed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, studentId, courseId, courseName, score, gradePoint, credit, semester, isPassed);

    computeAndWarn(studentId);

    const newGrade = db.prepare('SELECT * FROM grades WHERE id = ?').get(id) as GradeRow;
    const { isPassed: _ip, ...rest } = newGrade;

    res.json({
      ...rest,
      isPassed: newGrade.isPassed === 1,
    });
  }
);

router.get('/me', authenticate, requireRole('student'), (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const studentId = req.user.id;
  const grades = db
    .prepare('SELECT * FROM grades WHERE studentId = ? ORDER BY semester DESC')
    .all(studentId) as GradeRow[];

  interface GradeWithBool extends Omit<GradeRow, 'isPassed'> {
    isPassed: boolean;
  }
  const grouped: Record<string, GradeWithBool[]> = {};
  for (const g of grades) {
    if (!grouped[g.semester]) grouped[g.semester] = [];
    const { isPassed: _ip, ...rest } = g;
    grouped[g.semester].push({ ...rest, isPassed: g.isPassed === 1 });
  }

  const stats = computeStudentStats(studentId);

  res.json({
    grades: grouped,
    stats: {
      totalGPA: stats.gpa,
      earnedCredits: stats.earnedCredits,
      totalCredits: stats.totalCredits,
      failedCourses: stats.failedCourses,
    },
  });
});

router.get('/stats/:studentId', authenticate, (req, res) => {
  const studentIdRaw = req.params.studentId;
  const studentId = Array.isArray(studentIdRaw) ? studentIdRaw[0] : studentIdRaw;

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as
    | UserRow
    | undefined;
  if (!user) {
    res.status(404).json({ error: '学生不存在' });
    return;
  }

  const stats = computeStudentStats(studentId);
  const abilityRadar = computeAbilityRadar(studentId);

  res.json({
    gpa: stats.gpa,
    majorRank: stats.majorRank,
    totalStudents: stats.totalStudents,
    failedCourses: stats.failedCourses,
    abilityRadar,
    warningLevel: stats.warningLevel,
  });
});

router.get(
  '/class/:classId',
  authenticate,
  requireRole('counselor', 'department', 'academic'),
  (req, res) => {
    const classIdRaw = req.params.classId;
    const classId = Array.isArray(classIdRaw) ? classIdRaw[0] : classIdRaw;
    const sortByRaw = req.query.sortBy;
    const orderRaw = req.query.order;
    const sortBy = (Array.isArray(sortByRaw) ? sortByRaw[0] : sortByRaw) ?? 'gpa';
    const order = (Array.isArray(orderRaw) ? orderRaw[0] : orderRaw) ?? 'desc';

    const students = db
      .prepare("SELECT * FROM users WHERE role = 'student' AND classId = ?")
      .all(classId) as UserRow[];

    const result = [];
    for (const s of students) {
      const stats = computeStudentStats(s.id);
      result.push({
        studentId: s.id,
        studentNo: s.studentId,
        name: s.name,
        gpa: stats.gpa,
        majorRank: stats.majorRank,
        failedCourses: stats.failedCourses,
        warningLevel: stats.warningLevel,
      });
    }

    const sortKey = sortBy as string;
    const sortOrder = order === 'asc' ? 1 : -1;
    result.sort((a, b) => {
      const va = (a as Record<string, unknown>)[sortKey] as number | string;
      const vb = (b as Record<string, unknown>)[sortKey] as number | string;
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * sortOrder;
      }
      return String(va).localeCompare(String(vb)) * sortOrder;
    });

    res.json(result);
  }
);

router.get(
  '/warnings',
  authenticate,
  requireRole('counselor', 'department', 'academic'),
  (req, res) => {
    const students = db
      .prepare("SELECT * FROM users WHERE role = 'student'")
      .all() as UserRow[];

    const result = [];
    for (const s of students) {
      const stats = computeStudentStats(s.id);
      if (stats.failedCourses >= 1) {
        result.push({
          studentId: s.id,
          studentNo: s.studentId,
          name: s.name,
          classId: s.classId,
          failedCourses: stats.failedCourses,
          warningLevel: stats.warningLevel,
          gpa: stats.gpa,
        });
      }
    }

    res.json(result);
  }
);

export default router;
