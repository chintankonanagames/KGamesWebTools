/* =========================================================================================
   C3 Studio · Team — the Template Board inside the editor.

   - Who you are: pick your name from the board's team list (remembered in this browser).
   - Who else is on the template you have open: in C3 Studio (any copy: LIVE or someone's
     MODIFIED copy), or holding it on the Template Board (from the board, or from Construct 3
     with the board extension).
   - Where they are (sheet and event), what they have changed and not saved yet, and what they
     changed each time they saved — on the event cards themselves and in the Team panel.
   - Opening a LIVE project claims it on the board, like the extension does in Construct 3;
     closing it (or the tab) frees it again. MODIFIED copies never claim.

   Data lives in the board's Firebase Realtime Database (../../Other Tools/c3-board/config.js):
     board/users, board/templates/<id>/claim, board/activity   shared with the board + extension
     board/studio/presence/<session>                           one entry per open C3 Studio tab
     board/studio/saves/<template key>/<id>                    what each save changed
   ?teamarea=studio-test uses another area for trying things out: it never claims templates and
   never writes to the board's activity feed.
   ========================================================================================= */
ICONS.team = '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>';
ICONS.user = '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>';
ICONS.flag = '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>';
ICONS.minus = '<path d="M5 12h14"/>';
ICONS.pencil = '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>';

const TEAM = {
  cfg: window.BOARD_CONFIG || null, d: null, db: null, root: null,
  state: 'idle', err: '', online: false, area: 'studio', test: false,
  session: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), since: Date.now(),
  me: localStorage.getItem('c3s.team.me') || null, hidden: localStorage.getItem('c3s.team.hidden') === '1',
  users: {}, templates: {}, presence: {}, saves: {}, savesKey: null, savesOff: null, savesSeen: null,
  loaded: {}, edits: { items: [], more: 0 }, key: null, cl: {}, unread: 0, panel: false, focusSave: null, pickerShown: false,
};
(() => {
  const q = new URLSearchParams(location.search).get('teamarea');
  if (q) sessionStorage.setItem('c3s.team.area', q.replace(/[^\w-]/g, ''));
  const a = sessionStorage.getItem('c3s.team.area');
  if (a && a !== 'studio') { TEAM.area = a; TEAM.test = true; }
})();

