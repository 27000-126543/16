import { Router, Request, Response } from 'express';
import db from '../db';
import { authenticate, requireRole } from '../middleware/auth';
import { nanoid, createWarning, calculateGPA } from '../utils/helpers';

const router = Router();

interface ScholarshipRow {
  id: string;
  name: string;
  level: string;
  amount: number;
  quota: number;
  deadline: number;
  description: string;
}

interface ApplicationRow {
  id: string;
  scholarshipId: string;
  studentId: string;
  studentName: string;
  comprehensiveScore: number;
  ranking: number | null;
  materials: string | null;
  publicityStage: string;
  appealId: string | null;
}

interface UserRow {
  id: string;
  name: string;
  role: string;
  department: string;
  studentId: string;
  major: string;
  grade: string;
  classId: string;
}

interface GradeRow {
  id: string;
  studentId: string;
  score: number;
  credit: number;
  isPassed: number;
}

interface AppealRow {
  id: string;
  applicationId: string;
  content: string;
  assignedTo: string;
  status: string;
  response: string | null;
  createdAt: number;
}

const computeComprehensiveScore = (studentId: string): number => {
  const grades = db
    .prepare('SELECT * FROM grades WHERE studentId = ?')
    .all(studentId) as GradeRow[];
  const passedGrades = grades.filter((g) => g.isPassed === 1);
  const gpa = calculateGPA(passedGrades.map((g) => ({ score: g.score, credit: g.credit })));

  const gpaScore = gpa * 40;
  const moralScore = 25 + Math.floor(Math.random() * 11);
  const sportsScore = 20 + Math.floor(Math.random() * 6);
  const innovationScore = 10 + Math.floor(Math.random() * 16);

  return Math.round((gpaScore + moralScore + sportsScore + innovationScore) * 100) / 100;
};

const updateRankings = (scholarshipId: string) => {
  const applications = db
    .prepare(
      "SELECT * FROM scholarship_applications WHERE scholarshipId = ? AND publicityStage != 'rejected' ORDER BY comprehensiveScore DESC"
    )
    .all(scholarshipId) as ApplicationRow[];

  applications.forEach((app, index) => {
    db.prepare('UPDATE scholarship_applications SET ranking = ? WHERE id = ?').run(
      index + 1,
      app.id
    );
  });
};

const autoAdvanceStage = (scholarshipId: string) => {
  const scholarship = db
    .prepare('SELECT * FROM scholarships WHERE id = ?')
    .get(scholarshipId) as ScholarshipRow | undefined;
  if (!scholarship) return;

  const now = Date.now();
  const deadline = scholarship.deadline;

  const applications = db
    .prepare(
      "SELECT * FROM scholarship_applications WHERE scholarshipId = ? AND publicityStage IN ('primary', 'secondary')"
    )
    .all(scholarshipId) as ApplicationRow[];

  if (applications.length === 0) return;

  const daysSinceDeadline = Math.floor((now - deadline) / (24 * 3600 * 1000));

  if (daysSinceDeadline >= 7) {
    const primaryApps = applications.filter((a) => a.publicityStage === 'primary');
    if (primaryApps.length > 0) {
      db.prepare(
        "UPDATE scholarship_applications SET publicityStage = 'secondary' WHERE scholarshipId = ? AND publicityStage = 'primary'"
      ).run(scholarshipId);
    }
  }

  if (daysSinceDeadline >= 14) {
    const secondaryApps = applications.filter((a) => a.publicityStage === 'secondary');
    if (secondaryApps.length > 0) {
      const tx = db.transaction(() => {
        db.prepare(
          "UPDATE scholarship_applications SET publicityStage = 'final' WHERE scholarshipId = ? AND publicityStage = 'secondary'"
        ).run(scholarshipId);

        updateRankings(scholarshipId);

        const updatedApps = db
          .prepare(
            "SELECT * FROM scholarship_applications WHERE scholarshipId = ? AND publicityStage = 'final' ORDER BY ranking ASC"
          )
          .all(scholarshipId) as ApplicationRow[];

        const selectedApps = updatedApps.slice(0, scholarship.quota);
        for (const app of selectedApps) {
          createWarning({
            type: 'scholarship',
            level: 'yellow',
            title: '奖学金入选通知',
            description: `恭喜！您已入选「${scholarship.name}」，请留意后续通知`,
            targetUser: app.studentId,
          });
        }
      });
      tx();
    }
  }
};

