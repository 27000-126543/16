import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db from '../db';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/login', (req, res) => {
  const { name, password, role } = req.body;

  if (!name || !password) {
    res.status(400).json({ error: '用户名和密码不能为空' });
    return;
  }

  let query = 'SELECT * FROM users WHERE name = ?';
  const params: (string | undefined)[] = [name];

  if (role) {
    query += ' AND role = ?';
    params.push(role);
  }

  const user = db.prepare(query).get(...params) as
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
    res.status(401).json({ error: '用户名或密码错误' });
    return;
  }

  const isPasswordValid = bcrypt.compareSync(password, user.password);
  if (!isPasswordValid) {
    res.status(401).json({ error: '用户名或密码错误' });
    return;
  }

  const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';
  const token = jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role,
      department: user.department || '',
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  const userResponse = {
    id: user.id,
    name: user.name,
    role: user.role,
    department: user.department,
    avatar: user.avatar,
    ...(user.studentId ? { studentId: user.studentId } : {}),
  };

  res.json({ token, user: userResponse });
});

router.get('/me', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: '未认证' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id) as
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

export default router;
