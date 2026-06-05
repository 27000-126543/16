import { api } from './request';

export interface Roommate {
  studentId: string;
  name: string;
  major: string | null;
  grade: string | null;
  avatar: string | null;
  personalityTags: string[];
  sleepSchedule: { bedTime: number; wakeTime: number };
  matchScore: number;
}

export interface DormitoryInfo {
  id: string;
  building: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  currentOccupants: number;
  facilities: string[];
  overallMatchScore: number;
}

export interface MyDormitoryResponse {
  dormitory: DormitoryInfo;
  roommates: Roommate[];
  self?: {
    studentId: string;
    name: string;
    major: string | null;
    grade: string | null;
    avatar: string | null;
    personalityTags: string[];
    sleepSchedule: { bedTime: number; wakeTime: number };
    matchScore: number;
  } | null;
  overallMatchScore: number;
}

export interface DormChangeRequest {
  id: string;
  studentId: string;
  reason: string;
  targetRoomId: string | null;
  roommatesApproved: string[];
  dormAdminApproved: boolean;
  status: string;
  studentName?: string;
  studentDepartment?: string;
  studentMajor?: string;
  studentGrade?: string;
  targetDorm?: DormitoryInfo;
  currentDorm?: DormitoryInfo;
}

export interface BuildingOverview {
  building: string;
  totalRooms: number;
  occupiedRooms: number;
  emptyRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  occupancyRate: number;
}

export interface DormitoryOverview {
  buildings: BuildingOverview[];
  summary: {
    totalBuildings: number;
    totalRooms: number;
    emptyRooms: number;
    totalBeds: number;
    occupiedBeds: number;
    overallOccupancyRate: number;
    pendingChangeRequests: number;
  };
}

export async function getMyDormitory(): Promise<MyDormitoryResponse> {
  return api.get<MyDormitoryResponse>('/dormitory/me');
}

export async function getRoommates(dormId: string): Promise<Roommate[]> {
  return api.get<Roommate[]>(`/dormitory/${dormId}/roommates`);
}

export async function smartMatch(params?: {
  personalityTags?: string[];
  sleepSchedule?: { bedTime: number; wakeTime: number };
}): Promise<MyDormitoryResponse & { message: string; alreadyAssigned?: boolean }> {
  return api.post<MyDormitoryResponse & { message: string; alreadyAssigned?: boolean }>('/dormitory/smart-match', params);
}

export async function createChangeRequest(params: {
  reason: string;
  targetRoomId?: string;
}): Promise<{ message: string; request: DormChangeRequest }> {
  return api.post<{ message: string; request: DormChangeRequest }>('/dormitory/change-request', params);
}

export async function getChangeRequests(): Promise<DormChangeRequest[]> {
  return api.get<DormChangeRequest[]>('/dormitory/change-requests');
}

export async function roommateApproveRequest(id: string, approve: boolean): Promise<{
  message: string;
  request: DormChangeRequest;
  allRoommatesApproved?: boolean;
}> {
  return api.post<{
    message: string;
    request: DormChangeRequest;
    allRoommatesApproved?: boolean;
  }>(`/dormitory/change-requests/${id}/roommate-approve`, { approve });
}

export async function adminApproveRequest(id: string, approve: boolean, targetRoomId?: string): Promise<{
  message: string;
  request: DormChangeRequest;
  newDormitory?: DormitoryInfo;
}> {
  return api.post<{
    message: string;
    request: DormChangeRequest;
    newDormitory?: DormitoryInfo;
  }>(`/dormitory/change-requests/${id}/admin-approve`, { approve, targetRoomId });
}

export async function getOverview(): Promise<DormitoryOverview> {
  return api.get<DormitoryOverview>('/dormitory/overview');
}