/* ---------- names, keys and labels ---------- */
const tmNorm = s => String(s || '').toLowerCase().replace(/\.c3p$/, '').replace(/[\s_\-]+/g, '_').replace(/^_|_$/g, '');
const tmSafe = s => String(s).replace(/[.#$\[\]\/]/g, '_');
const tmId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const tmShort = (s, n = 90) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const tmInitials = n => { const p = String(n || '?').trim().split(/\s+/); return ((p[0] || '')[0] || '?').toUpperCase() + (p.length > 1 ? (p[p.length - 1][0] || '').toUpperCase() : ''); };
const tmFirst = n => String(n || '').trim().split(/\s+/)[0] || 'there';
const tmPlural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const tmMeUser = () => (TEAM.me && TEAM.users[TEAM.me]) || null;
const tmActive = () => TEAM.state === 'on' && !!tmMeUser() && !TEAM.hidden;
const tmDev = () => 'studio:' + TEAM.session;
const tmNow = () => Date.now() + (TEAM.skew || 0); // server time, so everyone's clocks agree

// Template_Chintan_C3_Farm_Build → { key: 'template_c3_farm_build', copy: 'mod', owner: 'Chintan' }
function tmKeyOf(name) {
  const t = tmNorm(name).split('_');
  const names = Object.values(TEAM.users).filter(u => u && u.name).map(u => u.name);
  if (typeof WS !== 'undefined' && WS.owner) names.push(WS.owner);
  const at = t[0] === 'template' ? 1 : 0;
  let owner = null;
  for (const n of names.sort((a, b) => b.length - a.length)) {
    const nt = tmNorm(n).split('_');
    if (t.length > at + nt.length && nt.every((x, i) => t[at + i] === x)) { owner = n; t.splice(at, nt.length); break; }
  }
  return { key: tmSafe(t.join('_')), copy: owner ? 'mod' : 'live', owner };
}
function tmTidFor(key) { const e = Object.entries(TEAM.templates).find(([, t]) => t && t.name && tmSafe(tmNorm(t.name)) === key); return e ? e[0] : null; }
const tmTid = () => (TEAM.key ? tmTidFor(TEAM.key.key) : null);
const tmTplLabel = () => { const tid = tmTid(); return tid ? TEAM.templates[tid].name : S.proj ? S.proj.name : 'this template'; };
const tmVia = c => (c.via === 'studio' ? 'in C3 Studio' : c.auto ? 'in Construct 3' : 'on the board');
function tmCopyLabel(p) {
  if (p.copy === 'live') return 'LIVE';
  if (p.copy === 'mod') return p.owner && tmNorm(p.owner) !== tmNorm(p.name) ? `${p.owner}’s MODIFIED copy` : 'their MODIFIED copy';
  return p.proj || '';
}
function tmAv(u, o = {}) {
  return h('span', { class: 'tm-av' + (o.lg ? ' lg' : o.sm ? ' sm' : '') + (o.ed ? ' ed' : ''), style: { '--c': (u && u.color) || '#9B978E' }, title: o.title || null }, tmInitials(u && u.name));
}

/* ---------- connection ---------- */
async function tmConnect() {
  const fc = TEAM.cfg && TEAM.cfg.firebase;
  if (!fc || !fc.databaseURL) { TEAM.state = 'none'; return; }
  TEAM.state = 'connecting'; tmPaint();
  try {
    const base = 'https://www.gstatic.com/firebasejs/10.12.2';
    const { initializeApp } = await import(base + '/firebase-app.js');
    const d = await import(base + '/firebase-database.js');
    TEAM.d = d; TEAM.db = d.getDatabase(initializeApp(fc, 'c3studio-team'));
    TEAM.root = d.ref(TEAM.db, TEAM.cfg.rootPath || 'board');
  } catch (e) { TEAM.state = 'error'; TEAM.err = 'Could not reach Firebase (' + e.message + ')'; tmPaint(); return; }
  const { d, root } = TEAM;
  const fail = e => { TEAM.state = 'error'; TEAM.err = 'The database refused access (' + e.message + ')'; tmPaint(); };
  d.onValue(d.child(root, 'users'), s => { TEAM.users = s.val() || {}; TEAM.loaded.users = true; tmUsersChanged(); }, fail);
  d.onValue(d.child(root, 'templates'), s => { const old = TEAM.templates; TEAM.templates = s.val() || {}; const first = !TEAM.loaded.templates; TEAM.loaded.templates = true; tmClaimsChanged(first ? null : old); tmPaint(); }, fail);
  d.onValue(d.child(root, TEAM.area + '/presence'), s => {
    const old = TEAM.presence; TEAM.presence = s.val() || {}; const first = !TEAM.loaded.presence; TEAM.loaded.presence = true;
    if (!first) tmPresenceDiff(old); tmPaint();
  }, fail);
  d.onValue(d.ref(TEAM.db, '.info/serverTimeOffset'), s => { TEAM.skew = s.val() || 0; });
  d.onValue(d.ref(TEAM.db, '.info/connected'), s => {
    TEAM.online = !!s.val();
    if (TEAM.online) { TEAM.state = 'on'; tmPresenceStart(); tmWatchSaves(); tmClaimCheck(true); }
    else TEAM.presOn = false;
    tmPaint();
  });
}
addEventListener('pagehide', () => { try { if (TEAM.d) TEAM.d.goOffline(TEAM.db); } catch { } }); // the server frees the claim and drops our presence now
addEventListener('pageshow', e => { try { if (e.persisted && TEAM.d) TEAM.d.goOnline(TEAM.db); } catch { } });

function tmUsersChanged() {
  if (TEAM.me && TEAM.loaded.users && !TEAM.users[TEAM.me]) { TEAM.me = null; localStorage.removeItem('c3s.team.me'); }
  if (S.proj) { const k = tmKeyOf(S.proj.name); if (!TEAM.key || k.key !== TEAM.key.key || k.copy !== TEAM.key.copy) tmOnOpen(S.proj, true); }
  if (!TEAM.me && !TEAM.hidden && !TEAM.pickerShown && !sessionStorage.getItem('c3s.team.skip')) { TEAM.pickerShown = true; tmPickerWhenFree(); }
  tmPresenceStart(); tmPaint();
}
function tmPickerWhenFree(tries = 0) {
  if (TEAM.me) return;
  if ($('#modal') || $('#pal') || $('#hub')) { if (tries < 60) setTimeout(() => tmPickerWhenFree(tries + 1), 1000); return; }
  tmPicker();
}

/* ---------- presence: who I am, what I have open, where I am, what I changed ---------- */
let tmPresT = 0, tmPresLast = 0;
const tmPresRef = () => TEAM.d.child(TEAM.root, `${TEAM.area}/presence/${TEAM.session}`);
async function tmPresenceStart() {
  if (!tmActive() || !TEAM.online || TEAM.presOn) return;
  TEAM.presOn = true;
  try { await TEAM.d.onDisconnect(tmPresRef()).remove(); } catch (e) { console.warn('[Team] presence', e); }
  tmPush(true);
}
function tmPresenceStop() {
  clearTimeout(tmPresT);
  if (TEAM.d && TEAM.presOn) { TEAM.d.onDisconnect(tmPresRef()).cancel().catch(() => { }); TEAM.d.remove(tmPresRef()).catch(() => { }); }
  TEAM.presOn = false;
}
function tmPush(now) {
  if (!tmActive()) return;
  if (!TEAM.presOn) { tmPresenceStart(); return; }
  clearTimeout(tmPresT);
  tmPresT = setTimeout(() => {
    tmPresLast = Date.now();
    TEAM.d.set(tmPresRef(), tmEntry()).catch(e => console.warn('[Team] presence', e));
  }, now ? 0 : Math.max(0, 1200 - (Date.now() - tmPresLast)));
}
setInterval(() => tmPush(), 60e3); // keeps "at" fresh; entries quiet for 5 minutes are treated as gone
function tmSelEvent() {
  const s = S.sel; if (!s) return null;
  if (s.kind === 'event' || s.kind === 'comment') return s.obj;
  if ((s.kind === 'action' || s.kind === 'cond') && s.ev) return s.ev;
  return null;
}
function tmEntry() {
  const u = tmMeUser(); const P = S.proj;
  const e = { uid: TEAM.me, name: u.name, color: u.color, at: tmNow(), since: TEAM.since + (TEAM.skew || 0), proj: null, key: null, copy: null, owner: null, sheet: null, sid: null, what: null, nEdits: 0, more: 0, edits: null, layout: S.layout || null };
  if (P && TEAM.key) {
    Object.assign(e, { proj: P.name, key: TEAM.key.key, copy: TEAM.key.copy, owner: TEAM.key.owner || null, sheet: S.cur ? S.cur.name : null });
    const ev = tmSelEvent();
    if (ev && ev.sid != null) { e.sid = ev.sid; e.what = tmEvLabel(ev, tmParentOf(S.cur, ev)); }
    e.edits = TEAM.edits.items.length ? TEAM.edits.items.slice(0, 25) : null;
    e.nEdits = TEAM.edits.items.length + TEAM.edits.more; e.more = Math.max(0, e.nEdits - 25);
  }
  return e;
}

// What changed against the files on disk, per event: { s: sheet, sid, k: add|mod|del, t: text, a: actions changed }.
function tmComputeEdits(onlyFiles) {
  const P = S.proj; const items = []; if (!P) return { items, more: 0 };
  for (const sh of P.sheets) {
    if ((onlyFiles && !onlyFiles.has('eventSheets/' + sh.file)) || !isDirty(sh)) continue;
    const { m } = changesOf(sh); const now = new Set();
    walkEvents(sh.data.events, (ev, arr, parent) => {
      if (ev.sid != null) now.add(ev.sid);
      const k = m.get(ev); const acts = (ev.actions || []).filter(a => m.has(a)).length;
      if (!k && !acts) return;
      if (k === 'add' && parent && m.get(parent) === 'add') return; // the new parent event already says it
      items.push({ s: sh.name, sid: ev.sid ?? null, k: k === 'add' ? 'add' : 'mod', t: tmEvLabel(ev, parent), a: k === 'add' ? null : acts || null });
    });
    walkEvents(baseIndex(sh).data.events, (ev, arr, parent) => {
      if (ev.sid == null || now.has(ev.sid)) return;
      if (parent && parent.sid != null && !now.has(parent.sid)) return; // its parent went too
      items.push({ s: sh.name, sid: ev.sid, k: 'del', t: tmEvLabel(ev, parent), a: null });
    });
  }
  for (const l of P.layouts || []) if ((!onlyFiles || onlyFiles.has('layouts/' + l.file)) && layDirty(l)) items.push({ l: l.name, k: 'mod', t: 'Layout ' + l.name });
  const pj = typeof pjDirty === 'function' ? pjDirty(P).filter(x => !onlyFiles || onlyFiles.has(x.file)) : [];
  if (pj.length) items.push({ k: 'mod', t: pj.length === 1 ? 'Project file ' + pj[0].file : `${pj.length} project files (object types, images…)` });
  return { items: items.slice(0, 40), more: Math.max(0, items.length - 40) };
}
// "IF score > 3 › always": a sub-event alone often says little, so it carries its parent's text.
function tmEvLabel(ev, parent) {
  const own = evSummary(ev);
  if (!parent || ev.eventType === 'function-block' || ev.eventType === 'comment' || ev.eventType === 'variable') return tmShort(own);
  return tmShort(tmShort(evSummary(parent), 46) + ' › ' + (own === 'every tick' ? 'always' : own));
}
function tmParentOf(sh, target) { let f = null; walkEvents(sh.data.events, (ev, arr, parent) => { if (ev === target) f = parent; }); return f; }
let tmEdT = 0;
function tmEditsSoon() { clearTimeout(tmEdT); tmEdT = setTimeout(() => { try { TEAM.edits = tmComputeEdits(); } catch (e) { console.warn('[Team] edits', e); } tmPush(); }, 900); }

// Teammates on the same template (any copy), freshest first. My other tabs are included, marked self.
function tmPeople() {
  return Object.entries(TEAM.presence).filter(([s, p]) => s !== TEAM.session && p && p.uid && tmNow() - (p.at || 0) < 5 * 60e3)
    .map(([s, p]) => ({ ...p, s, self: p.uid === TEAM.me })).sort((a, b) => (b.at || 0) - (a.at || 0));
}
const tmHere = () => (TEAM.key ? tmPeople().filter(p => p.key === TEAM.key.key) : []);
function tmByUser(list) { const m = new Map(); for (const p of list) { if (!m.has(p.uid)) m.set(p.uid, { ...p, sessions: [] }); m.get(p.uid).sessions.push(p); } return [...m.values()]; }

/* ---------- toasts about teammates ---------- */
const tmShow = () => tmOpenPanel();
// A background tab can drop its connection for a few seconds and come back: "opened" and "closed"
// only count when the person was really away (nobody of theirs on this template for 15 s or more).
TEAM.seen = new Map(); // uid|key → last time one of their tabs was on it
const tmOnKey = (uid, key) => Object.values(TEAM.presence).some(p => p && p.uid === uid && p.key === key);
function tmPresenceDiff(old) {
  if (!TEAM.key || !tmActive()) return;
  const now = Date.now(); const key = TEAM.key.key;
  for (const p of tmHere()) {
    if (p.self) continue;
    const o = old[p.s]; const sk = p.uid + '|' + key; const last = TEAM.seen.get(sk) || 0;
    TEAM.seen.set(sk, now);
    if (!o || o.key !== p.key) {
      if (now - last > 15e3 && !Object.values(old).some(x => x && x.uid === p.uid && x.key === key)) toast(`${p.name} opened ${tmTplLabel()} in C3 Studio · ${tmCopyLabel(p)}`, { icon: 'team', action: { label: 'Show', fn: tmShow } });
      continue;
    }
    if (!(o.nEdits > 0) && p.nEdits > 0) {
      const it = (p.edits || [])[0];
      toast(`${p.name} is changing ${it && it.s ? 'the ' + it.s + ' sheet' : tmTplLabel()} (not saved yet)`, { icon: 'pencil', action: { label: 'Where?', fn: tmShow } });
    }
  }
  for (const [s, o] of Object.entries(old)) {
    if (!o || o.key !== TEAM.key.key || o.uid === TEAM.me) continue;
    const n = TEAM.presence[s];
    if (n && n.key === o.key) continue;
    TEAM.seen.set(o.uid + '|' + o.key, now);
    setTimeout(() => { // still gone after 15 s?
      if (!TEAM.key || TEAM.key.key !== o.key || tmOnKey(o.uid, o.key)) return;
      toast(`${o.name} closed ${tmTplLabel()}` + (o.nEdits ? ` with ${tmPlural(o.nEdits, 'unsaved change')}` : ''), { icon: 'team' });
    }, 15e3);
  }
}

/* ---------- saves: what each save changed ---------- */
function tmWatchSaves() {
  const k = TEAM.key && TEAM.key.key;
  if (!TEAM.d || (TEAM.savesKey === k && TEAM.savesOff)) return;
  if (TEAM.savesOff) { TEAM.savesOff(); TEAM.savesOff = null; }
  TEAM.savesKey = k; TEAM.saves = {}; TEAM.savesSeen = null; TEAM.unread = 0;
  if (!k) return;
  const { d, root } = TEAM;
  TEAM.savesOff = d.onValue(d.query(d.child(root, `${TEAM.area}/saves/${k}`), d.limitToLast(20)), s => {
    if (TEAM.savesKey !== k) return;
    const v = s.val() || {}; const first = !TEAM.savesSeen; TEAM.savesSeen = TEAM.savesSeen || new Set();
    const fresh = Object.keys(v).filter(id => !TEAM.savesSeen.has(id)).sort();
    fresh.forEach(id => TEAM.savesSeen.add(id)); TEAM.saves = v;
    if (!first) for (const id of fresh) if (v[id] && v[id].session !== TEAM.session) tmOnTeammateSave(id, v[id]);
    tmPaint();
  });
}
function tmOnTeammateSave(id, e) {
  if (e.uid === TEAM.me) return;
  TEAM.unread++;
  const n = (e.items || []).length + (e.more || 0);
  toast(`${e.name} saved ${tmPlural(n, 'change')} to ${tmTplLabel()} · ${tmCopyLabel(e)}`, { icon: 'save', action: { label: 'See where', fn: () => tmOpenPanel(id) } });
}
function tmPublishSave(rec, files) {
  const { d, root } = TEAM; const u = tmMeUser(); const k = TEAM.key; const id = tmId();
  const entry = { uid: TEAM.me, name: u.name, color: u.color, at: tmNow(), proj: S.proj.name, copy: k.copy, owner: k.owner || null, session: TEAM.session, files, items: rec.items, more: rec.more };
  if (TEAM.savesSeen) TEAM.savesSeen.add(id);
  d.set(d.child(root, `${TEAM.area}/saves/${k.key}/${id}`), entry).then(() => tmPruneSaves(k.key)).catch(e => console.warn('[Team] save note', e));
}
async function tmPruneSaves(key) { // keep the newest 30 per template
  const { d, root } = TEAM; const ref = d.child(root, `${TEAM.area}/saves/${key}`);
  const keys = Object.keys((await d.get(ref)).val() || {}).sort(); if (keys.length <= 30) return;
  const ch = {}; keys.slice(0, keys.length - 30).forEach(x => { ch[x] = null; }); await d.update(ref, ch);
}

/* ---------- Template Board claims (LIVE projects only, like the extension in Construct 3) ---------- */
const tmCanClaim = () => tmActive() && TEAM.online && !TEAM.test && !!TEAM.key && TEAM.key.copy === 'live' && !!TEAM.loaded.templates;
const tmAct = (type, tid) => { const u = tmMeUser(); return { type, at: Date.now(), by: TEAM.me, name: u.name, color: u.color, tpl: TEAM.templates[tid] ? TEAM.templates[tid].name : null, target: null, via: 'studio' }; };
function tmLog(type, tid) { if (TEAM.test) return; TEAM.d.set(TEAM.d.child(TEAM.root, 'activity/' + tmId()), tmAct(type, tid)).catch(e => console.warn('[Team] activity', e)); }
function tmClaimsChanged(old) {
  const tid = tmTid(); if (!tid) return tmClaimCheck();
  const was = old && old[tid] && old[tid].claim, now = TEAM.templates[tid].claim;
  if (TEAM.cl.ours && !(now && now.device === tmDev())) { // our claim went away without us
    TEAM.cl.ours = false; tmCancelDisc();
    if (!now) { TEAM.cl.done = true; toast(`${TEAM.templates[tid].name} was freed on the Template Board. Use Claim again when you need it.`, { icon: 'flag' }); }
  }
  if (old && now && now.by !== TEAM.me && (!was || was.by !== now.by) && TEAM.key && TEAM.key.copy !== 'live') {
    const u = TEAM.users[now.by]; toast(`${u ? u.name : 'Someone'} started on the LIVE ${TEAM.templates[tid].name} ${tmVia(now)}`, { icon: 'flag', action: { label: 'Show', fn: tmShow } });
  }
  tmClaimCheck();
}
function tmCancelDisc() {
  const { d, root } = TEAM; const cl = TEAM.cl; if (!d || !cl.tid) return;
  d.onDisconnect(d.child(root, `templates/${cl.tid}/claim`)).cancel().catch(() => { });
  if (cl.relRef) d.onDisconnect(cl.relRef).cancel().catch(() => { });
}
async function tmClaimCheck(reconnect) {
  if (reconnect && TEAM.cl.ours) TEAM.cl.ours = false; // the server dropped it with the old connection
  if (!tmCanClaim()) return;
  const tid = tmTid(); if (!tid) return;
  const c = TEAM.templates[tid].claim;
  if (c && c.by !== TEAM.me) {
    if (TEAM.cl.blockedBy !== c.by) { TEAM.cl.blockedBy = c.by; tmBlockedCard(tid, c); }
    return;
  }
  const wasBlocked = !!TEAM.cl.blockedBy; TEAM.cl.blockedBy = null; tmCloseCard('blocked');
  if (c || TEAM.cl.done || TEAM.cl.busy) return;
  TEAM.cl.busy = true;
  try {
    const { d, root } = TEAM; const ref = d.child(root, `templates/${tid}/claim`); const me = TEAM.me, dev = tmDev();
    const r = await d.runTransaction(ref, cur => (cur ? undefined : { by: me, at: Date.now(), auto: true, device: dev, via: 'studio' }), { applyLocally: false });
    if (r.committed && tmTid() === tid) {
      Object.assign(TEAM.cl, { ours: true, tid });
      await d.onDisconnect(ref).remove();
      if (!TEAM.test) { TEAM.cl.relRef = d.child(root, 'activity/' + tmId()); await d.onDisconnect(TEAM.cl.relRef).set(tmAct('release', tid)); }
      tmLog('claim', tid);
      toast(wasBlocked ? `${TEAM.templates[tid].name} is free now. You’re on it.` : `You’re on ${TEAM.templates[tid].name}. It’s marked on the Template Board.`, { icon: 'flag' });
    } else if (r.committed) { d.runTransaction(ref, cur => (cur && cur.device === dev ? null : undefined)); }
  } catch (e) { console.warn('[Team] claim', e); } finally { TEAM.cl.busy = false; tmPaint(); }
}
async function tmRelease(log = true) {
  const cl = TEAM.cl; if (!cl.ours || !TEAM.d) return; cl.ours = false;
  const { d, root } = TEAM; const ref = d.child(root, `templates/${cl.tid}/claim`); const dev = tmDev();
  tmCancelDisc();
  try {
    const r = await d.runTransaction(ref, cur => (cur && cur.device === dev ? null : undefined), { applyLocally: false });
    if (r.committed && log) tmLog('release', cl.tid);
  } catch (e) { console.warn('[Team] release', e); }
  tmPaint();
}
async function tmDone() { TEAM.cl.done = true; await tmRelease(); toast(`Freed ${tmTplLabel()} on the Template Board. It stays open here.`, { icon: 'flag' }); }
function tmClaimAgain() { TEAM.cl.done = false; tmClaimCheck(); }
function tmBlockedCard(tid, c) {
  const u = TEAM.users[c.by] || { name: 'Someone', color: '#9B978E' };
  const sameStudio = tmHere().find(p => p.uid === c.by);
  tmCard('blocked', {
    user: u, title: `${u.name} is working on this`,
    text: `${TEAM.templates[tid].name} has been claimed ${tmVia(c)} ${ago(c.at) === 'just now' ? 'just now' : 'for ' + ago(c.at).replace(' ago', '')}. ${sameStudio && sameStudio.sheet ? `Right now: the ${sameStudio.sheet} sheet. ` : ''}Check with them before you change anything, so your saves don’t overwrite each other.`,
    buttons: [['Got it', null, true], ['Who’s on it', tmShow]],
  });
}

/* ---------- cards: the bigger in-editor notices ---------- */
function tmCard(kind, o) {
  let box = $('#tmcards'); if (!box) { box = h('div', { id: 'tmcards' }); document.body.append(box); }
  box.querySelectorAll(`[data-kind="${kind}"]`).forEach(x => x.remove());
  const el = h('div', { class: 'tm-card', 'data-kind': kind, style: { '--c': o.user ? o.user.color : 'var(--accent)' } },
    o.user ? tmAv(o.user, { lg: true }) : null,
    h('div', null, h('b', null, o.title), h('p', null, o.text),
      h('div', { class: 'tm-cbtns' }, ...(o.buttons || []).map(([label, fn, primary]) => h('button', { class: primary ? 'btn3d sm' : 'btn sm', onclick: () => { el.remove(); if (fn) fn(); } }, label)))));
  box.append(el);
}
const tmCloseCard = kind => { const b = $('#tmcards'); if (b) b.querySelectorAll(`[data-kind="${kind}"]`).forEach(x => x.remove()); };

/* ---------- who are you? ---------- */
function tmPicker() {
  if (TEAM.state === 'none') return;
  const old = $('#modal.tm-pickm'); if (old) old.remove();
  const us = Object.entries(TEAM.users).filter(([, u]) => u && u.name).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  const guess = localStorage.getItem('c3board:me:' + ((TEAM.cfg && TEAM.cfg.rootPath) || 'board'));
  const online = new Set(tmPeople().map(p => p.uid));
  let m; const close = () => m.remove();
  const skip = () => { sessionStorage.setItem('c3s.team.skip', '1'); close(); tmPaint(); };
  m = h('div', { id: 'modal', class: 'tm-pickm', onclick: e => { if (e.target === m) skip(); } },
    h('div', { class: 'mbox tm-pick' },
      h('div', { class: 'tm-pick-hero' }, h('span', { class: 'tm-pick-ic' }, ic('team')),
        h('div', null, h('h3', null, 'Who are you?'), h('p', null, 'Pick your name from the Template Board. Teammates then see which template, sheet and event you are on, and what you change, and you see theirs.'))),
      TEAM.state !== 'on' && !us.length ? h('div', { class: 'tm-pick-wait' }, h('span', { class: 'spin' }), 'Connecting to the Template Board…') : null,
      h('div', { class: 'tm-people' }, ...us.map(([id, u]) => h('button', {
        class: 'tm-person' + (id === TEAM.me ? ' on' : '') + (id === guess && !TEAM.me ? ' guess' : ''), style: { '--c': u.color },
        title: id === guess ? 'You picked this name on the Template Board' : '', onclick: () => { close(); tmSetMe(id); },
      }, tmAv(u, { lg: true }), h('b', null, u.name), online.has(id) ? h('small', null, 'in C3 Studio now') : id === guess ? h('small', null, 'you on the board') : null))),
      h('div', { class: 'tm-pick-foot' },
        h('small', null, 'Not on the list? Add yourself on the ', h('a', { href: '../../Other%20Tools/c3-board/index.html', target: '_blank', rel: 'noopener' }, 'Template Board'), ', then come back.'),
        h('button', { class: 'btn3d quiet sm', onclick: skip }, 'Skip for now'))));
  m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); skip(); } });
  document.body.append(m);
  const f = m.querySelector('.tm-person.on, .tm-person.guess, .tm-person'); if (f) f.focus();
}
async function tmSetMe(id) {
  if (TEAM.me && TEAM.me !== id) { await tmRelease(); tmPresenceStop(); TEAM.cl = {}; }
  TEAM.me = id; localStorage.setItem('c3s.team.me', id); TEAM.hidden = false; localStorage.removeItem('c3s.team.hidden');
  sessionStorage.removeItem('c3s.team.skip');
  TEAM.edits = S.proj ? tmComputeEdits() : { items: [], more: 0 };
  tmPresenceStart(); tmClaimCheck(); tmPaint();
  const u = tmMeUser(); if (u) toast(`Hi ${tmFirst(u.name)}! Teammates can now see what you’re working on.`, { icon: 'team' });
}
async function tmSetHidden(on) {
  TEAM.hidden = on; on ? localStorage.setItem('c3s.team.hidden', '1') : localStorage.removeItem('c3s.team.hidden');
  if (on) { await tmRelease(); tmPresenceStop(); TEAM.cl = {}; toast('You’re invisible: nothing about you is shared, and no claims are made', { icon: 'eyeoff' }); }
  else { tmPresenceStart(); tmClaimCheck(); toast('Teammates can see you again', { icon: 'eye' }); }
  tmPaint();
}

