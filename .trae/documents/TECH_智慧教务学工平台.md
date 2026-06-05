## 1. 架构设计

```mermaid
graph TB
    subgraph "前端展示层"
        A["React 18 SPA 单页应用"]
        A1["数据大屏 Dashboard"]
        A2["选课中心模块"]
        A3["学籍异动模块"]
        A4["成绩学业模块"]
        A5["奖学金模块"]
        A6["宿舍管理模块"]
        A7["考勤管理模块"]
        A8["系统权限模块"]
    end

    subgraph "状态管理层"
        B["Zustand 全局状态管理"]
        B1["用户权限Store"]
        B2["选课队列Store"]
        B3["预警消息Store"]
    end

    subgraph "数据与服务层"
        C["Mock Data 本地数据模拟"]
        C1["静态JSON数据集"]
        C2["LocalStorage 持久化"]
        D["Recharts 图表引擎"]
        E["qrcode.react 二维码生成"]
    end

    subgraph "UI组件层"
        F["TailwindCSS 3 原子样式"]
        G["Framer Motion 动效库"]
        H["自定义组件库（卡片/图表/表单）"]
    end

    A --> A1 & A2 & A3 & A4 & A5 & A6 & A7 & A8
    A1 & A2 & A3 & A4 & A5 & A6 & A7 & A8 --> B
    B --> B1 & B2 & B3
    A --> D & E
    A --> F & G & H
    B --> C
    C --> C1 & C2
```

## 2. 技术描述
- 前端框架：React 18 + TypeScript（类型安全）
- 构建工具：Vite 5（快速热更新）
- 样式方案：TailwindCSS 3（原子化CSS）+ CSS Variables（主题色系统）
- 状态管理：Zustand（轻量高性能Store）
- 路由方案：React Router v6（嵌套路由+权限守卫）
- 图表组件：Recharts（React原生图表库，支持面积图/折线图/饼图/雷达图/热力图）
- 动效方案：Framer Motion（声明式动画，支持stagger/scroll/gesture）
- 二维码：qrcode.react
- 图标：Lucide React（线性图标库，支持自定义stroke）
- 数据方案：本地Mock数据 + LocalStorage持久化（无需后端服务）
- 字体：Google Fonts（Noto Sans SC + JetBrains Mono + Playfair Display）

## 3. 路由定义
| 路由路径 | 页面用途 | 权限角色 |
|---------|---------|---------|
| /login | 登录页（角色选择+统一认证） | 所有访客 |
| /dashboard | 首页数据大屏 | 辅导员、院系教务、教务处、校领导 |
| /courses | 选课中心（推荐+课表+排队） | 学生 |
| /status | 学籍异动申请与审批进度 | 学生、辅导员、院系教务、教务处 |
| /grades | 成绩中心与学业预警 | 学生、辅导员、院系教务、教务处 |
| /scholarship | 奖学金评比与公示申诉 | 学生、院系教务、教务处、评审委员会 |
| /dormitory | 宿舍分配与换宿申请 | 学生、宿管、院系教务 |
| /attendance | 考勤扫码签到与缺勤统计 | 学生、教师、辅导员 |
| /system | 系统管理（权限配置+规则中心） | 教务处、校领导 |
| /profile | 个人中心（资料+消息+档案） | 所有登录用户 |

## 4. 数据类型定义（TypeScript）

```typescript
// 用户角色
export type UserRole = 'student' | 'counselor' | 'department' | 'academic' | 'leader';

// 用户基础信息
export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar: string;
  department: string;
  major?: string;
  grade?: string;
  classId?: string;
  permissions: Permission[];
}

// 课程
export interface Course {
  id: string;
  name: string;
  code: string;
  teacher: string;
  credit: number;
  capacity: number;
  enrolled: number;
  heat: number; // 热度 0-100
  timeSlots: TimeSlot[];
  location: string;
  department: string;
  prerequisites: string[];
  matchScore?: number; // AI推荐匹配度
  recommendReason?: string;
  conflicts?: ConflictType[];
}

export interface TimeSlot {
  day: number; // 1-7 周一到周日
  startPeriod: number;
  endPeriod: number;
  weekRange: string;
}

export type ConflictType = 'time' | 'credit' | 'prerequisite';

// 选课排队
export interface QueueItem {
  courseId: string;
  studentId: string;
  position: number;
  totalInQueue: number;
  joinedAt: number;
  lockedUntil?: number; // 锁定到期时间戳
  status: 'queuing' | 'locked' | 'confirmed' | 'expired';
}

// 学籍异动申请
export type StatusChangeType = 'transfer_major' | 'suspension' | 'reinstatement';
export type ApprovalStage = 'counselor' | 'department' | 'academic' | 'done';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'overridden';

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

export interface ApprovalRecord {
  stage: ApprovalStage;
  approverId: string;
  approverName: string;
  status: ApprovalStatus;
  comment: string;
  deadline: number; // 48小时截止时间戳
  decidedAt?: number;
  overridden: boolean; // 是否超时越级
}

// 成绩
export interface Grade {
  id: string;
  studentId: string;
  courseId: string;
  courseName: string;
  score: number;
  credit: number;
  gradePoint: number;
  semester: string;
  isPassed: boolean;
}

export interface AcademicStats {
  studentId: string;
  totalGPA: number;
  majorRank: number;
  totalStudents: number;
  failedCourses: number;
  warningLevel: 'none' | 'blue' | 'yellow' | 'red';
  abilityRadar: {
    professional: number;
    general: number;
    practice: number;
    innovation: number;
    sports: number;
  };
}

// 奖学金
export interface Scholarship {
  id: string;
  name: string;
  level: 'national' | 'provincial' | 'school';
  amount: number;
  quota: number;
  applicationDeadline: number;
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

export interface Appeal {
  id: string;
  content: string;
  createdAt: number;
  assignedTo: string; // 评审委员会
  status: 'pending' | 'processing' | 'resolved' | 'rejected';
  response?: string;
}

// 宿舍
export interface Dormitory {
  id: string;
  building: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  currentOccupants: number;
  students: Roommate[];
}

export interface Roommate {
  studentId: string;
  name: string;
  personalityTags: string[];
  sleepSchedule: { bedTime: number; wakeTime: number };
  matchScore: number;
}

export interface DormitoryChangeRequest {
  id: string;
  studentId: string;
  reason: string;
  targetRoomId?: string;
  roommatesApproved: string[]; // 已同意的室友ID
  dormAdminApproved: boolean;
  status: 'pending_roommates' | 'pending_admin' | 'approved' | 'rejected';
}

// 考勤
export interface AttendanceRecord {
  id: string;
  courseId: string;
  courseName: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  scannedAt?: number;
}

export interface AttendanceStats {
  studentId: string;
  totalClasses: number;
  absentCount: number;
  lateCount: number;
  leaveCount: number;
  attendanceRate: number;
  warningTriggered: boolean; // ≥5次缺勤
  counselorNotified: boolean;
  parentNotified: boolean;
}

// 大屏数据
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

export interface WarningItem {
  id: string;
  type: 'academic' | 'attendance' | 'course_conflict';
  level: 'blue' | 'yellow' | 'red';
  title: string;
  description: string;
  targetUser: string;
  createdAt: number;
}
```

