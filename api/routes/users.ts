import { Router } from 'express';
import type { Request } from 'express';
import db from '../db';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.get('/warnings', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const { isRead } = req.query;

  let query = 'SELECT * FROM warnings WHERE targetUser = ?';
  const params: (string | number)[] = [req.user.id];

  if (isRead !== undefined) {
    query += ' AND isRead = ?';
    params.push(isRead === 'true' || isRead === '1' ? 1 : 0);
  }

  query += ' ORDER BY createdAt DESC';

  const warnings = db.prepare(query).all(...params) as Array<{
    id: string;
    type: string;
    level: string;
    title: string;
    description: string;
    targetUser: string;
    createdAt: number;
    isRead: number;
  }>;

  const result = warnings.map((w) => ({
    ...w,
    isRead: w.isRead === 1,
  }));

  res.json(result);
});

router.put('/warnings/:id/read', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const { id } = req.params;

  const warning = db.prepare('SELECT * FROM warnings WHERE id = ?').get(id) as
    | {
        id: string;
        targetUser: string;
      }
    | undefined;

  if (!warning) {
    res.status(404).json({ error: '预警不存在' });
    return;
  }

  if (warning.targetUser !== req.user.id) {
    res.status(403).json({ error: '无权操作此预警' });
    return;
  }

  db.prepare('UPDATE warnings SET isRead = 1 WHERE id = ?').run(id);

  const updatedWarning = db.prepare('SELECT * FROM warnings WHERE id = ?').get(id) as {
    id: string;
    type: string;
    level: string;
    title: string;
    description: string;
    targetUser: string;
    createdAt: number;
    isRead: number;
  };

  res.json({
    ...updatedWarning,
    isRead: updatedWarning.isRead === 1,
  });
});

router.get('/:id', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const { id } = req.params;
  const currentUserRole = req.user.role;
  const canView =
    id === req.user.id ||
    currentUserRole === 'counselor' ||
    currentUserRole === 'department' ||
    currentUserRole === 'academic' ||
    currentUserRole === 'leader';

  if (!canView) {
    res.status(403).json({ error: '无权查看此用户' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as
    | {
        id: string;
        name: string;
        role: string;
        department: string | null;
        studentId: string | null;
        password: string;
        avatar: string | null;
        phone: string | null;
        email: string | null;
        major: string | null;
        grade: string | null;
        classId: string | null;
      }
    | undefined;

  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }

  const { password: _password, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
});

router.get('/', authenticate, requireRole('department', 'academic', 'leader'), (req: Request, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const { department, role, grade, keyword, page = '1', pageSize = '10' } = req.query;

  let query = 'SELECT * FROM users WHERE 1=1';
  const countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
  const params: (string | number)[] = [];
  const countParams: (string | number)[] = [];

  const addCondition = (field: string, value: string | undefined, exact = true) => {
    if (value !== undefined && value !== '') {
      if (exact) {
        query += ` AND ${field} = ?`;
        (countQuery as string) += ` AND ${field} = ?`;
        params.push(value);
        countParams.push(value);
      } else {
        query += ` AND ${field} LIKE ?`;
        (countQuery as string) += ` AND ${field} LIKE ?`;
        const likeValue = `%${value}%`;
        params.push(likeValue);
        countParams.push(likeValue);
      }
    }
  };

  if (req.user.role === 'department') {
    query += ' AND department = ?';
    (countQuery as unknown as string) += ' AND department = ?';
    params.push(req.user.department);
    countParams.push(req.user.department);
    addCondition('role', role as string | undefined);
    addCondition('grade', grade as string | undefined);
    addCondition('name', keyword as string | undefined, false);
  } else {
    addCondition('department', department as string | undefined);
    addCondition('role', role as string | undefined);
    addCondition('grade', grade as string | undefined);
    addCondition('name', keyword as string | undefined, false);
  }

  query += ' ORDER BY id ASC LIMIT ? OFFSET ?';
  const pageNum = parseInt(page as string, 10) || 1;
  const sizeNum = parseInt(pageSize as string, 10) || 10;
  const offset = (pageNum - 1) * sizeNum;
  params.push(sizeNum, offset);

  const users = db.prepare(query).all(...params) as Array<{
    id: string;
    name: string;
    role: string;
    department: string | null;
    studentId: string | null;
    password: string;
    avatar: string | null;
    phone: string | null;
    email: string | null;
    major: string | null;
    grade: string | null;
    classId: string | null;
  }>;

  const { total } = db.prepare(countQuery).get(...countParams) as { total: number };

  const usersWithoutPassword = users.map(({ password: _p, ...rest }) => rest);

  res.json({
    list: usersWithoutPassword,
    total,
    page: pageNum,
    pageSize: sizeNum,
  });
});

export default router;