/* ---------- project lifecycle ---------- */
function tmOnOpen(P, quiet) {
  const k = tmKeyOf(P.name);
  if (TEAM.key && TEAM.key.key !== k.key) { tmRelease(); TEAM.cl = {}; }
  if (TEAM.key && TEAM.key.copy !== k.copy) TEAM.cl = {};
  TEAM.key = k; tmCloseCard('blocked');
  try { TEAM.edits = tmComputeEdits(); } catch { TEAM.edits = { items: [], more: 0 }; }
  tmWatchSaves(); tmPush(true); tmClaimCheck(); tmPaint();
  if (quiet) return;
  setTimeout(() => {
    if (!S.proj || S.proj !== P || !tmActive()) return;
    const ppl = tmByUser(tmHere().filter(p => !p.self));
    if (ppl.length) toast(`${ppl.map(p => p.name).join(', ')} ${ppl.length > 1 ? 'are' : 'is'} also on ${tmTplLabel()}`, { icon: 'team', action: { label: 'Show', fn: tmShow } });
  }, 1400);
}
function tmOnClose() {
  tmRelease(); TEAM.cl = {}; TEAM.key = null; TEAM.edits = { items: [], more: 0 };
  tmCloseCard('blocked'); tmWatchSaves(); tmPush(true); tmPaint();
}
function tmGoto(it) {
  if (!S.proj || !it.s) return;
  const sh = S.proj.sheets.find(x => x.name === it.s);
  if (!sh) return toast(`There’s no “${it.s}” sheet in your copy`, { err: true });
  const ev = it.sid != null ? findBySid(sh, it.sid) : null;
  if (!ev) { if (sh !== S.cur) switchSheet(sh); return toast(it.k === 'del' ? 'They deleted that event; it’s still in your copy only if you haven’t merged.' : 'That event isn’t in your copy: it’s new in theirs. Showing the sheet.', { icon: 'info' }); }
  tmClosePanel(); jumpTo(sh, ev);
  const el = S.elMap.get(ev); if (el) { el.classList.remove('tm-flash'); void el.offsetWidth; el.classList.add('tm-flash'); }
}

