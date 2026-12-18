/* =========================================================================================
   C3 Studio · workspace
   A projects folder remembered between visits (LIVE + MODIFIED inside), the Project Dashboard on the home
   screen, and the Update Modified window: copy LIVE → MODIFIED, rename the MODIFIED prefix, unpack .c3p files
   (with the Google Drive download) and merge MODIFIED changes into LIVE. The engines are in ws-merge.js (C3M),
   ported from the C3 Unpacker and C3 Merge tools.
   ========================================================================================= */
Object.assign(ICONS, {
  hammer: '<path d="M13 4l7 7-3 3-7-7z"/><path d="M11.5 9.5L4 17l3 3 7.5-7.5"/>',
  slot: '<rect x="3" y="5" width="15" height="15" rx="2"/><path d="M7 10v5M10.5 10v5M14 10v5M18 9h1.5l1.5-4"/>',
  merge: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 7v10M6 8c0 3 3 4 6 4h4"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
  rename: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  log: '<path d="M5 6h14M5 12h14M5 18h9"/>',
  live: '<circle cx="12" cy="12" r="3"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
});

const kv = { get: k => idb.get(k, 'kv'), put: (k, v) => idb.put(k, v, 'kv'), del: k => idb.del(k, 'kv') };
const WS = {
  root: null, perm: '', scan: null, scanning: false, scanErr: '', owner: '', ownerSaved: '',
  tab: 'copy', busy: '', log: [], undo: [], copySel: null, newOwner: null,
  up: { src: null, rows: [], sel: { live: {}, mod: {} }, err: '', scanned: false, scanning: false },
  mg: { pairs: null, cur: null, sel: new Map(), kinds: new Set(['added', 'changed', 'moved', 'removed']), open: new Map(), q: '', scanning: false, want: null },
  key: null, keyEmail: '', drive: C3M.DEFAULT_DRIVE_FOLDER, driveUnpack: true,
};
WS.ready = (async () => {
  try {
    const keys = ['ws.root', 'ws.owner', 'ws.key', 'ws.keyEmail', 'ws.drive', 'ws.driveUnpack', 'ws.upSel'];
    const [root, owner, key, email, drive, du, upSel] = await Promise.all(keys.map(k => kv.get(k)));
    WS.root = root || null; WS.ownerSaved = owner || ''; WS.owner = WS.ownerSaved;
    WS.key = key || null; WS.keyEmail = email || ''; if (drive) WS.drive = drive; if (du === false) WS.driveUnpack = false;
    if (upSel && upSel.live) WS.up.sel = upSel;
    if (WS.root) {
      WS.perm = typeof WS.root.queryPermission === 'function' ? await WS.root.queryPermission({ mode: 'readwrite' }).catch(() => 'denied') : 'granted';
      if (WS.perm === 'granted') wsScan();
    }
  } catch (e) { console.warn('[workspace]', e); }
})();

