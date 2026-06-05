export type UserRole = 'student' | 'counselor' | 'department' | 'academic' | 'leader';

export type Permission =
  | 'dashboard'
  | 'courses'
  | 'status'
  | 'grades'
  | 'scholarship'
  | 'dormitory'
  | 'attendance'
  | 'system'
  | 'profile';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar: string;
  department: string;
  studentId?: string;
  phone?: string;
  email?: string;
}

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

export interface StatusChangeStep {
  role: string;
  name: string;
  status: string;
  date?: string;
  comment?: string;
}

export interface StatusChange {
  id: string;
  studentId: string;
  studentName: string;
  department: string;
  type: string;
  typeName: string;
  applyDate: string;
  reason: string;
  currentStep: number;
  status: string;
  steps: StatusChangeStep[];
}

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

export interface AcademicStats {
  studentId?: string;
  totalCredits?: number;
  earnedCredits?: number;
  gpa?: number;
  totalGPA?: number;
  classRank?: number;
  majorRank?: number;
  totalStudents: number;
  passedCourses?: number;
  failedCourses: number;
  averageScore?: number;
  warningLevel?: 'none' | 'blue' | 'yellow' | 'red';
  abilityRadar?: {
    professional: number;
    general: number;
    practice: number;
    innovation: number;
    sports: number;
  };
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

export interface Appeal {
  id: string;
  content: string;
  createdAt: number;
  assignedTo: string;
  status: 'pending' | 'processing' | 'resolved' | 'rejected';
  response?: string;
}

export interface ScholarshipApplication {
  id: string;
  scholarshipId: string;
  studentId: string;
  studentName: string;
  comprehensiveScore: number;
  ranking: number;
  materials: string[];
  publicityStage: 'primary' | 'secondary' | 'final' | 'rejected';
  appeal?: Appeal;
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

export interface DormitoryChangeRequest {
  id: string;
  studentId: string;
  reason: string;
  targetRoomId?: string;
  roommatesApproved: string[];
  dormAdminApproved: boolean;
  status: 'pending_roommates' | 'pending_admin' | 'approved' | 'rejected';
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

export interface AttendanceStats {
  studentId?: string;
  totalClasses: number;
  present?: number;
  absentCount?: number;
  absent?: number;
  lateCount?: number;
  late?: number;
  leaveCount?: number;
  leave?: number;
  attendanceRate: number;
  warningTriggered?: boolean;
  counselorNotified?: boolean;
  parentNotified?: boolean;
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

export interface DashboardWarning {
  id: string;
  type: string;
  studentId: string;
  studentName: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  date: string;
}

export interface Dashboard {
  attendanceRate: number;
  conflictResolutionRate: number;
  scholarshipCoverage: number;
  gradeDistribution: {
    excellent: number;
    good: number;
    medium: number;
    pass: number;
    fail: number;
  };
  colleges: Array<{
    name: string;
    studentCount: number;
    attendanceRate: number;
    averageScore: number;
    scholarshipRate: number;
  }>;
  trends: Array<{
    date: string;
    attendanceRate: number;
    averageScore: number;
    warningCount: number;
  }>;
  warnings: DashboardWarning[];
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

export interface StatusChangeStep {
  role: string;
  name: string;
  status: string;
  date?: string;
  comment?: string;
}

export interface StatusChange {
  id: string;
  studentId: string;
  studentName: string;
  department: string;
  type: string;
  typeName: string;
  applyDate: string;
  reason: string;
  currentStep: number;
  status: string;
  steps: StatusChangeStep[];
}

export interface DashboardStats {
  overallAttendanceRate: number;
  gradeDistribution: { range: string; count: number }[];
  conflictResolutionRate: number;
  scholarshipCoverage: number;
  collegeStats: {
    college: string;
    attendanceRate: number;
    avgGPA: number;
    color: string;
  }[];
  trends: {
    date: string;
    attendance: number;
    avgGPA: number;
  }[];
  warnings: WarningItem[];
}