## 5. 数据模型ER图

```mermaid
erDiagram
    USER ||--o{ COURSE_ENROLLMENT : "学生选课"
    USER ||--o{ STATUS_CHANGE : "发起/审批"
    USER ||--o{ GRADE : "成绩关联"
    USER ||--o{ SCHOLARSHIP_APP : "申请/评审"
    USER ||--o{ DORMITORY_MEMBER : "住宿"
    USER ||--o{ ATTENDANCE : "考勤"
    USER ||--o{ WARNING : "接收预警"

    COURSE ||--o{ COURSE_ENROLLMENT : "被选"
    COURSE ||--o{ QUEUE : "排队"
    COURSE ||--o{ ATTENDANCE : "考勤课程"

    STATUS_CHANGE ||--|{ APPROVAL_RECORD : "审批记录"

    SCHOLARSHIP ||--o{ SCHOLARSHIP_APP : "评比"
    SCHOLARSHIP_APP ||--o| APPEAL : "申诉"

    DORMITORY ||--o{ DORMITORY_MEMBER : "容纳"
    DORMITORY ||--o{ DORM_CHANGE : "换宿关联"

    GRADE ||--|{ ACADEMIC_STATS : "统计"

    USER {
        string id PK
        string name
        string role
        string department
    }

    COURSE {
        string id PK
        string name
        string teacher
        int capacity
        int enrolled
        int heat
    }

    COURSE_ENROLLMENT {
        string id PK
        string studentId FK
        string courseId FK
        string status
    }

    QUEUE {
        string id PK
        string studentId FK
        string courseId FK
        int position
        string status
    }

    STATUS_CHANGE {
        string id PK
        string studentId FK
        string type
        string stage
    }

    APPROVAL_RECORD {
        string id PK
        string requestId FK
        string stage
        string status
        number deadline
    }

    GRADE {
        string id PK
        string studentId FK
        string courseId FK
        number score
        number gradePoint
    }

    SCHOLARSHIP {
        string id PK
        string name
        string level
        number amount
    }

    SCHOLARSHIP_APP {
        string id PK
        string scholarshipId FK
        string studentId FK
        number comprehensiveScore
        string stage
    }

    DORMITORY {
        string id PK
        string building
        string roomNumber
        int capacity
    }
```

## 6. 前端工程结构

```
src/
├── assets/              # 静态资源（字体、图片、全局样式）
│   └── fonts/
├── components/          # 通用组件
│   ├── layout/          # Layout组件（Sidebar/Header/PageContainer）
│   ├── ui/              # 基础UI组件（Card/Button/Modal/Toast/ProgressRing）
│   └── charts/          # 图表组件（LineChart/BarChart/RadarChart/Heatmap）
├── pages/               # 页面级组件
│   ├── Login/
│   ├── Dashboard/
│   ├── Courses/
│   ├── Status/
│   ├── Grades/
│   ├── Scholarship/
│   ├── Dormitory/
│   ├── Attendance/
│   ├── System/
│   └── Profile/
├── stores/              # Zustand状态管理
│   ├── userStore.ts
│   ├── courseStore.ts
│   └── warningStore.ts
├── data/                # Mock数据
│   ├── users.ts
│   ├── courses.ts
│   ├── grades.ts
│   └── ...
├── types/               # TypeScript类型定义
│   └── index.ts
├── utils/               # 工具函数
│   ├── date.ts
│   ├── gpa.ts
│   ├── permission.ts
│   └── ...
├── hooks/               # 自定义Hooks
│   ├── useCountUp.ts
│   ├── useTimer.ts
│   └── usePermission.ts
├── App.tsx
├── main.tsx
└── index.css
```
