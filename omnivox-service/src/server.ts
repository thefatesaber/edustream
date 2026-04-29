import express from 'express';
import cors from 'cors';
import { sessions, cleanupSessions } from './sessions';
import { runScrape } from './scraper';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = parseInt(process.env.PORT || '3001', 10);

// ─── POST /scrape — Start a sync session ─────────────────────────────────────
app.post('/scrape', (req, res) => {
  const { matricule, password } = req.body as { matricule?: string; password?: string };

  if (!matricule || !password) {
    res.status(400).json({ error: 'Matricule et mot de passe requis.' });
    return;
  }

  cleanupSessions();

  const sessionId = `omni_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  sessions.set(sessionId, {
    status: 'starting',
    message: 'Démarrage du navigateur...',
    created: Date.now(),
  });

  runScrape(sessionId, matricule, password).catch(err => {
    const session = sessions.get(sessionId);
    if (session) { session.status = 'error'; session.error = String(err); }
  });

  res.json({ sessionId, status: 'starting' });
});

// ─── GET /status/:id — Poll sync progress ────────────────────────────────────
app.get('/status/:id', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Session introuvable.' });
    return;
  }

  res.json({
    status: session.status,
    message: session.message,
    data: session.data,
    error: session.error,
    hasMfaScreenshot: !!session.mfaScreenshot,
  });
});

// ─── GET /mfa/:id — Get MFA screenshot ───────────────────────────────────────
app.get('/mfa/:id', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session?.mfaScreenshot) {
    res.status(204).end();
    return;
  }

  const buf = Buffer.from(session.mfaScreenshot, 'base64');
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'no-store');
  res.send(buf);
});

// ─── POST /mfa/:id — Submit MFA code ─────────────────────────────────────────
app.post('/mfa/:id', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Session introuvable.' });
    return;
  }

  const { code } = req.body as { code?: string };
  if (code) {
    session.mfaInput = code;
  }

  res.json({ ok: true });
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', sessions: sessions.size, version: 'v2026.03.21.3' });
});

// ─── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[omnivox-service] Listening on port ${PORT}`);
});