/* ---------- painting: header bar, event flags, sheet list, dashboard, panel ---------- */
let tmPaintR = 0;
function tmPaint() { cancelAnimationFrame(tmPaintR); tmPaintR = requestAnimationFrame(() => { tmBarFill(); tmDecorate(); tmSheetDots(); tmDashPaint(); if (TEAM.panel) tmPanelRender(); }); }
function tmEnsureBar() { const sb = $('#savebox'); if (sb && !$('#teambar')) sb.before(h('span', { id: 'teambar', class: 'tm-bar' })); tmBarFill(); }
function tmClaimInfo() {
  const tid = tmTid(); if (!tid) return null;
  const c = TEAM.templates[tid].claim || null;
  return { tid, c, u: c && (TEAM.users[c.by] || { name: 'Someone', color: '#9B978E' }), mine: !!c && c.by === TEAM.me };
}
function tmBarFill() {
  const bar = $('#teambar'); if (!bar) return; bar.replaceChildren();
  bar.hidden = TEAM.state === 'none' || TEAM.state === 'idle';
  if (bar.hidden) return;
  if (TEAM.state === 'error') return bar.append(h('button', { class: 'tm-pill bad', title: TEAM.err, onclick: tmShow }, ic('alert'), 'Team offline'));
  if (!tmMeUser()) return bar.append(h('button', { class: 'tm-pill who', title: 'Pick your name so you and your teammates can see who is working on what', onclick: tmPicker }, ic('user'), 'Who are you?'));
  const me = tmMeUser();
  const ppl = tmByUser(tmHere().filter(p => !p.self));
  const ci = tmClaimInfo();
  if (TEAM.test) bar.append(h('span', { class: 'tm-test', title: 'Test area: ' + TEAM.area + ' — nothing here reaches the real board' }, 'TEST'));
  if (ci && ci.c && !ci.mine && !ppl.some(p => p.uid === ci.c.by)) bar.append(h('button', { class: 'tm-pill claim other', style: { '--c': ci.u.color }, title: `${ci.u.name} has ${TEAM.templates[ci.tid].name} claimed ${tmVia(ci.c)} · ${ago(ci.c.at)}`, onclick: tmShow }, tmAv(ci.u, { sm: true }), h('span', null, `${tmFirst(ci.u.name)} has it`)));
  else if (ci && ci.mine) bar.append(h('button', { class: 'tm-pill claim mine', title: `Claimed for you on the Template Board ${tmVia(ci.c)} · ${ago(ci.c.at)}. Click to free it.`, onclick: e => tmMeMenu(e.currentTarget) }, ic('flag'), h('span', null, 'On the board')));
  else if (ci && !ci.c && TEAM.key && TEAM.key.copy === 'live' && TEAM.cl.done && !TEAM.test) bar.append(h('button', { class: 'tm-pill', title: 'Mark it as yours on the Template Board again', onclick: tmClaimAgain }, ic('flag'), 'Claim'));
  const stack = h('button', { class: 'tm-stack' + (TEAM.online ? '' : ' off'), title: ppl.length ? ppl.map(p => `${p.name} · ${tmCopyLabel(p)}${p.sheet ? ' · ' + p.sheet : ''}${p.nEdits ? ` · ${tmPlural(p.nEdits, 'unsaved change')}` : ''}`).join('\n') : TEAM.key ? 'Nobody else has this template open in C3 Studio' : 'Team', onclick: tmShow });
  ppl.slice(0, 4).forEach(p => stack.append(tmAv(p, { ed: p.nEdits > 0 })));
  if (ppl.length > 4) stack.append(h('span', { class: 'tm-av more' }, '+' + (ppl.length - 4)));
  if (!ppl.length) stack.append(ic('team'));
  if (TEAM.unread) stack.append(h('i', { class: 'tm-badge', title: tmPlural(TEAM.unread, 'new save') }, TEAM.unread));
  bar.append(stack, h('button', { class: 'tm-me' + (TEAM.hidden ? ' hid' : ''), title: `${me.name}${TEAM.hidden ? ' · invisible' : ''}${TEAM.online ? '' : ' · reconnecting…'}`, onclick: e => tmMeMenu(e.currentTarget) }, tmAv(me)));
}
function tmMeMenu(anchor) {
  const me = tmMeUser(); const ci = tmClaimInfo(); const live = TEAM.key && TEAM.key.copy === 'live' && !TEAM.test;
  menu(anchor, [
    { label: me ? me.name : 'Who are you?', icon: 'user', desc: TEAM.test ? 'Test area · ' + TEAM.area : TEAM.online ? 'Connected to the Template Board' : 'Reconnecting…', onClick: tmPicker },
    { label: 'Team panel', icon: 'team', desc: 'Who’s on this template, where, and what they changed', onClick: tmShow },
    live && ci && ci.mine ? { label: 'Done: free it on the board', icon: 'flag', desc: 'Keeps the project open here', onClick: tmDone } : null,
    live && ci && !ci.c ? { label: 'Claim it on the board', icon: 'flag', onClick: tmClaimAgain } : null,
    'sep',
    { label: 'Switch person…', icon: 'refresh', onClick: tmPicker },
    { label: TEAM.hidden ? 'Show me to the team' : 'Go invisible', icon: TEAM.hidden ? 'eye' : 'eyeoff', desc: TEAM.hidden ? null : 'Stop sharing where you are and what you change', onClick: () => tmSetHidden(!TEAM.hidden) },
    { label: 'Open the Template Board', icon: 'goto', onClick: () => window.open('../../Other%20Tools/c3-board/index.html', '_blank', 'noopener') },
  ]);
}
function tmDecorate() {
  const sheet = $('#sheet'); if (!sheet) return;
  sheet.querySelectorAll('.tm-flag').forEach(x => x.remove());
  sheet.querySelectorAll('.tm-here,.tm-ed,.tm-sv').forEach(x => { x.classList.remove('tm-here', 'tm-ed', 'tm-sv'); x.style.removeProperty('--tc'); });
  if (!S.proj || !S.cur || !TEAM.key || !tmActive()) return;
  const bySid = new Map(); walkEvents(S.cur.data.events, ev => { if (ev.sid != null) bySid.set(ev.sid, ev); });
  const marks = new Map();
  const add = (sid, kind, who, it) => {
    const ev = sid != null && bySid.get(sid); const el = ev && S.elMap.get(ev); if (!el) return;
    if (!marks.has(el)) marks.set(el, new Map());
    const per = marks.get(el); const k = who.uid; const rank = { here: 3, ed: 2, sv: 1 };
    if (!per.has(k) || rank[per.get(k).kind] < rank[kind]) per.set(k, { kind, who, it });
  };
  for (const p of tmHere()) {
    if (p.self) continue;
    if (p.sheet === S.cur.name && p.sid != null) add(p.sid, 'here', p);
    for (const it of p.edits || []) if (it.s === S.cur.name && it.k !== 'del') add(it.sid, 'ed', p, it);
  }
  const cutoff = Date.now() - 12 * 3600e3;
  for (const e of Object.values(TEAM.saves || {})) {
    if (!e || e.uid === TEAM.me || (e.at || 0) < cutoff) continue;
    for (const it of e.items || []) if (it.s === S.cur.name && it.k !== 'del') add(it.sid, 'sv', e, it);
  }
  for (const [el, per] of marks) {
    const list = [...per.values()].sort((a, b) => ({ here: 3, ed: 2, sv: 1 }[b.kind] - { here: 3, ed: 2, sv: 1 }[a.kind]));
    list.forEach(x => el.classList.add('tm-' + x.kind)); el.style.setProperty('--tc', list[0].who.color);
    el.append(h('div', { class: 'tm-flag' }, ...list.map(x => h('span', {
      class: 'tm-fc ' + x.kind, style: { '--c': x.who.color },
      title: x.kind === 'here' ? `${x.who.name} is on this event right now` : x.kind === 'ed' ? `${x.who.name} changed this${x.it.k === 'add' ? ' (new event)' : ''} and hasn’t saved yet` : `${x.who.name} saved a change here ${ago(x.who.at)}`,
      onclick: e => { e.stopPropagation(); tmShow(); }, onmousedown: e => e.stopPropagation(),
    }, h('i', null, tmInitials(x.who.name)), x.kind === 'here' ? tmFirst(x.who.name) : x.kind === 'ed' ? [ic('pencil'), tmFirst(x.who.name)] : [ic('save'), ago(x.who.at).replace(' ago', '')]))));
  }
}
function tmSheetDots() {
  const box = $('#sheets'); if (!box) return;
  box.querySelectorAll('.tm-sd').forEach(x => x.remove());
  if (!tmActive() || !TEAM.key) return;
  const ppl = tmHere().filter(p => !p.self);
  for (const b of box.querySelectorAll('.sheet')) {
    const nm = b.querySelector('.nm'); if (!nm) continue;
    const on = tmByUser(ppl.filter(p => p.sheet === nm.textContent || (p.edits || []).some(it => it.s === nm.textContent)));
    if (on.length) nm.after(h('span', { class: 'tm-sd', title: on.map(p => p.name + (p.sheet === nm.textContent ? ' is here' : ' changed it')).join('\n') }, ...on.slice(0, 3).map(p => tmAv(p, { sm: true, ed: p.nEdits > 0 }))));
  }
}
function tmDashPaint() {
  const slots = document.querySelectorAll('.tm-dash[data-key]'); if (!slots.length) return;
  const ppl = tmActive() ? tmPeople() : [];
  for (const sl of slots) {
    const key = sl.dataset.key; sl.replaceChildren();
    const tid = tmTidFor(key); const c = tid && TEAM.templates[tid].claim;
    const on = tmByUser(ppl.filter(p => p.key === key && !p.self));
    if (c && !on.some(p => p.uid === c.by)) { const u = TEAM.users[c.by] || { name: 'Someone', color: '#9B978E' }; on.unshift({ ...u, uid: c.by, claim: c }); }
    for (const p of on.slice(0, 4)) sl.append(tmAv(p, { sm: true, ed: p.nEdits > 0, title: p.claim ? `${p.name} has it claimed ${tmVia(p.claim)}` : `${p.name} · ${tmCopyLabel(p)}${p.sheet ? ' · ' + p.sheet : ''}` }));
    if (on.length > 4) sl.append(h('span', { class: 'tm-av sm more' }, '+' + (on.length - 4)));
  }
}

