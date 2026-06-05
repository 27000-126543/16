import { Router } from 'express';
import db from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import { nanoid, createWarning } from '../utils/helpers';

const router = Router();

interface SleepSchedule {
  bedTime: number;
  wakeTime: number;
}

interface DormMember {
  id: number;
  dormId: string;
  studentId: string;
  personalityTags: string;
  sleepSchedule: string;
  matchScore: number;
}

interface Dormitory {
  id: string;
  building: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  currentOccupants: number;
  facilities: string;
}

interface User {
  id: string;
  name: string;
  role: string;
  department: string | null;
  studentId: string | null;
  avatar: string | null;
  phone: string | null;
  email: string | null;
  major: string | null;
  grade: string | null;
  classId: string | null;
}

interface DormRequest {
  id: string;
  studentId: string;
  reason: string;
  targetRoomId: string | null;
  roommatesApproved: string | null;
  dormAdminApproved: number;
  status: string;
}

function parseJSON<T>(str: string | null | undefined, defaultValue: T): T {
  if (!str) return defaultValue;
  try {
    return JSON.parse(str) as T;
  } catch {
    return defaultValue;
  }
}

function getRoommatesWithMatchScore(
  dormId: string,
  excludeStudentId?: string
): Array<{
  studentId: string;
  name: string;
  major: string | null;
  grade: string | null;
  avatar: string | null;
  personalityTags: string[];
  sleepSchedule: SleepSchedule;
  matchScore: number;
}> {
  const members = db
    .prepare(
      `SELECT dm.*, u.name, u.major, u.grade, u.avatar 
       FROM dorm_members dm 
       JOIN users u ON dm.studentId = u.id 
       WHERE dm.dormId = ?`
    )
    .all(dormId) as Array<
    DormMember & {
      name: string;
      major: string | null;
      grade: string | null;
      avatar: string | null;
    }
  >;

  return members
    .filter((m) => !excludeStudentId || m.studentId !== excludeStudentId)
    .map((m) => ({
      studentId: m.studentId,
      name: m.name,
      major: m.major,
      grade: m.grade,
      avatar: m.avatar,
      personalityTags: parseJSON<string[]>(m.personalityTags, []),
      sleepSchedule: parseJSON<SleepSchedule>(m.sleepSchedule, { bedTime: 23, wakeTime: 7 }),
      matchScore: m.matchScore,
    }));
}

function calculateMatchScore(
  studentA: {
    personalityTags: string[];
    sleepSchedule: SleepSchedule;
    department?: string | null;
    grade?: string | null;
  },
  studentB: {
    personalityTags: string[];
    sleepSchedule: SleepSchedule;
    department?: string | null;
    grade?: string | null;
  }
): number {
  let score = 0;

  const commonTags = studentA.personalityTags.filter((t) => studentB.personalityTags.includes(t));
  score += commonTags.length * 15;

  const bedTimeDiff = Math.abs(studentA.sleepSchedule.bedTime - studentB.sleepSchedule.bedTime) / 60;
  score -= bedTimeDiff * 10;

  if (studentA.department && studentB.department && studentA.department === studentB.department) {
    score += 10;
  }
  if (studentA.grade && studentB.grade && studentA.grade === studentB.grade) {
    score += 10;
  }

  return Math.max(0, Math.round(score));
}