router.get('/', authenticate, (req: Request, res: Response) => {
  const scholarships = db.prepare('SELECT * FROM scholarships').all() as ScholarshipRow[];
  const isStudent = req.user!.role === 'student';
  const studentId = req.user!.id;

  const result = scholarships.map((s) => {
    const appliedCount = db
      .prepare('SELECT COUNT(*) as count FROM scholarship_applications WHERE scholarshipId = ?')
      .get(s.id) as { count: number };

    const item: Record<string, unknown> = {
      id: s.id,
      name: s.name,
      level: s.level,
      amount: s.amount,
      quota: s.quota,
      deadline: s.deadline,
      description: s.description,
      applied: appliedCount.count,
      remaining: Math.max(0, s.quota - appliedCount.count),
    };

    if (isStudent) {
      const myApp = db
        .prepare(
          'SELECT * FROM scholarship_applications WHERE scholarshipId = ? AND studentId = ?'
        )
        .get(s.id, studentId) as ApplicationRow | undefined;

      item.hasApplied = !!myApp;

      const comprehensiveScore = computeComprehensiveScore(studentId);
      item.myComprehensiveScore = comprehensiveScore;

      const allApps = db
        .prepare(
          "SELECT * FROM scholarship_applications WHERE scholarshipId = ? AND publicityStage != 'rejected'"
        )
        .all(s.id) as ApplicationRow[];
      allApps.push({
        id: 'temp',
        scholarshipId: s.id,
        studentId,
        studentName: '',
        comprehensiveScore,
        ranking: null,
        materials: null,
        publicityStage: 'primary',
        appealId: null,
      });
      allApps.sort((a, b) => b.comprehensiveScore - a.comprehensiveScore);
      const myRank = allApps.findIndex((a) => a.studentId === studentId) + 1;
      item.myRanking = myRank;
    }

    return item;
  });

  res.json(result);
});

router.get('/:id', authenticate, (req: Request, res: Response) => {
  const id = req.params.id as string;
  const scholarship = db.prepare('SELECT * FROM scholarships WHERE id = ?').get(
    id
  ) as ScholarshipRow | undefined;

  if (!scholarship) {
    res.status(404).json({ error: '奖学金不存在' });
    return;
  }

  const appliedCount = db
    .prepare('SELECT COUNT(*) as count FROM scholarship_applications WHERE scholarshipId = ?')
    .get(id) as { count: number };

  const result: Record<string, unknown> = {
    ...scholarship,
    applied: appliedCount.count,
    remaining: Math.max(0, scholarship.quota - appliedCount.count),
  };

  const canSeeApplications = ['department', 'academic', 'leader'].includes(req.user!.role);
  if (canSeeApplications) {
    autoAdvanceStage(id);
    const applications = db
      .prepare(
        `SELECT sa.*, u.department, u.major, u.grade, u.classId 
         FROM scholarship_applications sa 
         LEFT JOIN users u ON sa.studentId = u.id 
         WHERE sa.scholarshipId = ? 
         ORDER BY sa.comprehensiveScore DESC`
      )
      .all(id) as Array<
      ApplicationRow & { department?: string; major?: string; grade?: string; classId?: string }
    >;

    result.applications = applications.map((a) => ({
      id: a.id,
      studentId: a.studentId,
      studentName: a.studentName,
      department: a.department,
      major: a.major,
      grade: a.grade,
      classId: a.classId,
      comprehensiveScore: a.comprehensiveScore,
      ranking: a.ranking,
      materials: a.materials ? JSON.parse(a.materials) : [],
      publicityStage: a.publicityStage,
    }));
  }

  res.json(result);
});

