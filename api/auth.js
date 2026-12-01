/**
 * Vercel Serverless Function: /api/auth
 * Centralized, multi-device Admin Authentication backed by Supabase `public.admins`.
 */

import crypto from 'node:crypto';
import {
  getSupabase,
  setSecurityCorsHeaders,
  isMissingTableError,
  hashPassword,
  verifyPassword,
  signToken,
  sanitizeAdmin,
  isSuperAdminRole,
  resolveSessionAdmin
} from './_auth.js';

const USERNAME_RE = /^[a-z0-9_.-]{3,32}$/;

const getAction = (req) => {
  if (req.query?.action) return String(req.query.action).toLowerCase().trim();
  const pathPart = String(req.url || '').split('?')[0].replace(/^\/api\/auth\/?/, '');
  return pathPart.split('/')[0].toLowerCase().trim();
};

export default async function handler(req, res) {
  setSecurityCorsHeaders(res, 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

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
      if (error) return res.status(500).json({ ok: false, error: error.message });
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
        return res.status(session.status).json({
          authenticated: false,
          needsSetup: Boolean(session.needsSetup),
          error: session.error
        });
      }
      return res.status(200).json({ authenticated: true, user: sanitizeAdmin(session.admin) });
    }

    // 3. List admins (authenticated)
    if (req.method === 'GET' && action === 'admins') {
      const session = await resolveSessionAdmin(supabase, req);
      if (!session.ok) return res.status(session.status).json({ error: session.error });

      const { data, error } = await supabase
        .from('admins')
        .select('id, username, full_name, role, created_at')
        .order('created_at', { ascending: true });
      if (error) return res.status(500).json({ error: error.message });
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
      if (countErr) return res.status(500).json({ success: false, error: countErr.message });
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

      if (findErr) return res.status(500).json({ success: false, error: findErr.message });
      if (!matched || !verifyPassword(cleanPass, matched.salt, matched.password_hash)) {
        return res.status(401).json({ success: false, error: "Login yoki maxfiy parol noto'g'ri." });
      }

      return res.status(200).json({
        success: true,
        token: signToken(matched),
        user: sanitizeAdmin(matched)
      });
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
      if (countErr) return res.status(500).json({ success: false, error: countErr.message });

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
      if (insertErr) return res.status(500).json({ success: false, error: insertErr.message });

      const safeUser = sanitizeAdmin(newRecord);
      const responsePayload = { success: true, user: safeUser };
      if (isFirstSetup) responsePayload.token = signToken(newRecord);
      return res.status(201).json(responsePayload);
    }

    // 6. Change own password (authenticated)
    if (req.method === 'POST' && action === 'password') {
      const session = await resolveSessionAdmin(supabase, req);
      if (!session.ok) return res.status(session.status).json({ success: false, error: session.error });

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
      const { error: updateErr } = await supabase
        .from('admins')
        .update({ password_hash, salt, updated_at: new Date().toISOString() })
        .eq('id', String(fullRow.id));

      if (updateErr) return res.status(500).json({ success: false, error: updateErr.message });

      return res.status(200).json({
        success: true,
        token: signToken(fullRow),
        user: sanitizeAdmin(fullRow)
      });
    }

    // 7. Delete another admin (Super Admin only)
    if ((req.method === 'DELETE' || req.method === 'POST') && (action === 'delete' || action === 'admins')) {
      const session = await resolveSessionAdmin(supabase, req);
      if (!session.ok) return res.status(session.status).json({ success: false, error: session.error });
      if (!isSuperAdminRole(session.admin.role)) {
        return res.status(403).json({ success: false, error: "Adminni o'chirish huquqi faqat Super Admin'da mavjud." });
      }

      const targetId = String(body.id || req.query?.id || '').trim();
      if (!targetId) return res.status(400).json({ success: false, error: "Admin ID ko'rsatilmagan." });
      if (targetId === String(session.admin.id) || targetId.toLowerCase() === String(session.admin.username).toLowerCase()) {
        return res.status(400).json({ success: false, error: "O'zingiz kirib turgan hisobni o'chira olmaysiz." });
      }

      const { error: delErr } = await supabase.from('admins').delete().eq('id', targetId);
      if (delErr) return res.status(500).json({ success: false, error: delErr.message });
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Qo'llab-quvvatlanmagan so'rov turi" });
  } catch (err) {
    console.error('Auth API error:', err);
    return res.status(500).json({ success: false, error: "Server auth xatosi" });
  }
}
