import { Router } from 'express';
import db from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import { nanoid, createWarning } from '../utils/helpers';
import type { UserRole } from '../types';

const router = Router();

type StatusChangeType = 'transfer_major' | 'suspension' | 'reinstatement';
type ApprovalStage = 'counselor' | 'department' | 'academic' | 'done';

const STAGE_ORDER: ApprovalStage[] = ['counselor', 'department', 'academic'];

const getNextStage = (current: ApprovalStage): ApprovalStage | null => {
  const idx = STAGE_ORDER.indexOf(current as 'counselor' | 'department' | 'academic');
  if (idx === -1 || idx >= STAGE_ORDER.length - 1) return null;
  return STAGE_ORDER[idx + 1];
};

const getStageRole = (stage: ApprovalStage): UserRole | null => {
  if (stage === 'counselor') return 'counselor';
  if (stage === 'department') return 'department';
  if (stage === 'academic') return 'academic';
  return null;
};

const getTypeLabel = (type: StatusChangeType): string => {
  if (type === 'transfer_major') return '转专业';
  if (type === 'suspension') return '休学';
  return '复学';
};

const getStageLabel = (stage: ApprovalStage): string => {
  if (stage === 'counselor') return '辅导员';
  if (stage === 'department') return '院系教务';
  if (stage === 'academic') return '教务处';
  return '已完成';
};

interface StatusRequestDB {
  id: string;
  studentId: string;
  type: StatusChangeType;
  reason: string;
  attachments: string;
  currentStage: ApprovalStage;
  finalStatus: string | null;
  createdAt: number;
}

interface ApprovalDB {
  id: number;
  requestId: string;
  stage: ApprovalStage;
  approverId: string;
  approverName: string;
  status: 'pending' | 'approved' | 'rejected' | 'overridden';
  comment: string | null;
  deadline: number;
  decidedAt: number | null;
  overridden: number;
}

interface UserDB {
  id: string;
  name: string;
  role: UserRole;
  department: string | null;
  studentId: string | null;
  major: string | null;
  grade: string | null;
}

const buildRequestWithApprovals = (reqRow: StatusRequestDB) => {
  const student = db.prepare('SELECT name, department, major, grade, studentId FROM users WHERE id = ?').get(reqRow.studentId) as UserDB | undefined;
  const approvals = db
    .prepare('SELECT * FROM approvals WHERE requestId = ? ORDER BY id')
    .all(reqRow.id) as ApprovalDB[];

  return {
    id: reqRow.id,
    studentId: reqRow.studentId,
    studentName: student?.name ?? '',
    studentNo: student?.studentId ?? '',
    department: student?.department ?? '',
    major: student?.major ?? '',
    grade: student?.grade ?? '',
    type: reqRow.type,
    typeLabel: getTypeLabel(reqRow.type),
    reason: reqRow.reason,
    attachments: reqRow.attachments ? JSON.parse(reqRow.attachments) : [],
    currentStage: reqRow.currentStage,
    currentStageLabel: getStageLabel(reqRow.currentStage),
    finalStatus: reqRow.finalStatus,
    createdAt: reqRow.createdAt,
    approvals: approvals.map(a => ({
      id: a.id,
      stage: a.stage,
      stageLabel: getStageLabel(a.stage),
      approverId: a.approverId,
      approverName: a.approverName,
      status: a.status,
      comment: a.comment,
      deadline: a.deadline,
      decidedAt: a.decidedAt,
      overridden: a.overridden === 1,
    })),
  };
};

router.post('/', authenticate, requireRole('student'), (req, res) => {
  const { type, reason, attachments } = req.body as {
    type: StatusChangeType;
    reason: string;
    attachments?: string[];
  };

  if (!['transfer_major', 'suspension', 'reinstatement'].includes(type)) {
    res.status(400).json({ error: '申请类型无效' });
    return;
  }
  if (!reason || typeof reason !== 'string') {
    res.status(400).json({ error: '请填写申请原因' });
    return;
  }

  const studentId = req.user!.id;
  const requestId = 'sr_' + nanoid(10);
  const now = Date.now();

  const tx = db.transaction(() => {
    db.prepare(
      'INSERT INTO status_requests (id, studentId, type, reason, attachments, currentStage, finalStatus, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      requestId,
      studentId,
      type,
      reason,
      attachments ? JSON.stringify(attachments) : null,
      'counselor',
      null,
      now
    );

    const stages: ApprovalStage[] = ['counselor', 'department', 'academic'];
    const insertApproval = db.prepare(
      'INSERT INTO approvals (requestId, stage, approverId, approverName, status, deadline, overridden) VALUES (?, ?, ?, ?, ?, ?, 0)'
    );

    for (const stage of stages) {
      const role = getStageRole(stage)!;
      let approver = db.prepare('SELECT id, name FROM users WHERE role = ? LIMIT 1').get(role) as UserDB | undefined;

      if (stage === 'counselor' || stage === 'department') {
        const student = db.prepare('SELECT department FROM users WHERE id = ?').get(studentId) as { department: string | null } | undefined;
        if (student?.department) {
          const deptApprover = db
            .prepare('SELECT id, name FROM users WHERE role = ? AND department = ? LIMIT 1')
            .get(role, student.department) as UserDB | undefined;
          if (deptApprover) approver = deptApprover;
        }
      }

      insertApproval.run(
        requestId,
        stage,
        approver?.id ?? '',
        approver?.name ?? '',
        'pending',
        now + 48 * 3600 * 1000
      );
    }
  });

  tx();

  const newReq = db.prepare('SELECT * FROM status_requests WHERE id = ?').get(requestId) as StatusRequestDB;
  res.json(buildRequestWithApprovals(newReq));
});

