/**
 * Vercel Serverless Function: /api/cms
 * Authenticated Admin CMS mutation endpoint (`products`, `portfolio`, `team`, `swatches`).
 * Requires valid Admin Bearer session token (`resolveSessionAdmin`).
 */

import { getSupabase, setSecurityCorsHeaders, resolveSessionAdmin } from './_auth.js';

const TABLE_MAP = {
  products: 'products',
  portfolio: 'portfolio',
  team: 'team',
  swatches: 'swatches'
};

export default async function handler(req, res) {
  setSecurityCorsHeaders(res, 'POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const supabase = getSupabase();
  const session = await resolveSessionAdmin(supabase, req);
  if (!session.ok) {
    return res.status(session.status).json({ success: false, error: session.error });
  }

  const entity = String(req.query?.entity || req.body?.entity || '').toLowerCase().trim();
  const table = TABLE_MAP[entity];
  if (!table) {
    return res.status(400).json({ success: false, error: "Noto'g'ri katalog bo'limi" });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rowId = String(req.query?.id || body.id || '').trim();
  const payload = body.payload && typeof body.payload === 'object' ? { ...body.payload } : null;

  // Guard against bloated inline base64 masterPhoto duplicates inside portfolio.description
  if (entity === 'portfolio' && payload?.description) {
    if (typeof payload.description === 'object') {
      if (String(payload.description.masterPhoto || '').startsWith('data:')) {
        payload.description = { ...payload.description, masterPhoto: '' };
      }
    } else if (typeof payload.description === 'string') {
      try {
        const parsedDesc = JSON.parse(payload.description);
        if (parsedDesc && typeof parsedDesc === 'object' && String(parsedDesc.masterPhoto || '').startsWith('data:')) {
          parsedDesc.masterPhoto = '';
          payload.description = JSON.stringify(parsedDesc);
        }
      } catch {
        // Plain text description; leave unchanged.
      }
    }
  }

  try {
    if (req.method === 'POST') {
      if (!payload || !payload.id) {
        return res.status(400).json({ success: false, error: "Ma'lumot to'liq emas" });
      }
      const { error } = await supabase.from(table).upsert(payload);
      if (error) return res.status(500).json({ success: false, error: error.message });
      return res.status(200).json({ success: true, id: payload.id });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      if (!rowId || !payload) {
        return res.status(400).json({ success: false, error: "ID va yangilanadigan ma'lumot talab qilinadi" });
      }
      const { error } = await supabase.from(table).update(payload).eq('id', rowId);
      if (error) return res.status(500).json({ success: false, error: error.message });
      return res.status(200).json({ success: true, id: rowId });
    }

    if (req.method === 'DELETE') {
      if (!rowId) {
        return res.status(400).json({ success: false, error: "O'chiriladigan ID ko'rsatilmagan" });
      }
      const { error } = await supabase.from(table).delete().eq('id', rowId);
      if (error) return res.status(500).json({ success: false, error: error.message });
      return res.status(200).json({ success: true, id: rowId });
    }

    return res.status(405).json({ success: false, error: "Method not allowed" });
  } catch (err) {
    console.error('CMS API error:', err);
    return res.status(500).json({ success: false, error: "Server CMS xatosi" });
  }
}
