/**
 * Frontend API client communicating with backend /api endpoints
 * Falls back gracefully to localStorage or static data if backend is offline.
 */

import { products as initialProducts } from '../data/products.js';
import { portfolio as initialPortfolio } from '../data/portfolio.js';
import { initialTeam } from '../data/team.js';
import { swatches as initialSwatches } from '../data/swatches.js';
import { supabase } from './supabase.js';

const memoryStore = new Map();

const parseMaybeJson = (val) => {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return val;
    }
  }
  return val;
};

export const safeStorage = {
  get: (key) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try { 
        const val = localStorage.getItem(key);
        if (val !== null) return val;
      } catch {}
    }
    return memoryStore.get(key) || null;
  },
  set: (key, val) => {
    const str = typeof val === 'string' ? val : JSON.stringify(val);
    if (typeof window !== 'undefined' && window.localStorage) {
      try { localStorage.setItem(key, str); } catch {}
    }
    memoryStore.set(key, str);
  },
  remove: (key) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try { localStorage.removeItem(key); } catch {}
    }
    memoryStore.delete(key);
  }
};

const TOKEN_KEY = 'tl_admin_token';
const USER_KEY = 'tl_admin_user';

export const getAuthToken = () => safeStorage.get(TOKEN_KEY);
export const getStoredUser = () => {
  try {
    return JSON.parse(safeStorage.get(USER_KEY) || 'null');
  } catch {
    return null;
  }
};

export const setAuthSession = (token, user) => {
  safeStorage.set(TOKEN_KEY, token);
  safeStorage.set(USER_KEY, JSON.stringify(user));
};

export const clearAuthSession = () => {
  safeStorage.remove(TOKEN_KEY);
  safeStorage.remove(USER_KEY);
};

export const getApiBase = () => {
  const custom = localStorage.getItem('tl_custom_api_url');
  if (custom && custom.trim()) {
    return custom.trim().replace(/\/$/, '');
  }
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/$/, '');
  }
  return '';
};

export const setCustomApiUrl = (url) => {
  if (url) {
    localStorage.setItem('tl_custom_api_url', url.trim());
  } else {
    localStorage.removeItem('tl_custom_api_url');
  }
};

export const apiFetch = (path, options = {}) => {
  const base = getApiBase();
  const url = base ? `${base}${path}` : path;
  return fetch(url, options);
};

const getHeaders = () => {
  const token = getAuthToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// --- STORAGE KEYS & SYNC NOTIFIER ---
export const STORAGE_PRODUCTS_KEY = 'tl_dynamic_products';
export const STORAGE_PORTFOLIO_KEY = 'tl_dynamic_portfolio';
export const STORAGE_TEAM_KEY = 'tl_dynamic_team';
export const STORAGE_SWATCHES_KEY = 'tunikabond_custom_swatches';
export const STORAGE_CALC_KEY = 'tl_dynamic_calc_settings';
export const STORAGE_LEADS_KEY = 'tunikabond_leads';
export const STORAGE_DELETED_LEADS_KEY = 'tunikabond_deleted_leads_v1';
export const STORAGE_ADMINS_KEY = 'tunikabond_custom_admins';
export const STORAGE_REVIEWS_KEY = 'tunikabond_reviews_v1';
export const STORAGE_DELETED_REVIEWS_KEY = 'tunikabond_deleted_reviews_v1';

export const notifyDataChanged = () => {
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('tunikabond_data_updated'));
    } catch {}
  }
};

export const getStoredAdmins = () => {
  try {
    const raw = safeStorage.get(STORAGE_ADMINS_KEY);
    if (!raw) return [];
    const custom = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(custom)) {
      return custom.filter(a => a && a.username);
    }
    return [];
  } catch {
    return [];
  }
};

export const apiHasAdmins = () => {
  return getStoredAdmins().length > 0;
};

const fetchAuthEndpoint = async (path, options = {}) => {
  try {
    const res = await apiFetch(path, options);
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return { remote: false };
    }
    const data = await res.json().catch(() => ({}));
    return { remote: true, ok: res.ok, status: res.status, data };
  } catch {
    return { remote: false };
  }
};

const sendCmsMutation = async (entity, method, { id = null, payload = null } = {}) => {
  const qs = new URLSearchParams({ entity });
  if (id) qs.set('id', String(id));
  return await fetchAuthEndpoint(`/api/cms?${qs.toString()}`, {
    method,
    headers: getHeaders(),
    body: JSON.stringify({ entity, id, payload })
  });
};

const executeCmsWrite = async (entity, method, { id = null, payload = null, localSupabase } = {}) => {
  const cmsRes = await sendCmsMutation(entity, method, { id, payload });
  if (cmsRes.remote) {
    if (!cmsRes.ok) {
      return { success: false, error: cmsRes.data?.error || "Serverda saqlashda xatolik yuz berdi" };
    }
    return { success: true };
  }
  try {
    const { error } = await localSupabase();
    if (error) return { success: false, error: error.message || "Bazada saqlashda xatolik yuz berdi" };
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
};

export const apiGetAuthStatus = async () => {
  const remote = await fetchAuthEndpoint('/api/auth?action=status');
  if (remote.remote && remote.data) {
    return {
      remote: true,
      needsSetup: Boolean(remote.data.needsSetup),
      initialized: Boolean(remote.data.initialized),
      error: remote.data.error || ''
    };
  }
  return {
    remote: false,
    needsSetup: false,
    initialized: apiHasAdmins()
  };
};

export const apiVerifySession = async () => {
  const token = getAuthToken();
  if (!token) return { valid: false };

  const remote = await fetchAuthEndpoint('/api/auth?action=me', {
    headers: getHeaders()
  });
  if (remote.remote) {
    if (remote.ok && remote.data?.authenticated && remote.data.user) {
      safeStorage.set(USER_KEY, JSON.stringify(remote.data.user));
      return { valid: true, user: remote.data.user };
    }
    clearAuthSession();
    return { valid: false, needsSetup: Boolean(remote.data?.needsSetup) };
  }

  return { valid: Boolean(getStoredUser()), user: getStoredUser() };
};

// --- AUTH API ---
export const apiLogin = async (username, password) => {
  const cleanUser = (username || '').trim();
  const cleanPass = (password || '').trim();
  const lowerUser = cleanUser.toLowerCase();

  if (!cleanUser || !cleanPass) {
    return { success: false, error: "Login va parolni kiriting." };
  }

  // 1. Centralized Vercel + Supabase Auth API
  const remote = await fetchAuthEndpoint('/api/auth?action=login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: cleanUser, password: cleanPass })
  });
  if (remote.remote) {
    const data = remote.data || {};
    if (remote.ok && data.success && data.user) {
      setAuthSession(data.token, data.user);
      return { success: true, user: data.user };
    }
    return {
      success: false,
      needsSetup: Boolean(data.needsSetup),
      isUninitialized: Boolean(data.isUninitialized),
      error: data.error || "Login yoki maxfiy parol noto'g'ri."
    };
  }

  // 2. Local offline dev fallback (when /api serverless is not running locally)
  const admins = getStoredAdmins();
  if (admins.length === 0) {
    return { 
      success: false, 
      isUninitialized: true,
      error: "Tizimda administrator hisobi mavjud emas. Iltimos, o'zingiz yangi login va parol yarating." 
    };
  }

  const matched = admins.find(a => (a.username || '').toLowerCase() === lowerUser);

  if (matched) {
    if (matched.password === cleanPass) {
      const safeUser = {
        id: matched.id || `admin-${Date.now()}`,
        username: matched.username,
        fullName: matched.fullName || matched.username,
        role: matched.role || 'Super Admin'
      };
      setAuthSession(`tl-token-${Date.now()}`, safeUser);
      return { success: true, user: safeUser };
    }
    return { success: false, error: "Kiritilgan parol noto'g'ri. Iltimos, qayta tekshiring." };
  }

  return { 
    success: false, 
    error: "Bunday loginli administrator topilmadi." 
  };
};

