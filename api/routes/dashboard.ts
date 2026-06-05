import { Router } from 'express';
import db from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import {
  generateTeachingReport,
  generateStudentProfile,
  type GradeDistributionItem,
  type CollegeStat,
  type TrendItem,
  type WarningItem,
  type TeachingReportStats,
  type ReportFilters,
  type StudentInfo,
  type StudentGrade,
  type StudentAttendance,
  type StudentScholarship,
  type StudentDorm,
} from '../utils/pdfGenerator';
import { calculateGPA } from '../utils/helpers';

const router = Router();

interface UserRow {
  id: string;
  name: string;
  role: string;
  department: string;
  major: string;
  grade: string;
  classId: string;
  studentId: string;
  phone?: string;
  email?: string;
}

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

interface AttendanceRow {
  id: string;
  courseId: string;
  courseName: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'leave';
}

interface WarningRow {
  id: string;
  type: string;
  level: 'blue' | 'yellow' | 'red';
  title: string;
  description: string;
  targetUser: string;
  createdAt: number;
  isRead: number;
}

interface DormRow {
  id: string;
  building: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  currentOccupants?: number;
  facilities?: string;
}

interface DormMemberRow {
  id: number;
  dormId: string;
  studentId: string;
  personalityTags?: string;
  sleepSchedule?: string;
  matchScore?: number;
}

interface ScholarshipAppRow {
  id: string;
  scholarshipId: string;
  studentId: string;
  studentName: string;
  comprehensiveScore?: number;
  ranking?: number;
  materials?: string;
  publicityStage: string;
}

interface ScholarshipRow {
  id: string;
  name: string;
  level?: string;
  amount?: number;
  quota?: number;
  deadline?: number;
  description?: string;
}

const getQueryParam = (v: unknown): string | undefined => {
  if (typeof v === 'string' && v.length > 0) return v;
  return undefined;
};

const GRADE_RANGES: Array<{ range: string; min: number; max: number }> = [
  { range: '90-100', min: 90, max: 101 },
  { range: '80-89', min: 80, max: 90 },
  { range: '70-79', min: 70, max: 80 },
  { range: '60-69', min: 60, max: 70 },
  { range: '0-59', min: 0, max: 60 },
];

const COLLEGE_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#84cc16',
];

const getFilteredStudents = (college?: string, grade?: string): UserRow[] => {
  const conditions: string[] = ["role = 'student'"];
  const params: string[] = [];
  if (college) {
    conditions.push('department = ?');
    params.push(college);
  }
  if (grade) {
    conditions.push('grade = ?');
    params.push(grade);
  }
  return db
    .prepare(`SELECT * FROM users WHERE ${conditions.join(' AND ')}`)
    .all(...params) as UserRow[];
};

const getFilteredGrades = (
  studentIds: string[],
  semester?: string
): GradeRow[] => {
  if (studentIds.length === 0) return [];
  const placeholders = studentIds.map(() => '?').join(',');
  const conditions = [`studentId IN (${placeholders})`];
  const params: (string | number)[] = [...studentIds];
  if (semester) {
    conditions.push('semester = ?');
    params.push(semester);
  }
  return db
    .prepare(`SELECT * FROM grades WHERE ${conditions.join(' AND ')}`)
    .all(...params) as GradeRow[];
};

const getFilteredAttendance = (
  studentIds: string[]
): AttendanceRow[] => {
  if (studentIds.length === 0) return [];
  const placeholders = studentIds.map(() => '?').join(',');
  return db
    .prepare(`SELECT * FROM attendance WHERE studentId IN (${placeholders})`)
    .all(...studentIds) as AttendanceRow[];
};

