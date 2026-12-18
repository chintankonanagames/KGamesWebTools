/* C3 Studio — Layout View
   A separate workspace for a C3 layout, opened on top of the editor the way Camera Raw opens inside
   Photoshop: its own dark chrome, its own tools and undo, and OK / Cancel at the bottom right.
   - 2D: select (pixel-accurate, so full-screen frames and overlays don't get in the way), move, resize,
     rotate, duplicate (⌥ drag / ⌘D), delete, z-order, move to another layer.
   - 3D: the layers pulled apart in depth (plus each layer's Z elevation and each object's Z), orbit to look.
   - Right: a C3-style Properties panel for the object, layer or layout.
   Edits change the layout straight away; OK turns them into one History step, Cancel puts them back.
   Undo snapshots skip the object's preview image (kg-preview-url, up to megabytes), which never changes here. */

Object.assign(ICONS, {
  cursor: '<path d="M6 3l12 8-5.5 1.2L10 18 6 3z"/>',
  hand: '<path d="M8 12.5V6a1.5 1.5 0 013 0v5m0-6.5a1.5 1.5 0 013 0V11m0-5a1.5 1.5 0 013 0v7m-9-.5L6.6 11a1.6 1.6 0 00-2.4 2.1l3.3 4.5A7 7 0 0013.1 21h.4a5.5 5.5 0 005.5-5.5V9a1.5 1.5 0 00-3 0"/>',
  grid: '<path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>',
  magnet: '<path d="M6 4v7a6 6 0 0012 0V4h-3.5v7a2.5 2.5 0 01-5 0V4H6zM6 8h3.5M14.5 8H18"/>',
  frame: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.5"/>',
  vp: '<rect x="3.5" y="5" width="17" height="14" rx="1.5" stroke-dasharray="3 2.2"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
});

let LV = null;                                   // the open workspace (null when closed)
const LVU = Object.assign({ mode: '2d', spread: 120, rx: 60, rz: -38, grid: false, snap: false, gsize: 16, vp: true, aspect: false, fold: {} },
  JSON.parse(localStorage.getItem('c3s.lv') || '{}'));
const lvSaveU = () => localStorage.setItem('c3s.lv', JSON.stringify(LVU));
const PV = 'kg-preview-url';
const LV_URLS = new Map(), LV_ALPHA = new Map();
const lvClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

/* ---------- layout data ---------- */
const layoutByName = n => (S.proj.layouts || []).find(l => l.name === n);
const serLayout = l => JSON.stringify(l.data, null, '\t');
function lvLayers(lay) { // every layer, sub-layers right after their parent (drawn above it)
  const out = []; const walk = (arr, d) => { for (const L of arr || []) { out.push({ L, d }); walk(L.subLayers, d + 1); } };
  walk(lay.data.layers, 0); return out;
}
const layerBySid = (lay, sid) => { const x = lvLayers(lay).find(x => x.L.sid === sid); return x && x.L; };
function lvFind(lay, uid) {
  for (const { L } of lvLayers(lay)) { const arr = L.instances || []; for (let i = 0; i < arr.length; i++) if (arr[i].uid === uid) return { inst: arr[i], L, idx: i }; }
  return null;
}
const lvInst = uid => { const f = lvFind(LV.lay, uid); return f && f.inst; };
function lvPrep(lay) { // remember every preview once so snapshots can leave them out
  if (!lay.prev) lay.prev = new Map();
  for (const { L } of lvLayers(lay)) for (const o of L.instances || []) if (o.properties && o.properties[PV] && !lay.prev.has(o.uid)) lay.prev.set(o.uid, o.properties[PV]);
  if (!lay.saved) lay.saved = new Map();
}
/* a snapshot is a string per key: 'layout', 'order' (top-level layer order), 'L<sid>' (a layer) or '<uid>' (an object) */
function lvSnap(lay, k) {
  if (k === 'layout') return JSON.stringify(lay.data, (kk, v) => kk === 'layers' || kk === 'nonworld-instances' ? undefined : v);
  if (k === 'order') return JSON.stringify(lay.data.layers.map(L => L.sid));
  if (k[0] === 'L') { const L = layerBySid(lay, +k.slice(1)); return L ? JSON.stringify(L, (kk, v) => kk === 'instances' || kk === 'subLayers' ? undefined : v) : null; }
  const f = lvFind(lay, +k); if (!f) return null;
  const p = f.inst.properties; const pv = p && p[PV];
  if (pv !== undefined) p[PV] = '';
  const j = JSON.stringify(f.inst);
  if (pv !== undefined) p[PV] = pv;
  return f.L.sid + '|' + f.idx + '|' + j;
}
const layDirty = l => !!l.restored || (!!(l.saved && l.saved.size) && [...l.saved].some(([k, s]) => lvSnap(l, k) !== s));
/* put a list of {k, b, a} back to its before ('b') or after ('a') state. Used by Layout View's own undo,
   by Cancel, and by the main History (one entry per OK). */
function lvApply(lay, items, which) {
  lvPrep(lay);
  for (const x of items) if (!lay.saved.has(x.k)) lay.saved.set(x.k, lvSnap(lay, x.k));
  const isI = k => /^\d/.test(k);
  for (const x of items) if (isI(x.k)) { const f = lvFind(lay, +x.k); if (f) f.L.instances.splice(f.idx, 1); }
  const ord = items.find(x => x.k === 'order');
  if (ord && ord[which]) { const ids = JSON.parse(ord[which]); lay.data.layers.sort((a, b) => ids.indexOf(a.sid) - ids.indexOf(b.sid)); }
  for (const x of items) if (!isI(x.k) && x.k !== 'order' && x[which]) { const t = x.k === 'layout' ? lay.data : layerBySid(lay, +x.k.slice(1)); if (t) Object.assign(t, JSON.parse(x[which])); }
  const adds = items.filter(x => isI(x.k) && x[which]).map(x => {
    const s = x[which]; const a = s.indexOf('|'), b = s.indexOf('|', a + 1);
    const o = JSON.parse(s.slice(b + 1)); if (o.properties && PV in o.properties) o.properties[PV] = lay.prev.get(o.uid) || '';
    return { l: +s.slice(0, a), i: +s.slice(a + 1, b), o };
  }).sort((p, q) => p.i - q.i);
  for (const a of adds) { const L = layerBySid(lay, a.l) || lay.data.layers[0]; if (!L.instances) L.instances = []; L.instances.splice(Math.min(a.i, L.instances.length), 0, a.o); }
}

/* ---------- edits inside the workspace: begin (snapshot the keys) → change → end (one undo step) ---------- */
function lvKey(k) {
  k = String(k); const p = LV.pend; if (!p || p.b.has(k)) return;
  const s = lvSnap(LV.lay, k); p.b.set(k, s);
  if (!LV.base.has(k)) LV.base.set(k, s);
  if (!LV.lay.saved.has(k)) LV.lay.saved.set(k, s);
  LV.keys.add(k);
}
function lvBegin(keys = []) { if (!LV.pend) LV.pend = { b: new Map() }; for (const k of keys) lvKey(k); }
function lvEnd(label) {
  const p = LV && LV.pend; if (!p) return 0; LV.pend = null;
  const items = []; for (const [k, b] of p.b) { const a = lvSnap(LV.lay, k); if (a !== b) items.push({ k, b, a }); }
  if (items.length) { LV.undo.push({ label: label || 'Edit', items }); LV.redo = []; }
  lvStatus(); return items.length;
}
function lvEdit(keys, fn, label) { lvBlur(); lvBegin(keys); fn(); return lvEnd(label); }
function lvBlur() { const a = document.activeElement; if (a && a !== document.body && a.closest && a.closest('#lv')) a.blur(); }
function lvChanges() { const out = []; for (const k of LV.keys) { const a = lvSnap(LV.lay, k), b = LV.base.get(k); if (a !== b) out.push({ k, b, a }); } return out; }
function lvUndo() { lvBlur(); const s = LV.undo.pop(); if (!s) return; lvApply(LV.lay, s.items, 'b'); LV.redo.push(s); lvRefresh(); lvToast('Undo ' + s.label); }
function lvRedo() { lvBlur(); const s = LV.redo.pop(); if (!s) return; lvApply(LV.lay, s.items, 'a'); LV.undo.push(s); lvRefresh(); lvToast('Redo ' + s.label); }
const lvName = ids => ids.length === 1 ? (lvInst(ids[0]) || {}).type || 'object' : ids.length + ' objects';
function lvToast(msg) { const t = $('#lv .lv-msg'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 1600); }

