import cron from 'node-cron';
import db from '../db';
import { createWarning } from '../utils/helpers';

type ApprovalStage = 'counselor' | 'department' | 'academic' | 'done';
type StatusChangeType = 'transfer_major' | 'suspension' | 'reinstatement';

const STAGE_ORDER: ('counselor' | 'department' | 'academic')[] = ['counselor', 'department', 'academic'];

const getNextStage = (current: ApprovalStage): ApprovalStage | null => {
  const idx = STAGE_ORDER.indexOf(current as 'counselor' | 'department' | 'academic');
  if (idx === -1 || idx >= STAGE_ORDER.length - 1) return null;
  return STAGE_ORDER[idx + 1];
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
  currentStage: ApprovalStage;
}

interface ApprovalDB {
  id: number;
  requestId: string;
  stage: ApprovalStage;
  status: string;
  overridden: number;
}

export const checkAndEscalateApprovals = () => {
  const now = Date.now();
  const pending = db
    .prepare(
      "SELECT * FROM approvals WHERE status = 'pending' AND deadline < ? AND overridden = 0"
    )
    .all(now) as ApprovalDB[];

  if (pending.length === 0) {
    return { processed: 0 };
  }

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

      createWarning({
        type: 'status_escalation',
        level: 'blue',
        title: `审批超时自动越级 - ${getTypeLabel(request.type)}`,
        description: `您的${getTypeLabel(request.type)}申请因${getStageLabel(approval.stage)}审批超时，已自动越级${nextStage ? '到' + getStageLabel(nextStage) : '并完成审批'}。`,
        targetUser: request.studentId,
      });
    });

    tx();
    processed++;
  }

  console.log(`[approvalCron] 处理了 ${processed} 条超时审批记录`);
  return { processed };
};

export const startApprovalCron = () => {
  cron.schedule('*/10 * * * *', () => {
    try {
      checkAndEscalateApprovals();
    } catch (err) {
      console.error('[approvalCron] 执行超时检查出错:', err);
    }
  });

  console.log('[approvalCron] 学籍异动审批超时定时器已启动 (每10分钟执行一次)');
};
