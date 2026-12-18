/* =========================================================================================
   Projects: open and save a Construct 3 project as a folder, a single .c3p file, or a .zip.
   A .c3p is a zip of the project folder with project.c3proj at the root (Construct's own format);
   a .zip is the same thing with another extension (one that wraps everything in a folder is kept that way).
   Every file of the project is kept (images, sounds, scripts, uistate, timelines…) and written back
   byte for byte; only the event sheets and layouts you changed are re-serialised, tab-indented like Construct.
   ========================================================================================= */
ICONS.zip = '<path d="M6 3h9l4 4v14H6z"/><path d="M10 3v2h2v2h-2v2h2v2h-2v3h2"/>';
ICONS.file = '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>';
ICONS.upload = '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>';
ICONS.shield = '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>';

/* ---------- zip, with the browser's own deflate (no libraries) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
const pipeBytes = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
const inflateRaw = b => pipeBytes(b, new DecompressionStream('deflate-raw'));
const deflateRaw = b => pipeBytes(b, new CompressionStream('deflate-raw'));

/* read every file of a zip → Map(path → bytes), in archive order. Handles zip64 and Windows "\" paths. */
async function readZip(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let e = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('This is not a .c3p or .zip file');
  let count = dv.getUint16(e + 10, true), cd = dv.getUint32(e + 16, true);
  if ((count === 0xFFFF || cd === 0xFFFFFFFF) && e >= 20 && dv.getUint32(e - 20, true) === 0x07064b50) {
    const z = Number(dv.getBigUint64(e - 12, true)); count = Number(dv.getBigUint64(z + 32, true)); cd = Number(dv.getBigUint64(z + 48, true));
  }
  const dec = new TextDecoder(); const list = []; let p = cd;
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('The zip is damaged (bad directory)');
    const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true);
    let csize = dv.getUint32(p + 20, true), size = dv.getUint32(p + 24, true), off = dv.getUint32(p + 42, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl)).replace(/\\/g, '/');
    for (let x = p + 46 + nl, xe = x + xl; x + 4 <= xe;) { // zip64 extra: the fields that read 0xFFFFFFFF, in this order
      const id = dv.getUint16(x, true), len = dv.getUint16(x + 2, true);
      if (id === 1) { let q = x + 4; if (size === 0xFFFFFFFF) { size = Number(dv.getBigUint64(q, true)); q += 8; } if (csize === 0xFFFFFFFF) { csize = Number(dv.getBigUint64(q, true)); q += 8; } if (off === 0xFFFFFFFF) off = Number(dv.getBigUint64(q, true)); }
      x += 4 + len;
    }
    p += 46 + nl + xl + cl;
    if (name.endsWith('/') || /^__MACOSX\//.test(name) || /(^|\/)\.DS_Store$/.test(name)) continue;
    if (flags & 1) throw new Error('The zip is password-protected');
    if (method !== 0 && method !== 8) throw new Error(`“${name}” uses a compression this browser can’t read (method ${method})`);
    const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
    list.push({ name, method, data: u8.subarray(start, start + csize) });
  }
  const out = await Promise.all(list.map(async f => [f.name, f.method === 8 ? await inflateRaw(f.data) : f.data.slice()]));
  return new Map(out);
}
/* write a zip: text files deflated, images / sounds / video stored (they are compressed already) */
const STORE_RE = /\.(png|jpe?g|webp|gif|avif|ogg|opus|m4a|mp3|aac|webm|mp4|woff2?|zip|c3p|glb)$/i;
async function writeZip(entries) {
  const enc = new TextEncoder(); const parts = [], cdir = []; let off = 0;
  const d = new Date(); const dt = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dd = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  if (entries.length > 0xFFFF) throw new Error('Too many files for a zip');
  for (const [name, data] of entries) {
    const nb = enc.encode(name), crc = crc32(data);
    let method = 0, body = data;
    if (!STORE_RE.test(name) && data.length > 100) { const c = await deflateRaw(data); if (c.length < data.length) { method = 8; body = c; } }
    if (off + body.length > 0xFFFFFFF0) throw new Error('The project is bigger than 4 GB, too big for a zip');
    const L = new DataView(new ArrayBuffer(30));
    L.setUint32(0, 0x04034b50, true); L.setUint16(4, 20, true); L.setUint16(6, 0x0800, true); L.setUint16(8, method, true); L.setUint16(10, dt, true); L.setUint16(12, dd, true);
    L.setUint32(14, crc, true); L.setUint32(18, body.length, true); L.setUint32(22, data.length, true); L.setUint16(26, nb.length, true);
    parts.push(L, nb, body);
    const C = new DataView(new ArrayBuffer(46));
    C.setUint32(0, 0x02014b50, true); C.setUint16(4, (3 << 8) | 20, true); C.setUint16(6, 20, true); C.setUint16(8, 0x0800, true); C.setUint16(10, method, true); C.setUint16(12, dt, true); C.setUint16(14, dd, true);
    C.setUint32(16, crc, true); C.setUint32(20, body.length, true); C.setUint32(24, data.length, true); C.setUint16(28, nb.length, true); C.setUint32(38, (0o100644 << 16) >>> 0, true); C.setUint32(42, off, true);
    cdir.push(C, nb);
    off += 30 + nb.length + body.length;
  }
  const size = cdir.reduce((n, x) => n + x.byteLength, 0);
  const E = new DataView(new ArrayBuffer(22));
  E.setUint32(0, 0x06054b50, true); E.setUint16(8, entries.length, true); E.setUint16(10, entries.length, true); E.setUint32(12, size, true); E.setUint32(16, off, true);
  return new Blob([...parts, ...cdir, E], { type: 'application/zip' });
}

