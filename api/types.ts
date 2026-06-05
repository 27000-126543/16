export type UserRole = 'student' | 'counselor' | 'department' | 'academic' | 'leader';

export interface TimeSlot {
  day: string;
  start: string;
  end: string;
  location: string;
}

export interface Course {
  id: string;
  name: string;
  teacher: string;
  department: string;
  credits: number;
  maxStudents: number;
  enrolled: number;
  category: string;
  heat: number;
  matchScore?: number;
  recommendReason?: string;
  description?: string;
  timeSlots: TimeSlot[];
}

export interface QueueItem {
  courseId: string;
  studentId: string;
  position: number;
  totalInQueue: number;
  joinedAt: number;
  lockedUntil?: number;
  status: 'queuing' | 'locked' | 'confirmed' | 'expired';
}

export type StatusChangeType = 'transfer_major' | 'suspension' | 'reinstatement';
export type ApprovalStage = 'counselor' | 'department' | 'academic' | 'done';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'overridden';

export interface ApprovalRecord {
  stage: ApprovalStage;
  approverId: string;
  approverName: string;
  status: ApprovalStatus;
  comment: string;
  deadline: number;
  decidedAt?: number;
  overridden: boolean;
}

export interface StatusChangeRequest {
  id: string;
  studentId: string;
  studentName: string;
  type: StatusChangeType;
  reason: string;
  attachments: string[];
  createdAt: number;
  approvals: ApprovalRecord[];
  currentStage: ApprovalStage;
  finalStatus: ApprovalStatus | null;
}

export interface Grade {
  id: string;
  studentId: string;
  studentName?: string;
  courseId: string;
  courseName: string;
  score: number;
  grade?: string;
  credit?: number;
  credits?: number;
  gradePoint?: number;
  semester: string;
  isPassed: boolean;
}

export interface Scholarship {
  id: string;
  name: string;
  level?: 'national' | 'provincial' | 'school';
  amount: number;
  quota: number;
  applied?: number;
  applicationDeadline?: number;
  deadline?: string;
  requirement?: string;
  description?: string;
  applications?: Array<{
    id: string;
    scholarshipId: string;
    studentId: string;
    studentName: string;
    department?: string;
    gpa?: number;
    applyDate?: string;
    status: string;
    reason?: string;
  }>;
}

export interface Roommate {
  id?: string;
  studentId: string;
  name: string;
  major?: string;
  grade?: string;
  avatar?: string;
  habits?: string[];
  personalityTags?: string[];
  sleepSchedule?: { bedTime: number; wakeTime: number };
  matchScore: number;
}

export interface Dormitory {
  id: string;
  building: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  currentOccupants?: number;
  currentResidents?: number;
  facilities?: string[];
  overallMatchScore?: number;
  students?: Roommate[];
  roommates?: Roommate[];
}

export interface AttendanceRecord {
  id: string;
  courseId: string;
  courseName: string;
  studentId?: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  scannedAt?: number;
  reason?: string;
}

export interface WarningItem {
  id: string;
  type: 'academic' | 'attendance' | 'course_conflict';
  level: 'blue' | 'yellow' | 'red';
  title: string;
  description: string;
  targetUser: string;
  createdAt: number;
  isRead?: boolean;
}
