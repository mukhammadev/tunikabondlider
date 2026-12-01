/**
 * Shared authentication, session verification, and Supabase helpers
 * for Vercel Serverless Functions under `api/`.
 * (Prefixed with `_` so Vercel does not expose it as a public HTTP route.)
 */

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = process.env.SUPABASE_URL || 'https://iimajjknpugrmndnidte.supabase.co';
export const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpbWFqamtucHVncm1uZG5pZHRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMTc1NDUsImV4cCI6MjEwNjc5MzU0NX0.oXpDF5pSqGfBUg20V93tzzGwsVliJcm9w4ymuuyoyTQ';

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const getSupabase = () => createClient(SUPABASE_URL, SUPABASE_KEY);

export const setSecurityCorsHeaders = (res, methods = 'GET, POST, OPTIONS') => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
};

const getSigningKey = () => {
  const secretSource =
    process.env.AUTH_SECRET ||
    process.env.TELEGRAM_BOT_TOKEN ||
    'tl-dev-fallback-secret-configure-env';
  return crypto.createHmac('sha256', secretSource).update('tl-admin-session-v1').digest();
};

export const isMissingTableError = (error) => {
  if (!error) return false;
  const msg = String(error.message || '').toLowerCase();
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    (msg.includes('relation') && msg.includes('does not exist'))
  );
};

export const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const password_hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, password_hash };
};

export const verifyPassword = (password, salt, expectedHashHex) => {
  if (!password || !salt || !expectedHashHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), String(salt), 64);
    const expected = Buffer.from(String(expectedHashHex), 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
};

export const signToken = (adminRow) => {
  const now = Date.now();
  const payload = {
    sub: String(adminRow.id),
    username: String(adminRow.username),
    role: String(adminRow.role || 'Admin'),
    iat: now,
    exp: now + TOKEN_TTL_MS
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(body).digest('base64url');
  return `tl-v1.${body}.${sig}`;
};

export const verifySignedToken = (authHeader) => {
  const raw = String(authHeader || '').trim();
  const token = raw.toLowerCase().startsWith('bearer ') ? raw.slice(7).trim() : '';
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'tl-v1') return null;

  const [, body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSigningKey()).update(body).digest();
  let actualSig;
  try {
    actualSig = Buffer.from(sig, 'base64url');
  } catch {
    return null;
  }
  if (actualSig.length !== expectedSig.length || !crypto.timingSafeEqual(actualSig, expectedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || !payload.sub || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

export const sanitizeAdmin = (row) => ({
  id: row.id,
  username: row.username,
  fullName: row.full_name || row.fullName || row.username,
  role: row.role || 'Admin',
  createdAt: row.created_at || row.createdAt || new Date().toISOString()
});

export const isSuperAdminRole = (role) => /super/i.test(String(role || ''));

export const resolveSessionAdmin = async (supabase, req) => {
  const payload = verifySignedToken(req.headers?.authorization);
  if (!payload) {
    return { ok: false, status: 401, error: "Sessiya muddati tugagan yoki noto'g'ri. Qayta kiring." };
  }

  const { data: row, error } = await supabase
    .from('admins')
    .select('id, username, full_name, role, created_at, updated_at')
    .eq('id', String(payload.sub))
    .maybeSingle();

  if (isMissingTableError(error)) {
    return { ok: false, status: 503, needsSetup: true, error: "Supabase bazasida 'admins' jadvali yaratilmagan." };
  }
  if (error || !row) {
    return { ok: false, status: 401, error: "Administrator hisobi topilmadi yoki o'chirilgan." };
  }

  if (row.updated_at && payload.iat) {
    const updatedMs = new Date(row.updated_at).getTime();
    if (Number.isFinite(updatedMs) && payload.iat + 2000 < updatedMs) {
      return { ok: false, status: 401, error: "Parol o'zgartirilgan. Qaytadan tizimga kiring." };
    }
  }

  return { ok: true, admin: row, payload };
};