/* ---------- the project's files: path → bytes | File | file handle | URL ---------- */
async function fileBytes(src) {
  if (src instanceof Uint8Array) return src;
  if (typeof src === 'string') { const r = await fetch(src); if (!r.ok) throw new Error(src + ' → ' + r.status); return new Uint8Array(await r.arrayBuffer()); }
  const f = src.getFile ? await src.getFile() : src;
  return new Uint8Array(await f.arrayBuffer());
}
const isProjJson = p => /^(eventSheets|objectTypes|families|layouts)\/[^/]+\.json$/.test(p) && !p.endsWith('.uistate.json');
function rebase(map) { // the files under the folder that holds project.c3proj, with that folder taken off
  const roots = [...map.keys()].filter(p => /(^|\/)project\.c3proj$/.test(p)).sort((a, b) => a.length - b.length);
  if (!roots.length) throw new Error('No project.c3proj inside. Pick a Construct 3 project: its folder, a .c3p file, or a .zip of the folder.');
  const wrap = roots[0].slice(0, -'project.c3proj'.length);
  const out = new Map(); for (const [p, v] of map) if (p.startsWith(wrap)) out.set(p.slice(wrap.length), v);
  return { files: out, wrap };
}
async function projectFrom(files, src) {
  const dec = new TextDecoder(); const texts = {};
  await Promise.all([...files].filter(([p]) => isProjJson(p)).map(async ([p, s]) => { texts[p] = dec.decode(await fileBytes(s)); }));
  let c3proj; try { c3proj = JSON.parse(dec.decode(await fileBytes(files.get('project.c3proj')))); } catch { throw new Error('project.c3proj is not valid JSON'); }
  const P = buildProject(c3proj, texts, src); P.files = files;
  P.dir = src.kind === 'dir' ? src.dir : null; P.mode = canSaveInPlace(P) ? 'fs' : 'ro';
  return P;
}
const canSaveInPlace = P => P.src.kind === 'dir' || (P.src.kind === 'file' && !!P.src.handle && !!P.src.handle.createWritable);
const fmtLabel = P => ({ folder: 'Folder', c3p: '.c3p', zip: '.zip' }[P.src.fmt] || '');
const srcName = P => P.src.fileName || (P.src.dir && P.src.dir.name) || P.name;

