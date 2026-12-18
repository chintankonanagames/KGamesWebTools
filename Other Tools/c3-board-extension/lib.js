// Shared by background.js and popup.js: Firebase REST access + Construct 3 project detection.
// The extension talks to the same Realtime Database as the web board, over plain REST
// (no Firebase SDK, so there is no remote code in the extension).
import { CONFIG } from './config.js';

export const BASE = `${CONFIG.databaseURL.replace(/\/+$/, '')}/${CONFIG.rootPath || 'board'}`;
const url = (path, q = '') => `${BASE}${path ? '/' + path : ''}.json${q}`;

async function req(path, opts = {}, q = '') {
  const r = await fetch(url(path, q), { cache: 'no-store', ...opts });
  if (!r.ok) throw new Error(`Board ${opts.method || 'GET'} /${path} failed (HTTP ${r.status})`);
  return r;
}

export const get = async (path, q) => (await req(path, {}, q)).json();
export const patch = changes => req('', { method: 'PATCH', body: JSON.stringify(changes) });

// Atomic read-modify-write using Firebase conditional requests (ETag / if-match).
// fn(current) returns the new value, null to delete, or undefined to abort.
export async function transact(path, fn) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = await req(path, { headers: { 'X-Firebase-ETag': 'true' } });
    const etag = r.headers.get('ETag');
    const cur = await r.json();
    const next = fn(cur);
    if (next === undefined) return { committed: false, value: cur };
    const w = await fetch(url(path), { method: 'PUT', cache: 'no-store', headers: { 'if-match': etag }, body: JSON.stringify(next) });
    if (w.ok) return { committed: true, value: next };
    if (w.status !== 412) throw new Error(`Board write /${path} failed (HTTP ${w.status})`);
    // 412: someone changed it between our read and write; try again
  }
  throw new Error('The board is busy, try again');
}

// Activity entries are keyed by time-ordered ids, so "newer than X" is a key range query.
export const activitySince = key =>
  get('activity', `?orderBy=${encodeURIComponent('"$key"')}&startAt=${encodeURIComponent(JSON.stringify(key))}`);
export const activityKeys = () => get('activity', '?shallow=true');

// Same id format as the web board: base36 time + random, sorts by time.
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// via: 'c3' marks entries written by the extension (claims made by opening a project in C3).
export function logEntry(type, userId, user, tplName, target = null, via = 'c3') {
  return { [`activity/${newId()}`]: { type, at: Date.now(), by: userId, name: user?.name || 'Someone', color: user?.color || '#9B978E', tpl: tplName || null, target, via } };
}

/* ---------- Construct 3 project detection ---------- */

// "*Template_Inca_Build - Construct 3"  ->  "Template_Inca_Build"
// "Game Making Software - Construct 3" (start page)  ->  null
export function parseProject(title) {
  if (!title) return null;
  let t = String(title).trim();
  t = t.replace(/\s+[-–—|:]\s+Construct\s*3\b.*$/i, '');   // drop " - Construct 3 ..." suffix
  t = t.replace(/^\*+\s*/, '').replace(/\s*\*+$/, '');     // unsaved-changes marker
  t = t.replace(/\.c3p$/i, '').trim();
  if (!t || /construct\s*3/i.test(t) || /^(game making software|start page|loading.*)$/i.test(t)) return null;
  if (/^https?:\/\//i.test(t) || /^editor\.construct\.net/i.test(t)) return null;
  return t;
}

// Loose comparison: case, spaces, dashes and underscores don't matter.
export const norm = s => String(s || '').toLowerCase().replace(/\.c3p$/, '').replace(/[\s_\-]+/g, '_').replace(/^_|_$/g, '');

export function matchTemplate(project, templates, links = {}) {
  const n = norm(project);
  if (!n) return null;
  const linked = links[n];
  if (linked && templates?.[linked]?.name) return linked;
  const hit = Object.entries(templates || {}).find(([, t]) => t?.name && norm(t.name) === n);
  return hit ? hit[0] : null;
}

/* ---------- small UI helpers ---------- */
export function since(ts) {
  const m = Math.floor(Math.max(0, Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}
export const initials = name => {
  const p = String(name || '?').trim().split(/\s+/);
  return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase() || '?';
};
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