/* ---------- the Team panel ---------- */
function tmOpenPanel(focusSave) { TEAM.panel = true; TEAM.unread = 0; TEAM.focusSave = typeof focusSave === 'string' ? focusSave : null; closePop(); tmPanelRender(); tmBarFill(); }
function tmClosePanel() { TEAM.panel = false; const el = $('#tmpanel'); if (el) el.remove(); }
function tmItemRow(it, canGo) {
  const k = it.k === 'add' ? ['plus', 'add', 'New'] : it.k === 'del' ? ['minus', 'del', 'Deleted'] : ['pencil', 'mod', 'Changed'];
  const go = canGo && it.s && it.sid != null && it.k !== 'del';
  return h('div', { class: 'tm-it ' + k[1], role: go ? 'button' : null, tabindex: go ? '0' : null, title: go ? 'Go to this event in your copy' : k[2], onclick: go ? () => tmGoto(it) : null, onkeydown: go ? e => { if (e.key === 'Enter') tmGoto(it); } : null },
    h('span', { class: 'tm-ik' }, ic(k[0])),
    h('span', { class: 'tm-it-t' }, it.s ? h('small', null, it.s) : null, h('code', null, it.t || '(event)'), it.a ? h('em', null, tmPlural(it.a, 'action') + ' changed') : null),
    go ? ic('goto') : null);
}
function tmItems(items, more, canGo, max = 8) {
  const box = h('div', { class: 'tm-items' });
  const draw = n => { box.replaceChildren(...items.slice(0, n).map(it => tmItemRow(it, canGo))); const rest = items.length - n + (more || 0); if (rest > 0) box.append(h('button', { class: 'tm-moreb', onclick: () => draw(items.length) }, `+ ${rest} more`)); };
  draw(max); return box;
}
function tmPanelRender() {
  let el = $('#tmpanel');
  if (!el) { el = h('aside', { id: 'tmpanel', class: 'tm-panel' }); document.body.append(el); }
  const sc = el.querySelector('.tm-body'); const keep = sc ? sc.scrollTop : 0;
  const me = tmMeUser();
  const body = h('div', { class: 'tm-body' });
  el.replaceChildren(
    h('header', { class: 'tm-ph' }, h('span', { class: 'tm-pic' }, ic('team')),
      h('div', null, h('b', null, 'Team'), h('small', null, TEAM.state === 'error' ? TEAM.err : TEAM.state !== 'on' ? 'Connecting to the Template Board…' : me ? `You’re ${me.name}${TEAM.hidden ? ' (invisible)' : ''}${TEAM.test ? ' · test area' : ''}` : 'Pick your name to see your team')),
      h('span', { class: 'sp' }),
      me ? h('button', { class: 'btn ghost icon', title: 'You', onclick: e => tmMeMenu(e.currentTarget) }, tmAv(me, { sm: true })) : null,
      h('button', { class: 'btn ghost icon', title: 'Close (Esc)', onclick: tmClosePanel }, ic('x'))),
    body);
  if (TEAM.state === 'none') { body.append(h('div', { class: 'tm-empty' }, ic('team'), h('b', null, 'No Template Board connection'), h('p', null, 'C3 Studio reads the board’s settings from Other Tools/c3-board/config.js. Keep the KGamesWebTools folders together.'))); return; }
  if (!me) { body.append(h('div', { class: 'tm-empty' }, ic('user'), h('b', null, 'Who are you?'), h('p', null, 'Pick your name to see who is on your template and to share where you are.'), h('button', { class: 'btn3d sm', onclick: tmPicker }, 'Pick my name'))); return; }
  if (TEAM.hidden) body.append(h('div', { class: 'tm-note' }, ic('eyeoff'), h('span', null, 'You’re invisible: teammates don’t see you. '), h('button', { class: 'btn sm', onclick: () => tmSetHidden(false) }, 'Show me')));

  if (S.proj && TEAM.key) {
    const tpl = tmTplLabel(); const ci = tmClaimInfo(); const live = TEAM.key.copy === 'live';
    body.append(h('h4', null, 'On ', h('span', null, tpl), h('i', { class: 'dpill ' + (live ? 'live' : 'mod') }, live ? 'LIVE' : 'MODIFIED')));
    // the board claim
    if (ci) {
      const row = h('div', { class: 'tm-claim' + (ci.c ? ci.mine ? ' mine' : ' other' : ''), style: ci.u ? { '--c': ci.u.color } : null }); const add = (...k) => row.append(...k.filter(Boolean));
      if (!ci.c) add(ic('flag'), h('span', null, h('b', null, 'Free on the Template Board'), h('small', null, live ? (TEAM.test ? 'Test area: claims are off' : TEAM.cl.done ? 'You freed it' : 'Claiming…') : 'You have a MODIFIED copy open, which never claims')), live && !TEAM.test && TEAM.cl.done ? h('button', { class: 'btn sm', onclick: tmClaimAgain }, 'Claim') : null);
      else add(tmAv(ci.u), h('span', null, h('b', null, ci.mine ? 'You have it on the board' : `${ci.u.name} has it on the board`), h('small', null, `${tmVia(ci.c)} · since ${new Date(ci.c.at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })} (${ago(ci.c.at)})`)),
        ci.mine && live && !TEAM.test ? h('button', { class: 'btn sm', title: 'Free it on the board; the project stays open', onclick: tmDone }, 'Done') : null);
      body.append(row);
    } else body.append(h('div', { class: 'tm-claim' }, ic('flag'), h('span', null, h('b', null, 'Not on the Template Board'), h('small', null, 'No board template is called ' + (TEAM.key.copy === 'mod' ? 'like the LIVE version of ' : '') + S.proj.name))));
    // people in C3 Studio
    const ppl = tmHere();
    if (!ppl.length) body.append(h('div', { class: 'tm-quiet' }, ic('team'), 'Nobody else has this template open in C3 Studio.'));
    for (const p of ppl) {
      const card = h('div', { class: 'tm-pcard', style: { '--c': p.color } },
        h('div', { class: 'tm-ptop' }, tmAv(p, { ed: p.nEdits > 0 }),
          h('span', null, h('b', null, p.self ? 'You, in another tab' : p.name), h('small', null, `${tmCopyLabel(p)} · in C3 Studio ${ago(p.since || p.at).replace(' ago', '')}`))),
        p.sheet ? h('div', { class: 'tm-where', role: p.sid != null ? 'button' : null, title: p.sid != null ? 'Go to this event in your copy' : '', onclick: p.sid != null ? () => tmGoto({ s: p.sheet, sid: p.sid }) : null },
          ic('target'), h('span', null, h('small', null, 'Here now · ' + p.sheet + ' sheet'), p.what ? h('code', null, p.what) : h('em', null, 'no event selected')), p.sid != null ? ic('goto') : null) : null,
        p.nEdits ? h('div', { class: 'tm-sub' }, ic('pencil'), `${tmPlural(p.nEdits, 'change')} not saved yet`) : h('div', { class: 'tm-sub quiet' }, ic('check'), 'No unsaved changes'),
        p.nEdits ? tmItems(p.edits || [], p.more, true, 5) : null);
      body.append(card);
    }
    // saves
    const saves = Object.entries(TEAM.saves || {}).filter(([, e]) => e && e.uid).sort(([a], [b]) => (a < b ? 1 : -1));
    body.append(h('h4', null, 'Saved changes', h('small', null, saves.length ? ' · last ' + saves.length : '')));
    if (!saves.length) body.append(h('div', { class: 'tm-quiet' }, ic('save'), 'Nobody has saved this template from C3 Studio yet. Each save shows up here, with every event it changed.'));
    for (const [id, e] of saves) {
      const n = (e.items || []).length + (e.more || 0); const mine = e.uid === TEAM.me;
      const card = h('div', { class: 'tm-save' + (id === TEAM.focusSave ? ' focus' : ''), style: { '--c': e.color }, 'data-id': id },
        h('div', { class: 'tm-ptop' }, tmAv(e, { sm: true }), h('span', null, h('b', null, `${mine ? 'You' : e.name} saved ${tmPlural(n, 'change')}`), h('small', null, `${tmCopyLabel(e)} · ${ago(e.at)} · ${new Date(e.at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}`))),
        tmItems(e.items || [], e.more, true, id === TEAM.focusSave ? 40 : 4));
      body.append(card);
    }
  }
  // everyone
  const all = tmByUser(tmPeople().filter(p => !p.self || p.key !== (TEAM.key && TEAM.key.key)));
  body.append(h('h4', null, 'Everyone in C3 Studio', h('small', null, ' · ' + (all.length + (TEAM.hidden ? 0 : 1)))));
  const list = h('div', { class: 'tm-all' });
  if (!TEAM.hidden) list.append(tmEveryoneRow({ ...me, uid: TEAM.me, proj: S.proj ? S.proj.name : null, key: TEAM.key && TEAM.key.key, copy: TEAM.key && TEAM.key.copy, owner: TEAM.key && TEAM.key.owner, sheet: S.cur && S.proj ? S.cur.name : null, nEdits: dirtyFiles().length ? TEAM.edits.items.length : 0 }, true));
  for (const p of all) list.append(tmEveryoneRow(p));
  body.append(list);
  // the board
  const tpls = Object.entries(TEAM.templates).filter(([, t]) => t && t.name).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  if (tpls.length) {
    body.append(h('h4', null, 'Template Board', h('small', null, ` · ${tpls.filter(([, t]) => t.claim).length} of ${tpls.length} in use`)));
    const g = h('div', { class: 'tm-board' });
    for (const [tid, t] of tpls) {
      const u = t.claim && (TEAM.users[t.claim.by] || { name: 'Someone', color: '#9B978E' });
      const here = TEAM.key && tid === tmTid();
      g.append(h('div', { class: 'tm-bt' + (u ? ' taken' : '') + (here ? ' here' : ''), style: u ? { '--c': u.color } : null, title: u ? `${u.name} · ${tmVia(t.claim)} · ${ago(t.claim.at)}` : 'Free' },
        h('span', { class: 'tm-btn' }, t.name.replace(/^Template_(C3_)?/i, '').replace(/_/g, ' ')),
        u ? h('span', { class: 'tm-bwho' }, tmAv(u, { sm: true }), t.claim.by === TEAM.me ? 'You' : tmFirst(u.name)) : h('span', { class: 'tm-bfree' }, 'Free')));
    }
    body.append(g, h('a', { class: 'tm-link', href: '../../Other%20Tools/c3-board/index.html', target: '_blank', rel: 'noopener' }, 'Open the Template Board', ic('goto')));
  }
  const nsc = el.querySelector('.tm-body'); nsc.scrollTop = keep;
  if (TEAM.focusSave) { const f = el.querySelector(`.tm-save[data-id="${TEAM.focusSave}"]`); if (f) f.scrollIntoView({ block: 'center' }); TEAM.focusSave = null; }
}
function tmEveryoneRow(p, isMe) {
  const same = TEAM.key && p.key === TEAM.key.key;
  return h('div', { class: 'tm-er' + (same ? ' same' : '') },
    tmAv(p, { sm: true, ed: p.nEdits > 0 }),
    h('span', null, h('b', null, isMe ? `${p.name} (you)` : p.name),
      h('small', null, p.proj ? `${p.proj}${p.sheet ? ' · ' + p.sheet : ''}${p.nEdits ? ` · ${tmPlural(p.nEdits, 'unsaved change')}` : ''}` : 'On the home screen')),
    p.proj ? h('i', { class: 'dpill ' + (p.copy === 'live' ? 'live' : 'mod') }, p.copy === 'live' ? 'LIVE' : 'MOD') : null);
}
addEventListener('keydown', e => {
  if (e.key === 'Escape' && TEAM.panel && !$('#modal') && !$('#pal') && !popEl) { e.preventDefault(); e.stopPropagation(); tmClosePanel(); }
}, true);