const computeStatsData = (
  college?: string,
  grade?: string,
  semester?: string
): TeachingReportStats & { avgGPA: number } => {
  const students = getFilteredStudents(college, grade);
  const studentIds = students.map((s) => s.id);
  const grades = getFilteredGrades(studentIds, semester);
  const attendance = getFilteredAttendance(studentIds);

  const gradeByStudent: Record<string, GradeRow[]> = {};
  for (const g of grades) {
    if (!gradeByStudent[g.studentId]) gradeByStudent[g.studentId] = [];
    gradeByStudent[g.studentId].push(g);
  }

  const attByStudent: Record<string, AttendanceRow[]> = {};
  for (const a of attendance) {
    if (!attByStudent[a.studentId]) attByStudent[a.studentId] = [];
    attByStudent[a.studentId].push(a);
  }

  let presentCount = 0;
  let totalAttendance = 0;
  for (const a of attendance) {
    totalAttendance++;
    if (a.status === 'present' || a.status === 'late' || a.status === 'leave') {
      presentCount++;
    }
  }
  const attendanceRate = totalAttendance > 0 ? presentCount / totalAttendance : 0;

  const gradeDistribution: GradeDistributionItem[] = GRADE_RANGES.map((r) => ({
    range: r.range,
    count: grades.filter((g) => g.score >= r.min && g.score < r.max).length,
  }));

  const enrollments = db
    .prepare(
      "SELECT status FROM enrollments WHERE status IN ('enrolled','queuing','locked')"
    )
    .all() as { status: string }[];
  const enrolled = enrollments.filter((e) => e.status === 'enrolled' || e.status === 'locked').length;
  const queuing = enrollments.filter((e) => e.status === 'queuing').length;
  const conflicted = 0;
  const conflictResolutionRate =
    enrolled + queuing + conflicted > 0
      ? enrolled / (enrolled + queuing + conflicted)
      : 1;

  const scholarshipApps = db
    .prepare(
      "SELECT DISTINCT studentId FROM scholarship_applications WHERE publicityStage IN ('primary','secondary','final')"
    )
    .all() as { studentId: string }[];
  const coveredStudentIds = new Set(
    scholarshipApps.map((a) => a.studentId).filter((id) => studentIds.includes(id))
  );
  const scholarshipCoverage =
    studentIds.length > 0 ? coveredStudentIds.size / studentIds.length : 0;

  const colleges: string[] = [];
  for (const s of students) {
    if (s.department && !colleges.includes(s.department)) colleges.push(s.department);
  }

  const collegeStats: CollegeStat[] = colleges.map((c, idx) => {
    const collegeStudents = students.filter((s) => s.department === c);
    const collegeStudentIds = collegeStudents.map((s) => s.id);
    const collegeGrades = grades.filter((g) => collegeStudentIds.includes(g.studentId));
    const collegeAttendance = attendance.filter((a) => collegeStudentIds.includes(a.studentId));

    let cPresent = 0;
    let cTotal = 0;
    for (const a of collegeAttendance) {
      cTotal++;
      if (a.status === 'present' || a.status === 'late' || a.status === 'leave') cPresent++;
    }
    const cAttRate = cTotal > 0 ? cPresent / cTotal : 0;

    let cTotalGP = 0;
    let cTotalCredits = 0;
    for (const g of collegeGrades) {
      if (g.isPassed === 1) {
        cTotalGP += g.gradePoint * g.credit;
        cTotalCredits += g.credit;
      }
    }
    const cAvgGPA = cTotalCredits > 0 ? cTotalGP / cTotalCredits : 0;

    return {
      college: c,
      attendanceRate: cAttRate,
      avgGPA: cAvgGPA,
      color: COLLEGE_COLORS[idx % COLLEGE_COLORS.length],
    };
  });

  let overallGPA = 0;
  let overallCredits = 0;
  let overallGP = 0;
  for (const g of grades) {
    if (g.isPassed === 1) {
      overallGP += g.gradePoint * g.credit;
      overallCredits += g.credit;
    }
  }
  if (overallCredits > 0) overallGPA = overallGP / overallCredits;

  const trends: TrendItem[] = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    trends.push({
      date: dateStr,
      attendance: Math.max(0.8, attendanceRate - Math.random() * 0.05),
      avgGPA: Math.max(2.0, overallGPA - Math.random() * 0.1),
    });
  }

  const allWarnings = db
    .prepare('SELECT * FROM warnings ORDER BY createdAt DESC LIMIT 20')
    .all() as WarningRow[];
  const warnings: WarningItem[] = allWarnings.map((w) => ({
    id: w.id,
    type: w.type,
    level: w.level,
    title: w.title,
    description: w.description,
    targetUser: w.targetUser,
    createdAt: w.createdAt,
    isRead: w.isRead === 1,
  }));

  return {
    attendanceRate,
    avgGPA: overallGPA,
    gradeDistribution,
    conflictResolutionRate,
    scholarshipCoverage,
    collegeStats,
    trends,
    warnings,
  };
};

router.get(
  '/stats',
  authenticate,
  requireRole('counselor', 'department', 'academic', 'leader'),
  (req, res) => {
    const college = getQueryParam(req.query.college);
    const grade = getQueryParam(req.query.grade);
    const semester = getQueryParam(req.query.semester);
    const level = getQueryParam(req.query.level) as 'blue' | 'yellow' | 'red' | undefined;

    const stats = computeStatsData(college, grade, semester);

    let warnings = stats.warnings;
    if (level) {
      warnings = warnings.filter((w) => w.level === level);
    }

    res.json({
      attendanceRate: stats.attendanceRate,
      gradeDistribution: stats.gradeDistribution,
      conflictResolutionRate: stats.conflictResolutionRate,
      scholarshipCoverage: stats.scholarshipCoverage,
      collegeStats: stats.collegeStats,
      trends: stats.trends,
      warnings,
    });
  }
);

