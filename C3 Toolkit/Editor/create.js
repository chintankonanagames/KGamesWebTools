/* =========================================================================================
   create.js — make things the way Construct does:
   · Insert New Object (any plugin, or a copy of an object type you already have)
   · place instances of any object type in Layout View (drag, double-click, right-click)
   · add any condition / action: pick the object, pick the condition or action, fill in its parameters
   Object types live in objectTypes/<Name>.json and in project.c3proj, so they get their own
   history steps (undo / redo) and Save writes those files too.
   ========================================================================================= */

Object.assign(ICONS, {
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8 8.5"/>',
  text: '<path d="M5 6.5V5h14v1.5M12 5v14M9 19h6"/>',
  braces: '<path d="M9 4H8a2 2 0 0 0-2 2v3.5L4.5 12 6 14.5V18a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v3.5l1.5 2.5-1.5 2.5V18a2 2 0 0 1-2 2h-1"/>',
  touch: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-.5a1.5 1.5 0 0 1 3 0v1m0 0a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.5a6 6 0 0 1-4.6-2.2L4.4 15.4A1.5 1.5 0 0 1 6.6 13.4L9 15.5"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7.5 14h9"/>',
  mouse: '<rect x="6.5" y="3" width="11" height="18" rx="5.5"/><path d="M12 7v3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.8 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.8-3.8-9S9.4 5.6 12 3z"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  listbox: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M7 8.5h10M7 12h10M7 15.5h6"/>',
  slider: '<path d="M4 12h16"/><circle cx="14" cy="12" r="2.6"/>',
  button: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M9 12h6"/>',
  input: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 9.5v5"/>',
  html: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
  window2: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 8.5h18M6 6.5h.01M8.5 6.5h.01"/>',
  storage: '<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15"/>',
  dict: '<path d="M6 4h10a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><path d="M6 18a2 2 0 0 1 2-2h10M10 8h4"/>',
  clone: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
  puzzle: '<path d="M10 4.5a2 2 0 0 1 4 0V6h3.5a1 1 0 0 1 1 1v3.5H17a2 2 0 0 0 0 4h1.5V18a1 1 0 0 1-1 1H14v-1.5a2 2 0 0 0-4 0V19H6.5a1 1 0 0 1-1-1v-3.5H7a2 2 0 0 0 0-4H5.5V7a1 1 0 0 1 1-1H10z"/>',
  wand: '<path d="M4 20l11-11M14 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1zM18.5 11.5l.6-1.2.6 1.2 1.2.6-1.2.6-.6 1.2-.6-1.2-1.2-.6z"/>',
  drop: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v2.5h16V17"/>',
});

/* ---------- the plugins Insert New Object offers ----------
   ok: 'verified'  — the file format was read from your own projects, byte for byte
       'format'    — Construct's format for that plugin; not in your projects yet, so open the project in Construct once to confirm
   unity: what C3Converter does with it. */
const scirra = (id, name) => ({ type: 'plugin', id, name, author: 'Scirra', bundled: false });
const C3P = [
  { id: 'kononabundleobject', name: 'Konona Bundle Object', short: 'Bundle object', cat: 'general', icon: 'cube', hue: 24, kind: 'world', ok: 'verified', unity: 'yes',
    desc: 'An object from your asset-bundle gallery. Pick the bundle and Unity builds that prefab in its place.',
    unityText: 'Becomes a level object built from the bundle named in Bundle URL.',
    addon: { type: 'plugin', id: 'kononabundleobject', name: 'Konona Bundle Object', author: 'KononaGames', bundled: false, version: '1.3.0', sdkVersion: 2 },
    props: () => ({ 'kg-cache-key': '', 'kg-bundle-url': '', 'kg-preview-url': '' }), size: [128, 128] },
  { id: 'Sprite', name: 'Sprite', short: 'Sprite', cat: 'general', icon: 'image', hue: 200, kind: 'world', ok: 'verified', unity: 'yes',
    desc: 'An animated image. C3 Studio draws a placeholder frame you can replace in Construct.',
    unityText: 'Built from the asset bundle with the same name as the object.',
    addon: scirra('Sprite', 'Sprite'),
    props: () => ({ 'initially-visible': true, 'initial-animation': 'Animation 1', 'initial-frame': 0, 'enable-collisions': true, 'live-preview': false }), size: [64, 64] },
  { id: 'Text', name: 'Text', short: 'Text', cat: 'general', icon: 'text', hue: 280, kind: 'world', ok: 'format', unity: 'yes',
    desc: 'Shows a line or a paragraph of text.', unityText: 'Becomes a Unity text object (no bundle).',
    addon: scirra('Text', 'Text'), props: () => ({ text: 'Text' }), size: [240, 40], effects: true },
  { id: 'Touch', name: 'Touch', short: 'Touch', cat: 'input', icon: 'touch', hue: 150, kind: 'single', ok: 'verified', unity: 'yes',
    desc: 'Taps and touches (and the mouse, when “Use mouse input” is on). One per project.', unityText: 'On touched object becomes OnClick / OnTouchEnd.',
    addon: scirra('Touch', 'Touch'), props: () => ({ 'use-mouse-input': true }) },
  { id: 'Keyboard', name: 'Keyboard', short: 'Keyboard', cat: 'input', icon: 'keyboard', hue: 150, kind: 'single', ok: 'format', unity: 'no',
    desc: 'Key presses. One per project.', unityText: 'Kept as an object; Unity has no keyboard events.', addon: scirra('Keyboard', 'Keyboard'), props: () => ({}) },
  { id: 'Mouse', name: 'Mouse', short: 'Mouse', cat: 'input', icon: 'mouse', hue: 150, kind: 'single', ok: 'format', unity: 'no',
    desc: 'Mouse clicks, wheel and position. One per project.', unityText: 'Kept as an object; use Touch for taps in Unity.', addon: scirra('Mouse', 'Mouse'), props: () => ({}) },
  { id: 'Json', name: 'JSON', short: 'JSON', cat: 'data', icon: 'braces', hue: 45, kind: 'nonworld', ok: 'verified', unity: 'yes',
    desc: 'Holds JSON data you can parse, read and change.', unityText: 'A Unity JSON store (Parse, Set value, JSON.* expressions).', addon: scirra('Json', 'JSON') },
  { id: 'Dictionary', name: 'Dictionary', short: 'Dictionary', cat: 'data', icon: 'dict', hue: 45, kind: 'nonworld', ok: 'format', unity: 'yes',
    desc: 'Keys and values, like a lookup table.', unityText: 'A Unity dictionary store.', addon: scirra('Dictionary', 'Dictionary') },
  { id: 'Arr', name: 'Array', short: 'Array', cat: 'data', icon: 'table', hue: 45, kind: 'nonworld', ok: 'format', unity: 'partial',
    desc: 'A grid of values (1, 2 or 3 dimensions).', unityText: 'The converter has array actions; check the conversion report.', addon: scirra('Arr', 'Array') },
  { id: 'LocalStorage', name: 'Local Storage', short: 'Local Storage', cat: 'data', icon: 'storage', hue: 45, kind: 'single', ok: 'format', unity: 'no',
    desc: 'Saves values on the device. One per project.', unityText: 'Not converted; Unity saves progress on the server.', addon: scirra('LocalStorage', 'Local Storage'), props: () => ({}) },
  { id: 'AJAX', name: 'AJAX', short: 'AJAX', cat: 'web', icon: 'globe', hue: 210, kind: 'single', ok: 'verified', unity: 'yes',
    desc: 'Web requests by tag: request a URL, post data, react when it completes or fails. One per project.', unityText: 'Becomes Unity requests and AjaxListeners.', addon: scirra('AJAX', 'AJAX'), props: () => ({}) },
  { id: 'Browser', name: 'Browser', short: 'Browser', cat: 'web', icon: 'window2', hue: 210, kind: 'single', ok: 'format', unity: 'yes',
    desc: 'Open URLs, log to the console, read the page. One per project.', unityText: 'Browser actions become Unity Browser ops.', addon: scirra('Browser', 'Browser'), props: () => ({}) },
  { id: 'HTMLElement', name: 'HTML Element', short: 'HTML Element', cat: 'web', icon: 'html', hue: 210, kind: 'world', ok: 'format', unity: 'yes',
    desc: 'A piece of HTML shown over the game.', unityText: 'Becomes a Unity web element.', addon: scirra('HTMLElement', 'HTML Element'), props: () => ({ tag: 'div', content: '' }), size: [400, 200] },
  { id: 'Iframe', name: 'iframe', short: 'iframe', cat: 'web', icon: 'window2', hue: 210, kind: 'world', ok: 'format', unity: 'yes',
    desc: 'Shows a web page inside the game.', unityText: 'Becomes a Unity web view element.', addon: scirra('Iframe', 'iframe'), props: () => ({ url: '' }), size: [600, 400] },
  { id: 'TextBox', name: 'Text Input', short: 'Text Input', cat: 'form', icon: 'input', hue: 330, kind: 'world', ok: 'format', unity: 'yes',
    desc: 'A box the player types into.', unityText: 'Becomes a Unity text input (TextInputListeners).', addon: scirra('TextBox', 'Text Input'), props: () => ({ text: '', placeholder: '' }), size: [240, 40], origin: [0, 0] },
  { id: 'List', name: 'List', short: 'List', cat: 'form', icon: 'listbox', hue: 330, kind: 'world', ok: 'format', unity: 'yes',
    desc: 'A list of items to pick from.', unityText: 'Becomes a Unity list (ListListeners).', addon: scirra('List', 'List'), props: () => ({}), size: [240, 160], origin: [0, 0] },
  { id: 'sliderbar', name: 'Slider Bar', short: 'Slider Bar', cat: 'form', icon: 'slider', hue: 330, kind: 'world', ok: 'format', unity: 'yes',
    desc: 'A slider between a minimum and a maximum.', unityText: 'Becomes a Unity slider (SliderBarListeners).', addon: scirra('sliderbar', 'Slider Bar'), props: () => ({}), size: [240, 30], origin: [0, 0] },
  { id: 'Button', name: 'Button', short: 'Button', cat: 'form', icon: 'button', hue: 330, kind: 'world', ok: 'format', unity: 'no',
    desc: 'A clickable form button.', unityText: 'Not converted; use a bundle object with On touched object.', addon: scirra('Button', 'Button'), props: () => ({ text: 'OK' }), size: [120, 40], origin: [0, 0] },
  { id: 'Audio', name: 'Audio', short: 'Audio', cat: 'media', icon: 'sound', hue: 0, kind: 'single', ok: 'format', unity: 'yes',
    desc: 'Plays sounds and music. One per project.', unityText: 'Audio actions become Unity PlayAudio ops.', addon: scirra('Audio', 'Audio'), props: () => ({}) },
];
const C3PMAP = new Map(C3P.map(p => [p.id, p]));
const C3CATS = [['pipeline', 'Your pipeline', 'bolt'], ['general', 'General', 'cube'], ['input', 'Input', 'touch'], ['data', 'Data & storage', 'storage'], ['web', 'Web', 'globe'], ['form', 'Form controls', 'input'], ['media', 'Media', 'sound'], ['clone', 'Copy an object type', 'clone']];
const pluginOf = name => { const t = S.proj.types.get(name); return t ? t['plugin-id'] : S.proj.fams.has(name) ? S.proj.fams.get(name)['plugin-id'] : null; };
const plugInfo = id => C3PMAP.get(id) || { id, name: id, short: id, icon: 'puzzle', hue: 0, kind: 'world', ok: 'clone', unity: 'partial', desc: 'A plugin from this project.' };
const pluginKind = id => { const p = C3PMAP.get(id); if (p) return p.kind; for (const t of S.proj.types.values()) if (t['plugin-id'] === id) return t['singleglobal-inst'] ? 'single' : t.animations || id === 'kononabundleobject' ? 'world' : 'world'; return 'world'; };
const isWorldType = name => { const t = S.proj.types.get(name); if (!t || t['singleglobal-inst']) return false; const k = (C3PMAP.get(t['plugin-id']) || {}).kind; return k ? k === 'world' : !nonworldUsed(name); };
function nonworldUsed(name) { for (const l of S.proj.layouts || []) if ((l.data['nonworld-instances'] || []).some(i => i.type === name)) return true; return false; }
const plugTile = (p, size = 34) => h('span', { class: 'cr-pi', style: { '--h': p.hue, width: size + 'px', height: size + 'px' } }, ic(p.icon));
const okBadge = p => p.ok === 'verified' ? h('span', { class: 'cr-b ok', title: 'The file format was read from your own projects' }, ic('check'), 'Verified')
  : p.ok === 'format' ? h('span', { class: 'cr-b fmt', title: 'Not in your projects yet: open the project in Construct once to confirm it loads' }, 'New to your projects') : null;
const unityBadge = p => p.unity === 'yes' ? h('span', { class: 'cr-b u', title: p.unityText || '' }, 'Unity ✓') : p.unity === 'partial' ? h('span', { class: 'cr-b up', title: p.unityText || '' }, 'Unity: partly') : h('span', { class: 'cr-b un', title: p.unityText || '' }, 'C3 only');

/* =========================================================================================
   project-level changes: object types, project.c3proj, new images, non-world instances
   ========================================================================================= */
