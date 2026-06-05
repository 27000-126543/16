import { api } from './request';

export interface AttendanceRecord {
  id: string;
  courseId: string;
  courseName: string;
  studentId?: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  scannedAt?: number;
  reason?: string | null;
  studentName?: string;
  studentNo?: string | null;
  classId?: string | null;
}

export interface CourseAttendanceDetail {
  courseId: string;
  courseName: string;
  absent: number;
  present: number;
  late: number;
  leave: number;
}

export interface MyAttendanceStats {
  attendanceRate: number;
  totalClasses: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  leaveCount: number;
  warningTriggered: boolean;
  counselorNotified: boolean;
  parentNotified: boolean;
  courseDetails: CourseAttendanceDetail[];
  calendarData: Record<string, number>;
}

export interface QrCodeResponse {
  qrToken: string;
  expireAt: number;
  courseName: string;
}

export interface ClassAttendanceStat {
  studentId: string;
  studentName: string;
  studentNo: string;
  major: string | null;
  attendanceRate: number;
  totalClasses: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  leaveCount: number;
}

export interface ClassAttendanceResponse {
  classId: string;
  totalStudents: number;
  stats: ClassAttendanceStat[];
}

export async function getMyAttendance(): Promise<MyAttendanceStats> {
  return api.get<MyAttendanceStats>('/attendance/me');
}

export async function getQrCode(courseId: string): Promise<QrCodeResponse> {
  return api.get<QrCodeResponse>(`/attendance/qrcode/${courseId}`);
}

export async function scanQrCode(params: { qrToken: string; courseId: string }): Promise<{ ok: boolean; status: string }> {
  return api.post<{ ok: boolean; status: string }>('/attendance/scan', params);
}

export async function manualRecord(params: {
  courseId: string;
  courseName: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  reason?: string;
}): Promise<{ ok: boolean; id: string }> {
  return api.post<{ ok: boolean; id: string }>('/attendance/manual-record', params);
}

export async function getCourseAttendance(courseId: string, date?: string): Promise<{
  course: { id: string; name: string; teacher: string | null; department: string | null };
  records: AttendanceRecord[];
}> {
  return api.get<{
    course: { id: string; name: string; teacher: string | null; department: string | null };
    records: AttendanceRecord[];
  }>(`/attendance/course/${courseId}`, date ? { date } : undefined);
}

export async function getClassAttendance(
  classId: string,
  sort?: string,
  order?: 'asc' | 'desc'
): Promise<ClassAttendanceResponse> {
  return api.get<ClassAttendanceResponse>(`/attendance/class/${classId}`, { sort, order });
}