export const apiRegister = async (username, password, fullName, role = 'Admin') => {
  const cleanUser = (username || '').trim();
  const cleanPass = (password || '').trim();
  const cleanName = (fullName || '').trim() || cleanUser;

  if (!cleanUser || !cleanPass) {
    return { success: false, error: "Login va maxfiy parol kiritilishi shart." };
  }

  if (cleanPass.length < 4) {
    return { success: false, error: "Parol kamida 4 ta belgidan iborat bo'lishi kerak." };
  }

  // 1. Centralized Vercel + Supabase Auth API
  const remote = await fetchAuthEndpoint('/api/auth?action=register', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ username: cleanUser, password: cleanPass, fullName: cleanName, role })
  });
  if (remote.remote) {
    const data = remote.data || {};
    if (remote.ok && data.success && data.user) {
      if (data.token) {
        setAuthSession(data.token, data.user);
      }
      notifyDataChanged();
      return { success: true, user: data.user, token: data.token };
    }
    return {
      success: false,
      needsSetup: Boolean(data.needsSetup),
      error: data.error || "Ro'yxatdan o'tishda xatolik yuz berdi."
    };
  }

  // 2. Local offline dev fallback
  const existing = getStoredAdmins();
  const alreadyExists = existing.some(a => (a.username || '').toLowerCase() === cleanUser.toLowerCase());
  if (alreadyExists) {
    return { success: false, error: "Bu logindagi administrator allaqachon mavjud. Iltimos, boshqa login tanlang." };
  }

  const isFirstAdmin = existing.length === 0;

  const newAdmin = {
    id: `admin-${Date.now()}`,
    username: cleanUser,
    fullName: cleanName,
    role: isFirstAdmin ? 'Super Admin' : (role || 'Admin'),
    password: cleanPass,
    createdAt: new Date().toISOString()
  };

  try {
    const filtered = existing.filter(a => (a.username || '').toLowerCase() !== cleanUser.toLowerCase());
    const updated = [...filtered, newAdmin];
    safeStorage.set(STORAGE_ADMINS_KEY, updated);
  } catch {}

  notifyDataChanged();
  return { success: true, user: newAdmin };
};

export const apiUpdateAdminPassword = async (username, currentPassword, newPassword) => {
  const cleanUser = (username || '').trim().toLowerCase();
  const cleanCurr = (currentPassword || '').trim();
  const cleanNew = (newPassword || '').trim();

  if (!cleanNew || cleanNew.length < 4) {
    return { success: false, error: "Yangi parol kamida 4 ta belgidan iborat bo'lishi kerak." };
  }

  const remote = await fetchAuthEndpoint('/api/auth?action=password', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ username: cleanUser, currentPassword: cleanCurr, newPassword: cleanNew })
  });
  if (remote.remote) {
    const data = remote.data || {};
    if (remote.ok && data.success) {
      if (data.token && data.user) {
        setAuthSession(data.token, data.user);
      }
      notifyDataChanged();
      return { success: true };
    }
    return { success: false, error: data.error || "Parolni o'zgartirishda xatolik yuz berdi." };
  }

  const existing = getStoredAdmins();
  const target = existing.find(a => (a.username || '').toLowerCase() === cleanUser);
  if (!target) {
    return { success: false, error: "Administrator topilmadi." };
  }

  if (target.password !== cleanCurr) {
    return { success: false, error: "Joriy parol noto'g'ri kiritildi." };
  }

  target.password = cleanNew;
  target.updatedAt = new Date().toISOString();

  try {
    safeStorage.set(STORAGE_ADMINS_KEY, existing);
  } catch {}

  notifyDataChanged();
  return { success: true };
};

export const apiGetAdmins = async () => {
  const remote = await fetchAuthEndpoint('/api/auth?action=admins', {
    headers: getHeaders()
  });
  if (remote.remote) {
    if (remote.ok && Array.isArray(remote.data?.admins)) {
      return remote.data.admins;
    }
    return [];
  }

  const list = getStoredAdmins().map(({ password, ...rest }) => rest);

  // Always reflect active logged-in user so Adminlar ro'yxati never shows 0 while signed in
  const activeUser = getStoredUser();
  if (activeUser && (activeUser.username || activeUser.id)) {
    const exists = list.some(
      (a) =>
        (activeUser.id && String(a.id) === String(activeUser.id)) ||
        (activeUser.username && (a.username || '').toLowerCase() === activeUser.username.toLowerCase())
    );
    if (!exists) {
      return [
        {
          id: activeUser.id || `admin-${activeUser.username || 'current'}`,
          username: activeUser.username || 'admin',
          fullName: activeUser.fullName || activeUser.username || 'Bosh Administrator',
          role: activeUser.role || 'Super Admin',
          createdAt: activeUser.createdAt || new Date().toISOString()
        },
        ...list
      ];
    }
  }

  return list;
};

export const apiDeleteAdmin = async (adminId, currentUserId = null) => {
  const remote = await fetchAuthEndpoint('/api/auth?action=delete', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ id: adminId })
  });
  if (remote.remote) {
    const data = remote.data || {};
    if (remote.ok && data.success) {
      notifyDataChanged();
      return { success: true };
    }
    return { success: false, error: data.error || "Adminni o'chirishda xatolik yuz berdi" };
  }

  try {
    const existing = getStoredAdmins();
    const target = existing.find(a => String(a.id) === String(adminId) || a.username === adminId);
    if (!target) {
      return { success: false, error: "Admin topilmadi." };
    }
    if (currentUserId && (String(target.id) === String(currentUserId) || target.username === currentUserId)) {
      return { success: false, error: "O'zingiz kirib turgan hisobni o'chira olmaysiz." };
    }
    const updated = existing.filter(a => String(a.id) !== String(adminId) && a.username !== adminId);
    safeStorage.set(STORAGE_ADMINS_KEY, updated);
    notifyDataChanged();
    return { success: true };
  } catch (err) {
    return { success: false, error: "O'chirishda xatolik yuz berdi" };
  }
};

// --- STATS API ---
export const apiGetStats = async () => {
  try {
    const res = await apiFetch('/api/stats/');
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (data && data.totalLeads !== undefined) return data;
    }
  } catch {}

  const [leadsRes, prodsRes, portsRes, adminsRes, teamRes, swatchesRes] = await Promise.allSettled([
    apiGetLeads(),
    apiGetProducts(),
    apiGetPortfolio(),
    apiGetAdmins(),
    apiGetTeam(),
    apiGetSwatches()
  ]);

  const leads = leadsRes.status === 'fulfilled' && Array.isArray(leadsRes.value) ? leadsRes.value : [];
  const products = prodsRes.status === 'fulfilled' && Array.isArray(prodsRes.value) ? prodsRes.value : [];
  const portfolio = portsRes.status === 'fulfilled' && Array.isArray(portsRes.value) ? portsRes.value : [];
  const admins = adminsRes.status === 'fulfilled' && Array.isArray(adminsRes.value) ? adminsRes.value : [];
  const team = teamRes.status === 'fulfilled' && Array.isArray(teamRes.value) ? teamRes.value : [];
  const swatches = swatchesRes.status === 'fulfilled' && Array.isArray(swatchesRes.value) ? swatchesRes.value : [];

  return {
    totalLeads: leads.length,
    newLeads: leads.filter(l => l.status === 'new' || !l.status).length,
    totalProducts: products.length,
    totalProjects: portfolio.length,
    totalAdmins: admins.length,
    totalTeam: team.length,
    totalSwatches: swatches.length
  };
};