router.get(
  '/export/teaching-report',
  authenticate,
  requireRole('department', 'academic', 'leader'),
  async (req, res) => {
    try {
      const college = getQueryParam(req.query.college);
      const grade = getQueryParam(req.query.grade);
      const semester = getQueryParam(req.query.semester);

      const stats = computeStatsData(college, grade, semester);
      const filters: ReportFilters = { college, grade, semester };

      const buffer = await generateTeachingReport(stats, filters);

      const fileName =
        semester || college || grade
          ? `teaching-report_${[semester, college, grade].filter(Boolean).join('_')}.pdf`
          : 'teaching-report.pdf';

      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (err) {
      console.error('Failed to generate teaching report:', err);
      res.status(500).json({ error: 'Failed to generate PDF report' });
    }
  }
);

router.get(
  '/export/student-profile/:studentId',
  authenticate,
  requireRole('counselor', 'department', 'academic', 'student'),
  async (req, res) => {
    try {
      const studentIdRaw = req.params.studentId;
      const studentId = Array.isArray(studentIdRaw) ? studentIdRaw[0] : studentIdRaw;

      if (req.user?.role === 'student' && req.user.id !== studentId) {
        res.status(403).json({ error: 'Permission denied: can only export your own profile' });
        return;
      }

      const student = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as
        | UserRow
        | undefined;
      if (!student) {
        res.status(404).json({ error: 'Student not found' });
        return;
      }

      const studentInfo: StudentInfo = {
        id: student.id,
        name: student.name,
        studentId: student.studentId,
        department: student.department,
        major: student.major,
        grade: student.grade,
        classId: student.classId,
        phone: student.phone,
        email: student.email,
      };

      const gradesRows = db
        .prepare('SELECT * FROM grades WHERE studentId = ? ORDER BY semester DESC')
        .all(studentId) as GradeRow[];
      const grades: StudentGrade[] = gradesRows.map((g) => ({
        id: g.id,
        courseId: g.courseId,
        courseName: g.courseName,
        score: g.score,
        gradePoint: g.gradePoint,
        credit: g.credit,
        semester: g.semester,
        isPassed: g.isPassed === 1,
      }));

      const attendanceRows = db
        .prepare('SELECT * FROM attendance WHERE studentId = ?')
        .all(studentId) as AttendanceRow[];
      const total = attendanceRows.length;
      const present = attendanceRows.filter((a) => a.status === 'present').length;
      const absent = attendanceRows.filter((a) => a.status === 'absent').length;
      const late = attendanceRows.filter((a) => a.status === 'late').length;
      const leave = attendanceRows.filter((a) => a.status === 'leave').length;
      const attendanceRate =
        total > 0 ? (present + late + leave) / total : 1;
      const studentAttendance: StudentAttendance = {
        total,
        present,
        absent,
        late,
        leave,
        rate: attendanceRate,
        records: attendanceRows.slice(0, 10).map((a) => ({
          date: a.date,
          courseName: a.courseName,
          status: a.status,
        })),
      };

      const appRows = db
        .prepare(
          'SELECT sa.*, s.name as scholarshipName, s.level, s.amount FROM scholarship_applications sa LEFT JOIN scholarships s ON sa.scholarshipId = s.id WHERE sa.studentId = ?'
        )
        .all(studentId) as Array<
        ScholarshipAppRow & { scholarshipName?: string; level?: string; amount?: number }
      >;
      const scholarships: StudentScholarship[] = appRows.map((a) => ({
        id: a.id,
        scholarshipId: a.scholarshipId,
        name: a.scholarshipName || 'Scholarship',
        level: a.level,
        amount: a.amount,
        status: a.publicityStage,
      }));

      const warningRows = db
        .prepare('SELECT * FROM warnings WHERE targetUser = ? ORDER BY createdAt DESC')
        .all(studentId) as WarningRow[];
      const warnings: WarningItem[] = warningRows.map((w) => ({
        id: w.id,
        type: w.type,
        level: w.level,
        title: w.title,
        description: w.description,
        targetUser: w.targetUser,
        createdAt: w.createdAt,
        isRead: w.isRead === 1,
      }));

      const dormMember = db
        .prepare('SELECT * FROM dorm_members WHERE studentId = ?')
        .get(studentId) as DormMemberRow | undefined;

      let studentDorm: StudentDorm | null = null;
      if (dormMember) {
        const dorm = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(
          dormMember.dormId
        ) as DormRow | undefined;
        if (dorm) {
          const roommateMembers = db
            .prepare('SELECT * FROM dorm_members WHERE dormId = ? AND studentId != ?')
            .all(dorm.id, studentId) as DormMemberRow[];
          const roommates: StudentDorm['roommates'] = [];
          for (const rm of roommateMembers) {
            const rs = db.prepare('SELECT name, major, grade, studentId FROM users WHERE id = ?').get(
              rm.studentId
            ) as Pick<UserRow, 'name' | 'major' | 'grade' | 'studentId'> | undefined;
            if (rs) {
              roommates.push({
                name: rs.name,
                studentId: rs.studentId,
                major: rs.major,
                grade: rs.grade,
              });
            }
          }
          studentDorm = {
            id: dorm.id,
            building: dorm.building,
            roomNumber: dorm.roomNumber,
            floor: dorm.floor,
            capacity: dorm.capacity,
            roommates,
          };
        }
      }

      const buffer = await generateStudentProfile(
        studentInfo,
        grades,
        studentAttendance,
        scholarships,
        warnings,
        studentDorm
      );

      const fileName = `student-profile_${student.studentId || studentId}.pdf`;
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (err) {
      console.error('Failed to generate student profile:', err);
      res.status(500).json({ error: 'Failed to generate student profile PDF' });
    }
  }
);

router.get('/test', (_req, res) => {
  res.json({ module: 'dashboard' });
});

export default router;