router.get('/me', authenticate, requireRole('student'), (req, res) => {
  const studentId = req.user!.id;
  const rows = db
    .prepare('SELECT * FROM status_requests WHERE studentId = ? ORDER BY createdAt DESC')
    .all(studentId) as StatusRequestDB[];

  res.json(rows.map(r => buildRequestWithApprovals(r)));
});

router.get('/pending', authenticate, requireRole('counselor', 'department', 'academic'), (req, res) => {
  const role = req.user!.role as ApprovalStage;
  const userId = req.user!.id;

  const rows = db
    .prepare(
      `SELECT sr.* FROM status_requests sr
       JOIN approvals a ON sr.id = a.requestId
       WHERE a.stage = ? AND a.status = 'pending' AND (a.approverId = ? OR a.approverId = '')
       AND sr.currentStage = ?
       ORDER BY sr.createdAt DESC`
    )
    .all(role, userId, role) as StatusRequestDB[];

  res.json(rows.map(r => buildRequestWithApprovals(r)));
});

router.get('/', authenticate, requireRole('department', 'academic', 'leader'), (req, res) => {
  const userRole = req.user!.role;
  const userDept = req.user!.department;

  let rows: StatusRequestDB[];
  if (userRole === 'academic' || userRole === 'leader') {
    rows = db.prepare('SELECT * FROM status_requests ORDER BY createdAt DESC').all() as StatusRequestDB[];
  } else {
    rows = db
      .prepare(
        `SELECT sr.* FROM status_requests sr
         JOIN users u ON sr.studentId = u.id
         WHERE u.department = ?
         ORDER BY sr.createdAt DESC`
      )
      .all(userDept) as StatusRequestDB[];
  }

  res.json(rows.map(r => buildRequestWithApprovals(r)));
});

router.post('/:id/approve', authenticate, requireRole('counselor', 'department', 'academic'), (req, res) => {
  const { id } = req.params;
  const { comment } = req.body as { comment?: string };
  const userId = req.user!.id;
  const userRole = req.user!.role as ApprovalStage;

  const request = db.prepare('SELECT * FROM status_requests WHERE id = ?').get(id) as StatusRequestDB | undefined;
  if (!request) {
    res.status(404).json({ error: '申请不存在' });
    return;
  }

  if (request.currentStage !== userRole) {
    res.status(403).json({ error: '当前审批阶段不匹配' });
    return;
  }

  const approval = db
    .prepare("SELECT * FROM approvals WHERE requestId = ? AND stage = ? AND status = 'pending'")
    .get(id, userRole) as ApprovalDB | undefined;
  if (!approval) {
    res.status(400).json({ error: '没有待审批的记录' });
    return;
  }
  if (approval.approverId && approval.approverId !== userId) {
    res.status(403).json({ error: '您不是该申请的审批人' });
    return;
  }

  const now = Date.now();
  const tx = db.transaction(() => {
    db.prepare("UPDATE approvals SET status = 'approved', comment = ?, decidedAt = ? WHERE id = ?").run(
      comment ?? '',
      now,
      approval.id
    );

    if (userRole === 'academic') {
      db.prepare("UPDATE status_requests SET finalStatus = 'approved', currentStage = 'done' WHERE id = ?").run(id);
      createWarning({
        type: 'status_approval',
        level: 'blue',
        title: `学籍异动审批通过 - ${getTypeLabel(request.type)}`,
        description: `您的${getTypeLabel(request.type)}申请已通过教务处审批，流程已完成。`,
        targetUser: request.studentId,
      });
    } else {
      const nextStage = getNextStage(userRole)!;
      db.prepare('UPDATE status_requests SET currentStage = ? WHERE id = ?').run(nextStage, id);

      const nextApproval = db
        .prepare('SELECT approverId FROM approvals WHERE requestId = ? AND stage = ?')
        .get(id, nextStage) as { approverId: string } | undefined;
      if (nextApproval?.approverId) {
        createWarning({
          type: 'status_approval',
          level: 'yellow',
          title: `待审批提醒 - ${getTypeLabel(request.type)}`,
          description: `有新的${getTypeLabel(request.type)}申请需要您审批，请及时处理。`,
          targetUser: nextApproval.approverId,
        });
      }

      createWarning({
        type: 'status_approval',
        level: 'blue',
        title: `审批通过 - ${getTypeLabel(request.type)}`,
        description: `您的${getTypeLabel(request.type)}申请已通过${getStageLabel(userRole)}审批，进入${getStageLabel(nextStage)}阶段。`,
        targetUser: request.studentId,
      });
    }
  });

  tx();

  const updated = db.prepare('SELECT * FROM status_requests WHERE id = ?').get(id) as StatusRequestDB;
  res.json(buildRequestWithApprovals(updated));
});

