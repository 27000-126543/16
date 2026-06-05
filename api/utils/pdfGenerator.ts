import PDFDocument from 'pdfkit';
import { Writable } from 'stream';

const BRAND_BLUE = '#1e3a5f';
const TECH_CYAN = '#00bcd4';
const DARK_GRAY = '#333333';
const LIGHT_GRAY = '#888888';
const TABLE_BORDER = '#cccccc';

export interface GradeDistributionItem {
  range: string;
  count: number;
}

export interface CollegeStat {
  college: string;
  attendanceRate: number;
  avgGPA: number;
  color?: string;
}

export interface TrendItem {
  date: string;
  attendance: number;
  avgGPA: number;
}

export interface WarningItem {
  id?: string;
  type?: string;
  level: 'blue' | 'yellow' | 'red';
  title: string;
  description: string;
  targetUser?: string;
  createdAt?: number;
  isRead?: boolean;
}

export interface TeachingReportStats {
  attendanceRate: number;
  avgGPA?: number;
  gradeDistribution: GradeDistributionItem[];
  conflictResolutionRate: number;
  scholarshipCoverage: number;
  collegeStats: CollegeStat[];
  trends: TrendItem[];
  warnings: WarningItem[];
}

export interface ReportFilters {
  college?: string;
  grade?: string;
  semester?: string;
}

export interface StudentInfo {
  id: string;
  name: string;
  studentId: string;
  department: string;
  major: string;
  grade: string;
  classId?: string;
  phone?: string;
  email?: string;
}

export interface StudentGrade {
  id?: string;
  courseId?: string;
  courseName: string;
  score: number;
  gradePoint: number;
  credit: number;
  semester: string;
  isPassed: boolean | number;
}

export interface StudentAttendance {
  total: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  rate: number;
  records?: Array<{
    date: string;
    courseName: string;
    status: string;
  }>;
}

export interface StudentScholarship {
  id?: string;
  scholarshipId?: string;
  name: string;
  level?: string;
  amount?: number;
  applyDate?: string;
  status?: string;
}

export interface StudentDorm {
  id?: string;
  building: string;
  roomNumber: string;
  floor?: number;
  capacity?: number;
  roommates?: Array<{
    name: string;
    studentId?: string;
    major?: string;
    grade?: string;
  }>;
}

const streamToBuffer = (doc: PDFKit.PDFDocument): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const chunks: any[] = [];
    const stream = new Writable({
      write(chunk, _, cb) {
        chunks.push(chunk);
        cb();
      },
    });
    stream.on('finish', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
    doc.pipe(stream);
    doc.end();
  });
};

const applyChineseFont = (doc: PDFKit.PDFDocument) => {
  doc.font('Helvetica');
};

const formatDate = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatPercent = (n: number): string => {
  return `${(n * 100).toFixed(1)}%`;
};

