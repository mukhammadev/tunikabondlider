/**
 * Vercel Serverless Function: /api/auth
 * Centralized, multi-device Admin Authentication backed by Supabase `public.admins`.
 * - Passwords stored exclusively as salted scrypt hashes (`crypto.scryptSync` + 16-byte salt).
 * - Session tokens signed via HMAC-SHA256 (`AUTH_SECRET` / `TELEGRAM_BOT_TOKEN`).
 * - Public registration is open ONLY when 0 admins exist (first-time Super Admin setup);
 *   once initialized, only an authenticated Super Admin can create/delete admins.
 */

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://iimajjknpugrmndnidte.supabase.co';
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpbWFqamtucHVncm1uZG5pZHRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMTc1NDUsImV4cCI6MjEwNjc5MzU0NX0.oXpDF5pSqGfBUg20V93tzzGwsVliJcm9w4ymuuyoyTQ';

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const USERNAME_RE = /^[a-z0-9_.-]{3,32}$/;

const getSupabase = () => createClient(SUPABASE_URL, SUPABASE_KEY);

const getSigningKey = () => {
  const secretSource =
    process.env.AUTH_SECRET ||
    process.env.TELEGRAM_BOT_TOKEN ||
    'tl-dev-fallback-secret-configure-env';
  return crypto.createHmac('sha256', secretSource).update('tl-admin-session-v1').digest();
};

const isMissingTableError = (error) => {
  if (!error) return false;
  const msg = String(error.message || '').toLowerCase();
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    (msg.includes('relation') && msg.includes('does not exist'))
  );
};

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const password_hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, password_hash };
};

