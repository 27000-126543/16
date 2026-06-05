import { api } from './request';
import type { Course } from '@/types';

export interface CourseWithMeta extends Course {
  matchScore?: number;
  recommendReason?: string;
  enrolledStatus?: string | null;
  conflicts?: string[];
}

export interface EnrollmentItem {
  enrollmentId: string;
  status: 'enrolled' | 'queuing' | 'locked' | 'expired' | 'dropped';
  position: { current: number; total: number } | null;
  lockedRemaining: number | null;
  createdAt: number;
  course: Course | null;
  conflicts: string[];
}

export interface CourseListResponse {
  list: CourseWithMeta[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface CourseListFilters {
  category?: string;
  department?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export async function getRecommended(): Promise<CourseWithMeta[]> {
  return api.get<CourseWithMeta[]>('/courses/recommended');
}

export async function getCourses(filters?: CourseListFilters): Promise<CourseListResponse> {
  return api.get<CourseListResponse>('/courses', filters);
}

export async function getCourse(id: string): Promise<CourseWithMeta> {
  return api.get<CourseWithMeta>(`/courses/${id}`);
}

export async function enrollCourse(id: string): Promise<{ ok: boolean; status: string; position?: number }> {
  return api.post<{ ok: boolean; status: string; position?: number }>(`/courses/${id}/enroll`);
}

export async function dropCourse(id: string): Promise<{ ok: boolean }> {
  return api.post<{ ok: boolean }>(`/courses/${id}/drop`);
}

export async function confirmCourse(id: string): Promise<{ ok: boolean; status: string }> {
  return api.post<{ ok: boolean; status: string }>(`/courses/${id}/confirm`);
}

export async function getMyEnrollments(): Promise<EnrollmentItem[]> {
  return api.get<EnrollmentItem[]>('/courses/me/enrollments');
}