function assignSmartDormitory(
  studentId: string,
  personalityTags?: string[],
  sleepSchedule?: SleepSchedule
): { dormitory: Dormitory; roommates: Array<{ studentId: string; name: string; major: string | null; grade: string | null; avatar: string | null; personalityTags: string[]; sleepSchedule: SleepSchedule; matchScore: number }>; overallMatchScore: number } | null {
  const student = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as User | undefined;
  if (!student) return null;

  const finalTags = personalityTags || [];
  const finalSleep = sleepSchedule || { bedTime: 23, wakeTime: 7 };

  const availableDorms = db
    .prepare(
      `SELECT * FROM dormitories 
       WHERE currentOccupants < capacity 
       ORDER BY currentOccupants DESC`
    )
    .all() as Dormitory[];

  let bestDorm: Dormitory | null = null;
  let bestOverallScore = -1;
  let bestRoommateScores: Map<string, number> = new Map();

  for (const dorm of availableDorms) {
    const members = db
      .prepare(
        `SELECT dm.*, u.department, u.grade 
         FROM dorm_members dm 
         JOIN users u ON dm.studentId = u.id 
         WHERE dm.dormId = ?`
      )
      .all(dorm.id) as Array<
      DormMember & { department: string | null; grade: string | null }
    >;

    if (members.length === 0) {
      if (!bestDorm) {
        bestDorm = dorm;
        bestOverallScore = 50;
      }
      continue;
    }

    const sameDeptGradeCount = members.filter(
      (m) => m.department === student.department && m.grade === student.grade
    ).length;

    let totalScore = 0;
    const roommateScores = new Map<string, number>();

    for (const member of members) {
      const memberTags = parseJSON<string[]>(member.personalityTags, []);
      const memberSleep = parseJSON<SleepSchedule>(member.sleepSchedule, { bedTime: 23, wakeTime: 7 });

      const score = calculateMatchScore(
        {
          personalityTags: finalTags,
          sleepSchedule: finalSleep,
          department: student.department,
          grade: student.grade,
        },
        {
          personalityTags: memberTags,
          sleepSchedule: memberSleep,
          department: member.department,
          grade: member.grade,
        }
      );
      totalScore += score;
      roommateScores.set(member.studentId, score);
    }

    const avgScore = totalScore / members.length;
    const weightedScore = avgScore + sameDeptGradeCount * 5;

    if (weightedScore > bestOverallScore) {
      bestOverallScore = weightedScore;
      bestDorm = dorm;
      bestRoommateScores = roommateScores;
    }
  }

  if (!bestDorm) {
    const newDormId = 'd_' + nanoid(8);
    const buildings = ['1号楼', '2号楼', '3号楼', '4号楼', '5号楼'];
    const randomBuilding = buildings[Math.floor(Math.random() * buildings.length)];
    const randomFloor = Math.floor(Math.random() * 6) + 1;
    const randomRoom = String(Math.floor(Math.random() * 30) + 101);

    db.prepare(
      `INSERT INTO dormitories (id, building, roomNumber, floor, capacity, currentOccupants, facilities) 
       VALUES (?, ?, ?, ?, 4, 0, ?)`
    ).run(newDormId, randomBuilding, randomRoom, randomFloor, JSON.stringify(['空调', '书桌', '衣柜']));

    bestDorm = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(newDormId) as Dormitory;
    bestOverallScore = 50;
  }

  const myMatchScore = bestRoommateScores.size > 0 ? Math.round([...bestRoommateScores.values()].reduce((a, b) => a + b, 0) / bestRoommateScores.size) : 50;

  db.prepare(
    `INSERT INTO dorm_members (dormId, studentId, personalityTags, sleepSchedule, matchScore) 
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    bestDorm.id,
    studentId,
    JSON.stringify(finalTags),
    JSON.stringify(finalSleep),
    myMatchScore
  );

  db.prepare('UPDATE dormitories SET currentOccupants = currentOccupants + 1 WHERE id = ?').run(bestDorm.id);

  const finalRoommates = getRoommatesWithMatchScore(bestDorm.id, studentId);

  return {
    dormitory: bestDorm,
    roommates: finalRoommates,
    overallMatchScore: Math.round(bestOverallScore),
  };
}

router.get('/me', authenticate, requireRole('student'), (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const studentId = req.user.id;

  const memberRecord = db
    .prepare('SELECT * FROM dorm_members WHERE studentId = ?')
    .get(studentId) as DormMember | undefined;

  if (!memberRecord) {
    const result = assignSmartDormitory(studentId);
    if (!result) {
      res.status(404).json({ error: '智能匹配失败' });
      return;
    }

    const dorm = result.dormitory;
    res.json({
      dormitory: {
        ...dorm,
        facilities: parseJSON<string[]>(dorm.facilities, []),
        overallMatchScore: result.overallMatchScore,
      },
      roommates: result.roommates,
      overallMatchScore: result.overallMatchScore,
    });
    return;
  }

  const dormitory = db
    .prepare('SELECT * FROM dormitories WHERE id = ?')
    .get(memberRecord.dormId) as Dormitory | undefined;

  if (!dormitory) {
    res.status(404).json({ error: '宿舍不存在' });
    return;
  }

  const roommates = getRoommatesWithMatchScore(dormitory.id, studentId);
  const allScores = [...roommates.map((r) => r.matchScore), memberRecord.matchScore];
  const overallMatchScore = allScores.length > 0 ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0;

  const selfInfo = db
    .prepare('SELECT name, major, grade, avatar FROM users WHERE id = ?')
    .get(studentId) as { name: string; major: string | null; grade: string | null; avatar: string | null } | undefined;

  res.json({
    dormitory: {
      ...dormitory,
      facilities: parseJSON<string[]>(dormitory.facilities, []),
      overallMatchScore,
    },
    roommates,
    self: selfInfo
      ? {
          studentId,
          name: selfInfo.name,
          major: selfInfo.major,
          grade: selfInfo.grade,
          avatar: selfInfo.avatar,
          personalityTags: parseJSON<string[]>(memberRecord.personalityTags, []),
          sleepSchedule: parseJSON<SleepSchedule>(memberRecord.sleepSchedule, { bedTime: 23, wakeTime: 7 }),
          matchScore: memberRecord.matchScore,
        }
      : null,
    overallMatchScore,
  });
});

router.get('/:id/roommates', authenticate, (req, res) => {
  const { id } = req.params;
  const dormId = Array.isArray(id) ? id[0] : id;

  const dormitory = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(dormId) as Dormitory | undefined;
  if (!dormitory) {
    res.status(404).json({ error: '宿舍不存在' });
    return;
  }

  const roommates = getRoommatesWithMatchScore(dormId);
  res.json(roommates);
});

router.post('/smart-match', authenticate, requireRole('student'), (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const studentId = req.user.id;
  const { personalityTags, sleepSchedule } = req.body as {
    personalityTags?: string[];
    sleepSchedule?: SleepSchedule;
  };

  const existingMember = db
    .prepare('SELECT * FROM dorm_members WHERE studentId = ?')
    .get(studentId) as DormMember | undefined;

  if (existingMember) {
    const dormitory = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(existingMember.dormId) as Dormitory;
    const roommates = getRoommatesWithMatchScore(dormitory.id, studentId);
    const allScores = [...roommates.map((r) => r.matchScore), existingMember.matchScore];
    const overallMatchScore = allScores.length > 0 ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0;

    res.json({
      message: '您已分配宿舍',
      dormitory: {
        ...dormitory,
        facilities: parseJSON<string[]>(dormitory.facilities, []),
        overallMatchScore,
      },
      roommates,
      overallMatchScore,
      alreadyAssigned: true,
    });
    return;
  }

  const result = assignSmartDormitory(studentId, personalityTags, sleepSchedule);
  if (!result) {
    res.status(500).json({ error: '智能匹配失败' });
    return;
  }

  res.json({
    message: '智能匹配成功',
    dormitory: {
      ...result.dormitory,
      facilities: parseJSON<string[]>(result.dormitory.facilities, []),
      overallMatchScore: result.overallMatchScore,
    },
    roommates: result.roommates,
    overallMatchScore: result.overallMatchScore,
    alreadyAssigned: false,
  });
});

router.post('/change-request', authenticate, requireRole('student'), (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const studentId = req.user.id;
  const { reason, targetRoomId } = req.body as { reason: string; targetRoomId?: string };

  if (!reason || reason.trim() === '') {
    res.status(400).json({ error: '请填写换宿原因' });
    return;
  }

  const currentMember = db
    .prepare('SELECT * FROM dorm_members WHERE studentId = ?')
    .get(studentId) as DormMember | undefined;

  if (!currentMember) {
    res.status(400).json({ error: '您当前没有宿舍，无法申请换宿' });
    return;
  }

  const existingPending = db
    .prepare(
      "SELECT * FROM dorm_requests WHERE studentId = ? AND status IN ('pending_roommates', 'pending_admin')"
    )
    .get(studentId) as DormRequest | undefined;

  if (existingPending) {
    res.status(400).json({ error: '您已有待处理的换宿申请' });
    return;
  }

  if (targetRoomId) {
    const targetDorm = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(targetRoomId) as Dormitory | undefined;
    if (!targetDorm) {
      res.status(404).json({ error: '目标宿舍不存在' });
      return;
    }
    if (targetDorm.currentOccupants >= targetDorm.capacity) {
      res.status(400).json({ error: '目标宿舍已满' });
      return;
    }
    if (targetDorm.id === currentMember.dormId) {
      res.status(400).json({ error: '不能申请换到当前宿舍' });
      return;
    }
  }

  const requestId = 'dr_' + nanoid(10);

  db.prepare(
    `INSERT INTO dorm_requests (id, studentId, reason, targetRoomId, roommatesApproved, dormAdminApproved, status) 
     VALUES (?, ?, ?, ?, ?, 0, 'pending_roommates')`
  ).run(requestId, studentId, reason, targetRoomId || null, JSON.stringify([]));

  const currentRoommates = db
    .prepare(
      `SELECT dm.studentId, u.name 
       FROM dorm_members dm 
       JOIN users u ON dm.studentId = u.id 
       WHERE dm.dormId = ? AND dm.studentId != ?`
    )
    .all(currentMember.dormId, studentId) as Array<{ studentId: string; name: string }>;

  const applicant = db.prepare('SELECT name FROM users WHERE id = ?').get(studentId) as { name: string } | undefined;
  const applicantName = applicant?.name || '某位同学';

  for (const roommate of currentRoommates) {
    createWarning({
      type: '宿舍通知',
      level: 'blue',
      title: '室友申请换宿',
      description: `${applicantName} 申请换宿，等待您同意`,
      targetUser: roommate.studentId,
    });
  }

  const request = db.prepare('SELECT * FROM dorm_requests WHERE id = ?').get(requestId) as DormRequest;

  res.json({
    message: '换宿申请已提交，等待室友审批',
    request: {
      ...request,
      roommatesApproved: parseJSON<string[]>(request.roommatesApproved, []),
    },
  });
});

router.get('/change-requests', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const isAdmin = ['department', 'academic', 'leader', 'counselor'].includes(req.user.role);
  let requests: DormRequest[];

  if (isAdmin) {
    requests = db
      .prepare('SELECT * FROM dorm_requests ORDER BY id DESC')
      .all() as DormRequest[];
  } else {
    requests = db
      .prepare('SELECT * FROM dorm_requests WHERE studentId = ? ORDER BY id DESC')
      .all(req.user.id) as DormRequest[];
  }

  const result = requests.map((r) => {
    const student = db.prepare('SELECT name, department, major, grade FROM users WHERE id = ?').get(r.studentId) as
      | { name: string; department: string | null; major: string | null; grade: string | null }
      | undefined;

    let targetDormInfo = null;
    if (r.targetRoomId) {
      const td = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(r.targetRoomId) as Dormitory | undefined;
      if (td) {
        targetDormInfo = {
          ...td,
          facilities: parseJSON<string[]>(td.facilities, []),
        };
      }
    }

    let currentDormInfo = null;
    const currentMember = db.prepare('SELECT dormId FROM dorm_members WHERE studentId = ?').get(r.studentId) as
      | { dormId: string }
      | undefined;
    if (currentMember) {
      const cd = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(currentMember.dormId) as Dormitory | undefined;
      if (cd) {
        currentDormInfo = {
          ...cd,
          facilities: parseJSON<string[]>(cd.facilities, []),
        };
      }
    }

    return {
      ...r,
      roommatesApproved: parseJSON<string[]>(r.roommatesApproved, []),
      studentName: student?.name,
      studentDepartment: student?.department,
      studentMajor: student?.major,
      studentGrade: student?.grade,
      targetDorm: targetDormInfo,
      currentDorm: currentDormInfo,
    };
  });

  res.json(result);
});

router.post('/change-requests/:id/roommate-approve', authenticate, requireRole('student'), (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const { id } = req.params;
  const requestId = Array.isArray(id) ? id[0] : id;
  const { approve } = req.body as { approve: boolean };
  const currentUserId = req.user.id;

  const request = db.prepare('SELECT * FROM dorm_requests WHERE id = ?').get(requestId) as DormRequest | undefined;
  if (!request) {
    res.status(404).json({ error: '换宿申请不存在' });
    return;
  }

  if (request.status !== 'pending_roommates') {
    res.status(400).json({ error: '当前申请状态无需室友审批' });
    return;
  }

  const applicantMember = db
    .prepare('SELECT * FROM dorm_members WHERE studentId = ?')
    .get(request.studentId) as DormMember | undefined;

  if (!applicantMember) {
    res.status(400).json({ error: '申请人当前没有宿舍' });
    return;
  }

  const isRoommate = db
    .prepare('SELECT 1 FROM dorm_members WHERE dormId = ? AND studentId = ?')
    .get(applicantMember.dormId, currentUserId) as { '1': number } | undefined;

  if (!isRoommate || currentUserId === request.studentId) {
    res.status(403).json({ error: '您不是该申请人的室友，无权审批' });
    return;
  }

  const approvedList = parseJSON<string[]>(request.roommatesApproved, []);

  if (!approve) {
    db.prepare("UPDATE dorm_requests SET status = 'rejected' WHERE id = ?").run(requestId);

    const applicant = db.prepare('SELECT name FROM users WHERE id = ?').get(currentUserId) as { name: string } | undefined;
    createWarning({
      type: '宿舍通知',
      level: 'yellow',
      title: '换宿申请被驳回',
      description: `室友 ${applicant?.name || '某位室友'} 不同意您的换宿申请`,
      targetUser: request.studentId,
    });

    const updated = db.prepare('SELECT * FROM dorm_requests WHERE id = ?').get(requestId) as DormRequest;
    res.json({
      message: '已驳回换宿申请',
      request: {
        ...updated,
        roommatesApproved: approvedList,
      },
    });
    return;
  }

  if (approvedList.includes(currentUserId)) {
    res.status(400).json({ error: '您已经审批过此申请' });
    return;
  }

  approvedList.push(currentUserId);

  const allRoommates = db
    .prepare('SELECT studentId FROM dorm_members WHERE dormId = ? AND studentId != ?')
    .all(applicantMember.dormId, request.studentId) as Array<{ studentId: string }>;

  const allApproved = allRoommates.every((r) => approvedList.includes(r.studentId));

  if (allApproved) {
    db.prepare(
      "UPDATE dorm_requests SET roommatesApproved = ?, status = 'pending_admin' WHERE id = ?"
    ).run(JSON.stringify(approvedList), requestId);

    const applicantInfo = db.prepare('SELECT name FROM users WHERE id = ?').get(request.studentId) as
      | { name: string }
      | undefined;

    const admins = db
      .prepare(
        "SELECT id FROM users WHERE role IN ('department', 'academic', 'leader', 'counselor')"
      )
      .all() as Array<{ id: string }>;

    for (const admin of admins) {
      createWarning({
        type: '宿舍通知',
        level: 'blue',
        title: '换宿申请待审批',
        description: `${applicantInfo?.name || '某位学生'} 的换宿申请已获得全部室友同意，等待您审批`,
        targetUser: admin.id,
      });
    }
  } else {
    db.prepare('UPDATE dorm_requests SET roommatesApproved = ? WHERE id = ?').run(
      JSON.stringify(approvedList),
      requestId
    );
  }

  const updated = db.prepare('SELECT * FROM dorm_requests WHERE id = ?').get(requestId) as DormRequest;
  res.json({
    message: allApproved ? '所有室友已同意，等待管理员审批' : '已同意，等待其他室友审批',
    request: {
      ...updated,
      roommatesApproved: approvedList,
    },
    allRoommatesApproved: allApproved,
  });
});

router.post(
  '/change-requests/:id/admin-approve',
  authenticate,
  requireRole('department', 'academic', 'leader', 'counselor'),
  (req, res) => {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { id } = req.params;
    const requestId = Array.isArray(id) ? id[0] : id;
    const { approve, targetRoomId } = req.body as { approve: boolean; targetRoomId?: string };

    const request = db.prepare('SELECT * FROM dorm_requests WHERE id = ?').get(requestId) as DormRequest | undefined;
    if (!request) {
      res.status(404).json({ error: '换宿申请不存在' });
      return;
    }

    if (request.status !== 'pending_admin' && request.status !== 'pending_roommates') {
      res.status(400).json({ error: '当前申请状态不可审批' });
      return;
    }

    if (!approve) {
      db.prepare("UPDATE dorm_requests SET status = 'rejected' WHERE id = ?").run(requestId);

      createWarning({
        type: '宿舍通知',
        level: 'yellow',
        title: '换宿申请被驳回',
        description: `管理员驳回了您的换宿申请`,
        targetUser: request.studentId,
      });

      const updated = db.prepare('SELECT * FROM dorm_requests WHERE id = ?').get(requestId) as DormRequest;
      res.json({
        message: '已驳回换宿申请',
        request: {
          ...updated,
          roommatesApproved: parseJSON<string[]>(updated.roommatesApproved, []),
        },
      });
      return;
    }

    let finalTargetRoomId = targetRoomId || request.targetRoomId;

    if (!finalTargetRoomId) {
      const smartResult = assignSmartDormitory(request.studentId);
      if (!smartResult) {
        res.status(500).json({ error: '智能匹配目标宿舍失败，请指定目标宿舍' });
        return;
      }
      finalTargetRoomId = smartResult.dormitory.id;
    }

    const targetDorm = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(finalTargetRoomId) as Dormitory | undefined;
    if (!targetDorm) {
      res.status(404).json({ error: '目标宿舍不存在' });
      return;
    }
    if (targetDorm.currentOccupants >= targetDorm.capacity) {
      res.status(400).json({ error: '目标宿舍已满' });
      return;
    }

    const oldMember = db
      .prepare('SELECT * FROM dorm_members WHERE studentId = ?')
      .get(request.studentId) as DormMember | undefined;

    if (!oldMember) {
      res.status(400).json({ error: '申请人当前没有宿舍' });
      return;
    }

    const oldDormId = oldMember.dormId;

    if (oldDormId === finalTargetRoomId) {
      res.status(400).json({ error: '不能换到当前宿舍' });
      return;
    }

    const oldRoommates = db
      .prepare(
        `SELECT dm.studentId, u.name 
         FROM dorm_members dm 
         JOIN users u ON dm.studentId = u.id 
         WHERE dm.dormId = ? AND dm.studentId != ?`
      )
      .all(oldDormId, request.studentId) as Array<{ studentId: string; name: string }>;

    const applicantInfo = db.prepare('SELECT name, department, grade FROM users WHERE id = ?').get(request.studentId) as
      | { name: string; department: string | null; grade: string | null }
      | undefined;

    const targetRoommates = db
      .prepare(
        `SELECT dm.studentId, u.name, dm.personalityTags, dm.sleepSchedule, u.department, u.grade 
         FROM dorm_members dm 
         JOIN users u ON dm.studentId = u.id 
         WHERE dm.dormId = ?`
      )
      .all(finalTargetRoomId) as Array<{
      studentId: string;
      name: string;
      personalityTags: string;
      sleepSchedule: string;
      department: string | null;
      grade: string | null;
    }>;

    const myOldInfo = db
      .prepare('SELECT personalityTags, sleepSchedule FROM dorm_members WHERE studentId = ?')
      .get(request.studentId) as { personalityTags: string; sleepSchedule: string } | undefined;

    const myTags = parseJSON<string[]>(myOldInfo?.personalityTags, []);
    const mySleep = parseJSON<SleepSchedule>(myOldInfo?.sleepSchedule, { bedTime: 23, wakeTime: 7 });

    let newMatchScore = 50;
    if (targetRoommates.length > 0) {
      const scores = targetRoommates.map((tr) =>
        calculateMatchScore(
          {
            personalityTags: myTags,
            sleepSchedule: mySleep,
            department: applicantInfo?.department,
            grade: applicantInfo?.grade,
          },
          {
            personalityTags: parseJSON<string[]>(tr.personalityTags, []),
            sleepSchedule: parseJSON<SleepSchedule>(tr.sleepSchedule, { bedTime: 23, wakeTime: 7 }),
            department: tr.department,
            grade: tr.grade,
          }
        )
      );
      newMatchScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    }

    const updateStmt = db.transaction(() => {
      db.prepare('UPDATE dormitories SET currentOccupants = currentOccupants - 1 WHERE id = ?').run(oldDormId);
      db.prepare('DELETE FROM dorm_members WHERE studentId = ?').run(request.studentId);
      db.prepare('UPDATE dormitories SET currentOccupants = currentOccupants + 1 WHERE id = ?').run(finalTargetRoomId);
      db.prepare(
        `INSERT INTO dorm_members (dormId, studentId, personalityTags, sleepSchedule, matchScore) 
         VALUES (?, ?, ?, ?, ?)`
      ).run(finalTargetRoomId, request.studentId, JSON.stringify(myTags), JSON.stringify(mySleep), newMatchScore);
      db.prepare("UPDATE dorm_requests SET status = 'approved', targetRoomId = ?, dormAdminApproved = 1 WHERE id = ?").run(
        finalTargetRoomId,
        requestId
      );
    });

    updateStmt();

    for (const oldRm of oldRoommates) {
      createWarning({
        type: '宿舍通知',
        level: 'blue',
        title: '室友已换宿',
        description: `${applicantInfo?.name || '某位室友'} 已换宿到其他房间`,
        targetUser: oldRm.studentId,
      });
    }

    for (const newRm of targetRoommates) {
      createWarning({
        type: '宿舍通知',
        level: 'blue',
        title: '新室友入住',
        description: `${applicantInfo?.name || '某位新同学'} 已换宿到你们房间`,
        targetUser: newRm.studentId,
      });
    }

    createWarning({
      type: '宿舍通知',
      level: 'blue',
      title: '换宿申请已通过',
      description: `您的换宿申请已通过，已分配到 ${targetDorm.building} ${targetDorm.roomNumber}`,
      targetUser: request.studentId,
    });

    const updated = db.prepare('SELECT * FROM dorm_requests WHERE id = ?').get(requestId) as DormRequest;
    const finalDorm = db.prepare('SELECT * FROM dormitories WHERE id = ?').get(finalTargetRoomId) as Dormitory;

    res.json({
      message: '换宿已完成',
      request: {
        ...updated,
        roommatesApproved: parseJSON<string[]>(updated.roommatesApproved, []),
      },
      newDormitory: {
        ...finalDorm,
        facilities: parseJSON<string[]>(finalDorm.facilities, []),
      },
    });
  }
);

router.get(
  '/overview',
  authenticate,
  requireRole('department', 'academic', 'leader', 'counselor'),
  (_req, res) => {
    const allDorms = db.prepare('SELECT * FROM dormitories').all() as Dormitory[];

    const buildingMap = new Map<
      string,
      {
        building: string;
        totalRooms: number;
        occupiedRooms: number;
        emptyRooms: number;
        totalBeds: number;
        occupiedBeds: number;
        occupancyRate: number;
      }
    >();

    for (const dorm of allDorms) {
      const existing = buildingMap.get(dorm.building) || {
        building: dorm.building,
        totalRooms: 0,
        occupiedRooms: 0,
        emptyRooms: 0,
        totalBeds: 0,
        occupiedBeds: 0,
        occupancyRate: 0,
      };

      existing.totalRooms += 1;
      existing.totalBeds += dorm.capacity;
      existing.occupiedBeds += dorm.currentOccupants;

      if (dorm.currentOccupants === 0) {
        existing.emptyRooms += 1;
      } else {
        existing.occupiedRooms += 1;
      }

      buildingMap.set(dorm.building, existing);
    }

    const buildings = [...buildingMap.values()].map((b) => ({
      ...b,
      occupancyRate: b.totalBeds > 0 ? Math.round((b.occupiedBeds / b.totalBeds) * 100) : 0,
    }));

    const pendingCount = db
      .prepare(
        "SELECT COUNT(*) as count FROM dorm_requests WHERE status IN ('pending_roommates', 'pending_admin')"
      )
      .get() as { count: number };

    const totalBeds = buildings.reduce((s, b) => s + b.totalBeds, 0);
    const totalOccupied = buildings.reduce((s, b) => s + b.occupiedBeds, 0);
    const totalRooms = buildings.reduce((s, b) => s + b.totalRooms, 0);
    const totalEmpty = buildings.reduce((s, b) => s + b.emptyRooms, 0);

    res.json({
      buildings,
      summary: {
        totalBuildings: buildings.length,
        totalRooms,
        emptyRooms: totalEmpty,
        totalBeds,
        occupiedBeds: totalOccupied,
        overallOccupancyRate: totalBeds > 0 ? Math.round((totalOccupied / totalBeds) * 100) : 0,
        pendingChangeRequests: pendingCount.count,
      },
    });
  }
);

export default router;