/* ---------- small helpers ---------- */
const lc = s => String(s || '').toLowerCase();
const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false)); // replaceChildren would print null as text
const wsN = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
const parentPath = path => path.split('/').slice(0, -1).join('/');
const areaOfPath = path => (path.includes('/') ? path.split('/')[0] : '');
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function areaHue(s) { let x = 2166136261; for (const ch of String(s)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return (x >>> 0) % 360; }
const kindIcon = name => (/build/i.test(name) ? 'hammer' : /machine|slot/i.test(name) ? 'slot' : 'folder');
function niceName(p) { // Template_Chintan_C3_Inca_Machine_KBO_v2 → "Machine KBO v2"
  let s = p.name.replace(/^Template_/i, '');
  if (WS.owner) s = s.replace(new RegExp('^' + reEsc(WS.owner) + '_', 'i'), '');
  s = s.replace(/^C3_/i, '');
  if (p.area) s = s.replace(new RegExp('^' + reEsc(p.area) + '_', 'i'), '');
  return s.replace(/_/g, ' ').trim() || p.name;
}
function modNameFor(live, owner = WS.owner) { if (!owner) return null; return /^Template_/i.test(live) ? live.replace(/^Template_/i, `Template_${owner}_`) : `${owner}_${live}`; }
function liveNameFor(mod, owner = WS.owner) {
  if (!owner) return null;
  const a = `Template_${owner}_`, b = `${owner}_`;
  if (lc(mod).startsWith(lc(a))) return 'Template_' + mod.slice(a.length);
  if (lc(mod).startsWith(lc(b))) return mod.slice(b.length);
  return null;
}
function swapPrefix(name, old, nw) {
  const a = `Template_${old}_`, b = `${old}_`;
  if (lc(name).startsWith(lc(a))) return `Template_${nw}_` + name.slice(a.length);
  if (lc(name).startsWith(lc(b))) return `${nw}_` + name.slice(b.length);
  return name;
}
async function exists(parent, name) { try { await parent.getDirectoryHandle(name); return true; } catch (e) { return e.name === 'TypeMismatchError'; } }
/* every file under dir as [{ path, data }]. skipDotTop: leave out top-level dot entries (clearProjectFolder keeps those). */
async function readAll(dir, skipDotTop = false) {
  const out = [];
  async function walk(d, pre) {
    for await (const [n, c] of d.entries()) {
      if (n === '.DS_Store' || (!pre && skipDotTop && n.startsWith('.'))) continue;
      if (c.kind === 'directory') await walk(c, pre + n + '/');
      else out.push({ path: pre + n, data: new Uint8Array(await (await c.getFile()).arrayBuffer()) });
    }
  }
  await walk(dir, '');
  return out;
}
function wsLog(msg, kind = '') {
  WS.log.unshift({ t: Date.now(), msg, kind });
  if (WS.log.length > 300) WS.log.length = 300;
  (kind === 'bad' ? console.warn : console.log)('[workspace] ' + msg);
}
async function wsPerm(ask = true) {
  if (!WS.root) return false;
  if (typeof WS.root.queryPermission !== 'function') { WS.perm = 'granted'; return true; } // a browser-private folder: always allowed
  try {
    let st = await WS.root.queryPermission({ mode: 'readwrite' });
    if (st !== 'granted' && ask) st = await WS.root.requestPermission({ mode: 'readwrite' });
    WS.perm = st; return st === 'granted';
  } catch { return false; }
}
const noAccess = () => toast('Access to ' + (WS.root ? WS.root.name : 'the projects folder') + ' was not allowed', { err: true });

/* ---------- choosing the projects folder ---------- */
async function wsLayoutOf(hd) {
  const out = {};
  for await (const [n, c] of hd.entries()) if (c.kind === 'directory') { const k = lc(n); if (k === 'live') out.live = c; else if (k === 'modified') out.mod = c; }
  return out;
}
async function wsPickRoot() {
  if (!window.showDirectoryPicker) { toast('This browser can’t remember folders — use Chrome or Edge for the Project Dashboard', { err: true }); return false; }
  let hd; try { hd = await showDirectoryPicker({ id: 'c3-workspace', mode: 'readwrite' }); } catch (e) { if (e.name !== 'AbortError') toast(e.message, { err: true }); return false; }
  return wsSetRoot(hd, true);
}
async function wsSetRoot(hd, ask) {
  if (/^(live|modified)$/i.test(hd.name)) { toast(`That is the ${hd.name} folder itself — pick the folder one level up, the one that holds LIVE and MODIFIED`, { err: true }); return false; }
  const lay = await wsLayoutOf(hd);
  if (!lay.live && !lay.mod) {
    if (!ask || !(await confirmBox('Start a projects folder here?', `“${hd.name}” has no LIVE or MODIFIED folder. C3 Studio can create both inside it: LIVE for the shipped projects, MODIFIED for your working copies.`, 'Create LIVE and MODIFIED'))) return false;
    await hd.getDirectoryHandle('LIVE', { create: true }); await hd.getDirectoryHandle('MODIFIED', { create: true });
  }
  Object.assign(WS, { root: hd, perm: 'granted', scan: null, scanErr: '', copySel: null });
  Object.assign(WS.up, { src: null, rows: [], scanned: false }); Object.assign(WS.mg, { pairs: null, cur: null });
  await kv.put('ws.root', hd);
  toast('Project Dashboard: ' + hd.name, { icon: 'dashboard' });
  if (!S.proj) renderDashboard();
  wsScan();
  return true;
}
async function wsDroppedRoot(hd) { // a dropped folder with LIVE / MODIFIED inside becomes the dashboard
  try { await hd.getFileHandle('project.c3proj'); return false; } catch { }
  let lay; try { lay = await wsLayoutOf(hd); } catch { return false; }
  if (!lay.live && !lay.mod) return false;
  if (!(await askPerm(hd))) { toast('Permission was not given', { err: true }); return true; }
  await wsSetRoot(hd, false);
  if (S.proj) toast('Close this project to see the dashboard', { icon: 'dashboard', action: { label: 'Show it', fn: () => closeProject() } });
  return true;
}
async function wsForget() {
  if (!(await confirmBox('Forget ' + WS.root.name + '?', 'The home screen goes back to the plain Open buttons. Nothing on disk changes; you can choose the folder again any time.', 'Forget'))) return;
  await kv.del('ws.root'); WS.root = null; WS.scan = null; renderWelcome();
}
async function wsShowDashboard() {
  if (!WS.root && !(await wsPickRoot())) return;
  if (S.proj) await closeProject(); else renderWelcome();
}

/* ---------- reading the folder ---------- */
async function wsFind(root) { // project folders (with a project.c3proj) under root, with the folder that holds them
  const out = [];
  async function walk(d, parent, path, depth) {
    let isProj = false; const subs = [];
    for await (const [n, c] of d.entries()) {
      if (n === 'project.c3proj' && c.kind === 'file') isProj = true;
      else if (c.kind === 'directory' && !n.startsWith('.') && n !== 'node_modules') subs.push([n, c]);
    }
    if (isProj && parent) { out.push({ name: d.name, path, handle: d, parent }); return; }
    if (depth < 5) for (const [n, c] of subs) await walk(c, d, path ? path + '/' + n : n, depth + 1);
  }
  await walk(root, null, '', 0);
  return out;
}
async function wsInfo(p) {
  try {
    const f = await (await p.handle.getFileHandle('project.c3proj')).getFile();
    const j = JSON.parse(await f.text());
    p.info = { name: j.name || p.name, sheets: C3M.treeEntries(j.eventSheets).length, layouts: C3M.treeEntries(j.layouts).length, t: f.lastModified };
  } catch { p.info = { err: 'project.c3proj could not be read' }; }
}
function wsDetectOwner(live, mod) {
  const names = new Set(live.map(p => lc(p.name))); const n = new Map();
  for (const p of mod) { const m = /^Template_([A-Za-z0-9-]+)_(.+)$/i.exec(p.name); if (m && names.has(lc('Template_' + m[2]))) n.set(m[1], (n.get(m[1]) || 0) + 1); }
  const best = [...n].sort((a, b) => b[1] - a[1])[0];
  const saved = WS.ownerSaved;
  if (saved && (!best || mod.some(p => lc(p.name).startsWith(lc(`Template_${saved}_`))))) return saved;
  return best ? best[0] : saved;
}
function wsPair() {
  const sc = WS.scan; const byName = new Map();
  sc.live.forEach(l => { l.twin = null; const k = lc(l.name); byName.set(k, [...(byName.get(k) || []), l]); });
  for (const m of sc.mod) {
    const ln = liveNameFor(m.name); const hits = ln ? byName.get(lc(ln)) || [] : [];
    m.twin = hits.length === 1 ? hits[0] : null;
    m.twinProblem = !ln ? `Name doesn’t start with Template_${WS.owner || '…'}_` : !hits.length ? `No ${ln} in LIVE` : hits.length > 1 ? `${hits.length} folders named ${ln} in LIVE` : '';
    if (m.twin && !m.twin.twin) m.twin.twin = m;
  }
  const rows = sc.live.map(l => ({ area: l.area, live: l, mod: l.twin }));
  sc.mod.filter(m => !m.twin || m.twin.twin !== m).forEach(m => rows.push({ area: m.area, live: null, mod: m }));
  sc.rows = rows.sort((a, b) => (a.area || '~').localeCompare(b.area || '~') || lc((a.live || a.mod).name).localeCompare(lc((b.live || b.mod).name)));
}
async function wsScan() {
  if (!WS.root || WS.scanning) return;
  WS.scanning = true; WS.scanErr = '';
  try {
    const lay = await wsLayoutOf(WS.root);
    const cands = [];
    for await (const [n, c] of WS.root.entries()) if (c.kind === 'directory' && !n.startsWith('.') && !/^(live|modified)$/i.test(n)) cands.push(c);
    cands.sort((a, b) => (/main/i.test(b.name) - /main/i.test(a.name)) || a.name.localeCompare(b.name));
    let main = null, mainCount = 0;
    for (const c of cands) { let k = 0; for await (const [n, f] of c.entries()) if (f.kind === 'file' && /\.c3p$/i.test(n) && !n.startsWith('.')) k++; if (k) { main = c; mainCount = k; break; } }
    const live = lay.live ? await wsFind(lay.live) : [], mod = lay.mod ? await wsFind(lay.mod) : [];
    await Promise.all([...live, ...mod].map(wsInfo));
    live.forEach(p => { p.side = 'live'; p.area = areaOfPath(p.path); });
    mod.forEach(p => { p.side = 'mod'; p.area = areaOfPath(p.path); });
    WS.owner = wsDetectOwner(live, mod);
    if (WS.owner && WS.owner !== WS.ownerSaved) { WS.ownerSaved = WS.owner; kv.put('ws.owner', WS.owner); }
    WS.scan = { liveDir: lay.live || null, modDir: lay.mod || null, main, mainCount, live, mod, t: Date.now() };
    wsPair();
  } catch (e) { WS.scanErr = e.message; wsLog('Reading ' + WS.root.name + ': ' + e.message, 'bad'); }
  finally { WS.scanning = false; }
  if (!S.proj && WS.root && !$('#app:not(.hide)')) renderDashboard();
  wsRender();
}
async function wsRescan() { if (!(await wsPerm(true))) return noAccess(); WS.mg.pairs = null; WS.up.scanned = false; await wsScan(); toast('Read ' + WS.root.name + ' again', { icon: 'refresh' }); }
const wsChanged = () => { WS.mg.pairs = null; WS.mg.cur = null; WS.up.scanned = false; }; // after anything writes to disk

/* =========================================================================================
   Project Dashboard (the home screen once a projects folder is set)
   ========================================================================================= */
{ const base = renderWelcome; renderWelcome = async function () { await WS.ready; if (S.proj) return; if (WS.root) return renderDashboard(); await base(); wsSetupCard(); }; }

function wsSetupCard() {
  const right = $('#welcome .wright'); if (!right || !window.showDirectoryPicker) return;
  right.prepend(h('div', { class: 'wsetup' }, h('span', { class: 'wsi' }, ic('dashboard')),
    h('div', null, h('b', null, 'Set up your Project Dashboard'),
      h('p', null, 'Choose the folder that holds LIVE and MODIFIED once. C3 Studio remembers it, lists every project one click away, and keeps your MODIFIED copies in step.'),
      h('button', { class: 'btn3d sm', onclick: wsPickRoot }, ic('folder'), 'Choose projects folder…'))));
}

async function renderDashboard() {
  const w = $('#welcome'); if (!w || S.proj || !WS.root) return;
  await loadRecents().catch(() => {});
  if (S.proj || !WS.root) return;
  w.classList.remove('hide'); w.innerHTML = '';
  document.title = 'C3 Studio · ' + WS.root.name;
  const sc = WS.scan;
  w.append(h('div', { class: 'dash' }, dashTop(),
    WS.perm !== 'granted' ? dashReconnect() : WS.scanErr && !sc ? dashError() : !sc ? h('div', { class: 'dloading' }, h('span', { class: 'spin' }), 'Reading ' + WS.root.name + '…') : dashGrid(sc),
    dashOther()));
  if (WS.perm !== 'granted' || !sc) return;
  if (WS.stale) { WS.stale = false; wsChanged(); return wsScan(); }   // a project was saved since the last read: read again, then compare
  if (!MG.pairs && !MG.scanning) setTimeout(mgScan); else dashDiffs();
}
function dashTop() {
  const sc = WS.scan;
  return h('header', { class: 'dtop' },
    h('div', { class: 'wbrand' }, h('span', { class: 'logo' }, ic('logo')), h('span', null, h('b', null, 'C3 Studio'), h('small', null, 'Project Dashboard'))),
    h('button', { class: 'dws', title: 'Your projects folder', onclick: e => dashMenu(e.currentTarget) }, ic('folder'),
      h('span', null, h('b', null, WS.root.name), h('small', null, sc ? `${wsN(sc.live.length, 'live project')} · ${sc.mod.length} modified${WS.owner ? ' · prefix ' + WS.owner : ''}` : WS.perm === 'granted' ? 'Reading…' : 'Needs your OK to read')), ic('chev')),
    h('span', { class: 'sp' }),
    WS.perm === 'granted' ? h('button', { class: 'btn ghost', title: 'Read the folder again', onclick: wsRescan }, ic('refresh'), 'Rescan') : null,
    h('button', { class: 'btn3d sm', title: 'Copy LIVE into MODIFIED, rename your prefix, unpack .c3p files, merge into LIVE', onclick: () => openWs() }, ic('merge'), 'Update Modified'));
}
function dashMenu(anchor) {
  menu(anchor, [
    { label: 'Change projects folder…', icon: 'folder', desc: 'Pick another folder with LIVE and MODIFIED', onClick: wsPickRoot },
    { label: 'Rescan', icon: 'refresh', onClick: wsRescan },
    { label: 'Update Modified…', icon: 'merge', onClick: () => openWs() },
    'sep',
    { label: 'Forget this folder', icon: 'x', desc: 'Back to the plain home screen', onClick: wsForget },
  ]);
}
function dashReconnect() {
  return h('div', { class: 'dnote' }, h('span', { class: 'wsi' }, ic('shield')),
    h('div', null, h('b', null, `Allow access to “${WS.root.name}”`), h('p', null, 'Your browser asks once per visit before C3 Studio can read and save the projects in this folder.')),
    h('button', { class: 'btn3d sm', onclick: async () => { if (await wsPerm(true)) { renderDashboard(); wsScan(); } else noAccess(); } }, ic('check'), 'Allow access'));
}
function dashError() {
  return h('div', { class: 'dnote bad' }, h('span', { class: 'wsi' }, ic('alert')),
    h('div', null, h('b', null, `Couldn’t read “${WS.root.name}”`), h('p', null, WS.scanErr + ' — it may have been moved or renamed.')),
    h('button', { class: 'btn3d sm', onclick: wsPickRoot }, ic('folder'), 'Choose it again'));
}
function dashGrid(sc) {
  if (!sc.rows.length) return h('div', { class: 'dnote' }, h('span', { class: 'wsi' }, ic('zip')),
    h('div', null, h('b', null, 'No projects here yet'), h('p', null, sc.main ? `${wsN(sc.mainCount, '.c3p file')} in ${sc.main.name} can be unpacked into LIVE.` : 'Unpack .c3p files into LIVE (or download them from Google Drive) to get started.')),
    h('button', { class: 'btn3d sm', onclick: () => openWs('unpack') }, ic('zip'), 'Unpack .c3p files'));
  const g = h('div', { class: 'dgrid' },
    h('div', { class: 'dcolh' }, h('i', { class: 'dpill live' }, 'LIVE'), h('span', null, 'Shipped projects'), h('small', null, sc.live.length)),
    h('div', { class: 'dcolh' }, h('i', { class: 'dpill mod' }, 'MODIFIED'), h('span', null, WS.owner ? 'Your working copies' : 'Working copies'), WS.owner ? h('code', null, `Template_${WS.owner}_…`) : null, h('span', { class: 'ddtot' }), h('small', null, sc.mod.length)));
  let area = null;
  for (const r of sc.rows) {
    if (r.area !== area) {
      area = r.area; const n = sc.rows.filter(x => x.area === area).length;
      g.append(h('div', { class: 'darea', style: { '--ah': areaHue(area || 'Other') } }, h('i'), h('b', null, area || 'Other'), h('small', null, wsN(n, 'project'))));
    }
    g.append(r.live ? dashCard(r.live) : h('div', { class: 'dslot' }, ic('alert'), 'No LIVE project to match'),
      r.mod ? dashCard(r.mod) : h('button', { class: 'dslot add', title: WS.owner ? 'Copies it to MODIFIED/' + (parentPath(r.live.path) ? parentPath(r.live.path) + '/' : '') + modNameFor(r.live.name) : 'Set your prefix first', onclick: () => wsCopyRun([r.live]) }, ic('plus'), 'Make a MODIFIED copy'));
  }
  return g;
}
function dashCard(p) {
  const i = p.info || {}, live = p.side === 'live';
  const stale = !live && p.twin && p.twin.info && i.t && p.twin.info.t > i.t + 60000;
  const open = () => wsOpen(p);
  return h('div', { class: 'dcard ' + p.side + (i.err ? ' bad' : ''), role: 'button', tabindex: '0', title: (live ? 'LIVE/' : 'MODIFIED/') + p.path, onclick: e => { if (!e.target.closest('button')) open(); }, onkeydown: e => { if (e.key === 'Enter') open(); } },
    h('span', { class: 'dci ' + p.side }, ic(kindIcon(p.name))),
    h('span', { class: 'dct' }, h('b', null, niceName(p)), h('code', null, p.name),
      h('small', null, i.err || [wsN(i.sheets, 'sheet'), wsN(i.layouts, 'layout'), i.t ? 'saved ' + ago(i.t) : ''].filter(Boolean).join(' · '))),
    stale ? h('span', { class: 'dtag warn', title: 'LIVE was saved after this copy. Merge shows what differs; Copy again gives you a fresh copy.' }, 'LIVE is newer') : null,
    !live && !p.twin ? h('span', { class: 'dtag', title: p.twinProblem }, 'No LIVE twin') : null,
    !live && p.twin ? dashDiff(p) : null,
    h('span', { class: 'dgo' }, 'Open', ic('right')),
    h('button', { class: 'dmore', title: 'More', onclick: e => { e.stopPropagation(); cardMenu(e.currentTarget, p); } }, ic('more')));
}
{ const base = markSaved; markSaved = function () { const r = base.apply(this, arguments); if (WS.root) WS.stale = true; return r; }; }   // dashboard reads the folder again next time it shows
/* ---------- how far each MODIFIED copy is from its LIVE project (the Merge tool's comparison) ---------- */
const DIFF_KINDS = [['added', '+', 'added'], ['changed', '~', 'changed'], ['moved', '↕', 'moved'], ['removed', '−', 'removed']];
function diffCounts(changes) { const n = { added: 0, changed: 0, moved: 0, removed: 0 }; for (const c of changes) n[c.kind]++; return n; }
function diffWhere(changes) {   // "Event sheet Main: 4" lines, biggest first
  const by = new Map();
  for (const c of changes) {
    const [area] = C3M.areaOf(c.file), name = c.file === 'project.c3proj' ? '' : c.file.split('/').pop().replace(/\.(json|c3proj)$/i, '');
    const k = name ? `${area} ${name}` : area; by.set(k, (by.get(k) || 0) + 1);
  }
  return [...by].sort((a, b) => b[1] - a[1]);
}
function dashDiff(p) { const el = h('span', { class: 'ddiff', 'data-key': p.path }); paintDiff(el, p); return el; }
function paintDiff(el, p) {
  const pair = (MG.pairs || []).find(x => x.key === p.path);
  el.className = 'ddiff'; el.onclick = null; el.removeAttribute('title'); el.removeAttribute('role'); el.tabIndex = -1;
  if (pair && pair.problem && !pair.changes) { el.classList.add('bad'); el.title = 'Couldn’t compare with LIVE: ' + pair.problem; return fill(el, ic('alert'), 'Couldn’t compare'); }
  if (!pair || !pair.changes) { el.classList.add('wait'); el.title = 'Comparing with ' + p.twin.name + ' in LIVE…'; return fill(el, h('span', { class: 'spin' }), 'Comparing…'); }
  const n = pair.changes.length;
  el.setAttribute('role', 'button'); el.tabIndex = 0;
  el.onclick = e => { e.stopPropagation(); openWs('merge', p); };
  el.onkeydown = e => { if (e.key === 'Enter') { e.stopPropagation(); openWs('merge', p); } };
  if (!n) { el.classList.add('zero'); el.title = 'Exactly the same as ' + p.twin.name + ' in LIVE'; return fill(el, ic('check'), h('span', { class: 'ddw' }, 'Same as LIVE')); }
  const k = diffCounts(pair.changes), where = diffWhere(pair.changes);
  el.classList.add('has');
  el.title = `${wsN(n, 'change')} from ${p.twin.name} in LIVE\n` + DIFF_KINDS.filter(([id]) => k[id]).map(([id, , w]) => `${k[id]} ${w}`).join(' · ') +
    '\n\n' + where.slice(0, 8).map(([w, c]) => `${w}: ${c}`).join('\n') + (where.length > 8 ? `\n…and ${where.length - 8} more places` : '') + '\n\nClick to see them in Merge';
  fill(el, h('b', null, n), h('span', { class: 'ddw' }, n === 1 ? 'change' : 'changes'),
    h('span', { class: 'ddk' }, DIFF_KINDS.filter(([id]) => k[id]).map(([id, sym]) => h('i', { class: id }, sym + k[id]))));
}
function dashDiffs() {   // repaint the chips in place while the comparison runs
  if (S.proj || !$('.dash')) return;
  const sc = WS.scan; if (!sc) return;
  for (const el of document.querySelectorAll('.dash .ddiff[data-key]')) { const p = sc.mod.find(m => m.path === el.dataset.key); if (p && p.twin) paintDiff(el, p); }
  const tot = $('.dash .ddtot'); if (!tot) return;
  const pairs = (MG.pairs || []).filter(x => x.changes), all = pairs.reduce((a, x) => a + x.changes.length, 0), differ = pairs.filter(x => x.changes.length).length;
  tot.className = 'ddtot' + (MG.scanning ? ' wait' : all ? ' has' : pairs.length ? ' zero' : '');
  tot.title = MG.scanning ? 'Comparing each MODIFIED copy with its LIVE project…' : all ? `${wsN(differ, 'copy', 'copies')} differ from LIVE — open Merge to review` : '';
  tot.onclick = all && !MG.scanning ? () => openWs('merge') : null;
  fill(tot, MG.scanning ? [h('span', { class: 'spin' }), 'Comparing…'] : all ? `${wsN(all, 'change')} vs LIVE` : pairs.length ? 'All match LIVE' : '');
}
function cardMenu(anchor, p) {
  const live = p.side === 'live';
  menu(anchor, [
    { label: 'Open', icon: 'folder', desc: (live ? 'LIVE/' : 'MODIFIED/') + p.path, onClick: () => wsOpen(p) },
    live ? { label: p.twin ? 'Copy again into MODIFIED…' : 'Make a MODIFIED copy', icon: 'copy', desc: p.twin ? 'Replaces ' + p.twin.name : modNameFor(p.name) || 'Set your prefix first', onClick: () => wsCopyRun([p]) } : null,
    !live && p.twin ? { label: 'Merge changes into LIVE…', icon: 'merge', desc: '→ ' + p.twin.name, onClick: () => openWs('merge', p) } : null,
    !live && p.twin ? { label: 'Replace with a fresh LIVE copy…', icon: 'refresh', desc: 'Your changes in it are overwritten', onClick: () => wsCopyRun([p.twin]) } : null,
  ].filter(Boolean));
}
function dashOther() {
  const rs = (S.recents || []).slice(0, 6);
  return h('div', { class: 'dother' },
    h('div', { class: 'drow' }, h('span', { class: 'wh' }, 'Other projects'),
      h('button', { class: 'btn', onclick: pickFile }, ic('zip'), 'Open .c3p or .zip', h('kbd', null, MOD + 'O')),
      h('button', { class: 'btn', onclick: pickFolder }, ic('folder'), 'Open project folder')),
    rs.length ? h('div', { class: 'drow' }, h('span', { class: 'wh' }, 'Recent'), ...rs.map(r => h('button', { class: 'drc', title: (r.fileName || 'Project folder') + ' · ' + ago(r.t), onclick: () => openRecent(r) }, ic(r.kind === 'file' ? 'zip' : 'folder'), h('span', null, r.name)))) : null,
    h('div', { class: 'drow' }, h('span', { class: 'wh' }, 'Layout'),
      ...[['unity', 'Unity'], ['studio', 'Studio']].map(([id, label]) => h('button', { class: 'drc' + (S.layout === id ? ' on' : ''), onclick: () => setLayout(id) }, ic(id === 'unity' ? 'layout' : 'sidebar'), h('span', null, label)))));
}
async function wsOpen(p) {
  if (!(await leaveOk())) return;
  if (!(await wsPerm(true))) return noAccess();
  const ok = await openBusy('Opening ' + niceName(p) + '…', () => loadFromDir(p.handle));
  if (ok && S.proj) {
    S.proj.ws = { side: p.side, path: p.path };
    toast(p.side === 'live' ? 'LIVE project — Save writes straight into LIVE/' + p.path : 'MODIFIED copy — ' + p.path, { icon: p.side === 'live' ? 'live' : 'folder' });
  }
}

/* =========================================================================================
   Update Modified window
   ========================================================================================= */
const WS_TABS = [['copy', 'Copy to MODIFIED', 'copy'], ['rename', 'Rename prefix', 'rename'], ['unpack', 'Unpack .c3p', 'zip'], ['merge', 'Merge into LIVE', 'merge'], ['log', 'Activity', 'log']];
async function openWs(tab, focus) {
  if (!WS.root && !(await wsPickRoot())) return;
  if (S.proj) { await closeProject(); if (S.proj) return; }
  closePop();
  if (tab) WS.tab = tab;
  if (focus && tab === 'merge') { WS.mg.want = focus.path; if (WS.mg.pairs) { const p = WS.mg.pairs.find(x => x.key === focus.path && x.changes); if (p) { WS.mg.cur = p; WS.mg.want = null; } } }
  let el = $('#wsw');
  if (!el) {
    el = h('div', { id: 'wsw', onmousedown: e => { if (e.target === el) closeWs(); }, onkeydown: e => { if (e.key === 'Escape' && !$('#modal') && !popEl) { e.stopPropagation(); closeWs(); } } },
      h('div', { class: 'hubwin wswin' }, h('nav', { class: 'hubnav' }), h('section', { class: 'hubmain' })));
    el.tabIndex = -1; document.body.append(el); el.focus();
  }
  wsRender();
  if (WS.perm === 'granted' && !WS.scan && !WS.scanning) wsScan();
}
function closeWs() {
  if (WS.busy) return toast('Wait for “' + WS.busy + '” to finish', { err: true });
  const el = $('#wsw'); if (el) el.remove();
  if (!S.proj && WS.root) renderDashboard();
}
function wsRender() {
  const el = $('#wsw'); if (!el) return;
  const nav = el.querySelector('.hubnav'), main = el.querySelector('.hubmain');
  const sc = WS.scan, bad = WS.log.filter(x => x.kind === 'bad' && x.t > (WS.logSeen || 0)).length;
  const badge = id => {
    if (!sc) return null;
    const n = id === 'copy' ? sc.live.length : id === 'rename' ? sc.mod.length : id === 'unpack' ? (WS.up.rows.length || sc.mainCount) : id === 'merge' ? (WS.mg.pairs ? WS.mg.pairs.reduce((a, p) => a + (p.changes ? p.changes.length : 0), 0) : 0) : bad;
    return n ? h('i', { class: id === 'log' ? 'hot bad' : '' }, n) : null;
  };
  fill(nav, 
    h('div', { class: 'hubtitle' }, h('b', null, 'Update Modified'), h('small', null, WS.root.name)),
    h('button', { class: 'wsowner', title: 'The prefix your MODIFIED copies carry — click to change it', onclick: () => { WS.tab = 'rename'; wsRender(); } }, h('small', null, 'Prefix'), h('b', null, WS.owner || 'not set'), ic('rename')),
    ...WS_TABS.map(([id, label, icon]) => h('button', { class: 'hubtab' + (WS.tab === id ? ' on' : ''), onclick: () => { WS.tab = id; wsRender(); } }, ic(icon), h('span', null, label), badge(id))),
    h('span', { class: 'sp' }),
    WS.busy ? h('div', { class: 'wsbusy' }, h('span', { class: 'spin' }), h('span', { class: 'wsbt' }, WS.busy)) : null,
    WS.undo.length ? h('button', { class: 'hubtab', title: 'Undo: ' + WS.undo[WS.undo.length - 1].label, disabled: !!WS.busy, onclick: wsUndo }, ic('undo'), h('span', null, 'Undo last')) : null,
    h('button', { class: 'hubtab', onclick: closeWs }, ic('x'), h('span', null, 'Close'), h('kbd', null, 'Esc')));
  const keep = main.scrollTop; main.innerHTML = ''; main.classList.toggle('mgmode', WS.tab === 'merge');
  if (WS.perm !== 'granted') return main.append(dashReconnect());
  if (WS.scanErr && !sc) return main.append(dashError());
  if (!sc) return main.append(hubEmpty('refresh', 'Reading ' + WS.root.name + '…', 'Finding the LIVE and MODIFIED projects.'));
  ({ copy: wsTabCopy, rename: wsTabRename, unpack: wsTabUnpack, merge: wsTabMerge, log: wsTabLog })[WS.tab](main);
  if (WS.tab === WS.lastTab) main.scrollTop = keep;
  WS.lastTab = WS.tab;
}
const wsFoot = (text, ...btns) => h('div', { class: 'wsfoot' }, h('span', { class: 'wsft' }, text), h('span', { class: 'sp' }), ...btns);
const wsAreaHead = area => h('div', { class: 'darea', style: { '--ah': areaHue(area || 'Other') } }, h('i'), h('b', null, area || 'Other'));
function wsNeedOwner() {
  return h('div', { class: 'dnote warn' }, h('span', { class: 'wsi' }, ic('rename')),
    h('div', null, h('b', null, 'Set your prefix first'), h('p', null, 'The word that marks your MODIFIED copies, like Chintan in Template_Chintan_C3_Farm_Build.')),
    h('button', { class: 'btn3d sm', onclick: wsAskOwner }, 'Set prefix…'));
}
const cleanPrefix = s => String(s || '').replace(/[^A-Za-z0-9-]/g, '');
async function wsAskOwner() {
  const v = cleanPrefix(await promptBox('Your prefix', 'Your MODIFIED copies are named Template_<prefix>_C3_Farm_Build. Letters, digits and dashes.', WS.owner || ''));
  if (!v) return false;
  WS.owner = WS.ownerSaved = v; await kv.put('ws.owner', v);
  if (WS.scan) wsPair(); wsChanged(); wsRender(); if (!S.proj && !$('#wsw')) renderDashboard();
  return true;
}
async function wsJob(label, fn) {
  WS.busy = label; wsRender();
  try { await fn(t => { WS.busy = t; const b = $('#wsw .wsbt'); if (b) b.textContent = t; }); }
  finally { WS.busy = ''; wsRender(); }
}

/* ---------- undo (whole folders, kept in memory until the page closes) ---------- */
function wsPushUndo(label, steps) {
  WS.undo.push({ label, steps }); if (WS.undo.length > 6) WS.undo.shift();
  toast(label, { action: { label: 'Undo', fn: wsUndo } });
}
async function wsUndo() {
  const u = WS.undo[WS.undo.length - 1]; if (!u || WS.busy) return;
  const nFiles = u.steps.every(s => s.kind === 'files') ? u.steps.reduce((a, s) => a + s.files.length, 0) : 0;
  if (!(await confirmBox('Undo: ' + u.label + '?', nFiles ? `Puts ${wsN(nFiles, 'file')} in LIVE back the way ${nFiles === 1 ? 'it was' : 'they were'} before the merge.` : `Puts ${wsN(u.steps.length, 'folder')} back the way ${u.steps.length === 1 ? 'it was' : 'they were'} before.`, 'Undo'))) return;
  if (!(await wsPerm(true))) return noAccess();
  WS.undo.pop();
  let failed = 0;
  await wsJob('Undoing', async () => { for (const s of [...u.steps].reverse()) { try { await wsUndoStep(s); } catch (e) { failed++; wsLog('Undo: ' + e.message, 'bad'); } } });
  wsLog('Undid: ' + u.label, failed ? 'bad' : 'ok');
  toast(failed ? `Undo finished with ${wsN(failed, 'problem')} — see Activity` : 'Undone: ' + u.label, failed ? { err: true } : { icon: 'undo' });
  wsChanged(); await wsScan();
}
async function wsUndoStep(s) {
  if (s.kind === 'restore') { await C3M.clearProjectFolder(s.dir); await C3M.writeFiles(s.dir, s.files); }
  else if (s.kind === 'remove') await s.parent.removeEntry(s.name, { recursive: true });
  else if (s.kind === 'files') { for (const f of [...s.files].reverse()) f.before ? await C3M.writeFile(s.dir, f.path, f.before) : await C3M.deleteFile(s.dir, f.path); }
  else if (s.kind === 'rename') { const d = await s.parent.getDirectoryHandle(s.from); const nd = await moveFolder(s.parent, d, s.to); if (s.pj) await C3M.writeFile(nd, 'project.c3proj', s.pj); }
}

/* ---------- tab: copy LIVE → MODIFIED ---------- */
function wsTabCopy(main) {
  const sc = WS.scan;
  if (!WS.copySel) WS.copySel = new Set(sc.live.filter(l => !l.twin).map(l => l.path)); // projects with no copy yet
  const sel = WS.copySel;
  main.append(hubHead('Copy LIVE into MODIFIED', 'Makes a MODIFIED copy of each ticked LIVE project, named with your prefix and placed in the same area folder; the name inside project.c3proj changes with it. A copy that already exists is replaced — Undo brings it back until you close C3 Studio.',
    h('button', { class: 'btn', onclick: () => { sc.live.forEach(l => sel.add(l.path)); wsRender(); } }, 'Tick all'),
    h('button', { class: 'btn', onclick: () => { sel.clear(); wsRender(); } }, 'Untick all')));
  if (!WS.owner) main.append(wsNeedOwner());
  if (!sc.live.length) return main.append(hubEmpty('folder', 'No LIVE projects', 'Unpack the .c3p files into LIVE first (Unpack .c3p).'));
  const list = h('div', { class: 'wslist' }); let area = null;
  for (const l of [...sc.live].sort((a, b) => (a.area || '~').localeCompare(b.area || '~') || lc(a.name).localeCompare(lc(b.name)))) {
    if (l.area !== area) { area = l.area; list.append(wsAreaHead(area)); }
    const pp = parentPath(l.path), to = l.twin ? l.twin.path : WS.owner ? (pp ? pp + '/' : '') + modNameFor(l.name) : '…';
    list.append(h('label', { class: 'wsrow' + (sel.has(l.path) ? ' on' : '') },
      h('input', { type: 'checkbox', checked: sel.has(l.path), onchange: e => { e.target.checked ? sel.add(l.path) : sel.delete(l.path); wsRender(); } }),
      h('span', { class: 'dci sm live' }, ic(kindIcon(l.name))),
      h('span', { class: 'wsrt' }, h('b', null, niceName(l)), h('small', null, h('span', null, 'LIVE/' + l.path), h('em', null, ' → '), h('span', { class: 'to' }, 'MODIFIED/' + to))),
      h('i', { class: 'wspill ' + (l.twin ? 'warn' : 'ok') }, l.twin ? 'Replaces your copy' : 'New copy')));
  }
  main.append(list);
  const picked = sc.live.filter(l => sel.has(l.path)), rep = picked.filter(l => l.twin).length;
  main.append(wsFoot(picked.length ? `${picked.length} ticked${rep ? ` · ${rep} replace${rep === 1 ? 's' : ''} an existing copy` : ''}` : 'Nothing ticked',
    h('button', { class: 'btn3d sm', disabled: !picked.length || !WS.owner || !!WS.busy, onclick: () => wsCopyRun(picked) }, ic('copy'), picked.length ? `Copy ${picked.length} into MODIFIED` : 'Copy into MODIFIED')));
}
async function wsCopyRun(list) {
  if (WS.busy || !list.length) return;
  if (!WS.owner && !(await wsAskOwner())) return;
  const rep = list.filter(l => l.twin);
  if (rep.length && !(await confirmBox(`Replace ${rep.length === 1 ? 'a MODIFIED copy' : rep.length + ' MODIFIED copies'}?`,
    h('span', null, 'These get a fresh copy of LIVE. Your changes in them are overwritten — Undo brings them back until you close C3 Studio.', h('ul', { class: 'wsul' }, ...rep.map(l => h('li', null, l.twin.name)))), 'Replace'))) return;
  if (!(await wsPerm(true))) return noAccess();
  if (!$('#wsw')) { WS.tab = 'copy'; await openWs(); }
  const modDir = WS.scan.modDir || await WS.root.getDirectoryHandle('MODIFIED', { create: true });
  const undo = []; let ok = 0;
  await wsJob('Copying', async step => {
    for (const [i, l] of list.entries()) {
      step(`Copying ${i + 1}/${list.length} · ${niceName(l)}`);
      try {
        const files = await readAll(l.handle); // read everything first: a read error touches nothing
        const name = l.twin ? l.twin.name : modNameFor(l.name);
        const pj = files.find(f => f.path === 'project.c3proj'), renamed = pj && C3M.setProjectName(pj.data, name);
        if (renamed) pj.data = renamed;
        let dir, u, to;
        if (l.twin) { dir = l.twin.handle; to = l.twin.path; u = { kind: 'restore', dir, files: await readAll(dir, true) }; }
        else {
          const pp = parentPath(l.path), parent = pp ? await C3M.resolveNewFolder(modDir, pp) : modDir; to = (pp ? pp + '/' : '') + name;
          if (await exists(parent, name)) { dir = await parent.getDirectoryHandle(name); u = { kind: 'restore', dir, files: await readAll(dir, true) }; }
          else { dir = await parent.getDirectoryHandle(name, { create: true }); u = { kind: 'remove', parent, name }; }
        }
        await C3M.clearProjectFolder(dir);
        await C3M.writeFiles(dir, files);
        undo.push(u); ok++;
        wsLog(`Copied LIVE/${l.path} → MODIFIED/${to} (${files.length} files${renamed ? ', project named ' + name : ', project name unchanged'})`, 'ok');
      } catch (e) { wsLog(`${l.name}: ${e.message}`, 'bad'); }
    }
  });
  if (undo.length) wsPushUndo(`Copied ${wsN(undo.length, 'project')} into MODIFIED`, undo);
  if (ok < list.length) toast(`${list.length - ok} of ${list.length} failed — see Activity`, { err: true });
  list.forEach(l => WS.copySel && WS.copySel.delete(l.path));
  wsChanged(); await wsScan();
}

/* ---------- tab: rename the prefix ---------- */
async function moveFolder(parent, handle, to) { // rename a folder: move() where the browser has it, else copy + delete
  if (lc(to) !== lc(handle.name) && await exists(parent, to)) throw new Error(`there is already a folder named ${to}`);
  if (typeof handle.move === 'function') {
    try { await handle.move(to); return await parent.getDirectoryHandle(to); } catch (e) { if (lc(to) === lc(handle.name)) throw new Error('this browser can’t change only upper / lower case in a folder name'); }
  } else if (lc(to) === lc(handle.name)) throw new Error('this browser can’t change only upper / lower case in a folder name');
  const files = await readAll(handle);
  const dst = await parent.getDirectoryHandle(to, { create: true });
  try { await C3M.writeFiles(dst, files); if ((await readAll(dst)).length !== files.length) throw new Error('the copy came out incomplete'); }
  catch (e) { await parent.removeEntry(to, { recursive: true }).catch(() => {}); throw e; }
  await parent.removeEntry(handle.name, { recursive: true });
  return dst;
}
function wsTabRename(main) {
  const sc = WS.scan, old = WS.owner;
  if (WS.newOwner == null) WS.newOwner = old;
  main.append(hubHead('Rename the MODIFIED prefix', 'Your MODIFIED copies are named Template_<prefix>_… and the prefix is also in the project name inside project.c3proj. Type a new prefix and every MODIFIED project is renamed in one go — folder and project name.'));
  const prev = h('div', { class: 'wslist' }), foot = h('div');
  const inp = h('input', { class: 'wsinp big', value: WS.newOwner, placeholder: 'e.g. Chintan', spellcheck: 'false', 'aria-label': 'New prefix',
    oninput: e => { const v = cleanPrefix(e.target.value); if (v !== e.target.value) e.target.value = v; WS.newOwner = v; draw(); },
    onkeydown: e => { if (e.key === 'Enter') foot.querySelector('.btn3d')?.click(); } });
  main.append(h('div', { class: 'wsprefix' },
    h('div', null, h('small', null, 'Now'), h('b', null, old || '—')), ic('right'),
    h('label', null, h('small', null, 'New prefix'), inp)), prev, foot);
  function draw() {
    const nw = WS.newOwner || '';
    const rows = sc.mod.map(m => { const hit = old && swapPrefix(m.name, old, 'x') !== m.name; return { m, hit, to: hit && nw ? swapPrefix(m.name, old, nw) : m.name }; });
    const todo = rows.filter(r => r.hit && nw && r.to !== r.m.name);
    fill(prev, ...(!sc.mod.length ? [h('p', { class: 'wsmuted' }, 'No MODIFIED projects yet — the prefix is used for the copies you make.')] : rows.map(r => {
      const cut = r.hit ? r.m.name.toLowerCase().indexOf(lc(old) + '_') : -1;
      return h('div', { class: 'wsrow static' + (r.hit ? '' : ' off') },
        h('span', { class: 'dci sm mod' }, ic(kindIcon(r.m.name))),
        h('span', { class: 'wsrt' }, h('b', null, (r.m.area ? r.m.area + ' · ' : '') + niceName(r.m)),
          r.hit ? h('code', { class: 'wsren' }, r.m.name.slice(0, cut), nw && nw !== old ? [h('del', null, r.m.name.slice(cut, cut + old.length)), h('ins', null, nw)] : h('mark', null, r.m.name.slice(cut, cut + old.length)), r.m.name.slice(cut + old.length))
            : h('small', null, r.m.name + ' — doesn’t start with Template_' + (old || '…') + '_, left alone')),
        h('i', { class: 'wspill ' + (r.hit ? (nw && nw !== old ? 'info' : 'muted') : 'muted') }, r.hit ? (nw && nw !== old ? 'Will rename' : 'Current') : 'Skipped'));
    })));
    const same = !nw || nw === old;
    fill(foot, wsFoot(!nw ? 'Type a prefix' : same ? 'That is the current prefix' : todo.length ? `${wsN(todo.length, 'folder')} renamed to Template_${nw}_…` : `New copies will be named Template_${nw}_…`,
      h('button', { class: 'btn3d sm', disabled: same || !!WS.busy, onclick: () => wsRenameRun(nw, todo) }, ic('rename'), todo.length ? `Rename ${wsN(todo.length, 'folder')}` : 'Use this prefix')));
  }
  draw();
}
async function wsRenameRun(nw, todo) {
  const old = WS.owner;
  if (!todo.length) { WS.owner = WS.ownerSaved = nw; await kv.put('ws.owner', nw); WS.newOwner = null; wsPair(); wsChanged(); toast('Prefix is now ' + nw, { icon: 'rename' }); return wsRender(); }
  if (!(await confirmBox(`Rename ${wsN(todo.length, 'MODIFIED project')}?`, h('span', null, `Template_${old}_… becomes Template_${nw}_…, in the folder names and inside each project.c3proj.`, h('ul', { class: 'wsul' }, ...todo.map(r => h('li', null, r.to)))), 'Rename'))) return;
  if (!(await wsPerm(true))) return noAccess();
  const undo = []; let ok = 0;
  await wsJob('Renaming', async step => {
    for (const [i, { m, to }] of todo.entries()) {
      step(`Renaming ${i + 1}/${todo.length} · ${niceName(m)}`);
      try {
        const before = new Uint8Array(await (await (await m.handle.getFileHandle('project.c3proj')).getFile()).arrayBuffer());
        let cur = ''; try { cur = JSON.parse(new TextDecoder().decode(before)).name || ''; } catch { }
        const projName = lc(cur) === lc(m.name) ? to : swapPrefix(cur, old, nw);
        const dir = await moveFolder(m.parent, m.handle, to);
        let note = '';
        if (projName !== cur) { const data = C3M.setProjectName(before, projName); if (data) { await C3M.writeFile(dir, 'project.c3proj', data); note = ', project named ' + projName; } else note = ' (project name left as it was)'; }
        undo.push({ kind: 'rename', parent: m.parent, from: to, to: m.name, pj: projName !== cur ? before : null }); ok++;
        wsLog(`Renamed MODIFIED/${m.path} → ${to}${note}`, 'ok');
      } catch (e) { wsLog(`${m.name}: ${e.message}`, 'bad'); }
    }
  });
  if (ok) { WS.owner = WS.ownerSaved = nw; await kv.put('ws.owner', nw); }
  WS.newOwner = null;
  if (undo.length) wsPushUndo(`Renamed ${wsN(undo.length, 'folder')} to Template_${nw}_…`, undo);
  if (ok < todo.length) toast(`${todo.length - ok} of ${todo.length} could not be renamed — see Activity`, { err: true });
  wsChanged(); await wsScan();
}

/* ---------- tab: unpack .c3p files (the C3 Unpacker) ---------- */
async function upList() { // every .c3p to unpack as { name, modified, size, read() }
  const out = [];
  const handles = WS.up.src || (WS.scan.main ? [WS.scan.main] : []);
  const addFile = (hd, file) => out.push({ name: hd.name, modified: file.lastModified, size: file.size, read: async () => (await hd.getFile()).arrayBuffer() });
  for (const hd of handles) {
    if (hd.kind === 'directory') { for await (const [n, c] of hd.entries()) if (c.kind === 'file' && !n.startsWith('.') && /\.c3p$/i.test(n)) addFile(c, await c.getFile()); }
    else if (/\.c3p$/i.test(hd.name)) addFile(hd, await hd.getFile());
    else if (/\.zip$/i.test(hd.name)) {
      const file = await hd.getFile(); let entries;
      try { entries = await C3M.readC3p(await file.arrayBuffer()); } catch (e) { throw new Error(`${hd.name}: ${e.message.replace('.c3p (zip)', 'zip')}`); }
      for (const { path, data } of entries) {
        const base = path.split('/').pop();
        if (!/\.c3p$/i.test(base) || base.startsWith('.') || path.split('/').includes('__MACOSX')) continue;
        out.push({ name: base, modified: file.lastModified, size: data.length, read: async () => data.slice().buffer });
      }
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
function upPlan(side, name, dup) {
  const label = side === 'live' ? 'LIVE' : 'MODIFIED', folder = side === 'live' ? name : modNameFor(name);
  if (!folder) return { folder: name, status: ['muted', 'Set a prefix first'] };
  if (dup) return { folder, status: ['bad', 'Listed twice'] };
  const list = WS.scan[side].filter(p => lc(p.name) === lc(folder));
  if (list.length > 1) return { folder, status: ['bad', `${list.length} folders match`], pathText: list.map(p => p.path).join(', ') };
  const remembered = WS.up.sel[side][name];
  if (list.length === 1) return { folder, target: list[0].handle, pathText: `${label}/${list[0].path}`, status: ['info', 'Replaces'], checked: remembered ?? side === 'live' };
  const twin = side === 'mod' && WS.scan.live.find(p => lc(p.name) === lc(name)), m = folder.match(/C3_([A-Za-z0-9]+)_/);
  const newPath = twin ? (parentPath(twin.path) ? parentPath(twin.path) + '/' : '') + folder : m ? `${m[1]}/${folder}` : folder;
  return { folder, target: null, newPath, pathText: `${label}/${newPath}`, status: ['warn', 'New folder'], checked: remembered ?? false };
}
async function upScan() {
  const up = WS.up; if (up.scanning || !WS.scan) return;
  up.scanning = true; up.err = ''; wsRender();
  try {
    const files = await upList(), names = files.map(f => f.name.replace(/\.c3p$/i, '')), count = new Map();
    names.forEach(n => count.set(lc(n), (count.get(lc(n)) || 0) + 1));
    up.rows = files.map((f, i) => { const dup = count.get(lc(names[i])) > 1; return { name: names[i], modified: f.modified, size: f.size, source: f, live: upPlan('live', names[i], dup), mod: upPlan('mod', names[i], dup) }; });
  } catch (e) { up.err = e.message; up.rows = []; }
  up.scanning = false; up.scanned = true; wsRender();
}
const upSaveSel = () => kv.put('ws.upSel', WS.up.sel);
function wsTabUnpack(main) {
  const up = WS.up, sc = WS.scan;
  if (!up.scanned && !up.scanning) setTimeout(upScan);
  const srcName = up.src ? up.src.map(x => x.name).join(', ') : sc.main ? sc.main.name : '';
  main.append(hubHead('Unpack .c3p files', 'Unpacks Construct’s single-file projects into project folders: LIVE gets them as they are, MODIFIED gets them with your prefix. Only the ticked projects change, and a .c3p that fails its checksum touches nothing.',
    h('button', { class: 'btn', onclick: upPickFiles }, ic('zip'), 'Choose .c3p / .zip…'),
    h('button', { class: 'btn ghost', disabled: up.scanning, onclick: async () => { if (await wsPerm(true)) { await wsScan(); await upScan(); } } }, ic('refresh'), 'Rescan')));
  main.append(h('div', { class: 'wssrc' }, ic(up.src ? 'zip' : 'folder'),
    h('span', null, h('small', null, 'From'), h('b', null, srcName || 'No .c3p folder found next to LIVE and MODIFIED')),
    up.src ? h('button', { class: 'btn ghost', onclick: () => { up.src = null; upScan(); } }, 'Use ' + (sc.main ? sc.main.name : 'the projects folder')) : null));
  main.append(drivePanel());
  if (up.err) main.append(h('div', { class: 'dnote bad' }, h('span', { class: 'wsi' }, ic('alert')), h('div', null, h('b', null, 'Couldn’t read the .c3p files'), h('p', null, up.err))));
  if (up.scanning && !up.rows.length) return main.append(h('div', { class: 'dloading' }, h('span', { class: 'spin' }), 'Reading .c3p files…'));
  if (!up.rows.length) return main.append(hubEmpty('zip', 'No .c3p files', 'Put .c3p files in a folder next to LIVE and MODIFIED (like MAIN PROJECTS), download them from Google Drive, or choose files.'));
  const tickAll = (side, on) => { up.rows.forEach(r => { if (r[side].target !== undefined) { r[side].checked = on; up.sel[side][r.name] = on; } }); upSaveSel(); wsRender(); };
  const colHead = (side, label) => { const able = up.rows.filter(r => r[side].target !== undefined), n = able.filter(r => r[side].checked).length;
    const cb = h('input', { type: 'checkbox', checked: n > 0 && n === able.length, title: 'Tick all', onchange: e => tickAll(side, e.target.checked) }); cb.indeterminate = n > 0 && n < able.length;
    return h('label', { class: 'uph' }, cb, h('i', { class: 'dpill ' + side }, label)); };
  const t = h('div', { class: 'uptable' }, h('div', { class: 'uphead' }, h('div', null, wsN(up.rows.length, '.c3p file')), colHead('live', 'LIVE'), colHead('mod', 'MODIFIED')));
  for (const r of up.rows) t.append(h('div', { class: 'uprow' },
    h('div', { class: 'upn' }, h('span', { class: 'dci sm' }, ic(kindIcon(r.name))), h('span', null, h('b', null, r.name), h('small', null, new Date(r.modified).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' + (r.size / 1048576).toFixed(1) + ' MB'))),
    upCell(r, 'live'), upCell(r, 'mod')));
  main.append(t);
  const n = side => up.rows.filter(r => r[side].target !== undefined && r[side].checked).length, nl = n('live'), nm = n('mod');
  main.append(wsFoot(nl || nm ? `${nl} into LIVE · ${nm} into MODIFIED` : 'Tick the projects to unpack',
    h('button', { class: 'btn3d sm' + (nl ? '' : ' quiet'), disabled: !nl || !!WS.busy, onclick: () => upRun('live') }, ic('zip'), `Unpack ${nl || ''} into LIVE`),
    h('button', { class: 'btn3d sm' + (nm ? '' : ' quiet'), disabled: !nm || !!WS.busy, onclick: () => upRun('mod') }, ic('zip'), `Unpack ${nm || ''} into MODIFIED`)));
}
function upCell(r, side) {
  const p = r[side], can = p.target !== undefined;
  return h('label', { class: 'upc' + (can ? (p.checked ? ' on' : '') : ' off') },
    can ? h('input', { type: 'checkbox', checked: p.checked, onchange: e => { p.checked = e.target.checked; WS.up.sel[side][r.name] = p.checked; upSaveSel(); wsRender(); } }) : h('span', { class: 'upx' }),
    h('span', { class: 'upct' }, h('i', { class: 'wspill ' + p.status[0] }, p.status[1]), h('small', { title: p.pathText || p.folder }, p.pathText || p.folder)));
}
async function upPickFiles() {
  try {
    const hs = await showOpenFilePicker({ id: 'c3-unpack', multiple: true, types: [{ description: 'Construct projects', accept: { 'application/zip': ['.c3p', '.zip'] } }] });
    WS.up.src = hs; await upScan();
  } catch (e) { if (e.name !== 'AbortError') toast(e.message, { err: true }); }
}
async function upRun(side) {
  const up = WS.up; if (WS.busy) return;
  const label = side === 'live' ? 'LIVE' : 'MODIFIED';
  const todo = up.rows.filter(r => r[side].target !== undefined && r[side].checked); if (!todo.length) return;
  if (!(await confirmBox(`Unpack ${wsN(todo.length, 'project')} into ${label}?`, h('span', null,
    side === 'mod' ? 'The replaced MODIFIED projects lose your changes. ' : 'The LIVE folders get exactly what is in the .c3p. ', 'Undo puts them back until you close C3 Studio.',
    h('ul', { class: 'wsul' }, ...todo.map(r => h('li', null, r[side].folder, h('small', null, r[side].target ? ' — replaces ' + r[side].pathText : ' — new folder ' + r[side].pathText))))), 'Unpack'))) return;
  if (!(await wsPerm(true))) return noAccess();
  const base = side === 'live' ? WS.scan.liveDir || await WS.root.getDirectoryHandle('LIVE', { create: true }) : WS.scan.modDir || await WS.root.getDirectoryHandle('MODIFIED', { create: true });
  const undo = []; let ok = 0;
  await wsJob('Unpacking', async step => {
    for (const [i, r] of todo.entries()) {
      const p = r[side]; step(`Unpacking ${i + 1}/${todo.length} · ${p.folder}`);
      try {
        const files = await C3M.readC3p(await r.source.read()); // a damaged .c3p stops here: nothing is touched
        let note = '';
        if (side === 'mod') { const pj = files.find(f => f.path === 'project.c3proj'), rn = pj && C3M.setProjectName(pj.data, p.folder); if (rn) { pj.data = rn; note = ', project named ' + p.folder; } else note = ' (could not set the project name)'; }
        let dir = p.target, u;
        if (dir) u = { kind: 'restore', dir, files: await readAll(dir, true) };
        else {
          const segs = p.newPath.split('/'), nm = segs.pop(), parent = segs.length ? await C3M.resolveNewFolder(base, segs.join('/')) : base;
          if (await exists(parent, nm)) { dir = await parent.getDirectoryHandle(nm); u = { kind: 'restore', dir, files: await readAll(dir, true) }; }
          else { dir = await parent.getDirectoryHandle(nm, { create: true }); u = { kind: 'remove', parent, name: nm }; }
        }
        const removed = await C3M.clearProjectFolder(dir);
        await C3M.writeFiles(dir, files);
        undo.push(u); ok++;
        wsLog(`${label} · ${p.folder}: removed ${wsN(removed, 'old item')}, wrote ${files.length} files${note}`, 'ok');
      } catch (e) { wsLog(`${label} · ${p.folder}: ${e.message}`, 'bad'); }
    }
  });
  if (undo.length) wsPushUndo(`Unpacked ${wsN(undo.length, 'project')} into ${label}`, undo);
  if (ok < todo.length) toast(`${todo.length - ok} of ${todo.length} failed — see Activity`, { err: true });
  wsChanged(); await wsScan(); await upScan();
}
/* Google Drive: signs in as the service account the folder is shared with. Only the key file’s handle is
   remembered (never its contents), and the access is read-only. */
function drivePanel() {
  const main = WS.scan.main ? WS.scan.main.name : 'MAIN PROJECTS';
  return h('div', { class: 'wsdrive' },
    h('div', { class: 'wsdh' }, h('span', { class: 'wsi' }, ic('cloud')),
      h('span', { class: 'wsdt' }, h('b', null, 'Google Drive'), h('small', null, `Downloads the .c3p files that changed into ${main}`)),
      h('button', { class: 'btn', title: WS.keyEmail ? 'Signs in as ' + WS.keyEmail + ' — click to choose another key file' : 'The service-account key file (.json) the Drive folder is shared with', onclick: pickKey }, ic('key'), WS.key ? 'Key loaded' : 'Key file…'),
      h('button', { class: 'btn3d sm', disabled: !!WS.busy || !!WS.up.src, title: WS.up.src ? 'Drive downloads go into the projects folder — switch back to it first' : '', onclick: driveRun }, ic('download'), 'Download from Drive')),
    h('div', { class: 'wsdb' },
      h('label', { class: 'wsfield' }, h('small', null, 'Drive folder link'), h('input', { class: 'wsinp', value: WS.drive, spellcheck: 'false', onchange: e => { WS.drive = e.target.value.trim(); kv.put('ws.drive', WS.drive); } })),
      h('label', { class: 'wschk' }, h('input', { type: 'checkbox', checked: WS.driveUnpack, onchange: e => { WS.driveUnpack = e.target.checked; kv.put('ws.driveUnpack', WS.driveUnpack); } }), 'Then unpack the ticked ones into LIVE'),
      h('small', { class: 'wsmuted' }, WS.keyEmail ? 'Signs in as ' + WS.keyEmail + ' · read-only' : 'Choose the key file once. C3 Studio remembers where it is, never what is in it.')));
}
async function pickKey() {
  try {
    const [hd] = await showOpenFilePicker({ id: 'c3-key', types: [{ description: 'Service-account key', accept: { 'application/json': ['.json'] } }] });
    const key = await C3M.readServiceAccountKey(hd);
    WS.key = hd; WS.keyEmail = key.client_email; C3M.resetDrive();
    await kv.put('ws.key', hd); await kv.put('ws.keyEmail', key.client_email);
    wsLog('Key loaded: signs in as ' + key.client_email, 'ok'); toast('Key loaded', { icon: 'key' }); wsRender();
  } catch (e) { if (e.name !== 'AbortError') toast(e.message, { err: true }); }
}
async function driveRun() {
  if (WS.busy) return;
  if (!WS.key) return pickKey();
  const folderId = C3M.parseDriveFolderId(WS.drive || '');
  if (!folderId) return toast('That doesn’t look like a Google Drive folder link', { err: true });
  if (!(await wsPerm(true))) return noAccess();
  try { if ((await WS.key.queryPermission({ mode: 'read' })) !== 'granted' && (await WS.key.requestPermission({ mode: 'read' })) !== 'granted') throw new Error('Reading the key file was not allowed'); }
  catch (e) { return toast(e.message || 'Click again to allow reading the key file', { err: true }); }
  const main = WS.scan.main || await WS.root.getDirectoryHandle('MAIN PROJECTS', { create: true });
  let updated = 0, same = 0, failed = 0, unreachable = false;
  await wsJob('Google Drive', async step => {
    try {
      step('Signing in to Google…'); await C3M.getDriveToken(WS.key);
      step('Checking Google Drive…'); const remote = await C3M.listDriveC3p(folderId);
      if (!remote.length) throw new Error('No .c3p files directly inside that Google Drive folder');
      for (const f of remote) {
        if (f.sha256Checksum && lc(f.sha256Checksum) === await C3M.localSha256(main, f.name)) { same++; continue; }
        step(`Downloading ${f.name}…`);
        try {
          const data = await (await C3M.driveFetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media&supportsAllDrives=true`)).arrayBuffer();
          await C3M.readC3p(data); // a broken download never replaces a good file
          await C3M.writeFiles(main, [{ path: f.name, data: new Uint8Array(data) }]);
          wsLog(`${f.name}: downloaded from Drive (${(data.byteLength / 1048576).toFixed(1)} MB)`, 'ok'); updated++;
        } catch (e) { failed++; wsLog(`${f.name}: ${e.message}`, 'bad'); }
      }
      wsLog(`Google Drive: ${updated} updated, ${same} already up to date${failed ? `, ${failed} failed` : ''}`, failed ? 'bad' : 'ok');
    } catch (e) { unreachable = true; wsLog(e.message, 'bad'); toast(e.message, { err: true }); }
  });
  if (!unreachable) toast(`Google Drive: ${updated} updated, ${same} already up to date${failed ? `, ${failed} failed` : ''}`, failed ? { err: true } : { icon: 'cloud' });
  WS.up.src = null; await wsScan(); await upScan();
  if (!unreachable && WS.driveUnpack && WS.up.rows.some(r => r.live.target !== undefined && r.live.checked)) await upRun('live');
}

/* ---------- tab: merge MODIFIED into LIVE (the C3 Merge tool) ---------- */
const MG = WS.mg;
function mgSel() { if (!MG.sel.has(MG.cur.key)) MG.sel.set(MG.cur.key, new Set()); return MG.sel.get(MG.cur.key); }
function mgVisible(c) { if (!MG.kinds.has(c.kind)) return false; const q = MG.q.trim().toLowerCase(); return !q || `${c.title} ${c.crumbs.join(' ')} ${c.file}`.toLowerCase().includes(q); }
async function mgScan() {
  if (MG.scanning || !WS.scan) return;
  const curKey = MG.cur && MG.cur.key;
  MG.pairs = WS.scan.mod.map(m => ({ key: m.path, mod: m, live: m.twin, problem: m.twin ? '' : m.twinProblem, changes: null }));
  MG.cur = null; MG.scanning = true; wsRender(); dashDiffs();
  for (const p of MG.pairs.filter(p => p.live)) {
    try { await C3M.comparePair(p, MG.sel); } catch (e) { p.problem = e.message; wsLog(`${p.mod.name}: ${e.message}`, 'bad'); }
    if (!MG.cur && (p.key === MG.want || (!MG.want && p.key === curKey))) { MG.cur = p; MG.want = null; if (WS.tab === 'merge') wsRender(); }
    else mgDrawPairs();
    dashDiffs();
  }
  MG.scanning = false; dashDiffs();
  if (!MG.cur) MG.cur = MG.pairs.find(p => p.changes && p.changes.length) || null;
  wsRender();
}
function wsTabMerge(main) {
  if (!MG.pairs && !MG.scanning) setTimeout(mgScan);
  main.append(hubHead('Merge MODIFIED into LIVE', 'Tick the changes you made in a MODIFIED copy and write just those into its LIVE project. Everything with an id is matched by id, so a change lands in the right place; what a change needs is ticked with it, and the result is checked before anything is written.',
    h('button', { class: 'btn', disabled: MG.scanning || !!WS.busy, onclick: async () => { if (await wsPerm(true)) mgScan(); } }, ic('refresh'), MG.scanning ? 'Comparing…' : 'Compare again')));
  if (!WS.owner) main.append(wsNeedOwner());
  const right = h('div', { class: 'mgview' });
  main.append(h('div', { class: 'mg' }, h('div', { class: 'mgpairs' }), right));
  mgDrawPairs();
  if (MG.cur) mgProject(right);
  else right.append(hubEmpty('merge', MG.scanning ? 'Comparing projects…' : (MG.pairs || []).length ? 'Pick a project' : 'Nothing to merge', MG.scanning ? 'Reading each MODIFIED copy next to its LIVE project.' : (MG.pairs || []).length ? 'Choose a MODIFIED project on the left to see what differs from LIVE.' : 'Make a MODIFIED copy first (Copy LIVE → MODIFIED).'));
}
function mgDrawPairs() {
  const box = $('#wsw .mgpairs'); if (!box) return;
  const pairs = MG.pairs || [];
  fill(box, h('div', { class: 'mgph2' }, 'MODIFIED → LIVE'), ...(!pairs.length ? [h('p', { class: 'wsmuted' }, MG.scanning ? 'Comparing…' : 'No MODIFIED projects.')] : pairs.map(p => {
    const n = p.changes ? p.changes.length : null;
    return h('button', { class: 'mgpair' + (MG.cur === p ? ' on' : '') + (p.changes ? '' : ' off'), onclick: () => { if (!p.changes) return; MG.cur = p; wsRender(); } },
      h('span', { class: 'dci sm mod' }, ic(kindIcon(p.mod.name))),
      h('span', { class: 'mgpt' }, h('b', null, (p.mod.area ? p.mod.area + ' · ' : '') + niceName(p.mod)), h('small', null, p.problem || '→ LIVE/' + p.live.path)),
      h('i', { class: 'mgcount' + (n ? ' has' : n === 0 ? ' zero' : '') }, n === null ? (p.problem ? '—' : h('span', { class: 'spin' })) : n ? n : '✓'));
  })));
}
function mgProject(view) {
  const cur = MG.cur, counts = { added: 0, changed: 0, moved: 0, removed: 0 };
  cur.changes.forEach(c => counts[c.kind]++);
  fill(view, 
    h('div', { class: 'mghead' }, h('h3', null, (cur.mod.area ? cur.mod.area + ' · ' : '') + niceName(cur.mod)),
      h('p', null, 'From ', h('b', { class: 'mod' }, 'MODIFIED/' + cur.mod.path), ' into ', h('b', { class: 'live' }, 'LIVE/' + cur.live.path))),
    !cur.changes.length ? hubEmpty('check', 'In sync', 'MODIFIED and LIVE are the same — nothing to merge.') : h('div', { class: 'mgtools' },
      ...['added', 'changed', 'moved', 'removed'].map(k => h('button', { class: 'mgchip ' + k + (MG.kinds.has(k) ? ' on' : ''), onclick: () => { MG.kinds.has(k) ? MG.kinds.delete(k) : MG.kinds.add(k); mgProject(view); } }, k, h('i', null, counts[k]))),
      h('input', { class: 'wsinp mgq', placeholder: 'Filter changes…', value: MG.q, oninput: e => { MG.q = e.target.value; mgGroups(); } }),
      h('span', { class: 'sp' }),
      h('button', { class: 'btn ghost', onclick: () => mgSetMany(cur.changes.filter(mgVisible), true) }, 'Tick shown'),
      h('button', { class: 'btn ghost', onclick: () => { mgSel().clear(); mgRefreshTicks(); } }, 'Untick all'),
      h('button', { class: 'btn ghost', title: 'Expand every file', onclick: () => { MG.open.set(cur.key, new Set(cur.changes.map(c => c.file))); mgGroups(); } }, 'Expand'),
      h('button', { class: 'btn ghost', title: 'Collapse every file', onclick: () => { MG.open.set(cur.key, new Set()); mgGroups(); } }, 'Collapse')),
    h('div', { class: 'mggroups' }), h('div', { class: 'mgissues' }),
    cur.changes.length ? h('div', { class: 'wsfoot' }, h('span', { class: 'wsft mgsum' }), h('span', { class: 'sp' }), h('button', { class: 'btn3d sm mgbtn', onclick: mgMerge }, ic('merge'), 'Merge into LIVE')) : null);
  if (cur.changes.length) mgGroups();
}
function mgGroups() {
  const box = $('#wsw .mggroups'); if (!box) return;
  const cur = MG.cur, groups = new Map();
  for (const c of cur.changes) if (mgVisible(c)) { if (!groups.has(c.file)) groups.set(c.file, []); groups.get(c.file).push(c); }
  fill(box, );
  if (!groups.size) box.append(h('p', { class: 'wsmuted' }, 'No changes match the filters.'));
  if (!MG.open.has(cur.key)) MG.open.set(cur.key, new Set(groups.size <= 3 ? groups.keys() : []));
  const open = MG.open.get(cur.key);
  for (const [file, list] of groups) {
    const [area, icon] = C3M.areaOf(file), whole = list.find(c => c.scope === 'file' && c.kind !== 'changed');
    const gcb = h('input', { type: 'checkbox', class: 'mgck', onclick: e => e.stopPropagation(), onchange: e => mgSetMany(list, e.target.checked) });
    const body = h('div', { class: 'mggb' });
    const g = h('div', { class: 'mggroup' + (open.has(file) ? '' : ' closed'), 'data-file': file },
      h('div', { class: 'mggh', onclick: () => { open.has(file) ? open.delete(file) : open.add(file); g.classList.toggle('closed'); if (!body.childElementCount) list.forEach(c => body.append(mgCard(c))); } },
        gcb, h('span', { class: 'mggi' }, icon), h('span', { class: 'mggn' }, h('b', null, file), h('small', null, `${area}${whole ? (whole.kind === 'added' ? ' · new file' : ' · only in LIVE') : ''} · ${wsN(list.length, 'change')}`)), h('span', { class: 'mgcaret' }, ic('chev'))),
      body);
    if (open.has(file)) list.forEach(c => body.append(mgCard(c)));
    box.append(g);
  }
  mgRefreshTicks();
}
function mgCard(c) {
  const cur = MG.cur, on = mgSel().has(c.id);
  const det = h('div', { class: 'mgdet', hidden: true });
  const btn = h('button', { class: 'linkbtn', onclick: () => { if (!det.childElementCount) mgDetails(c, det); det.hidden = !det.hidden; btn.textContent = det.hidden ? 'Show details' : 'Hide details'; } }, 'Show details');
  const crumbs = c.kind === 'moved' ? ['now in', ...c.crumbs] : c.crumbs, tags = [];
  for (const d of c.deps) { const dc = cur.byId.get(d); if (dc) tags.push(h('span', { class: 'mgtag need' }, 'needs: ' + C3M.short(dc.title, 50))); }
  if (c.dependents.size) tags.push(h('span', { class: 'mgtag' }, `needed by ${wsN(c.dependents.size, 'other change')}`));
  c.warnings.forEach(w => tags.push(h('span', { class: 'mgtag warn' }, '⚠ ' + w)));
  if (c.twin) tags.push(h('span', { class: 'mgtag twin' }, c.kind === 'added' ? '↔ replaces the LIVE version (ticked together)' : '↔ replaced by the MODIFIED version (ticked together)'));
  else if (c.kind === 'removed') tags.push(h('span', { class: 'mgtag warn' }, 'ticking this deletes it from LIVE'));
  return h('div', { class: 'mgc ' + c.kind + (on ? ' sel' : ''), 'data-id': c.id },
    h('input', { type: 'checkbox', class: 'mgck', checked: on, onchange: e => mgToggle(c, e.target.checked) }),
    h('div', { class: 'mgcb' }, h('div', { class: 'mgct' }, c.title),
      crumbs.length ? h('div', { class: 'mgcr' }, ...crumbs.map(x => h('span', null, C3M.short(x, 60)))) : null,
      c.kind === 'moved' ? h('div', { class: 'mgcr' }, ...['was in', ...(c.fromCrumbs.length ? c.fromCrumbs : ['top level'])].map(x => h('span', null, C3M.short(x, 60)))) : null,
      tags.length ? h('div', { class: 'mgtags' }, ...tags) : null, btn),
    h('i', { class: 'mgkind ' + c.kind }, c.kind), det);
}
function mgToggle(c, on) {
  const cur = MG.cur, s = mgSel(), pulled = [];
  if (on) {
    (function add(x) { if (!x || s.has(x.id)) return; s.add(x.id); if (x !== c && x.id !== c.twin) pulled.push(x); x.deps.forEach(d => add(cur.byId.get(d))); if (x.twin) add(cur.byId.get(x.twin)); })(c);
    if (pulled.length) { toast(`Also ticked ${wsN(pulled.length, 'change')} it needs`, { icon: 'merge' }); wsLog(`Also ticked what “${C3M.short(c.title, 50)}” needs: ${pulled.map(x => C3M.short(x.title, 40)).join('; ')}`); }
  } else {
    (function rm(x) { if (!x || !s.has(x.id)) return; s.delete(x.id); if (x !== c && x.id !== c.twin) pulled.push(x); x.dependents.forEach(d => rm(cur.byId.get(d))); if (x.twin) rm(cur.byId.get(x.twin)); })(c);
    if (pulled.length) { toast(`Also unticked ${wsN(pulled.length, 'change')} that need it`, { icon: 'merge' }); wsLog(`Also unticked ${pulled.length} that need “${C3M.short(c.title, 50)}”`); }
  }
  mgRefreshTicks();
}
function mgSetMany(list, on) { for (const c of list) if (mgSel().has(c.id) !== on) mgToggle(c, on); mgRefreshTicks(); }
function mgRefreshTicks() {
  const root = $('#wsw .mgview'); if (!root || !MG.cur) return;
  const s = mgSel();
  root.querySelectorAll('.mgc').forEach(row => { const on = s.has(row.dataset.id); row.classList.toggle('sel', on); row.querySelector('.mgck').checked = on; });
  root.querySelectorAll('.mggroup').forEach(g => {
    const list = MG.cur.changes.filter(c => c.file === g.dataset.file && mgVisible(c)), n = list.filter(c => s.has(c.id)).length, cb = g.querySelector('.mggh .mgck');
    cb.checked = n > 0 && n === list.length; cb.indeterminate = n > 0 && n < list.length;
  });
  const picked = MG.cur.changes.filter(c => s.has(c.id)), files = new Set(picked.map(c => c.file));
  const sum = root.querySelector('.mgsum'), btn = root.querySelector('.mgbtn');
  if (sum) sum.textContent = picked.length ? `${wsN(picked.length, 'change')} ticked · ${wsN(files.size, 'file')}` : 'Nothing ticked yet';
  if (btn) { btn.disabled = !!WS.busy || !picked.length; btn.lastChild.textContent = picked.length ? `Merge ${picked.length} into LIVE` : 'Merge into LIVE'; }
  const iss = root.querySelector('.mgissues'); if (iss) fill(iss, );
}
/* details: the C3 Merge views, drawn with our pieces */
const mgPane = (title, content) => h('div', { class: 'mgpane' }, h('div', { class: 'mgph' }, title), h('div', { class: 'mgpb' }, content));
function mgCode(v, max = 400) { const text = typeof v === 'string' ? v : C3M.elideData(v), lines = text.split('\n'); return h('pre', { class: 'mgcode' }, lines.length > max ? lines.slice(0, max).join('\n') + `\n… ${lines.length - max} more lines` : text); }
function mgDiff(aText, bText) {
  const rows = C3M.lineDiff(aText.split('\n'), bText.split('\n'));
  const near = rows.map((r, i) => r[0] !== ' ' || rows.slice(Math.max(0, i - 3), i + 4).some(x => x[0] !== ' '));
  const box = h('div', { class: 'mgdiff' }); let skipped = false;
  rows.forEach((r, i) => {
    if (!near[i]) { if (!skipped) box.append(h('div', { class: 'mgdl gap' }, '  ⋯')); skipped = true; return; }
    skipped = false; box.append(h('div', { class: 'mgdl ' + (r[0] === '+' ? 'add' : r[0] === '-' ? 'del' : '') }, `${r[0]} ${r[1]}`));
  });
  return box;
}
function mgTree(node, prop) {
  const wrap = h('div', { class: 'mgtree' });
  const draw = (n, p, parent) => {
    if (!C3M.isObj(n)) return parent.append(h('div', { class: 'mgcode' }, C3M.short(n, 300)));
    if (p === 'conditions' || p === 'actions') return parent.append(h('div', { class: p === 'conditions' ? 'mgevc' : 'mgeva' }, C3M.ace(n, true)));
    if (!n.eventType) return parent.append(mgCode(n));
    if (n.eventType === 'comment') return parent.append(h('div', { class: 'mgevcm' }, n.text));
    if (n.eventType === 'variable') return parent.append(h('div', { class: 'mgevv' }, `${n.isConstant ? 'Constant' : 'Variable'} `, h('b', null, n.name), ` = ${n.initialValue}${n.comment ? '  — ' + n.comment : ''}`));
    const ev = h('div', { class: 'mgev' + (n.disabled ? ' off' : '') });
    if (n.eventType === 'function-block' || n.eventType === 'group') ev.append(h('div', { class: 'mgevt' + (n.eventType === 'function-block' ? ' fn' : '') }, C3M.eventTitle(n)));
    const cs = h('div', { class: 'mgevcs' }), as = h('div', { class: 'mgevas' });
    (n.conditions || []).forEach(x => cs.append(h('div', { class: 'mgevc' }, C3M.ace(x, true))));
    if (!(n.conditions || []).length && n.eventType === 'block') cs.append(h('div', { class: 'wsmuted' }, '(no conditions)'));
    (n.actions || []).forEach(x => as.append(h('div', { class: 'mgeva' }, C3M.ace(x, true))));
    if (cs.childElementCount || as.childElementCount) ev.append(h('div', { class: 'mgevrow' }, cs, as));
    (n.children || []).forEach(ch => draw(ch, 'children', ev));
    parent.append(ev);
  };
  draw(node, prop, wrap);
  return wrap;
}
function mgPreview(v, prop, file) {
  if (file.startsWith('eventSheets/') && C3M.isObj(v) && (v.eventType || prop === 'conditions' || prop === 'actions')) return mgTree(v, prop);
  if (file.startsWith('eventSheets/') && C3M.isObj(v) && Array.isArray(v.events)) { const w = h('div'); v.events.forEach(e => w.append(mgTree(e, 'events'))); return w; }
  return mgCode(v);
}
function mgDetails(c, box) {
  const { Lfiles, Mfiles, cmp } = MG.cur;
  const text = files => (files.has(c.file) ? C3M.utf8.decode(files.get(c.file)) : '');
  if (c.scope === 'file') {
    if (C3M.isImagePath(c.file)) {
      return box.append(h('div', { class: 'mgimgs' }, ...[['LIVE', Lfiles], ['MODIFIED', Mfiles]].filter(([, f]) => f.has(c.file)).map(([label, f]) =>
        h('figure', null, h('img', { src: URL.createObjectURL(new Blob([f.get(c.file)])) }), h('figcaption', null, `${label} · ${(f.get(c.file).length / 1024).toFixed(1)} KB`)))));
    }
    if (c.kind === 'changed' && (C3M.isTextPath(c.file) || C3M.isJsonPath(c.file))) return box.append(mgPane('Differences (− LIVE, + MODIFIED)', mgDiff(text(Lfiles), text(Mfiles))));
    if (c.kind === 'changed') return box.append(h('div', { class: 'wsmuted' }, `Binary file differs: ${Lfiles.get(c.file).length} → ${Mfiles.get(c.file).length} bytes`));
    const parsed = (c.kind === 'added' ? cmp.parsedM : cmp.parsedL).get(c.file), files = c.kind === 'added' ? Mfiles : Lfiles;
    box.append(mgPane(c.kind === 'added' ? 'New in MODIFIED' : 'Only in LIVE', parsed !== undefined ? mgPreview(parsed, null, c.file) : C3M.isTextPath(c.file) ? mgCode(text(files)) : h('div', { class: 'wsmuted' }, `${files.get(c.file).length} bytes`)));
    if (c.tree) box.append(h('div', { class: 'wsmuted' }, `Also ${c.kind === 'added' ? 'added to' : 'removed from'} the Project panel (${C3M.TREE_LABEL[c.tree]}).`));
    return;
  }
  if (c.scope === 'tree') { const lines = t => C3M.treeEntries(t).map(e => [...e.path, e.name].join(' / ')).join('\n'); return box.append(mgPane('Project panel order (− LIVE, + MODIFIED)', mgDiff(lines(c.lNode), lines(c.mNode)))); }
  if (c.kind === 'changed') {
    const a = c.scope === 'node' ? c.ownL : c.lNode, b = c.scope === 'node' ? c.ownM : c.mNode;
    if (c.scope === 'node' && c.file.startsWith('eventSheets/') && (c.mNode.eventType || c.prop === 'conditions' || c.prop === 'actions'))
      box.append(h('div', { class: 'mgsplit' }, mgPane('LIVE now', mgPreview(C3M.shallow(c.lNode, c.keyed), c.prop, c.file)), mgPane('MODIFIED', mgPreview(C3M.shallow(c.mNode, c.keyed), c.prop, c.file))));
    return box.append(mgPane('Differences (− LIVE, + MODIFIED)', mgDiff(C3M.elideData(a), C3M.elideData(b))));
  }
  if (c.kind === 'moved') return box.append(mgPane('Moves this', mgPreview(c.mNode, c.prop, c.file)));
  if (c.twin) {
    const t = MG.cur.byId.get(c.twin), noIds = v => JSON.parse(JSON.stringify(v, (k, x) => (k === 'sid' ? undefined : x)));
    const [l, m] = c.kind === 'added' ? [t.lNode, c.mNode] : [c.lNode, t.mNode];
    box.append(mgPane('What changed (− LIVE, + MODIFIED)', mgDiff(C3M.elideData(noIds(l)), C3M.elideData(noIds(m)))));
  }
  box.append(mgPane(c.kind === 'added' ? 'Adds this to LIVE' : 'Deletes this from LIVE', mgPreview(c.kind === 'added' ? c.mNode : c.lNode, c.prop, c.file)));
  if (c.absorbs && c.absorbs.length) box.append(h('div', { class: 'wsmuted' }, `Also moves ${wsN(c.absorbs.length, 'existing item')} from elsewhere in LIVE into it.`));
}
function mgIssues(list) {
  const box = $('#wsw .mgissues'); if (!box) return;
  fill(box, h('b', null, 'Not merged — this would break the LIVE project:'), h('ul', null, ...list.slice(0, 12).map(x => h('li', null, x)), list.length > 12 ? h('li', null, `…and ${list.length - 12} more`) : null));
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  wsLog(`Merge blocked: ${list[0]}${list.length > 1 ? ` (+${list.length - 1} more)` : ''}`, 'bad');
}
async function mgMerge() {
  const pair = MG.cur; if (WS.busy || !pair) return;
  const picked = pair.changes.filter(c => mgSel().has(c.id)); if (!picked.length) return;
  let out, renumbered;
  try { ({ out, renumbered } = C3M.buildMerge(pair, picked)); } catch (e) { return mgIssues([e.message]); }
  const problems = C3M.newProblems(pair, out); if (problems.length) return mgIssues(problems);
  if (!out.size) return toast('Those changes are already in LIVE — nothing to write');
  if (!(await confirmBox(`Merge ${wsN(picked.length, 'change')} into LIVE?`, h('span', null, `Writes into LIVE/${pair.live.path}. Undo puts the files back until you close C3 Studio.`,
    h('ul', { class: 'wsul' }, ...[...out.keys()].map(p => h('li', null, h('small', null, out.get(p) ? (pair.Lfiles.has(p) ? 'update ' : 'create ') : 'delete '), p)))), 'Merge'))) return;
  if (!(await wsPerm(true))) return noAccess();
  const undo = { kind: 'files', dir: pair.live.handle, files: [] }; let ok = false;
  await wsJob('Merging', async step => {
    try {
      for (const [path, bytes] of out) {
        step('Writing ' + path);
        undo.files.push({ path, before: pair.Lfiles.get(path) || null });
        if (bytes) await C3M.writeFile(pair.live.handle, path, bytes); else await C3M.deleteFile(pair.live.handle, path);
      }
      ok = true;
    } catch (e) {
      wsLog(`Merge stopped: ${e.message}. Putting back what was written…`, 'bad'); toast('Merge stopped: ' + e.message, { err: true });
      for (const f of undo.files.reverse()) { try { f.before ? await C3M.writeFile(undo.dir, f.path, f.before) : await C3M.deleteFile(undo.dir, f.path); } catch { } }
    }
  });
  if (ok) {
    wsLog(`Merged ${wsN(picked.length, 'change')} into LIVE/${pair.live.path} (${wsN(out.size, 'file')}: ${[...out.keys()].join(', ')})`, 'ok');
    if (renumbered) wsLog(`Gave ${wsN(renumbered, 'copied item')} a new id because LIVE already used the old one.`);
    wsPushUndo(`Merged ${wsN(picked.length, 'change')} into ${pair.live.name}`, [undo]);
    mgSel().clear();
  }
  await wsJob('Comparing again', async () => { try { await C3M.comparePair(pair, MG.sel); } catch (e) { wsLog(e.message, 'bad'); } });
  const lv = WS.scan.live.find(l => l.handle === pair.live.handle); if (lv) await wsInfo(lv);
}

/* ---------- tab: activity ---------- */
function wsTabLog(main) {
  WS.logSeen = Date.now();
  main.append(hubHead('Activity', 'Everything Update Modified did in this visit, newest first.', WS.log.length ? h('button', { class: 'btn', onclick: () => { WS.log = []; wsRender(); } }, 'Clear') : null));
  if (!WS.log.length) return main.append(hubEmpty('log', 'Nothing yet', 'Copies, renames, unpacks, downloads and merges show up here.'));
  main.append(h('div', { class: 'wslog' }, ...WS.log.map(x => h('div', { class: 'wsl ' + x.kind }, h('span', { class: 'wsli' }, ic(x.kind === 'bad' ? 'alert' : x.kind === 'ok' ? 'check' : 'dot')),
    h('time', null, new Date(x.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })), h('span', null, x.msg)))));
}

/* ---------- commands ---------- */
{ const base = moreCommands; moreCommands = function () {
  return [...base(),
    { label: 'Project Dashboard (LIVE / MODIFIED)', icon: 'dashboard', group: 'Commands', run: wsShowDashboard },
    { label: 'Update Modified: copy, rename prefix, unpack, merge…', icon: 'merge', group: 'Commands', run: () => openWs() },
  ];
}; }