export const generateTeachingReport = (
  stats: TeachingReportStats,
  filters: ReportFilters
): Promise<Buffer> => {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  applyChineseFont(doc);

  const pageWidth = doc.page.width - 100;

  doc.rect(0, 0, doc.page.width, 180).fill(BRAND_BLUE);
  doc.fillColor('white').fontSize(28).text('XX University', 50, 60, { align: 'center' });
  doc.fontSize(18).text('Teaching Quality Analysis Report', 50, 105, { align: 'center' });
  const filterParts = [];
  if (filters.semester) filterParts.push(`Semester: ${filters.semester}`);
  if (filters.college) filterParts.push(`College: ${filters.college}`);
  if (filters.grade) filterParts.push(`Grade: ${filters.grade}`);
  if (filterParts.length > 0) {
    doc.fontSize(12).text(filterParts.join('  |  '), 50, 140, { align: 'center' });
  }
  doc.fontSize(10).text(`Generated: ${formatDate(Date.now())}`, 50, 165, { align: 'center' });

  doc.fillColor(DARK_GRAY).fontSize(10);
  doc.addPage();

  doc.fillColor(BRAND_BLUE).fontSize(20).text('1. Overall Overview', { underline: true });
  doc.moveDown(1.5);

  const metrics = [
    { label: 'Attendance Rate', value: formatPercent(stats.attendanceRate), color: TECH_CYAN },
    { label: 'Average GPA', value: (stats.avgGPA ?? 0).toFixed(2), color: BRAND_BLUE },
    { label: 'Conflict Resolution', value: formatPercent(stats.conflictResolutionRate), color: TECH_CYAN },
    { label: 'Scholarship Coverage', value: formatPercent(stats.scholarshipCoverage), color: BRAND_BLUE },
  ];

  const metricWidth = pageWidth / 4;
  metrics.forEach((m, i) => {
    const x = 50 + i * metricWidth;
    doc.fillColor(m.color).fontSize(28).text(m.value, x, doc.y, { width: metricWidth, align: 'center' });
    doc.fillColor(LIGHT_GRAY).fontSize(10).text(m.label, x, doc.y + 5, { width: metricWidth, align: 'center' });
  });

  doc.moveDown(4);

  doc.fillColor(BRAND_BLUE).fontSize(20).text('2. College Comparison', { underline: true });
  doc.moveDown(1);

  if (stats.collegeStats.length > 0) {
    const colWidths = [pageWidth * 0.35, pageWidth * 0.25, pageWidth * 0.25, pageWidth * 0.15];
    const headers = ['College', 'Attendance Rate', 'Average GPA', 'Rank'];
    let startX = 50;
    let y = doc.y;

    doc.fillColor(BRAND_BLUE).fontSize(11);
    headers.forEach((h, i) => {
      doc.text(h, startX + 5, y + 5, { width: colWidths[i] - 10 });
      startX += colWidths[i];
    });

    doc.rect(50, y, pageWidth, 25).stroke(TABLE_BORDER);
    let prevX = 50;
    colWidths.forEach((w) => {
      prevX += w;
      doc.moveTo(prevX, y).lineTo(prevX, y + 25).stroke(TABLE_BORDER);
    });
    y += 25;

    const sorted = [...stats.collegeStats].sort((a, b) => b.avgGPA - a.avgGPA);
    sorted.forEach((row, idx) => {
      startX = 50;
      const cells = [
        row.college,
        formatPercent(row.attendanceRate),
        row.avgGPA.toFixed(2),
        String(idx + 1),
      ];
      doc.fillColor(DARK_GRAY).fontSize(10);
      cells.forEach((c, i) => {
        doc.text(c, startX + 5, y + 5, { width: colWidths[i] - 10 });
        startX += colWidths[i];
      });
      doc.rect(50, y, pageWidth, 22).stroke(TABLE_BORDER);
      prevX = 50;
      colWidths.forEach((w) => {
        prevX += w;
        doc.moveTo(prevX, y).lineTo(prevX, y + 22).stroke(TABLE_BORDER);
      });
      y += 22;
      if (y > doc.page.height - 80) {
        doc.addPage();
        y = 60;
      }
    });
    doc.y = y + 10;
  } else {
    doc.fillColor(LIGHT_GRAY).fontSize(11).text('No college data available.');
  }

  doc.moveDown(1);

  doc.fillColor(BRAND_BLUE).fontSize(20).text('3. Grade Distribution', { underline: true });
  doc.moveDown(1);

  if (stats.gradeDistribution.length > 0) {
    const total = stats.gradeDistribution.reduce((s, g) => s + g.count, 0);
    const barMaxWidth = pageWidth * 0.6;
    stats.gradeDistribution.forEach((g) => {
      const pct = total > 0 ? g.count / total : 0;
      const barW = pct * barMaxWidth;
      doc.fillColor(DARK_GRAY).fontSize(11).text(`${g.range}: ${g.count}`, 50, doc.y + 2);
      doc.fillColor(TECH_CYAN).rect(50 + 120, doc.y, Math.max(barW, 2), 14).fill();
      doc.fillColor(LIGHT_GRAY).fontSize(9).text(formatPercent(pct), 50 + 120 + barW + 8, doc.y + 3);
      doc.moveDown(1.2);
    });
  } else {
    doc.fillColor(LIGHT_GRAY).fontSize(11).text('No grade distribution data available.');
  }

  doc.moveDown(1);

  doc.fillColor(BRAND_BLUE).fontSize(20).text('4. Warning Summary', { underline: true });
  doc.moveDown(1);

  const warnCounts: Record<string, number> = { red: 0, yellow: 0, blue: 0 };
  stats.warnings.forEach((w) => {
    warnCounts[w.level] = (warnCounts[w.level] || 0) + 1;
  });

  doc.fillColor(DARK_GRAY).fontSize(11);
  doc.text(`Red Warning: ${warnCounts.red}    Yellow Warning: ${warnCounts.yellow}    Blue Warning: ${warnCounts.blue}`);
  doc.moveDown(0.5);

  if (stats.warnings.length > 0) {
    const recent = stats.warnings.slice(0, 8);
    recent.forEach((w) => {
      const levelColor = w.level === 'red' ? '#e53935' : w.level === 'yellow' ? '#fbc02d' : '#1976d2';
      doc.fillColor(levelColor).fontSize(10).text('[ ' + w.level.toUpperCase() + ' ] ', { continued: true });
      doc.fillColor(DARK_GRAY).text(`${w.title} - ${w.description}`);
      doc.moveDown(0.3);
    });
  } else {
    doc.fillColor(LIGHT_GRAY).fontSize(11).text('No warning records.');
  }

  doc.moveDown(1);

  doc.fillColor(BRAND_BLUE).fontSize(20).text('5. Improvement Suggestions', { underline: true });
  doc.moveDown(1);
  doc.fillColor(DARK_GRAY).fontSize(11);
  const suggestions = [];
  if (stats.attendanceRate < 0.9) suggestions.push('- Strengthen attendance management, establish notification and intervention mechanisms for students with poor attendance.');
  if (stats.conflictResolutionRate < 0.95) suggestions.push('- Optimize course scheduling algorithms to reduce enrollment conflicts and improve queuing efficiency.');
  if (warnCounts.red > 0) suggestions.push('- Focus on red-warning students, implement one-on-one counseling, and establish academic tutoring programs.');
  if (stats.scholarshipCoverage < 0.2) suggestions.push('- Expand the coverage of scholarships and encourage diversified talent development.');
  if (suggestions.length === 0) suggestions.push('- All indicators are performing well, continue to maintain and strive for further improvement.');
  suggestions.forEach((s) => {
    doc.text(s);
    doc.moveDown(0.3);
  });

  doc.moveDown(3);
  doc.fillColor(LIGHT_GRAY).fontSize(9).text('--- End of Report ---', { align: 'center' });

  return streamToBuffer(doc);
};