/* ---------- open / close ---------- */
function openLayoutView(o = {}) {
  const P = S.proj; if (!P) return;
  const lays = P.layouts || [];
  if (!lays.length) return toast('This project has no layouts (nothing in layouts/)', { err: true });
  if ($('#lv')) return;
  closePop(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const lay = (o.layout && layoutByName(o.layout)) || layoutByName(LVU.last) || lays[0];
  lvPrep(lay); LVU.last = lay.name; lvSaveU();
  LV = { lay, sel: new Set(), selL: null, undo: [], redo: [], base: new Map(), keys: new Set(), pend: null, hideL: new Set(), lockL: new Set(), fold: new Set(),
    z: 1, px: 0, py: 0, z3: .3, p3: [0, 0], els: new Map(), lels: new Map(), tool: 'select', space: false, live: [], marq: null };
  LV.seen = lvSeen();
  document.documentElement.classList.add('lv-open');
  document.body.append(lvShell());
  lvBuild(); lvTree(); lvProps(); lvStatus();
  if (o.type) for (const { L } of lvLayers(lay)) for (const x of L.instances || []) if (x.type === o.type) LV.sel.add(x.uid);
  if (o.uid != null && lvInst(o.uid)) LV.sel.add(o.uid);
  requestAnimationFrame(() => { lvFit(); if (LV.sel.size) { lvFrame([...LV.sel]); lvSelChanged(); } });
  new ResizeObserver(() => LV && lvView()).observe($('#lv .lv-stage'));
}
function lvClose() {
  const el = $('#lv'); if (el) el.remove();
  document.documentElement.classList.remove('lv-open'); closePop(); LV = null;
}
function lvOK(thenSave) {
  if (!LV) return; lvBlur(); lvEnd();
  const items = lvChanges(); const lay = LV.lay; const n = LV.undo.length;
  const label = 'Layout: ' + (n === 1 ? LV.undo[0].label : n ? `${n} edits` : 'changes');
  lvClose();
  if (items.length) {
    const e = []; e.layout = lay.name; e.items = items; e.label = label; e.sheet = 'Layout ' + lay.name;
    pushUndo(e); changed(false);
    toast(`Applied ${n || items.length} edit${(n || items.length) === 1 ? '' : 's'} to ${lay.name}${thenSave ? '' : ' — save to write layouts/' + lay.file}`, { icon: 'check' });
  }
  if (thenSave) save();
}
async function lvCancel() {
  if (!LV) return; lvBlur(); lvEnd();
  const items = lvChanges();
  if (items.length && !(await confirmBox('Discard layout changes?', `${LV.undo.length || items.length} edit${(LV.undo.length || items.length) === 1 ? '' : 's'} to ${LV.lay.name} will be put back.`, 'Discard'))) return;
  if (items.length) lvApply(LV.lay, items, 'b');
  lvClose(); if (items.length) changed(false);
}
function lvSeen() { // every value seen per property name, for the suggestion lists in Properties
  const m = new Map(); const add = (k, v) => { if (typeof v !== 'string' || v.length > 80 || v.startsWith('data:')) return; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(v); };
  for (const l of S.proj.layouts || []) for (const { L } of lvLayers(l)) {
    for (const [k, v] of Object.entries(L)) add(k, v);
    for (const o of L.instances || []) { for (const [k, v] of Object.entries(o.properties || {})) add(k, v); for (const b of Object.values(o.behaviors || {})) for (const [k, v] of Object.entries(b.properties || {})) add(k, v); }
  }
  return m;
}

/* ---------- shell ---------- */
function lvShell() {
  const P = S.proj; const lays = P.layouts || [];
  const tool = (id, icon, title, on, fn) => h('button', { class: 'lv-tool' + (on ? ' on' : ''), 'data-t': id, title, onclick: fn }, ic(icon));
  const stage = h('div', { class: 'lv-stage' },
    h('div', { class: 'lv-world' }, h('div', { class: 'lv-scene' })),
    lvSvg('svg', { class: 'lv-giz' }),
    h('div', { class: 'lv-hint' }), h('div', { class: 'lv-msg' }));
  stage.addEventListener('pointerdown', lvDown);
  stage.addEventListener('pointermove', lvHover);
  stage.addEventListener('wheel', lvWheel, { passive: false });
  stage.addEventListener('contextmenu', lvCtx);
  stage.addEventListener('dblclick', e => { const u = lvHit(e); if (u != null) lvFrame([u]); });
  const laySel = lays.length > 1
    ? h('select', { class: 'lv-laysel', onchange: e => { const n = e.target.value; lvOK(); openLayoutView({ layout: n }); } }, ...lays.map(l => h('option', { value: l.name, selected: l === LV.lay }, l.name)))
    : h('b', null, LV.lay.name);
  return h('div', { id: 'lv', class: 'lv' + (LVU.mode === '3d' ? ' m3d' : '') },
    h('div', { class: 'lv-top' },
      h('div', { class: 'lv-brand' }, ic('cube'), h('b', null, 'Layout View')),
      h('div', { class: 'lv-crumb' }, h('span', null, P.name), h('span', { class: 'sl' }, '/'), laySel, h('span', { class: 'lv-dim' }, `${LV.lay.data.width} × ${LV.lay.data.height}`)),
      h('span', { class: 'sp' }),
      h('div', { class: 'lv-seg', title: '2D edits, 3D pulls the layers apart so you can see the stack' },
        h('button', { class: LVU.mode === '2d' ? 'on' : '', 'data-m': '2d', onclick: () => lvMode('2d') }, '2D'),
        h('button', { class: LVU.mode === '3d' ? 'on' : '', 'data-m': '3d', onclick: () => lvMode('3d') }, '3D')),
      h('button', { class: 'lv-ib', 'data-a': 'undo', title: `Undo (${MOD}Z)`, onclick: lvUndo }, ic('undo')),
      h('button', { class: 'lv-ib', 'data-a': 'redo', title: `Redo (${MOD}⇧Z)`, onclick: lvRedo }, ic('redo')),
      h('button', { class: 'lv-ib', title: 'Shortcuts', onclick: e => lvHelp(e.currentTarget) }, ic('help'))),
    h('div', { class: 'lv-main' },
      h('div', { class: 'lv-tools' },
        tool('select', 'cursor', 'Select & move (V)', LV.tool === 'select', () => lvTool('select')),
        tool('hand', 'hand', 'Hand: drag to pan (H, or hold Space)', LV.tool === 'hand', () => lvTool('hand')),
        h('span', { class: 'lv-tsep' }),
        tool('frame', 'frame', 'Frame selection (F) · ⇧F fits the layout', false, () => LV.sel.size ? lvFrame([...LV.sel]) : lvFit()),
        tool('grid', 'grid', 'Show grid (G)', LVU.grid, () => lvToggle('grid')),
        tool('snap', 'magnet', 'Snap to grid while moving', LVU.snap, () => lvToggle('snap')),
        tool('vp', 'vp', 'Show the viewport outline', LVU.vp, () => lvToggle('vp'))),
      h('div', { class: 'lv-left' },
        h('div', { class: 'lv-ph' }, h('b', null, 'Layers'), h('span', { class: 'sp' }), h('span', { class: 'lv-dim' }, lvLayers(LV.lay).length)),
        h('div', { class: 'lv-filter' }, ic('search'), h('input', { placeholder: 'Filter objects', spellcheck: 'false', oninput: () => lvTree() })),
        h('div', { class: 'lv-tree' })),
      stage,
      h('div', { class: 'lv-right' }, h('div', { class: 'lv-ph' }, h('b', null, 'Properties')), h('div', { class: 'lv-props' }))),
    h('div', { class: 'lv-bot' },
      h('button', { class: 'lv-zoom', title: 'Zoom', onclick: e => lvZoomMenu(e.currentTarget) }, '100%', ic('chev')),
      h('span', { class: 'lv-xy' }),
      h('span', { class: 'lv-selinfo' }),
      h('label', { class: 'lv-spread', title: 'Distance between layers in 3D' }, h('span', null, 'Layer spacing'),
        h('input', { type: 'range', min: 0, max: 500, value: LVU.spread, oninput: e => { LVU.spread = +e.target.value; lvLayerStyles(); lvSaveU(); } })),
      h('button', { class: 'lv-btn ghost lv-reset3', onclick: () => { LVU.rx = 60; LVU.rz = -38; LV.p3 = [0, 0]; lvFit(); lvSaveU(); } }, 'Reset view'),
      h('span', { class: 'sp' }),
      h('span', { class: 'lv-changes' }),
      h('button', { class: 'lv-btn', onclick: lvCancel }, 'Cancel'),
      h('button', { class: 'lv-btn primary', title: 'Keep these changes (Enter) · ⌘S keeps and saves', onclick: () => lvOK() }, 'OK')));
}
function lvSvg(tag, attrs = {}) { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; }
function lvTool(t) { LV.tool = t; $$('#lv .lv-tool[data-t=select],#lv .lv-tool[data-t=hand]').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $('#lv .lv-stage').classList.toggle('pan', t === 'hand'); lvHint(); }
function lvToggle(k) {
  LVU[k] = !LVU[k]; lvSaveU();
  const b = $(`#lv .lv-tool[data-t=${k}]`); if (b) b.classList.toggle('on', LVU[k]);
  $('#lv .lv-scene').classList.toggle('grid', LVU.grid); $('#lv .lv-scene').classList.toggle('novp', !LVU.vp);
  lvToast((k === 'grid' ? 'Grid' : k === 'snap' ? 'Snap to grid' : 'Viewport outline') + (LVU[k] ? ' on' : ' off'));
}
function lvMode(m) {
  if (LVU.mode === m) return; LVU.mode = m; lvSaveU();
  $('#lv').classList.toggle('m3d', m === '3d');
  $$('#lv .lv-seg button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  lvFit(); lvRescale(); lvHint(); lvStatus();
}
function lvHint() {
  const el = $('#lv .lv-hint'); if (!el) return;
  el.textContent = LVU.mode === '3d'
    ? 'Drag to orbit · ⇧ drag or scroll to pan · pinch / ⌘ scroll to zoom · click an object to select it · editing moves happens in 2D'
    : LV.tool === 'hand' ? 'Drag to pan · pinch / ⌘ scroll to zoom'
      : 'Click to select · drag to move (⇧ locks the axis, ⌥ duplicates) · handles resize / rotate · scroll pans · pinch / ⌘ scroll zooms';
}

/* ---------- scene ---------- */
function lvURL(pv) {
  let u = LV_URLS.get(pv); if (u) return u;
  u = pv;
  try {
    const c = pv.indexOf(','); const meta = pv.slice(0, c);
    if (meta.includes(';base64')) { const bin = atob(pv.slice(c + 1)); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); u = URL.createObjectURL(new Blob([a], { type: (meta.match(/data:([^;,]+)/) || [])[1] || 'image/png' })); }
  } catch { u = pv; }
  LV_URLS.set(pv, u); return u;
}
function lvBuild() {
  const sc = $('#lv .lv-scene'); if (!sc) return; const d = LV.lay.data; const P = S.proj;
  sc.style.width = d.width * lvQ() + 'px'; sc.style.height = d.height * lvQ() + 'px';
  sc.classList.toggle('grid', LVU.grid); sc.classList.toggle('novp', !LVU.vp);
  sc.style.setProperty('--gs', LVU.gsize + 'px');
  sc.replaceChildren(); LV.els.clear(); LV.lels.clear();
  for (const { L } of lvLayers(LV.lay)) {
    const ld = h('div', { class: 'lv-layer' }, h('div', { class: 'lv-lplane' }, h('span', null, L.name)));
    ld._sid = L.sid; LV.lels.set(L.sid, ld);
    for (const o of L.instances || []) ld.append(lvInstEl(o));
    sc.append(ld);
  }
  const vw = P.c3proj.viewportWidth || d.width, vh = P.c3proj.viewportHeight || d.height;
  sc.append(h('div', { class: 'lv-gridov' }), h('div', { class: 'lv-vp', style: { width: vw + 'px', height: vh + 'px' } }, h('span', null, `Viewport ${vw} × ${vh}`)));
  lvLayerStyles(); lvMarkSel(); lvView();
}
function lvInstEl(o) {
  const pv = o.properties && o.properties[PV];
  const el = h('div', { class: 'lv-inst' }, pv ? h('img', { src: lvURL(pv), draggable: 'false', alt: '' }) : h('span', { class: 'lv-noimg' }, o.type));
  el._uid = o.uid; LV.els.set(o.uid, el); lvPlace(o, el); return el;
}
function lvBox(o) {
  const w = o.world || {}; const aw = Math.abs(w.width || 0), ah = Math.abs(w.height || 0);
  const ox = w.originX ?? .5, oy = w.originY ?? .5;
  return { x: w.x || 0, y: w.y || 0, aw, ah, ox: w.width < 0 ? 1 - ox : ox, oy: w.height < 0 ? 1 - oy : oy, a: w.angle || 0, fx: w.width < 0, fy: w.height < 0 };
}
function lvPlace(o, el = LV.els.get(o.uid)) {
  if (!el) return; const b = lvBox(o); const w = o.world || {}; const s = el.style; const q = lvQ();
  s.left = (b.x - b.ox * b.aw) * q + 'px'; s.top = (b.y - b.oy * b.ah) * q + 'px'; s.width = b.aw * q + 'px'; s.height = b.ah * q + 'px';
  s.transformOrigin = `${b.ox * 100}% ${b.oy * 100}%`;
  s.transform = `translateZ(${(w.z || 0) * q}px) rotate(${b.a}rad)`;
  s.opacity = w.color ? w.color[3] : 1;
  s.setProperty('--sx', b.fx ? -1 : 1); s.setProperty('--sy', b.fy ? -1 : 1);
  el.classList.toggle('hid', o.showing === false);
}
function lvLayerStyles() {
  if (!LV) return; const all = lvLayers(LV.lay); const n = all.length; const m3 = LVU.mode === '3d';
  all.forEach(({ L }, i) => {
    const el = LV.lels.get(L.sid); if (!el) return;
    el.style.transform = m3 ? `translateZ(${((i - (n - 1) / 2) * LVU.spread + (L.zElevation || 0)) * LV.z3}px)` : '';
    el.style.opacity = !m3 && L.color ? L.color[3] : '';
    el.classList.toggle('hid', LV.hideL.has(L.sid));
    el.classList.toggle('ivoff', L.isInitiallyVisible === false);
    el.classList.toggle('on', LV.selL === L.sid);
  });
}
function lvMarkSel() { for (const [u, el] of LV.els) el.classList.toggle('on', LV.sel.has(u)); lvLayerStyles(); }
const lvStageRect = () => $('#lv .lv-stage').getBoundingClientRect();
/* 3D lays the scene out at screen scale (instead of a scale() transform) so each layer plane is rasterised small:
   16 full-size planes would otherwise eat hundreds of MB of GPU memory and stop the panels painting */
const lvQ = () => LV && LVU.mode === '3d' ? LV.z3 : 1;
function lvRescale() { const sc = $('#lv .lv-scene'); if (!sc) return; const q = lvQ(), d = LV.lay.data; sc.style.width = d.width * q + 'px'; sc.style.height = d.height * q + 'px'; for (const { L } of lvLayers(LV.lay)) for (const o of L.instances || []) lvPlace(o); lvLayerStyles(); lvView(); }
function lvView() {
  const w = $('#lv .lv-world'); if (!w || !LV) return; const d = LV.lay.data; const st = lvStageRect();
  if (LVU.mode === '3d') {
    w.style.transform = `translate(${st.width / 2 + LV.p3[0]}px, ${st.height / 2 + LV.p3[1]}px) rotateX(${LVU.rx}deg) rotateZ(${LVU.rz}deg) translate(${-d.width * LV.z3 / 2}px, ${-d.height * LV.z3 / 2}px)`;
    w.style.setProperty('--px', '1px');
  } else {
    w.style.transform = `translate(${LV.px}px, ${LV.py}px) scale(${LV.z})`;
    w.style.setProperty('--px', (1 / LV.z) + 'px');
  }
  const zb = $('#lv .lv-zoom'); if (zb) zb.firstChild.textContent = Math.round((LVU.mode === '3d' ? LV.z3 : LV.z) * 100) + '%';
  lvGizmo();
}
function lvFit() {
  const st = lvStageRect(); const d = LV.lay.data;
  if (LVU.mode === '3d') { LV.z3 = Math.min(st.width / d.width, st.height / d.height) * .55; LV.p3 = [0, 0]; lvRescale(); return; }
  else { LV.z = Math.min((st.width - 64) / d.width, (st.height - 64) / d.height); LV.px = (st.width - d.width * LV.z) / 2; LV.py = (st.height - d.height * LV.z) / 2; }
  lvView();
}
function lvCorners(o) {
  const b = lvBox(o); const c = Math.cos(b.a), s = Math.sin(b.a);
  return [[-b.ox, -b.oy], [1 - b.ox, -b.oy], [1 - b.ox, 1 - b.oy], [-b.ox, 1 - b.oy]].map(([u, v]) => { const lu = u * b.aw, lv = v * b.ah; return [b.x + lu * c - lv * s, b.y + lu * s + lv * c]; });
}
function lvFrame(uids) {
  if (LVU.mode === '3d') { lvMode('2d'); }
  const pts = uids.map(lvInst).filter(Boolean).flatMap(lvCorners); if (!pts.length) return;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const st = lvStageRect(); const bw = Math.max(40, x1 - x0), bh = Math.max(40, y1 - y0);
  LV.z = lvClamp(Math.min(st.width * .55 / bw, st.height * .55 / bh), .05, 2);
  LV.px = st.width / 2 - (x0 + x1) / 2 * LV.z; LV.py = st.height / 2 - (y0 + y1) / 2 * LV.z;
  lvView();
}
const lvToWorld = (cx, cy) => { const st = lvStageRect(); return [(cx - st.left - LV.px) / LV.z, (cy - st.top - LV.py) / LV.z]; };
const lvToScreen = ([x, y]) => [LV.px + x * LV.z, LV.py + y * LV.z];

/* ---------- gizmo (2D): selection boxes, 8 resize handles, rotate knob, marquee ---------- */
function lvGizmo() {
  const svg = $('#lv .lv-giz'); if (!svg || !LV) return; svg.replaceChildren();
  if (LVU.mode === '3d') return;
  const objs = [...LV.sel].map(lvInst).filter(Boolean);
  for (const o of objs) svg.append(lvSvg('polygon', { class: 'lv-gbox' + (lvLocked(o.uid) ? ' lk' : ''), points: lvCorners(o).map(lvToScreen).map(p => p.join(',')).join(' ') }));
  if (objs.length === 1 && !lvLocked(objs[0].uid)) {
    const o = objs[0]; const b = lvBox(o); const c = Math.cos(b.a), s = Math.sin(b.a);
    const at = (u, v) => lvToScreen([b.x + u * c - v * s, b.y + u * s + v * c]);
    const U = hx => hx < 0 ? -b.ox * b.aw : hx > 0 ? (1 - b.ox) * b.aw : (.5 - b.ox) * b.aw;
    const V = hy => hy < 0 ? -b.oy * b.ah : hy > 0 ? (1 - b.oy) * b.ah : (.5 - b.oy) * b.ah;
    const top = at(U(0), V(-1)), knob = at(U(0), V(-1) - 26 / LV.z);
    svg.append(lvSvg('line', { class: 'lv-gline', x1: top[0], y1: top[1], x2: knob[0], y2: knob[1] }));
    const rk = lvSvg('circle', { class: 'lv-grot', cx: knob[0], cy: knob[1], r: 6 }); rk.addEventListener('pointerdown', e => lvRotateStart(e, o)); svg.append(rk);
    const curs = ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'];
    for (const hx of [-1, 0, 1]) for (const hy of [-1, 0, 1]) {
      if (!hx && !hy) continue;
      const [x, y] = at(U(hx), V(hy));
      const dirDeg = (Math.atan2(hy, hx) + b.a) * 180 / Math.PI; const ci = ((Math.round(dirDeg / 45) % 4) + 4) % 4;
      const r = lvSvg('rect', { class: 'lv-gh', x: x - 4.5, y: y - 4.5, width: 9, height: 9, style: 'cursor:' + curs[ci] });
      r.addEventListener('pointerdown', e => lvResizeStart(e, o, hx, hy)); svg.append(r);
    }
    const [ox, oy] = lvToScreen([b.x, b.y]);
    svg.append(lvSvg('path', { class: 'lv-gorg', d: `M${ox - 5} ${oy}h10M${ox} ${oy - 5}v10` }));
  }
  if (LV.marq) { const [a, b, c, d] = LV.marq; svg.append(lvSvg('rect', { class: 'lv-marq', x: Math.min(a, c), y: Math.min(b, d), width: Math.abs(c - a), height: Math.abs(d - b) })); }
}

/* ---------- pointer ---------- */
function lvLayerOf(uid) { const f = lvFind(LV.lay, uid); return f && f.L; }
function lvLocked(uid) { const f = lvFind(LV.lay, uid); return !f || !!f.inst.locked || f.inst.showing === false || LV.lockL.has(f.L.sid) || LV.hideL.has(f.L.sid); }
function lvDrag(e, move, up) {
  const x0 = e.clientX, y0 = e.clientY; let lx = x0, ly = y0;
  const mv = ev => { move(ev.clientX - x0, ev.clientY - y0, ev.clientX - lx, ev.clientY - ly, ev); lx = ev.clientX; ly = ev.clientY; };
  const fin = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); up && up(ev, ev.clientX - x0, ev.clientY - y0); };
  addEventListener('pointermove', mv); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  e.preventDefault();
}
function lvAlphaHit(el, uid, cx, cy) { // pixel test, so the clear parts of frames and overlays don't swallow clicks
  const img = el.querySelector('img'); if (!img || !img.complete || !img.naturalWidth) return true;
  let m = LV_ALPHA.get(img.src);
  if (!m) {
    try {
      const W = Math.min(256, img.naturalWidth), H = Math.max(1, Math.round(img.naturalHeight * W / img.naturalWidth));
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, W, H); m = { W, H, d: g.getImageData(0, 0, W, H).data };
    } catch { m = { none: true }; }
    LV_ALPHA.set(img.src, m);
  }
  if (m.none) return true;
  const o = lvInst(uid); const b = lvBox(o); const [wx, wy] = lvToWorld(cx, cy);
  const dx = wx - b.x, dy = wy - b.y, c = Math.cos(b.a), s = Math.sin(b.a);
  let u = (dx * c + dy * s) / b.aw + b.ox, v = (-dx * s + dy * c) / b.ah + b.oy;
  if (b.fx) u = 1 - u; if (b.fy) v = 1 - v;
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;
  return m.d[((Math.min(m.H - 1, v * m.H | 0)) * m.W + Math.min(m.W - 1, u * m.W | 0)) * 4 + 3] > 24;
}
function lvHitsAt(cx, cy) { const out = []; for (const el of document.elementsFromPoint(cx, cy)) { const i = el.closest && el.closest('#lv .lv-inst'); if (i && !out.includes(i)) out.push(i); } return out; }
function lvHit(e) {
  for (const el of lvHitsAt(e.clientX, e.clientY)) {
    if (lvLocked(el._uid)) continue;
    if (LVU.mode === '3d' || lvAlphaHit(el, el._uid, e.clientX, e.clientY)) return el._uid;
  }
  return null;
}
function lvDown(e) {
  if (e.button === 2 || e.target.closest('.lv-gh,.lv-grot')) return;
  lvBlur(); closePop();
  const st = lvStageRect();
  if (e.button === 1 || LV.tool === 'hand' || LV.space || (LVU.mode === '3d' && e.shiftKey)) {
    $('#lv .lv-stage').classList.add('panning');
    return lvDrag(e, (dx, dy, ddx, ddy) => { if (LVU.mode === '3d') { LV.p3[0] += ddx; LV.p3[1] += ddy; } else { LV.px += ddx; LV.py += ddy; } lvView(); }, () => $('#lv .lv-stage').classList.remove('panning'));
  }
  if (LVU.mode === '3d') {
    const hit = lvHit(e); let moved = false;
    return lvDrag(e, (dx, dy, ddx, ddy) => { if (!moved && Math.hypot(dx, dy) > 3) moved = true; if (moved) { LVU.rz += ddx * .3; LVU.rx = lvClamp(LVU.rx - ddy * .3, 0, 89); lvView(); } },
      () => { if (moved) lvSaveU(); else lvClickSelect(hit, e); });
  }
  const hit = lvHit(e);
  if (hit != null) {
    const add = e.shiftKey || e.metaKey || e.ctrlKey;
    if (add) { if (LV.sel.has(hit)) { LV.sel.delete(hit); lvSelChanged(); return; } LV.sel.add(hit); LV.selL = null; lvSelChanged(); }
    else if (!LV.sel.has(hit)) { LV.sel = new Set([hit]); LV.selL = null; lvSelChanged(); }
    return lvMoveStart(e, e.altKey);
  }
  const sx = e.clientX - st.left, sy = e.clientY - st.top; const add = e.shiftKey || e.metaKey;
  lvDrag(e, (dx, dy) => { LV.marq = [sx, sy, sx + dx, sy + dy]; lvGizmo(); }, (ev, dx, dy) => {
    const m = LV.marq; LV.marq = null;
    if (!add) LV.sel.clear();
    if (m && Math.hypot(dx, dy) > 3) {
      const [a, b] = lvToWorld(st.left + Math.min(m[0], m[2]), st.top + Math.min(m[1], m[3])), [c, d] = lvToWorld(st.left + Math.max(m[0], m[2]), st.top + Math.max(m[1], m[3]));
      for (const { L } of lvLayers(LV.lay)) for (const o of L.instances || []) {
        if (lvLocked(o.uid)) continue; const p = lvCorners(o); const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
        if (Math.max(...xs) >= a && Math.min(...xs) <= c && Math.max(...ys) >= b && Math.min(...ys) <= d) LV.sel.add(o.uid);
      }
    } else if (!add) LV.selL = null;
    lvSelChanged();
  });
}
function lvClickSelect(hit, e) {
  if (hit == null) { if (!e.shiftKey) { LV.sel.clear(); LV.selL = null; } }
  else if (e.shiftKey || e.metaKey) LV.sel.has(hit) ? LV.sel.delete(hit) : LV.sel.add(hit);
  else { LV.sel = new Set([hit]); LV.selL = null; }
  lvSelChanged();
}
const lvSnapV = v => LVU.snap ? Math.round(v / LVU.gsize) * LVU.gsize : Math.round(v);
function lvMoveStart(e, dup) {
  let ids = [...LV.sel].filter(u => !lvLocked(u)); if (!ids.length) return;
  let start = null;
  lvDrag(e, (dx, dy, _a, _b, ev) => {
    if (!start) {
      if (Math.hypot(dx, dy) < 3) return;
      lvBegin(ids);
      if (dup) { ids = lvDuplicate(ids, 0); LV.sel = new Set(ids); lvBuild(); lvTree(); }
      start = ids.map(u => { const o = lvInst(u); return [o, o.world.x, o.world.y]; });
    }
    let wx = dx / LV.z, wy = dy / LV.z;
    if (ev.shiftKey) { if (Math.abs(wx) > Math.abs(wy)) wy = 0; else wx = 0; }
    for (const [o, x, y] of start) { o.world.x = lvSnapV(x + wx); o.world.y = lvSnapV(y + wy); lvPlace(o); }
    lvGizmo(); lvLive();
  }, () => { if (start) { lvEnd((dup ? 'Duplicated ' : 'Moved ') + lvName(ids)); lvProps(); } });
}
function lvResizeStart(e, o, hx, hy) {
  e.stopPropagation(); lvBlur();
  const w = o.world; const b0 = lvBox(o); const c = Math.cos(b0.a), s = Math.sin(b0.a);
  lvBegin([o.uid]);
  lvDrag(e, (dx, dy, _a, _b, ev) => {
    const [mx, my] = lvToWorld(ev.clientX, ev.clientY); const rx = mx - b0.x, ry = my - b0.y;
    const lu = rx * c + ry * s, lv = -rx * s + ry * c;
    let L = -b0.ox * b0.aw, R = (1 - b0.ox) * b0.aw, T = -b0.oy * b0.ah, B = (1 - b0.oy) * b0.ah;
    if (hx > 0) R = Math.max(L + 1, lu); if (hx < 0) L = Math.min(R - 1, lu);
    if (hy > 0) B = Math.max(T + 1, lv); if (hy < 0) T = Math.min(B - 1, lv);
    let nw = R - L, nh = B - T;
    if ((ev.shiftKey || LVU.aspect) && b0.aw && b0.ah) {
      const k = hx && hy ? Math.max(nw / b0.aw, nh / b0.ah) : hx ? nw / b0.aw : nh / b0.ah; nw = b0.aw * k; nh = b0.ah * k;
      if (!hy) { const cv = (T + B) / 2; T = cv - nh / 2; B = cv + nh / 2; } if (!hx) { const cu = (L + R) / 2; L = cu - nw / 2; R = cu + nw / 2; }
    }
    nw = Math.max(1, Math.round(nw)); nh = Math.max(1, Math.round(nh));
    if (hx > 0) R = L + nw; else if (hx < 0) L = R - nw; else { const cu = (L + R) / 2; L = cu - nw / 2; }
    if (hy > 0) B = T + nh; else if (hy < 0) T = B - nh; else { const cv = (T + B) / 2; T = cv - nh / 2; }
    const du = L + b0.ox * nw, dv = T + b0.oy * nh;
    w.x = Math.round(b0.x + du * c - dv * s); w.y = Math.round(b0.y + du * s + dv * c);
    w.width = (b0.fx ? -1 : 1) * nw; w.height = (b0.fy ? -1 : 1) * nh;
    lvPlace(o); lvGizmo(); lvLive();
  }, () => lvEnd('Resized ' + o.type));
}
function lvRotateStart(e, o) {
  e.stopPropagation(); lvBlur(); lvBegin([o.uid]);
  lvDrag(e, (dx, dy, _a, _b, ev) => {
    const st = lvStageRect(); const [cx, cy] = lvToScreen([o.world.x, o.world.y]);
    let a = Math.atan2(ev.clientY - st.top - cy, ev.clientX - st.left - cx) + Math.PI / 2;
    if (ev.shiftKey) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12);
    o.world.angle = ((a % TAU) + TAU) % TAU;
    lvPlace(o); lvGizmo(); lvLive();
  }, () => lvEnd('Rotated ' + o.type));
}
function lvWheel(e) {
  e.preventDefault(); const st = lvStageRect(); const mx = e.clientX - st.left, my = e.clientY - st.top;
  if (e.ctrlKey || e.metaKey || e.altKey) {
    const f = Math.exp(-lvClamp(e.deltaY, -60, 60) * .01);
    if (LVU.mode === '3d') { LV.z3 = lvClamp(LV.z3 * f, .03, 4); return lvRescale(); }
    else { const nz = lvClamp(LV.z * f, .03, 8); LV.px = mx - (mx - LV.px) * nz / LV.z; LV.py = my - (my - LV.py) * nz / LV.z; LV.z = nz; }
  } else if (LVU.mode === '3d') { LV.p3[0] -= e.deltaX; LV.p3[1] -= e.deltaY; }
  else { LV.px -= e.deltaX; LV.py -= e.deltaY; }
  lvView();
}
function lvHover(e) {
  const xy = $('#lv .lv-xy'); if (!xy || LVU.mode === '3d') return;
  const [x, y] = lvToWorld(e.clientX, e.clientY); xy.textContent = `X ${Math.round(x)}   Y ${Math.round(y)}`;
}