const verifyPassword = (password, salt, expectedHashHex) => {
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

const signToken = (adminRow) => {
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

const verifySignedToken = (authHeader) => {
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

const sanitizeAdmin = (row) => ({
  id: row.id,
  username: row.username,
  fullName: row.full_name || row.fullName || row.username,
  role: row.role || 'Admin',
  createdAt: row.created_at || row.createdAt || new Date().toISOString()
});

const isSuperAdminRole = (role) => /super/i.test(String(role || ''));

const resolveSessionAdmin = async (supabase, req) => {
  const payload = verifySignedToken(req.headers?.authorization);
  if (!payload) return { ok: false, status: 401, error: "Sessiya muddati tugagan yoki noto'g'ri. Qayta kiring." };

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

  // Invalidate older tokens issued before password change / update (2s clock cushion)
  if (row.updated_at && payload.iat) {
    const updatedMs = new Date(row.updated_at).getTime();
    if (Number.isFinite(updatedMs) && payload.iat + 2000 < updatedMs) {
      return { ok: false, status: 401, error: "Parol o'zgartirilgan. Qaytadan tizimga kiring." };
    }
  }

  return { ok: true, admin: row, payload };
};

const getAction = (req) => {
  if (req.query?.action) return String(req.query.action).toLowerCase().trim();
  const pathPart = String(req.url || '').split('?')[0].replace(/^\/api\/auth\/?/, '');
  return pathPart.split('/')[0].toLowerCase().trim();
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const supabase = getSupabase();
  const action = getAction(req);
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  try {
    // 1. Status check: is `admins` table ready & initialized?
    if (req.method === 'GET' && (!action || action === 'status')) {
      const { data, error } = await supabase.from('admins').select('id').limit(1);
      if (isMissingTableError(error)) {
        return res.status(200).json({ ok: true, needsSetup: true, initialized: false });
      }
      if (error) {
        return res.status(500).json({ ok: false, error: error.message });
      }
      return res.status(200).json({
        ok: true,
        needsSetup: false,
        initialized: Array.isArray(data) && data.length > 0
      });
    }

    // 2. Session verification
    if (req.method === 'GET' && action === 'me') {
      const session = await resolveSessionAdmin(supabase, req);
      if (!session.ok) {
        return res.status(session.status).json({ authenticated: false, needsSetup: Boolean(session.needsSetup), error: session.error });
      }
      return res.status(200).json({ authenticated: true, user: sanitizeAdmin(session.admin) });
    }

    // 3. List admins (authenticated)
    if (req.method === 'GET' && action === 'admins') {
      const session = await resolveSessionAdmin(supabase, req);
      if (!session.ok) {
        return res.status(session.status).json({ error: session.error });
      }
      const { data, error } = await supabase
        .from('admins')
        .select('id, username, full_name, role, created_at')
        .order('created_at', { ascending: true });
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      return res.status(200).json({ admins: (data || []).map(sanitizeAdmin) });
    }

    // 4. Login
    if (req.method === 'POST' && action === 'login') {
      const cleanUser = String(body.username || '').trim().toLowerCase();
      const cleanPass = String(body.password || '').trim();

      if (!cleanUser || !cleanPass) {
        return res.status(400).json({ success: false, error: "Login va parolni kiriting." });
      }

      const { data: anyAdmin, error: countErr } = await supabase.from('admins').select('id').limit(1);
      if (isMissingTableError(countErr)) {
        return res.status(503).json({
          success: false,
          needsSetup: true,
          error: "Supabase bazasida 'admins' jadvali hali yaratilmagan."
        });
      }
      if (countErr) {
        return res.status(500).json({ success: false, error: countErr.message });
      }
      if (!anyAdmin || anyAdmin.length === 0) {
        return res.status(404).json({
          success: false,
          isUninitialized: true,
          error: "Tizimda bosh administrator hali yaratilmagan. Avval asosiy admin yarating."
        });
      }

      const { data: matched, error: findErr } = await supabase
        .from('admins')
        .select('id, username, full_name, role, password_hash, salt, created_at')
        .eq('username', cleanUser)
        .maybeSingle();

      if (findErr) {
        return res.status(500).json({ success: false, error: findErr.message });
      }

      if (!matched || !verifyPassword(cleanPass, matched.salt, matched.password_hash)) {
        return res.status(401).json({ success: false, error: "Login yoki maxfiy parol noto'g'ri." });
      }

      const safeUser = sanitizeAdmin(matched);
      const token = signToken(matched);
      return res.status(200).json({ success: true, token, user: safeUser });
    }

    // 5. Register (ONLY when 0 admins exist, OR by an authenticated Super Admin)
    if (req.method === 'POST' && action === 'register') {
      const cleanUser = String(body.username || '').trim().toLowerCase();
      const cleanPass = String(body.password || '').trim();
      const cleanName = String(body.fullName || '').trim() || cleanUser;

      if (!cleanUser || !USERNAME_RE.test(cleanUser)) {
        return res.status(400).json({
          success: false,
          error: "Login 3–32 ta lotin harfi, raqam yoki _ . - belgisidan iborat bo'lishi kerak."
        });
      }
      if (!cleanPass || cleanPass.length < 4) {
        return res.status(400).json({
          success: false,
          error: "Parol kamida 4 ta belgidan iborat bo'lishi kerak."
        });
      }

      const { data: existingAdmins, error: countErr } = await supabase.from('admins').select('id').limit(1);
      if (isMissingTableError(countErr)) {
        return res.status(503).json({
          success: false,
          needsSetup: true,
          error: "Supabase bazasida 'admins' jadvali hali yaratilmagan."
        });
      }
      if (countErr) {
        return res.status(500).json({ success: false, error: countErr.message });
      }

      const isFirstSetup = !existingAdmins || existingAdmins.length === 0;
      if (!isFirstSetup) {
        const session = await resolveSessionAdmin(supabase, req);
        if (!session.ok) {
          return res.status(403).json({
            success: false,
            error: "Tizim himoyalangan: tashqaridan ro'yxatdan o'tish yopiq. Yangi adminni faqat Super Admin qo'sha oladi."
          });
        }
        if (!isSuperAdminRole(session.admin.role)) {
          return res.status(403).json({
            success: false,
            error: "Yangi admin qo'shish huquqi faqat Super Admin hisobida mavjud."
          });
        }
      }

      const { data: dupRow } = await supabase
        .from('admins')
        .select('id')
        .eq('username', cleanUser)
        .maybeSingle();

      if (dupRow) {
        return res.status(409).json({
          success: false,
          error: "Bu logindagi administrator allaqachon mavjud. Boshqa login tanlang."
        });
      }

      const { salt, password_hash } = hashPassword(cleanPass);
      const assignedRole = isFirstSetup
        ? 'Super Admin'
        : isSuperAdminRole(body.role)
          ? 'Super Admin'
          : 'Admin';
      const nowIso = new Date().toISOString();
      const newRecord = {
        id: `admin-${crypto.randomUUID()}`,
        username: cleanUser,
        full_name: cleanName,
        role: assignedRole,
        password_hash,
        salt,
        created_at: nowIso,
        updated_at: nowIso
      };

      const { error: insertErr } = await supabase.from('admins').insert(newRecord);
      if (insertErr) {
        return res.status(500).json({ success: false, error: insertErr.message });
      }

      const safeUser = sanitizeAdmin(newRecord);
      const responsePayload = { success: true, user: safeUser };
      if (isFirstSetup) {
        responsePayload.token = signToken(newRecord);
      }
      return res.status(201).json(responsePayload);
    }

    // 6. Change own password (authenticated)
    if (req.method === 'POST' && action === 'password') {
      const session = await resolveSessionAdmin(supabase, req);
      if (!session.ok) {
        return res.status(session.status).json({ success: false, error: session.error });
      }

      const currentPassword = String(body.currentPassword || '').trim();
      const newPassword = String(body.newPassword || '').trim();
      if (!newPassword || newPassword.length < 4) {
        return res.status(400).json({
          success: false,
          error: "Yangi parol kamida 4 ta belgidan iborat bo'lishi kerak."
        });
      }

      const { data: fullRow, error: fetchErr } = await supabase
        .from('admins')
        .select('id, username, full_name, role, password_hash, salt, created_at')
        .eq('id', String(session.admin.id))
        .single();

      if (fetchErr || !fullRow) {
        return res.status(404).json({ success: false, error: "Administrator topilmadi." });
      }

      if (!verifyPassword(currentPassword, fullRow.salt, fullRow.password_hash)) {
        return res.status(401).json({ success: false, error: "Joriy parol noto'g'ri kiritildi." });
      }

      const { salt, password_hash } = hashPassword(newPassword);
      const updatedAt = new Date().toISOString();
      const { error: updateErr } = await supabase
        .from('admins')
        .update({ password_hash, salt, updated_at: updatedAt })
        .eq('id', String(fullRow.id));

      if (updateErr) {
        return res.status(500).json({ success: false, error: updateErr.message });
      }

      const freshToken = signToken(fullRow);
      return res.status(200).json({ success: true, token: freshToken, user: sanitizeAdmin(fullRow) });
    }

    // 7. Delete another admin (Super Admin only)
    if ((req.method === 'DELETE' || req.method === 'POST') && (action === 'delete' || action === 'admins')) {
      const session = await resolveSessionAdmin(supabase, req);
      if (!session.ok) {
        return res.status(session.status).json({ success: false, error: session.error });
      }
      if (!isSuperAdminRole(session.admin.role)) {
        return res.status(403).json({ success: false, error: "Adminni o'chirish huquqi faqat Super Admin'da mavjud." });
      }

      const targetId = String(body.id || req.query?.id || '').trim();
      if (!targetId) {
        return res.status(400).json({ success: false, error: "Admin ID ko'rsatilmagan." });
      }
      if (targetId === String(session.admin.id) || targetId.toLowerCase() === String(session.admin.username).toLowerCase()) {
        return res.status(400).json({ success: false, error: "O'zingiz kirib turgan hisobni o'chira olmaysiz." });
      }

      const { error: delErr } = await supabase.from('admins').delete().eq('id', targetId);
      if (delErr) {
        return res.status(500).json({ success: false, error: delErr.message });
      }
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Qo'llab-quvvatlanmagan so'rov turi" });
  } catch (err) {
    console.error('Auth API error:', err);
    return res.status(500).json({ success: false, error: "Server auth xatosi" });
  }
}
