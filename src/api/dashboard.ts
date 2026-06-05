import { api } from './request';

export interface GradeDistributionItem {
  range: string;
  count: number;
}

export interface CollegeStat {
  college: string;
  attendanceRate: number;
  avgGPA: number;
  color: string;
}

export interface TrendItem {
  date: string;
  attendance: number;
  avgGPA: number;
}

export interface DashboardWarning {
  id: string;
  type: string;
  level: 'blue' | 'yellow' | 'red';
  title: string;
  description: string;
  targetUser: string;
  createdAt: number;
  isRead: boolean;
}

export interface DashboardStats {
  attendanceRate: number;
  gradeDistribution: GradeDistributionItem[];
  conflictResolutionRate: number;
  scholarshipCoverage: number;
  collegeStats: CollegeStat[];
  trends: TrendItem[];
  warnings: DashboardWarning[];
}

export interface StatsFilters {
  college?: string;
  grade?: string;
  semester?: string;
  level?: 'blue' | 'yellow' | 'red';
  [key: string]: unknown;
}

export async function getStats(filters?: StatsFilters): Promise<DashboardStats> {
  return api.get<DashboardStats>('/dashboard/stats', filters);
}

export async function exportTeachingReport(filters?: StatsFilters): Promise<Blob> {
  return api.get<Blob>('/dashboard/export/teaching-report', filters);
}

export async function exportStudentProfile(studentId: string): Promise<Blob> {
  return api.get<Blob>(`/dashboard/export/student-profile/${studentId}`);
}