async function walkDir(dir, pre = '', out = new Map()) {
  for await (const [n, hd] of dir.entries()) {
    if (n === '.DS_Store' || n === '.git') continue;
    if (hd.kind === 'file') out.set(pre + n, hd); else await walkDir(hd, pre + n + '/', out);
  }
  return out;
}
async function loadFromDir(dir) {
  let all; try { await dir.getFileHandle('project.c3proj'); all = await walkDir(dir); }
  catch { throw new Error(`No project.c3proj in “${dir.name}”. Pick the Construct 3 project folder (the one with eventSheets/ inside), or open its .c3p file.`); }
  return projectFrom(all, { kind: 'dir', fmt: 'folder', dir });
}
async function loadFromFileList(list) { // <input webkitdirectory> or a dropped folder in browsers without file handles
  const m = new Map(); for (const f of list) m.set(f._rel || f.webkitRelativePath || f.name, f);
  const { files } = rebase(m);
  return projectFrom(files, { kind: 'list', fmt: 'folder', fileName: (list[0] && (list[0]._rel || list[0].webkitRelativePath || '').split('/')[0]) || '' });
}
async function loadFromZipFile(file, handle) {
  const fmt = /\.zip$/i.test(file.name) ? 'zip' : 'c3p';
  const { files, wrap } = rebase(await readZip(await file.arrayBuffer()));
  return projectFrom(files, { kind: handle ? 'file' : 'upload', fmt, handle, fileName: file.name, wrap, lastModified: file.lastModified });
}
async function loadFromUrl(base) { // testing: a served project folder (only the files project.c3proj lists)
  base = base.replace(/\/?$/, '/');
  const r = await fetch(base + 'project.c3proj'); if (!r.ok) throw new Error('project.c3proj → ' + r.status);
  const c3proj = JSON.parse(await r.text()); const files = new Map([['project.c3proj', base + 'project.c3proj']]);
  for (const sub of ['eventSheets', 'objectTypes', 'families', 'layouts']) for (const n of flatItems(c3proj[sub])) files.set(`${sub}/${n}.json`, base + `${sub}/${encodeURIComponent(n)}.json`);
  const ok = new Map(); await Promise.all([...files].map(async ([p, u]) => { try { ok.set(p, await fileBytes(u)); } catch { } }));
  return projectFrom(new Map([...files.keys()].filter(p => ok.has(p)).map(p => [p, ok.get(p)])), { kind: 'url', fmt: 'folder', url: base, partial: true });
}

/* ---------- opening ---------- */
const C3P_TYPES = [{ description: 'Construct 3 project', accept: { 'application/zip': ['.c3p', '.zip'] } }];
async function askPerm(hd, mode = 'readwrite') {
  try { if ((await hd.queryPermission({ mode })) === 'granted') return true; return (await hd.requestPermission({ mode })) === 'granted'; } catch { return false; }
}
async function leaveOk() { return !S.proj || !dirtyFiles().length || await confirmBox('Open another project?', `“${S.proj.name}” has unsaved changes. They are lost if you open another project (a backup stays until you open this one again).`, 'Open anyway'); }
async function openBusy(label, job) {
  const b = h('div', { id: 'busy' }, h('div', { class: 'busybox' }, h('span', { class: 'spin' }), h('span', null, label)));
  document.body.append(b);
  try { const P = await job(); b.remove(); openProject(P); return true; }
  catch (e) { b.remove(); if (e.name !== 'AbortError') toast(e.message, { err: true }); return false; }
}
function fileInputs() { // browsers without file pickers: plain <input type=file>, made once
  let folder = $('#folderInput'), c3p = $('#c3pInput');
  if (!folder) {
    folder = h('input', { type: 'file', id: 'folderInput', webkitdirectory: '', multiple: '', class: 'hide', onchange: () => { const l = [...folder.files]; folder.value = ''; if (l.length) openBusy('Opening…', () => loadFromFileList(l)); } });
    c3p = h('input', { type: 'file', id: 'c3pInput', accept: '.c3p,.zip', class: 'hide', onchange: () => { const f = c3p.files[0]; c3p.value = ''; if (f) openBusy('Opening ' + f.name + '…', () => loadFromZipFile(f, null)); } });
    document.body.append(folder, c3p);
  }
  return { folder, c3p };
}
async function pickFolder() {
  if (!(await leaveOk())) return;
  if (!window.showDirectoryPicker) return fileInputs().folder.click();
  let dir; try { dir = await window.showDirectoryPicker({ id: 'c3studio', mode: 'readwrite' }); } catch (e) { if (e.name !== 'AbortError') toast(e.message, { err: true }); return; }
  openBusy('Opening ' + dir.name + '…', () => loadFromDir(dir));
}
async function pickFile() {
  if (!(await leaveOk())) return;
  if (!window.showOpenFilePicker) return fileInputs().c3p.click();
  let hd; try { [hd] = await window.showOpenFilePicker({ id: 'c3studio-file', types: C3P_TYPES, multiple: false }); } catch (e) { if (e.name !== 'AbortError') toast(e.message, { err: true }); return; }
  openBusy('Opening ' + hd.name + '…', async () => loadFromZipFile(await hd.getFile(), hd));
}
function openMenu(anchor) {
  menu(anchor, [
    { label: 'Open project folder…', icon: 'folder', desc: 'The folder with project.c3proj inside', onClick: pickFolder },
    { label: 'Open .c3p or .zip…', icon: 'zip', hint: MOD + 'O', desc: 'Construct’s single-file project, or a zip of the folder', onClick: pickFile },
    ...recentItems(),
  ].filter(Boolean), { width: 330 });
}
function recentItems() {
  const rs = (S.recents || []).slice(0, 6);
  return rs.length ? [...rs.map(r => ({ group: 'Recent', label: r.name, icon: r.kind === 'file' ? 'zip' : 'folder', desc: `${r.fileName || 'Folder'} · ${ago(r.t)}`, onClick: () => openRecent(r) }))] : [];
}
/* drop a folder, a .c3p or a .zip anywhere on the page */
async function dropOpen(dt) {
  const item = [...dt.items].find(i => i.kind === 'file');
  if (!item) return;
  if (!(await leaveOk())) return;
  try {
    if (item.getAsFileSystemHandle) {
      const hd = await item.getAsFileSystemHandle();
      if (hd && hd.kind === 'directory' && typeof wsDroppedRoot === 'function' && await wsDroppedRoot(hd)) return; // a LIVE / MODIFIED folder: it becomes the Project Dashboard
      if (hd && hd.kind === 'directory') { if (!(await askPerm(hd))) return toast('Permission was not given', { err: true }); return openBusy('Opening ' + hd.name + '…', () => loadFromDir(hd)); }
      if (hd && /\.(c3p|zip)$/i.test(hd.name)) return openBusy('Opening ' + hd.name + '…', async () => loadFromZipFile(await hd.getFile(), hd));
    }
    const entry = item.webkitGetAsEntry && item.webkitGetAsEntry();
    if (entry && entry.isDirectory) return openBusy('Opening ' + entry.name + '…', async () => loadFromFileList(await entryFiles(entry)));
    const f = dt.files[0];
    if (f && /\.(c3p|zip)$/i.test(f.name)) return openBusy('Opening ' + f.name + '…', () => loadFromZipFile(f, null));
    toast('Drop a project folder, a .c3p or a .zip', { err: true });
  } catch (e) { toast(e.message, { err: true }); }
}
async function entryFiles(root) { // a dropped folder, read through the old entries API (Safari / Firefox)
  const out = [];
  const walk = async (e, path) => {
    if (e.isFile) { const f = await new Promise((res, rej) => e.file(res, rej)); f._rel = path + e.name; out.push(f); return; }
    const rd = e.createReader(); let batch;
    do { batch = await new Promise((res, rej) => rd.readEntries(res, rej)); for (const x of batch) await walk(x, path + e.name + '/'); } while (batch.length);
  };
  await walk(root, ''); return out;
}
let dragDepth = 0;
const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
document.addEventListener('dragenter', e => { if (!hasFiles(e) || $('#lv')) return; dragDepth++; document.documentElement.classList.add('filedrag'); });
document.addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--dragDepth <= 0) { dragDepth = 0; document.documentElement.classList.remove('filedrag'); } });
document.addEventListener('dragover', e => { if (hasFiles(e) && !$('#lv')) e.preventDefault(); });
document.addEventListener('drop', e => {
  if (!hasFiles(e) || $('#lv')) return;
  e.preventDefault(); dragDepth = 0; document.documentElement.classList.remove('filedrag'); dropOpen(e.dataTransfer);
});