router.post('/:id/apply', authenticate, requireRole('student'), (req: Request, res: Response) => {
  const scholarshipId = req.params.id as string;
  const studentId = req.user!.id;
  const { materials } = req.body;

  const scholarship = db.prepare('SELECT * FROM scholarships WHERE id = ?').get(
    scholarshipId
  ) as ScholarshipRow | undefined;
  if (!scholarship) {
    res.status(404).json({ error: '奖学金不存在' });
    return;
  }

  const now = Date.now();
  if (now > scholarship.deadline) {
    res.status(400).json({ error: '申请已截止' });
    return;
  }

  const existing = db
    .prepare(
      'SELECT * FROM scholarship_applications WHERE scholarshipId = ? AND studentId = ?'
    )
    .get(scholarshipId, studentId) as ApplicationRow | undefined;
  if (existing) {
    res.status(400).json({ error: '已申请该奖学金' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as
    | UserRow
    | undefined;
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }

  const comprehensiveScore = computeComprehensiveScore(studentId);
  const applicationId = 'sa_' + nanoid(10);

  db.prepare(
    `INSERT INTO scholarship_applications 
     (id, scholarshipId, studentId, studentName, comprehensiveScore, ranking, materials, publicityStage, appealId)
     VALUES (?, ?, ?, ?, ?, NULL, ?, 'primary', NULL)`
  ).run(
    applicationId,
    scholarshipId,
    studentId,
    user.name,
    comprehensiveScore,
    materials ? JSON.stringify(materials) : null
  );

  updateRankings(scholarshipId);

  const newApp = db.prepare('SELECT * FROM scholarship_applications WHERE id = ?').get(
    applicationId
  ) as ApplicationRow;

  res.json({
    id: newApp.id,
    scholarshipId: newApp.scholarshipId,
    studentId: newApp.studentId,
    studentName: newApp.studentName,
    comprehensiveScore: newApp.comprehensiveScore,
    ranking: newApp.ranking,
    materials: newApp.materials ? JSON.parse(newApp.materials) : [],
    publicityStage: newApp.publicityStage,
  });
});

router.get('/:id/ranking', authenticate, (req: Request, res: Response) => {
  const scholarshipId = req.params.id as string;

  const scholarship = db.prepare('SELECT * FROM scholarships WHERE id = ?').get(
    scholarshipId
  ) as ScholarshipRow | undefined;
  if (!scholarship) {
    res.status(404).json({ error: '奖学金不存在' });
    return;
  }

  autoAdvanceStage(scholarshipId);
  updateRankings(scholarshipId);

  const applications = db
    .prepare(
      `SELECT sa.*, u.department 
       FROM scholarship_applications sa 
       LEFT JOIN users u ON sa.studentId = u.id 
       WHERE sa.scholarshipId = ? AND sa.publicityStage != 'rejected'
       ORDER BY sa.comprehensiveScore DESC 
       LIMIT 30`
    )
    .all(scholarshipId) as Array<ApplicationRow & { department?: string }>;

  const result = applications.map((a, index) => ({
    rank: index + 1,
    applicationId: a.id,
    studentId: a.studentId,
    studentName: a.studentName,
    department: a.department,
    comprehensiveScore: a.comprehensiveScore,
    publicityStage: a.publicityStage,
  }));

  res.json(result);
});

router.post(
  '/:id/advance-stage',
  authenticate,
  requireRole('department', 'academic'),
  (req: Request, res: Response) => {
    const scholarshipId = req.params.id as string;
    const { stage } = req.body as { stage: 'primary' | 'secondary' | 'final' };

    if (!stage || !['primary', 'secondary', 'final'].includes(stage)) {
      res.status(400).json({ error: '无效的公示阶段' });
      return;
    }

    const scholarship = db.prepare('SELECT * FROM scholarships WHERE id = ?').get(
      scholarshipId
    ) as ScholarshipRow | undefined;
    if (!scholarship) {
      res.status(404).json({ error: '奖学金不存在' });
      return;
    }

    const tx = db.transaction(() => {
      if (stage === 'primary') {
        db.prepare(
          "UPDATE scholarship_applications SET publicityStage = 'primary' WHERE scholarshipId = ? AND publicityStage NOT IN ('rejected', 'final')"
        ).run(scholarshipId);
      } else if (stage === 'secondary') {
        db.prepare(
          "UPDATE scholarship_applications SET publicityStage = 'secondary' WHERE scholarshipId = ? AND publicityStage = 'primary'"
        ).run(scholarshipId);
      } else if (stage === 'final') {
        db.prepare(
          "UPDATE scholarship_applications SET publicityStage = 'final' WHERE scholarshipId = ? AND publicityStage IN ('primary', 'secondary')"
        ).run(scholarshipId);

        updateRankings(scholarshipId);

        const selectedApps = db
          .prepare(
            "SELECT * FROM scholarship_applications WHERE scholarshipId = ? AND publicityStage = 'final' ORDER BY ranking ASC"
          )
          .all(scholarshipId) as ApplicationRow[];

        const quotaApps = selectedApps.slice(0, scholarship.quota);
        for (const app of quotaApps) {
          createWarning({
            type: 'scholarship',
            level: 'yellow',
            title: '奖学金入选通知',
            description: `恭喜！您已入选「${scholarship.name}」，请留意后续通知`,
            targetUser: app.studentId,
          });
        }
      }
    });
    tx();

    res.json({ ok: true, stage });
  }
);

router.post(
  '/applications/:id/appeal',
  authenticate,
  requireRole('student'),
  (req: Request, res: Response) => {
    const applicationId = req.params.id as string;
    const { content } = req.body as { content: string };
    const studentId = req.user!.id;

    if (!content) {
      res.status(400).json({ error: '申诉内容不能为空' });
      return;
    }

    const application = db.prepare('SELECT * FROM scholarship_applications WHERE id = ?').get(
      applicationId
    ) as ApplicationRow | undefined;
    if (!application) {
      res.status(404).json({ error: '申请记录不存在' });
      return;
    }

    if (application.studentId !== studentId) {
      res.status(403).json({ error: '无权申诉该申请' });
      return;
    }

    const existingAppeal = db
      .prepare("SELECT * FROM appeals WHERE applicationId = ? AND status != 'resolved' AND status != 'rejected'")
      .get(applicationId) as AppealRow | undefined;
    if (existingAppeal) {
      res.status(400).json({ error: '已有待处理申诉' });
      return;
    }

    const appealId = 'ap_' + nanoid(10);
    db.prepare(
      `INSERT INTO appeals (id, applicationId, content, assignedTo, status, response, createdAt)
       VALUES (?, ?, ?, '评审委员会', 'pending', NULL, ?)`
    ).run(appealId, applicationId, content, Date.now());

    db.prepare('UPDATE scholarship_applications SET appealId = ? WHERE id = ?').run(
      appealId,
      applicationId
    );

    createWarning({
      type: 'scholarship_appeal',
      level: 'yellow',
      title: '奖学金申诉通知',
      description: `有学生对奖学金申请结果提出申诉，请及时处理`,
      targetUser: '评审委员会',
    });

    const newAppeal = db.prepare('SELECT * FROM appeals WHERE id = ?').get(appealId) as AppealRow;

    res.json({
      id: newAppeal.id,
      applicationId: newAppeal.applicationId,
      content: newAppeal.content,
      assignedTo: newAppeal.assignedTo,
      status: newAppeal.status,
      createdAt: newAppeal.createdAt,
    });
  }
);

router.get(
  '/appeals/pending',
  authenticate,
  requireRole('department', 'academic', 'leader'),
  (_req: Request, res: Response) => {
    const appeals = db
      .prepare(
        `SELECT a.*, sa.scholarshipId, sa.studentId, sa.studentName, s.name as scholarshipName, u.department, u.major, u.grade
         FROM appeals a
         LEFT JOIN scholarship_applications sa ON a.applicationId = sa.id
         LEFT JOIN scholarships s ON sa.scholarshipId = s.id
         LEFT JOIN users u ON sa.studentId = u.id
         WHERE a.status = 'pending'
         ORDER BY a.createdAt DESC`
      )
      .all() as Array<
      AppealRow & {
        scholarshipId?: string;
        scholarshipName?: string;
        studentId?: string;
        studentName?: string;
        department?: string;
        major?: string;
        grade?: string;
      }
    >;

    res.json(appeals);
  }
);

router.post(
  '/appeals/:id/resolve',
  authenticate,
  requireRole('department', 'academic'),
  (req: Request, res: Response) => {
    const appealId = req.params.id as string;
    const { response, accept } = req.body as { response: string; accept: boolean };

    if (!response) {
      res.status(400).json({ error: '处理响应不能为空' });
      return;
    }

    const appeal = db.prepare('SELECT * FROM appeals WHERE id = ?').get(appealId) as
      | AppealRow
      | undefined;
    if (!appeal) {
      res.status(404).json({ error: '申诉不存在' });
      return;
    }

    if (appeal.status !== 'pending') {
      res.status(400).json({ error: '申诉已处理' });
      return;
    }

    const application = db
      .prepare('SELECT * FROM scholarship_applications WHERE id = ?')
      .get(appeal.applicationId) as ApplicationRow | undefined;

    const tx = db.transaction(() => {
      const newStatus = accept ? 'resolved' : 'rejected';
      db.prepare('UPDATE appeals SET status = ?, response = ? WHERE id = ?').run(
        newStatus,
        response,
        appealId
      );

      if (application) {
        if (accept) {
          const newScore = application.comprehensiveScore + Math.random() * 5;
          db.prepare('UPDATE scholarship_applications SET comprehensiveScore = ? WHERE id = ?').run(
            Math.round(newScore * 100) / 100,
            application.id
          );
          updateRankings(application.scholarshipId);
        } else {
          db.prepare(
            "UPDATE scholarship_applications SET publicityStage = 'rejected' WHERE id = ?"
          ).run(application.id);
          updateRankings(application.scholarshipId);
        }

        createWarning({
          type: 'scholarship_appeal',
          level: accept ? 'blue' : 'yellow',
          title: '申诉处理结果',
          description: `您的奖学金申诉已${accept ? '通过' : '驳回'}，${response}`,
          targetUser: application.studentId,
        });
      }
    });
    tx();

    res.json({ ok: true, accept, response });
  }
);

export default router;