/* ---------- object commands ---------- */
function lvNewUid() {
  let m = 0;
  for (const l of S.proj.layouts || []) { for (const { L } of lvLayers(l)) for (const o of L.instances || []) m = Math.max(m, o.uid || 0); for (const o of l.data['nonworld-instances'] || []) m = Math.max(m, o.uid || 0); }
  for (const t of S.proj.types.values()) if (t['singleglobal-inst']) m = Math.max(m, t['singleglobal-inst'].uid || 0); // Touch, AJAX… keep their uid in the object type
  return m + 1;
}
const lvSid = () => Math.floor(1e14 + Math.random() * 8.99e14);
function lvDuplicate(ids, off) { // call inside lvBegin … lvEnd
  const out = [];
  for (const u of ids) {
    const f = lvFind(LV.lay, u); if (!f) continue;
    const pv = f.inst.properties && f.inst.properties[PV];
    const uid = lvNewUid(); lvKey(uid);
    const o = JSON.parse(JSON.stringify(f.inst, (k, v) => k === PV ? '' : v));
    if (pv !== undefined) { o.properties[PV] = pv; LV.lay.prev.set(uid, pv); }
    o.uid = uid; o.sid = lvSid(); o.world.x += off; o.world.y += off;
    f.L.instances.splice(f.idx + 1, 0, o); out.push(uid);
  }
  return out;
}
function lvDup() {
  const ids = [...LV.sel].filter(u => lvInst(u)); if (!ids.length) return;
  lvBlur(); lvBegin(ids); const n = lvDuplicate(ids, 24); lvEnd('Duplicated ' + lvName(ids));
  LV.sel = new Set(n); lvRefresh();
}
function lvDelete() {
  const ids = [...LV.sel].filter(u => !lvLocked(u)); if (!ids.length) return;
  lvEdit(ids, () => { for (const u of ids) { const f = lvFind(LV.lay, u); if (f) f.L.instances.splice(f.idx, 1); } }, 'Deleted ' + lvName(ids));
  LV.sel.clear(); lvRefresh();
}
function lvOrder(how) { // front / forward / backward / back, inside each object's own layer
  const ids = [...LV.sel].filter(u => lvInst(u)); if (!ids.length) return;
  const label = { front: 'Brought to front', forward: 'Brought forward', backward: 'Sent backward', back: 'Sent to back' }[how] + ' ' + lvName(ids);
  lvEdit(ids, () => {
    const fs = ids.map(u => lvFind(LV.lay, u)).sort((a, b) => how === 'front' || how === 'forward' ? b.idx - a.idx : a.idx - b.idx);
    for (const { inst } of fs) {
      const f = lvFind(LV.lay, inst.uid); const arr = f.L.instances; arr.splice(f.idx, 1);
      const to = how === 'front' ? arr.length : how === 'back' ? 0 : how === 'forward' ? Math.min(arr.length, f.idx + 1) : Math.max(0, f.idx - 1);
      arr.splice(to, 0, inst);
    }
  }, label);
  lvRefresh();
}
function lvToLayer(sid, ids = [...LV.sel]) {
  ids = ids.filter(u => lvInst(u)); const L = layerBySid(LV.lay, sid); if (!ids.length || !L) return;
  lvEdit(ids, () => { for (const u of ids) { const f = lvFind(LV.lay, u); if (!f || f.L === L) continue; f.L.instances.splice(f.idx, 1); (L.instances || (L.instances = [])).push(f.inst); } }, `Moved ${lvName(ids)} to ${L.name}`);
  lvRefresh();
}
function lvNudge(dx, dy) {
  const ids = [...LV.sel].filter(u => !lvLocked(u)); if (!ids.length) return;
  lvBegin(ids); LV.nudging = true;
  for (const u of ids) { const o = lvInst(u); o.world.x += dx; o.world.y += dy; lvPlace(o); }
  lvGizmo(); lvLive();
}
function lvSelectAll() { LV.sel = new Set(); for (const { L } of lvLayers(LV.lay)) for (const o of L.instances || []) if (!lvLocked(o.uid)) LV.sel.add(o.uid); LV.selL = null; lvSelChanged(); }
function lvSelChanged() { if (!LV) return; lvMarkSel(); lvGizmo(); lvTreeMark(); lvProps(); lvStatus(); }
function lvRefresh() {
  if (!LV) return;
  for (const u of [...LV.sel]) if (!lvInst(u)) LV.sel.delete(u);
  if (LV.selL != null && !layerBySid(LV.lay, LV.selL)) LV.selL = null;
  lvBuild(); lvTree(); lvProps(); lvStatus();
}
function lvCtx(e) {
  e.preventDefault(); lvBlur();
  const at = atMouse(e);
  const hits = lvHitsAt(e.clientX, e.clientY).map(el => el._uid);
  const top = LVU.mode === '3d' ? hits.find(u => !lvLocked(u)) : lvHit(e);
  if (top != null && !LV.sel.has(top)) { LV.sel = new Set([top]); LV.selL = null; lvSelChanged(); }
  const has = LV.sel.size > 0;
  const items = [];
  if (hits.length > 1) {
    for (const u of hits.slice(0, 10)) { const o = lvInst(u); const L = lvLayerOf(u); items.push({ group: 'Objects under the cursor', label: o.type, desc: `${L.name}${lvLocked(u) ? ' · locked' : ''}`, icon: LV.sel.has(u) ? 'check' : null, onClick: () => { LV.sel = new Set([u]); LV.selL = null; lvSelChanged(); } }); }
    items.push('sep');
  }
  if (has) items.push(
    { label: 'Duplicate', icon: 'copy', hint: MOD + 'D', onClick: lvDup },
    { label: 'Delete', icon: 'trash', danger: true, hint: '⌫', onClick: lvDelete }, 'sep',
    { label: 'Bring to Front', icon: 'up', hint: '⇧' + MOD + ']', onClick: () => lvOrder('front') },
    { label: 'Bring Forward', hint: MOD + ']', onClick: () => lvOrder('forward') },
    { label: 'Send Backward', hint: MOD + '[', onClick: () => lvOrder('backward') },
    { label: 'Send to Back', icon: 'down', hint: '⇧' + MOD + '[', onClick: () => lvOrder('back') },
    { label: 'Move to Layer…', icon: 'layers', onClick: () => menu(at, lvLayers(LV.lay).slice().reverse().map(({ L, d }) => ({ label: '  '.repeat(d) + L.name, icon: [...LV.sel].every(u => lvLayerOf(u) === L) ? 'check' : null, onClick: () => lvToLayer(L.sid) }))) }, 'sep',
    { label: 'Frame Selection', icon: 'frame', hint: 'F', onClick: () => lvFrame([...LV.sel]) });
  items.push({ label: 'Fit Layout', icon: 'max', hint: '⇧F', onClick: lvFit }, { label: 'Select All', hint: MOD + 'A', onClick: lvSelectAll },
    { label: LVU.grid ? 'Hide Grid' : 'Show Grid', icon: 'grid', hint: 'G', onClick: () => lvToggle('grid') });
  if (typeof lvCtxExtra === 'function') { const x = lvCtxExtra(e, at, top); if (x.length) { if (top == null) items.unshift(...x, 'sep'); else items.push('sep', ...x); } }
  menu(at, items);
}
function lvZoomMenu(anchor) {
  const set = z => { const st = lvStageRect(); if (LVU.mode === '3d') { LV.z3 = z; return lvRescale(); } else { const cx = st.width / 2, cy = st.height / 2; LV.px = cx - (cx - LV.px) * z / LV.z; LV.py = cy - (cy - LV.py) * z / LV.z; LV.z = z; } lvView(); };
  menu(anchor, [{ label: 'Fit Layout', hint: '⇧F', onClick: lvFit }, LV.sel.size ? { label: 'Frame Selection', hint: 'F', onClick: () => lvFrame([...LV.sel]) } : null, 'sep',
    ...[.25, .5, 1, 2].map(z => ({ label: z * 100 + '%', onClick: () => set(z) }))].filter(Boolean));
}
function lvHelp(anchor) {
  const k = (keys, what) => ({ label: what, hint: keys, onClick: () => { } });
  menu(anchor, [k('V / H', 'Select tool / Hand tool'), k('Space drag', 'Pan'), k('Pinch, ⌘ scroll', 'Zoom at the cursor'), k('F / ⇧F', 'Frame selection / fit layout'),
    k('⇧ drag', 'Move on one axis · keep proportions on a handle'), k('⌥ drag', 'Duplicate and move'), k('Arrows (⇧)', 'Nudge 1 px (10 px)'),
    k(MOD + 'D / ⌫', 'Duplicate / delete'), k(MOD + '[ ]', 'Send backward / bring forward'), k(MOD + 'Z / ⇧' + MOD + 'Z', 'Undo / redo inside Layout View'),
    k('G', 'Grid'), k('Enter / ' + MOD + 'S', 'OK / OK and save'), k('Right-click', 'Pick any object under the cursor')], { width: 380 });
}

