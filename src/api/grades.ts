import { api } from './request';

export interface GradeItem {
  id: string;
  studentId: string;
  courseId: string;
  courseName: string;
  score: number;
  gradePoint: number;
  credit: number;
  semester: string;
  isPassed: boolean;
}

export interface GradeStats {
  totalGPA: number;
  earnedCredits: number;
  totalCredits: number;
  failedCourses: number;
}

export interface StudentGradeStats {
  gpa: number;
  majorRank: number;
  totalStudents: number;
  failedCourses: number;
  abilityRadar: {
    professional: number;
    general: number;
    sports: number;
    practice: number;
    innovation: number;
  };
  warningLevel: 'none' | 'blue' | 'yellow' | 'red';
}

export interface ClassGradeItem {
  studentId: string;
  studentNo: string;
  name: string;
  gpa: number;
  majorRank: number;
  failedCourses: number;
  warningLevel: 'none' | 'blue' | 'yellow' | 'red';
}

export interface MyGradesResponse {
  grades: Record<string, GradeItem[]>;
  stats: GradeStats;
}

export async function getMyGrades(): Promise<MyGradesResponse> {
  return api.get<MyGradesResponse>('/grades/me');
}

export async function getStudentStats(studentId: string): Promise<StudentGradeStats> {
  return api.get<StudentGradeStats>(`/grades/stats/${studentId}`);
}

export async function getClassGrades(classId: string, sortBy?: string, order?: 'asc' | 'desc'): Promise<ClassGradeItem[]> {
  return api.get<ClassGradeItem[]>(`/grades/class/${classId}`, { sortBy, order });
}