const crJson = o => JSON.stringify(o, null, '\t');
const put = (el, ...k) => el.append(...k.filter(x => x != null && x !== false && x !== '')); // append without printing “null”
const crSid = () => Math.floor(1e14 + Math.random() * 8.99e14);
function pjBase(P) {
  if (P.pjBase) return P.pjBase;
  P.pjBase = { c3: crJson(P.c3proj), types: new Map([...P.types].map(([n, t]) => [n, crJson(t)])), fams: new Map([...P.fams].map(([n, f]) => [n, crJson(f)])), nw: new Map((P.layouts || []).map(l => [l, JSON.stringify(l.data['nonworld-instances'] || null)])) };
  P.blobs = P.blobs || new Map();
  return P.pjBase;
}
const pjSnap = P => JSON.stringify({ c: P.c3proj, t: [...P.types], f: [...P.fams], nw: (P.layouts || []).map(l => l.data['nonworld-instances'] || null) });
function pjApply(P, s) {
  const o = JSON.parse(s); P.c3proj = o.c; P.types = new Map(o.t); if (o.f) P.fams = new Map(o.f);
  (P.layouts || []).forEach((l, i) => { if (o.nw[i] == null) delete l.data['nonworld-instances']; else l.data['nonworld-instances'] = o.nw[i]; });
}
function typePath(P, name, dir = 'objectTypes') {
  const want = dir + '/' + name + '.json'; if (P.files.has(want)) return want;
  const lc = want.toLowerCase(); for (const k of P.files.keys()) if (k.toLowerCase() === lc) return k;
  return want;
}
/* path → text (or bytes, or null = delete) for every project-level file that differs from disk */
function pjTexts(P) {
  const out = new Map(); if (!P || !P.pjBase) return out;
  const B = P.pjBase;
  const c3 = crJson(P.c3proj); if (c3 !== B.c3) out.set('project.c3proj', c3);
  for (const [n, t] of P.types) { const j = crJson(t); if (B.types.get(n) !== j) out.set(typePath(P, n), j); }
  for (const n of B.types.keys()) if (!P.types.has(n)) out.set(typePath(P, n), null);
  for (const [n, f] of P.fams) { const j = crJson(f); if (B.fams && B.fams.get(n) !== j) out.set(typePath(P, n, 'families'), j); }
  for (const [p, b] of P.blobs) { const want = P.types.has(b.type); if (want && !b.saved) out.set(p, b.bytes); else if (!want && b.saved) out.set(p, null); }
  for (const l of P.layouts || []) if (B.nw.has(l) && JSON.stringify(l.data['nonworld-instances'] || null) !== B.nw.get(l)) out.set('layouts/' + l.file, serLayout(l));
  return out;
}
function pjDirty(P) {
  if (!P || !P.pjBase) return [];
  const lays = new Set((P.layouts || []).filter(layDirty).map(l => 'layouts/' + l.file));
  return [...pjTexts(P).keys()].filter(k => !lays.has(k)).map(k => ({ name: k, file: k, pj: true }));
}
function pjSaved(P, over) {
  if (!P.pjBase) return; const B = P.pjBase; const enc = new TextEncoder();
  if (over.has('project.c3proj')) { B.c3 = over.get('project.c3proj'); P.files.set('project.c3proj', enc.encode(B.c3)); }
  for (const [n, t] of P.types) { const p = typePath(P, n); if (over.has(p)) { B.types.set(n, over.get(p)); P.files.set(p, enc.encode(over.get(p))); } }
  for (const n of [...B.types.keys()]) { const p = typePath(P, n); if (!P.types.has(n) && over.has(p)) { B.types.delete(n); P.files.delete(p); } }
  for (const [n] of P.fams) { const p = typePath(P, n, 'families'); if (over.has(p) && B.fams) { B.fams.set(n, over.get(p)); P.files.set(p, enc.encode(over.get(p))); } }
  for (const [p, b] of P.blobs) if (over.has(p)) { b.saved = over.get(p) !== null; if (b.saved) P.files.set(p, b.bytes); else P.files.delete(p); }
  for (const l of P.layouts || []) if (over.has('layouts/' + l.file)) B.nw.set(l, JSON.stringify(l.data['nonworld-instances'] || null));
}
/* one undoable project-level step; `lay` (optional) = { lay, uid } for an instance placed in a layout outside Layout View */
function pjChange(label, fn, place) {
  const P = S.proj; pjBase(P);
  const b = pjSnap(P);
  let items = null;
  if (place) { lvPrep(place.lay); const k = String(place.uid); if (!place.lay.saved.has(k)) place.lay.saved.set(k, lvSnap(place.lay, k)); items = [{ k, b: lvSnap(place.lay, k) }]; }
  if (fn() === false) return false;
  const a = pjSnap(P);
  if (items) items[0].a = lvSnap(place.lay, items[0].k);
  const e = []; e.proj = { b, a }; e.label = label; e.sheet = S.cur.name;
  if (items) { e.layout = place.lay.name; e.items = items; }
  P.pjTouched = true;
  pushUndo(e); changed(true);
  return true;
}
{ const base = stepRaw; stepRaw = function (from, to) { // history steps that change object types
    const e = from[from.length - 1]; if (!e || !e.proj) return base(from, to);
    from.pop(); const back = from === S.undo;
    pjApply(S.proj, back ? e.proj.b : e.proj.a);
    if (e.layout) { const lay = layoutByName(e.layout); if (lay) lvApply(lay, e.items, back ? 'b' : 'a'); }
    to.push(e); return true;
  }; }
{ const base = openProject; openProject = function (P) { base(P); try { pjBase(P); } catch { } }; }