/* ---------- keys ---------- */
addEventListener('keydown', e => {
  if (!LV || $('#modal') || $('#pal')) return;
  const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  const inField = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]');
  if (e.key === 'Escape') { if (popEl) { closePop(); return; } if (inField) { e.target.blur(); return; } if (LV.sel.size || LV.selL != null) { LV.sel.clear(); LV.selL = null; lvSelChanged(); } return; }
  if (mod && k === 's') { e.preventDefault(); lvOK(true); return; }
  if (inField) return;
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? lvRedo() : lvUndo(); return; }
  if (mod && k === 'y') { e.preventDefault(); lvRedo(); return; }
  if (mod && k === 'a') { e.preventDefault(); lvSelectAll(); return; }
  if (mod && k === 'd') { e.preventDefault(); lvDup(); return; }
  if (mod && (e.key === ']' || e.key === '[' || e.code === 'BracketRight' || e.code === 'BracketLeft')) { e.preventDefault(); const up = e.code === 'BracketRight' || e.key === ']'; lvOrder(e.shiftKey ? (up ? 'front' : 'back') : (up ? 'forward' : 'backward')); return; }
  if (mod) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); lvDelete(); return; }
  if (e.key === 'Enter') { e.preventDefault(); lvOK(); return; }
  if (e.key === ' ') { e.preventDefault(); if (!LV.space) { LV.space = true; $('#lv .lv-stage').classList.add('pan'); } return; }
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[e.key] && LVU.mode === '2d') { e.preventDefault(); const s = e.shiftKey ? 10 : 1; lvNudge(arrows[e.key][0] * s, arrows[e.key][1] * s); return; }
  if (k === 'v') lvTool('select'); else if (k === 'h') lvTool('hand');
  else if (k === 'f') { e.shiftKey || !LV.sel.size ? lvFit() : lvFrame([...LV.sel]); }
  else if (k === 'g') lvToggle('grid');
}, true);
addEventListener('keyup', e => {
  if (!LV) return;
  if (e.key === ' ') { LV.space = false; const st = $('#lv .lv-stage'); if (st) st.classList.toggle('pan', LV.tool === 'hand'); }
  if (e.key.startsWith('Arrow') && LV.nudging) { LV.nudging = false; lvEnd('Nudged ' + lvName([...LV.sel])); lvProps(); }
}, true);

