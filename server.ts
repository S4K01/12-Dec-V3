import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createInitialPortalState, PORTAL_SCHEMA_VERSION } from './src/data/seedData';
import type { PortalState, StageLiveState } from './src/types';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = process.cwd();
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT_DIR, '.data');
const SNAPSHOT_FILE = path.join(DATA_DIR, 'portal-state.json');

function loadState(): PortalState {
  try {
    if (fs.existsSync(SNAPSHOT_FILE)) {
      const raw = fs.readFileSync(SNAPSHOT_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PortalState>;
      if ((parsed.schemaVersion || 1) >= PORTAL_SCHEMA_VERSION) {
        const base = createInitialPortalState();
        return {
          ...base,
          ...parsed,
          settings: { ...base.settings, ...(parsed.settings || {}) },
          stageLive: { ...base.stageLive, ...(parsed.stageLive || {}) },
        };
      }
    }
  } catch (err) {
    console.warn('[12/DEC] Could not load persisted state, using fresh seed:', err);
  }
  const fresh = createInitialPortalState();
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(fresh, null, 2), 'utf-8');
  } catch {
    // Ignore disk write errors
  }
  return fresh;
}

let portalState: PortalState = loadState();

function persistState(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(portalState, null, 2), 'utf-8');
  } catch {
    // Ephemeral disk fallback — keep in-memory state active
  }
}

// SSE subscribers for zero-latency multi-screen auditorium sync
const sseClients = new Set<Response>();

function broadcastStageEvent(state: StageLiveState): void {
  const payload = `event: stage\ndata: ${JSON.stringify(state)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Docker & LAN Healthcheck
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, mode: IS_PROD ? 'production' : 'development', graduates: portalState.graduates.length });
  });

  // Public + Admin Full State Bootstrap
  app.get('/api/portal/state', (_req: Request, res: Response) => {
    res.json({ ok: true, state: portalState });
  });

  // Update full or partial state cleanly from Admin CMS
  app.post('/api/portal/state', (req: Request, res: Response) => {
    const incoming = req.body as Partial<PortalState>;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ ok: false, error: 'Invalid payload' });
      return;
    }
    portalState = {
      ...portalState,
      ...incoming,
      settings: incoming.settings ? { ...portalState.settings, ...incoming.settings } : portalState.settings,
      stageLive: incoming.stageLive ? { ...portalState.stageLive, ...incoming.stageLive } : portalState.stageLive,
    };
    persistState();
    res.json({ ok: true, state: portalState });
  });

  // Reset to initial rich 48-graduate seed data
  app.post('/api/portal/reset', (_req: Request, res: Response) => {
    portalState = createInitialPortalState();
    persistState();
    broadcastStageEvent(portalState.stageLive);
    res.json({ ok: true, state: portalState });
  });

  // Dedicated Live Stage State (Polling fallback)
  app.get('/api/public/stage-state', (_req: Request, res: Response) => {
    res.json({ ok: true, stageLive: portalState.stageLive });
  });

  // Dedicated Server-Sent Events Stream for Dual-Screen / LAN Auditorium Sync
  app.get('/api/public/stage-stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: stage\ndata: ${JSON.stringify(portalState.stageLive)}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // Live Stage Command Endpoint (Operator Deck -> Projector)
  app.post('/api/stage/command', (req: Request, res: Response) => {
    const patch = req.body as Partial<StageLiveState>;
    if (!patch || typeof patch !== 'object') {
      res.status(400).json({ ok: false, error: 'Invalid command' });
      return;
    }
    portalState.stageLive = {
      ...portalState.stageLive,
      ...patch,
      revision: (portalState.stageLive.revision || 0) + 1,
      updated_at: Date.now(),
    };
    persistState();
    broadcastStageEvent(portalState.stageLive);
    res.json({ ok: true, stageLive: portalState.stageLive });
  });

  // Snapshot Export
  app.get('/api/admin/snapshot/export', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="12dec-stage-snapshot.json"');
    res.send(JSON.stringify(portalState, null, 2));
  });

  // Snapshot Restore
  app.post('/api/admin/snapshot/restore', (req: Request, res: Response) => {
    const snap = req.body as Partial<PortalState>;
    if (!snap || !snap.settings || !Array.isArray(snap.graduates)) {
      res.status(400).json({ ok: false, error: 'Invalid snapshot format' });
      return;
    }
    const base = createInitialPortalState();
    portalState = {
      ...base,
      ...snap,
      settings: { ...base.settings, ...snap.settings },
      stageLive: { ...base.stageLive, ...(snap.stageLive || {}) },
    };
    persistState();
    broadcastStageEvent(portalState.stageLive);
    res.json({ ok: true, state: portalState });
  });

  // Mount Vite middleware in dev or serve built static dist in prod (Docker)
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir, { maxAge: '7d', index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[12/DEC Stage Studio] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
