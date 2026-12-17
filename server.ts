import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const VALID_STATUSES = ['new', 'contacted', 'in_progress', 'completed'] as const;
type LeadStatus = (typeof VALID_STATUSES)[number];

interface LeadRow {
  id: number;
  referenceId: string;
  service: string;
  name: string;
  governorate: string;
  phone: string;
  details: string;
  status: LeadStatus;
  notes: string;
  createdAt: string;
}

// Initialize SQLite database inside ./data/nervo.db
const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.resolve(DATA_DIR, 'nervo.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_id TEXT NOT NULL UNIQUE,
    service TEXT NOT NULL,
    name TEXT NOT NULL,
    governorate TEXT NOT NULL,
    phone TEXT NOT NULL,
    details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS admin_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function getStoredAdminHash(): string | null {
  const stmt = db.prepare('SELECT value FROM admin_config WHERE key = ?');
  const row = stmt.get('admin_password_hash') as { value?: string } | undefined;
  return row?.value ?? null;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptHash(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(password, salt, 64);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function verifyEnvPassword(input: string, envPassword: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPassword).digest();
  return crypto.timingSafeEqual(a, b);
}

function signAdminToken(): string {
  const now = Date.now();
  const payload = { role: 'admin', iat: now, exp: now + TOKEN_TTL_MS };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;
  try {
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payloadB64)
      .digest();
    const actualSig = Buffer.from(sigB64, 'base64url');
    if (expectedSig.length !== actualSig.length) return false;
    if (!crypto.timingSafeEqual(expectedSig, actualSig)) return false;
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return payload.role === 'admin' && typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

// Simple in-memory login attempt limiter
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'غير مصرح. يرجى تسجيل الدخول أولاً.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'انتهت صلاحية الجلسة أو الرمز غير صالح.' });
    return;
  }
  next();
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public lead submission endpoint
  app.post('/api/leads', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'بيانات الطلب غير صالحة.' });
      return;
    }

    const service = sanitizeString(body.service, 160);
    const name = sanitizeString(body.name, 120);
    const governorate = sanitizeString(body.governorate, 60);
    const phone = sanitizeString(body.phone, 25);
    const details = sanitizeString(body.details, 2000);

    if (!service) {
      res.status(400).json({ error: 'يرجى اختيار الخدمة المطلوبة.' });
      return;
    }
    if (name.length < 2) {
      res.status(400).json({ error: 'يرجى كتابة الاسم بشكل صحيح.' });
      return;
    }
    if (!governorate) {
      res.status(400).json({ error: 'يرجى اختيار المحافظة.' });
      return;
    }
    const cleanPhone = phone.replace(/[\s\-()]/g, '');
    if (!/^(\+?\d{10,15}|01[0125]\d{8})$/.test(cleanPhone)) {
      res.status(400).json({ error: 'يرجى إدخال رقم تواصل صحيح.' });
      return;
    }
    if (details.length < 5) {
      res.status(400).json({ error: 'يرجى كتابة تفاصيل الخدمة المطلوبة.' });
      return;
    }

    const referenceId = `NRV-${crypto.randomInt(100000, 999999)}`;
    const createdAt = new Date().toISOString();

    try {
      const insertStmt = db.prepare(`
        INSERT INTO leads (reference_id, service, name, governorate, phone, details, status, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'new', '', ?)
      `);
      const result = insertStmt.run(
        referenceId,
        service,
        name,
        governorate,
        phone,
        details,
        createdAt
      );

      res.status(201).json({
        ok: true,
        lead: {
          id: Number(result.lastInsertRowid),
          referenceId,
          service,
          name,
          governorate,
          phone,
          details,
          status: 'new',
          notes: '',
          createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'حدث خطأ أثناء حفظ الطلب. حاول مرة أخرى.' });
    }
  });

  // Admin auth status
  app.get('/api/admin/auth-status', (_req, res) => {
    const usingEnvPassword = Boolean(getEnvAdminPassword());
    const hasClaimedPassword = Boolean(getStoredAdminHash());
    res.json({
      configured: usingEnvPassword || hasClaimedPassword,
      usingEnvPassword,
    });
  });

  // First-run admin password setup (atomic one-time bootstrap, disabled if ADMIN_PASSWORD env is set)
  app.post('/api/admin/setup', (req, res) => {
    if (getEnvAdminPassword()) {
      res.status(409).json({
        error: 'كلمة المرور مُعدة بالفعل من إعدادات البيئة (Secrets). استخدمها لتسجيل الدخول.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const password = typeof body?.password === 'string' ? body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' });
      return;
    }

    const hashed = hashPassword(password);
    const now = new Date().toISOString();

    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO admin_config (key, value, updated_at)
      VALUES ('admin_password_hash', ?, ?)
    `);
    const result = insertStmt.run(hashed, now);

    if (result.changes === 0) {
      res.status(409).json({ error: 'تم إعداد كلمة المرور مسبقًا. يرجى تسجيل الدخول.' });
      return;
    }

    const token = signAdminToken();
    res.status(201).json({ ok: true, token });
  });

  // Admin login
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(ip)) {
      res.status(429).json({
        error: 'تم تجاوز عدد المحاولات المسموح به. يرجى الانتظار 15 دقيقة والمحاولة مرة أخرى.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!password) {
      res.status(400).json({ error: 'يرجى إدخال كلمة المرور.' });
      return;
    }

    const envPassword = getEnvAdminPassword();
    if (envPassword) {
      if (!verifyEnvPassword(password, envPassword)) {
        recordFailedAttempt(ip);
        res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
        return;
      }
      clearAttempts(ip);
      res.json({ ok: true, token: signAdminToken() });
      return;
    }

    const storedHash = getStoredAdminHash();
    if (!storedHash) {
      res.status(400).json({ error: 'لم يتم إعداد كلمة مرور لوحة التحكم بعد.' });
      return;
    }

    if (!verifyScryptHash(password, storedHash)) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
      return;
    }

    clearAttempts(ip);
    res.json({ ok: true, token: signAdminToken() });
  });

  // Protected: List all customer leads
  app.get('/api/admin/leads', requireAdmin, (_req, res) => {
    const stmt = db.prepare(`
      SELECT
        id,
        reference_id AS referenceId,
        service,
        name,
        governorate,
        phone,
        details,
        status,
        notes,
        created_at AS createdAt
      FROM leads
      ORDER BY id DESC
    `);
    const leads = stmt.all() as unknown as LeadRow[];
    res.json({ leads });
  });

  // Protected: Update lead status or internal admin notes
  app.patch('/api/admin/leads/:id', requireAdmin, (req, res) => {
    const leadId = Number(req.params.id);
    if (!Number.isInteger(leadId) || leadId <= 0) {
      res.status(400).json({ error: 'معرف الطلب غير صالح.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'بيانات التحديث غير صالحة.' });
      return;
    }

    let nextStatus: LeadStatus | null = null;
    if (body.status !== undefined) {
      if (typeof body.status !== 'string' || !(VALID_STATUSES as readonly string[]).includes(body.status)) {
        res.status(400).json({ error: 'حالة الطلب غير صالحة.' });
        return;
      }
      nextStatus = body.status as LeadStatus;
    }

    let nextNotes: string | null = null;
    if (body.notes !== undefined) {
      if (typeof body.notes !== 'string') {
        res.status(400).json({ error: 'الملاحظات يجب أن تكون نصًا.' });
        return;
      }
      nextNotes = body.notes.trim().slice(0, 2000);
    }

    if (nextStatus === null && nextNotes === null) {
      res.status(400).json({ error: 'لا توجد حقول لتحديثها.' });
      return;
    }

    const updateStmt = db.prepare(`
      UPDATE leads
      SET
        status = COALESCE(?, status),
        notes = COALESCE(?, notes)
      WHERE id = ?
    `);
    const result = updateStmt.run(nextStatus, nextNotes, leadId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'الطلب غير موجود.' });
      return;
    }

    const selectStmt = db.prepare(`
      SELECT
        id,
        reference_id AS referenceId,
        service,
        name,
        governorate,
        phone,
        details,
        status,
        notes,
        created_at AS createdAt
      FROM leads
      WHERE id = ?
    `);
    const updated = selectStmt.get(leadId) as unknown as LeadRow;
    res.json({ ok: true, lead: updated });
  });

  // Protected: Delete a lead
  app.delete('/api/admin/leads/:id', requireAdmin, (req, res) => {
    const leadId = Number(req.params.id);
    if (!Number.isInteger(leadId) || leadId <= 0) {
      res.status(400).json({ error: 'معرف الطلب غير صالح.' });
      return;
    }

    const delStmt = db.prepare('DELETE FROM leads WHERE id = ?');
    const result = delStmt.run(leadId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'الطلب غير موجود.' });
      return;
    }

    res.json({ ok: true });
  });

  // Mount Vite middleware in development, static assets in production
  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NERVO server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