/* ---------- layers & objects tree (top of the stack first, like the canvas) ---------- */
function lvTree() {
  const t = $('#lv .lv-tree'); if (!t) return;
  const q = ($('#lv .lv-filter input') || {}).value?.trim().toLowerCase() || '';
  t.replaceChildren();
  for (const { L, d } of lvLayers(LV.lay).slice().reverse()) {
    const insts = (L.instances || []).slice().reverse().filter(o => !q || o.type.toLowerCase().includes(q));
    if (q && !insts.length && !L.name.toLowerCase().includes(q)) continue;
    const open = q || !LV.fold.has(L.sid);
    const hidden = LV.hideL.has(L.sid), locked = LV.lockL.has(L.sid);
    const row = h('div', { class: 'lv-tr lay' + (LV.selL === L.sid ? ' on' : '') + (hidden ? ' off' : ''), style: { paddingLeft: 6 + d * 14 + 'px' }, draggable: d === 0 ? 'true' : null, title: L.isInitiallyVisible === false ? 'Starts hidden in the game (Initially visible is off)' : null },
      h('button', { class: 'lv-fold' + (open ? ' open' : ''), onclick: e => { e.stopPropagation(); LV.fold.has(L.sid) ? LV.fold.delete(L.sid) : LV.fold.add(L.sid); lvTree(); } }, ic('chev')),
      ic('layers'), h('span', { class: 'lv-tn' }, L.name), L.isInitiallyVisible === false ? h('span', { class: 'lv-tag' }, 'hidden at start') : null,
      h('span', { class: 'lv-cnt' }, (L.instances || []).length),
      h('button', { class: 'lv-tb' + (hidden ? ' act' : ''), title: hidden ? 'Show in Layout View' : 'Hide in Layout View (not saved)', onclick: e => { e.stopPropagation(); hidden ? LV.hideL.delete(L.sid) : LV.hideL.add(L.sid); lvLayerStyles(); lvTree(); lvGizmo(); } }, ic(hidden ? 'eyeoff' : 'eye')),
      h('button', { class: 'lv-tb' + (locked ? ' act' : ''), title: locked ? 'Unlock' : 'Lock so clicks go through (not saved)', onclick: e => { e.stopPropagation(); locked ? LV.lockL.delete(L.sid) : LV.lockL.add(L.sid); lvTree(); lvGizmo(); } }, ic(locked ? 'lock' : 'unlock')));
    row.addEventListener('click', () => { lvBlur(); LV.sel.clear(); LV.selL = L.sid; lvSelChanged(); });
    lvTreeDnD(row, { kind: 'layer', sid: L.sid });
    t.append(row);
    if (!open) continue;
    for (const o of insts) {
      const pv = o.properties && o.properties[PV]; const ohid = o.showing === false;
      const r = h('div', { class: 'lv-tr obj' + (LV.sel.has(o.uid) ? ' on' : '') + (ohid ? ' off' : ''), style: { paddingLeft: 26 + d * 14 + 'px' }, draggable: 'true' },
        pv ? h('img', { class: 'lv-th', src: lvURL(pv), alt: '' }) : h('span', { class: 'lv-th' }),
        h('span', { class: 'lv-tn' }, o.type), h('span', { class: 'lv-uid' }, '#' + o.uid),
        h('button', { class: 'lv-tb' + (ohid ? ' act' : ''), title: ohid ? 'Show in the editor (saved, like C3)' : 'Hide in the editor (saved, like C3)', onclick: e => { e.stopPropagation(); lvEdit([o.uid], () => { if (o.showing === false) o.showing = true; else o.showing = false; }, (ohid ? 'Showed ' : 'Hid ') + o.type); lvPlace(o); lvTree(); lvGizmo(); } }, ic(ohid ? 'eyeoff' : 'eye')),
        h('button', { class: 'lv-tb' + (o.locked ? ' act' : ''), title: o.locked ? 'Unlock (saved, like C3)' : 'Lock (saved, like C3)', onclick: e => { e.stopPropagation(); lvEdit([o.uid], () => { o.locked = !o.locked; }, (o.locked ? 'Unlocked ' : 'Locked ') + o.type); lvTree(); lvGizmo(); lvProps(); } }, ic(o.locked ? 'lock' : 'unlock')));
      r._uid = o.uid;
      r.addEventListener('click', e => {
        lvBlur();
        if (e.shiftKey || e.metaKey || e.ctrlKey) LV.sel.has(o.uid) ? LV.sel.delete(o.uid) : LV.sel.add(o.uid); else LV.sel = new Set([o.uid]);
        LV.selL = null; lvSelChanged();
      });
      r.addEventListener('dblclick', () => lvFrame([o.uid]));
      lvTreeDnD(r, { kind: 'obj', uid: o.uid });
      t.append(r);
    }
  }
}
function lvTreeMark() {
  $$('#lv .lv-tr.obj').forEach(r => r.classList.toggle('on', LV.sel.has(r._uid)));
  $$('#lv .lv-tr.lay').forEach(r => r.classList.remove('on'));
  if (LV.selL != null) lvTree();
  const r = $$('#lv .lv-tr.obj.on')[0]; if (r) r.scrollIntoView({ block: 'nearest' });
}
function lvTreeDnD(row, me) { // drag objects onto a layer (or between objects) and layers between layers
  row.addEventListener('dragstart', e => { LV.dnd = me; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'lv'); requestAnimationFrame(() => row.classList.add('dragging')); });
  row.addEventListener('dragend', () => { LV.dnd = null; row.classList.remove('dragging'); $$('#lv .dt-a,#lv .dt-b,#lv .dt-in').forEach(x => x.classList.remove('dt-a', 'dt-b', 'dt-in')); });
  const zone = e => {
    const d = LV.dnd; if (!d) return null;
    if (d.kind === 'layer') return me.kind === 'layer' && me.sid !== d.sid && lvLayers(LV.lay).some(x => x.L.sid === me.sid && x.d === 0) ? (e.offsetY < row.offsetHeight / 2 ? 'a' : 'b') : null;
    if (me.kind === 'layer') return 'in';
    return me.uid === d.uid ? null : e.offsetY < row.offsetHeight / 2 ? 'a' : 'b';
  };
  row.addEventListener('dragover', e => { const z = zone(e); if (!z) return; e.preventDefault(); row.classList.remove('dt-a', 'dt-b', 'dt-in'); row.classList.add('dt-' + z); });
  row.addEventListener('dragleave', () => row.classList.remove('dt-a', 'dt-b', 'dt-in'));
  row.addEventListener('drop', e => {
    const z = zone(e); const d = LV.dnd; if (!z || !d) return; e.preventDefault(); row.classList.remove('dt-a', 'dt-b', 'dt-in');
    if (d.kind === 'layer') { // the list shows the top layer first, so "above" means later in the array
      const L = layerBySid(LV.lay, d.sid);
      lvEdit(['order'], () => { const arr = LV.lay.data.layers; arr.splice(arr.indexOf(L), 1); const ti = arr.findIndex(x => x.sid === me.sid); arr.splice(ti + (z === 'a' ? 1 : 0), 0, L); }, 'Moved layer ' + L.name);
      return lvRefresh();
    }
    const ids = LV.sel.has(d.uid) ? [...LV.sel] : [d.uid];
    if (z === 'in') return lvToLayer(me.sid, ids);
    lvEdit(ids, () => {
      for (const u of ids) {
        if (u === me.uid) continue; const f = lvFind(LV.lay, u); f.L.instances.splice(f.idx, 1);
        const t = lvFind(LV.lay, me.uid); t.L.instances.splice(t.idx + (z === 'a' ? 1 : 0), 0, f.inst);
      }
    }, 'Reordered ' + lvName(ids));
    lvRefresh();
  });
}

