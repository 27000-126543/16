import { api } from './request';

export interface ScholarshipApplication {
  id: string;
  studentId: string;
  studentName: string;
  department?: string;
  major?: string;
  grade?: string;
  classId?: string;
  comprehensiveScore: number;
  ranking: number | null;
  materials: string[];
  publicityStage: string;
}

export interface Scholarship {
  id: string;
  name: string;
  level: string;
  amount: number;
  quota: number;
  deadline: number;
  description: string;
  applied: number;
  remaining: number;
  hasApplied?: boolean;
  myComprehensiveScore?: number;
  myRanking?: number;
  applications?: ScholarshipApplication[];
}

export interface ScholarshipRankingItem {
  rank: number;
  applicationId: string;
  studentId: string;
  studentName: string;
  department?: string;
  comprehensiveScore: number;
  publicityStage: string;
}

export async function getScholarships(): Promise<Scholarship[]> {
  return api.get<Scholarship[]>('/scholarships');
}

export async function getScholarship(id: string): Promise<Scholarship> {
  return api.get<Scholarship>(`/scholarships/${id}`);
}

export async function applyScholarship(id: string, materials?: string[]): Promise<ScholarshipApplication> {
  return api.post<ScholarshipApplication>(`/scholarships/${id}/apply`, { materials });
}

export async function getScholarshipRanking(id: string): Promise<ScholarshipRankingItem[]> {
  return api.get<ScholarshipRankingItem[]>(`/scholarships/${id}/ranking`);
}

export async function advanceStage(id: string, stage: 'primary' | 'secondary' | 'final'): Promise<{ ok: boolean; stage: string }> {
  return api.post<{ ok: boolean; stage: string }>(`/scholarships/${id}/advance-stage`, { stage });
}
