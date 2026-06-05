import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRouter from './routes';
import { startApprovalCron } from './jobs/approvalCron';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  console.log('[SERVER] /api/health hit');
  res.json({ ok: true });
});

app.post('/api/auth/login', (req, res, next) => {
  console.log('[SERVER] /api/auth/login raw body:', JSON.stringify(req.body).slice(0, 200));
  next();
});

app.use('/api', apiRouter);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
  startApprovalCron();
});

export default app;