/* ---------- Properties (C3's Properties bar) ---------- */
const LV_LABELS = { 'kg-bundle-url': 'Bundle URL', 'kg-cache-key': 'Cache key', zElevation: 'Z elevation', vpX: 'Vanishing point X', vpY: 'Vanishing point Y', parallaxX: 'Parallax X', parallaxY: 'Parallax Y', isHTMLElementsLayer: 'HTML elements layer' };
const lvPretty = k => {
  if (LV_LABELS[k]) return LV_LABELS[k];
  let t = k.replace(/^kg-/, '').replace(/[-_]/g, ' ').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().replace(/^is /, '');
  t = t.replace(/\b(url|id|uid|html|json)\b/g, x => x.toUpperCase());
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const PLUGINS = { kononabundleobject: 'Konona Bundle Object', Sprite: 'Sprite', Text: 'Text', Json: 'JSON', AJAX: 'AJAX', Touch: 'Touch' };
function lvLive() { for (const f of LV.live) f(); lvStatus(); }
function lvAfter() { for (const u of LV.sel) { const o = lvInst(u); if (o) lvPlace(o); } lvGizmo(); lvLive(); }
function lvSec(id, title, kids, o = {}) {
  const open = LVU.fold[id] !== false;
  const sec = h('section', { class: 'lv-sec' + (open ? ' open' : '') },
    h('button', { class: 'lv-sh', onclick: () => { LVU.fold[id] = sec.classList.toggle('open'); lvSaveU(); } }, ic('chev'), h('span', null, title), o.badge != null ? h('span', { class: 'lv-badge' }, o.badge) : null),
    h('div', { class: 'lv-sb' }, ...kids.filter(Boolean)));
  return sec;
}
const lvRow = (label, ...ctl) => h('div', { class: 'lv-row' }, typeof label === 'string' ? h('label', { title: label }, label) : label, h('div', { class: 'lv-ctl' }, ...ctl.filter(Boolean)));
const lvNumParse = s => { s = String(s).trim(); if (!s || !NUMRE.test(s)) return null; return +s; };
/* a number box bound to get/set over objects; begins an undo step on the first change, ends it on change/blur */
function lvNum(objs, keys, get, set, o = {}) {
  const fmt = v => o.fmt ? o.fmt(v) : String(+(+v).toFixed(o.dp ?? 2));
  const cur = () => { const vs = objs.map(get); return vs.every(v => v === vs[0]) ? fmt(vs[0]) : ''; };
  const inp = h('input', { class: 'lv-in num', value: cur(), placeholder: '—', spellcheck: 'false' });
  const apply = v => { lvBegin(keys); objs.forEach((x, i) => set(x, v, i)); (o.after || lvAfter)(); };
  inp.addEventListener('input', () => { const v = lvNumParse(inp.value); if (v != null) apply(v); });
  inp.addEventListener('change', () => { lvEnd(o.label); inp.value = cur(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') inp.blur();
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const st = (o.step || 1) * (e.shiftKey ? 10 : 1) * (e.key === 'ArrowUp' ? 1 : -1); lvBegin(keys); objs.forEach((x, i) => set(x, +(get(x) + st).toFixed(4), i)); (o.after || lvAfter)(); inp.value = cur(); }
  });
  inp.addEventListener('blur', () => lvEnd(o.label));
  LV.live.push(() => { if (document.activeElement !== inp) inp.value = cur(); });
  inp._scrub = { objs, keys, get, set, o };
  return inp;
}
function lvScrub(label, inp) { // drag the label sideways to change the number, like C3 / Unity
  const lab = h('label', { class: 'scrub', title: label + ' — drag sideways to change' }, label);
  lab.addEventListener('pointerdown', e => {
    const { objs, keys, get, set, o } = inp._scrub; lvBlur(); const starts = objs.map(get); let moved = false;
    lvDrag(e, dx => { if (!moved && Math.abs(dx) < 2) return; moved = true; lvBegin(keys); objs.forEach((x, i) => set(x, +(starts[i] + dx * (o.step || 1) * (e.shiftKey ? 10 : 1)).toFixed(o.dp ?? 2), i)); (o.after || lvAfter)(); },
      () => { if (moved) lvEnd(o.label); });
  });
  return lab;
}
const lvPair = (a, la, b, lb) => h('div', { class: 'lv-pair' }, h('span', { class: 'lv-mini' }, lvScrub(la, a)), a, h('span', { class: 'lv-mini' }, lvScrub(lb, b)), b);
function lvToggleCtl(get, set, keys, label, after) {
  const b = h('button', { class: 'lv-sw' + (get() ? ' on' : ''), role: 'switch', onclick: () => { lvEdit(keys, () => set(!get()), label); b.classList.toggle('on', !!get()); (after || lvAfter)(); } });
  LV.live.push(() => b.classList.toggle('on', !!get()));
  return b;
}
function lvText(get, set, keys, label, opts, after) {
  const id = opts && opts.length ? 'lvdl' + Math.random().toString(36).slice(2, 8) : null;
  const inp = h('input', { class: 'lv-in', value: get() ?? '', spellcheck: 'false', list: id });
  inp.addEventListener('input', () => { lvBegin(keys); set(inp.value); (after || (() => lvLive()))(); });
  inp.addEventListener('change', () => lvEnd(label)); inp.addEventListener('blur', () => lvEnd(label));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
  LV.live.push(() => { if (document.activeElement !== inp) inp.value = get() ?? ''; });
  return id ? [inp, h('datalist', { id }, ...[...opts].slice(0, 60).map(v => h('option', { value: v })))] : inp;
}
const toHex = c => '#' + c.slice(0, 3).map(v => Math.round(lvClamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
const fromHex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
function lvColor(get, keys, label, after, alpha = true) { // [r, g, b, a] in 0..1
  const c = get();
  const pick = h('input', { type: 'color', class: 'lv-color', value: toHex(c) });
  pick.addEventListener('input', () => { lvBegin(keys); const [r, g, b] = fromHex(pick.value); const a = get(); a[0] = +r.toFixed(4); a[1] = +g.toFixed(4); a[2] = +b.toFixed(4); (after || lvAfter)(); });
  pick.addEventListener('change', () => lvEnd(label));
  const al = alpha ? lvNum([0], keys, () => Math.round(get()[3] * 100), (_, v) => { get()[3] = lvClamp(v, 0, 100) / 100; }, { label, after, dp: 0, fmt: v => String(v) }) : null;
  LV.live.push(() => { pick.value = toHex(get()); });
  return h('div', { class: 'lv-colrow' }, pick, h('span', { class: 'lv-hex' }, toHex(c).toUpperCase()), al ? h('span', { class: 'lv-mini' }, 'α') : null, al, al ? h('span', { class: 'lv-unit' }, '%') : null);
}
/* any plain value: boolean → switch, number → box, string → text (with suggestions), [r,g,b,a] → colour */
function lvPrim(obj, key, keys, label, after) {
  const v = obj[key];
  if (typeof v === 'boolean') return lvToggleCtl(() => obj[key], x => { obj[key] = x; }, keys, label, after);
  if (typeof v === 'number') return lvNum([obj], keys, x => x[key], (x, n) => { x[key] = n; }, { label, after, dp: 4 });
  if (typeof v === 'string') return lvText(() => obj[key], s => { obj[key] = s; }, keys, label, LV.seen.get(key), after);
  if (Array.isArray(v) && v.length >= 3 && v.length <= 4 && v.every(x => typeof x === 'number' && x >= 0 && x <= 1)) return lvColor(() => obj[key], keys, label, after, v.length === 4);
  return h('code', { class: 'lv-ro', title: JSON.stringify(v) }, JSON.stringify(v).slice(0, 60));
}
function lvProps() {
  const box = $('#lv .lv-props'); if (!box || !LV) return;
  const ae = document.activeElement; if (ae && box.contains(ae)) ae.blur();
  box.replaceChildren(); LV.live = [];
  const objs = [...LV.sel].map(lvInst).filter(Boolean);
  if (objs.length) return lvInstProps(box, objs);
  if (LV.selL != null) { const L = layerBySid(LV.lay, LV.selL); if (L) return lvLayerProps(box, L); }
  lvLayoutProps(box);
}
function lvHead(thumb, title, sub, extra) {
  return h('div', { class: 'lv-head' }, h('div', { class: 'lv-thumb' }, thumb), h('div', { class: 'lv-ht' }, h('b', { title }, title), h('span', null, sub), extra || null));
}
function lvInstProps(box, objs) {
  const P = S.proj; const one = objs.length === 1 ? objs[0] : null; const keys = objs.map(o => o.uid);
  const W = o => o.world;
  if (one) {
    const type = P.types.get(one.type) || {}; const pv = one.properties && one.properties[PV];
    const fams = [...P.fams].filter(([, f]) => (f.members || []).includes(one.type)).map(([n]) => n);
    const img = pv ? h('img', { src: lvURL(pv), alt: '' }) : ic('cube');
    box.append(lvHead(img, one.type, `${PLUGINS[type['plugin-id']] || type['plugin-id'] || 'Object'} · UID ${one.uid}`,
      fams.length ? h('div', { class: 'lv-chips' }, ...fams.map(f => h('span', { class: 'lv-chip' + (/^Mode_/.test(f) ? ' mode' : '') }, f))) : null));
    if (pv) { const dims = h('span', { class: 'lv-dim' }); img.addEventListener('load', () => { dims.textContent = `preview ${img.naturalWidth} × ${img.naturalHeight}`; }); box.querySelector('.lv-ht').append(dims); }
  } else {
    const types = [...new Set(objs.map(o => o.type))];
    box.append(lvHead(h('b', { class: 'lv-many' }, objs.length), `${objs.length} objects`, types.length === 1 ? types[0] : `${types.length} types`, h('span', { class: 'lv-dim' }, 'Common properties edit all of them')));
  }
  if (objs.some(o => lvLocked(o.uid))) box.append(h('div', { class: 'lv-note' }, ic('lock'), 'Locked or hidden objects can still be edited here, but not on the canvas.'));
  const layers = lvLayers(LV.lay);
  const curL = new Set(objs.map(o => lvLayerOf(o.uid).sid));
  const laySel = h('select', { class: 'lv-in', onchange: e => lvToLayer(+e.target.value, objs.map(o => o.uid)) },
    curL.size > 1 ? h('option', { value: '', selected: true, disabled: true }, '— several —') : null,
    ...layers.map(({ L, d }) => h('option', { value: L.sid, selected: curL.size === 1 && curL.has(L.sid) }, '  '.repeat(d) + L.name)));
  const num = (get, set, o) => lvNum(objs, keys, get, set, o);
  const x = num(o => W(o).x, (o, v) => { W(o).x = v; }, { label: 'Changed X' }), y = num(o => W(o).y, (o, v) => { W(o).y = v; }, { label: 'Changed Y' });
  const ratio = objs.map(o => W(o).height ? W(o).width / W(o).height : 1);
  const sw = num(o => Math.abs(W(o).width), (o, v, i) => { const s = Math.sign(W(o).width) || 1; W(o).width = s * Math.max(0, v); if (LVU.aspect) W(o).height = Math.sign(W(o).height || 1) * Math.round(Math.max(0, v) / ratio[i]); }, { label: 'Changed width' });
  const sh = num(o => Math.abs(W(o).height), (o, v, i) => { const s = Math.sign(W(o).height) || 1; W(o).height = s * Math.max(0, v); if (LVU.aspect) W(o).width = Math.sign(W(o).width || 1) * Math.round(Math.max(0, v) * ratio[i]); }, { label: 'Changed height' });
  const link = h('button', { class: 'lv-link' + (LVU.aspect ? ' on' : ''), title: 'Keep proportions', onclick: () => { LVU.aspect = !LVU.aspect; lvSaveU(); link.classList.toggle('on', LVU.aspect); } }, ic('link'));
  const ox = num(o => W(o).originX, (o, v) => { W(o).originX = v; }, { label: 'Changed origin', step: .01, dp: 3 }), oy = num(o => W(o).originY, (o, v) => { W(o).originY = v; }, { label: 'Changed origin', step: .01, dp: 3 });
  const degOf = o => +((W(o).angle || 0) * 180 / Math.PI).toFixed(2);
  const setDeg = (o, v) => { W(o).angle = ((v * Math.PI / 180) % TAU + TAU) % TAU; };
  const ang = num(degOf, setDeg, { label: 'Rotated', dp: 2 });
  const angR = h('input', { type: 'range', class: 'lv-range', min: 0, max: 360, step: 1, value: degOf(objs[0]) });
  angR.addEventListener('input', () => { lvBegin(keys); objs.forEach(o => setDeg(o, +angR.value)); lvAfter(); });
  angR.addEventListener('change', () => lvEnd('Rotated ' + lvName(keys)));
  LV.live.push(() => { angR.value = degOf(objs[0]); });
  const opa = o => Math.round((W(o).color ? W(o).color[3] : 1) * 100);
  const setOpa = (o, v) => { if (!W(o).color) W(o).color = [1, 1, 1, 1]; W(o).color[3] = lvClamp(v, 0, 100) / 100; };
  const op = num(opa, setOpa, { label: 'Changed opacity', dp: 0 });
  const opR = h('input', { type: 'range', class: 'lv-range', min: 0, max: 100, value: opa(objs[0]) });
  opR.addEventListener('input', () => { lvBegin(keys); objs.forEach(o => setOpa(o, +opR.value)); lvAfter(); });
  opR.addEventListener('change', () => lvEnd('Changed opacity'));
  LV.live.push(() => { opR.value = opa(objs[0]); });
  const zf = num(o => W(o).z || 0, (o, v) => { W(o).z = v; }, { label: 'Changed Z elevation' });
  box.append(lvSec('common', 'Common', [
    lvRow('Layer', laySel),
    lvRow('Position', lvPair(x, 'X', y, 'Y')),
    lvRow('Size', lvPair(sw, 'W', sh, 'H'), link),
    lvRow('Angle', angR, ang, h('span', { class: 'lv-unit' }, '°')),
    lvRow('Opacity', opR, op, h('span', { class: 'lv-unit' }, '%')),
    lvRow(lvScrub('Z elevation', zf), zf),
    lvRow('Origin', lvPair(ox, 'X', oy, 'Y')),
    one && W(one).color ? lvRow('Color', lvColor(() => W(one).color, keys, 'Changed color', null, false)) : null,
  ]));
  box.append(lvSec('editor', 'Editor', [
    lvRow('Visible', lvToggleCtl(() => objs.every(o => o.showing !== false), v => objs.forEach(o => { o.showing = v; }), keys, 'Changed visibility', () => { lvAfter(); lvTree(); })),
    lvRow('Locked', lvToggleCtl(() => objs.every(o => !!o.locked), v => objs.forEach(o => { o.locked = v; }), keys, 'Changed lock', () => { lvAfter(); lvTree(); })),
    one ? lvRow('Tags', lvText(() => one.tags, s => { one.tags = s; }, keys, 'Changed tags')) : null,
  ]));
  if (!one) return;
  const type = P.types.get(one.type) || {};
  const plugKeys = Object.keys(one.properties || {}).filter(k => k !== PV);
  if (plugKeys.length) box.append(lvSec('plugin', PLUGINS[type['plugin-id']] || 'Plugin properties', plugKeys.map(k => lvRow(lvPretty(k), lvPrim(one.properties, k, keys, 'Changed ' + lvPretty(k).toLowerCase())))));
  const fams = [...P.fams.values()].filter(f => (f.members || []).includes(one.type));
  const defs = [...(type.instanceVariables || []), ...fams.flatMap(f => f.instanceVariables || [])];
  if (defs.length) {
    const iv = one.instanceVariables || (one.instanceVariables = {});
    const def = d => d.type === 'boolean' ? false : d.type === 'number' ? 0 : '';
    box.append(lvSec('vars', 'Instance variables', defs.map(d => {
      const get = () => d.name in iv ? iv[d.name] : def(d); const set = v => { iv[d.name] = v; };
      const lab = h('label', { title: d.desc && d.desc !== String(get()) ? d.desc : d.name }, d.name);
      const ctl = d.type === 'boolean' ? lvToggleCtl(get, set, keys, 'Changed ' + d.name)
        : d.type === 'number' ? lvNum([one], keys, () => get(), (_, v) => set(v), { label: 'Changed ' + d.name, dp: 4 })
          : lvText(get, set, keys, 'Changed ' + d.name);
      return lvRow(lab, ctl);
    }), { badge: defs.length }));
  }
  const btypes = [...(type.behaviorTypes || []), ...fams.flatMap(f => f.behaviorTypes || [])];
  for (const [bn, b] of Object.entries(one.behaviors || {})) {
    const bt = btypes.find(t => t.name === bn); const props = b.properties || {};
    box.append(lvSec('beh:' + bn, bn + (bt && bt.behaviorId !== bn ? ` · ${bt.behaviorId}` : ''),
      Object.keys(props).map(k => lvRow(lvPretty(k), lvPrim(props, k, keys, `Changed ${bn} ${lvPretty(k).toLowerCase()}`))), { badge: 'behavior' }));
  }
}
function lvLayerProps(box, L) {
  const all = lvLayers(LV.lay); const i = all.findIndex(x => x.L === L);
  box.append(lvHead(ic('layers'), L.name, `Layer ${i} of ${all.length - 1} · ${(L.instances || []).length} objects`, h('span', { class: 'lv-dim' }, 'Renaming a layer is left to C3: events refer to it by name.')));
  const keys = ['L' + L.sid]; const after = () => { lvLayerStyles(); lvLive(); lvTree(); };
  const skip = new Set(['name', 'sid', 'instances', 'subLayers', 'effectTypes', 'overriden']);
  const fields = Object.keys(L).filter(k => !skip.has(k));
  box.append(lvSec('layer', 'Layer', fields.map(k => lvRow(lvPretty(k), lvPrim(L, k, keys, `Changed ${L.name} ${lvPretty(k).toLowerCase()}`, after)))));
}
function lvLayoutProps(box) {
  const d = LV.lay.data; const n = lvLayers(LV.lay).reduce((s, x) => s + (x.L.instances || []).length, 0);
  box.append(lvHead(ic('cube'), d.name, `Layout · ${lvLayers(LV.lay).length} layers · ${n} objects`, d.eventSheet ? h('span', { class: 'lv-dim' }, 'Event sheet: ' + d.eventSheet) : null));
  box.append(h('div', { class: 'lv-note' }, ic('info'), 'Click an object or a layer to edit it. Right-click the canvas to pick any object under the cursor.'));
  const skip = new Set(['name', 'sid', 'layers', 'nonworld-instances', 'effectTypes']);
  const after = () => { lvBuild(); lvLive(); };
  box.append(lvSec('layout', 'Layout', Object.keys(d).filter(k => !skip.has(k)).map(k => lvRow(lvPretty(k), lvPrim(d, k, ['layout'], 'Changed layout ' + lvPretty(k).toLowerCase(), after)))));
  const nw = d['nonworld-instances'] || [];
  if (nw.length) box.append(lvSec('nonworld', 'Non-world objects', [h('div', { class: 'lv-chips pad' }, ...nw.map(o => h('span', { class: 'lv-chip' }, o.type)))], { badge: nw.length }));
}

/* ---------- bottom bar ---------- */
function lvStatus() {
  if (!LV || !$('#lv')) return;
  const n = LV.undo.length;
  const c = $('#lv .lv-changes'); if (c) c.textContent = n ? `${n} edit${n === 1 ? '' : 's'} · OK keeps ${n === 1 ? 'it' : 'them'}` : 'No changes yet';
  const u = $('#lv [data-a=undo]'), r = $('#lv [data-a=redo]'); if (u) u.disabled = !n; if (r) r.disabled = !LV.redo.length;
  const si = $('#lv .lv-selinfo');
  if (si) {
    const objs = [...LV.sel].map(lvInst).filter(Boolean);
    si.textContent = objs.length === 1 ? `${objs[0].type} · ${Math.round(objs[0].world.x)}, ${Math.round(objs[0].world.y)} · ${Math.abs(Math.round(objs[0].world.width))} × ${Math.abs(Math.round(objs[0].world.height))}`
      : objs.length ? `${objs.length} objects selected` : LV.selL != null ? 'Layer ' + (layerBySid(LV.lay, LV.selL) || {}).name : '';
  }
  lvHint();
}