/* ---------- hooks into the editor ---------- */
{ const base = openProject; openProject = function (P) { const r = base.apply(this, arguments); try { tmOnOpen(P); } catch (e) { console.warn('[Team]', e); } return r; }; }
{ const base = closeProject; closeProject = async function () { const r = await base.apply(this, arguments); if (!S.proj) tmOnClose(); return r; }; }
{ const base = changed; changed = function () { const r = base.apply(this, arguments); if (TEAM.key) { tmEditsSoon(); tmPaint(); } return r; }; }
{ const base = markSaved; markSaved = function (over) {
  let rec = null;
  try { if (tmActive() && S.proj && TEAM.key) rec = tmComputeEdits(new Set(over.keys())); } catch (e) { console.warn('[Team] save note', e); }
  const r = base.apply(this, arguments);
  if (rec && rec.items.length) tmPublishSave(rec, over.size);
  tmEditsSoon(); return r;
}; }
{ const base = select; select = function () { const r = base.apply(this, arguments); tmPush(); return r; }; }
{ const base = switchSheet; switchSheet = function () { const r = base.apply(this, arguments); tmPush(); tmPaint(); return r; }; }
{ const base = renderSheet; renderSheet = function () { const r = base.apply(this, arguments); tmDecorate(); return r; }; }
{ const base = renderHeader; renderHeader = function () { const r = base.apply(this, arguments); tmEnsureBar(); return r; }; }
{ const base = renderToolbar; renderToolbar = function () { const r = base.apply(this, arguments); tmEnsureBar(); return r; }; }
{ const base = renderSheetList; renderSheetList = function () { const r = base.apply(this, arguments); tmSheetDots(); return r; }; }
{ const base = dashCard; dashCard = function (p) { const el = base.apply(this, arguments); const g = el.querySelector('.dgo'); if (g) g.before(h('span', { class: 'tm-dash', 'data-key': tmKeyOf(p.name).key })); return el; }; }
{ const base = renderDashboard; renderDashboard = async function () { const r = await base.apply(this, arguments); tmDashPaint(); return r; }; }
{ const base = menubarItems; menubarItems = function (n) {
  const items = base.apply(this, arguments);
  if (n === 'Window') return [...items, 'sep', { label: 'Team', icon: 'team', desc: 'Who’s on this template, where they are, what they changed', onClick: tmShow }];
  if (n === 'File' && tmMeUser()) return [...items.slice(0, -1), { label: TEAM.hidden ? 'Show Me To The Team' : 'Go Invisible', icon: TEAM.hidden ? 'eye' : 'eyeoff', onClick: () => tmSetHidden(!TEAM.hidden) }, ...items.slice(-1)];
  return items;
}; }
{ const base = projectMenu; projectMenu = function (anchor) { // Studio: add Team under Project overview
  const m0 = menu; menu = (a, items, o) => { menu = m0; const i = items.findIndex(x => x && x.label === 'Project overview'); items.splice(i + 1, 0, { label: 'Team', icon: 'team', desc: 'Who’s on this template, where, and what they changed', onClick: tmShow }); return m0(a, items, o); };
  try { return base.apply(this, arguments); } finally { menu = m0; }
}; }
{ const base = moreCommands; moreCommands = function () {
  return [...base(),
    { label: 'Team: who’s on this template, where, what they changed', icon: 'team', group: 'Commands', run: tmShow },
    { label: tmMeUser() ? `Switch person (you’re ${tmMeUser().name})` : 'Who are you? Pick your name', icon: 'user', group: 'Commands', run: tmPicker },
    tmMeUser() ? { label: TEAM.hidden ? 'Show me to the team' : 'Go invisible (stop sharing where you are)', icon: TEAM.hidden ? 'eye' : 'eyeoff', group: 'Commands', run: () => tmSetHidden(!TEAM.hidden) } : null,
  ].filter(Boolean);
}; }

tmConnect();