export const generateStudentProfile = (
  student: StudentInfo,
  grades: StudentGrade[],
  attendance: StudentAttendance,
  scholarships: StudentScholarship[],
  warnings: WarningItem[],
  dorm: StudentDorm | null
): Promise<Buffer> => {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  applyChineseFont(doc);

  const pageWidth = doc.page.width - 100;

  doc.rect(0, 0, doc.page.width, 140).fill(BRAND_BLUE);
  doc.fillColor('white').fontSize(26).text('Student Comprehensive Profile', 50, 50, { align: 'center' });
  doc.fontSize(14).text(`${student.name}  |  ${student.studentId}`, 50, 95, { align: 'center' });
  doc.fontSize(10).text(`Generated: ${formatDate(Date.now())}`, 50, 125, { align: 'center' });

  doc.fillColor(DARK_GRAY).fontSize(10);
  doc.addPage();

  doc.fillColor(BRAND_BLUE).fontSize(18).text('1. Basic Information', { underline: true });
  doc.moveDown(1);

  const infoFields: Array<[string, string]> = [
    ['Name', student.name],
    ['Student ID', student.studentId],
    ['Department', student.department || '-'],
    ['Major', student.major || '-'],
    ['Grade', student.grade || '-'],
    ['Class', student.classId || '-'],
    ['Phone', student.phone || '-'],
    ['Email', student.email || '-'],
  ];

  infoFields.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 50 + col * (pageWidth / 2);
    const y = doc.y + row * 22;
    doc.fillColor(LIGHT_GRAY).fontSize(10).text(`${k}:`, x, y);
    doc.fillColor(DARK_GRAY).fontSize(11).text(v, x + 90, y);
  });

  doc.y = doc.y + Math.ceil(infoFields.length / 2) * 22 + 10;

  let totalGPA = 0;
  let totalCredits = 0;
  let totalGP = 0;
  const passedGrades = grades.filter((g) => (typeof g.isPassed === 'boolean' ? g.isPassed : g.isPassed === 1));
  passedGrades.forEach((g) => {
    totalGP += g.gradePoint * g.credit;
    totalCredits += g.credit;
  });
  if (totalCredits > 0) totalGPA = Math.round((totalGP / totalCredits) * 100) / 100;

  doc.fillColor(BRAND_BLUE).fontSize(18).text('2. Academic Performance', { underline: true });
  doc.moveDown(1);

  doc.fillColor(TECH_CYAN).fontSize(36).text(`GPA: ${totalGPA.toFixed(2)}`, { align: 'center' });
  doc.fillColor(LIGHT_GRAY).fontSize(11).text(`Total Credits Earned: ${totalCredits}`, { align: 'center' });
  doc.moveDown(1);

  if (grades.length > 0) {
    const colWidths = [pageWidth * 0.4, pageWidth * 0.15, pageWidth * 0.15, pageWidth * 0.15, pageWidth * 0.15];
    const headers = ['Course', 'Score', 'GP', 'Credit', 'Semester'];
    let startX = 50;
    let y = doc.y;

    doc.fillColor(BRAND_BLUE).fontSize(10);
    headers.forEach((h, i) => {
      doc.text(h, startX + 3, y + 4, { width: colWidths[i] - 6 });
      startX += colWidths[i];
    });
    doc.rect(50, y, pageWidth, 22).stroke(TABLE_BORDER);
    let prevX = 50;
    colWidths.forEach((w) => {
      prevX += w;
      doc.moveTo(prevX, y).lineTo(prevX, y + 22).stroke(TABLE_BORDER);
    });
    y += 22;

    grades.forEach((row) => {
      startX = 50;
      const passed = typeof row.isPassed === 'boolean' ? row.isPassed : row.isPassed === 1;
      const cellColor = row.score < 60 ? '#e53935' : DARK_GRAY;
      const cells = [row.courseName, String(row.score), row.gradePoint.toFixed(1), String(row.credit), row.semester];
      cells.forEach((c, i) => {
        doc.fillColor(i === 1 ? cellColor : DARK_GRAY).fontSize(9);
        doc.text(c, startX + 3, y + 3, { width: colWidths[i] - 6 });
        startX += colWidths[i];
      });
      doc.rect(50, y, pageWidth, 20).stroke(TABLE_BORDER);
      prevX = 50;
      colWidths.forEach((w) => {
        prevX += w;
        doc.moveTo(prevX, y).lineTo(prevX, y + 20).stroke(TABLE_BORDER);
      });
      y += 20;
      if (y > doc.page.height - 80) {
        doc.addPage();
        y = 60;
      }
    });
    doc.y = y + 10;
  } else {
    doc.fillColor(LIGHT_GRAY).fontSize(11).text('No grade records.');
  }

  doc.moveDown(0.5);

  doc.fillColor(BRAND_BLUE).fontSize(18).text('3. Attendance', { underline: true });
  doc.moveDown(1);

  doc.fillColor(DARK_GRAY).fontSize(11);
  doc.text(`Attendance Rate: ${formatPercent(attendance.rate)}`);
  doc.moveDown(0.3);
  doc.text(`Total: ${attendance.total}  |  Present: ${attendance.present}  |  Absent: ${attendance.absent}  |  Late: ${attendance.late}  |  Leave: ${attendance.leave}`);

  doc.moveDown(1);

  doc.fillColor(BRAND_BLUE).fontSize(18).text('4. Scholarships', { underline: true });
  doc.moveDown(1);

  if (scholarships.length > 0) {
    scholarships.forEach((s) => {
      doc.fillColor(TECH_CYAN).fontSize(11).text(`\u2022 ${s.name}`, { continued: true });
      const extras = [];
      if (s.level) extras.push(s.level);
      if (s.amount) extras.push(`\u00A5${s.amount}`);
      if (s.status) extras.push(s.status);
      if (extras.length > 0) {
        doc.fillColor(DARK_GRAY).text(`  (${extras.join(' / ')})`);
      } else {
        doc.fillColor(DARK_GRAY).text('');
      }
      doc.moveDown(0.3);
    });
  } else {
    doc.fillColor(LIGHT_GRAY).fontSize(11).text('No scholarship records.');
  }

  doc.moveDown(1);

  doc.fillColor(BRAND_BLUE).fontSize(18).text('5. Warnings', { underline: true });
  doc.moveDown(1);

  if (warnings.length > 0) {
    warnings.forEach((w) => {
      const levelColor = w.level === 'red' ? '#e53935' : w.level === 'yellow' ? '#fbc02d' : '#1976d2';
      doc.fillColor(levelColor).fontSize(10).text(`[${w.level.toUpperCase()}] `, { continued: true });
      doc.fillColor(DARK_GRAY).text(`${w.title} - ${w.description}`);
      doc.moveDown(0.3);
    });
  } else {
    doc.fillColor(LIGHT_GRAY).fontSize(11).text('No warning records.');
  }

  doc.moveDown(1);

  doc.fillColor(BRAND_BLUE).fontSize(18).text('6. Dormitory', { underline: true });
  doc.moveDown(1);

  if (dorm) {
    doc.fillColor(DARK_GRAY).fontSize(11);
    doc.text(`Building: ${dorm.building}`);
    doc.text(`Room Number: ${dorm.roomNumber}`);
    if (dorm.floor) doc.text(`Floor: ${dorm.floor}`);
    if (dorm.capacity) doc.text(`Capacity: ${dorm.capacity}`);
    if (dorm.roommates && dorm.roommates.length > 0) {
      doc.moveDown(0.3);
      doc.fillColor(LIGHT_GRAY).text('Roommates:');
      dorm.roommates.forEach((r) => {
        doc.fillColor(DARK_GRAY).text(`  - ${r.name}${r.major ? ` (${r.major})` : ''}`);
      });
    }
  } else {
    doc.fillColor(LIGHT_GRAY).fontSize(11).text('No dormitory information.');
  }

  doc.moveDown(3);
  doc.fillColor(LIGHT_GRAY).fontSize(9).text('--- End of Profile ---', { align: 'center' });

  return streamToBuffer(doc);
};
