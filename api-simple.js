import express from 'express';
const app = express();
const PORT = 3002;

app.get('/api/health', (_req, res) => {
  console.log('[SIMPLE] health hit');
  res.json({ ok: true, simple: true });
});

app.post('/api/auth/login', (req, res) => {
  console.log('[SIMPLE] login hit, body:', req.body);
  res.json({ token: 'test-token', user: { id: 'u001', name: 'test' } });
});

app.listen(PORT, () => {
  console.log(`[SIMPLE] Server on http://localhost:${PORT}`);
});
