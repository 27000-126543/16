import { api } from './request';

export interface StatusApproval {
  id: number;
  stage: string;
  stageLabel: string;
  approverId: string;
  approverName: string;
  status: 'pending' | 'approved' | 'rejected' | 'overridden';
  comment: string | null;
  deadline: number;
  decidedAt: number | null;
  overridden: boolean;
}

export interface StatusChangeRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentNo: string;
  department: string;
  major: string;
  grade: string;
  type: 'transfer_major' | 'suspension' | 'reinstatement';
  typeLabel: string;
  reason: string;
  attachments: string[];
  currentStage: string;
  currentStageLabel: string;
  finalStatus: string | null;
  createdAt: number;
  approvals: StatusApproval[];
}

export async function getMyStatusChanges(): Promise<StatusChangeRequest[]> {
  return api.get<StatusChangeRequest[]>('/status/me');
}

export async function getPendingApprovals(): Promise<StatusChangeRequest[]> {
  return api.get<StatusChangeRequest[]>('/status/pending');
}

export async function getAllStatusChanges(): Promise<StatusChangeRequest[]> {
  return api.get<StatusChangeRequest[]>('/status');
}

export async function createStatusChange(params: {
  type: 'transfer_major' | 'suspension' | 'reinstatement';
  reason: string;
  attachments?: string[];
}): Promise<StatusChangeRequest> {
  return api.post<StatusChangeRequest>('/status', params);
}

export async function approveStatusChange(id: string, comment?: string): Promise<StatusChangeRequest> {
  return api.post<StatusChangeRequest>(`/status/${id}/approve`, { comment });
}

export async function rejectStatusChange(id: string, comment?: string): Promise<StatusChangeRequest> {
  return api.post<StatusChangeRequest>(`/status/${id}/reject`, { comment });
}