export const cloudPushLead = async (newLead) => {
  // Primary: Save directly to Supabase leads table
  try {
    const supaLead = {
      id: String(newLead.id || `lead-${Date.now()}`),
      name: newLead.name || '',
      phone: newLead.phone || '',
      service: newLead.service || '',
      message: newLead.message || '',
      source: newLead.source || '',
      status: newLead.status || 'new',
      calc_data: newLead.calcData || newLead.calc_data || null,
      photo_url: newLead.photoUrl || newLead.photo_url || null,
      created_at: newLead.timestamp || newLead.date || new Date().toISOString()
    };
    const { error } = await supabase.from('leads').upsert(supaLead);
    if (error) {
      console.warn('Supabase push lead error:', error);
      return false;
    }
    return true;
  } catch (e) {
    console.warn('Supabase push lead exception:', e);
    return false;
  }
};

export const cloudGetCatalogData = async () => null;
export const cloudSaveCatalogData = async () => true;

// --- LEADS API ---
export const apiGetLeads = async () => {
  let supaLeads = [];
  let backendLeads = [];

  // 1. Authenticated serverless API /api/leads (preferred — respects RLS lockdown)
  const remote = await fetchAuthEndpoint('/api/leads', { headers: getHeaders() });
  if (remote.remote) {
    if (remote.status === 401 || remote.status === 403) {
      return [];
    }
    if (remote.ok && Array.isArray(remote.data)) {
      backendLeads = remote.data;
    }
  } else {
    // 2. Direct Supabase fallback only when /api/leads serverless is offline (local dev)
    try {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        supaLeads = data.map(l => ({
          id: l.id,
          name: l.name,
          phone: l.phone,
          service: l.service,
          message: l.message,
          source: l.source,
          status: l.status || 'new',
          calcData: l.calc_data,
          photoUrl: l.photo_url,
          timestamp: l.created_at
        }));
      }
    } catch (err) {
      console.warn('Supabase fetch leads error:', err);
    }
  }

  let localLeads = [];
  try {
    localLeads = JSON.parse(localStorage.getItem(STORAGE_LEADS_KEY) || '[]');
  } catch {}

  // Local statuses map so admin status changes are preserved
  const localStatusMap = new Map();
  localLeads.forEach(l => {
    if (l && l.id && l.status) {
      localStatusMap.set(String(l.id), l.status);
      if (l.phone) {
        localStatusMap.set(String(l.phone), l.status);
      }
    }
  });

  // Tombstone filter: avoid resurrecting leads that were deleted by admin
  let deletedSet = new Set();
  try {
    const rawDeleted = JSON.parse(localStorage.getItem(STORAGE_DELETED_LEADS_KEY) || '[]');
    deletedSet = new Set(rawDeleted.map(String));
  } catch {}

  const map = new Map();
  [...supaLeads, ...backendLeads, ...localLeads].forEach(l => {
    if (l && (l.id || l.phone)) {
      if (l.id && deletedSet.has(String(l.id))) {
        return;
      }
      const key = String(l.id || `${l.phone}_${l.timestamp || l.date}`);
      if (deletedSet.has(key)) {
        return;
      }
      if (!map.has(key)) {
        // Restore local status if admin already updated it
        const savedStatus = localStatusMap.get(String(l.id)) || (l.phone && localStatusMap.get(String(l.phone)));
        map.set(key, {
          ...l,
          status: savedStatus || l.status || 'new'
        });
      }
    }
  });

  const validStatuses = ['new', 'in_progress', 'completed', 'cancelled'];
  const normalized = Array.from(map.values()).map((l, index) => {
    let status = l.status;
    if (!status || !validStatuses.includes(status)) {
      status = 'new';
    }
    return {
      ...l,
      id: l.id || `lead-${index}-${Date.now()}`,
      photoUrl: l.photoUrl || l.photo_url || null,
      calcData: l.calcData || l.calc_data || null,
      status: status,
      timestamp: l.timestamp || l.date || new Date().toISOString()
    };
  });

  normalized.sort((a, b) => new Date(b.timestamp || b.date) - new Date(a.timestamp || a.date));

  // Heal and sync to local storage
  try {
    localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(normalized.slice(0, 100)));
  } catch {}

  return normalized;
};