router.post('/:id/reject', authenticate, requireRole('counselor', 'department', 'academic'), (req, res) => {
  const { id } = req.params;
  const { comment } = req.body as { comment?: string };
  const userId = req.user!.id;
  const userRole = req.user!.role as ApprovalStage;

  const request = db.prepare('SELECT * FROM status_requests WHERE id = ?').get(id) as StatusRequestDB | undefined;
  if (!request) {
    res.status(404).json({ error: '申请不存在' });
    return;
  }

  if (request.currentStage !== userRole) {
    res.status(403).json({ error: '当前审批阶段不匹配' });
    return;
  }

  const approval = db
    .prepare("SELECT * FROM approvals WHERE requestId = ? AND stage = ? AND status = 'pending'")
    .get(id, userRole) as ApprovalDB | undefined;
  if (!approval) {
    res.status(400).json({ error: '没有待审批的记录' });
    return;
  }
  if (approval.approverId && approval.approverId !== userId) {
    res.status(403).json({ error: '您不是该申请的审批人' });
    return;
  }

  const now = Date.now();
  const tx = db.transaction(() => {
    db.prepare("UPDATE approvals SET status = 'rejected', comment = ?, decidedAt = ? WHERE id = ?").run(
      comment ?? '',
      now,
      approval.id
    );
    db.prepare("UPDATE status_requests SET finalStatus = 'rejected', currentStage = 'done' WHERE id = ?").run(id);

    createWarning({
      type: 'status_approval',
      level: 'red',
      title: `审批被驳回 - ${getTypeLabel(request.type)}`,
      description: `您的${getTypeLabel(request.type)}申请在${getStageLabel(userRole)}阶段被驳回${comment ? '，原因：' + comment : ''}。`,
      targetUser: request.studentId,
    });
  });

  tx();

  const updated = db.prepare('SELECT * FROM status_requests WHERE id = ?').get(id) as StatusRequestDB;
  res.json(buildRequestWithApprovals(updated));
});

export const processTimeouts = () => {
  const now = Date.now();
  const pending = db
    .prepare(
      "SELECT * FROM approvals WHERE status = 'pending' AND deadline < ? AND overridden = 0"
    )
    .all(now) as ApprovalDB[];

  if (pending.length === 0) return { processed: 0 };

  let processed = 0;

  for (const approval of pending) {
    const request = db.prepare('SELECT * FROM status_requests WHERE id = ?').get(approval.requestId) as StatusRequestDB | undefined;
    if (!request) continue;
    if (request.currentStage !== approval.stage) continue;

    const tx = db.transaction(() => {
      db.prepare("UPDATE approvals SET status = 'overridden', overridden = 1, decidedAt = ? WHERE id = ?").run(
        now,
        approval.id
      );

      const nextStage = getNextStage(approval.stage);
      if (nextStage) {
        db.prepare('UPDATE status_requests SET currentStage = ? WHERE id = ?').run(nextStage, approval.requestId);

        const nextApproval = db
          .prepare('SELECT approverId FROM approvals WHERE requestId = ? AND stage = ?')
          .get(approval.requestId, nextStage) as { approverId: string } | undefined;
        if (nextApproval?.approverId) {
          createWarning({
            type: 'status_escalation',
            level: 'yellow',
            title: `审批超时越级提醒 - ${getTypeLabel(request.type)}`,
            description: `一份${getTypeLabel(request.type)}申请因${getStageLabel(approval.stage)}审批超时，已自动越级到${getStageLabel(nextStage)}，请您及时审批。`,
            targetUser: nextApproval.approverId,
          });
        }
      } else {
        db.prepare("UPDATE status_requests SET finalStatus = 'approved', currentStage = 'done' WHERE id = ?").run(
          approval.requestId
        );
      }

      const student = db.prepare('SELECT name FROM users WHERE id = ?').get(request.studentId) as { name: string } | undefined;
      if (student) {
        createWarning({
          type: 'status_escalation',
          level: 'blue',
          title: `审批超时自动越级 - ${getTypeLabel(request.type)}`,
          description: `您的${getTypeLabel(request.type)}申请因${getStageLabel(approval.stage)}审批超时，已自动越级${nextStage ? '到' + getStageLabel(nextStage) : '并完成审批'}。`,
          targetUser: request.studentId,
        });
      }
    });

    tx();
    processed++;
  }

  return { processed };
};

router.post('/process-timeouts', (_req, res) => {
  const result = processTimeouts();
  res.json(result);
});

export default router;