/* recent projects: folders and .c3p / .zip files (IndexedDB keeps their handles between visits) */
const idb = {
  db() { return new Promise((res, rej) => { const r = indexedDB.open('c3studio', 3); r.onupgradeneeded = () => { for (const s of ['recent', 'backup', 'kv']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async all(store = 'recent') { try { const db = await this.db(); return await new Promise(res => { const out = []; const c = db.transaction(store).objectStore(store).openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out.push({ key: cur.key, ...cur.value }); cur.continue(); } else res(out); }; c.onerror = () => res([]); }); } catch { return []; } },
  async get(k, store = 'recent') { try { const db = await this.db(); return await new Promise(res => { const q = db.transaction(store).objectStore(store).get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch { return null; } },
  async put(k, v, store = 'recent') { try { const db = await this.db(); await new Promise(res => { const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(v, k); t.oncomplete = t.onerror = res; }); } catch { } },
  async del(k, store = 'recent') { try { const db = await this.db(); db.transaction(store, 'readwrite').objectStore(store).delete(k); } catch { } },
};
async function loadRecents() { S.recents = (await idb.all()).filter(r => r.handle).sort((a, b) => b.t - a.t); return S.recents; }
function rememberRecent(P) {
  const hd = P.src.kind === 'dir' ? P.src.dir : P.src.kind === 'file' ? P.src.handle : null; if (!hd) return;
  const key = (P.src.kind === 'dir' ? 'dir:' : 'file:') + srcName(P);
  idb.put(key, { name: P.name, kind: P.src.kind === 'dir' ? 'dir' : 'file', fmt: P.src.fmt, fileName: P.src.kind === 'file' ? P.src.fileName : '', handle: hd, t: Date.now(), sheets: P.sheets.length }).then(loadRecents);
}
async function openRecent(r) {
  if (!(await leaveOk())) return;
  if (!(await askPerm(r.handle))) return toast('Permission was not given', { err: true });
  const ok = await openBusy('Opening ' + r.name + '…', async () => r.handle.kind === 'directory' ? loadFromDir(r.handle) : loadFromZipFile(await r.handle.getFile(), r.handle));
  if (!ok) toast('Could not open it — it may have been moved or deleted', { err: true, action: { label: 'Forget it', fn: () => { idb.del(r.key); loadRecents().then(() => !S.proj && renderWelcome()); } } });
}

/* ---------- saving ---------- */
function changedTexts(P) { // path → new text, for every sheet and layout with changes
  const out = new Map();
  for (const sh of P.sheets) if (isDirty(sh)) out.set('eventSheets/' + sh.file, serSheet(sh));
  for (const l of P.layouts || []) if (layDirty(l)) out.set('layouts/' + l.file, serLayout(l));
  if (typeof pjTexts === 'function') for (const [k, v] of pjTexts(P)) out.set(k, v); // new / changed object types, project.c3proj, images (null = delete)
  return out;
}
async function collectFiles(P, over = changedTexts(P)) { // every file, project.c3proj first
  const enc = new TextEncoder();
  const paths = [...P.files.keys()].filter(p => over.get(p) !== null); for (const k of over.keys()) if (!P.files.has(k) && over.get(k) !== null) paths.push(k);
  paths.sort((a, b) => (b === 'project.c3proj') - (a === 'project.c3proj'));
  return Promise.all(paths.map(async p => { const v = over.get(p); return [p, v == null ? await fileBytes(P.files.get(p)) : typeof v === 'string' ? enc.encode(v) : v]; }));
}
async function buildArchive(P, fmt, over) {
  const files = await collectFiles(P, over);
  const wrap = fmt === 'zip' && P.src.fmt === 'zip' ? P.src.wrap || '' : '';
  return writeZip(files.map(([p, b]) => [wrap + p, b]));
}
function markSaved(over) { // the files now match what is in memory
  const P = S.proj; const enc = new TextEncoder();
  for (const sh of P.sheets) { const k = 'eventSheets/' + sh.file; if (over.has(k)) { sh.orig = sh.base = over.get(k); P.files.set(k, enc.encode(sh.base)); } }
  for (const l of P.layouts || []) { const k = 'layouts/' + l.file; if (over.has(k)) { l.orig = over.get(k); l.saved = new Map(); l.restored = false; P.files.set(k, enc.encode(l.orig)); } }
  if (typeof pjSaved === 'function') pjSaved(P, over);
  S.histSaved = S.undo.length ? S.undo[S.undo.length - 1].id : 0; P.savedAt = Date.now();
  clearBackup(); changed(false);
}
const filesWord = n => `${n} file${n === 1 ? '' : 's'}`;
async function save() {
  if (document.activeElement && document.activeElement.classList.contains('ed')) document.activeElement.blur();
  const P = S.proj; const over = changedTexts(P);
  if (!over.size) return toast('Everything is saved', { icon: 'check' });
  if (P.src.kind === 'dir') return saveToDir(P, over);
  if (P.src.kind === 'file' && P.src.handle && P.src.handle.createWritable) return saveToHandle(P, over, P.src.handle, P.src.fmt);
  return saveAsDialog(true);
}
async function saveToDir(P, over) {
  try {
    if (!(await askPerm(P.src.dir))) return toast('Write permission was not given', { err: true });
    const conflicts = []; // did Construct (or anything) write these files since we read them?
    for (const [p] of over) {
      const item = p.startsWith('layouts/') ? P.layouts.find(l => 'layouts/' + l.file === p) : P.sheets.find(s => 'eventSheets/' + s.file === p);
      try { const disk = await (await (await dirOf(P.src.dir, p)).getFileHandle(p.split('/').pop())).getFile(); if (item && (await disk.text()) !== item.orig) conflicts.push(item.name); } catch { }
    }
    if (conflicts.length && !(await confirmBox('Changed on disk', `${conflicts.join(', ')} changed on disk after you opened it (maybe Construct saved). Save anyway and replace it?`, 'Replace'))) return;
    for (const [p, text] of over) { if (text === null) { try { await (await dirOf(P.src.dir, p)).removeEntry(p.split('/').pop()); } catch { } } else await writeFile(P.src.dir, p, text); }
    markSaved(over);
    toast(`Saved ${filesWord(over.size)} to ${P.src.dir.name}`, { icon: 'check', celebrate: true });
  } catch (e) { toast('Save failed: ' + e.message, { err: true }); }
}
async function saveToHandle(P, over, hd, fmt) {
  try {
    if (!(await askPerm(hd))) return toast('Write permission was not given', { err: true });
    if (P.src.handle === hd && P.src.lastModified) { const f = await hd.getFile(); if (f.lastModified !== P.src.lastModified && !(await confirmBox('Changed on disk', `${hd.name} changed after you opened it (maybe Construct saved it). Replace it with this version?`, 'Replace'))) return; }
    const blob = await buildArchive(P, fmt, over);
    const w = await hd.createWritable(); await w.write(blob); await w.close();
    P.src = { ...P.src, kind: 'file', handle: hd, fmt, fileName: hd.name, lastModified: (await hd.getFile()).lastModified };
    if (fmt !== 'zip') P.src.wrap = '';
    P.mode = 'fs'; markSaved(over); rememberRecent(P);
    toast(`Saved ${hd.name} · ${(blob.size / 1048576).toFixed(1)} MB`, { icon: 'check', celebrate: true });
  } catch (e) { toast('Save failed: ' + e.message, { err: true }); }
}
async function dirOf(root, path) { let d = root; const parts = path.split('/'); parts.pop(); for (const s of parts) d = await d.getDirectoryHandle(s, { create: true }); return d; }
async function writeFile(root, path, data) { const w = await (await (await dirOf(root, path)).getFileHandle(path.split('/').pop(), { create: true })).createWritable(); await w.write(data); await w.close(); }
const safeName = s => String(s || 'project').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'project';
function download(blob, name) { const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }

/* Save As: a project folder, a .c3p or a .zip. Afterwards ⌘S saves there, like Save As anywhere else. */
async function saveAs(fmt) {
  const P = S.proj; const over = changedTexts(P);
  if (P.src.partial && !(await confirmBox('Some files are missing', 'This project was opened from a web address, so only the files project.c3proj lists are here (no images or sounds). Save anyway?', 'Save'))) return;
  if (fmt === 'folder') {
    if (!window.showDirectoryPicker) return toast('Saving to a folder needs Chrome or Edge. Save a .c3p or .zip instead.', { err: true });
    let dir; try { dir = await window.showDirectoryPicker({ id: 'c3studio-save', mode: 'readwrite' }); } catch (e) { if (e.name !== 'AbortError') toast(e.message, { err: true }); return; }
    try {
      let target = dir, names = [];
      for await (const [n] of dir.entries()) if (n !== '.DS_Store') names.push(n);
      if (names.includes('project.c3proj')) { if (!(await confirmBox('Replace the project there?', `“${dir.name}” already holds a Construct project. Its files are replaced with this project’s.`, 'Replace'))) return; }
      else if (names.length) target = await dir.getDirectoryHandle(safeName(P.name), { create: true });
      const files = await collectFiles(P, over);
      const b = h('div', { id: 'busy' }, h('div', { class: 'busybox' }, h('span', { class: 'spin' }), h('span', null, `Writing ${files.length} files…`))); document.body.append(b);
      try { for (const [p, bytes] of files) await writeFile(target, p, bytes); } finally { b.remove(); }
      P.src = { kind: 'dir', fmt: 'folder', dir: target }; P.dir = target; P.mode = 'fs';
      P.files = await walkDir(target); markSaved(over); rememberRecent(P);
      toast(`Saved as the folder “${target.name}” — ${MOD}S now saves there`, { icon: 'check', celebrate: true });
    } catch (e) { toast('Save failed: ' + e.message, { err: true }); }
    return;
  }
  const ext = fmt === 'zip' ? '.zip' : '.c3p'; const name = safeName(P.name) + ext;
  if (window.showSaveFilePicker) {
    let hd; try { hd = await window.showSaveFilePicker({ id: 'c3studio-save', suggestedName: name, types: [{ description: fmt === 'zip' ? 'Zip archive' : 'Construct 3 project', accept: { 'application/zip': [ext] } }] }); }
    catch (e) { if (e.name !== 'AbortError') toast(e.message, { err: true }); return; }
    P.src.lastModified = 0; return saveToHandle(P, over, hd, fmt);
  }
  try { const blob = await buildArchive(P, fmt, over); download(blob, name); markSaved(over); toast(`Downloaded ${name}`, { icon: 'download' }); }
  catch (e) { toast('Save failed: ' + e.message, { err: true }); }
}
function downloadChanged() {
  const over = changedTexts(S.proj); if (!over.size) return toast('Nothing has changed');
  for (const [p, text] of over) if (text !== null) download(new Blob([text], { type: typeof text === 'string' ? 'application/json' : 'image/png' }), p.split('/').pop());
  toast(`Downloaded ${filesWord(over.size)} — copy them into the project’s eventSheets/ and layouts/ folders`, { icon: 'download' });
}
function saveAsDialog(fromSave) {
  const P = S.proj; const n = changedTexts(P).size; let m;
  const close = () => m.remove();
  const card = (fmt, icon, title, desc, ok = true) => h('button', { class: 'sacard', disabled: !ok, onclick: () => { close(); saveAs(fmt); } }, h('span', { class: 'saic' }, ic(icon)), h('span', { class: 'satx' }, h('b', null, title), h('small', null, desc)), ic('right'));
  m = h('div', { id: 'modal', onclick: e => { if (e.target === m) close(); } },
    h('div', { class: 'mbox sabox' },
      h('h3', null, fromSave ? 'Save the project' : 'Save as'),
      h('p', { class: 'sub' }, fromSave ? `This project was opened read-only (${fmtLabel(P) || 'folder'}), so pick where to save it. ${MOD}S saves there afterwards.` : 'All three open in Construct 3. Every file of the project is kept.'),
      card('c3p', 'file', 'Single file (.c3p)', 'Construct’s own project file. Open it with File → Open in Construct.'),
      card('folder', 'folder', 'Project folder', window.showDirectoryPicker ? 'Construct opens it with Open → Folder. Best for Git and for diffs.' : 'Needs Chrome or Edge.', !!window.showDirectoryPicker),
      card('zip', 'zip', 'Zip archive (.zip)', 'The same as a .c3p with a .zip name: unzip it to get the project folder. Easy to send.'),
      n ? h('button', { class: 'salink', onclick: () => { close(); downloadChanged(); } }, ic('download'), `Or download only the ${filesWord(n)} that changed`) : null,
      h('div', { class: 'row', style: { marginTop: '14px', justifyContent: 'flex-end' } }, h('button', { class: 'btn ghost', onclick: close }, 'Cancel'))));
  m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.body.append(m); m.querySelector('.sacard').focus();
}

/* ---------- backups: unsaved edits survive a closed tab or a crash ---------- */
const backupKey = P => P.name + '|' + srcName(P);
let backupTimer = 0;
function scheduleBackup() {
  if (!S.proj || localStorage.getItem('c3s.backup') === 'off') return;
  clearTimeout(backupTimer);
  backupTimer = setTimeout(() => {
    const P = S.proj; if (!P) return; const over = changedTexts(P);
    if (!over.size) return clearBackup();
    idb.put(backupKey(P), { t: Date.now(), name: P.name, files: Object.fromEntries(over) }, 'backup');
  }, 1500);
}
function clearBackup() { clearTimeout(backupTimer); if (S.proj) idb.del(backupKey(S.proj), 'backup'); }
async function offerRestore(P) {
  const b = await idb.get(backupKey(P), 'backup'); if (!b || !b.files || S.proj !== P) return;
  const items = Object.entries(b.files).filter(([p, text]) => {
    const sh = p.startsWith('eventSheets/') && P.sheets.find(s => 'eventSheets/' + s.file === p);
    const l = p.startsWith('layouts/') && (P.layouts || []).find(x => 'layouts/' + x.file === p);
    return (sh && text !== sh.base) || (l && text !== l.orig);
  });
  if (!items.length) return clearBackup();
  const names = items.map(([p]) => p.split('/').pop().replace(/\.json$/, ''));
  if (!(await confirmBox('Restore unsaved changes?', `C3 Studio kept a backup of changes you had not saved, from ${ago(b.t)}: ${names.join(', ')}. Restore them? (If not, the backup is deleted.)`, 'Restore'))) return clearBackup();
  const sheetsHit = items.filter(([p]) => p.startsWith('eventSheets/'));
  mutate(() => {
    for (const [p, text] of items) {
      try {
        const data = JSON.parse(text);
        if (p.startsWith('eventSheets/')) P.sheets.find(s => 'eventSheets/' + s.file === p).data = data;
        else { const l = P.layouts.find(x => 'layouts/' + x.file === p); l.data = data; l.restored = true; l.prev = null; l.saved = null; lvPrep(l); }
      } catch { }
    }
  }, { sheets: [...new Set([S.cur.name, ...sheetsHit.map(([p]) => P.sheets.find(s => 'eventSheets/' + s.file === p).name)])], label: 'Restored unsaved changes' });
  toast(`Restored ${filesWord(items.length)} — save to keep them`, { icon: 'check' });
}

/* ---------- welcome ---------- */
async function renderWelcome() {
  const w = $('#welcome'); w.classList.remove('hide'); w.innerHTML = '';
  document.title = 'C3 Studio';
  const rs = (await loadRecents()).slice(0, 8);
  const recent = h('div', { class: 'wrecent' });
  if (rs.length) {
    recent.append(h('div', { class: 'wh' }, 'Recent'));
    for (const r of rs) recent.append(h('div', { class: 'wr', role: 'button', tabindex: '0', onclick: e => { if (!e.target.closest('.wrx')) openRecent(r); }, onkeydown: e => { if (e.key === 'Enter') openRecent(r); } },
      h('span', { class: 'wric ' + (r.kind === 'file' ? 'f' : 'd') }, ic(r.kind === 'file' ? 'zip' : 'folder')),
      h('span', { class: 'wrt' }, h('b', null, r.name), h('small', null, `${r.fileName || 'Project folder'} · ${r.sheets || '?'} sheets · ${ago(r.t)}`)),
      h('button', { class: 'wrx', title: 'Remove from this list', onclick: async () => { await idb.del(r.key); renderWelcome(); } }, ic('x'))));
  } else recent.append(h('div', { class: 'wempty' }, ic('clock'), h('span', null, 'Projects you open show up here, so they are one click away next time.')));
  const fsOk = !!window.showDirectoryPicker;
  w.append(h('div', { class: 'wshell' },
    h('div', { class: 'wleft' },
      h('div', { class: 'wbrand' }, h('span', { class: 'logo' }, ic('logo')), h('span', null, h('b', null, 'C3 Studio'), h('small', null, 'for Construct 3 projects'))),
      h('h1', null, 'Event sheets you can ', h('em', null, 'read'), '.'),
      h('p', { class: 'lede' }, 'Open a Construct 3 project and edit its logic like code: WHEN / IF / ELSE blocks, every Unity op with its parameters, find & replace, a 2D / 3D layout view — and save it back for Construct.'),
      h('div', { class: 'wopen' },
        h('button', { class: 'wbig', onclick: pickFile }, h('span', { class: 'wbi' }, ic('file')), h('span', null, h('b', null, 'Open .c3p or .zip'), h('small', null, 'Construct’s single-file project')), h('kbd', null, MOD + 'O')),
        h('button', { class: 'wbig', onclick: pickFolder }, h('span', { class: 'wbi' }, ic('folder')), h('span', null, h('b', null, 'Open project folder'), h('small', null, 'The folder with project.c3proj')))),
      h('div', { class: 'wdrop' }, ic('upload'), h('span', null, h('b', null, 'Or drop it anywhere on this page'), h('small', null, 'A folder, a .c3p or a .zip'))),
      h('div', { class: 'wlayout' }, h('span', { class: 'wh' }, 'Layout'),
        ...[['unity', 'Unity', 'Hierarchy · Inspector · Project'], ['studio', 'Studio', 'Readable blocks + guide']].map(([id, label, d]) =>
          h('button', { class: 'wl' + (S.layout === id ? ' on' : ''), title: d, onclick: () => setLayout(id) }, ic(id === 'unity' ? 'layout' : 'sidebar'), h('span', null, h('b', null, label), h('small', null, d))))),
      h('p', { class: 'wnote' }, ic('shield'), fsOk ? 'Saves straight into your folder or .c3p. Unsaved edits are backed up in this browser until you save.' : 'This browser can’t write files in place: saving downloads a .c3p or .zip. Chrome or Edge save in place.')),
    h('div', { class: 'wright' }, recent,
      h('div', { class: 'wfeat' },
        ...[['bolt', 'Readable logic', 'WHEN, IF, ELSE and FUNCTION blocks, nested like real code.'], ['search', 'Find & replace', 'Ops, functions, variables and text across every sheet.'], ['cube', 'Layout View', 'Objects in 2D / 3D with C3-style properties.'], ['alert', 'Catches mistakes', 'Missing variables, functions, ops and targets.']]
          .map(([i, b, s]) => h('div', null, ic(i), h('span', null, h('b', null, b), h('small', null, s))))))));
}