export const apiUpdateLead = async (leadId, patchData) => {
  // 1. Update via authenticated serverless API first
  const remote = await fetchAuthEndpoint(`/api/leads?id=${encodeURIComponent(String(leadId))}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify({ id: leadId, ...patchData })
  });

  if (remote.remote) {
    if (!remote.ok) return false;
  } else {
    // Fallback to direct Supabase only when /api/leads serverless is offline
    try {
      const supaPatch = { ...patchData };
      if (patchData.calcData) supaPatch.calc_data = patchData.calcData;
      if (patchData.photoUrl) supaPatch.photo_url = patchData.photoUrl;
      delete supaPatch.calcData;
      delete supaPatch.photoUrl;
      await supabase.from('leads').update(supaPatch).eq('id', String(leadId));
    } catch (err) {
      console.warn('Supabase update lead error:', err);
    }
  }

  // Sync to localStorage
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_LEADS_KEY) || '[]');
    const updated = existing.map(l => (String(l.id) === String(leadId) ? { ...l, ...patchData } : l));
    localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(updated));
  } catch {}

  notifyDataChanged();
  return true;
};

export const apiDeleteLead = async (leadId) => {
  // 1. Delete via authenticated serverless API first
  const remote = await fetchAuthEndpoint(`/api/leads?id=${encodeURIComponent(String(leadId))}`, {
    method: 'DELETE',
    headers: getHeaders()
  });

  if (remote.remote) {
    if (!remote.ok) return false;
  } else {
    try {
      await supabase.from('leads').delete().eq('id', String(leadId));
    } catch (err) {
      console.warn('Supabase delete lead error:', err);
    }
  }

  // Sync to localStorage
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_LEADS_KEY) || '[]');
    const updated = existing.filter(l => String(l.id) !== String(leadId));
    localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(updated));
  } catch {}

  // Mark in tombstone set so it is never revived by external feeds or Telegram getUpdates
  try {
    const deletedList = JSON.parse(localStorage.getItem(STORAGE_DELETED_LEADS_KEY) || '[]');
    const strId = String(leadId);
    if (!deletedList.includes(strId)) {
      deletedList.push(strId);
      localStorage.setItem(STORAGE_DELETED_LEADS_KEY, JSON.stringify(deletedList.slice(-300)));
    }
  } catch {}

  notifyDataChanged();
  return true;
};

export const IMAGE_FILE_ACCEPT = 'image/*,.heic,.heif,image/heic,image/heif';

const HEIC_MIME_RE = /heic|heif/i;
const HEIC_EXT_RE = /\.(heic|heif)$/i;
const SVG_EXT_RE = /\.svg$/i;

const isHeicFileHint = (file) =>
  Boolean(file && (HEIC_MIME_RE.test(file.type || '') || HEIC_EXT_RE.test(file.name || '')));

const readBlobAsDataUrl = (blob) =>
  new Promise((resolve) => {
    if (!blob) return resolve(null);
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result || null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });

const drawBlobToJpegDataUrl = (blob, maxWidth = 1000, maxHeight = 1000, quality = 0.85) =>
  new Promise((resolve) => {
    if (!blob || typeof document === 'undefined' || typeof URL === 'undefined') {
      return resolve(null);
    }
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    const cleanup = () => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {}
    };

    img.onload = () => {
      try {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (!width || !height) {
          cleanup();
          return resolve(null);
        }

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          return resolve(null);
        }
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        cleanup();
        resolve(dataUrl && dataUrl.startsWith('data:image/jpeg') ? dataUrl : null);
      } catch {
        cleanup();
        resolve(null);
      }
    };
    img.onerror = () => {
      cleanup();
      resolve(null);
    };
    img.src = objectUrl;
  });

const convertHeicToJpegBlob = async (file, quality = 0.9) => {
  try {
    const { isHeic, heicTo } = await import('heic-to/csp');
    const likelyHeic = isHeicFileHint(file) || (await isHeic(file).catch(() => false));
    if (!likelyHeic) return null;
    const jpegBlob = await heicTo({
      blob: file,
      type: 'image/jpeg',
      quality: Math.min(0.95, Math.max(0.75, quality))
    });
    return jpegBlob || null;
  } catch (err) {
    console.error('HEIC conversion error:', err);
    return null;
  }
};

// Helper for client-side image compression (Max 1000px, 85% JPEG, auto HEIC/HEIF -> JPEG)
export const compressImageFile = async (file, maxWidth = 1000, maxHeight = 1000, quality = 0.85) => {
  if (!file) return null;

  if (file.type === 'image/svg+xml' || SVG_EXT_RE.test(file.name || '')) {
    return await readBlobAsDataUrl(file);
  }

  if (isHeicFileHint(file)) {
    const jpegBlob = await convertHeicToJpegBlob(file, Math.max(quality, 0.9));
    if (jpegBlob) {
      const compressed = await drawBlobToJpegDataUrl(jpegBlob, maxWidth, maxHeight, quality);
      if (compressed) return compressed;
      const fallbackUrl = await readBlobAsDataUrl(jpegBlob);
      if (fallbackUrl && fallbackUrl.startsWith('data:image/jpeg')) return fallbackUrl;
    }
    // Native browser decode fallback (e.g., Safari or misnamed JPEG)
    return await drawBlobToJpegDataUrl(file, maxWidth, maxHeight, quality);
  }

  const directCompressed = await drawBlobToJpegDataUrl(file, maxWidth, maxHeight, quality);
  if (directCompressed) return directCompressed;

  // Fallback for HEIC/HEIF files with generic/empty MIME type or extension
  const heicBlob = await convertHeicToJpegBlob(file, Math.max(quality, 0.9));
  if (heicBlob) {
    const compressed = await drawBlobToJpegDataUrl(heicBlob, maxWidth, maxHeight, quality);
    if (compressed) return compressed;
    const fallbackUrl = await readBlobAsDataUrl(heicBlob);
    if (fallbackUrl && fallbackUrl.startsWith('data:image/jpeg')) return fallbackUrl;
  }

  return null;
};

// --- PRODUCTS API ---
export const apiGetProducts = async () => {
  // 1. Fetch from Supabase products table (single source of truth)
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });
    if (!error && Array.isArray(data)) {
      const formatted = data.map(p => {
        const specs = p.specs || {};
        const shortDesc = p.shortDesc || specs.shortDesc || '';
        const priceRange = p.priceRange || p.price || '';
        return {
          ...p,
          priceRange,
          shortDesc,
          specs,
          isActive: p.is_active !== false
        };
      });
      safeStorage.set(STORAGE_PRODUCTS_KEY, formatted);
      return formatted;
    }
  } catch (e) {
    console.warn('Supabase get products error:', e);
  }

  // Fallbacks only if Supabase connection failed
  try {
    const res = await apiFetch('/api/products/');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
    }
  } catch {}

  try {
    const saved = localStorage.getItem(STORAGE_PRODUCTS_KEY) || localStorage.getItem('tunikabond_custom_products');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  // Only return defaults on first-ever visit (no Supabase data yet)
  return initialProducts;
};

export const apiCreateProduct = async (productData) => {
  const newProduct = { ...productData, id: productData.id || `prod-${Date.now()}` };

  const specsData = { ...(newProduct.specs || {}) };
  if (newProduct.shortDesc) {
    specsData.shortDesc = newProduct.shortDesc;
  }

  const dbPayload = {
    id: String(newProduct.id),
    name: typeof newProduct.name === 'string' ? { uz: newProduct.name, ru: newProduct.name, en: newProduct.name } : newProduct.name,
    category: newProduct.category || '',
    price: newProduct.priceRange || newProduct.price || '',
    thickness: newProduct.thickness || '',
    coating: newProduct.coating || '',
    warranty: newProduct.warranty || '',
    image: newProduct.image || '',
    specs: specsData,
    badge: newProduct.badge || null,
    is_active: newProduct.isActive !== false
  };

  const cmsRes = await sendCmsMutation('products', 'POST', { payload: dbPayload });
  if (cmsRes.remote) {
    if (!cmsRes.ok) {
      return { success: false, error: cmsRes.data?.error || "Bazada saqlashda xatolik yuz berdi" };
    }
  } else {
    try {
      const { error } = await supabase.from('products').upsert(dbPayload);
      if (error) {
        console.error('Supabase create product error:', error);
        return { success: false, error: error.message || "Bazada saqlashda xatolik yuz berdi" };
      }
    } catch (e) {
      console.warn('Supabase create product exception:', e);
      return { success: false, error: e.message };
    }
  }

  try {
    const saved = localStorage.getItem(STORAGE_PRODUCTS_KEY);
    const current = saved ? JSON.parse(saved) : [];
    const updated = [newProduct, ...(Array.isArray(current) ? current.filter(p => p.id !== newProduct.id) : [])];
    localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(updated));
    localStorage.setItem('tunikabond_custom_products', JSON.stringify(updated));
  } catch {}

  notifyDataChanged();
  return { success: true, product: newProduct };
};

export const apiUpdateProduct = async (productId, productData) => {
  const specsData = { ...(productData.specs || {}) };
  if (productData.shortDesc) {
    specsData.shortDesc = productData.shortDesc;
  }

  const supaPayload = {};
  if (productData.name !== undefined) supaPayload.name = typeof productData.name === 'string' ? { uz: productData.name, ru: productData.name, en: productData.name } : productData.name;
  if (productData.category !== undefined) supaPayload.category = productData.category;
  if (productData.priceRange !== undefined || productData.price !== undefined) {
    supaPayload.price = productData.priceRange || productData.price || '';
  }
  if (productData.thickness !== undefined) supaPayload.thickness = productData.thickness;
  if (productData.coating !== undefined) supaPayload.coating = productData.coating;
  if (productData.warranty !== undefined) supaPayload.warranty = productData.warranty;
  if (productData.image !== undefined) supaPayload.image = productData.image;
  if (productData.specs !== undefined || productData.shortDesc !== undefined) {
    supaPayload.specs = specsData;
  }
  if (productData.badge !== undefined) supaPayload.badge = productData.badge;
  if (productData.isActive !== undefined) supaPayload.is_active = productData.isActive;

  const cmsRes = await sendCmsMutation('products', 'PUT', { id: productId, payload: supaPayload });
  if (cmsRes.remote) {
    if (!cmsRes.ok) return { success: false, error: cmsRes.data?.error || "Yangilashda xatolik" };
  } else {
    try {
      const { error } = await supabase.from('products').update(supaPayload).eq('id', String(productId));
      if (error) {
        console.error('Supabase update product error:', error);
        return { success: false, error: error.message };
      }
    } catch (e) {
      console.warn('Supabase update product error:', e);
      return { success: false, error: e.message };
    }
  }

  try {
    const saved = localStorage.getItem(STORAGE_PRODUCTS_KEY);
    if (saved) {
      const current = JSON.parse(saved);
      const updated = Array.isArray(current) ? current.map(p => p.id === productId ? { ...p, ...productData } : p) : [];
      localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(updated));
      localStorage.setItem('tunikabond_custom_products', JSON.stringify(updated));
    }
  } catch {}

  notifyDataChanged();
  return { success: true };
};

export const apiDeleteProduct = async (productId) => {
  const cmsRes = await sendCmsMutation('products', 'DELETE', { id: productId });
  if (!cmsRes.remote) {
    try {
      const { error } = await supabase.from('products').delete().eq('id', String(productId));
      if (error) console.error('Supabase delete product error:', error);
    } catch (e) {
      console.warn('Supabase delete product error:', e);
    }
  } else if (!cmsRes.ok) {
    return false;
  }

  try {
    const saved = localStorage.getItem(STORAGE_PRODUCTS_KEY);
    if (saved) {
      const current = JSON.parse(saved);
      const updated = Array.isArray(current) ? current.filter(p => String(p.id) !== String(productId)) : [];
      localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(updated));
      localStorage.setItem('tunikabond_custom_products', JSON.stringify(updated));
    }
  } catch {}

  notifyDataChanged();
  return true;
};

// --- PORTFOLIO API ---
export const apiGetPortfolio = async () => {
  // 1. Fetch from Supabase portfolio table (single source of truth)
  try {
    const { data, error } = await supabase
      .from('portfolio')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      const formatted = data.map(item => {
        const desc = item.description || item.desc || {};
        return {
          ...item,
          masterId: item.master_id || item.masterId || null,
          masterName: desc.masterName || item.masterName || '',
          masterPhoto: desc.masterPhoto || item.masterPhoto || '',
          masterRole: desc.masterRole || item.masterRole || '',
          material: desc.material || item.material || '',
          area: desc.area || item.area || '',
          time: desc.time || item.duration || '',
          desc
        };
      });
      safeStorage.set(STORAGE_PORTFOLIO_KEY, formatted);
      return formatted;
    }
  } catch (e) {
    console.warn('Supabase get portfolio error:', e);
  }

  try {
    const res = await apiFetch('/api/portfolio/');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
    }
  } catch {}

  try {
    const saved = localStorage.getItem(STORAGE_PORTFOLIO_KEY) || localStorage.getItem('tunikabond_custom_portfolio');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  return initialPortfolio;
};

export const apiCreatePortfolio = async (itemData) => {
  const newItem = { ...itemData, id: itemData.id || ('port-' + Date.now()) };

  const descData = typeof newItem.desc === 'object' ? { ...newItem.desc } : {};
  if (newItem.material !== undefined) descData.material = newItem.material;
  if (newItem.area !== undefined) descData.area = newItem.area;
  if (newItem.time !== undefined) descData.time = newItem.time;
  if (newItem.masterName) descData.masterName = newItem.masterName;
  if (newItem.masterPhoto && !String(newItem.masterPhoto).startsWith('data:')) {
    descData.masterPhoto = newItem.masterPhoto;
  }
  if (newItem.masterRole) descData.masterRole = newItem.masterRole;

  const dbPayload = {
    id: String(newItem.id),
    title: typeof newItem.title === 'string' ? { uz: newItem.title, ru: newItem.title, en: newItem.title } : newItem.title,
    category: newItem.category || '',
    image: newItem.image || '',
    master_id: newItem.masterId ? String(newItem.masterId) : null,
    duration: newItem.duration || newItem.time || '',
    location: newItem.location || '',
    description: descData
  };

  const writeRes = await executeCmsWrite('portfolio', 'POST', {
    payload: dbPayload,
    localSupabase: () => supabase.from('portfolio').upsert(dbPayload)
  });
  if (!writeRes.success) return writeRes;

  try {
    const saved = localStorage.getItem(STORAGE_PORTFOLIO_KEY);
    const current = saved ? JSON.parse(saved) : [];
    const updated = [newItem, ...(Array.isArray(current) ? current.filter(i => i.id !== newItem.id) : [])];
    localStorage.setItem(STORAGE_PORTFOLIO_KEY, JSON.stringify(updated));
    localStorage.setItem('tunikabond_custom_portfolio', JSON.stringify(updated));
  } catch {}

  notifyDataChanged();
  return { success: true, item: newItem };
};

export const apiUpdatePortfolio = async (itemId, itemData) => {
  const descData = typeof itemData.desc === 'object' ? { ...itemData.desc } : {};
  if (itemData.material !== undefined) descData.material = itemData.material;
  if (itemData.area !== undefined) descData.area = itemData.area;
  if (itemData.time !== undefined) descData.time = itemData.time;
  if (itemData.masterName) descData.masterName = itemData.masterName;
  if (itemData.masterPhoto && !String(itemData.masterPhoto).startsWith('data:')) {
    descData.masterPhoto = itemData.masterPhoto;
  }
  if (itemData.masterRole) descData.masterRole = itemData.masterRole;

  const supaPayload = {};
  if (itemData.title !== undefined) supaPayload.title = typeof itemData.title === 'string' ? { uz: itemData.title, ru: itemData.title, en: itemData.title } : itemData.title;
  if (itemData.category !== undefined) supaPayload.category = itemData.category;
  if (itemData.image !== undefined) supaPayload.image = itemData.image;
  if (itemData.masterId !== undefined) supaPayload.master_id = itemData.masterId ? String(itemData.masterId) : null;
  if (itemData.duration !== undefined || itemData.time !== undefined) {
    supaPayload.duration = itemData.duration || itemData.time || '';
  }
  if (itemData.location !== undefined) supaPayload.location = itemData.location;
  supaPayload.description = descData;

  const writeRes = await executeCmsWrite('portfolio', 'PUT', {
    id: itemId,
    payload: supaPayload,
    localSupabase: () => supabase.from('portfolio').update(supaPayload).eq('id', String(itemId))
  });
  if (!writeRes.success) return writeRes;

  try {
    const saved = localStorage.getItem(STORAGE_PORTFOLIO_KEY);
    if (saved) {
      const current = JSON.parse(saved);
      const updated = Array.isArray(current) ? current.map(item => item.id === itemId ? { ...item, ...itemData } : item) : [];
      localStorage.setItem(STORAGE_PORTFOLIO_KEY, JSON.stringify(updated));
      localStorage.setItem('tunikabond_custom_portfolio', JSON.stringify(updated));
    }
  } catch {}

  notifyDataChanged();
  return { success: true };
};

export const apiDeletePortfolio = async (itemId) => {
  const writeRes = await executeCmsWrite('portfolio', 'DELETE', {
    id: itemId,
    localSupabase: () => supabase.from('portfolio').delete().eq('id', String(itemId))
  });
  if (!writeRes.success) return false;

  try {
    const saved = localStorage.getItem(STORAGE_PORTFOLIO_KEY);
    if (saved) {
      const current = JSON.parse(saved);
      const updated = Array.isArray(current) ? current.filter(item => String(item.id) !== String(itemId)) : [];
      localStorage.setItem(STORAGE_PORTFOLIO_KEY, JSON.stringify(updated));
      localStorage.setItem('tunikabond_custom_portfolio', JSON.stringify(updated));
    }
  } catch {}

  notifyDataChanged();
  return true;
};

// --- TEAM & MASTERS API ---
export const apiGetTeam = async () => {
  // 1. Fetch from Supabase team table (single source of truth)
  try {
    const { data, error } = await supabase
      .from('team')
      .select('*')
      .order('created_at', { ascending: true });
    if (!error && Array.isArray(data)) {
      const formatted = data.map(m => ({
        ...m,
        completedProjects: m.completed_projects || m.completedProjects || '',
        isLeader: m.is_leader !== undefined ? m.is_leader : (m.isLeader || false)
      }));
      safeStorage.set(STORAGE_TEAM_KEY, formatted);
      return formatted;
    }
  } catch (e) {
    console.warn('Supabase get team error:', e);
  }

  try {
    const saved = localStorage.getItem(STORAGE_TEAM_KEY) || localStorage.getItem('tunikabond_custom_team');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  return initialTeam;
};

export const apiCreateTeamMember = async (memberData) => {
  const newMember = { ...memberData, id: memberData.id || ('team-' + Date.now()) };

  const dbPayload = {
    id: String(newMember.id),
    name: newMember.name,
    role: newMember.role || '',
    label: newMember.label || '',
    phone: newMember.phone || '',
    photo: newMember.photo || '',
    experience: newMember.experience || '',
    completed_projects: newMember.completedProjects || newMember.completed_projects || '',
    bio: newMember.bio || '',
    works: newMember.works || [],
    is_leader: newMember.isLeader || newMember.is_leader || false
  };

  const writeRes = await executeCmsWrite('team', 'POST', {
    payload: dbPayload,
    localSupabase: () => supabase.from('team').upsert(dbPayload)
  });
  if (!writeRes.success) return writeRes;

  try {
    const saved = localStorage.getItem(STORAGE_TEAM_KEY);
    const current = saved ? JSON.parse(saved) : [];
    const updated = [newMember, ...(Array.isArray(current) ? current.filter(m => m.id !== newMember.id) : [])];
    localStorage.setItem(STORAGE_TEAM_KEY, JSON.stringify(updated));
    localStorage.setItem('tunikabond_custom_team', JSON.stringify(updated));
  } catch {}

  notifyDataChanged();
  return { success: true, member: newMember };
};

export const apiUpdateTeamMember = async (memberId, memberData) => {
  const supaPayload = {};
  if (memberData.name !== undefined) supaPayload.name = memberData.name;
  if (memberData.role !== undefined) supaPayload.role = memberData.role;
  if (memberData.label !== undefined) supaPayload.label = memberData.label;
  if (memberData.phone !== undefined) supaPayload.phone = memberData.phone;
  if (memberData.photo !== undefined) supaPayload.photo = memberData.photo;
  if (memberData.experience !== undefined) supaPayload.experience = memberData.experience;
  if (memberData.completedProjects !== undefined || memberData.completed_projects !== undefined) {
    supaPayload.completed_projects = memberData.completedProjects || memberData.completed_projects || '';
  }
  if (memberData.bio !== undefined) supaPayload.bio = memberData.bio;
  if (memberData.works !== undefined) supaPayload.works = memberData.works;
  if (memberData.isLeader !== undefined || memberData.is_leader !== undefined) {
    supaPayload.is_leader = memberData.isLeader !== undefined ? memberData.isLeader : memberData.is_leader;
  }

  const writeRes = await executeCmsWrite('team', 'PUT', {
    id: memberId,
    payload: supaPayload,
    localSupabase: () => supabase.from('team').update(supaPayload).eq('id', String(memberId))
  });
  if (!writeRes.success) return writeRes;

  try {
    const saved = localStorage.getItem(STORAGE_TEAM_KEY);
    if (saved) {
      const current = JSON.parse(saved);
      const updated = Array.isArray(current) ? current.map(m => m.id === memberId ? { ...m, ...memberData } : m) : [];
      localStorage.setItem(STORAGE_TEAM_KEY, JSON.stringify(updated));
      localStorage.setItem('tunikabond_custom_team', JSON.stringify(updated));
    }
  } catch {}

  notifyDataChanged();
  return { success: true };
};

export const apiDeleteTeamMember = async (memberId) => {
  const writeRes = await executeCmsWrite('team', 'DELETE', {
    id: memberId,
    localSupabase: () => supabase.from('team').delete().eq('id', String(memberId))
  });
  if (!writeRes.success) return false;

  try {
    const saved = localStorage.getItem(STORAGE_TEAM_KEY);
    if (saved) {
      const current = JSON.parse(saved);
      const updated = Array.isArray(current) ? current.filter(m => String(m.id) !== String(memberId)) : [];
      localStorage.setItem(STORAGE_TEAM_KEY, JSON.stringify(updated));
      localStorage.setItem('tunikabond_custom_team', JSON.stringify(updated));
    }
  } catch {}

  notifyDataChanged();
  return true;
};

export const apiGetReviews = async () => {
  // Tombstone filter: avoid resurrecting reviews that were deleted by admin
  let deletedSet = new Set();
  try {
    const rawDeleted = JSON.parse(safeStorage.get(STORAGE_DELETED_REVIEWS_KEY) || '[]');
    deletedSet = new Set(rawDeleted.map(String));
  } catch {}

  // 1. Fetch from Supabase (Persistent multi-user cross-device database)
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      const filtered = data.filter(r => r && r.id && !deletedSet.has(String(r.id)));
      safeStorage.set(STORAGE_REVIEWS_KEY, filtered);
      safeStorage.set('tunikabond_reviews_synced_v1', '1');
      return filtered;
    }
  } catch (err) {
    console.warn('Supabase fetch reviews error:', err);
  }

  // 2. Fetch from serverless API /api/reviews fallback
  try {
    const res = await fetch('/api/reviews');
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (Array.isArray(data)) {
        const filtered = data.filter(r => r && r.id && !deletedSet.has(String(r.id)));
        safeStorage.set(STORAGE_REVIEWS_KEY, filtered);
        safeStorage.set('tunikabond_reviews_synced_v1', '1');
        return filtered;
      }
    }
  } catch {}

  // 3. Check local storage
  try {
    const saved = safeStorage.get(STORAGE_REVIEWS_KEY);
    if (saved) {
      const parsed = typeof saved === 'string' ? JSON.parse(saved) : saved;
      if (Array.isArray(parsed)) {
        return parsed.filter(r => r && r.id && !deletedSet.has(String(r.id)));
      }
    }
  } catch {}

  return null;
};

export const apiAddReview = async (reviewData) => {
  const newReview = {
    id: reviewData.id || `rev-${Date.now()}`,
    name: reviewData.name?.trim() || "Mijoz",
    role: reviewData.role?.trim() || "Buyurtmachi",
    project: reviewData.project?.trim() || "Fasad yoki naves montaji",
    location: reviewData.location?.trim() || "Toshkent shahri",
    rating: Number(reviewData.rating) || 5,
    comment: reviewData.comment?.trim() || "",
    date: reviewData.date || new Date().toLocaleDateString('uz-UZ', { month: 'long', year: 'numeric' })
  };

  // Ensure re-added or edited review ID is removed from deleted tombstones
  try {
    const rawDeleted = JSON.parse(safeStorage.get(STORAGE_DELETED_REVIEWS_KEY) || '[]');
    const strId = String(newReview.id);
    if (Array.isArray(rawDeleted) && rawDeleted.includes(strId)) {
      safeStorage.set(STORAGE_DELETED_REVIEWS_KEY, JSON.stringify(rawDeleted.filter(id => String(id) !== strId)));
    }
  } catch {}

  // 1. Save directly to Supabase reviews table (Instant & permanent for all users!)
  try {
    const { error } = await supabase.from('reviews').upsert({
      id: String(newReview.id),
      name: newReview.name,
      role: newReview.role,
      project: newReview.project,
      location: newReview.location,
      rating: newReview.rating,
      comment: newReview.comment,
      date: newReview.date,
      created_at: new Date().toISOString()
    });
    if (error) console.warn('Supabase upsert review error:', error);
  } catch (e) {
    console.warn('Supabase upsert review error:', e);
  }

  // 2. Forward to serverless API /api/reviews for Telegram notification
  try {
    fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newReview,
        skipTelegram: Boolean(reviewData.skipTelegram)
      })
    }).catch(() => {});
  } catch {}

  // 3. Save locally immediately
  try {
    const raw = safeStorage.get(STORAGE_REVIEWS_KEY);
    const current = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : [];
    const updated = [newReview, ...current.filter(r => String(r.id) !== String(newReview.id))];
    safeStorage.set(STORAGE_REVIEWS_KEY, updated);
  } catch {}

  notifyDataChanged();
  return { success: true, review: newReview };
};

export const apiDeleteReview = async (reviewId) => {
  const strId = String(reviewId);
  const numId = parseInt(strId, 10);

  // 1. Delete via authenticated serverless API first
  const remote = await fetchAuthEndpoint('/api/reviews?id=' + encodeURIComponent(strId), {
    method: 'DELETE',
    headers: getHeaders()
  });
  if (remote.remote) {
    if (!remote.ok) return false;
  } else {
    try {
      const { error } = await supabase.from('reviews').delete().eq('id', strId);
      if (error && !isNaN(numId)) {
        await supabase.from('reviews').delete().eq('id', numId);
      }
    } catch (e) {
      console.warn('Supabase delete review error:', e);
      try {
        if (!isNaN(numId)) {
          await supabase.from('reviews').delete().eq('id', numId);
        }
      } catch {}
    }
  }

  // 2. Mark in tombstone set so it can NEVER be revived locally
  try {
    const deletedList = JSON.parse(safeStorage.get(STORAGE_DELETED_REVIEWS_KEY) || '[]');
    if (!deletedList.includes(strId)) {
      deletedList.push(strId);
      safeStorage.set(STORAGE_DELETED_REVIEWS_KEY, JSON.stringify(deletedList.slice(-500)));
    }
  } catch {}

  // 3. Immediately clean local cache
  try {
    const raw = safeStorage.get(STORAGE_REVIEWS_KEY);
    const existing = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : [];
    if (Array.isArray(existing)) {
      const updated = existing.filter(r => String(r.id) !== strId);
      safeStorage.set(STORAGE_REVIEWS_KEY, updated);
    }
  } catch {}

  notifyDataChanged();
  return true;
};

const dataUrlToBlob = (dataUrl) => {
  try {
    const [meta, b64] = String(dataUrl).split(',');
    const mimeMatch = meta.match(/data:([^;]+)/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
};

// --- BULLETPROOF FILE UPLOAD API ---
// Compresses raster images (900px, 80% JPEG, auto HEIC -> JPEG) and uploads to Supabase Storage (`media`) when enabled
export const apiUploadFile = async (file) => {
  if (!file) return { success: false, error: "Fayl tanlanmadi" };

  // 1. Create client-side optimized JPEG/SVG Base64 preview (auto-converts iPhone HEIC/HEIF)
  let localDataUrl = null;
  try {
    localDataUrl = await compressImageFile(file, 900, 900, 0.8);
  } catch (e) {
    console.error("Compression error:", e);
  }

  if (localDataUrl && HEIC_MIME_RE.test(localDataUrl.slice(0, 40))) {
    localDataUrl = null;
  }

  if (!localDataUrl) {
    return {
      success: false,
      error: "Rasm formatini o'qib bo'lmadi. Iltimos, JPEG, PNG, WEBP yoki HEIC rasm yuklang."
    };
  }

  const outFilename = isHeicFileHint(file) ? file.name.replace(HEIC_EXT_RE, '.jpg') : file.name;

  // 2. Try Supabase Storage (`media` public bucket) for fast CDN URLs instead of bloated DB strings
  try {
    const uploadBlob = dataUrlToBlob(localDataUrl);
    if (uploadBlob) {
      const ext = uploadBlob.type === 'image/svg+xml' ? 'svg' : 'jpg';
      const storagePath = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('media')
        .upload(storagePath, uploadBlob, { contentType: uploadBlob.type, upsert: false });
      if (!upErr) {
        const { data: pub } = supabase.storage.from('media').getPublicUrl(storagePath);
        if (pub?.publicUrl) {
          return { success: true, url: pub.publicUrl, filename: outFilename };
        }
      }
    }
  } catch {}

  // 3. Only attempt server upload if on localhost / local Flask backend (skip raw HEIC)
  const isLocalhost = typeof window !== 'undefined' && 
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  if (isLocalhost && !isHeicFileHint(file)) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);

      const res = await apiFetch('/api/upload/', {
        method: 'POST',
        body: formData,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && data.success && data.url) {
          return { success: true, url: data.url, filename: data.filename || outFilename };
        }
      }
    } catch (err) {
      // Backend not running on localhost, fallback to Data URL
    }
  }

  // 4. Guaranteed instant fallback (optimized Base64 JPEG when Storage bucket isn't active)
  return {
    success: true,
    url: localDataUrl,
    filename: outFilename,
    isLocal: true
  };
};

export const apiExportLeadsUrl = () => '/api/leads/export';

// --- CALCULATOR SETTINGS API ---
export const DEFAULT_CALC_SETTINGS = {
  materialPrices: {
    tunikabond_standard: 115000,
    tunikabond_premium: 135000,
    alyukabond_standard: 155000,
    alyukabond_fireproof: 235000,
    profnastil: 75000
  },
  installationRates: {
    cottage: 65000,
    commercial: 75000,
    cornice: 50000,
    roof: 45000
  }
};

export const apiGetCalcSettings = async () => {
  try {
    const res = await apiFetch('/api/calculator/settings');
    if (res.ok) {
      const data = await res.json();
      if (data && data.materialPrices) return data;
    }
  } catch {}

  // Cloud sync
  try {
    const cData = await cloudGetCatalogData();
    if (cData?.calcSettings?.materialPrices) {
      try {
        localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(cData.calcSettings));
      } catch {}
      return cData.calcSettings;
    }
  } catch {}

  try {
    const saved = localStorage.getItem(STORAGE_CALC_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.materialPrices) return parsed;
    }
  } catch {}

  return DEFAULT_CALC_SETTINGS;
};

export const apiUpdateCalcSettings = async (settings) => {
  try {
    await apiFetch('/api/calculator/settings', {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(settings)
    });
  } catch {}

  try {
    localStorage.setItem(STORAGE_CALC_KEY, JSON.stringify(settings));
  } catch {}

  try {
    await cloudSaveCatalogData({ calcSettings: settings });
  } catch {}

  notifyDataChanged();
  return { success: true, settings };
};

const withBestSellerFinish = (finishVal, isBestSeller) => {
  const parsed = parseMaybeJson(finishVal);
  if (typeof parsed === 'object' && parsed !== null) {
    return { ...parsed, bestSeller: Boolean(isBestSeller) };
  }
  const text = String(finishVal || '');
  return { uz: text, ru: text, en: text, bestSeller: Boolean(isBestSeller) };
};

// --- SWATCHES (RANGLAR VA TEKSTURALAR) API ---
export const apiGetSwatches = async () => {
  // 1. Fetch from Supabase swatches table (single source of truth)
  try {
    const { data, error } = await supabase
      .from('swatches')
      .select('*')
      .order('created_at', { ascending: true });
    if (!error && Array.isArray(data)) {
      const formatted = data.map(s => {
        const parsedFinish = parseMaybeJson(s.finish);
        const parsedName = parseMaybeJson(s.name);
        return {
          ...s,
          name: parsedName,
          texture: parseMaybeJson(s.texture),
          finish: parsedFinish,
          coating: parseMaybeJson(s.coating),
          application: parseMaybeJson(s.application),
          isBestSeller: Boolean(
            (typeof parsedFinish === 'object' && parsedFinish?.bestSeller) ||
            (typeof parsedName === 'object' && parsedName?.bestSeller) ||
            s.isBestSeller
          ),
          colorHex: s.color_hex || s.colorHex,
          bgGradient: s.bg_gradient || s.bgGradient
        };
      });
      safeStorage.set(STORAGE_SWATCHES_KEY, formatted);
      return formatted;
    }
  } catch (e) {
    console.warn('Supabase get swatches error:', e);
  }

  try {
    const res = await apiFetch('/api/swatches/');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
    }
  } catch {}

  try {
    const saved = localStorage.getItem(STORAGE_SWATCHES_KEY) || localStorage.getItem('tl_dynamic_swatches');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  return initialSwatches;
};

export const apiCreateSwatch = async (swatchData) => {
  const finishPayload = withBestSellerFinish(swatchData.finish, swatchData.isBestSeller);
  const newSwatch = {
    ...swatchData,
    finish: finishPayload,
    isBestSeller: Boolean(swatchData.isBestSeller),
    id: swatchData.id || `swatch-${Date.now()}`
  };

  const dbPayload = {
    id: String(newSwatch.id),
    name: typeof newSwatch.name === 'string' ? { uz: newSwatch.name, ru: newSwatch.name, en: newSwatch.name } : newSwatch.name,
    category: newSwatch.category || '',
    code: newSwatch.code || '',
    color_hex: newSwatch.colorHex || newSwatch.color_hex || '',
    bg_gradient: newSwatch.bgGradient || newSwatch.bg_gradient || '',
    image: newSwatch.image || '',
    texture: newSwatch.texture || '',
    finish: finishPayload,
    coating: newSwatch.coating || '',
    application: newSwatch.application || ''
  };

  const writeRes = await executeCmsWrite('swatches', 'POST', {
    payload: dbPayload,
    localSupabase: () => supabase.from('swatches').upsert(dbPayload)
  });
  if (!writeRes.success) return writeRes;

  try {
    const existing = await apiGetSwatches();
    const updated = [newSwatch, ...existing.filter(s => String(s.id) !== String(newSwatch.id))];
    localStorage.setItem(STORAGE_SWATCHES_KEY, JSON.stringify(updated));
    localStorage.setItem('tl_dynamic_swatches', JSON.stringify(updated));
  } catch {}

  notifyDataChanged();
  return { success: true, swatch: newSwatch };
};

export const apiUpdateSwatch = async (swatchId, swatchData) => {
  const supaPayload = {};
  if (swatchData.name !== undefined) supaPayload.name = typeof swatchData.name === 'string' ? { uz: swatchData.name, ru: swatchData.name, en: swatchData.name } : swatchData.name;
  if (swatchData.category !== undefined) supaPayload.category = swatchData.category;
  if (swatchData.code !== undefined) supaPayload.code = swatchData.code;
  if (swatchData.colorHex !== undefined || swatchData.color_hex !== undefined) {
    supaPayload.color_hex = swatchData.colorHex || swatchData.color_hex;
  }
  if (swatchData.bgGradient !== undefined || swatchData.bg_gradient !== undefined) {
    supaPayload.bg_gradient = swatchData.bgGradient || swatchData.bg_gradient;
  }
  if (swatchData.image !== undefined) supaPayload.image = swatchData.image;
  if (swatchData.texture !== undefined) supaPayload.texture = swatchData.texture;
  if (swatchData.finish !== undefined || swatchData.isBestSeller !== undefined) {
    supaPayload.finish = withBestSellerFinish(swatchData.finish || '', swatchData.isBestSeller);
  }
  if (swatchData.coating !== undefined) supaPayload.coating = swatchData.coating;
  if (swatchData.application !== undefined) supaPayload.application = swatchData.application;

  const writeRes = await executeCmsWrite('swatches', 'PUT', {
    id: swatchId,
    payload: supaPayload,
    localSupabase: () => supabase.from('swatches').update(supaPayload).eq('id', String(swatchId))
  });
  if (!writeRes.success) return writeRes;

  try {
    const existing = await apiGetSwatches();
    const updated = existing.map(s => String(s.id) === String(swatchId) ? { ...s, ...swatchData } : s);
    localStorage.setItem(STORAGE_SWATCHES_KEY, JSON.stringify(updated));
    localStorage.setItem('tl_dynamic_swatches', JSON.stringify(updated));
  } catch {}

  notifyDataChanged();
  return { success: true };
};

export const apiDeleteSwatch = async (swatchId) => {
  const writeRes = await executeCmsWrite('swatches', 'DELETE', {
    id: swatchId,
    localSupabase: () => supabase.from('swatches').delete().eq('id', String(swatchId))
  });
  if (!writeRes.success) return writeRes;

  try {
    const saved = localStorage.getItem(STORAGE_SWATCHES_KEY) || localStorage.getItem('tl_dynamic_swatches');
    const current = saved ? JSON.parse(saved) : [];
    const updated = Array.isArray(current) ? current.filter(s => String(s.id) !== String(swatchId)) : [];
    localStorage.setItem(STORAGE_SWATCHES_KEY, JSON.stringify(updated));
    localStorage.setItem('tl_dynamic_swatches', JSON.stringify(updated));
  } catch {}

  notifyDataChanged();
  return { success: true };
};

// --- DATA BACKUP & RESTORE API ---
export const apiExportAllData = async () => {
  const [leads, products, portfolio, team, swatchesList, calcSettings] = await Promise.all([
    apiGetLeads(),
    apiGetProducts(),
    apiGetPortfolio(),
    apiGetTeam(),
    apiGetSwatches(),
    apiGetCalcSettings()
  ]);

  const backup = {
    appName: "Tunikabond Lider CMS",
    version: "2.0",
    exportedAt: new Date().toISOString(),
    data: {
      leads,
      products,
      portfolio,
      team,
      swatches: swatchesList,
      calcSettings
    }
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tunikabond_lider_backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const apiImportData = async (jsonData) => {
  try {
    const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
    const payload = data.data || data;

    if (payload.calcSettings) {
      await apiUpdateCalcSettings(payload.calcSettings);
    }
    if (Array.isArray(payload.products)) {
      const json = JSON.stringify(payload.products);
      localStorage.setItem(STORAGE_PRODUCTS_KEY, json);
      localStorage.setItem('tunikabond_custom_products', json);
    }
    if (Array.isArray(payload.portfolio)) {
      const json = JSON.stringify(payload.portfolio);
      localStorage.setItem(STORAGE_PORTFOLIO_KEY, json);
      localStorage.setItem('tunikabond_custom_portfolio', json);
    }
    if (Array.isArray(payload.team)) {
      const json = JSON.stringify(payload.team);
      localStorage.setItem(STORAGE_TEAM_KEY, json);
      localStorage.setItem('tunikabond_custom_team', json);
    }
    if (Array.isArray(payload.swatches)) {
      const json = JSON.stringify(payload.swatches);
      localStorage.setItem(STORAGE_SWATCHES_KEY, json);
      localStorage.setItem('tl_dynamic_swatches', json);
    }
    if (Array.isArray(payload.leads)) {
      localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(payload.leads));
    }
    notifyDataChanged();
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

const requestBotWebhook = async (action, method) => {
  try {
    const resp = await apiFetch(`/api/bot?action=${encodeURIComponent(action)}`, {
      method,
      headers: getHeaders()
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { ok: false, error: data.error || `HTTP ${resp.status}` };
    }
    return data;
  } catch (err) {
    return { ok: false, error: err.message || "Tarmoq xatosi" };
  }
};

export const apiGetBotWebhookStatus = () => requestBotWebhook('webhook-info', 'GET');
export const apiSyncBotWebhook = () => requestBotWebhook('set-webhook', 'POST');