/* ---------- making an object type ---------- */
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
function nameProblem(n) {
  if (!n) return 'Give it a name';
  if (!NAME_RE.test(n)) return 'Letters, digits and _ only, and not starting with a digit';
  if (/^system$/i.test(n)) return '“System” is Construct’s own name';
  const lc = n.toLowerCase();
  for (const k of S.proj.types.keys()) if (k.toLowerCase() === lc) return `${k} already exists`;
  for (const k of S.proj.fams.keys()) if (k.toLowerCase() === lc) return `${k} is a family`;
  return '';
}
function uniqueName(base) {
  let b = String(base || 'Object').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'Object';
  if (/^\d/.test(b)) b = 'Object_' + b;
  if (!nameProblem(b)) return b;
  const m = b.match(/^(.*?)(\d+)$/); const stem = m ? m[1] : b; let i = m ? +m[2] + 1 : 2;
  while (nameProblem(stem + i)) i++;
  return stem + i;
}
function allUids(P) {
  let m = 0;
  for (const l of P.layouts || []) { for (const { L } of lvLayers(l)) for (const o of L.instances || []) m = Math.max(m, o.uid || 0); for (const o of l.data['nonworld-instances'] || []) m = Math.max(m, o.uid || 0); }
  for (const t of P.types.values()) if (t['singleglobal-inst']) m = Math.max(m, t['singleglobal-inst'].uid || 0);
  return m;
}
function addToTree(c3, name) { const t = c3.objectTypes || (c3.objectTypes = { items: [], subfolders: [] }); (t.items || (t.items = [])).push(name); }
function dropFromTree(f, name) { if (!f) return; if (f.items) f.items = f.items.filter(x => x !== name); (f.subfolders || []).forEach(s => dropFromTree(s, name)); }
function ensureAddon(c3, addon) {
  if (!addon) return; const list = c3.usedAddons || (c3.usedAddons = []);
  if (!list.some(a => a.type === addon.type && a.id === addon.id)) list.push(JSON.parse(JSON.stringify(addon)));
}
/* what most object types of a plugin already do in this project (isGlobal, editorNewInstanceIsReplica) */
function convention(pid, key, dflt) {
  let y = 0, n = 0; for (const t of S.proj.types.values()) if (t['plugin-id'] === pid && key in t) t[key] ? y++ : n++;
  return y + n ? y >= n : dflt;
}
function placeholderPng(w, hgt, hue, label) {
  const c = document.createElement('canvas'); c.width = w; c.height = hgt; const g = c.getContext('2d');
  g.fillStyle = `hsl(${hue} 70% 58%)`; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, hgt, Math.min(w, hgt) * .18) : g.rect(0, 0, w, hgt); g.fill();
  g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `600 ${Math.max(9, Math.min(w, hgt) / 5)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(label || '').slice(0, 10), w / 2, hgt / 2);
  const url = c.toDataURL('image/png'); const bin = atob(url.split(',')[1]); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return { bytes: a, url };
}
function newObjectType(p, name, o = {}) {
  const sid = crSid();
  if (p.kind === 'single') return { type: { name, 'plugin-id': p.id, sid, 'singleglobal-inst': { type: name, properties: p.props ? p.props() : {}, uid: allUids(S.proj) + 1, sid: crSid(), tags: '' } } };
  if (p.kind === 'nonworld') return { type: { name, 'plugin-id': p.id, sid, isGlobal: o.global ?? convention(p.id, 'isGlobal', false), editorNewInstanceIsReplica: true, instanceVariables: [] } };
  const type = { name, 'plugin-id': p.id, sid, isGlobal: false, editorNewInstanceIsReplica: true, instanceVariables: [], behaviorTypes: [] };
  const out = { type };
  if (p.effects || p.id === 'Sprite') type.effectTypes = [];
  if (p.id === 'Sprite') {
    const w = o.w || 64, hh = o.h || 64; const img = placeholderPng(w, hh, o.hue ?? 200, name);
    type.animations = { items: [{ frames: [{ width: w, height: hh, originX: .5, originY: .5, originalSource: '', exportFormat: 'lossless', exportQuality: .8, fileType: 'image/png', imageSpriteId: 1000000 + Math.floor(Math.random() * 8999999), collisionPoly: { points: [0, 0, 1, 0, 1, 1, 0, 1] }, useCollisionPoly: true, duration: 1, tag: '' }], sid: crSid(), name: 'Animation 1', isLooping: false, isPingPong: false, repeatCount: 1, repeatTo: 0, speed: 5 }], subfolders: [] };
    out.blobs = [['images/' + name.toLowerCase() + '-animation 1-000.png', img.bytes]]; out.preview = img.url; out.size = [w, hh];
  }
  return out;
}
/* a copy of an existing object type: new name, new sids; Sprite images are copied too */
async function cloneObjectType(srcName, name) {
  const P = S.proj; const src = P.types.get(srcName); if (!src) throw new Error(srcName + ' is gone');
  const t = JSON.parse(JSON.stringify(src)); t.name = name; t.sid = crSid();
  for (const v of t.instanceVariables || []) v.sid = crSid();
  for (const b of t.behaviorTypes || []) b.sid = crSid();
  const blobs = [];
  if (t.animations) {
    const walk = f => { for (const a of f.items || []) { a.sid = crSid(); for (const fr of a.frames || []) if (fr.sid) fr.sid = crSid(); } (f.subfolders || []).forEach(walk); };
    walk(t.animations);
    const pre = 'images/' + srcName.toLowerCase() + '-';
    for (const [p, v] of P.files) if (p.toLowerCase().startsWith(pre)) blobs.push(['images/' + name.toLowerCase() + '-' + p.slice(pre.length), await fileBytes(v)]);
  }
  return { type: t, blobs, fams: [...P.fams].filter(([, f]) => (f.members || []).includes(srcName)).map(([n]) => n) };
}

/* ---------- instances ---------- */
const BEH_DEFAULTS = {
  Physics: () => ({ immovable: false, 'collision-mask': 'use-collision-polygon', 'collision-filter-tags': '', 'collision-filter-mode': 'exclusive', 'prevent-rotation': false, density: 1, friction: .5, elasticity: .2, 'linear-damping': 0, 'angular-damping': .01, bullet: false, enabled: true }),
  Tween: () => ({ enabled: true }),
};
function templateInstance(name, prefer) { // an existing instance to copy (Construct's “new instance is a replica”)
  const lays = [prefer, ...(S.proj.layouts || []).filter(l => l !== prefer)].filter(Boolean);
  for (const l of lays) for (const { L } of lvLayers(l)) for (const o of L.instances || []) if (o.type === name) return { o, lay: l };
  return null;
}
function newInstance(name, x, y, lay, o = {}) {
  const P = S.proj; const t = P.types.get(name) || {}; const p = plugInfo(t['plugin-id']);
  const tpl = !o.fresh && templateInstance(o.from || name, lay);
  let inst, pv;
  if (tpl) {
    pv = tpl.o.properties && tpl.o.properties[PV]; if (pv === '' && tpl.lay.prev) pv = tpl.lay.prev.get(tpl.o.uid);
    inst = JSON.parse(JSON.stringify(tpl.o, (k, v) => k === PV ? '' : v)); inst.type = name;
    if (pv) inst.properties[PV] = pv;
  } else {
    const fr = t.animations && t.animations.items && t.animations.items[0] && t.animations.items[0].frames && t.animations.items[0].frames[0];
    const [w, hh] = o.size || (fr ? [fr.width, fr.height] : p.size || [128, 128]); const [ox, oy] = p.origin || [.5, .5];
    const behaviors = {}; for (const b of t.behaviorTypes || []) behaviors[b.name] = { properties: (BEH_DEFAULTS[b.behaviorId] || (() => ({})))() };
    inst = { type: name, properties: p.props ? p.props() : {}, uid: 0, sid: 0, tags: '', instanceVariables: {}, behaviors, showing: true, locked: false,
      world: { x: 0, y: 0, width: w, height: hh, originX: ox, originY: oy, color: [1, 1, 1, 1], z: 0, angle: 0 } };
    if (o.bundle != null && 'kg-bundle-url' in inst.properties) {
      inst.properties['kg-bundle-url'] = o.bundle; pv = bundlePreview(o.bundle); if (pv) inst.properties[PV] = pv;
      const src = bundleSource(o.bundle); // same bundle elsewhere: same size and origin
      if (src && src.world) for (const k of ['width', 'height', 'originX', 'originY']) if (src.world[k] != null) inst.world[k] = src.world[k];
    }
    if (o.preview) pv = o.preview;
  }
  inst.uid = o.uid || allUids(P) + 1; inst.sid = crSid(); inst.world.x = Math.round(x); inst.world.y = Math.round(y);
  if (inst.locked) inst.locked = false; if (inst.showing === false) inst.showing = true;
  return { inst, pv };
}
function bundlePreview(url) { // the gallery picture another instance of the same bundle already has
  if (!url) return '';
  for (const l of S.proj.layouts || []) for (const { L } of lvLayers(l)) for (const o of L.instances || []) {
    if (o.properties && o.properties['kg-bundle-url'] === url) { const v = o.properties[PV] || (l.prev && l.prev.get(o.uid)); if (v) return v; }
  }
  return '';
}
function bundleSource(url) { for (const l of S.proj.layouts || []) for (const { L } of lvLayers(l)) for (const o of L.instances || []) if (o.properties && o.properties['kg-bundle-url'] === url) return o; return null; }
function bundleNames() { // every Bundle URL used anywhere in the project, most used first
  const m = new Map();
  for (const l of S.proj.layouts || []) for (const { L } of lvLayers(l)) for (const o of L.instances || []) { const u = o.properties && o.properties['kg-bundle-url']; if (u) m.set(u, (m.get(u) || 0) + 1); }
  return [...m].sort((a, b) => b[1] - a[1]).map(([v, n]) => ({ v, hint: n + '×' }));
}
function defaultLayer(lay) { // the layer with the most objects (usually where gameplay objects live)
  let best = null, n = -1;
  for (const { L } of lvLayers(lay)) { const c = (L.instances || []).length; if (c > n && !L.locked) { n = c; best = L; } }
  return best || lay.data.layers[0];
}
const instCount = (lay, name) => { let n = 0; for (const { L } of lvLayers(lay)) for (const o of L.instances || []) if (o.type === name) n++; return n; };

/* =========================================================================================
   Insert New Object
   ========================================================================================= */
let NOB = null;
function openInsertObject(o = {}) {
  const P = S.proj; if (!P) return;
  closePop(); if ($('#nob')) $('#nob').remove();
  const lay = o.lv && LV ? LV.lay : (o.layout && layoutByName(o.layout)) || (P.layouts || [])[0] || null;
  NOB = { cat: o.cat || localStorage.getItem('c3s.nob.cat') || 'pipeline', q: '', pick: o.plugin || null, clone: o.clone || null, name: '', named: false, lv: !!(o.lv && LV), at: o.at || null,
    bundle: '', w: 64, h: 64, hue: 200, global: null, place: !!lay, lay, layer: null, after: o.after };
  if (NOB.clone) NOB.cat = 'clone';
  if (!NOB.pick && !NOB.clone) NOB.pick = (crItems()[0] || {}).id || 'kononabundleobject';
  document.documentElement.classList.add('nob-open');
  const box = h('div', { id: 'nob', tabindex: '-1', onmousedown: e => { if (e.target.id === 'nob') closeInsertObject(); } });
  box.addEventListener('keydown', nobKey);
  document.body.append(box); nobRender();
  requestAnimationFrame(() => { const q = $('#nob .cr-q input'); if (q) q.focus(); });
}
function closeInsertObject() { const b = $('#nob'); if (b) b.remove(); document.documentElement.classList.remove('nob-open'); NOB = null; }
function crItems() { // tiles for the current category and search
  const q = NOB.q.trim().toLowerCase();
  const inProj = new Map(); for (const t of S.proj.types.values()) inProj.set(t['plugin-id'], (inProj.get(t['plugin-id']) || 0) + 1);
  if (NOB.cat === 'clone' && !q) return [];
  let list = C3P.slice();
  for (const id of inProj.keys()) if (!C3PMAP.has(id)) list.push(plugInfo(id));
  if (q) list = list.filter(p => (p.name + ' ' + p.desc + ' ' + p.id).toLowerCase().includes(q));
  else if (NOB.cat === 'pipeline') list = list.filter(p => p.unity === 'yes' && (p.ok === 'verified' || inProj.has(p.id)));
  else list = list.filter(p => p.cat === NOB.cat || (!p.cat && NOB.cat === 'general'));
  return list.map(p => ({ ...p, n: inProj.get(p.id) || 0 }));
}
function singleTaken(p) { if (p.kind !== 'single') return null; for (const [n, t] of S.proj.types) if (t['plugin-id'] === p.id) return n; return null; }
function nobRender() {
  const box = $('#nob'); if (!box || !NOB) return;
  const P = S.proj; const items = crItems();
  const q = h('label', { class: 'cr-q' }, ic('search'), h('input', { placeholder: 'Search plugins and object types', value: NOB.q, spellcheck: 'false',
    oninput: e => { NOB.q = e.target.value; const it = crItems(); if (NOB.q && it.length && !it.some(x => x.id === NOB.pick)) { NOB.pick = it[0].id; NOB.clone = null; } nobRender(); const i = $('#nob .cr-q input'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }));
  const nav = h('div', { class: 'cr-nav' }, ...C3CATS.map(([id, label, icon]) => h('button', { class: 'cr-cat' + (NOB.cat === id && !NOB.q ? ' on' : ''), onclick: () => { NOB.cat = id; NOB.q = ''; localStorage.setItem('c3s.nob.cat', id); if (id !== 'clone') { const it = crItems(); if (it.length && !it.some(x => x.id === NOB.pick)) NOB.pick = it[0].id; NOB.clone = null; } else NOB.pick = null; nobRender(); } },
    ic(icon), h('span', null, label), id === 'clone' ? h('i', null, P.types.size) : null)),
    h('span', { class: 'sp' }),
    h('div', { class: 'cr-legend' }, h('div', null, h('span', { class: 'cr-b ok' }, ic('check'), 'Verified'), ' format read from your projects'), h('div', null, h('span', { class: 'cr-b u' }, 'Unity ✓'), ' C3Converter turns it into Unity data')));
  const grid = h('div', { class: 'cr-grid' });
  if (NOB.cat === 'clone' && !NOB.q) nobCloneList(grid);
  else {
    if (NOB.q) { const m = [...P.types.keys()].filter(n => n.toLowerCase().includes(NOB.q.trim().toLowerCase())).slice(0, 12); if (m.length) grid.append(h('div', { class: 'cr-gh' }, 'Copy an object type'), ...m.map(n => nobCloneRow(n))); if (items.length) grid.append(h('div', { class: 'cr-gh' }, 'New object')); }
    for (const p of items) {
      const taken = singleTaken(p);
      grid.append(h('button', { class: 'cr-tile' + (NOB.pick === p.id && !NOB.clone ? ' on' : '') + (taken ? ' taken' : ''), 'data-id': p.id, onclick: () => { NOB.pick = p.id; NOB.clone = null; NOB.named = false; nobRender(); }, ondblclick: () => { NOB.pick = p.id; NOB.clone = null; nobInsert(); } },
        plugTile(p, 40),
        h('div', { class: 'cr-tt' }, h('b', null, p.name), h('small', null, taken ? `Already in this project as ${taken}` : p.desc)),
        h('div', { class: 'cr-tb' }, unityBadge(p), p.n ? h('span', { class: 'cr-b n', title: 'Object types using it in this project' }, p.n + ' here') : okBadge(p))));
    }
    if (!grid.children.length) grid.append(h('div', { class: 'cr-none' }, ic('search'), h('b', null, 'Nothing matches'), h('p', null, 'Try another word, or browse the categories on the left.')));
  }
  const win = h('div', { class: 'cr-win' },
    h('div', { class: 'cr-head' }, h('span', { class: 'cr-hi' }, ic('plus')), h('div', null, h('h2', null, 'Insert New Object'), h('p', null, NOB.lv ? `Into ${LV.lay.name}` + (NOB.at ? ` at ${Math.round(NOB.at[0])}, ${Math.round(NOB.at[1])}` : '') : 'Creates the object type in project.c3proj and objectTypes/, like Construct')),
      h('span', { class: 'sp' }), q, h('button', { class: 'cr-x', title: 'Close (Esc)', onclick: closeInsertObject }, ic('x'))),
    h('div', { class: 'cr-body' }, nav, grid, nobDetails()));
  box.replaceChildren(win);
  const on = box.querySelector('.cr-tile.on, .cr-crow.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function nobCloneRow(n) {
  const t = S.proj.types.get(n); const p = plugInfo(t['plugin-id']); const single = !!t['singleglobal-inst'];
  return h('button', { class: 'cr-crow' + (NOB.clone === n ? ' on' : '') + (single ? ' taken' : ''), disabled: single, title: single ? 'There can only be one ' + p.name : '', onclick: () => { NOB.clone = n; NOB.pick = null; NOB.named = false; nobRender(); }, ondblclick: () => { NOB.clone = n; NOB.pick = null; nobInsert(); } },
    plugTile(p, 26), h('span', { class: 'cr-cn' }, n), h('small', null, p.short || p.name), (t.behaviorTypes || []).length ? h('small', null, (t.behaviorTypes || []).map(b => b.name).join(', ')) : null);
}
function nobCloneList(grid) {
  const P = S.proj; const by = new Map();
  for (const [n, t] of [...P.types].sort((a, b) => a[0].localeCompare(b[0]))) { const id = t['plugin-id']; if (!by.has(id)) by.set(id, []); by.get(id).push(n); }
  grid.classList.add('rows');
  grid.append(h('div', { class: 'cr-tip' }, ic('clone'), h('span', null, 'Pick an object type to copy. The copy gets its own name and IDs, the same plugin, instance variables and behaviors' + ' — and, for Sprites, its own copy of the images.')));
  for (const [id, names] of by) { grid.append(h('div', { class: 'cr-gh' }, plugInfo(id).name, h('i', null, names.length))); for (const n of names) grid.append(nobCloneRow(n)); }
}
function nobSuggestName() {
  if (NOB.named) return NOB.name;
  if (NOB.clone) return uniqueName(NOB.clone); // Button3 → Button5 (next free number), Foo → Foo2
  const p = plugInfo(NOB.pick);
  if (p.id === 'kononabundleobject' && NOB.bundle) return uniqueName(NOB.bundle);
  return uniqueName({ kononabundleobject: 'BundleObject', Json: 'JSON', Arr: 'Array', TextBox: 'TextInput', sliderbar: 'SliderBar', HTMLElement: 'HTMLElement', LocalStorage: 'LocalStorage' }[p.id] || p.name.replace(/\W+/g, ''));
}
function nobDetails() {
  const P = S.proj; const d = h('div', { class: 'cr-det' });
  if (!NOB.pick && !NOB.clone) { put(d, h('div', { class: 'cr-none' }, ic('clone'), h('b', null, 'Pick an object type'), h('p', null, 'Its copy will appear here.'))); return d; }
  const srcT = NOB.clone && P.types.get(NOB.clone);
  const p = NOB.clone ? plugInfo(srcT['plugin-id']) : plugInfo(NOB.pick);
  const kind = NOB.clone ? (srcT['singleglobal-inst'] ? 'single' : isWorldType(NOB.clone) || (p.kind === 'world') ? 'world' : 'nonworld') : p.kind;
  const taken = !NOB.clone && singleTaken(p);
  NOB.name = nobSuggestName();
  const prob = nameProblem(NOB.name);
  const nameIn = h('input', { class: 'cr-in mono' + (prob ? ' bad' : ''), value: NOB.name, spellcheck: 'false', autocomplete: 'off',
    oninput: e => { NOB.name = e.target.value.trim(); NOB.named = true; const pr = nameProblem(NOB.name); e.target.classList.toggle('bad', !!pr); const m = $('#nob .cr-nameerr'); m.textContent = pr; m.classList.toggle('show', !!pr); const b = $('#nob .cr-go'); if (b) b.disabled = !!pr || !!taken; } });
  const field = (label, ctl, sub) => h('div', { class: 'cr-f' }, h('label', null, label), ctl, sub ? h('small', null, sub) : null);
  put(d, h('div', { class: 'cr-dh' }, plugTile(p, 54), h('div', null, h('h3', null, NOB.clone ? 'Copy of ' + NOB.clone : p.name), h('div', { class: 'cr-tb' }, unityBadge(p), NOB.clone ? h('span', { class: 'cr-b ok' }, ic('check'), 'Same format') : okBadge(p)))),
    h('p', { class: 'cr-desc' }, NOB.clone ? `Same plugin (${p.name}), instance variables and behaviors as ${NOB.clone}` + (() => { const fs = [...P.fams].filter(([, f]) => (f.members || []).includes(NOB.clone)).map(([n]) => n); return fs.length ? `, and it joins the same famil${fs.length > 1 ? 'ies' : 'y'}: ${fs.join(', ')}.` : '.'; })() : p.desc),
    p.unityText ? h('div', { class: 'cr-unity' }, h('b', null, 'In Unity'), h('span', null, p.unityText)) : null,
    p.ok === 'format' && !NOB.clone ? h('div', { class: 'cr-warn' }, ic('alert'), h('span', null, `None of your projects has a ${p.name} yet, so its file is made from Construct’s format. Open the project in Construct once to check it loads.`)) : null);
  if (taken) { put(d, h('div', { class: 'cr-warn' }, ic('info'), h('span', null, `A project can only have one ${p.name}. It’s already here as `, h('code', null, taken), '.'))); }
  put(d, field('Name', nameIn), h('div', { class: 'cr-nameerr' + (prob ? ' show' : '') }, prob));
  if (!NOB.clone && p.id === 'kononabundleobject') {
    const bin = h('input', { class: 'cr-in mono', value: NOB.bundle, placeholder: 'Bundle name, e.g. Peg_Regular', spellcheck: 'false', autocomplete: 'off' });
    const commit = v => { NOB.bundle = v.trim(); if (!NOB.named) { const ni = $('#nob .cr-det .cr-in'); NOB.name = nobSuggestName(); if (ni) { ni.value = NOB.name; ni.dispatchEvent(new Event('input')); NOB.named = false; } } const pv = bundlePreview(NOB.bundle); const im = $('#nob .cr-prev'); if (im) im.replaceChildren(pv ? h('img', { src: lvURLsafe(pv), alt: '' }) : h('span', null, NOB.bundle ? 'No preview yet' : 'Preview')); };
    bin.addEventListener('input', () => { commit(bin.value); showSugg(bin, filterSugg(bundleNames(), bin.value).slice(0, 40), v => { bin.value = v; commit(v); hideSugg(); }); });
    bin.addEventListener('focus', () => showSugg(bin, filterSugg(bundleNames(), bin.value).slice(0, 40), v => { bin.value = v; commit(v); hideSugg(); }));
    bin.addEventListener('keydown', e => { if (typeof suggKey === 'function' && suggKey(e)) e.stopPropagation(); });
    bin.addEventListener('blur', () => setTimeout(hideSugg, 150));
    const pv = bundlePreview(NOB.bundle);
    put(d, field('Bundle URL', bin, `${bundleNames().length} bundles are used in this project; type to pick one. Unity loads this bundle.`),
      h('div', { class: 'cr-prev' }, pv ? h('img', { src: lvURLsafe(pv), alt: '' }) : h('span', null, NOB.bundle ? 'No preview yet' : 'Preview')));
  }
  if (!NOB.clone && p.id === 'Sprite') {
    const num = (k, label) => h('label', { class: 'cr-mini' }, label, h('input', { class: 'cr-in', type: 'number', min: 4, max: 2048, value: NOB[k], oninput: e => { NOB[k] = Math.max(4, Math.min(2048, +e.target.value || 64)); } }));
    put(d, field('Placeholder image', h('div', { class: 'cr-row' }, num('w', 'W'), num('h', 'H'), h('label', { class: 'cr-mini' }, 'Colour', h('input', { type: 'range', min: 0, max: 359, value: NOB.hue, oninput: e => { NOB.hue = +e.target.value; e.target.style.accentColor = `hsl(${NOB.hue} 70% 55%)`; } }))), 'Written as a PNG in images/. Replace it in Construct’s image editor.'));
  }
  if (!NOB.clone && p.kind === 'nonworld') {
    const g = NOB.global ?? convention(p.id, 'isGlobal', false);
    put(d, field('Global', h('button', { class: 'tog ' + (g ? 't' : 'f'), onclick: () => { NOB.global = !g; nobRender(); } }, g ? 'true' : 'false'), 'A global object keeps its data across layouts' + (convention(p.id, 'isGlobal', null) != null ? ' (most of your ' + p.name + ' objects are ' + (convention(p.id, 'isGlobal', false) ? 'global' : 'not global') + ')' : '') + '.'));
  }
  const lays = P.layouts || [];
  if (kind === 'world' && lays.length && !taken) {
    if (NOB.lv) put(d, h('div', { class: 'cr-place on' }, ic('drop'), h('span', null, NOB.at ? 'Placed where you double-clicked, on ' : 'Placed in the middle of the view, on ', h('b', null, (lvTargetLayer() || {}).name || 'the first layer'), '.')));
    else {
      if (!NOB.lay) NOB.lay = lays[0];
      if (!NOB.layer || !layerBySid(NOB.lay, NOB.layer)) NOB.layer = defaultLayer(NOB.lay).sid;
      const laySel = h('select', { class: 'cr-in', disabled: !NOB.place, onchange: e => { NOB.lay = layoutByName(e.target.value); NOB.layer = null; nobRender(); } }, ...lays.map(l => h('option', { value: l.name, selected: l === NOB.lay }, l.name)));
      const layerSel = h('select', { class: 'cr-in', disabled: !NOB.place, onchange: e => { NOB.layer = +e.target.value; } }, ...lvLayers(NOB.lay).slice().reverse().map(({ L, d: dep }) => h('option', { value: L.sid, selected: L.sid === NOB.layer }, '  '.repeat(dep) + L.name + (L.instances && L.instances.length ? `  (${L.instances.length})` : ''))));
      put(d, h('div', { class: 'cr-place' + (NOB.place ? ' on' : '') },
        h('label', { class: 'cr-chk' }, h('input', { type: 'checkbox', checked: NOB.place, onchange: e => { NOB.place = e.target.checked; nobRender(); } }), h('span', null, 'Place one in a layout'), h('small', null, 'Unity only builds objects that are placed in a layout')),
        h('div', { class: 'cr-row' }, laySel, layerSel)));
    }
  } else if (kind === 'nonworld' && lays.length && !NOB.lv) {
    if (!NOB.lay) NOB.lay = lays[0];
    put(d, field('Instance in layout', h('select', { class: 'cr-in', onchange: e => { NOB.lay = layoutByName(e.target.value); } }, ...lays.map(l => h('option', { value: l.name, selected: l === NOB.lay }, l.name))), 'Its one instance goes in this layout’s non-world objects, as Construct does.'));
  } else if (kind === 'single') put(d, h('div', { class: 'cr-place on' }, ic('info'), h('span', null, 'Single-global: one per project, nothing to place in a layout.')));
  put(d, h('span', { class: 'sp' }),
    h('div', { class: 'cr-foot' }, h('button', { class: 'btn ghost', onclick: closeInsertObject }, 'Cancel'),
      h('button', { class: 'btn3d cr-go', disabled: !!prob || !!taken, onclick: nobInsert }, ic('plus'), NOB.clone ? 'Copy' : 'Insert', h('kbd', null, '↵'))));
  return d;
}
const lvURLsafe = pv => { try { return typeof lvURL === 'function' ? lvURL(pv) : pv; } catch { return pv; } };
function nobKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if ($('.pop.sugg, .sugg')) return hideSugg(); return closeInsertObject(); }
  if (e.key === 'Enter' && !e.target.closest('select') && !$('.sugg')) { e.preventDefault(); return nobInsert(); }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp' || ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest('input'))) && !$('.sugg')) {
    const els = [...$$('#nob .cr-tile, #nob .cr-crow:not([disabled])')]; if (!els.length) return; e.preventDefault();
    const i = els.findIndex(x => x.classList.contains('on')); const cols = $('#nob .cr-grid.rows') ? 1 : Math.max(1, Math.round($('#nob .cr-grid').clientWidth / (els[0].offsetWidth + 10)));
    const step = { ArrowDown: cols, ArrowUp: -cols, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const n = els[Math.max(0, Math.min(els.length - 1, (i < 0 ? 0 : i + step)))]; n.click();
  }
}
async function nobInsert() {
  if (!NOB) return; const P = S.proj; const st = NOB;
  const name = st.name; const prob = nameProblem(name); if (prob) return toast(prob, { err: true });
  let made, p;
  try {
    if (st.clone) { made = await cloneObjectType(st.clone, name); p = plugInfo(made.type['plugin-id']); }
    else { p = plugInfo(st.pick); if (singleTaken(p)) return toast('This project already has a ' + p.name, { err: true }); made = newObjectType(p, name, { w: st.w, h: st.h, hue: st.hue, global: st.global }); }
  } catch (e) { return toast(e.message, { err: true }); }
  const kind = made.type['singleglobal-inst'] ? 'single' : st.clone ? (isWorldType(st.clone) ? 'world' : 'nonworld') : p.kind;
  const addon = st.clone ? null : p.addon;
  const typeStep = () => {
    P.types.set(name, made.type); addToTree(P.c3proj, name); ensureAddon(P.c3proj, addon);
    for (const fn of made.fams || []) { const f = P.fams.get(fn); if (f && !(f.members || (f.members = [])).includes(name)) f.members.push(name); } // a copy joins the same families
    for (const [path, bytes] of made.blobs || []) P.blobs.set(path, { type: name, bytes, saved: false });
  };
  pjBase(P);
  closeInsertObject();
  /* inside Layout View: the type is a project step, the instance is a Layout View edit (OK / Cancel) */
  if (st.lv && LV) {
    pjChange('Inserted ' + name, typeStep);
    if (kind === 'world') {
      const at = st.at || lvViewCentre();
      lvPlaceType(name, at[0], at[1], null, { bundle: st.bundle, preview: made.preview, size: made.size, fresh: !st.clone, from: st.clone });
    } else if (kind === 'nonworld') addNonworld(name, LV.lay);
    toast(`Inserted ${name}` + (kind === 'world' ? '' : kind === 'single' ? ' (single-global)' : ' — its instance is in ' + LV.lay.name + '’s non-world objects'), { icon: 'check' });
    if (st.after) st.after(name);
    return;
  }
  let place = null, inst = null, pv = null;
  if (kind === 'world' && st.place && st.lay) {
    const lay = st.lay; lvPrep(lay);
    const c3 = P.c3proj; const x = (c3.viewportWidth || lay.data.width) / 2, y = (c3.viewportHeight || lay.data.height) / 2;
    P.types.set(name, made.type); // so the instance can see its plugin
    const r = newInstance(name, x, y, lay, { bundle: st.bundle, preview: made.preview, size: made.size, fresh: !st.clone, from: st.clone }); P.types.delete(name);
    inst = r.inst; pv = r.pv; place = { lay, uid: inst.uid };
  }
  const ok = pjChange((st.clone ? 'Copied ' + st.clone + ' as ' : 'Inserted ') + name, () => {
    typeStep();
    if (inst) { const L = layerBySid(place.lay, st.layer) || defaultLayer(place.lay); (L.instances || (L.instances = [])).push(inst); if (pv) place.lay.prev.set(inst.uid, pv); }
    if (kind === 'nonworld' && st.lay) addNonworld(name, st.lay, true);
  }, place);
  if (!ok) return;
  const where = inst ? ` · placed in ${place.lay.name}` : kind === 'nonworld' && st.lay ? ` · instance in ${st.lay.name}` : '';
  toast(`${st.clone ? 'Copied ' + st.clone + ' as' : 'Inserted'} ${name}${where} — save to write objectTypes/${name}.json`, { icon: 'check',
    action: inst ? { label: 'Show in layout', fn: () => openLayoutView({ layout: place.lay.name, uid: inst.uid }) } : null });
  if (st.after) st.after(name);
}
function addNonworld(name, lay, raw) { // the one instance a JSON / Dictionary / Array object keeps in a layout
  const P = S.proj; const nw = lay.data['nonworld-instances'] || (lay.data['nonworld-instances'] = []);
  const inst = { type: name, properties: {}, uid: allUids(P) + 1, sid: crSid(), tags: '', instanceVariables: {} };
  if (raw) { nw.push(inst); return; }
  pjChange('Added ' + name + ' to ' + lay.name, () => { nw.push(inst); });
}

/* =========================================================================================
   Layout View: an Objects tab to place any object type (drag, double-click or right-click)
   ========================================================================================= */
function lvViewCentre() { const st = lvStageRect(); if (LVU.mode === '3d') return [LV.lay.data.width / 2, LV.lay.data.height / 2]; return lvToWorld(st.left + st.width / 2, st.top + st.height / 2); }
function lvTargetLayer() {
  if (!LV) return null;
  const ok = L => L && !L.locked && !LV.lockL.has(L.sid) && !LV.hideL.has(L.sid);
  if (LV.selL != null) { const L = layerBySid(LV.lay, LV.selL); if (ok(L)) return L; }
  for (const u of LV.sel) { const L = lvLayerOf(u); if (ok(L)) return L; }
  if (LVU.placeL) { const L = layerBySid(LV.lay, LVU.placeL); if (ok(L)) return L; }
  const all = lvLayers(LV.lay).map(x => x.L).filter(ok);
  return all.length ? defaultLayer({ data: { layers: all } }) || all[all.length - 1] : null;
}
function lvPlaceType(name, x, y, layerSid, o = {}) {
  if (!LV) return;
  const L = layerSid != null ? layerBySid(LV.lay, layerSid) : lvTargetLayer();
  if (!L) return lvToast('Every layer is locked or hidden');
  if (L.locked || LV.lockL.has(L.sid)) return lvToast(L.name + ' is locked');
  if (LVU.snap) { x = Math.round(x / LVU.gsize) * LVU.gsize; y = Math.round(y / LVU.gsize) * LVU.gsize; }
  const uid = lvNewUid();
  lvBlur(); lvBegin([uid]);
  const { inst, pv } = newInstance(name, x, y, LV.lay, { ...o, uid });
  (L.instances || (L.instances = [])).push(inst);
  if (pv) LV.lay.prev.set(uid, pv);
  lvEnd(`Placed ${name}`);
  LV.sel = new Set([uid]); LV.selL = null; LVU.placeL = L.sid; lvSaveU();
  lvRefresh(); lvSelChanged();
  lvToast(`Placed ${name} on ${L.name}`);
  return uid;
}
{ const base = lvShell; lvShell = function () {
    const el = base();
    const left = el.querySelector('.lv-left'); const ph = left.querySelector('.lv-ph');
    const tab = (id, label, n) => h('button', { class: 'lv-ltab' + ((LVU.ltab || 'layers') === id ? ' on' : ''), 'data-tab': id, onclick: () => { LVU.ltab = id; lvSaveU(); left.dataset.tab = id; $$('#lv .lv-ltab').forEach(b => b.classList.toggle('on', b.dataset.tab === id)); if (id === 'objects') lvObjs(); } }, label, h('span', { class: 'lv-dim' }, n));
    const worldTypes = [...S.proj.types.keys()].filter(isWorldType);
    ph.replaceChildren(tab('layers', 'Layers', lvLayers(LV.lay).length), tab('objects', 'Objects', worldTypes.length), h('span', { class: 'sp' }),
      h('button', { class: 'lv-ib sm', title: 'Insert New Object… (or double-click empty space)', onclick: () => openInsertObject({ lv: true }) }, ic('plus')));
    left.dataset.tab = LVU.ltab || 'layers';
    left.append(h('div', { class: 'lv-objs' }));
    const stage = el.querySelector('.lv-stage');
    stage.addEventListener('dragover', e => { if (![...e.dataTransfer.types].includes('application/x-c3s-type')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; stage.classList.add('lv-dropping'); });
    stage.addEventListener('dragleave', e => { if (e.target === stage || !stage.contains(e.relatedTarget)) stage.classList.remove('lv-dropping'); });
    stage.addEventListener('drop', e => {
      const name = e.dataTransfer.getData('application/x-c3s-type'); stage.classList.remove('lv-dropping'); if (!name) return; e.preventDefault();
      const at = LVU.mode === '3d' ? [LV.lay.data.width / 2, LV.lay.data.height / 2] : lvToWorld(e.clientX, e.clientY);
      lvPlaceType(name, at[0], at[1]);
      if (LVU.mode === '3d') lvToast('Placed in the middle of the layout — switch to 2D to drop it exactly');
    });
    stage.addEventListener('dblclick', e => { if (lvHit(e) != null || LV.tool !== 'select') return; openInsertObject({ lv: true, at: LVU.mode === '3d' ? null : lvToWorld(e.clientX, e.clientY) }); });
    if ((LVU.ltab || 'layers') === 'objects') requestAnimationFrame(lvObjs);
    return el;
  }; }
{ const base = lvRefresh; lvRefresh = function () { base(); if (LV && (LVU.ltab || 'layers') === 'objects') lvObjs(); }; }
function lvObjs() {
  const box = $('#lv .lv-objs'); if (!box || !LV) return;
  const P = S.proj; const q = (box.querySelector('input') || {}).value || '';
  const L = lvTargetLayer();
  const names = [...P.types.keys()].filter(isWorldType).sort((a, b) => a.localeCompare(b));
  const here = new Map(); for (const { L: l } of lvLayers(LV.lay)) for (const o of l.instances || []) here.set(o.type, (here.get(o.type) || 0) + 1);
  const thumbs = new Map(); for (const l of [LV.lay, ...(P.layouts || [])]) for (const { L: x } of lvLayers(l)) for (const o of x.instances || []) if (!thumbs.has(o.type)) { const v = (o.properties && o.properties[PV]) || (l.prev && l.prev.get(o.uid)); if (v) thumbs.set(o.type, v); }
  const layerSel = h('select', { class: 'lv-osel', title: 'New objects go on this layer', onchange: e => { LVU.placeL = +e.target.value; LV.selL = null; lvSaveU(); } },
    ...lvLayers(LV.lay).slice().reverse().map(({ L: x, d }) => h('option', { value: x.sid, selected: L && x.sid === L.sid, disabled: x.locked || LV.lockL.has(x.sid) }, '  '.repeat(d) + x.name)));
  const input = h('input', { placeholder: 'Find an object type', spellcheck: 'false', value: q, oninput: () => fillList() });
  const list = h('div', { class: 'lv-olist' });
  const fillList = () => {
    const f = input.value.trim().toLowerCase(); list.replaceChildren();
    const shown = names.filter(n => !f || n.toLowerCase().includes(f));
    const inUse = shown.filter(n => here.has(n)), rest = shown.filter(n => !here.has(n));
    const row = n => {
      const t = P.types.get(n); const p = plugInfo(t['plugin-id']); const pv = thumbs.get(n);
      const r = h('div', { class: 'lv-orow', draggable: 'true', title: `Drag onto the layout, or double-click to place it in the middle of the view\n${p.name}`, ondblclick: () => { const c = lvViewCentre(); lvPlaceType(n, c[0], c[1]); } },
        h('span', { class: 'lv-oth', style: { '--h': p.hue } }, pv ? h('img', { src: lvURL(pv), alt: '', draggable: 'false' }) : ic(p.icon)),
        h('span', { class: 'lv-on' }, n), h('span', { class: 'lv-oc', title: here.get(n) ? `${here.get(n)} in this layout` : 'None in this layout' }, here.get(n) || ''),
        h('button', { class: 'lv-oadd', title: 'Place in the middle of the view', onclick: e => { e.stopPropagation(); const c = lvViewCentre(); lvPlaceType(n, c[0], c[1]); } }, ic('plus')));
      r.addEventListener('dragstart', e => { e.dataTransfer.setData('application/x-c3s-type', n); e.dataTransfer.effectAllowed = 'copy'; const im = r.querySelector('.lv-oth'); if (im) e.dataTransfer.setDragImage(im, 14, 14); });
      r.addEventListener('contextmenu', e => { e.preventDefault(); menu(atMouse(e), [
        { label: 'Place in the middle of the view', icon: 'plus', onClick: () => { const c = lvViewCentre(); lvPlaceType(n, c[0], c[1]); } },
        here.get(n) ? { label: `Select all ${here.get(n)} in this layout`, icon: 'cursor', onClick: () => { LV.sel = new Set(); for (const { L: x } of lvLayers(LV.lay)) for (const o of x.instances || []) if (o.type === n && !lvLocked(o.uid)) LV.sel.add(o.uid); LV.selL = null; lvSelChanged(); lvFrame([...LV.sel]); } } : null,
        { label: 'Copy this object type…', icon: 'clone', onClick: () => openInsertObject({ lv: true, clone: n }) }].filter(Boolean)); });
      return r;
    };
    if (inUse.length) { list.append(h('div', { class: 'lv-ogh' }, 'In this layout', h('span', null, inUse.length))); inUse.forEach(n => list.append(row(n))); }
    if (rest.length) { list.append(h('div', { class: 'lv-ogh' }, inUse.length ? 'Not placed here yet' : 'Object types', h('span', null, rest.length))); rest.forEach(n => list.append(row(n))); }
    if (!shown.length) list.append(h('div', { class: 'lv-oempty' }, f ? 'No object type matches' : 'No object types yet'));
  };
  box.replaceChildren(
    h('div', { class: 'lv-filter' }, ic('search'), input),
    h('div', { class: 'lv-oplace' }, h('span', null, 'Place on'), layerSel),
    list,
    h('button', { class: 'lv-onew', onclick: () => openInsertObject({ lv: true }) }, ic('plus'), 'Insert New Object…'));
  fillList();
}
function lvCtxExtra(e, at, top) { // Layout View right-click: place an object here / insert a new one here
  if (LVU.mode === '3d') return [];
  const w = lvToWorld(e.clientX, e.clientY);
  const names = [...S.proj.types.keys()].filter(isWorldType).sort((a, b) => a.localeCompare(b));
  const recent = (LVU.recentPlace || []).filter(n => names.includes(n)).slice(0, 5);
  const pick = n => { LVU.recentPlace = [n, ...(LVU.recentPlace || []).filter(x => x !== n)].slice(0, 8); lvSaveU(); lvPlaceType(n, w[0], w[1]); };
  return [
    { label: 'Insert New Object Here…', icon: 'plus', hint: 'dbl-click', onClick: () => openInsertObject({ lv: true, at: w }) },
    { label: 'Place Object Here…', icon: 'drop', onClick: () => setTimeout(() => menu(at, [
      ...recent.map(n => ({ label: n, code: true, group: 'Recent', icon: 'clock', onClick: () => pick(n) })),
      ...names.map(n => ({ label: n, code: true, group: recent.length ? 'All object types' : null, hint: shortPlugin(pluginOf(n)), onClick: () => pick(n) }))], { search: 'Find an object type…', width: 320 }), 0) },
  ];
}

/* ---------- Review Changes: list object-type changes too ---------- */
{ const base = hubChanges; hubChanges = function (main) {
    base(main);
    const P = S.proj; const pj = pjDirty(P); if (!pj.length) return;
    const B = P.pjBase; const over = pjTexts(P);
    const chips = [];
    for (const [k, v] of over) {
      if (k === 'project.c3proj') chips.push(h('span', null, 'project.c3proj'));
      else if (k.startsWith('objectTypes/')) { const n = k.slice(12, -5); chips.push(h('span', { class: v === null ? 'del' : B.types.has(n) ? '' : 'add' }, (v === null ? '− ' : B.types.has(n) ? '' : '+ ') + n)); }
      else if (k.startsWith('families/')) chips.push(h('span', null, 'family ' + k.slice(9, -5)));
      else if (k.startsWith('images/')) chips.push(h('span', { class: v === null ? 'del' : 'add' }, (v === null ? '− ' : '+ ') + k.slice(7)));
      else if (k.startsWith('layouts/') && pj.some(x => x.name === k)) chips.push(h('span', null, k.slice(8, -5) + ' · non-world objects'));
    }
    const card = h('div', { class: 'dfile' }, h('div', { class: 'dfh' }, ic('cube'), h('b', null, 'Object types'), h('span', { class: 'dstat' }, filesWord(pj.length))),
      h('div', { class: 'dbody' }, h('div', { class: 'dchips cr-chips' }, ...chips)));
    const empty = main.querySelector('.hubempty');
    if (empty) { empty.replaceWith(card); const hd = main.querySelector('.hubhead .hubtools'); if (hd && !hd.children.length) hd.append(h('button', { class: 'btn3d sm', onclick: async () => { await save(); hubRender(); } }, ic('save'), 'Save all')); }
    else main.append(card);
  }; }

/* =========================================================================================
   conditions and actions, Construct's way: pick the object, then the condition / action, then its parameters
   The catalog holds what both Construct and your Unity converter understand:
   v: 1 = seen in your own projects (exact ids and parameter keys); the rest come from C3Converter.java.
   ========================================================================================= */
const PA = (key, type, dflt, label, choices) => ({ key, type, dflt, label: label || key, choices });
const ACES = [];
const defAce = (k, on, id, name, cat, say, params = [], o = {}) => ACES.push({ k, on, id, name, cat, say, params, ...o });
const pObj = PA('object', 'obj', '', 'Object'), pVar = PA('variable', 'var', '', 'Variable'), pCmp = PA('comparison', 'cmp', 0, 'Comparison'), pTag = PA('tag', 'str', '""', 'Tag');
const TWEEN_EASES = ['linear', 'easeinquad', 'easeoutquad', 'easeinoutquad', 'easeincubic', 'easeoutcubic', 'easeinoutcubic', 'easeinsine', 'easeoutsine', 'easeinoutsine', 'easeinback', 'easeoutback', 'easeinoutback', 'easeinelastic', 'easeoutelastic', 'easeinoutelastic', 'easeinbounce', 'easeoutbounce', 'easeinoutbounce'];
// System conditions
defAce('c', 'System', 'on-start-of-layout', 'On start of layout', 'Start', 'the layout starts', [], { v: 1, trig: 1, d: 'Runs once, when the layout starts.', u: 'Intro ops' });
defAce('c', 'System', 'every-tick', 'Every tick', 'Time', 'every tick', [], { d: 'Runs every frame.', u: 'A TickEvent' });
defAce('c', 'System', 'every-x-seconds', 'Every X seconds', 'Time', 'every {interval-seconds} seconds', [PA('interval-seconds', 'num', '1', 'Interval (seconds)')], { v: 1, d: 'Runs again and again, this often.', u: 'A TickEvent every N s' });
defAce('c', 'System', 'compare-time', 'Compare time', 'Time', 'time {comparison} {time-seconds} s', [PA('comparison', 'cmp', 4, 'Comparison'), PA('time-seconds', 'num', '1', 'Time (seconds)')], { d: 'Seconds since the layout started.', u: 'A time guard' });
defAce('c', 'System', 'on-signal', 'On signal', 'Signals', 'signal {tag} fires', [pTag], { v: 1, trig: 1, d: 'Runs when a Signal action with this tag fires.', u: 'SignalListeners' });
defAce('c', 'System', 'compare-eventvar', 'Compare variable', 'Variables', '{variable} {comparison} {value}', [pVar, pCmp, PA('value', 'expr', '0', 'Value')], { v: 1, d: 'Checks a global or local variable.', u: 'A compare guard' });
defAce('c', 'System', 'compare-boolean-eventvar', 'Is boolean set', 'Variables', '{variable} is true', [pVar], { d: 'True when the boolean is set. Invert it for “is false”.', u: 'A bool guard' });
defAce('c', 'System', 'compare-two-values', 'Compare two values', 'Variables', '{first-value} {comparison} {second-value}', [PA('first-value', 'expr', '', 'First value'), pCmp, PA('second-value', 'expr', '', 'Second value')], { v: 1, d: 'Compares any two expressions.', u: 'A compare guard (or PickByEvaluate for Obj.prop)' });
defAce('c', 'System', 'is-between-values', 'Is between values', 'Variables', '{lower-bound} ≤ {value} ≤ {upper-bound}', [PA('value', 'expr', '', 'Value'), PA('lower-bound', 'expr', '0', 'Lower bound'), PA('upper-bound', 'expr', '1', 'Upper bound')], { d: 'The value must be a variable name.', u: 'A between guard' });
defAce('c', 'System', 'is-number-nan', 'Is NaN', 'Variables', '{number} is not a number', [PA('number', 'expr', '', 'Number')], { u: 'An isnan guard' });
defAce('c', 'System', 'else', 'Else', 'Flow', 'else', [], { v: 1, d: 'Runs when the event above did not. Must be the only condition.', u: 'Structural' });
defAce('c', 'System', 'trigger-once-while-true', 'Trigger once while true', 'Flow', 'only once while true', [], { d: 'Runs the first time the other conditions become true.', u: 'TickEvent “once”' });
defAce('c', 'System', 'repeat', 'Repeat', 'Flow', 'repeat {count} times', [PA('count', 'num', '2', 'Count')], { d: 'Runs the actions this many times.', u: 'Repeat' });
defAce('c', 'System', 'for', 'For', 'Flow', 'for {name} from {start-index} to {end-index}', [PA('name', 'str', '"i"', 'Loop name'), PA('start-index', 'num', '0', 'Start index'), PA('end-index', 'num', '9', 'End index')], { d: 'A counted loop; loopindex(name) reads the counter.', u: 'For' });
defAce('c', 'System', 'for-each', 'For each', 'Flow', 'for each {object}', [pObj], { d: 'Runs once per instance of the object.', u: 'ForEach' });
defAce('c', 'System', 'for-each-ordered', 'For each (ordered)', 'Flow', 'for each {object} by {expression} {order}', [pObj, PA('expression', 'expr', '', 'Order by'), PA('order', 'choice', 'ascending', 'Order', ['ascending', 'descending'])], { u: 'ForEach ordered' });
defAce('c', 'System', 'pick-all', 'Pick all', 'Pick instances', 'pick all {object}', [pObj], { d: 'Resets picking to every instance.', u: 'PickAll' });
defAce('c', 'System', 'pick-by-comparison', 'Pick by comparison', 'Pick instances', 'pick {object} where {expression} {comparison} {value}', [pObj, PA('expression', 'expr', '', 'Expression'), pCmp, PA('value', 'expr', '0', 'Value')], { u: 'PickByComparison' });
defAce('c', 'System', 'pick-by-evaluate', 'Pick by evaluate', 'Pick instances', 'pick {object} where {expression}', [pObj, PA('expression', 'expr', '', 'Expression')], { u: 'PickByEvaluate' });
defAce('c', 'System', 'pick-nth-instance', 'Pick nth instance', 'Pick instances', 'pick {object} number {index}', [pObj, PA('index', 'num', '0', 'Instance (0 = first)')], { u: 'PickNthInstance' });
defAce('c', 'System', 'pick-random-instance', 'Pick random instance', 'Pick instances', 'pick a random {object}', [pObj], { u: 'PickRandomInstance' });
defAce('c', 'System', 'pick-highest', 'Pick highest', 'Pick instances', 'pick the {object} with the highest {expression}', [pObj, PA('expression', 'expr', '', 'Expression')], { u: 'PickByHighestLowest' });
defAce('c', 'System', 'pick-lowest', 'Pick lowest', 'Pick instances', 'pick the {object} with the lowest {expression}', [pObj, PA('expression', 'expr', '', 'Expression')], { u: 'PickByHighestLowest' });
// System actions
defAce('a', 'System', 'set-eventvar-value', 'Set value', 'Variables', 'set {variable} to {value}', [pVar, PA('value', 'expr', '0', 'Value')], { v: 1, u: 'VariableAction set' });
defAce('a', 'System', 'add-to-eventvar', 'Add to', 'Variables', 'add {value} to {variable}', [pVar, PA('value', 'expr', '1', 'Value')], { v: 1, u: 'VariableAction add' });
defAce('a', 'System', 'subtract-from-eventvar', 'Subtract from', 'Variables', 'subtract {value} from {variable}', [pVar, PA('value', 'expr', '1', 'Value')], { u: 'VariableAction subtract' });
defAce('a', 'System', 'set-boolean-eventvar', 'Set boolean', 'Variables', 'set {variable} to {value}', [pVar, PA('value', 'choice', 'true', 'Value', ['true', 'false'])], { v: 1, u: 'VariableAction set' });
defAce('a', 'System', 'wait', 'Wait', 'Time', 'wait {seconds} seconds', [PA('seconds', 'num', '0.5', 'Seconds'), PA('use-timescale', 'bool', true, 'Use time scale')], { v: 1, d: 'Pauses the rest of this event.', u: 'Delay (ms)' });
defAce('a', 'System', 'set-time-scale', 'Set time scale', 'Time', 'set time scale to {time-scale}', [PA('time-scale', 'num', '1', 'Time scale')], { u: 'SetTimeScale' });
defAce('a', 'System', 'signal', 'Signal', 'Signals', 'signal {tag}', [pTag], { d: 'Fires every On signal with this tag.', u: 'Signal' });
defAce('a', 'System', 'wait-for-signal', 'Wait for signal', 'Signals', 'wait for signal {tag}', [pTag], { u: 'WaitForSignal' });
defAce('a', 'System', 'stop-loop', 'Stop loop', 'Flow', 'stop the loop', [], { u: 'StopLoop' });
defAce('a', 'System', 'go-to-layout', 'Go to layout', 'Layout', 'go to layout {layout}', [PA('layout', 'layout', '', 'Layout')], { u: 'LoadLevel' });
defAce('a', 'System', 'restart-layout', 'Restart layout', 'Layout', 'restart the layout', [], { u: 'RestartLayout' });
// every world object (bundle objects, Sprites, Text…) and families
defAce('c', 'object', 'on-collision-with-another-object', 'On collision with another object', 'Collisions', 'collides with {object}', [pObj], { v: 1, trig: 1, d: 'Runs the moment the two touch.', u: 'Actions[obj].OnCollide' });
defAce('c', 'object', 'is-overlapping-another-object', 'Is overlapping another object', 'Collisions', 'is overlapping {object}', [pObj], { v: 1, d: 'True while the two overlap.', u: 'OnTriggerCollide' });
defAce('c', 'object', 'compare-x', 'Compare X', 'Size & position', 'X {comparison} {x-co-ordinate}', [pCmp, PA('x-co-ordinate', 'num', '0', 'X')], { u: 'PickByEvaluate .X' });
defAce('c', 'object', 'compare-y', 'Compare Y', 'Size & position', 'Y {comparison} {y-co-ordinate}', [pCmp, PA('y-co-ordinate', 'num', '0', 'Y')], { u: 'PickByEvaluate .Y' });
defAce('c', 'object', 'compare-width', 'Compare width', 'Size & position', 'width {comparison} {width}', [pCmp, PA('width', 'num', '0', 'Width')], { u: 'PickByEvaluate .Width' });
defAce('c', 'object', 'compare-height', 'Compare height', 'Size & position', 'height {comparison} {height}', [pCmp, PA('height', 'num', '0', 'Height')], { u: 'PickByEvaluate .Height' });
defAce('c', 'object', 'is-outside-layout', 'Is outside layout', 'Size & position', 'is outside the layout', [], { u: 'PickByEvaluate bounds' });
defAce('c', 'object', 'compare-angle', 'Compare angle', 'Angle', 'angle {comparison} {angle}', [pCmp, PA('angle', 'num', '0', 'Angle')], { u: 'PickByEvaluate .Angle' });
defAce('c', 'object', 'is-between-angles', 'Is between angles', 'Angle', 'angle between {first-angle}° and {second-angle}°', [PA('first-angle', 'num', '0', 'First angle'), PA('second-angle', 'num', '90', 'Second angle')], { u: 'PickByEvaluate IsBetweenAngles' });
defAce('c', 'object', 'is-visible', 'Is visible', 'Appearance', 'is visible', [], { u: 'PickByEvaluate .Visible' });
defAce('c', 'object', 'compare-opacity', 'Compare opacity', 'Appearance', 'opacity {comparison} {opacity}', [pCmp, PA('opacity', 'num', '100', 'Opacity')], { u: 'PickByEvaluate .Opacity' });
defAce('c', 'object', 'on-animation-finished', 'On animation finished', 'Animations', 'animation {animation} finished', [PA('animation', 'str', '"Animation 1"', 'Animation')], { trig: 1, plug: ['Sprite', 'kononabundleobject'], u: 'animation_finished listener' });
defAce('a', 'object', 'set-visible', 'Set visible', 'Appearance', 'set {visibility}', [PA('visibility', 'choice', 'visible', 'Visibility', ['visible', 'invisible', 'toggle'])], { v: 1, u: 'SetActive' });
defAce('a', 'object', 'set-position', 'Set position', 'Size & position', 'move to ({x}, {y})', [PA('x', 'num', '0', 'X'), PA('y', 'num', '0', 'Y')], { v: 1, u: 'SetPosition' });
defAce('a', 'object', 'set-position-to-another-object', 'Set position to another object', 'Size & position', 'move to {object} (image point {image-point-optional})', [pObj, PA('image-point-optional', 'num', '0', 'Image point')], { u: 'SetPositionToObject' });
defAce('a', 'object', 'move-at-angle', 'Move at angle', 'Size & position', 'move {distance} px at {angle}°', [PA('angle', 'num', '0', 'Angle'), PA('distance', 'num', '100', 'Distance')], { u: 'MoveAtAngle' });
defAce('a', 'object', 'move-forward', 'Move forward', 'Size & position', 'move forward {distance} px', [PA('distance', 'num', '100', 'Distance')], { u: 'MoveAtAngle (own angle)' });
defAce('a', 'object', 'set-angle', 'Set angle', 'Angle', 'set angle to {angle}°', [PA('angle', 'num', '0', 'Angle')], { u: 'SetAngle' });
defAce('a', 'object', 'rotate-clockwise', 'Rotate clockwise', 'Angle', 'rotate {degrees}° clockwise', [PA('degrees', 'num', '15', 'Degrees')], { u: 'RotateBy' });
defAce('a', 'object', 'rotate-counter-clockwise', 'Rotate counter-clockwise', 'Angle', 'rotate {degrees}° counter-clockwise', [PA('degrees', 'num', '15', 'Degrees')], { u: 'RotateBy (negative)' });
defAce('a', 'object', 'rotate-toward-angle', 'Rotate toward angle', 'Angle', 'rotate {degrees}° toward {angle}°', [PA('degrees', 'num', '5', 'Step (degrees)'), PA('angle', 'num', '0', 'Target angle')], { u: 'RotateToward' });
defAce('a', 'object', 'rotate-toward-position', 'Rotate toward position', 'Angle', 'rotate {degrees}° toward ({x}, {y})', [PA('degrees', 'num', '5', 'Step (degrees)'), PA('x', 'num', '0', 'X'), PA('y', 'num', '0', 'Y')], { u: 'RotateToward' });
defAce('a', 'object', 'destroy', 'Destroy', 'Misc', 'destroy', [], { u: 'DestroyObject' });
defAce('a', 'object', 'set-instvar-value', 'Set instance variable', 'Instance variables', 'set {instance-variable} to {value}', [PA('instance-variable', 'instvar', '', 'Instance variable'), PA('value', 'expr', '0', 'Value')], { iv: 1, u: 'SetInstanceVariable' });
defAce('a', 'object', 'add-to-instvar', 'Add to instance variable', 'Instance variables', 'add {value} to {instance-variable}', [PA('instance-variable', 'instvar', '', 'Instance variable'), PA('value', 'expr', '1', 'Value')], { iv: 1, u: 'AddInstanceVariable' });
defAce('a', 'object', 'subtract-from-instvar', 'Subtract from instance variable', 'Instance variables', 'subtract {value} from {instance-variable}', [PA('instance-variable', 'instvar', '', 'Instance variable'), PA('value', 'expr', '1', 'Value')], { iv: 1, u: 'AddInstanceVariable (negative)' });
defAce('a', 'Text', 'set-text', 'Set text', 'Text', 'set text to {text}', [PA('text', 'str', '""', 'Text')], { u: 'SetText' });
// plugins
defAce('c', 'Touch', 'on-touched-object', 'On touched object', 'Touch', 'on {type} of touch on {object}', [pObj, PA('type', 'choice', 'start', 'When', ['start', 'end'])], { v: 1, trig: 1, d: 'Runs when a touch starts (or ends) on the object.', u: 'Actions[obj].OnClick / OnTouchEnd' });
defAce('c', 'Touch', 'is-touching-object', 'Is touching object', 'Touch', 'is touching {object}', [pObj], { v: 1, d: 'True while a touch is held on the object.', u: 'An isTouching guard' });
defAce('c', 'AJAX', 'on-completed', 'On completed', 'Requests', 'request {tag} completed', [pTag], { v: 1, trig: 1, u: 'AjaxListeners (success)' });
defAce('c', 'AJAX', 'on-error', 'On error', 'Requests', 'request {tag} failed', [pTag], { v: 1, trig: 1, u: 'AjaxListeners (failure)' });
defAce('a', 'AJAX', 'request-url', 'Request URL', 'Requests', 'GET {url} as {tag}', [pTag, PA('url', 'str', '"https://"', 'URL')], { v: 1, u: 'AjaxRequest GET' });
defAce('a', 'AJAX', 'post-to-url', 'Post to URL', 'Requests', '{method} {url} body {data} as {tag}', [pTag, PA('url', 'str', '"https://"', 'URL'), PA('data', 'str', '"{}"', 'Data'), PA('method', 'str', '"POST"', 'Method')], { v: 1, u: 'AjaxRequest with body' });
defAce('c', 'Json', 'for-each', 'For each entry', 'JSON', 'for each entry in {path}', [PA('path', 'str', '"."', 'Path')], { u: 'JsonForEach' });
defAce('a', 'Json', 'parse', 'Parse', 'JSON', 'parse {data}', [PA('data', 'expr', 'AJAX.LastData', 'JSON text')], { v: 1, u: 'JsonParse' });
defAce('a', 'Json', 'set-value', 'Set value', 'JSON', 'set {path} to {value}', [PA('path', 'str', '"key"', 'Path'), PA('value', 'expr', '0', 'Value')], { v: 1, u: 'JsonSetPath' });
defAce('a', 'Dictionary', 'add-key', 'Add key', 'Dictionary', 'add key {key} = {value}', [PA('key', 'str', '"key"', 'Key'), PA('value', 'expr', '0', 'Value')], { u: 'DictionaryAddKey' });
defAce('c', 'TextBox', 'on-text-changed', 'On text changed', 'Text input', 'text changed', [], { trig: 1, u: 'TextInputListeners' });
defAce('c', 'TextBox', 'on-clicked', 'On clicked', 'Text input', 'clicked', [], { trig: 1, u: 'OnClick' });
defAce('a', 'TextBox', 'set-text', 'Set text', 'Text input', 'set text to {text}', [PA('text', 'str', '""', 'Text')], { u: 'SetText' });
defAce('c', 'sliderbar', 'on-changed', 'On changed', 'Slider bar', 'value changed', [], { trig: 1, u: 'SliderBarListeners' });
defAce('a', 'sliderbar', 'set-value', 'Set value', 'Slider bar', 'set value to {value}', [PA('value', 'num', '0', 'Value')], { u: 'SetSliderValue' });
defAce('c', 'List', 'on-selection-changed', 'On selection changed', 'List', 'selection changed', [], { trig: 1, u: 'ListListeners' });
defAce('a', 'List', 'add-item', 'Add item', 'List', 'add item {item}', [PA('item', 'str', '""', 'Item')], { u: 'AddListItem' });
defAce('a', 'List', 'clear', 'Clear', 'List', 'clear', [], { u: 'ClearList' });
// behaviors
defAce('a', 'beh:Physics', 'set-immovable', 'Set immovable', 'Physics', 'set {setting}', [PA('setting', 'choice', 'movable', 'Setting', ['movable', 'immovable'])], { v: 1, u: 'SetRigidBody' });
defAce('a', 'beh:Physics', 'apply-force-at-angle', 'Apply force at angle', 'Physics', 'apply force {force} at {angle}°', [PA('force', 'num', '10', 'Force'), PA('angle', 'num', '270', 'Angle'), PA('image-point', 'num', '0', 'Image point')], { v: 1, u: 'AddForce' });
defAce('c', 'beh:Tween', 'on-tweens-finished', 'On tweens finished', 'Tween', 'tweens {tags} finished', [PA('tags', 'str', '""', 'Tags')], { trig: 1, u: 'tween_finished listener' });
defAce('a', 'beh:Tween', 'tween-two-properties', 'Tween (two properties)', 'Tween', 'tween {property} to ({end-x}, {end-y}) in {time} s', [PA('tags', 'str', '""', 'Tags'), PA('property', 'choice', 'position', 'Property', ['position']), PA('end-x', 'num', '0', 'End X'), PA('end-y', 'num', '0', 'End Y'), PA('time', 'num', '0.5', 'Time (seconds)'), PA('ease', 'choice', 'easeinoutquad', 'Ease', TWEEN_EASES), PA('destroy-on-complete', 'choice', 'no', 'Destroy on complete', ['no', 'yes']), PA('loop', 'choice', 'no', 'Loop', ['no', 'yes']), PA('ping-pong', 'choice', 'no', 'Ping pong', ['no', 'yes']), PA('repeat-count', 'num', '0', 'Repeat count')], { v: 1, u: 'DoMove' });
const ACEMAP = new Map(); for (const a of ACES) ACEMAP.set(a.k + '|' + a.on + '|' + a.id, a);
/* which catalog entry describes an existing condition / action (for drawing it in the sheet) */
function aceFor(kind, x) {
  const k = kind[0]; const oc = x.objectClass;
  if (oc === 'System') return ACEMAP.get(k + '|System|' + x.id);
  if (x.behaviorType) { const bid = behaviorIdOf(oc, x.behaviorType); return ACEMAP.get(k + '|beh:' + bid + '|' + x.id); }
  const pid = pluginOf(oc);
  return ACEMAP.get(k + '|' + pid + '|' + x.id) || ACEMAP.get(k + '|object|' + x.id) || (pid === 'TextBox' ? null : ACEMAP.get(k + '|Text|' + x.id));
}
function behaviorIdOf(oc, name) { const t = S.proj.types.get(oc) || S.proj.fams.get(oc); const b = t && (t.behaviorTypes || []).find(b => b.name === name); return b ? b.behaviorId : name; }
/* everything the picker offers for one object (or System) */
function acesOf(name, kind) {
  const k = kind === 'cond' || kind === 'event' ? 'c' : 'a';
  if (name === 'System') return ACES.filter(a => a.k === k && a.on === 'System').map(a => ({ a }));
  const t = S.proj.types.get(name) || S.proj.fams.get(name); if (!t) return [];
  const pid = t['plugin-id']; const out = [];
  for (const a of ACES) if (a.k === k && a.on === pid) out.push({ a });
  const world = S.proj.fams.has(name) || isWorldType(name);
  if (world) for (const a of ACES) if (a.k === k && (a.on === 'object' || (a.on === 'Text' && pid !== 'TextBox' && !out.some(x => x.a.id === a.id))) && (!a.plug || a.plug.includes(pid)) && (!a.iv || (t.instanceVariables || []).length)) out.push({ a });
  for (const b of t.behaviorTypes || []) for (const a of ACES) if (a.k === k && a.on === 'beh:' + b.behaviorId) out.push({ a, beh: b.name });
  return out;
}
const aceUses = (() => { let cache = null, at = 0; return () => { if (cache && at === S.undo.length + (S.histN || 0)) return cache; cache = new Map(); at = S.undo.length + (S.histN || 0);
  for (const sh of S.proj.sheets) walkEvents(sh.data.events, ev => { for (const c of ev.conditions || []) if (c.id) cache.set('c|' + c.id, (cache.get('c|' + c.id) || 0) + 1); for (const a of ev.actions || []) if (a.id) cache.set('a|' + a.id, (cache.get('a|' + a.id) || 0) + 1); });
  return cache; }; })();

/* ---------- drawing catalog conditions / actions in the sheet ---------- */
const BASE_COND = new Set(['on-start-of-layout', 'on-touched-object', 'is-touching-object', 'on-collision-with-another-object', 'is-overlapping-another-object', 'on-completed', 'on-error', 'on-signal', 'every-x-seconds', 'compare-eventvar', 'compare-two-values']);
const BASE_ACT = new Set(['set-eventvar-value', 'add-to-eventvar', 'subtract-from-eventvar', 'set-boolean-eventvar', 'toggle-boolean-eventvar', 'wait', 'request-url', 'post-to-url', 'parse', 'set-value', 'set-visible', 'set-position', 'set-immovable', 'apply-force-at-angle']);
/* the same template as plain text: Review Changes, Markdown export, the Hierarchy and search */
function sayText(x, entry) {
  const p = x.parameters || {};
  const val = d => { let v = p[d.key]; if (v == null) return '…'; if (d.type === 'cmp') return CMP[v] || '?'; if (d.type === 'str') v = c3Unlit(v) ?? v; return String(v); };
  const t = entry.say.replace(/\{([^}]+)\}/g, (m, k) => { const d = entry.params.find(q => q.key === k); return d ? val(d) : ''; }).replace(/\s+/g, ' ').trim();
  return (x.isInverted ? 'NOT ' : '') + (x.objectClass === 'System' ? t : x.objectClass + ' ' + t);
}
{ const bc = condText; condText = function (c) { const x = c && c.id && !BASE_COND.has(c.id) && aceFor('c', c); return x ? sayText(c, x) : bc(c); }; }
{ const ba = actText; actText = function (a) { const x = a && a.id && a.id !== 'set-eventvar-value' && aceFor('a', a); return x ? sayText(a, x) : ba(a); }; }
function sayNodes(x, entry) {
  const p = x.parameters || {}; // drawing never changes the data
  const out = [];
  for (const part of entry.say.split(/(\{[^}]+\})/)) {
    if (!part) continue;
    const m = part.match(/^\{(.+)\}$/);
    if (!m) { for (const w of part.split(/\s+/).filter(Boolean)) out.push(W(w)); continue; }
    const d = entry.params.find(q => q.key === m[1]); if (!d) continue;
    out.push(paramEditor(p, d, x));
  }
  return out;
}
function paramEditor(p, d, x) {
  switch (d.type) {
    case 'cmp': return cmpSel(p, d.key);
    case 'choice': return choiceSel(p, d.key, d.choices);
    case 'bool': return boolTog(p, d.key);
    case 'obj': return nameEd(p, d.key, 'obj');
    case 'var': return nameEd(p, d.key, 'var');
    case 'layout': return ed({ get: () => p[d.key], set: t => { p[d.key] = t.trim(); }, cls: 'objn', ph: 'layout', suggest: () => (S.proj.layouts || []).map(l => ({ v: l.name, hint: 'layout' })), warn: v => v && !layoutByName(v) });
    case 'instvar': return ed({ get: () => p[d.key], set: t => { p[d.key] = t.trim(); }, cls: 'var', ph: 'variable', suggest: () => ivOf(x.objectClass).map(v => ({ v: v.name, hint: v.type })), warn: v => v && !ivOf(x.objectClass).some(q => q.name === v) });
    default: return exprEd(p, d.key, { ph: d.label.toLowerCase() });
  }
}
const ivOf = name => { const t = S.proj.types.get(name) || S.proj.fams.get(name); return (t && t.instanceVariables) || []; };
{ const base = condContent; condContent = function (c) {
    if (BASE_COND.has(c.id)) return base(c);
    const e = aceFor('cond', c); if (!e) return base(c);
    const head = c.objectClass === 'System' ? [] : [nameEd(c, 'objectClass', 'obj')];
    if (c.behaviorType) head.push(h('span', { class: 'cr-beh', title: 'Behavior' }, c.behaviorType));
    return [...head, ...sayNodes(c, e)];
  }; }
{ const base = nativeAct; nativeAct = function (a) {
    if (BASE_ACT.has(a.id)) return base(a);
    const e = aceFor('act', a); if (!e) return base(a);
    const head = a.objectClass === 'System' ? [] : [nameEd(a, 'objectClass', 'obj')];
    if (a.behaviorType) head.push(h('span', { class: 'cr-beh', title: 'Behavior' }, a.behaviorType));
    const nodes = sayNodes(a, e); if (nodes[0] && nodes[0].classList.contains('w')) nodes[0].className = 'lbl';
    return [...head, ...nodes];
  }; }

/* ---------- the picker window ---------- */
let ACP = null;
const ACP_TITLE = { cond: 'Add condition', act: 'Add action', event: 'Add event' };
function openAcePicker(o) { // o = { mode: 'cond' | 'act' | 'event', ev, at, arr }
  if (!S.proj) return; closePop(); if ($('#acp')) $('#acp').remove();
  const k = o.mode === 'act' ? 'a' : 'c';
  const inEv = new Set(); if (o.ev) { for (const c of o.ev.conditions || []) { if (c.objectClass && c.objectClass !== 'System') inEv.add(c.objectClass); if (c.parameters && c.parameters.object) inEv.add(c.parameters.object); } for (const a of o.ev.actions || []) if (a.objectClass && a.objectClass !== 'System') inEv.add(a.objectClass); }
  const recent = JSON.parse(localStorage.getItem('c3s.acp.recent') || '[]').filter(n => n === 'System' || S.proj.types.has(n) || S.proj.fams.has(n));
  const first = [...inEv].find(n => S.proj.types.has(n) || S.proj.fams.has(n));
  ACP = { ...o, k, q: '', obj: o.obj || (o.mode === 'act' && first) || recent[0] || 'System', pick: null, vals: {}, inv: false, inEv: [...inEv].filter(n => S.proj.types.has(n) || S.proj.fams.has(n)), recent };
  document.documentElement.classList.add('nob-open');
  const box = h('div', { id: 'acp', tabindex: '-1', onmousedown: e => { if (e.target.id === 'acp') closeAcePicker(); } });
  box.addEventListener('keydown', acpKey);
  document.body.append(box); acpRender();
  requestAnimationFrame(() => { const q = $('#acp .cr-q input'); if (q) q.focus(); });
}
function closeAcePicker() { const b = $('#acp'); if (b) b.remove(); if (!$('#nob')) document.documentElement.classList.remove('nob-open'); ACP = null; }
function acpObjects() { // [{ name, group }]
  const P = S.proj; const q = ACP.q.trim().toLowerCase(); const seen = new Set(); const out = [];
  const add = (name, group) => { if (seen.has(name)) return; seen.add(name); out.push({ name, group }); };
  const all = ['System', ...P.types.keys(), ...P.fams.keys()].map(n => n.toLowerCase());
  const w = q.split(/\s+/).find(x => x && all.some(n => n.includes(x))); // the word that names an object, if any
  const ok = n => w ? n.toLowerCase().includes(w) : !q || acpList(n).length > 0; // no object named: the objects that have a match
  if (ok('System')) add('System', '');
  if (q && !w) for (const n of [...P.types.keys(), ...P.fams.keys()].sort()) if (acpList(n).some(x => x.kind === 'ace' && x.best)) add(n, 'Best matches'); // a Construct condition / action by that name
  for (const n of ACP.inEv) if (ok(n)) add(n, 'In this event');
  for (const n of ACP.recent) if (n !== 'System' && ok(n)) add(n, 'Recent');
  for (const n of [...P.fams.keys()].sort()) if (ok(n)) add(n, 'Families');
  const singles = [], data = [], world = [];
  for (const [n, t] of [...P.types].sort((a, b) => a[0].localeCompare(b[0]))) { if (!ok(n)) continue; if (t['singleglobal-inst']) singles.push(n); else if (isWorldType(n)) world.push(n); else data.push(n); }
  singles.forEach(n => add(n, 'Input & web')); data.forEach(n => add(n, 'Data')); world.forEach(n => add(n, 'Objects'));
  return out;
}
function acpList(name = ACP.obj) { // what the middle column shows for the chosen object
  const q = ACP.q.trim().toLowerCase(); const out = [];
  const rest = q.split(/\s+/).filter(x => x && !name.toLowerCase().includes(x)); // “button3 visible” → the object, then its actions
  const hit = s => rest.every(x => s.toLowerCase().includes(x));
  for (const x of acesOf(name, ACP.mode)) if (hit(x.a.name + ' ' + (x.a.d || '') + ' ' + x.a.id + ' ' + x.a.cat)) out.push({ kind: 'ace', ...x, group: x.beh ? x.beh + ' (behavior)' : x.a.cat });
  if (ACP.k === 'a') {
    if (name === 'System') for (const f of SRC.funcs()) if (hit(f.v + ' call function')) out.push({ kind: 'fn', name: f.v, hint: f.hint, group: 'Call function' });
    if (name === 'System' || S.proj.fams.has(name) || isWorldType(name)) {
      const counts = S.ix.ops;
      const gi = g => { const i = OPGROUPS.indexOf(g); return i < 0 ? 99 : i; };
      const ops = OPS.filter(o => hit(o.n + ' ' + o.g + ' unity op ' + o.d)).map(o => ({ kind: 'op', op: o, group: 'Unity ops · ' + o.g, n: counts.get(o.n) || 0 }));
      ops.sort((x, y) => gi(x.op.g) - gi(y.op.g) || x.op.g.localeCompare(y.op.g) || y.n - x.n || x.op.n.localeCompare(y.op.n)); // one header per group, most used first
      out.push(...ops);
    }
  }
  if (rest.length) { // names that contain the words first; the rest only matched a description
    for (const x of out) { const nm = (x.kind === 'ace' ? x.a.name + ' ' + x.a.id : x.kind === 'fn' ? x.name : x.op.n).toLowerCase(); x.best = rest.every(r => nm.includes(r)); }
    out.sort((x, y) => (y.best ? 1 : 0) - (x.best ? 1 : 0));
  }
  return out;
}
const acpKey_ = x => !x ? '' : x.kind === 'ace' ? 'ace|' + x.a.id + '|' + (x.beh || '') : x.kind === 'fn' ? 'fn|' + x.name : 'op|' + x.op.n;
function acpRender() {
  const box = $('#acp'); if (!box || !ACP) return;
  const P = S.proj;
  const objs = acpObjects();
  if (!objs.some(o => o.name === ACP.obj) && objs.length) { ACP.obj = objs[0].name; ACP.pick = null; }
  const list = acpList();
  if (ACP.pick && !list.some(x => acpKey_(x) === acpKey_(ACP.pick))) ACP.pick = null;
  if (!ACP.pick && list.length && ACP.q) ACP.pick = list[0];
  const q = h('label', { class: 'cr-q' }, ic('search'), h('input', { placeholder: ACP.k === 'a' ? 'Search objects, actions and Unity ops' : 'Search objects and conditions', value: ACP.q, spellcheck: 'false',
    oninput: e => { ACP.q = e.target.value; ACP.pick = null; acpRender(); const i = $('#acp .cr-q input'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }));
  // objects
  const oc = h('div', { class: 'acp-objs' }); let g = null;
  for (const o of objs) {
    if (o.group !== g) { g = o.group; if (g) oc.append(h('div', { class: 'cr-gh' }, g)); }
    const t = P.types.get(o.name) || P.fams.get(o.name);
    const p = o.name === 'System' ? { icon: 'gear', hue: 220, short: 'Construct' } : P.fams.has(o.name) ? { ...plugInfo(t['plugin-id']), icon: 'family', short: 'family' } : plugInfo(t['plugin-id']);
    oc.append(h('button', { class: 'acp-obj' + (ACP.obj === o.name ? ' on' : ''), onclick: () => { ACP.obj = o.name; ACP.pick = null; acpRender(); }, ondblclick: () => { const l = acpList(); if (l.length) { ACP.pick = l[0]; acpRender(); } } },
      plugTile(p, 24), h('span', { class: 'acp-on' }, o.name), h('small', null, p.short || '')));
  }
  if (!objs.length) oc.append(h('div', { class: 'cr-none sm' }, 'No object matches'));
  // conditions / actions
  const lc = h('div', { class: 'acp-list' }); g = null;
  const uses = aceUses();
  let opGroupsShown = 0;
  for (const x of list) {
    if (x.group !== g) {
      g = x.group;
      if (x.kind === 'op' && !ACP.q) { opGroupsShown++; if (opGroupsShown === 1) lc.append(h('div', { class: 'cr-gh big' }, 'Unity ops', h('small', null, ACP.obj === 'System' ? 'execute_bundle_operation with no target' : 'execute_bundle_operation on ' + ACP.obj))); }
      lc.append(h('div', { class: 'cr-gh' + (x.kind === 'op' ? ' op' : '') }, x.kind === 'op' ? h('span', { class: 'u-sq', style: { background: groupColor(x.op.g) } }) : null, x.kind === 'op' ? x.op.g : g));
    }
    const on = acpKey_(ACP.pick) === acpKey_(x);
    let row;
    if (x.kind === 'ace') {
      const n = uses.get(ACP.k + '|' + x.a.id) || 0;
      row = h('button', { class: 'acp-item' + (on ? ' on' : '') },
        h('span', { class: 'acp-ii' + (x.a.trig ? ' trig' : '') }, ic(x.a.trig ? 'bolt' : ACP.k === 'a' ? 'play' : 'check')),
        h('span', { class: 'acp-it' }, h('b', null, x.a.name), h('small', null, x.a.d || ('Unity: ' + (x.a.u || 'converted')))),
        h('span', { class: 'cr-tb' }, x.a.v ? h('span', { class: 'cr-b ok', title: 'Used in your projects: exact Construct id and parameters' }, ic('check')) : null, n ? h('span', { class: 'cr-b n', title: 'Uses in this project' }, n + '×') : null));
    } else if (x.kind === 'fn') row = h('button', { class: 'acp-item' + (on ? ' on' : '') }, h('span', { class: 'acp-ii fn' }, ic('fn')), h('span', { class: 'acp-it' }, h('b', { class: 'mono' }, x.name), h('small', null, x.hint)));
    else row = h('button', { class: 'acp-item' + (on ? ' on' : '') }, h('span', { class: 'acp-ii', style: { background: groupColor(x.op.g) } }, ic('layers')), h('span', { class: 'acp-it' }, h('b', null, x.op.n), h('small', null, x.op.d.split('. ')[0])), x.n ? h('span', { class: 'cr-b n' }, x.n + '×') : null);
    row.addEventListener('click', () => { if (acpKey_(ACP.pick) !== acpKey_(x)) { ACP.pick = x; ACP.vals = {}; ACP.inv = false; acpRender(); } });
    row.addEventListener('dblclick', () => { ACP.pick = x; if (!acpProblem()) acpAdd(); else acpRender(); });
    lc.append(row);
  }
  if (!list.length) lc.append(h('div', { class: 'cr-none' }, ic('search'), h('b', null, ACP.q ? 'Nothing matches' : 'Nothing here'), h('p', null, ACP.q ? 'Try another word or another object.' : `${ACP.obj} has no ${ACP.k === 'a' ? 'actions' : 'conditions'} that Construct and Unity both understand.`)));
  const steps = h('div', { class: 'acp-steps' }, ...[['1', 'Object', ACP.obj], ['2', ACP.k === 'a' ? 'Action' : 'Condition', ACP.pick ? (ACP.pick.kind === 'ace' ? ACP.pick.a.name : ACP.pick.kind === 'fn' ? ACP.pick.name : ACP.pick.op.n) : '—'], ['3', 'Parameters', '']].map(([n, l, v], i) => h('span', { class: 'acp-step' + ((i === 0) || (i === 1 && ACP.pick) || (i === 2 && ACP.pick) ? ' done' : '') }, h('i', null, n), h('b', null, l), v ? h('small', null, v) : null)));
  const win = h('div', { class: 'cr-win acp-win' },
    h('div', { class: 'cr-head' }, h('span', { class: 'cr-hi' }, ic(ACP.k === 'a' ? 'play' : 'bolt')), h('div', null, h('h2', null, ACP_TITLE[ACP.mode]), steps), h('span', { class: 'sp' }), q, h('button', { class: 'cr-x', title: 'Close (Esc)', onclick: closeAcePicker }, ic('x'))),
    h('div', { class: 'acp-body' }, oc, lc, acpParams()));
  box.replaceChildren(win);
  for (const el of box.querySelectorAll('.acp-obj.on, .acp-item.on')) el.scrollIntoView({ block: 'nearest' });
}
function acpProblem() {
  const x = ACP && ACP.pick; if (!x) return 'Pick a ' + (ACP.k === 'a' ? 'action' : 'condition');
  if (x.kind !== 'ace') return '';
  for (const d of x.a.params) { const v = acpVal(d); if ((d.type === 'obj' || d.type === 'var' || d.type === 'instvar' || d.type === 'layout') && !String(v).trim()) return d.label + ' is empty'; }
  if (x.a.id === 'else' && ACP.mode === 'cond' && ACP.ev && (ACP.ev.conditions || []).length) return 'Else must be the only condition — use Add event';
  return '';
}
const acpVal = d => d.key in ACP.vals ? ACP.vals[d.key] : d.dflt;
function acpParams() {
  const d = h('div', { class: 'cr-det acp-det' }); const x = ACP.pick; const P = S.proj;
  if (!x) { put(d, h('div', { class: 'cr-none' }, ic(ACP.k === 'a' ? 'play' : 'bolt'), h('b', null, 'Pick ' + (ACP.k === 'a' ? 'an action' : 'a condition')), h('p', null, ACP.mode === 'event' ? 'The new event starts with it. You add actions next.' : 'Double-click one to add it straight away.'))); return d; }
  if (x.kind === 'op') {
    const info = x.op;
    put(d, h('div', { class: 'cr-dh' }, h('span', { class: 'cr-pi', style: { background: groupColor(info.g), color: '#fff' } }, ic('layers')), h('div', null, h('h3', null, info.n), h('div', { class: 'cr-tb' }, h('span', { class: 'cr-b u' }, 'Unity op'), h('span', { class: 'cr-b n' }, info.g)))),
      h('p', { class: 'cr-desc' }, info.d),
      h('div', { class: 'cr-unity' }, h('b', null, 'Writes'), h('code', { class: 'acp-code' }, `execute_bundle_operation(${ACP.obj === 'System' ? '""' : '"' + ACP.obj + '"'}, "${info.n}", {…}, false)`)),
      h('p', { class: 'cr-desc dim' }, 'Its parameters are edited in the sheet, with the op’s own form.'));
  } else if (x.kind === 'fn') {
    const def = S.ix.funcs.get(x.name); const ps = def ? def.ev.functionParameters || [] : [];
    put(d, h('div', { class: 'cr-dh' }, h('span', { class: 'cr-pi', style: { '--h': 160 } }, ic('fn')), h('div', null, h('h3', { class: 'mono' }, x.name), h('div', { class: 'cr-tb' }, h('span', { class: 'cr-b n' }, x.hint)))),
      h('p', { class: 'cr-desc' }, (def && def.ev.functionDescription) || 'Runs this function.'),
      ps.length ? h('p', { class: 'cr-desc dim' }, 'Parameters: ' + ps.map(p => p.name).join(', ') + ' — fill them in the sheet.') : null);
  } else {
    const a = x.a; const t = P.types.get(ACP.obj) || P.fams.get(ACP.obj);
    const p = ACP.obj === 'System' ? { icon: 'gear', hue: 220 } : plugInfo(t && t['plugin-id']);
    put(d, h('div', { class: 'cr-dh' }, plugTile(p, 44), h('div', null, h('h3', null, (ACP.obj === 'System' ? '' : ACP.obj + ': ') + a.name), h('div', { class: 'cr-tb' },
      a.v ? h('span', { class: 'cr-b ok' }, ic('check'), 'Verified') : h('span', { class: 'cr-b fmt', title: 'Not in your projects yet; the id comes from C3Converter' }, 'From the converter'),
      h('span', { class: 'cr-b u', title: a.u || '' }, 'Unity ✓'), a.trig ? h('span', { class: 'cr-b trig' }, ic('bolt'), 'Trigger') : null, x.beh ? h('span', { class: 'cr-b n' }, x.beh) : null))),
      a.d ? h('p', { class: 'cr-desc' }, a.d) : null,
      a.u ? h('div', { class: 'cr-unity' }, h('b', null, 'In Unity'), h('span', null, a.u)) : null);
    if (a.trig && ACP.mode !== 'act' && ACP.ev && !ACP.top) put(d, h('div', { class: 'cr-warn' }, ic('alert'), h('span', null, 'Unity only runs triggers in top-level events, not in sub-events.')));
    if (['Touch', 'AJAX'].includes(a.on) && ACP.obj !== a.on) put(d, h('div', { class: 'cr-warn' }, ic('alert'), h('span', null, `The converter looks for an object named “${a.on}”; this one is called ${ACP.obj}.`)));
    const form = h('div', { class: 'acp-form' });
    for (const prm of a.params) form.append(acpField(prm, x));
    if (a.params.length) put(d, form); else put(d, h('p', { class: 'cr-desc dim' }, 'No parameters.'));
    if (ACP.k === 'c' && !a.trig && a.id !== 'else') put(d, h('label', { class: 'cr-chk' }, h('input', { type: 'checkbox', checked: ACP.inv, onchange: e => { ACP.inv = e.target.checked; acpPreview(); } }), h('span', null, 'Invert'), h('small', null, 'Run when this is NOT true')));
    put(d, h('div', { class: 'acp-prev' }, h('small', null, 'Reads as'), h('div', { class: 'acp-say' })));
  }
  const prob = acpProblem();
  put(d, h('span', { class: 'sp' }), h('div', { class: 'cr-foot' }, h('span', { class: 'acp-err' }, prob && x && x.kind === 'ace' && x.a.params.length ? prob : ''), h('button', { class: 'btn ghost', onclick: closeAcePicker }, 'Cancel'),
    h('button', { class: 'btn3d cr-go', disabled: !!prob, onclick: acpAdd }, ic('plus'), ACP.mode === 'event' ? 'Create event' : ACP.k === 'a' ? 'Add action' : 'Add condition', h('kbd', null, '↵'))));
  requestAnimationFrame(acpPreview);
  return d;
}
function acpField(d, x) {
  const set = v => { ACP.vals[d.key] = v; acpPreview(); const b = $('#acp .cr-go'); const pr = acpProblem(); if (b) b.disabled = !!pr; const e = $('#acp .acp-err'); if (e) e.textContent = pr; };
  const v = acpVal(d); let ctl;
  if (d.type === 'cmp') ctl = h('div', { class: 'acp-seg' }, ...CMP.map((s, i) => h('button', { class: v === i ? 'on' : '', title: CMPWORD[i], onclick: e => { set(i); [...e.currentTarget.parentElement.children].forEach((b, j) => b.classList.toggle('on', j === i)); } }, s)));
  else if (d.type === 'choice' && d.choices.length <= 4) ctl = h('div', { class: 'acp-seg' }, ...d.choices.map(c => h('button', { class: v === c ? 'on' : '', onclick: e => { set(c); [...e.currentTarget.parentElement.children].forEach(b => b.classList.toggle('on', b.textContent === c)); } }, c)));
  else if (d.type === 'choice') ctl = h('select', { class: 'cr-in', onchange: e => set(e.target.value) }, ...d.choices.map(c => h('option', { value: c, selected: c === v }, c)));
  else if (d.type === 'bool') ctl = h('button', { class: 'tog ' + (v ? 't' : 'f'), onclick: e => { const nv = !acpVal(d); set(nv); e.currentTarget.className = 'tog ' + (nv ? 't' : 'f'); e.currentTarget.textContent = nv ? 'true' : 'false'; } }, v ? 'true' : 'false');
  else if (d.type === 'layout') ctl = h('select', { class: 'cr-in', onchange: e => set(e.target.value) }, h('option', { value: '' }, 'Choose a layout'), ...(S.proj.layouts || []).map(l => h('option', { value: l.name, selected: l.name === v }, l.name)));
  else if (d.type === 'instvar') { const ivs = ivOf(ACP.obj); if (!(d.key in ACP.vals) && ivs[0]) ACP.vals[d.key] = ivs[0].name; ctl = h('select', { class: 'cr-in', onchange: e => set(e.target.value) }, ...ivs.map(iv => h('option', { value: iv.name, selected: iv.name === acpVal(d) }, iv.name + ' · ' + iv.type))); }
  else {
    const src = d.type === 'obj' ? SRC.types : d.type === 'var' ? SRC.vars : () => [...SRC.vars(), ...[...S.proj.types.keys()].slice(0, 0).map(n => ({ v: n }))];
    const inp = h('input', { class: 'cr-in mono' + (d.type === 'obj' ? ' obj' : d.type === 'var' ? ' var' : ''), value: String(v ?? ''), placeholder: d.type === 'obj' ? 'Object name' : d.type === 'var' ? 'Variable name' : 'Expression', spellcheck: 'false', autocomplete: 'off' });
    const warn = () => { const t = inp.value.trim(); inp.classList.toggle('warnb', !!t && (d.type === 'obj' ? !targetOk(t) : d.type === 'var' ? !S.ix.vars.has(t) : false)); };
    const sugg = () => { const word = d.type === 'obj' || d.type === 'var' ? inp.value : (inp.value.match(/[A-Za-z_][\w.]*$/) || [''])[0]; if (d.type !== 'obj' && d.type !== 'var' && !word) return hideSugg(); showSugg(inp, filterSugg(src(), word), pick => { inp.value = d.type === 'obj' || d.type === 'var' ? pick : inp.value.slice(0, inp.value.length - word.length) + pick; set(inp.value); warn(); hideSugg(); }); };
    inp.addEventListener('input', () => { set(inp.value); warn(); sugg(); });
    inp.addEventListener('focus', () => { if (d.type === 'obj' || d.type === 'var') sugg(); });
    inp.addEventListener('keydown', e => { if (suggKey(e)) e.stopPropagation(); });
    inp.addEventListener('blur', () => setTimeout(hideSugg, 150));
    warn(); ctl = inp;
  }
  return h('div', { class: 'cr-f' }, h('label', null, d.label, d.type === 'str' ? h('small', null, 'text in "quotes"') : d.type === 'num' || d.type === 'expr' ? h('small', null, 'expression') : null), ctl);
}
function acpPreview() {
  const el = $('#acp .acp-say'); if (!el || !ACP || !ACP.pick || ACP.pick.kind !== 'ace') return;
  const a = ACP.pick.a; const parts = [];
  if (ACP.inv) parts.push(h('span', { class: 'badge err' }, 'NOT'));
  if (ACP.obj !== 'System') parts.push(h('span', { class: 'objn' }, ACP.obj));
  for (const part of a.say.split(/(\{[^}]+\})/)) {
    const m = part.match(/^\{(.+)\}$/); if (!part) continue;
    if (!m) { parts.push(h('span', { class: 'w' }, part)); continue; }
    const d = a.params.find(q => q.key === m[1]); const v = d ? acpVal(d) : '';
    parts.push(h('code', null, d.type === 'cmp' ? CMP[v] : d.type === 'bool' ? String(v) : String(v ?? '') || '…'));
  }
  el.replaceChildren(...parts);
}
function acpBuild() { // the condition / action object Construct stores
  const x = ACP.pick;
  if (x.kind === 'fn') return { callFunction: x.name, sid: newSid() };
  if (x.kind === 'op') { const b = bridgeAction(x.op.n); if (ACP.obj !== 'System') b.parameters[0] = c3Lit(ACP.obj); return b; }
  const a = x.a; const o = { id: a.id, objectClass: ACP.obj, sid: newSid() };
  if (x.beh) o.behaviorType = x.beh;
  if (a.params.length) { o.parameters = {}; for (const d of a.params) { let v = acpVal(d); if (d.type === 'cmp') v = +v || 0; else if (d.type === 'bool') v = !!v; else v = String(v ?? ''); o.parameters[d.key] = v; } }
  if (ACP.inv) o.isInverted = true;
  return o;
}
function acpAdd() {
  if (!ACP || acpProblem()) return;
  const st = ACP; const item = acpBuild(); const P = S.proj;
  localStorage.setItem('c3s.acp.recent', JSON.stringify([st.obj, ...st.recent.filter(n => n !== st.obj)].slice(0, 6)));
  const label = (st.obj === 'System' ? '' : st.obj + ': ') + (st.pick.kind === 'ace' ? st.pick.a.name : st.pick.kind === 'fn' ? 'call ' + st.pick.name : st.pick.op.n);
  closeAcePicker();
  if (st.mode === 'act') { insertActionAt(st.ev, item, st.at); toast('Added ' + label, { icon: 'plus' }); return; }
  if (st.mode === 'cond') {
    mutate(() => { const cs = st.ev.conditions || (st.ev.conditions = []); if (isTrigger(item)) cs.splice(isElse(st.ev) ? 1 : 0, 0, item); else cs.push(item); S.collapsed.delete(st.ev.sid); S.sel = { kind: 'event', obj: st.ev, arr: st.arr || findArrOfEv(st.ev) }; }, { label: 'Added condition ' + label });
    toast('Added ' + label, { icon: 'plus' }); return;
  }
  const ev = { eventType: 'block', conditions: [item], actions: [], sid: newSid() };
  const arr = st.arr || S.cur.data.events;
  mutate(() => { arr.splice(st.at == null ? arr.length : st.at, 0, ev); S.sel = { kind: 'event', obj: ev, arr }; }, { label: 'Added event ' + label });
  requestAnimationFrame(() => { const el = S.elMap.get(ev); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  toast('Created event: ' + label, { icon: 'plus', action: { label: 'Add action', fn: () => openAcePicker({ mode: 'act', ev, at: 0, obj: st.obj }) } });
}
function findArrOfEv(ev) { let r = null; walkEvents(S.cur.data.events, (e, arr) => { if (e === ev) r = arr; }); return r; }
function acpKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if ($('.sugg')) return hideSugg(); return closeAcePicker(); }
  if ($('.sugg')) return;
  const inField = e.target.closest('.acp-det') && e.target.matches('input,select,textarea');
  if (e.key === 'Enter' && !e.target.closest('select')) { e.preventDefault(); if (ACP.pick && !acpProblem()) return acpAdd(); if (ACP.pick) { const f = $('#acp .acp-form input'); if (f) f.focus(); } return; }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !inField) {
    e.preventDefault(); const l = acpList(); if (!l.length) return;
    const i = l.findIndex(x => acpKey_(x) === acpKey_(ACP.pick)); const n = l[Math.max(0, Math.min(l.length - 1, i < 0 ? 0 : i + (e.key === 'ArrowDown' ? 1 : -1)))];
    ACP.pick = n; ACP.vals = {}; ACP.inv = false; acpRender(); const q = $('#acp .cr-q input'); if (q && document.activeElement !== q) q.focus();
  }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.altKey) { // ⌥← / ⌥→ change the object
    e.preventDefault(); const objs = acpObjects(); const i = objs.findIndex(o => o.name === ACP.obj); const n = objs[Math.max(0, Math.min(objs.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)))]; if (n) { ACP.obj = n.name; ACP.pick = null; acpRender(); }
  }
}

/* ---------- where these open from ---------- */
addCondMenu = function (anchor, ev) {
  menu(anchor, [
    { label: 'Any condition…', icon: 'puzzle', desc: 'Pick the object, then the condition — like Construct', group: 'Construct', onClick: () => openAcePicker({ mode: 'cond', ev, top: S.cur.data.events.includes(ev) }) },
    ...COND_TEMPLATES.map(t => ({ label: t.label, desc: t.desc, group: t.group, onClick: () => mutate(() => {
      const c = t.make(); const nc = { id: c.id, objectClass: c.objectClass, sid: newSid() }; if (c.parameters) nc.parameters = c.parameters;
      const cs = ev.conditions || (ev.conditions = []);
      if (isTrigger(nc)) { const at = isElse(ev) ? 1 : 0; cs.splice(at, 0, nc); } else cs.push(nc);
      S.collapsed.delete(ev.sid);
    }) }))], { search: 'Add a condition…', width: 340 });
};
addActionMenu = function (anchor, ev, at) {
  const ins = a => mutate(() => { const acts = ev.actions || (ev.actions = []); acts.splice(at, 0, a); S.collapsed.delete(ev.sid); S.sel = { kind: 'action', obj: a, arr: acts, ev }; });
  menu(anchor, [
    { label: 'Any action…', desc: 'Pick the object, then the action or Unity op — like Construct', icon: 'puzzle', onClick: () => openAcePicker({ mode: 'act', ev, at }) },
    { label: 'Unity op…', desc: 'execute_bundle_operation — PlayAnimation, SetText, DoMove…', icon: 'layers', onClick: () => setTimeout(() => opMenu(anchor, n => ins(bridgeAction(n))), 0) },
    { label: 'Call function…', desc: 'Run one of your functions', icon: 'fn', onClick: () => setTimeout(() => menu(anchor, SRC.funcs().map(f => ({ label: f.v, code: true, hint: f.hint, onClick: () => ins({ callFunction: f.v, sid: newSid() }) })), { search: 'Find a function…' }), 0) },
    'sep',
    ...ACTION_TEMPLATES.map(t => ({ label: t.label, desc: t.desc, icon: t.icon, onClick: () => ins(t.make()) })),
  ], { width: 340 });
};
function createEventAt() { // Add event like Construct: right after the selection, or at the end
  const r = S.sel; let arr = S.cur.data.events, at = null;
  if (r && (r.kind === 'event' || r.kind === 'var' || r.kind === 'comment') && r.arr) { arr = r.arr; at = r.arr.indexOf(r.obj) + 1; }
  else if (r && r.ev) { const a = findArrOfEv(r.ev); if (a) { arr = a; at = a.indexOf(r.ev) + 1; } }
  openAcePicker({ mode: 'event', arr, at, top: arr === S.cur.data.events });
}
function objectMenuItems() {
  return [
    { label: 'Insert New Object…', icon: 'plus', desc: 'Any plugin, like Construct’s Insert New Object', onClick: () => openInsertObject() },
    { label: 'Copy An Object Type…', icon: 'clone', desc: 'Same plugin, variables and behaviors, new name', onClick: () => openInsertObject({ cat: 'clone' }) },
    (S.proj.layouts || []).length ? { label: 'Place Objects In A Layout…', icon: 'drop', desc: 'Layout View → Objects: drag any object type in', onClick: () => { LVU.ltab = 'objects'; lvSaveU(); openLayoutView(); } } : null,
    'sep',
    { label: 'Add Event…', icon: 'bolt', desc: 'Pick the object, then the condition', onClick: createEventAt },
  ];
}
{ const base = menubarItems; menubarItems = function (n, anchor) {
    if (n === 'Object') return objectMenuItems();
    const items = base(n, anchor);
    const er = selEventRef(); const ev = er && er.obj;
    if (n === 'Event') items.splice(1, 0, { label: 'Add Event (Pick Object → Condition)…', icon: 'puzzle', desc: 'Construct’s Add event, with every condition', onClick: createEventAt });
    if (n === 'Action' && ev && ev.actions) items.splice(1, 0, { label: 'Add Any Action…', icon: 'puzzle', desc: 'Pick the object, then the action or Unity op', onClick: () => openAcePicker({ mode: 'act', ev }) });
    return items;
  }; }
{ const base = renderProject; renderProject = function (body) {
    base(body);
    if (U.pf !== 'types') return;
    const bar = body.querySelector('.u-bar2'); if (!bar) return;
    bar.insertBefore(h('button', { class: 'u-btn sm cr-ubtn', title: 'Insert New Object…', onclick: () => openInsertObject() }, ic('plus'), 'New Object Type'), bar.querySelector('.sp'));
  }; }
{ const base = moreCommands; moreCommands = function () {
    return [...base(),
      { label: 'Insert new object…', icon: 'plus', group: 'Commands', desc: 'Any plugin, or a copy of an object type', run: () => openInsertObject() },
      { label: 'Add event (pick object → condition)…', icon: 'puzzle', group: 'Commands', run: createEventAt },
      (S.proj.layouts || []).length ? { label: 'Place objects in a layout…', icon: 'drop', group: 'Commands', run: () => { LVU.ltab = 'objects'; lvSaveU(); openLayoutView(); } } : null].filter(Boolean);
  }; }

