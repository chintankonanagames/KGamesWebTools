/* C3 Studio · Unity mode.
   The same project, laid out like the Unity Editor:
     Hierarchy   = the sheet's events as GameObjects (sub-events are children)
     Event Sheet = the code view (Scene view: overview, F frames the selection)
     Inspector   = the selected event: Conditions + one component per action, every op param a field
     Project     = sheets, object types, families and the op reference · Console = problems
   Loaded after app.js and shares its state (S), editors (ed, mutate …) and renderers. */
'use strict';

Object.assign(ICONS, {
  cube: '<path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="M4.3 7.6L12 12l7.7-4.4M12 12v8.9"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>',
  kebab: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.2-2.5 4M12 17.5h.01"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  max: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M9 14h12"/>',
  tree: '<path d="M5 4v14h6M5 9h6"/><rect x="12" y="6.5" width="8" height="5" rx="1"/><rect x="12" y="15.5" width="8" height="5" rx="1"/>',
  console: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  minus: '<path d="M5 12h14"/>',
  collapse: '<path d="M15 6l-6 6 6 6"/>',
});

/* =========================================================================================
   workspace state (sizes and closed panels are remembered)
   ========================================================================================= */
const U_DEF = { hw: 280, iw: 410, bh: 220 };
const U = { ...U_DEF, hide: {}, btab: 'project', pf: 'sheets', cscope: 'all', csev: { error: true, warn: true } };
try { Object.assign(U, JSON.parse(localStorage.getItem('c3s.unity') || '{}')); } catch { }
const saveU = () => localStorage.setItem('c3s.unity', JSON.stringify(U));
Object.assign(S, { hcol: new Set(), hcolFor: null, hq: '', pq: '', cq: '', asset: null, lock: null, uopen: new Set(), cclosed: new Set(), umax: null, hoverPanel: null, inspStale: false, botStale: false, hrows: [], ustat: null });
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const focusIn = el => { el = typeof el === 'string' ? $(el) : el; const a = document.activeElement; return !!(el && a && a !== document.body && el.contains(a) && a.matches('.ed,input,textarea')); };
const KC = { when: 'var(--when)', if: 'var(--if)', else: 'var(--else)', fn: 'var(--fn)', tick: 'var(--faint)' };
const saveHcol = () => localStorage.setItem('c3s.hcol.' + S.proj.name, JSON.stringify([...S.hcol].slice(-3000)));

function setLayout(l) {
  S.layout = l; localStorage.setItem('c3s.layout', l);
  document.documentElement.dataset.skin = l === 'unity' ? 'unity' : '';
  closePop();
  if (S.proj) renderApp(); else renderWelcome();
}

/* =========================================================================================
   shell
   ========================================================================================= */
function renderUnityApp() {
  const app = $('#app');
  if (S.hcolFor !== S.proj.name) {
    S.hcolFor = S.proj.name; S.asset = null; S.lock = null; S.hq = '';
    try { S.hcol = new Set(JSON.parse(localStorage.getItem('c3s.hcol.' + S.proj.name) || '[]')); } catch { S.hcol = new Set(); }
  }
  const hier = h('section', { class: 'u-panel', id: 'p-hier', 'data-p': 'hier' },
    tabStrip('hier', [uTab('Hierarchy', 'tree', true)], [h('button', { class: 'u-tbtn', title: `Collapse (${MOD}B)`, onclick: () => togglePanel('hier', true) }, ic('collapse'))]),
    h('div', { class: 'u-bar2' },
      h('button', { class: 'u-btn sm', title: 'Create', onclick: e => createMenu(e.currentTarget) }, ic('plus'), ic('chev')),
      h('label', { class: 'u-search' }, ic('search'), h('input', { id: 'hier-q', placeholder: 'Search events, ops, objects', value: S.hq, spellcheck: 'false', oninput: e => { S.hq = e.target.value; renderHierarchy(); }, onkeydown: e => { if (e.key === 'Escape') { e.target.value = ''; S.hq = ''; renderHierarchy(); } } }))),
    h('div', { class: 'u-list', id: 'hier-list', tabindex: '0', onkeydown: hierKey }));
  const scene = h('section', { class: 'u-panel', id: 'p-scene', 'data-p': 'scene' },
    tabStrip('scene', [h('div', { class: 'u-stabs', id: 'sheet-tabs' })]),
    h('div', { class: 'u-stools', id: 'scene-tools' }),
    h('div', { id: 'scroller' }, h('div', { id: 'sheet' })));
  const insp = h('section', { class: 'u-panel', id: 'p-insp', 'data-p': 'insp' },
    tabStrip('insp', [uTab('Inspector', 'info', true)], [
      h('button', { class: 'u-tbtn', id: 'insp-lock', title: 'Lock the Inspector to this selection', onclick: toggleLock }, ic('unlock')),
      h('button', { class: 'u-tbtn', title: 'Collapse', onclick: () => togglePanel('insp', true) }, ic('collapse', 'flip'))]),
    h('div', { class: 'u-ibody', id: 'insp-body' }));
  const bottom = h('section', { class: 'u-panel', id: 'p-bottom', 'data-p': 'bottom' });
  app.append(
    h('div', { class: 'u-top', id: 'utool' }),
    h('div', { class: 'u-work', id: 'uwork' },
      rail('hier', 'Hierarchy', 'tree', 'left'),
      h('div', { class: 'u-left' }, h('div', { class: 'u-upper' }, hier, split('hw', 1, 'v'), scene), split('bh', -1, 'h'), bottom),
      split('iw', -1, 'v'), insp,
      rail('insp', 'Inspector', 'info', 'right')),
    h('div', { class: 'u-status', id: 'ustatus' }));
  $('#insp-body').addEventListener('focusout', () => setTimeout(() => { if (S.inspStale && !focusIn('#insp-body')) renderInspector(); }, 0));
  bottom.addEventListener('focusout', () => setTimeout(() => { if (S.botStale && !focusIn('#p-bottom')) renderBottom(); }, 0));
  inspDropZone($('#insp-body'));
  $('#hier-list').addEventListener('contextmenu', e => { if (e.defaultPrevented) return; e.preventDefault(); sheetEndMenu(atMouse(e)); });
  $('#insp-body').addEventListener('contextmenu', e => {
    if (e.defaultPrevented || editingHere(e)) return;
    const t = inspTarget(); if (!t || t.kind !== 'event') return;
    e.preventDefault(); const at = atMouse(e);
    const c = e.target.closest('.u-comp'); if (c && c._ref) return compMenu(at, c._ref);
    eventMenu(at, t.arr, t.obj, addHereItems(t, at));
  });
  const flip = insp.querySelector('svg.flip'); if (flip) flip.style.transform = 'rotate(180deg)';
  applyU();
  renderToolbar(); renderHierarchy(); renderSheet(); renderInspector(); renderBottom(); setStatus();
}
const uTab = (label, icon, on, onclick, extra) => h('button', { class: 'u-tab' + (on ? ' on' : ''), onclick }, ic(icon), label, extra || null);
function tabStrip(id, tabs, tools = []) {
  return h('div', { class: 'u-tabs', ondblclick: e => { if (e.target.closest('.u-tab,.u-stab')) toggleMax(id); } }, ...tabs, h('span', { class: 'sp' }), ...tools,
    h('button', { class: 'u-tbtn', title: 'Panel menu', onclick: e => panelMenu(e.currentTarget, id) }, ic('kebab')));
}
const rail = (id, label, icon, side) => h('div', { class: `u-rail ${id} ${side}` }, h('button', { title: 'Show ' + label, onclick: () => togglePanel(id, false) }, ic(icon), h('span', null, label)));
function split(k, sign, dir) {
  const el = h('div', { class: 'u-split ' + dir, 'data-k': k, title: 'Drag to resize · double-click to reset' });
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('drag');
    const start = U[k], p0 = dir === 'v' ? e.clientX : e.clientY;
    const lim = { hw: [150, 640], iw: [280, 820], bh: [80, Math.max(160, innerHeight - 220)] }[k];
    const mv = ev => { const d = (dir === 'v' ? ev.clientX : ev.clientY) - p0; U[k] = Math.round(Math.min(lim[1], Math.max(lim[0], start + sign * d))); applyU(); };
    const up = () => { el.classList.remove('drag'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); saveU(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
  el.addEventListener('dblclick', () => { U[k] = U_DEF[k]; applyU(); saveU(); });
  return el;
}
function applyU() {
  const w = $('#uwork'); if (!w) return;
  w.style.setProperty('--hw', U.hw + 'px'); w.style.setProperty('--iw', U.iw + 'px'); w.style.setProperty('--bh', U.bh + 'px');
  w.classList.toggle('no-hier', !!U.hide.hier); w.classList.toggle('no-insp', !!U.hide.insp); w.classList.toggle('no-scene', !!U.hide.scene); w.classList.toggle('bot-col', !!U.hide.bottom);
  if (S.umax) w.dataset.max = S.umax; else delete w.dataset.max;
  $$('.u-panel', w).forEach(p => p.classList.toggle('maxed', p.dataset.p === S.umax));
}
function togglePanel(id, hide = !U.hide[id]) {
  U.hide[id] = hide; S.umax = null; saveU(); applyU();
  if (id === 'bottom') renderBottom();
  if (!hide && id === 'hier') setTimeout(() => $('#hier-list') && $('#hier-list').focus(), 0);
}
function toggleMax(id) {
  if (!id) return;
  if (U.hide[id]) { U.hide[id] = false; saveU(); }
  S.umax = S.umax === id ? null : id; applyU();
  if (id === 'bottom') renderBottom();
}
function resetU() { Object.assign(U, U_DEF, { hide: {} }); S.umax = null; saveU(); applyU(); renderBottom(); }
function panelMenu(anchor, id) {
  menu(anchor, [
    { label: S.umax === id ? 'Restore' : 'Maximize', icon: 'max', hint: '⇧Space', onClick: () => toggleMax(id) },
    { label: id === 'bottom' ? (U.hide.bottom ? 'Expand' : 'Collapse') : 'Close Tab', icon: 'x', onClick: () => togglePanel(id, id === 'bottom' ? !U.hide.bottom : true) },
    'sep', { label: 'Reset Layout', icon: 'layout', onClick: resetU },
  ]);
}

/* =========================================================================================
   toolbar: Unity-style menu bar · undo / redo · search · save · Layout
   ========================================================================================= */
function renderToolbar() {
  const t = $('#utool'); if (!t) return;
  t.replaceChildren(
    h('span', { class: 'u-brand', title: 'C3 Studio' }, ic('logo')),
    ...['File', 'Edit', 'Object', 'Event', 'Action', 'Window', 'Help'].map(n => h('button', { class: 'u-menu', onclick: e => openMenubar(n, e.currentTarget), onmouseenter: e => { if (popEl && popEl._bar && popEl._bar !== n) openMenubar(n, e.currentTarget); } }, n)),
    h('span', { class: 'u-title', title: S.proj.name }, `${S.proj.name}  —  ${S.cur.name}${isDirty(S.cur) ? '*' : ''}`),
    h('button', { class: 'u-btn icon', title: `Undo (${MOD}Z)`, onclick: undo, disabled: !S.undo.length }, ic('undo')),
    h('button', { class: 'u-btn icon', title: `Redo (${MOD}⇧Z)`, onclick: redo, disabled: !S.redo.length }, ic('redo')),
    h('span', { class: 'u-gap' }),
    (S.proj.layouts || []).length ? h('button', { class: 'u-btn u-lvbtn', title: `Layout View: the layout in 2D / 3D with object properties (⇧${MOD}L)`, onclick: () => openLayoutView() }, ic('cube'), h('span', null, 'Layout View')) : null,
    h('button', { class: 'u-btn u-find', title: `Search (${MOD}K)`, onclick: openPalette }, ic('search'), h('span', null, 'Search'), h('kbd', null, MOD + 'K')),
    h('button', { class: 'u-btn', title: `Find & Replace in every sheet (⇧${MOD}F)`, onclick: () => openFind({ scope: 'all' }) }, ic('replace'), h('span', null, 'Find & Replace')),
    h('span', { id: 'savebox' }),
    h('button', { class: 'u-btn', title: 'Layout', onclick: e => layoutMenu(e.currentTarget) }, ic('layout'), h('span', null, 'Layout'), ic('chev')));
  uSaveBtn(); renderSceneTools();
}
function uSaveBtn() {
  const box = $('#savebox'); if (!box) return; const n = dirtyFiles().length;
  box.replaceChildren(h('button', { class: 'u-btn' + (n ? ' primary' : ''), title: n ? `Save (${MOD}S) · ${saveState()}` : saveState(), onclick: save, disabled: !n }, ic(S.proj.mode === 'fs' ? 'save' : 'download'), S.proj.mode === 'fs' ? 'Save' : 'Save…', n ? h('span', { class: 'u-n' }, n) : null),
    h('button', { class: 'u-btn icon', title: `Save As: folder, .c3p or .zip (⇧${MOD}S)`, onclick: () => saveAsDialog(false) }, ic('chev')));
  const ub = $('#utool [title^="Undo"]'); if (ub) ub.disabled = !S.undo.length && !S.editSnap;
  const rb = $('#utool [title^="Redo"]'); if (rb) rb.disabled = !S.redo.length;
}
function renderSceneTools() {
  const t = $('#scene-tools'); if (!t) return;
  let nev = 0, nfn = 0, nop = 0;
  walkEvents(S.cur.data.events, ev => { if (ev.eventType === 'block') nev++; if (ev.eventType === 'function-block') nfn++; for (const a of ev.actions || []) if (isBridge(a)) nop++; });
  renderSheetTabs();
  t.replaceChildren(h('b', { style: { color: 'var(--u-text)', fontWeight: 600 } }, S.cur.name), h('span', null, `· ${nev} events · ${nfn} functions · ${nop} ops`), h('span', { class: 'sp' }),
    h('button', { class: 'u-btn sm icon', title: `Smaller text (${MOD}−)`, onclick: () => setTextSize(PREF.sz - .1) }, '−'), h('button', { class: 'u-btn sm', title: `Text size · reset (${MOD}0)`, onclick: () => setTextSize(1) }, Math.round(PREF.sz * 100) + '%'), h('button', { class: 'u-btn sm icon', title: `Bigger text (${MOD}=)`, onclick: () => setTextSize(PREF.sz + .1) }, '+'), h('span', { class: 'u-gap', style: { width: '6px' } }),
    h('button', { class: 'u-btn sm', onclick: () => setAllCollapsed(true) }, 'Collapse All'),
    h('button', { class: 'u-btn sm', onclick: () => setAllCollapsed(false) }, 'Expand All'));
}
function layoutMenu(anchor) {
  menu(anchor, [
    { label: 'Unity', desc: 'Hierarchy · Event Sheet · Inspector · Project / Console', icon: 'check', onClick: () => { } },
    { label: 'Studio', desc: 'Readable blocks with the guide panel', onClick: () => setLayout('studio') },
    'sep', { label: 'Reset Unity Layout', icon: 'layout', onClick: resetU },
    { label: document.documentElement.dataset.theme === 'dark' ? 'Light Skin (Personal)' : 'Dark Skin (Pro)', icon: document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', onClick: toggleTheme },
  ], { width: 300 });
}
function openMenubar(n, anchor) {
  $$('.u-menu.open').forEach(x => x.classList.remove('open'));
  const box = menu(anchor, menubarItems(n, anchor).filter(Boolean), { width: n === 'Action' ? 300 : 260 });
  box._bar = n; anchor.classList.add('open');
}
const selEventRef = () => { const s = S.sel; if (!s) return null; if (s.kind === 'event') return s; if (s.kind === 'action') return findRef(s.ev); return null; };
function findRef(ev) { let r = null; walkEvents(S.cur.data.events, (e, arr, parent) => { if (e === ev) r = { kind: 'event', obj: e, arr, parentEv: parent }; }); return r; }
function menubarItems(n, anchor) {
  const sel = S.sel; const er = selEventRef(); const ev = er && er.obj; const isBlock = ev && ev.eventType === 'block';
  const can = sel && ['event', 'action', 'var', 'comment'].includes(sel.kind);
  switch (n) {
    case 'File': return [
      { label: 'Open .c3p or .zip…', icon: 'zip', hint: MOD + 'O', desc: 'Construct’s single-file project, or a zip of the folder', onClick: pickFile },
      { label: 'Open Project Folder…', icon: 'folder', desc: 'The folder with project.c3proj inside', onClick: pickFolder },
      { label: 'Project Dashboard', icon: 'dashboard', desc: typeof WS !== 'undefined' && WS.root ? 'LIVE and MODIFIED in ' + WS.root.name : 'Choose your LIVE / MODIFIED folder', onClick: () => wsShowDashboard() },
      ...recentItems().filter(r => r.label !== S.proj.name),
      'sep', { label: 'Save', icon: 'save', hint: MOD + 'S', desc: S.proj.mode === 'fs' ? `Into ${srcName(S.proj)}` : 'Read-only: asks where to save', onClick: save },
      { label: 'Save As…', icon: 'download', hint: '⇧' + MOD + 'S', desc: 'A project folder, a .c3p or a .zip', onClick: () => saveAsDialog(false) },
      dirtyFiles().length ? { label: 'Review Changes…', icon: 'diff', hint: '⌥' + MOD + 'S', desc: 'A readable diff before you save', onClick: () => openHub('changes') } : null,
      dirtyFiles().length ? { label: 'Download Changed Files Only', icon: 'download', onClick: downloadChanged } : null,
      ['dir', 'file'].includes(S.proj.src.kind) ? { label: 'Reload From Disk', icon: 'refresh', onClick: reloadFromDisk } : null,
      'sep', { label: 'Preferences…', icon: 'gear', hint: MOD + ',', onClick: prefsBox },
      { label: 'Close Project', icon: 'home', onClick: closeProject }];
    case 'Edit': return [
      { label: 'Undo', icon: 'undo', hint: MOD + 'Z', onClick: undo },
      { label: 'Redo', icon: 'redo', hint: MOD + '⇧Z', onClick: redo },
      'sep',
      can ? { label: 'Cut', hint: MOD + 'X', onClick: () => { copySel(sel); deleteSel(sel); } } : null,
      can ? { label: 'Copy', icon: 'copy', hint: MOD + 'C', onClick: () => copySel(sel) } : null,
      S.clip ? { label: 'Paste', hint: MOD + 'V', onClick: () => pasteAt(sel) } : null,
      can ? { label: 'Duplicate', hint: MOD + 'D', onClick: () => duplicateSel(sel) } : null,
      can ? { label: 'Delete', icon: 'trash', hint: '⌫', danger: true, onClick: () => deleteSel(sel) } : null,
      'sep',
      sel ? { label: 'Frame Selected', icon: 'target', hint: 'F', onClick: frameSel } : null,
      { label: 'Search…', icon: 'search', hint: MOD + 'K', desc: 'Jump to a sheet, function, variable or trigger', onClick: openPalette },
      { label: 'Find In Sheet…', icon: 'search', hint: MOD + 'F', onClick: () => openFind({ scope: 'sheet' }) },
      { label: 'Find In All Sheets…', icon: 'search', hint: '⇧' + MOD + 'F', onClick: () => openFind({ scope: 'all' }) },
      { label: 'Replace…', icon: 'replace', hint: '⌥' + MOD + 'F', onClick: () => openFind({ replace: true }) },
      'sep', sel ? { label: 'Go To Definition', icon: 'right', hint: 'F12', onClick: () => goDef(sel) || toast('Nothing to go to') } : null,
      sel ? { label: 'Find References', icon: 'search', hint: '⇧F12', onClick: () => findRefs(sel) } : null,
      { label: 'Back', icon: 'left', hint: MOD + '[', onClick: () => navGo(true) },
      { label: 'Forward', icon: 'right', hint: MOD + ']', onClick: () => navGo(false) },
      sel ? { label: 'Select None', hint: 'Esc', onClick: selectNone } : null,
      'sep', { label: 'Undo History', icon: 'clock', desc: 'Jump back to any step', onClick: () => showBottom('history') },
      'sep',
      { label: 'Toggle Bookmark', icon: 'bookmark', hint: '⌥' + MOD + 'K', onClick: () => toggleBookmark() }, { label: 'Next Bookmark', icon: 'bookmark', hint: '⌥' + MOD + 'L', onClick: () => stepBookmark(1) },
      { label: 'Fold To Level 1', icon: 'fold', hint: '⌥' + MOD + '1', onClick: () => foldTo(1) }, { label: 'Unfold Everything', icon: 'fold', hint: '⌥' + MOD + '0', onClick: () => foldTo(0) },
      { label: S.focus ? 'Leave Focus Mode' : 'Focus Mode', icon: 'focus', hint: '⌥' + MOD + 'F', desc: 'Dim everything but the selected event', onClick: () => toggleFocus() },
      { label: 'Insert Snippet…', icon: 'snippet', onClick: () => setTimeout(() => snippetsMenu(atMouse({ clientX: innerWidth / 2 - 200, clientY: innerHeight / 3 })), 30) }];
    case 'Event': return [
      { label: 'Create Event', icon: 'cube', desc: 'A WHEN / IF block', onClick: () => createAt('block') },
      { label: 'Create Function', icon: 'fn', onClick: () => createAt('function') },
      { label: 'Create Variable', icon: 'var', onClick: () => createAt('variable') },
      { label: 'Create Comment', icon: 'note', onClick: () => createAt('comment') },
      ...(ev ? ['sep',
        { label: 'Create Sub-Event', icon: 'plus', desc: 'A child that runs inside the selected event', onClick: () => addSubEvent(ev) },
        isBlock ? { label: 'Add Else', icon: 'plus', onClick: () => addElse(er.arr, ev) } : null,
        { label: 'Add Condition…', icon: 'plus', onClick: () => setTimeout(() => addCondMenu(anchor, ev), 0) }] : []),
      ...(can && sel.kind !== 'action' ? ['sep',
        { label: 'Move Up', icon: 'up', hint: '⌥↑', onClick: () => moveSel(sel, -1) },
        { label: 'Move Down', icon: 'down', hint: '⌥↓', onClick: () => moveSel(sel, 1) },
        sel.kind === 'event' ? { label: 'Make Child Of The One Above', icon: 'right', hint: 'Tab', onClick: () => indentSel(sel) } : null,
        sel.kind === 'event' ? { label: 'Move Out One Level', icon: 'left', hint: '⇧Tab', onClick: () => outdentSel(sel) } : null,
        ev ? { label: ev.disabled ? 'Enable' : 'Disable', icon: ev.disabled ? 'eye' : 'eyeoff', onClick: () => mutate(() => { if (ev.disabled) delete ev.disabled; else ev.disabled = true; }) } : null] : []),
      'sep', { label: 'Collapse All Blocks', icon: 'chev', onClick: () => setAllCollapsed(true) }, { label: 'Expand All Blocks', icon: 'chev', onClick: () => setAllCollapsed(false) }];
    case 'Action':
      if (!ev || !ev.actions) return [{ label: 'Select an event first', icon: 'info', desc: 'Actions are added to the selected event, like components to a GameObject', onClick: () => { } }];
      return [
        { label: 'Add Action…', icon: 'plus', desc: 'Search every op, function and system action', onClick: () => setTimeout(() => addCompPopup(anchor, ev), 0) },
        { label: 'Add Unity Op…', icon: 'layers', onClick: () => setTimeout(() => opMenu(anchor, nm => insertAction(ev, bridgeAction(nm))), 0) },
        { label: 'Add Call Function…', icon: 'fn', onClick: () => setTimeout(() => menu(anchor, SRC.funcs().map(f => ({ label: f.v, code: true, hint: f.hint, icon: 'fn', onClick: () => insertAction(ev, { callFunction: f.v, sid: newSid() }) })), { search: 'Find a function…', width: 320 }), 0) },
        'sep', ...ACTION_TEMPLATES.map(t => ({ label: 'Add ' + t.label, icon: t.icon, onClick: () => insertAction(ev, t.make()) })),
        ...(sel && sel.kind === 'action' ? ['sep', { label: 'Copy Component', icon: 'copy', onClick: () => copySel(sel) },
          S.clip && S.clip.kind === 'action' ? { label: 'Paste Component As New', onClick: () => pasteAt(sel) } : null,
          canPasteValues(sel) ? { label: 'Paste Component Values', onClick: () => pasteValues(sel) } : null] : [])];
    case 'Window': return [
      (S.proj.layouts || []).length ? { label: 'Layout View…', icon: 'cube', hint: '⇧' + MOD + 'L', desc: 'The layout in 2D / 3D, with object properties', onClick: () => openLayoutView() } : null, (S.proj.layouts || []).length ? 'sep' : null,
      { label: 'Hierarchy', icon: U.hide.hier ? null : 'check', hint: MOD + 'B', onClick: () => togglePanel('hier') },
      { label: 'Event Sheet', icon: U.hide.scene ? null : 'check', onClick: () => togglePanel('scene') },
      { label: 'Inspector', icon: U.hide.insp ? null : 'check', onClick: () => togglePanel('insp') },
      { label: 'Project', icon: !U.hide.bottom && U.btab === 'project' ? 'check' : null, onClick: () => showBottom('project') },
      { label: 'Console', icon: !U.hide.bottom && U.btab === 'console' ? 'check' : null, onClick: () => showBottom('console') },
      { label: 'History', icon: !U.hide.bottom && U.btab === 'history' ? 'check' : null, onClick: () => showBottom('history') },
      'sep', { label: 'Project Overview', icon: 'dashboard', hint: '⌥' + MOD + 'O', desc: 'Stats, most used ops, biggest functions, sheets', onClick: () => openHub('overview') },
      { label: 'Review Changes', icon: 'diff', hint: '⌥' + MOD + 'S', desc: 'A readable diff of everything Save will write', onClick: () => openHub('changes') },
      { label: 'Bookmarks', icon: 'bookmark', onClick: () => openHub('bookmarks') }, { label: 'TODOs & Notes', icon: 'todo', onClick: () => openHub('todos') },
      { label: 'Duplicate Code', icon: 'twins', desc: 'Copy-pasted action lists, and one-click extract', onClick: () => openHub('dupes') }, { label: 'Snippets', icon: 'snippet', onClick: () => openHub('snippets') },
      { label: 'Export as Markdown', icon: 'markdown', onClick: () => openHub('export') },
      'sep', { label: 'Find & Replace', icon: 'search', hint: '⇧' + MOD + 'F', onClick: () => openFind({ scope: 'all' }) },
      { label: 'Usage', icon: 'chart', desc: 'Every op, function, variable and object, with counts', onClick: () => openFind({ tab: 'usage' }) },
      { label: 'Clean-up', icon: 'broom', desc: 'Unused functions and variables, empty and disabled events', onClick: () => openFind({ tab: 'clean' }) },
      'sep', { label: S.umax ? 'Restore Panels' : 'Maximize Panel Under Mouse', icon: 'max', hint: '⇧Space', onClick: () => toggleMax(S.umax || 'scene') },
      { label: 'Reset Layout', icon: 'layout', onClick: resetU },
      'sep', { label: 'Studio Layout', desc: 'Readable blocks with the guide panel', icon: 'sidebar', onClick: () => setLayout('studio') },
      { label: document.documentElement.dataset.theme === 'dark' ? 'Light Skin (Personal)' : 'Dark Skin (Pro)', icon: document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', onClick: toggleTheme }];
    case 'Help': return [
      { label: 'How Unity Mode Maps To C3', icon: 'info', onClick: mappingBox },
      { label: 'Keyboard Shortcuts', icon: 'help', onClick: shortcutsBox },
      { label: 'What’s New', icon: 'sparkle', onClick: () => whatsNew() },
      { label: 'Op Reference', icon: 'book', desc: 'Opens the full op docs in a new tab', onClick: () => window.open('../Learn/index.html#ops', '_blank') }];
  }
  return [];
}
const insertAction = (ev, a, at) => insertActionAt(ev, a, at);
function createAt(type) {
  const s = S.sel && S.sel.arr && S.sel.kind !== 'action' && S.sel.arr.includes(S.sel.obj) ? S.sel : null;
  if (s) addEvent(s.arr, s.arr.indexOf(s.obj) + 1, type); else addEvent(S.cur.data.events, null, type);
}
function createMenu(anchor) {
  const er = selEventRef(); const ev = er && er.obj;
  menu(anchor, [
    { label: 'Event', icon: 'cube', desc: 'WHEN / IF block, after the selection', onClick: () => createAt('block') },
    { label: 'Function', icon: 'fn', onClick: () => createAt('function') },
    { label: 'Variable', icon: 'var', onClick: () => createAt('variable') },
    { label: 'Comment', icon: 'note', onClick: () => createAt('comment') },
    ...(ev ? ['sep', { label: 'Sub-Event', icon: 'plus', desc: 'Child of “' + hLabel(ev).slice(0, 40) + '”', onClick: () => addSubEvent(ev) },
      ev.eventType === 'block' ? { label: 'Else', icon: 'plus', desc: 'Right after the selected event', onClick: () => addElse(er.arr, ev) } : null] : []),
  ].filter(Boolean), { width: 290 });
}
function selectNone() { S.sel = null; S.asset = null; markSel(); hierMark(); renderInspector(); }
function frameSel() {
  const s = S.sel; if (!s || s.kind === 'jop') return;
  if (U.hide.scene || (S.umax && S.umax !== 'scene')) { U.hide.scene = false; S.umax = null; saveU(); applyU(); }
  jumpTo(S.cur, s.obj);
}
function renameSel() {
  const s = S.sel; if (!s) return;
  if (s.kind === 'event' && s.obj.eventType !== 'function-block') return toast('Events are named by their conditions: edit them in the Inspector');
  const f = $('#insp-body .u-ihead .ed') || $('#insp-body .u-cb .ed');
  if (f) { f.focus(); const r = document.createRange(); r.selectNodeContents(f); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); }
}
function infoBox(title, ...nodes) {
  const close = () => m.remove();
  const m = h('div', { id: 'modal', onclick: e => { if (e.target === m) close(); } },
    h('div', { class: 'mbox', style: { width: 'min(560px,100%)' } }, h('h3', null, title), ...nodes, h('div', { class: 'row', style: { marginTop: '14px' } }, h('button', { class: 'btn3d sm', onclick: close }, 'Got it'))));
  document.body.append(m); m.querySelector('.btn3d').focus();
  m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}
function mappingBox() {
  const rows = [['Scene', 'Event sheet (pick it in Project, double-click to open)'], ['GameObject', 'Event: WHEN / IF / ELSE / FUNCTION'], ['Child GameObject', 'Sub-event: runs inside its parent'], ['Inactive (greyed)', 'Disabled event or action: Construct skips it'],
    ['Components', 'Conditions, then one component per action (each Unity op is a component)'], ['Serialized fields', 'Op params. Bold with a blue bar = written in the sheet; plain = Unity uses the default'], ['Revert (prefab override)', 'Right-click a param → Revert to default removes the key'],
    ['Add Component', 'Add Action: ops, functions and system actions'], ['Drag a script onto an object', 'Drag an op from Project → Op Reference onto an event'], ['Copy / Paste Component Values', 'In the component ⋮ menu'], ['Scene view · F', 'Event Sheet: F frames the selection, double-click in the Hierarchy too'], ['Console', 'Problems: missing variables, functions, ops and targets']];
  infoBox('Unity mode, in C3 terms', h('div', { class: 'keys', style: { gridTemplateColumns: '180px 1fr', gap: '7px 14px' } }, ...rows.flatMap(([a, b]) => [h('b', null, a), h('span', null, b)])));
}
function shortcutsBox() {
  const rows = [[MOD + 'S', 'Save'], [MOD + 'Z / ' + MOD + '⇧Z', 'Undo / redo'], [MOD + 'K', 'Search sheets, functions, variables, triggers'], [MOD + 'C / V / X / D', 'Copy, paste, cut, duplicate the selection'], ['⌫', 'Delete the selection'],
    [MOD + 'O', 'Open a .c3p / .zip'], ['⌥' + MOD + 'O', 'Project overview'], ['⌥' + MOD + 'F', 'Focus mode: dim all but the selected event'], ['⌥' + MOD + 'S', 'Review unsaved changes (diff)'], ['⌥' + MOD + 'K / L / J', 'Bookmark / next / previous bookmark'], ['⌥' + MOD + '1 2 3 / 0', 'Fold to level / unfold all'], ['⇧' + MOD + 'S', 'Save As: folder, .c3p or .zip'], [MOD + '= / ' + MOD + '− / ' + MOD + '0', 'Text size bigger / smaller / reset'], ['⇧' + MOD + '[ / ⇧' + MOD + ']', 'Previous / next sheet tab'], ['F8 / ⇧F8', 'Next / previous problem'], [MOD + ',', 'Preferences'], ['?', 'This list'],
    [MOD + 'F / ⇧' + MOD + 'F', 'Find in this sheet / every sheet'], ['⌥' + MOD + 'F', 'Find & Replace'], ['F12 / ' + MOD + '-click', 'Go to definition (function, variable, op)'], ['⇧F12', 'Find references'], [MOD + '[ / ' + MOD + ']', 'Back / forward after a jump'],
    ['↑ ↓ ← →', 'Walk and fold the Hierarchy (click it first)'], ['F', 'Frame the selection in the Event Sheet'], ['F2', 'Rename the selected function or variable'], ['⌥↑ / ⌥↓', 'Move up / down'], ['Tab / ⇧Tab', 'Into / out of the event above'],
    ['⇧Space', 'Maximize the panel under the mouse'], [MOD + 'B', 'Show / hide the Hierarchy'], ['Drag a param label', 'Scrub a number, like Unity (⇧ for fine steps)'], ['Right-click', 'Context menus on rows, params and components']];
  infoBox('Keyboard shortcuts', h('div', { class: 'keys' }, ...rows.flatMap(([k, d]) => [h('kbd', null, k), h('span', null, d)])));
}

/* =========================================================================================
   Hierarchy
   ========================================================================================= */
const evKindU = ev => ev.eventType === 'function-block' ? 'fn' : isElse(ev) ? 'else' : !(ev.conditions || []).length ? 'tick' : isTrigger(ev.conditions[0]) ? 'when' : 'if';
function hLabel(ev, parentEv) {
  if (ev.eventType === 'function-block') return ev.functionName || '(unnamed function)';
  const s = evSummary(ev);
  if (s === 'every tick') return parentEv ? 'Always' : 'Every tick';
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function worstOf(ev, probs) { // worst problem on this event or anything inside it
  let w = probs.get(ev) || null;
  for (const k of ev.children || []) { const c = worstOf(k, probs); if (c === 'error') return 'error'; if (c) w = w || c; }
  return w;
}
function renderHierarchy() {
  const list = $('#hier-list'); if (!list) return;
  const st = list.scrollTop; list.innerHTML = ''; S.hrows = [];
  const probs = new Map(); for (const p of problemsFor(S.cur)) if (probs.get(p.ev) !== 'error') probs.set(p.ev, p.sev);
  const q = S.hq.trim().toLowerCase();
  const root = hRow({ depth: 0, label: S.cur.name + (isDirty(S.cur) ? '*' : ''), icon: 'sheet', cls: 'root', fold: 'open', title: 'Event sheet ' + S.cur.name });
  root.addEventListener('mousedown', () => selectAsset({ type: 'sheet', name: S.cur.name }));
  root.addEventListener('contextmenu', e => { e.preventDefault(); const at = atMouse(e); menu(at, [...addHereItems({ kind: 'end', arr: S.cur.data.events }, at), 'sep', { label: 'Save', icon: 'save', hint: MOD + 'S', onClick: save }, { label: 'Fold everything', icon: 'chev', onClick: () => hierFoldAll(true) }, { label: 'Unfold everything', icon: 'chev', onClick: () => hierFoldAll(false) }]); });
  list.append(root);
  if (q) {
    let n = 0;
    walkEvents(S.cur.data.events, (ev, arr, parent) => {
      if (!hay(ev).includes(q) || n > 400) return; n++;
      list.append(evRowH(ev, arr, parent, 1, 'none', probs, parent ? hLabel(parent, null).slice(0, 40) : null));
    });
    if (!n) list.append(h('div', { class: 'u-empty' }, 'Nothing on this sheet matches “' + S.hq + '”.'));
  } else walkH(S.cur.data.events, 1, null, probs, list);
  list.scrollTop = st; hierMark();
}
function hay(ev) {
  let s = ev.eventType === 'variable' ? ev.name : ev.eventType === 'comment' ? ev.text || '' : hLabel(ev);
  for (const a of ev.actions || []) s += ' ' + actText(a);
  return s.toLowerCase();
}
function walkH(arr, depth, parentEv, probs, list) {
  let i = 0;
  while (i < arr.length) {
    const ev = arr[i];
    if (ev.eventType === 'variable') {
      let j = i; while (j < arr.length && arr[j].eventType === 'variable') j++;
      const vars = arr.slice(i, j);
      if (vars.length >= 2) {
        const key = 'v' + (vars[0].sid || vars[0].name); const folded = (vars.length >= 8) !== S.hcol.has(key);
        const g = hRow({ depth, label: `Variables`, icon: 'var', cls: 'grp', fold: folded ? 'closed' : 'open', count: vars.length, color: 'var(--var)', onFold: () => { S.hcol.has(key) ? S.hcol.delete(key) : S.hcol.add(key); saveHcol(); renderHierarchy(); } });
        g.addEventListener('mousedown', e => { if (!e.target.closest('.u-fold')) { S.hcol.has(key) ? S.hcol.delete(key) : S.hcol.add(key); saveHcol(); renderHierarchy(); } });
        list.append(g);
        if (!folded) for (const v of vars) list.append(varRowH(v, arr, depth + 1));
      } else list.append(varRowH(ev, arr, depth));
      i = j; continue;
    }
    if (ev.eventType === 'comment') {
      const title = isTitle(ev);
      list.append(hRow({ depth, label: title ? ev.text : (ev.text || '').split('\n')[0].slice(0, 90) || '(empty comment)', icon: title ? 'hash' : 'note', cls: 'cm' + (title ? ' title' : ''), ref: { kind: 'comment', obj: ev, arr }, color: 'var(--faint)' }));
      i++; continue;
    }
    if (ev.eventType === 'block' || ev.eventType === 'function-block') {
      const kids = ev.children || [];
      const col = kids.length && ev.sid && S.hcol.has(ev.sid);
      list.append(evRowH(ev, arr, parentEv, depth, kids.length ? (col ? 'closed' : 'open') : 'none', probs));
      if (kids.length && !col) walkH(kids, depth + 1, ev, probs, list);
      i++; continue;
    }
    list.append(hRow({ depth, label: '(' + (ev.eventType || 'unknown') + ')', icon: 'alert', cls: 'cm' })); i++;
  }
}
function evRowH(ev, arr, parentEv, depth, fold, probs, crumb) {
  const kind = evKindU(ev);
  return hRow({
    depth, label: hLabel(ev, parentEv), small: crumb ? 'in ' + crumb : null, icon: kind === 'fn' ? 'fn' : 'cube', color: KC[kind], fold,
    cls: ev.disabled ? 'dis' : '', badge: fold === 'closed' ? worstOf(ev, probs) : probs.get(ev),
    ref: { kind: 'event', obj: ev, arr, parentEv },
    onFold: fold === 'none' ? null : alt => { if (!ev.sid) ev.sid = newSid(); const close = !S.hcol.has(ev.sid); if (alt) walkEvents([ev], e => { if (e.sid && (e.children || []).length) close ? S.hcol.add(e.sid) : S.hcol.delete(e.sid); }); else close ? S.hcol.add(ev.sid) : S.hcol.delete(ev.sid); saveHcol(); renderHierarchy(); },
  });
}
function varRowH(v, arr, depth) {
  return hRow({ depth, label: v.name, small: `${v.type} = ${String(v.initialValue).slice(0, 18)}`, icon: 'var', color: 'var(--var)', ref: { kind: 'var', obj: v, arr } });
}
function hRow(o) {
  const row = h('div', { class: 'u-hrow' + (o.cls ? ' ' + o.cls : ''), style: { '--d': o.depth, '--kc': o.color || '' }, title: o.title || o.label });
  const fold = h('span', { class: 'u-fold' + (o.fold === 'open' ? ' open' : o.fold === 'closed' ? '' : ' none') });
  if (o.onFold) fold.addEventListener('mousedown', e => { e.stopPropagation(); e.preventDefault(); o.onFold(e.altKey); });
  row.append(...[fold, ic(o.icon), h('span', { class: 'u-hl' }, o.label, o.small ? h('small', null, o.small) : null),
    o.badge ? h('span', { class: 'u-hb ' + o.badge, title: o.badge === 'error' ? 'Has errors (see Console)' : 'Has warnings (see Console)' }, ic(o.badge === 'error' ? 'error' : 'alert')) : null,
    o.count ? h('span', { class: 'u-hc' }, o.count) : null].filter(Boolean));
  if (o.ref) {
    row._ref = o.ref; S.hrows.push(row);
    row.addEventListener('mousedown', e => { if (e.button === 0) { $('#hier-list').focus({ preventScroll: true }); selectH(o.ref); } });
    row.addEventListener('dblclick', e => { if (!e.target.closest('.u-fold')) frameSel(); });
    row.addEventListener('contextmenu', e => { e.preventDefault(); selectH(o.ref); hierCtx(atMouse(e), o.ref); });
    hDnD(row, o.ref);
  }
  return row;
}
function selectH(ref) { S.asset = null; select(ref); }
function hierMark() {
  const s = S.sel; const target = !s ? null : s.kind === 'action' ? s.ev : s.kind === 'jop' ? (S.lastInsp && S.lastInsp.obj) : s.obj;
  let selRow = null;
  for (const r of S.hrows) { const on = !!target && r._ref.obj === target; r.classList.toggle('u-on', on); if (on) selRow = r; }
  return selRow;
}
function hierFoldAll(fold) {
  walkEvents(S.cur.data.events, ev => { if ((ev.children || []).length) { if (!ev.sid) ev.sid = newSid(); fold ? S.hcol.add(ev.sid) : S.hcol.delete(ev.sid); } });
  saveHcol(); renderHierarchy();
}
function hierReveal(obj) {
  if (!$('#hier-list')) return;
  const path = []; let target = obj;
  const find = (arr, trail) => {
    for (const ev of arr) {
      if (ev === obj || (ev.actions || []).includes(obj) || (ev.conditions || []).includes(obj)) { path.push(...trail); target = ev; return true; }
      if (ev.children && find(ev.children, [...trail, ev])) return true;
    }
    return false;
  };
  if (!find(S.cur.data.events, [])) return;
  for (const e of path) if (e.sid) S.hcol.delete(e.sid);
  if (target.eventType === 'variable') {
    const arr = path.length ? path[path.length - 1].children : S.cur.data.events; let i = arr.indexOf(target);
    while (i > 0 && arr[i - 1].eventType === 'variable') i--; let j = i; while (j < arr.length && arr[j].eventType === 'variable') j++;
    const key = 'v' + (arr[i].sid || arr[i].name);
    if (j - i >= 2 && (j - i >= 8) !== S.hcol.has(key)) S.hcol.has(key) ? S.hcol.delete(key) : S.hcol.add(key);
  }
  saveHcol(); if (S.hq) { S.hq = ''; const q = $('#hier-q'); if (q) q.value = ''; }
  renderHierarchy();
  const r = S.hrows.find(x => x._ref.obj === target); if (r) r.scrollIntoView({ block: 'nearest' });
}
function hierKey(e) {
  if (e.target !== e.currentTarget) return;
  const rows = S.hrows; if (!rows.length) return;
  const cur = hierMark(); const i = rows.indexOf(cur);
  const go = r => { if (!r) return; selectH(r._ref); r.scrollIntoView({ block: 'nearest' }); };
  const ev = cur && cur._ref.obj; const kids = ev && (ev.children || []).length;
  if (e.key === 'ArrowDown') { e.preventDefault(); go(rows[i < 0 ? 0 : Math.min(rows.length - 1, i + 1)]); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); go(rows[i < 0 ? 0 : Math.max(0, i - 1)]); }
  else if (e.key === 'Home') { e.preventDefault(); go(rows[0]); }
  else if (e.key === 'End') { e.preventDefault(); go(rows[rows.length - 1]); }
  else if (e.key === 'ArrowRight' && cur) {
    e.preventDefault();
    if (kids && S.hcol.has(ev.sid)) { S.hcol.delete(ev.sid); saveHcol(); renderHierarchy(); } else if (kids) go(rows[i + 1]);
  } else if (e.key === 'ArrowLeft' && cur) {
    e.preventDefault();
    if (kids && !S.hcol.has(ev.sid)) { if (!ev.sid) ev.sid = newSid(); S.hcol.add(ev.sid); saveHcol(); renderHierarchy(); }
    else if (cur._ref.parentEv) go(rows.find(r => r._ref.obj === cur._ref.parentEv));
  } else if (e.key === 'Enter') { e.preventDefault(); renameSel(); }
}
function hierCtx(anchor, ref) {
  if (ref.kind === 'event') return eventMenu(anchor, ref.arr, ref.obj, addHereItems(ref, anchor));
  const v = ref.obj;
  menu(anchor, [...addHereItems(ref, anchor), 'sep', ...smartItems(ref),
    ref.kind === 'var' ? { label: 'Rename Everywhere…', icon: 'note', onClick: async () => { const n = await promptBox('Rename variable everywhere', `Replaces “${v.name}” in every sheet.`, v.name, 'Rename'); if (n && n !== v.name) renameEverywhere(v.name, n); } } : null,
    { label: 'Duplicate', icon: 'copy', hint: MOD + 'D', onClick: () => duplicateSel(ref) },
    { label: 'Copy', icon: 'copy', hint: MOD + 'C', onClick: () => copySel(ref) },
    { label: 'Move Up', icon: 'up', hint: '⌥↑', onClick: () => moveSel(ref, -1) },
    { label: 'Move Down', icon: 'down', hint: '⌥↓', onClick: () => moveSel(ref, 1) },
    'sep', { label: 'Delete', icon: 'trash', danger: true, hint: '⌫', onClick: () => deleteSel(ref) },
  ].filter(Boolean));
}
/* drag rows to reorder or re-parent (the middle of an event row drops inside it). Rows also take actions and
   conditions dragged from the Inspector or the code view, and ops from Project (they go into that event). */
const clearDT = () => { $$('.dt-before,.dt-after,.dt-in').forEach(x => x.classList.remove('dt-before', 'dt-after', 'dt-in')); clearDrop(); };
const canHold = holdsRef;
function hZone(row, ref, e) {
  const d = S.drag;
  if (S.dragOp || (d && (d.kind === 'action' || d.kind === 'cond'))) return canHold(ref) ? 'in' : null;
  if (!d || !EVK.has(d.kind) || d.obj === ref.obj || contains(d.obj, ref.obj)) return null;
  const r = row.getBoundingClientRect(); const y = (e.clientY - r.top) / r.height;
  return canHold(ref) ? (y < .3 ? 'before' : y > .7 ? 'after' : 'in') : (y < .5 ? 'before' : 'after');
}
function hDnD(row, ref) {
  row.draggable = true;
  row.addEventListener('dragstart', e => { S.drag = ref; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'c3-row'); requestAnimationFrame(() => row.classList.add('dragging')); });
  row.addEventListener('dragend', () => { S.drag = null; row.classList.remove('dragging'); clearDT(); });
  row.addEventListener('dragover', e => {
    const z = hZone(row, ref, e); if (!z) return;
    e.preventDefault(); if (!row.classList.contains('dt-' + z)) { clearDT(); row.classList.add('dt-' + z); }
  });
  row.addEventListener('dragleave', e => { if (!row.contains(e.relatedTarget)) row.classList.remove('dt-before', 'dt-after', 'dt-in'); });
  row.addEventListener('drop', e => {
    const z = hZone(row, ref, e); if (!z) return;
    e.preventDefault(); clearDT();
    const op = S.dragOp;
    doDrop(ref, z);
    if (op) toast(`Added ${op} to “${hLabel(ref.obj).slice(0, 40)}”`, { icon: 'plus' });
  });
}

/* =========================================================================================
   Inspector
   ========================================================================================= */
function stillThere(ref) {
  if (ref.kind === 'asset') return true;
  let ok = false; walkEvents(S.cur.data.events, (ev, arr) => { if (ev === ref.obj && arr === ref.arr) ok = true; });
  return ok;
}
function inspTarget() {
  if (S.lock) { if (stillThere(S.lock)) return S.lock; S.lock = null; }
  if (S.asset) return { kind: 'asset', ...S.asset };
  const s = S.sel; if (!s) return null;
  if (s.kind === 'event' || s.kind === 'var' || s.kind === 'comment') return s;
  if (s.kind === 'action') { const r = findRef(s.ev); return r ? { ...r, focus: s.obj } : null; }
  if (s.kind === 'jop') return S.lastInsp || null;
  return null;
}
function toggleLock() {
  if (S.lock) S.lock = null; else { const t = inspTarget(); if (!t) return toast('Select something to lock the Inspector to'); S.lock = { ...t, focus: null }; }
  renderInspector();
}
function renderInspector() {
  const body = $('#insp-body'); if (!body) return;
  if (focusIn(body)) { S.inspStale = true; return; }
  S.inspStale = false;
  const t = inspTarget();
  const key = t ? (t.obj || t.type + ':' + t.name) : null;
  const st = key === S.inspKey ? body.scrollTop : 0; const refocus = key !== S.inspKey || (t && t.focus !== S.inspFocus);
  S.inspKey = key; S.inspFocus = t && t.focus;
  const lk = $('#insp-lock'); if (lk) { lk.replaceChildren(ic(S.lock ? 'lock' : 'unlock')); lk.classList.toggle('on', !!S.lock); }
  body.innerHTML = '';
  if (!t) { body.append(inspEmpty()); return; }
  if (t.kind === 'event') S.lastInsp = t;
  if (t.kind === 'asset') inspAsset(body, t);
  else if (t.kind === 'var') inspVar(body, t);
  else if (t.kind === 'comment') inspComment(body, t);
  else inspEvent(body, t);
  body.scrollTop = st;
  if (t.focus && refocus) { const c = body.querySelector('.u-comp.u-on'); if (c) c.scrollIntoView({ block: 'nearest' }); }
}
function inspEmpty() {
  return h('div', { class: 'u-empty', style: { textAlign: 'left', padding: '16px' } },
    h('div', { style: { fontWeight: 600, color: 'var(--u-text)', marginBottom: '6px' } }, 'Nothing selected'),
    h('div', null, 'Pick an event in the Hierarchy or the Event Sheet. Its conditions and actions show here as components, with every op parameter as a field.'),
    h('div', { style: { marginTop: '10px' } }, h('button', { class: 'u-link', onclick: mappingBox }, 'How Unity mode maps to C3 →')));
}
const helpBox = (sev, text) => h('div', { class: 'u-help ' + sev }, ic(sev === 'error' ? 'error' : sev === 'warn' ? 'alert' : 'info'), h('div', null, text));
const uTog = (on, onClick, title, dflt) => h('button', { class: 'u-tog' + (on ? ' on' : '') + (dflt ? ' dflt' : ''), title: title || null, onclick: e => { e.stopPropagation(); onClick(); } }, on ? ic('check') : null);
const foldBtn = (open, fn) => h('button', { class: 'u-fold' + (open ? ' open' : ''), onclick: e => { e.stopPropagation(); fn(e); } });
const flipKey = (set, key) => { set.has(key) ? set.delete(key) : set.add(key); renderInspector(); };
function selectFromInspector(ref) { // select without rebuilding the Inspector (it is the thing being clicked)
  S.sel = ref; S.asset = null; markSel(); hierMark();
  $$('#insp-body .u-comp.u-on').forEach(x => x.classList.remove('u-on'));
  const c = $$('#insp-body .u-comp').find(x => x._ref && x._ref.obj === ref.obj); if (c) c.classList.add('u-on');
  S.inspFocus = ref.kind === 'action' ? ref.obj : null;
}
function inspHeader(o) {
  const head = h('div', { class: 'u-ihead', style: { '--kc': o.color } },
    h('div', { class: 'u-bigic' }, ic(o.icon)),
    h('div', { class: 'u-ihl' }, h('div', { class: 'r1' }, ...o.r1), o.r2 ? h('div', { class: 'r2' }, ...o.r2) : null));
  if (o.ref) head.addEventListener('mousedown', e => { if (!e.target.closest('button,.ed')) selectFromInspector(o.ref); });
  return head;
}

/* ---------- an event: header, problems, Conditions, actions, Add Action ---------- */
function inspEvent(body, ref) {
  const ev = ref.obj; const kind = evKindU(ev); const isFn = kind === 'fn';
  const acts = ev.actions || []; const kids = (ev.children || []).length;
  const KL = { when: 'WHEN · trigger', if: 'IF · condition', else: isElse(ev) && ev.conditions.length > 1 ? 'ELSE IF' : 'ELSE', fn: 'FUNCTION', tick: ref.parentEv ? 'ALWAYS' : 'EVERY TICK' };
  body.append(inspHeader({
    color: KC[kind], icon: isFn ? 'fn' : 'cube', ref,
    r1: [uTog(!ev.disabled, () => mutate(() => { if (ev.disabled) delete ev.disabled; else ev.disabled = true; }), 'Enabled — Construct skips disabled events'),
      isFn ? ed({ get: () => ev.functionName, set: t => { ev.functionName = t.trim(); }, cls: 'code', ph: 'FunctionName', onCommit: (nv, old) => { if (!nv) { ev.functionName = old; return; } ev.functionName = old; S.editSnap = null; renameFunction(old, nv); } })
        : h('div', { class: 'u-name', title: hLabel(ev, ref.parentEv) }, hLabel(ev, ref.parentEv)),
      h('button', { class: 'u-tbtn', title: 'More', onclick: e => eventMenu(e.currentTarget, ref.arr, ev) }, ic('kebab'))],
    r2: [h('span', { class: 'u-kpill' }, KL[kind]),
      ref.parentEv ? h('span', null, 'child of ', h('button', { class: 'u-link', onclick: () => { const r = findRef(ref.parentEv); if (r) { selectH(r); hierReveal(ref.parentEv); } } }, hLabel(ref.parentEv).slice(0, 34))) : null,
      h('span', null, `${acts.length} action${acts.length === 1 ? '' : 's'}${kids ? ` · ${kids} sub-event${kids === 1 ? '' : 's'}` : ''}`)],
  }));
  for (const p of problemsFor(S.cur)) if (p.ev === ev) body.append(helpBox(p.sev, p.msg));
  if (isFn) fnExtras(body, ev);
  if (!isFn || (ev.conditions || []).length) body.append(condComp(ref));
  acts.forEach((a, i) => body.append(actComp(ev, acts, i, ref.focus)));
  const add = h('button', { class: 'u-btn', onclick: e => addCompPopup(e.currentTarget, ev) }, 'Add Action');
  body.append(h('div', { class: 'u-addc' }, add));
  if (kids) body.append(h('div', { class: 'u-note' }, `${kids} sub-event${kids === 1 ? '' : 's'} run inside this one. Find ${kids === 1 ? 'it' : 'them'} under it in the Hierarchy.`));
}
function fnExtras(body, ev) {
  const name = ev.functionName; const tm = /^Timer_([A-Za-z0-9_\-]+)_(\d+)$/i.exec(name);
  const uses = usagesOf(a => a.callFunction === name || (isBridge(a) && typeof a.parameters[2] === 'string' && a.parameters[2].includes('""' + name + '""')));
  const comp = h('div', { class: 'u-comp' });
  const key = 'fn:' + (ev.sid || name); const open = !S.cclosed.has(key);
  comp.append(compHead({ open, onFold: () => flipKey(S.cclosed, key), color: 'var(--fn)', glyph: 'fn', title: 'Function', sub: uses.length ? `called ${uses.length}×` : 'never called' }));
  if (open) {
    const cb = h('div', { class: 'u-cb' });
    cb.append(uRow('Description', ed({ get: () => ev.functionDescription || '', set: t => { ev.functionDescription = t; }, ph: 'What it does (optional)' }), { tip: 'functionDescription — shown in Construct' }));
    if (tm) cb.append(helpBox('info', `The converter turns this into a timer “${tm[1]}” lasting ${tm[2]} ms. Start it with the StartTimer op.`));
    else if (BRIDGE.test(name)) cb.append(helpBox('info', 'The bridge. Every call becomes one Unity op: (target, op name, params, triggerOnce).'));
    else cb.append(helpBox('info', `Becomes Functions[“${name}”] in the linkage. Pass values through tmp_ variables: the converter drops function parameters.`));
    const fk = 'fnu:' + key; const fo = S.uopen.has(fk);
    cb.append(h('div', { class: 'u-fo', onclick: () => flipKey(S.uopen, fk) }, foldBtn(fo, () => flipKey(S.uopen, fk)), h('span', { class: 'ul' }, `Called From (${uses.length})`)));
    if (fo) cb.append(usesListU(uses));
    comp.append(cb);
  }
  body.append(comp);
}
function usesListU(list) {
  const box = h('div', { class: 'u-uses u-sub' });
  if (!list.length) box.append(h('div', { class: 'u-dim', style: { padding: '2px 4px' } }, 'Not used anywhere.'));
  for (const u of list.slice(0, 150)) box.append(h('div', { class: 'u-hrow', onclick: () => jumpTo(u.sh, u.obj) }, h('span', { class: 'u-hl' }, h('span', { style: { fontFamily: 'var(--mono)', fontSize: '11.5px' } }, u.text), h('small', null, `${u.sh.name} · ${evSummary(u.ev).slice(0, 50)}`))));
  return box;
}
function compHead(o) {
  const head = h('div', { class: 'u-ch', oncontextmenu: o.menu ? e => { e.preventDefault(); o.menu(e.currentTarget); } : null },
    foldBtn(o.open, o.onFold),
    o.onEnable ? uTog(o.enabled, o.onEnable, 'Enabled — Construct skips disabled actions') : null,
    h('span', { class: 'u-cico', style: { background: o.color } }, o.glyph ? ic(o.glyph) : null),
    h('span', { class: 't', title: o.tip || o.title, onclick: o.onFold }, o.title, o.sub ? h('span', { class: 'u-csub' }, o.sub) : null),
    ...(o.extra || []),
    o.help ? h('button', { class: 'u-tbtn', title: 'Op help', onclick: e => helpPop(e.currentTarget, o.help) }, ic('help')) : null,
    o.menu ? h('button', { class: 'u-tbtn', title: 'More', onclick: e => o.menu(e.currentTarget) }, ic('kebab')) : null);
  return head;
}
function helpPop(anchor, name) {
  closePop();
  const box = h('div', { class: 'pop', style: { width: '380px', maxHeight: '70vh', overflow: 'auto', padding: '4px 12px 12px' } });
  box.append(h('div', { style: { display: 'flex', justifyContent: 'flex-end', padding: '4px 0 0' } }, h('button', { class: 'u-link', onclick: () => window.open('../Learn/index.html#op-' + name, '_blank') }, 'Open full reference ↗')));
  const doc = h('div', { class: 'u-doc', style: { padding: 0 } }); box.append(doc); opDoc(doc, name);
  placePop(box, anchor); popEl = box;
}

/* ---------- Conditions: a reorderable list (+ / − like a Unity list) ---------- */
function condComp(ref) {
  const ev = ref.obj; const conds = ev.conditions || []; const els = isElse(ev);
  const key = 'c:' + (ev.sid || ''); const open = !S.cclosed.has(key);
  const real = conds.filter(c => c.id !== 'else').length;
  const andOr = real >= 2 && !els ? h('button', { class: 'u-enum', style: { flex: 'none', width: 'auto', height: '18px' }, title: 'How the conditions combine', onclick: e => { e.stopPropagation(); mutate(() => { if (ev.isOrBlock) delete ev.isOrBlock; else ev.isOrBlock = true; }); } }, h('span', null, ev.isOrBlock ? 'Any (OR)' : 'All (AND)'), ic('chev')) : null;
  const comp = h('div', { class: 'u-comp' });
  comp.append(compHead({ open, onFold: () => flipKey(S.cclosed, key), color: KC[evKindU(ev)], glyph: 'bolt', title: els ? 'Else' : 'Conditions', sub: els ? 'runs when the event above did not' : real ? `${real}` : 'none', extra: [andOr],
    menu: a => menu(a, [{ label: 'Add Condition…', icon: 'plus', onClick: () => setTimeout(() => addCondMenu(a, ev), 0) }, ev.eventType === 'block' ? { label: 'Add Else After This', icon: 'plus', onClick: () => addElse(ref.arr, ev) } : null].filter(Boolean)) }));
  if (!open) return comp;
  const list = h('div', { class: 'u-rl' });
  if (!conds.length) list.append(h('div', { class: 'u-rle' }, ref.parentEv ? 'No conditions: runs whenever its parent runs.' : 'No conditions: runs every tick. Add one to limit it.'));
  conds.forEach((c, ci) => {
    if (ci === 0 && els) { list.append(h('div', { class: 'u-rli', style: { '--kc': 'var(--else)' } }, h('span', { class: 'u-rlh', style: { visibility: 'hidden' } }, '≡'), h('span', { class: 'u-kw' }, 'ELSE'), h('div', { class: 'ct u-dim' }, 'otherwise'))); return; }
    list.append(condRow(ev, ci));
  });
  let plus;
  const foot = h('div', { class: 'u-rlf' },
    plus = h('button', { title: 'Add a condition', onclick: () => addCondMenu(plus, ev) }, ic('plus')),
    h('button', { title: 'Remove the last condition', onclick: () => mutate(() => { const cs = ev.conditions || []; if (!cs.length || (els && cs.length === 1)) return false; cs.pop(); }) }, ic('minus')));
  comp.append(h('div', { class: 'u-cb' }, list, foot));
  return comp;
}
function condRow(ev, ci) {
  const c = ev.conditions[ci]; const els = isElse(ev);
  const kw = els && ci === 1 ? 'ELSE IF' : ci === 0 ? (isTrigger(c) ? 'WHEN' : 'IF') : (ev.isOrBlock ? 'OR' : 'AND');
  const col = kw === 'WHEN' ? 'var(--when)' : kw === 'ELSE IF' ? 'var(--else)' : 'var(--if)';
  const handle = h('span', { class: 'u-rlh', title: 'Drag to reorder' }, '≡');
  const row = h('div', { class: 'u-rli', style: { '--kc': col } }, handle, h('span', { class: 'u-kw' }, kw), h('div', { class: 'ct' }, ...condContent(c)),
    h('button', { class: 'u-not' + (c.isInverted ? ' on' : ''), title: 'Invert (NOT)', onclick: () => mutate(() => { if (c.isInverted) delete c.isInverted; else c.isInverted = true; }) }, 'NOT'),
    h('button', { class: 'u-x', title: 'Remove condition', onclick: () => mutate(() => { ev.conditions.splice(ev.conditions.indexOf(c), 1); }) }, ic('minus')));
  const cref = { kind: 'cond', obj: c, arr: ev.conditions, ev }; row._ref = cref;
  row.addEventListener('contextmenu', e => { if (editingHere(e)) return; e.preventDefault(); const at = atMouse(e); menu(at, [...addHereItems(cref, at), 'sep',
    { label: c.isInverted ? 'Remove NOT' : 'Invert (NOT)', icon: 'refresh', onClick: () => mutate(() => { if (c.isInverted) delete c.isInverted; else c.isInverted = true; }) },
    { label: 'Move Up', icon: 'up', onClick: () => moveCond(ev, c, -1) }, { label: 'Move Down', icon: 'down', onClick: () => moveCond(ev, c, 1) },
    'sep', { label: 'Remove', icon: 'trash', danger: true, onClick: () => mutate(() => { ev.conditions.splice(ev.conditions.indexOf(c), 1); }) }]); });
  dragSource(handle, cref, row); dropTarget(row, cref);
  return row;
}
function moveCond(ev, c, d) {
  mutate(() => { const cs = ev.conditions; const i = cs.indexOf(c); const j = i + d; if (j < 0 || j >= cs.length || cs[j].id === 'else') return false; cs.splice(i, 1); cs.splice(j, 0, c); });
}
/* ---------- one action = one component ---------- */
const NATIVE_TITLE = { 'set-eventvar-value': 'Set Variable', 'add-to-eventvar': 'Add To Variable', 'subtract-from-eventvar': 'Subtract From Variable', 'set-boolean-eventvar': 'Set Boolean', 'toggle-boolean-eventvar': 'Toggle Boolean', wait: 'Wait', 'request-url': 'AJAX Request', 'post-to-url': 'AJAX Post', parse: 'JSON Parse', 'set-value': 'JSON Set Value', 'set-visible': 'Set Visible', 'set-position': 'Set Position' };
function actComp(ev, acts, i, focus) {
  const a = acts[i]; const ref = { kind: 'action', obj: a, arr: acts, ev };
  let title, color, glyph, sub = null, help = null, body;
  if (isBridge(a)) {
    const p = a.parameters || []; const op = c3Unlit(p[1]) ?? ''; const info = opInfo(op);
    title = op || 'Pick an op'; color = groupColor(info && info.g); glyph = 'layers'; ref.opName = op; help = info ? op : null;
    const tl = c3Unlit(p[0]); sub = tl ? 'on ' + tl : tl === null ? 'on ƒx' : null;
    body = () => bridgeBody(a, ref, info, op, color);
  } else if (a.callFunction) { title = 'Call ' + a.callFunction; color = 'var(--fn)'; glyph = 'fn'; body = () => callBody(a); }
  else if (a.type === 'comment') { title = 'Note'; color = 'var(--warn)'; glyph = 'note'; body = () => h('div', { class: 'u-cb' }, h('div', { class: 'uv' }, ed({ get: () => a.text, set: t => { a.text = t; }, ph: 'Write a note', multiline: true }))); }
  else if (a.id) { title = NATIVE_TITLE[a.id] || nice(prettyId(a.id)); color = a.objectClass === 'System' ? 'var(--var)' : 'var(--obj)'; glyph = 'bolt'; sub = a.objectClass !== 'System' ? a.objectClass : null; body = () => nativeBody(a); }
  else { title = 'Unknown action'; color = 'var(--u-dim)'; body = () => h('div', { class: 'u-cb' }, h('pre', { class: 'u-ro', style: { whiteSpace: 'pre-wrap', fontSize: '11px' } }, JSON.stringify(a, null, 2).slice(0, 1500))); }
  const key = 'a:' + (a.sid || i + title); const open = !S.cclosed.has(key);
  const comp = h('div', { class: 'u-comp' + (a.disabled ? ' dis' : '') + (focus === a ? ' u-on' : ''), style: { '--c': color } }); comp._ref = ref;
  const head = compHead({ open, onFold: () => flipKey(S.cclosed, key), enabled: !a.disabled, onEnable: () => mutate(() => { if (a.disabled) delete a.disabled; else a.disabled = true; }), color, glyph, title, sub, help, tip: help ? (opInfo(help) || {}).d : title, menu: anchor => compMenu(anchor, ref) });
  comp.append(head);
  comp.addEventListener('mousedown', e => { if (!e.target.closest('.u-mc')) selectFromInspector(ref); });
  head.title = 'Drag to reorder, or onto an event in the Hierarchy to move it there'; dragSource(head, ref, comp); dropTarget(comp, ref);
  if (open) comp.append(body());
  return comp;
}
function compMenu(anchor, ref) {
  const a = ref.obj; const bridge = isBridge(a); const info = bridge && opInfo(ref.opName);
  menu(anchor, [...addHereItems(ref, anchor), 'sep', ...smartItems(ref),
    bridge ? { label: 'Reset', icon: 'refresh', desc: 'Params back to the op’s starter values', onClick: () => mutate(() => { const sp = starterParams(ref.opName); a.parameters[2] = sp.entries.length ? c3Lit(ser(sp)) : '""'; }) } : null,
    bridge ? 'sep' : null,
    { label: 'Remove Component', icon: 'trash', danger: true, hint: '⌫', onClick: () => deleteSel(ref) },
    { label: 'Move Up', icon: 'up', hint: '⌥↑', onClick: () => moveSel(ref, -1) },
    { label: 'Move Down', icon: 'down', hint: '⌥↓', onClick: () => moveSel(ref, 1) },
    'sep',
    { label: 'Copy Component', icon: 'copy', hint: MOD + 'C', onClick: () => copySel(ref) },
    S.clip && S.clip.kind === 'action' ? { label: 'Paste Component As New', icon: 'copy', onClick: () => pasteAt(ref) } : null,
    canPasteValues(ref) ? { label: 'Paste Component Values', icon: 'copy', desc: 'Target, params and once from the copied ' + ref.opName, onClick: () => pasteValues(ref) } : null,
    { label: 'Duplicate', icon: 'copy', hint: MOD + 'D', onClick: () => duplicateSel(ref) },
    { label: a.disabled ? 'Enable' : 'Disable', icon: a.disabled ? 'eye' : 'eyeoff', onClick: () => mutate(() => { if (a.disabled) delete a.disabled; else a.disabled = true; }) },
    info ? 'sep' : null,
    info ? { label: 'Op Reference', icon: 'book', onClick: () => window.open('../Learn/index.html#op-' + info.n, '_blank') } : null,
    info ? { label: 'Show In Project', icon: 'folder', onClick: () => { U.pf = 'ops'; showBottom('project'); selectAsset({ type: 'op', name: info.n }); } } : null,
  ].filter(Boolean));
}
function clipAction() { if (!S.clip || S.clip.kind !== 'action') return null; try { return JSON.parse(S.clip.json); } catch { return null; } }
function canPasteValues(ref) { const c = clipAction(); return !!(c && ref && ref.kind === 'action' && isBridge(c) && isBridge(ref.obj) && c3Unlit(c.parameters[1]) === c3Unlit(ref.obj.parameters[1]) && c !== ref.obj); }
function pasteValues(ref) {
  const c = clipAction(); if (!canPasteValues(ref)) return toast('Copy a component of the same op first');
  mutate(() => { const p = ref.obj.parameters; p[0] = c.parameters[0]; p[2] = c.parameters[2]; p[3] = c.parameters[3] ?? false; });
  toast('Pasted component values', { icon: 'copy' });
}

/* ---------- the bridge: Op, Target, Trigger Once, then every param ---------- */
function bridgeBody(a, ref, info, op, color) {
  const p = a.parameters || [];
  const pad = () => { if (!a.parameters) a.parameters = p; while (p.length < 3) p.push('""'); if (p.length < 4) p.push(false); };
  const pm = parseBridgeParams(p[2]);
  const commit = () => { pad(); p[2] = serBridgeParams(pm); };
  const H = {
    obj: () => pm.mode === 'obj' ? pm.v : null,
    ensure: () => {
      if (pm.mode === 'empty' || pm.mode === 'expr') { pm.mode = 'obj'; pm.v = { t: 'obj', entries: [] }; pm.strict = true; }
      else if (pm.mode === 'bare') { pm.mode = 'obj'; pm.v = { t: 'obj', entries: [[primaryKey(op), primToModel(pm.value)]] }; }
      return pm.v;
    },
    commit,
  };
  ref.addParam = (k, type, def) => mutate(() => addParam(pm, op, k, defaultFor(type, def)) !== false && commit());
  const cb = h('div', { class: 'u-cb' });
  cb.append(uRow('Op', opField(op, info, n => mutate(() => { pad(); p[1] = c3Lit(n); })), { tip: 'The Unity op this action runs (execute_bundle_operation)' }));
  // target
  const tl = c3Unlit(p[0]); const exprMode = tl === null || S.exprMode.has(a);
  if (exprMode || tl || !info || info.t !== 'none') {
    const tacc = { has: () => true, get: () => c3Unlit(p[0]) ?? '', set: t => { pad(); p[0] = c3Lit(String(t).trim()); } };
    const field = exprMode
      ? h('div', { class: 'u-vec' }, ed({ get: () => p[0] ?? '', set: t => { pad(); p[0] = t; }, cls: 'code', hl: true, ph: 'expression', title: 'Target expression' }), tl !== null ? h('button', { class: 'u-btn sm', title: 'Back to a plain name', onclick: () => { S.exprMode.delete(a); renderInspector(); renderSheet(); } }, 'Aa') : null)
      : fObj(tacc, { ph: info && info.t === 'none' ? 'None (this op needs no target)' : 'None' });
    cb.append(uRow('Target', field, { tip: 'TargetObjectId: object id, family, $self / $peer, Object/child — or an expression', ovr: !!tl || exprMode,
      menu: anchor => menu(anchor, [exprMode ? (tl !== null ? { label: 'Use A Plain Name', onClick: () => { S.exprMode.delete(a); renderInspector(); renderSheet(); } } : null) : { label: 'Use An Expression (ƒx)', icon: 'fn', onClick: () => { S.exprMode.add(a); renderInspector(); renderSheet(); } }, tl ? { label: 'Clear Target', icon: 'x', onClick: () => mutate(() => { pad(); p[0] = '""'; }) } : null].filter(Boolean)) }));
  }
  const once = p[3] === true || p[3] === 'true';
  cb.append(uRow('Trigger Once', uTog(once, () => mutate(() => { pad(); p[3] = !once; }), null), { tip: 'triggerOnce: fire at most once per round', ovr: once }));
  if (pm.mode === 'expr') {
    cb.append(uRow('Params', ed({ get: () => pm.expr, set: t => { pm.expr = t; commit(); }, cls: 'code', hl: true }), { tip: 'One C3 expression builds the whole params object', ovr: true }),
      helpBox('info', 'These params are built by one C3 expression, so they can’t be split into fields. Setting any field below replaces the expression with plain params.'));
  }
  const pk = primaryKey(op);
  const over = pm.mode === 'bare' ? { [pk]: { has: () => pm.mode === 'bare' || accFor(H, pk).has(), get: () => pm.mode === 'bare' ? pm.value : accFor(H, pk).get(), set: v => { if (pm.mode === 'bare') { pm.value = textOf(v); commit(); } else accFor(H, pk).set(v); }, del: () => { if (pm.mode === 'bare') { pm.mode = 'empty'; commit(); } else accFor(H, pk).del(); } } } : null;
  if (pm.mode === 'bare' && pm.err) cb.append(helpBox('warn', 'These params look like JSON but don’t parse, so the converter passes them as one value. Fix them in the Event Sheet.'));
  if (pm.mode === 'obj' && !pm.strict && !(info && ANIM_PAYLOAD.has(info.n.toLowerCase()))) cb.append(helpBox('warn', 'Some values are bare expressions, so the params are not valid JSON and the converter passes them as one value.'));
  paramSection(cb, H, info, 'a' + (a.sid || ''), { over, lifted: k => accFor(H, k), anim: info && ANIM_PAYLOAD.has(info.n.toLowerCase()) });
  return cb;
}
function opField(name, info, pick) {
  return h('button', { class: 'u-obj', title: info ? info.d : 'Pick an op', onclick: e => opMenu(e.currentTarget, pick) },
    h('span', { class: 'u-sq', style: { background: groupColor(info && info.g) } }),
    h('span', { class: 'u-opn' + (info ? '' : ' bad') }, name || 'None (pick an op)'), h('span', { class: 'u-opg' }, info ? info.g : name ? 'not in ops.js' : ''), ic('target'));
}
/* accessors: one key of a params object, created on first write */
function accFor(H, k) {
  return {
    has: () => { const o = H.obj(); return !!o && o.entries.some(e => e[0] === k); },
    get: () => { const o = H.obj(); const e = o && o.entries.find(e => e[0] === k); return e ? e[1] : undefined; },
    set: v => { const o = H.ensure(); const e = o.entries.find(e => e[0] === k); if (e) e[1] = v; else o.entries.push([k, v]); H.commit(); },
    del: () => { const o = H.obj(); if (!o) return; const i = o.entries.findIndex(e => e[0] === k); if (i >= 0) o.entries.splice(i, 1); H.commit(); },
    rename: n => { const o = H.obj(); const e = o && o.entries.find(e => e[0] === k); if (e) { e[0] = n; H.commit(); } },
  };
}
const objHolder = (objV, commit) => ({ obj: () => objV, ensure: () => objV, commit });
const textOf = v => v === undefined ? '' : v === null ? 'null' : v === true || v === false ? String(v) : typeof v === 'string' ? v : (v.t === 'num' || v.t === 'expr') ? v.raw : ser(v);
const vType = v => v === undefined ? 'unset' : v === true || v === false ? 'bool' : v === null ? 'null' : typeof v === 'string' ? 'str' : v.t;
const dvText = dv => { const s = String(dv ?? '').trim(); return !s || s === '—' || s === '-' ? '' : s.replace(/^"(.*)"$/, '$1'); };
const nice = k => String(k).replace(/^m?_/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/^./, c => c.toUpperCase());
const isBoolT = t => /^(int\/)?bool/i.test(t);
const isNumT = t => /int|float|number|\bms\b|deg|px|seconds|0\.\.1|\bK\b|\bs\b/i.test(t) && !/string|json|css|list|^any/i.test(t);
const isVec = ns => ns.length >= 2 && ns.length <= 3 && (ns.every((n, i) => n === 'xyz'[i]) || ns.every((n, i) => n === ns[0].slice(0, -1) + 'XYZ'[i]));
const EASES = ['linear', 'easeinsine', 'easeoutsine', 'easeinoutsine', 'easeinquad', 'easeoutquad', 'easeinoutquad', 'easeincubic', 'easeoutcubic', 'easeinoutcubic', 'easeinquart', 'easeoutquart', 'easeinoutquart', 'easeinquint', 'easeoutquint', 'easeinoutquint', 'easeinexpo', 'easeoutexpo', 'easeinoutexpo', 'easeincirc', 'easeoutcirc', 'easeinoutcirc', 'easeinback', 'easeoutback', 'easeinoutback', 'easeinelastic', 'easeoutelastic', 'easeinoutelastic', 'easeinbounce', 'easeoutbounce', 'easeinoutbounce', 'flash', 'inflash', 'outflash', 'inoutflash'];
const keySugg = k => /^variable$|^var(iable)?name$|^levelparam$/i.test(k) ? SRC.vars : null;

/* every param the op reads: set ones first (bold + blue bar, like prefab overrides), the rest folded under
   “More parameters” showing Unity's default — typing in one sets it, right-click → Revert removes it */
function paramSection(cb, H, info, path, o = {}) {
  const acc = k => (o.over && o.over[k]) || accFor(H, k);
  const main = [], more = [], seen = new Set();
  const obj = H.obj();
  const setKeys = new Set(obj ? obj.entries.map(e => e[0]) : []);
  if (o.over) for (const k in o.over) if (o.over[k].has()) setKeys.add(k);
  for (const x of info ? info.p : []) {
    const ns = pnames(x[0]).filter(w => !w.endsWith('..N'));
    if (!ns.length) continue;
    if (isVec(ns)) { ns.forEach(n => seen.add(n)); (ns.some(n => setKeys.has(n)) ? main : more).push(vecRow(ns, x, acc, path)); continue; }
    for (const n of ns) { if (seen.has(n)) continue; seen.add(n); (setKeys.has(n) ? main : more).push(slotRow(n, x, acc(n), info, path + '.' + n)); }
  }
  const extra = obj ? obj.entries.map(e => e[0]) : [];
  if (o.over) for (const k in o.over) if (o.over[k].has() && !extra.includes(k)) extra.unshift(k);
  for (const k of extra) { if (seen.has(k)) continue; seen.add(k); main.push(slotRow(k, pdefFor(info, k), acc(k), info, path + '.' + k)); }
  if (o.lifted && info) for (const k of Object.keys(LIFTED)) if (!seen.has(k)) { seen.add(k); const la = o.lifted(k); (la.has() ? main : more).push(slotRow(k, [k, k === 'collectionIntervalMs' ? 'int ms' : 'string', '—', LIFTED[k]], la, info, path + '.' + k)); }
  cb.append(...main);
  const addKey = async kind => {
    const k = await promptBox(kind === 'anim' ? 'Animator parameter' : 'Custom key', kind === 'anim' ? 'Exact name of the Animator parameter.' : 'Key name, exactly as the op reads it.', '', 'Add');
    if (!k) return; if (acc(k).has()) return toast(`“${k}” is already set`);
    mutate(() => acc(k).set(kind === 'anim' ? { t: 'num', raw: '0' } : ''));
  };
  const addRowEl = h('div', { class: 'u-addk' },
    o.anim ? h('button', { class: 'u-btn sm', onclick: () => addKey('anim') }, ic('plus'), 'Animator parameter') : null,
    h('button', { class: 'u-btn sm', title: 'A key that is not in the op reference', onclick: () => addKey('custom') }, ic('plus'), 'Custom key'));
  if (more.length) {
    const mk = 'm:' + path; const open = S.uopen.has(mk);
    const box = h('div', { class: 'u-more' }, h('div', { class: 'u-fo', onclick: () => flipKey(S.uopen, mk) }, foldBtn(open, () => flipKey(S.uopen, mk)), h('span', { class: 'ul' }, `More parameters (${more.length})`), h('span', { class: 'sp' }), !open ? h('span', { class: 'u-dim', style: { fontSize: '11px' } }, 'Unity defaults') : null));
    if (open) box.append(h('div', { class: 'u-sub', style: { paddingLeft: '0' } }, ...more, addRowEl));
    cb.append(box);
    if (!open && !main.length && !info) cb.append(addRowEl);
  } else cb.append(addRowEl);
}
function slotRow(k, def, acc, info, path, label) {
  const type = def ? String(def[1]) : ''; const dv = def ? def[2] : '';
  const anim = !def && info && ANIM_PAYLOAD.has(info.n.toLowerCase());
  const unknown = !def && !!info && !anim;
  const has = acc.has(); const v = has ? acc.get() : undefined; const vt = vType(v);
  label = label || (def ? nice(k) : k);
  const tip = def ? `${k}  ·  ${type || 'any'}${dvText(dv) ? '  ·  default ' + dvText(dv) : ''}\n${def[3] || ''}` : anim ? `${k}: set on the Animator as a parameter of this name` : unknown ? `${k}: not in the op reference, so Unity ignores it` : k;
  const ro = { tip, ovr: has, warn: unknown, anim: anim || (!def && !info), menu: anchor => slotMenu(anchor, k, acc, def, info) };
  if (has && vt === 'arr') {
    if (isOpList(k, v)) return opListBlock(k, acc, path, tip, ro.menu);
    if (/range/.test(type) && v.items.length === 2 && v.items.every(x => x && x.t === 'num')) return uRow(label, rangeField(v, acc), ro);
    return arrBlock(label, acc, path, ro);
  }
  if (has && vt === 'obj') return objBlock(label, acc, path, ro);
  if (!has && /op list/.test(type)) return uRow(label, h('button', { class: 'u-btn sm', onclick: () => mutate(() => acc.set({ t: 'arr', items: [] })) }, ic('plus'), 'Add op list'), ro);
  if (!has && type === 'object') return uRow(label, h('button', { class: 'u-btn sm', onclick: () => mutate(() => acc.set({ t: 'obj', entries: [] })) }, ic('plus'), 'Add object'), ro);
  const et = type || ({ bool: 'bool', num: 'float', expr: 'expr' }[vt] || '');
  const enumVals = k === 'collectionOrder' ? ['ascending', 'descending'] : k === 'ease' && def && /easeout/i.test(def[3] || '') ? EASES : null;
  let field;
  if (isBoolT(et) && (vt === 'unset' || vt === 'bool')) field = fToggle(acc, dv);
  else if (enumVals && (vt === 'unset' || vt === 'str')) field = fEnum(acc, enumVals, dvText(dv));
  else if ((isNumT(et) || k === 'collectionIntervalMs') && (vt === 'unset' || vt === 'num' || vt === 'str')) { field = fVal(acc, 'num', dv); ro.scrub = numScrub(acc, field, dv, /int|\bms\b/i.test(et) && !/float/i.test(et)); }
  else if (/objectid$/i.test(k) && (vt === 'unset' || vt === 'str')) field = fObj(acc, { ph: dvText(dv) || 'None' });
  else if (/function(name)?$/i.test(k) && (vt === 'unset' || vt === 'str')) field = fFunc(acc, { ph: dvText(dv) || 'None' });
  else field = fVal(acc, /expr/i.test(et) || vt === 'expr' ? 'code' : 'text', dv, { suggest: keySugg(k) });
  return uRow(label, field, ro);
}
function uRow(label, field, o = {}) {
  const lab = h('span', { class: 'ul' + (o.ovr ? ' ovr' : '') + (o.warn ? ' warn' : '') + (o.anim ? ' anim' : ''), title: o.tip || null }, label);
  if (o.scrub) o.scrub(lab); else if (field && field.classList && field.classList.contains('ed')) lab.addEventListener('click', () => field.focus());
  const row = h('div', { class: 'ur' + (o.ovr ? ' ovr' : '') }, lab, h('div', { class: 'uv' }, field));
  if (o.menu) row.addEventListener('contextmenu', e => { if (e.target.closest('.ed')) return; e.preventDefault(); o.menu(lab); });
  return row;
}
function slotMenu(anchor, k, acc, def, info) {
  const has = acc.has(); const v = has ? acc.get() : undefined; const vt = vType(v);
  const raw = has ? textOf(v) : dvText(def ? def[2] : '');
  const conv = (label, mk, on) => ({ label, icon: on ? 'check' : null, onClick: () => mutate(() => acc.set(mk())) });
  const prim = has && isPrim(v);
  const anim = info && ANIM_PAYLOAD.has(info.n.toLowerCase());
  menu(anchor, [
    { label: k, code: true, desc: def ? `${def[3] || ''}${def[1] ? ` (${def[1]}${dvText(def[2]) ? ', default ' + dvText(def[2]) : ''})` : ''}` : 'Not in the op reference', onClick: () => { } },
    'sep',
    has ? { label: acc.delLabel || 'Revert To Default', icon: 'undo', desc: acc.delLabel ? null : 'Removes the key, so Unity uses its default', onClick: () => mutate(() => acc.del()) }
      : { label: 'Set It (Override)', icon: 'plus', desc: 'Writes the default into the sheet so you can change it', onClick: () => mutate(() => acc.set(defaultFor(def && def[1], def && def[2]))) },
    prim ? 'sep' : null,
    prim ? conv('Text', () => raw, vt === 'str') : null,
    prim ? conv('Number', () => ({ t: 'num', raw: NUMRE.test(raw.trim()) ? raw.trim() : String(parseFloat(raw) || 0) }), vt === 'num') : null,
    prim ? conv('True / False', () => raw === 'true' || raw === '1', vt === 'bool') : null,
    prim && (anim || vt === 'expr') ? conv('Bare Expression', () => ({ t: 'expr', raw: raw || '0' }), vt === 'expr') : null,
    'sep',
    has ? { label: 'Copy Value', icon: 'copy', onClick: () => { S.uval = clone(v); toast('Copied ' + k); } } : null,
    S.uval !== undefined ? { label: 'Paste Value', icon: 'copy', onClick: () => mutate(() => acc.set(clone(S.uval))) } : null,
    has && acc.rename ? { label: 'Rename Key…', icon: 'note', onClick: async () => { const n = await promptBox('Rename key', null, k, 'Rename'); if (n && n !== k) mutate(() => acc.rename(n)); } } : null,
  ].filter(Boolean), { width: 300 });
}
/* field widgets */
function fVal(acc, kind, dv, o = {}) {
  let base = 'str';
  const cur = () => acc.has() ? acc.get() : undefined;
  const code = kind === 'code' || vType(cur()) === 'expr' || (kind === 'num' && vType(cur()) === 'str' && !NUMRE.test(String(cur()).trim()));
  const el = ed({
    get: () => textOf(cur()), set: t => acc.set(toModelT(t, base)), cls: code ? 'code' : '', hl: code, ph: dvText(dv) || (kind === 'num' ? '0' : ''),
    suggest: o.suggest, warn: o.suggest === SRC.vars ? v => v && !S.ix.vars.has(v) : null,
    title: kind === 'num' ? 'A number, or a C3 expression (Unity evaluates it)' : null,
  });
  el.addEventListener('focus', () => { const v = cur(); base = v === undefined ? (kind === 'num' ? 'num' : 'str') : vType(v); });
  return el;
}
function toModelT(t, base) {
  const s = t.trim();
  if (base === 'num') return NUMRE.test(s) ? { t: 'num', raw: s } : t;
  if (base === 'bool') return s === 'true' ? true : s === 'false' ? false : t;
  if (base === 'expr') return { t: 'expr', raw: s || '0' };
  if (base === 'null') return s === 'null' ? null : t;
  return t;
}
function fToggle(acc, dv) {
  const has = acc.has(); const on = has ? acc.get() === true : String(dv).trim() === 'true';
  return uTog(on, () => mutate(() => acc.set(!on)), has ? null : 'Unity default — click to set it', !has);
}
function fEnum(acc, values, def) {
  const cur = acc.has() ? textOf(acc.get()) : null;
  return h('button', { class: 'u-enum' + (cur == null ? ' dflt' : ''), onclick: e => menu(e.currentTarget, values.map(v => ({ label: v, icon: cur && v.toLowerCase() === cur.toLowerCase() ? 'check' : null, onClick: () => mutate(() => acc.set(v)) })), { search: values.length > 10 ? 'Search…' : null, width: 240 }) },
    h('span', null, cur ?? (def || values[0])), ic('chev'));
}
function fObj(acc, o = {}) {
  const cur = () => acc.has() ? textOf(acc.get()) : '';
  const e = ed({ get: cur, set: t => acc.set(t.trim()), ph: o.ph || 'None', suggest: SRC.objs, warn: v => v && !targetOk(v), title: 'Object id, family, $self / $peer or Object/child' });
  return h('div', { class: 'u-obj' + (cur() ? '' : ' none') },
    h('button', { class: 'oi', title: 'Show in Project', onclick: () => pingAsset(cur()) }, ic('cube')), e,
    h('button', { class: 'op', title: 'Pick an object', onclick: ev => objPicker(ev.currentTarget, v => mutate(() => acc.set(v))) }, ic('target')));
}
function fFunc(acc, o = {}) {
  const cur = () => acc.has() ? textOf(acc.get()) : '';
  const e = ed({ get: cur, set: t => acc.set(t.trim()), ph: o.ph || 'None', suggest: SRC.funcs, warn: v => v && !S.ix.funcs.has(v) });
  return h('div', { class: 'u-obj' + (cur() ? '' : ' none') },
    h('button', { class: 'oi', title: 'Go to the function', onclick: () => { const d = S.ix.funcs.get(cur()); if (d) jumpTo(d.sheet, d.ev); else toast('No function with that name', { err: true }); } }, ic('fn')), e,
    h('button', { class: 'op', title: 'Pick a function', onclick: ev => menu(ev.currentTarget, SRC.funcs().map(f => ({ label: f.v, code: true, hint: f.hint, icon: 'fn', onClick: () => mutate(() => acc.set(f.v)) })), { search: 'Find a function…', width: 320 }) }, ic('target')));
}
function objPicker(anchor, pick) {
  menu(anchor, [
    { label: 'None', icon: 'x', desc: 'No target', group: 'Special', onClick: () => pick('') },
    { label: '$self', code: true, desc: 'The object that triggered the event', group: 'Special', onClick: () => pick('$self') },
    { label: '$peer', code: true, desc: 'The other object in a collision', group: 'Special', onClick: () => pick('$peer') },
    ...[...S.proj.fams.entries()].map(([n, f]) => ({ label: n, code: true, icon: 'layers', hint: `family · ${(f.members || []).length}`, group: 'Families', onClick: () => pick(n) })),
    ...[...S.proj.types.entries()].map(([n, t]) => ({ label: n, code: true, icon: 'cube', hint: shortPlugin(t['plugin-id']), group: 'Object Types', onClick: () => pick(n) })),
  ], { search: 'Select object…', width: 340 });
}
function numScrub(acc, field, dv, isInt) {
  const getNum = () => {
    const v = acc.has() ? acc.get() : undefined;
    if (v === undefined) { const d = parseFloat(dvText(dv)); return isNaN(d) ? 0 : d; }
    if (v && v.t === 'num') return parseFloat(v.raw);
    if (typeof v === 'string' && NUMRE.test(v.trim())) return parseFloat(v);
    return null;
  };
  const setNum = n => { const v = acc.has() ? acc.get() : undefined; acc.set(typeof v === 'string' ? String(n) : { t: 'num', raw: String(n) }); field.textContent = String(n); };
  return lab => scrubbable(lab, getNum, setNum, isInt, () => field.focus());
}
function scrubbable(lab, getNum, setNum, isInt, onClick) {
  lab.classList.add('scrub');
  lab.addEventListener('pointerdown', e => {
    if (e.button !== 0) return; const start = getNum(); if (start === null || isNaN(start)) { onClick && onClick(); return; }
    e.preventDefault(); lab.setPointerCapture(e.pointerId);
    const x0 = e.clientX; let moved = false;
    const step = isInt ? Math.max(1, Math.round(Math.abs(start) * 0.01)) : Math.max(0.01, Math.abs(start) * 0.01);
    const mv = ev => {
      const dx = ev.clientX - x0; if (!moved && Math.abs(dx) < 3) return;
      if (!moved) { moved = true; S.editOrigin = 'insp'; S.editRef = refOf(lab); beginEdit(); }
      let v = start + dx * step * (ev.shiftKey ? 0.1 : 1); v = isInt ? Math.round(v) : Math.round(v * 1000) / 1000; setNum(v);
    };
    const up = () => { lab.removeEventListener('pointermove', mv); lab.removeEventListener('pointerup', up); lab.removeEventListener('pointercancel', up); if (moved) endEdit(); else if (onClick) onClick(); };
    lab.addEventListener('pointermove', mv); lab.addEventListener('pointerup', up); lab.addEventListener('pointercancel', up);
  });
}
function vecRow(ns, def, accOf, path) {
  const pre = ns[0] === 'x' ? '' : ns[0].slice(0, -1);
  const label = pre ? nice(pre) : /scale/i.test(def[3] || '') ? 'Scale' : 'Position';
  const anySet = ns.some(n => accOf(n).has());
  const parts = ns.map(n => {
    const acc = accOf(n); const f = fVal(acc, 'num', def[2]);
    const b = h('b', { title: n }, n.slice(pre.length).toUpperCase());
    numScrub(acc, f, def[2], /int/i.test(def[1]) && !/float/i.test(def[1]))(b);
    return h('span', { class: acc.has() ? 'set' : '' }, b, f);
  });
  return uRow(label, h('div', { class: 'u-vec' }, ...parts), { tip: `${ns.join(' / ')}  ·  ${def[1]}\n${def[3] || ''}`, ovr: anySet,
    menu: anchor => menu(anchor, [{ label: ns.join(' / '), code: true, desc: def[3], onClick: () => { } }, 'sep', anySet ? { label: 'Revert To Default', icon: 'undo', onClick: () => mutate(() => ns.forEach(n => accOf(n).has() && accOf(n).del())) } : { label: 'Set It (Override)', icon: 'plus', onClick: () => mutate(() => ns.forEach(n => accOf(n).set(defaultFor(def[1], def[2])))) }]) });
}
function rangeField(v, acc) {
  return h('div', { class: 'u-vec' }, ...['Min', 'Max'].map((lbl, i) => {
    const ia = { has: () => true, get: () => v.items[i], set: nv => { v.items[i] = nv; acc.set(v); } };
    const f = fVal(ia, 'num', '0'); const b = h('b', null, lbl); numScrub(ia, f, '0', false)(b);
    return h('span', { class: 'set' }, b, f);
  }));
}
function objBlock(label, acc, path, ro) {
  const v = acc.get(); const key = 'o:' + path; const open = (v.entries.length <= 4) !== S.uopen.has(key);
  const head = h('div', { class: 'u-fo' + (ro.ovr ? ' ovr' : ''), onclick: () => flipKey(S.uopen, key) }, foldBtn(open, () => flipKey(S.uopen, key)), h('span', { class: 'ul ovr', title: ro.tip }, label), h('span', { class: 'u-dim', style: { marginLeft: '6px', fontSize: '11px' } }, `${v.entries.length} key${v.entries.length === 1 ? '' : 's'}`));
  if (ro.menu) head.addEventListener('contextmenu', e => { e.preventDefault(); ro.menu(head); });
  const wrap = h('div', null, head);
  if (open) {
    const sub = h('div', { class: 'u-sub' });
    const commit = () => acc.set(v);
    for (const [ek] of v.entries) sub.append(slotRow(ek, null, accFor(objHolder(v, commit), ek), null, path + '.' + ek));
    sub.append(h('div', { class: 'u-addk' }, h('button', { class: 'u-btn sm', onclick: async () => { const nk = await promptBox('Add key', null, '', 'Add'); if (!nk) return; if (v.entries.some(e => e[0] === nk)) return toast(`“${nk}” is already there`); mutate(() => { v.entries.push([nk, '']); commit(); }); } }, ic('plus'), 'Add key')));
    wrap.append(sub);
  }
  return wrap;
}
function arrBlock(label, acc, path, ro) {
  const v = acc.get(); const key = 'o:' + path; const open = (v.items.length <= 4) !== S.uopen.has(key);
  const head = h('div', { class: 'u-fo' + (ro.ovr ? ' ovr' : ''), onclick: () => flipKey(S.uopen, key) }, foldBtn(open, () => flipKey(S.uopen, key)), h('span', { class: 'ul ovr', title: ro.tip }, label), h('span', { class: 'u-dim', style: { marginLeft: '6px', fontSize: '11px' } }, `${v.items.length} item${v.items.length === 1 ? '' : 's'}`));
  if (ro.menu) head.addEventListener('contextmenu', e => { e.preventDefault(); ro.menu(head); });
  const wrap = h('div', null, head);
  if (open) {
    const sub = h('div', { class: 'u-sub' });
    v.items.forEach((it, i) => {
      const ia = { has: () => true, get: () => v.items[i], set: nv => { v.items[i] = nv; acc.set(v); }, del: () => { v.items.splice(i, 1); acc.set(v); }, delLabel: 'Remove Element' };
      sub.append(it && it.t === 'obj' ? objBlock('Element ' + i, ia, path + '[' + i + ']', { menu: a => slotMenu(a, 'Element ' + i, ia, null, null) }) : slotRow('Element ' + i, null, ia, null, path + '[' + i + ']'));
    });
    sub.append(h('div', { class: 'u-rlf', style: { justifyContent: 'flex-start' } },
      h('button', { title: 'Add an element', style: { borderTop: '1px solid var(--u-fieldb)', borderRadius: '3px 0 0 3px' }, onclick: () => mutate(() => { v.items.push(v.items.length ? clone(v.items[v.items.length - 1]) : ''); acc.set(v); }) }, ic('plus')),
      h('button', { title: 'Remove the last element', style: { borderTop: '1px solid var(--u-fieldb)', borderRadius: '0 3px 3px 0' }, onclick: () => mutate(() => { if (!v.items.length) return false; v.items.pop(); acc.set(v); }) }, ic('minus'))));
    wrap.append(sub);
  }
  return wrap;
}
/* op lists inside params read like nested IF / ELSE: each op is a mini component */
function opListBlock(k, acc, path, tip, menuFn) {
  const v = acc.get(); const cls = k === 'operations' ? ' then' : k === 'elseOperations' ? ' else' : '';
  const lbl = (OPLIST_LABEL[k] || nice(k)).toUpperCase();
  const key = 'l:' + path; const open = !S.cclosed.has(key);
  const commit = () => acc.set(v);
  const head = h('div', { class: 'u-olh' }, foldBtn(open, () => flipKey(S.cclosed, key)), h('span', { class: 'u-kw', style: !cls ? { background: 'var(--u-dim)' } : null }, lbl),
    h('span', { class: 'u-dim', title: tip }, `${k} · ${v.items.length} op${v.items.length === 1 ? '' : 's'}`), h('span', { class: 'sp' }),
    h('button', { class: 'u-btn sm', title: 'Add an op to this list', onclick: e => opMenu(e.currentTarget, n => mutate(() => { v.items.push(newJsonOp(n)); commit(); })) }, ic('plus'), 'Op'));
  if (menuFn) head.addEventListener('contextmenu', e => { e.preventDefault(); menuFn(head); });
  const box = h('div', { class: 'u-ol' + cls }, head);
  if (open) {
    const b = h('div', { class: 'u-olb' });
    if (!v.items.length) b.append(h('div', { class: 'u-dim', style: { padding: '2px 4px', fontStyle: 'italic' } }, 'Empty — add an op'));
    v.items.forEach((it, ii) => b.append(it && it.t === 'obj' ? jsonComp(v, ii, commit, path + '[' + ii + ']') : slotRow('Item ' + ii, null, { has: () => true, get: () => v.items[ii], set: nv => { v.items[ii] = nv; commit(); } }, null, path)));
    box.append(b);
  }
  return box;
}
function jsonComp(list, ii, commit, path) {
  const item = list.items[ii];
  const E = k => item.entries.find(e => e[0] === k);
  const name = typeof (E('op') || [])[1] === 'string' ? E('op')[1] : ''; const info = opInfo(name); const color = groupColor(info && info.g);
  const tgt = E('TargetObjectId'); const once = E('triggerOnce');
  const key = 'j:' + path; const open = !S.cclosed.has(key);
  const box = h('div', { class: 'u-mc', style: { '--c': color } });
  box.append(compHead({ open, onFold: () => flipKey(S.cclosed, key), color, glyph: 'layers', title: name || 'Pick an op', sub: tgt && tgt[1] ? 'on ' + textOf(tgt[1]) : null, help: info ? name : null,
    extra: [once && once[1] === true ? h('span', { class: 'u-pill' }, 'once') : null],
    menu: a => menu(a, [
      { label: 'Move Up', icon: 'up', onClick: () => mutate(() => { if (ii < 1) return false; list.items.splice(ii - 1, 0, list.items.splice(ii, 1)[0]); commit(); }) },
      { label: 'Move Down', icon: 'down', onClick: () => mutate(() => { if (ii >= list.items.length - 1) return false; list.items.splice(ii + 1, 0, list.items.splice(ii, 1)[0]); commit(); }) },
      { label: 'Duplicate', icon: 'copy', onClick: () => mutate(() => { list.items.splice(ii + 1, 0, clone(item)); commit(); }) },
      'sep', { label: 'Remove', icon: 'trash', danger: true, onClick: () => mutate(() => { list.items.splice(ii, 1); commit(); }) }]) }));
  if (!open) return box;
  const cb = h('div', { class: 'u-cb' });
  const itemAcc = k => ({ ...accFor(objHolder(item, commit), k) });
  cb.append(uRow('Op', opField(name, info, n => mutate(() => { const e = E('op'); if (e) e[1] = n; else item.entries.unshift(['op', n]); commit(); })), { tip: 'op' }));
  if (!info || info.t !== 'none' || (tgt && tgt[1])) cb.append(uRow('Target', fObj(itemAcc('TargetObjectId'), { ph: 'None' }), { tip: 'TargetObjectId', ovr: !!(tgt && tgt[1]) }));
  cb.append(uRow('Trigger Once', uTog(!!(once && once[1] === true), () => mutate(() => { const e = E('triggerOnce'); if (e && e[1] === true) item.entries.splice(item.entries.indexOf(e), 1); else if (e) e[1] = true; else item.entries.push(['triggerOnce', true]); commit(); })), { tip: 'triggerOnce', ovr: !!(once && once[1] === true) }));
  const H = {
    obj: () => { const e = E('params'); return e && e[1] && e[1].t === 'obj' ? e[1] : null; },
    ensure: () => { let e = E('params'); if (e && e[1] && e[1].t === 'obj') return e[1]; if (e) e[1] = { t: 'obj', entries: [] }; else { e = ['params', { t: 'obj', entries: [] }]; const oi = item.entries.findIndex(x => x[0] === 'op'); item.entries.splice(oi + 1, 0, e); } return e[1]; },
    commit,
  };
  paramSection(cb, H, info, path, { lifted: k => itemAcc(k), anim: info && ANIM_PAYLOAD.has(info.n.toLowerCase()) });
  const skip = new Set(['op', 'TargetObjectId', 'params', 'triggerOnce', ...Object.keys(LIFTED)]);
  for (const [k] of item.entries) if (!skip.has(k)) cb.append(slotRow(k, null, itemAcc(k), null, path + '.' + k));
  box.append(cb);
  return box;
}
/* call / native / note */
function callBody(a) {
  const cb = h('div', { class: 'u-cb' });
  const acc = { has: () => !!a.callFunction, get: () => a.callFunction, set: t => { a.callFunction = String(t).trim(); } };
  cb.append(uRow('Function', fFunc(acc), { tip: 'callFunction — becomes CallFunction in Unity', ovr: true }));
  const def = S.ix.funcs.get(a.callFunction); const names = def ? (def.ev.functionParameters || []).map(p => p.name) : [];
  (a.parameters || []).forEach((_, k) => cb.append(uRow(names[k] || 'Arg ' + k, exprEd(a.parameters, k, { cls: 'code' }), { tip: 'Function parameter (the converter drops these: use tmp_ variables)' })));
  if (!def && a.callFunction) cb.append(helpBox('error', `“${a.callFunction}” doesn’t exist in this project.`));
  return cb;
}
function nativeBody(a) {
  const cb = h('div', { class: 'u-cb' }); const p = a.parameters || {};
  if (a.objectClass !== 'System') cb.append(uRow('Object', nameEd(a, 'objectClass', 'obj'), { tip: 'objectClass' }));
  for (const k of Object.keys(p)) {
    let field;
    if (k === 'variable') field = nameEd(p, k, 'var');
    else if (k === 'object') field = nameEd(p, k, 'obj');
    else if (k === 'comparison') field = cmpSel(p, k);
    else if (typeof p[k] === 'boolean' || ((p[k] === 'true' || p[k] === 'false') && /boolean/.test(a.id))) { const on = p[k] === true || p[k] === 'true'; field = uTog(on, () => mutate(() => { p[k] = typeof p[k] === 'string' ? String(!on) : !on; })); }
    else field = exprEd(p, k, { cls: 'code' });
    cb.append(uRow(nice(k), field, { tip: k }));
  }
  if (!Object.keys(p).length) cb.append(h('div', { class: 'u-dim' }, 'No parameters.'));
  return cb;
}

/* ---------- variable, comment, assets ---------- */
function inspVar(body, ref) {
  const v = ref.obj; const uses = Math.max(0, (S.ix.tokens.get(v.name) || 0));
  body.append(inspHeader({ color: 'var(--var)', icon: 'var', ref,
    r1: [ed({ get: () => v.name, set: t => { v.name = t.trim(); }, cls: 'code', ph: 'name', onCommit: (nv, old) => { if (!nv) { v.name = old; return; } const n = S.ix.tokens.get(old) || 0; if (n > 1) setTimeout(() => toast(`Renamed. ${n - 1} place${n > 2 ? 's' : ''} still use “${old}”`, { action: { label: 'Rename those too', fn: () => renameEverywhere(old, nv) } }), 50); } }),
      h('button', { class: 'u-tbtn', title: 'More', onclick: e => hierCtx(e.currentTarget, ref) }, ic('kebab'))],
    r2: [h('span', { class: 'u-kpill' }, v.isConstant ? 'CONST' : 'VARIABLE'), h('span', null, /^tmp_/.test(v.name) ? 'reset on load · never saved' : 'saved with level progress'), uses === 0 ? h('span', null, '· unused') : null] }));
  const cb = h('div', { class: 'u-cb' });
  cb.append(uRow('Type', h('button', { class: 'u-enum', onclick: e => menu(e.currentTarget, ['number', 'string', 'boolean'].map(t => ({ label: t, icon: v.type === t ? 'check' : null, onClick: () => mutate(() => { v.type = t; v.initialValue = t === 'number' ? '0' : t === 'boolean' ? 'false' : ''; }) }))) }, h('span', null, v.type), ic('chev'))));
  if (v.type === 'boolean') cb.append(uRow('Initial Value', uTog(v.initialValue === 'true' || v.initialValue === true, () => mutate(() => { v.initialValue = String(!(v.initialValue === 'true' || v.initialValue === true)); }))));
  else {
    const f = ed({ get: () => v.initialValue, set: t => { v.initialValue = t; }, ph: v.type === 'string' ? 'empty' : '0', validate: t => v.type !== 'number' || NUMRE.test(t.trim()) });
    const o = {};
    if (v.type === 'number') o.scrub = lab => scrubbable(lab, () => { const n = parseFloat(v.initialValue); return isNaN(n) ? 0 : n; }, n => { v.initialValue = String(n); f.textContent = String(n); }, !String(v.initialValue).includes('.'), () => f.focus());
    cb.append(uRow('Initial Value', f, o));
  }
  cb.append(uRow('Static', uTog(!!v.isStatic, () => mutate(() => { v.isStatic = !v.isStatic; })), { tip: 'isStatic' }));
  cb.append(uRow('Constant', uTog(!!v.isConstant, () => mutate(() => { v.isConstant = !v.isConstant; })), { tip: 'isConstant' }));
  cb.append(uRow('Comment', ed({ get: () => v.comment || '', set: t => { v.comment = t; }, ph: 'Note (optional)' })));
  body.append(h('div', { class: 'u-comp' }, compHead({ open: true, onFold: () => { }, color: 'var(--var)', glyph: 'var', title: 'Variable' }), cb));
  body.append(helpBox('info', /^tmp_/.test(v.name) ? 'tmp_ variables go into defaultLevelProgress and nonPersistedVariables: reset on every load, never uploaded.' : `Becomes defaultLevelProgress[“${v.name}”] = ${v.initialValue}. Changes are uploaded with the level progress.`));
  const re = new RegExp(`(?<![\\w.$])${v.name.replace(/[$]/g, '\\$')}(?!\\w)`);
  const hit = o => { let f = false; scanStrings(o && o.parameters, s => { if (re.test(s)) f = true; }); return f; };
  usedIn(body, 'var:' + v.name, usagesOf(hit));
}
function usedIn(body, key, list) {
  const k = 'used:' + key; const open = !S.cclosed.has(k);
  body.append(h('div', { class: 'u-comp' }, compHead({ open, onFold: () => flipKey(S.cclosed, k), color: 'var(--u-dim)', glyph: 'search', title: `Used In (${list.length})` }), open ? h('div', { class: 'u-cb' }, usesListU(list)) : null));
}
function inspComment(body, ref) {
  const ev = ref.obj;
  body.append(inspHeader({ color: 'var(--faint)', icon: 'note', ref, r1: [h('div', { class: 'u-name' }, 'Comment'), h('button', { class: 'u-tbtn', title: 'More', onclick: e => hierCtx(e.currentTarget, ref) }, ic('kebab'))], r2: [h('span', null, isTitle(ev) ? 'Shown as a section title' : 'A note between events')] }));
  body.append(h('div', { class: 'u-cb', style: { paddingLeft: '10px' } }, h('div', { class: 'uv' }, ed({ get: () => ev.text, set: t => { ev.text = t; }, ph: 'Write a comment', multiline: true }))));
}
function inspAsset(body, t) {
  const ro = (k, v) => uRow(k, h('span', { class: 'u-ro', title: String(v) }, String(v)));
  if (t.type === 'sheet') {
    const sh = sheetByName(t.name); if (!sh) return body.append(inspEmpty());
    let nev = 0, nfn = 0, nv = 0, nop = 0;
    walkEvents(sh.data.events, ev => { if (ev.eventType === 'block') nev++; if (ev.eventType === 'function-block') nfn++; if (ev.eventType === 'variable') nv++; for (const a of ev.actions || []) if (isBridge(a)) nop++; });
    const pr = problemsFor(sh);
    body.append(inspHeader({ color: 'var(--u-focus)', icon: 'sheet', r1: [h('div', { class: 'u-name' }, sh.name + (isDirty(sh) ? '*' : ''))], r2: [h('span', null, 'Event sheet'), sh === S.cur ? h('span', null, '· open') : null] }));
    const cb = h('div', { class: 'u-cb' }, ro('File', 'eventSheets/' + sh.file), ro('Events', nev), ro('Functions', nfn), ro('Variables', nv), ro('Unity ops', nop), ro('Problems', pr.length ? `${pr.filter(p => p.sev === 'error').length} errors · ${pr.filter(p => p.sev !== 'error').length} warnings` : 'none'));
    if (sh !== S.cur) cb.append(h('div', { class: 'u-addc', style: { padding: '10px 0 4px' } }, h('button', { class: 'u-btn primary', onclick: () => switchSheet(sh) }, 'Open Sheet')));
    body.append(h('div', { class: 'u-comp' }, compHead({ open: true, onFold: () => { }, color: 'var(--u-focus)', glyph: 'sheet', title: 'Event Sheet' }), cb));
    return;
  }
  if (t.type === 'op') {
    const box = h('div', { class: 'u-doc' }); opDoc(box, t.name, true); body.append(box);
    const uses = usagesOf(a => isBridge(a) && c3Unlit(a.parameters[1]) === t.name);
    usedIn(body, 'op:' + t.name, uses);
    return;
  }
  const isFam = t.type === 'fam'; const data = (isFam ? S.proj.fams : S.proj.types).get(t.name); if (!data) return body.append(inspEmpty());
  body.append(inspHeader({ color: 'var(--obj)', icon: isFam ? 'layers' : 'cube', r1: [h('div', { class: 'u-name' }, t.name)], r2: [h('span', null, isFam ? `Family · ${(data.members || []).length} members` : 'Object type · ' + (shortPlugin(data['plugin-id']) || 'plugin'))] }));
  const cb = h('div', { class: 'u-cb' });
  if (isFam) {
    cb.append(uRow('Members', h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px 8px', paddingTop: '3px' } }, ...(data.members || []).map(m => h('button', { class: 'u-link', onclick: () => selectAsset({ type: 'type', name: m }) }, m)))));
  } else {
    cb.append(ro('Plugin', data['plugin-id'] || '—'));
    const fams = [...S.proj.fams.entries()].filter(([, f]) => (f.members || []).includes(t.name)).map(([n]) => n);
    cb.append(uRow('Families', fams.length ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px 8px', paddingTop: '3px' } }, ...fams.map(f => h('button', { class: 'u-link', onclick: () => selectAsset({ type: 'fam', name: f }) }, f))) : h('span', { class: 'u-ro' }, 'none')));
    for (const iv of data.instanceVariables || []) cb.append(ro(iv.name, `${iv.type}${iv.initialValue !== undefined ? ' = ' + iv.initialValue : ''}`));
    const nInst = (S.proj.layouts || []).reduce((n, l) => n + lvLayers(l).reduce((m, x) => m + (x.L.instances || []).filter(o => o.type === t.name).length, 0), 0);
    cb.append(ro('In layouts', nInst ? `${nInst} instance${nInst > 1 ? 's' : ''}` : 'none'));
    if (nInst) cb.append(h('div', { class: 'u-addc', style: { padding: '10px 0 4px' } }, h('button', { class: 'u-btn primary', onclick: () => openLayoutView({ type: t.name }) }, ic('cube'), 'Show in Layout View')));
  }
  body.append(h('div', { class: 'u-comp' }, compHead({ open: true, onFold: () => { }, color: 'var(--obj)', glyph: isFam ? 'layers' : 'cube', title: isFam ? 'Family' : 'Object Type' }), cb));
  const re = new RegExp(`(?<![\\w.$])${t.name.replace(/[$]/g, '\\$')}(?![\\w])`);
  usedIn(body, 'obj:' + t.name, usagesOf(o => o.objectClass === t.name || (() => { let f = false; scanStrings(o.parameters, s => { if (!f && re.test(s)) f = true; }); return f; })()));
}

/* ---------- Add Action (Unity's Add Component): search + categories ---------- */
function addCompPopup(anchor, ev, at) {
  closePop();
  const counts = S.ix.ops;
  const ins = a => insertActionAt(ev, a, at);
  const opItem = o => ({ label: o.n, color: groupColor(o.g), desc: o.d.split('. ')[0], hint: counts.get(o.n) ? counts.get(o.n) + '×' : '', run: () => ins(bridgeAction(o.n)) });
  const fnItem = f => ({ label: f.v, icon: 'fn', desc: 'Call function', hint: f.hint, run: () => ins({ callFunction: f.v, sid: newSid() }) });
  const sysItem = t => ({ label: t.label, icon: t.icon, desc: t.desc, run: () => ins(t.make()) });
  const root = { title: 'Action', items: [
    typeof openAcePicker === 'function' ? { label: 'Any Action (Pick Object → Action)…', icon: 'puzzle', desc: 'Every Construct action Unity understands, or a Unity op on an object', run: () => openAcePicker({ mode: 'act', ev, at }) } : null,
    { label: 'Most Used Here', icon: 'bolt', sub: () => ({ title: 'Most Used Here', items: OPS.filter(o => counts.has(o.n)).sort((a, b) => counts.get(b.n) - counts.get(a.n)).slice(0, 14).map(opItem) }) },
    ...OPGROUPS.map(g => ({ label: g, color: groupColor(g), sub: () => ({ title: g, items: OPS.filter(o => o.g === g).map(opItem) }) })),
    { label: 'Call Function', icon: 'fn', sub: () => ({ title: 'Call Function', items: SRC.funcs().map(fnItem) }) },
    { label: 'System', icon: 'var', sub: () => ({ title: 'System', items: ACTION_TEMPLATES.map(sysItem) }) },
  ].filter(Boolean) };
  const leaves = [...OPS.map(opItem), ...SRC.funcs().map(fnItem), ...ACTION_TEMPLATES.map(sysItem)];
  const stack = [root]; let active = 0, shown = [];
  const box = h('div', { class: 'pop u-add' });
  const q = h('input', { class: 'q', placeholder: 'Search', spellcheck: 'false' });
  const headEl = h('div', { class: 'u-addh' }); const list = h('div', { class: 'items' });
  box.append(q, headEl, list);
  const draw = () => {
    const f = q.value.trim().toLowerCase(); const lvl = stack[stack.length - 1];
    headEl.replaceChildren(...[stack.length > 1 && !f ? h('button', { class: 'u-tbtn', title: 'Back', onmousedown: e => e.preventDefault(), onclick: () => { stack.pop(); active = 0; draw(); } }, ic('left')) : null, f ? 'Search' : lvl.title].filter(Boolean));
    shown = f ? leaves.filter(it => (it.label + ' ' + (it.desc || '')).toLowerCase().includes(f)).sort((a, b) => (b.label.toLowerCase().startsWith(f) - a.label.toLowerCase().startsWith(f))).slice(0, 80) : lvl.items;
    active = Math.min(active, Math.max(0, shown.length - 1));
    list.replaceChildren(...shown.map((it, i) => h('button', { class: 'mi' + (i === active ? ' on' : ''), onmousedown: e => e.preventDefault(), onmousemove: () => { if (active !== i) { active = i; mark(); } }, onclick: () => pickIt(it) },
      it.color ? h('span', { class: 'u-sq', style: { background: it.color } }) : ic(it.icon || 'layers'),
      h('span', { class: 'mt' }, it.label, it.desc ? h('span', { class: 'md' }, it.desc) : null),
      it.hint ? h('span', { class: 'mh' }, it.hint) : null,
      it.sub ? h('span', { class: 'chev-r' }, ic('chev')) : null)));
    if (!shown.length) list.append(h('div', { class: 'u-empty' }, 'Nothing matches'));
  };
  const mark = () => [...list.children].forEach((b, i) => b.classList.toggle('on', i === active));
  const pickIt = it => { if (it.sub) { stack.push(it.sub()); active = 0; q.value = ''; draw(); q.focus(); } else { closePop(); it.run(); } };
  q.addEventListener('input', () => { active = 0; draw(); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { active = Math.min(shown.length - 1, active + 1); mark(); list.children[active]?.scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); mark(); list.children[active]?.scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
    else if (e.key === 'Enter' || (e.key === 'ArrowRight' && shown[active] && shown[active].sub)) { if (shown[active]) pickIt(shown[active]); e.preventDefault(); }
    else if ((e.key === 'ArrowLeft' || e.key === 'Backspace') && !q.value && stack.length > 1) { stack.pop(); active = 0; draw(); e.preventDefault(); }
    else if (e.key === 'Escape') closePop();
  });
  draw(); placePop(box, anchor); popEl = box; q.focus();
}
function inspDropZone(body) { // drop an op from Project → Op Reference onto the Inspector to add it
  body.addEventListener('dragover', e => { if (!S.dragOp) return; const t = inspTarget(); if (!t || t.kind !== 'event') return; e.preventDefault(); body.querySelector('.u-addc')?.classList.add('u-drop'); });
  body.addEventListener('dragleave', e => { if (!body.contains(e.relatedTarget)) body.querySelector('.u-addc')?.classList.remove('u-drop'); });
  body.addEventListener('drop', e => { if (!S.dragOp) return; const t = inspTarget(); const n = S.dragOp; S.dragOp = null; if (!t || t.kind !== 'event') return; e.preventDefault(); insertAction(t.obj, bridgeAction(n)); toast(`Added ${n}`, { icon: 'plus' }); });
}

/* =========================================================================================
   bottom: Project + Console
   ========================================================================================= */
function showBottom(t) { U.btab = t; U.hide.bottom = false; if (S.umax && S.umax !== 'bottom') S.umax = null; saveU(); applyU(); renderBottom(); }
function renderBottom() {
  const p = $('#p-bottom'); if (!p) return;
  if (focusIn(p)) { S.botStale = true; return; }
  S.botStale = false;
  const probs = allProblems(); const ne = probs.filter(x => x.sev === 'error').length, nw = probs.length - ne;
  const tabs = h('div', { class: 'u-tabs', ondblclick: e => { if (e.target.closest('.u-tab')) toggleMax('bottom'); } },
    uTab('Project', 'folder', U.btab === 'project', () => showBottom('project')),
    uTab('Console', 'console', U.btab === 'console', () => showBottom('console'), probs.length ? h('span', { class: 'u-tbad' }, ne ? [ic('error'), ne] : null, nw ? [ic('alert'), nw] : null) : null),
    uTab('History', 'clock', U.btab === 'history', () => showBottom('history'), S.undo.length ? h('span', { class: 'u-tbad' }, S.undo.length) : null),
    h('span', { class: 'sp' }),
    h('button', { class: 'u-tbtn', title: U.hide.bottom ? 'Expand' : 'Collapse', onclick: () => togglePanel('bottom', !U.hide.bottom) }, ic('chev', U.hide.bottom ? 'rot180' : '')),
    h('button', { class: 'u-tbtn', title: 'Panel menu', onclick: e => panelMenu(e.currentTarget, 'bottom') }, ic('kebab')));
  const ch = tabs.querySelector('svg.rot180'); if (ch) ch.style.transform = 'rotate(180deg)';
  const body = h('div', { class: 'u-pbody' });
  p.replaceChildren(tabs, body);
  if (U.btab === 'console') renderConsole(body, probs); else if (U.btab === 'history') renderHistory(body); else renderProject(body);
}
function renderProject(body) {
  const P = S.proj;
  const folders = [['sheets', 'Event Sheets', P.sheets.length], ['types', 'Object Types', P.types.size], ['fams', 'Families', P.fams.size], ['ops', 'Op Reference', OPS.length]];
  const tree = h('div', { class: 'u-ptree' }, hRow({ depth: 0, label: 'Assets', icon: 'folder', fold: 'open', cls: 'root' }),
    ...folders.map(([id, label, n]) => { const r = hRow({ depth: 1, label, icon: id === 'ops' ? 'book' : 'folder', count: n, cls: U.pf === id ? 'u-on' : '' }); r.addEventListener('mousedown', () => { U.pf = id; saveU(); renderBottom(); }); return r; }));
  const list = h('div', { class: 'u-list', id: 'proj-list', tabindex: '0' });
  const cur = folders.find(f => f[0] === U.pf) || folders[0];
  const bar = h('div', { class: 'u-bar2' }, h('div', { class: 'u-crumb' }, 'Assets', ic('chev', 'rotm'), h('b', null, cur[1])), h('span', { class: 'sp' }),
    h('label', { class: 'u-search', style: { flex: '0 1 220px' } }, ic('search'), h('input', { placeholder: 'Search', value: S.pq, spellcheck: 'false', oninput: e => { S.pq = e.target.value; fillProject(list); } })));
  const rot = bar.querySelector('svg.rotm'); if (rot) rot.style.transform = 'rotate(-90deg)';
  body.append(h('div', { class: 'u-proj' }, tree, h('div', { class: 'u-pmain' }, bar, list)));
  fillProject(list);
}
function fillProject(list) {
  const P = S.proj; const q = S.pq.trim().toLowerCase(); const m = s => !q || s.toLowerCase().includes(q);
  list.innerHTML = '';
  const item = (o, asset, dbl) => {
    const r = hRow({ depth: 0, ...o }); r._asset = asset;
    if (S.asset && asset && S.asset.type === asset.type && S.asset.name === asset.name) r.classList.add('u-on');
    r.addEventListener('mousedown', () => { if (asset) selectAsset(asset); });
    if (dbl) r.addEventListener('dblclick', dbl);
    list.append(r); return r;
  };
  if (U.pf === 'sheets') for (const sh of P.sheets.filter(s => m(s.name))) {
    const pr = problemsFor(sh); const ne = pr.filter(p => p.sev === 'error').length;
    item({ label: sh.name + (isDirty(sh) ? '*' : ''), small: sh === S.cur ? 'open' : `${sh.data.events.length} events`, icon: 'sheet', color: sh === S.cur ? 'var(--u-focus)' : '', badge: ne ? 'error' : pr.length ? 'warn' : null, title: 'Double-click to open' }, { type: 'sheet', name: sh.name }, () => switchSheet(sh));
  }
  else if (U.pf === 'types') for (const [n, t] of [...P.types.entries()].filter(([n]) => m(n)).sort((a, b) => a[0].localeCompare(b[0]))) item({ label: n, small: shortPlugin(t['plugin-id']), icon: 'cube', color: 'var(--obj)' }, { type: 'type', name: n });
  else if (U.pf === 'fams') for (const [n, f] of [...P.fams.entries()].filter(([n]) => m(n))) item({ label: n, small: `${(f.members || []).length} members`, icon: 'layers', color: 'var(--obj)' }, { type: 'fam', name: n });
  else for (const g of OPGROUPS) {
    const ops = OPS.filter(o => o.g === g && (m(o.n) || (q && o.d.toLowerCase().includes(q)))); if (!ops.length) continue;
    list.append(h('div', { class: 'u-pgh' }, g));
    for (const o of ops) {
      const r = item({ label: o.n, small: S.ix.ops.get(o.n) ? `${S.ix.ops.get(o.n)}× here` : '', icon: 'layers', color: groupColor(g), title: o.d + '\n\nDrag onto an event in the Hierarchy or the Inspector to add it' }, { type: 'op', name: o.n });
      r.draggable = true;
      opDragSource(r, o.n);
      r.addEventListener('dragend', () => { clearDT(); $$('.u-addc.u-drop').forEach(x => x.classList.remove('u-drop')); });
    }
  }
  if (!list.children.length) list.append(h('div', { class: 'u-empty' }, 'Nothing here' + (q ? ' matches “' + S.pq + '”' : '')));
}
function selectAsset(a) {
  S.asset = a; renderInspector();
  $$('#proj-list .u-hrow').forEach(r => r.classList.toggle('u-on', !!(r._asset && r._asset.type === a.type && r._asset.name === a.name)));
}
function pingAsset(name) {
  if (!name) return;
  const root = name.split('/')[0];
  const kind = S.proj.fams.has(root) ? 'fams' : S.proj.types.has(root) ? 'types' : null;
  if (!kind) return toast(name[0] === '$' ? name + ' is picked at run time' : `“${name}” is not an object type or family`);
  U.pf = kind; S.pq = ''; showBottom('project');
  requestAnimationFrame(() => { const r = $$('#proj-list .u-hrow').find(x => x._asset && x._asset.name === root); if (r) { r.scrollIntoView({ block: 'nearest' }); r.classList.remove('u-flash'); void r.offsetWidth; r.classList.add('u-flash'); } });
}
function renderConsole(body, all) {
  const scoped = U.cscope === 'sheet' ? all.filter(p => p.sheet === S.cur) : all;
  const ne = scoped.filter(p => p.sev === 'error').length, nw = scoped.length - ne;
  const q = S.cq.trim().toLowerCase();
  const rows = scoped.filter(p => U.csev[p.sev === 'error' ? 'error' : 'warn'] && (!q || (p.msg + ' ' + p.sheet.name).toLowerCase().includes(q)));
  rows.sort((a, b) => (a.sev === 'error' ? 0 : 1) - (b.sev === 'error' ? 0 : 1));
  const flip = s => { U.csev[s] = !U.csev[s]; saveU(); renderBottom(); };
  const list = h('div', { class: 'u-list' });
  body.append(h('div', { class: 'u-bar2' },
    h('div', { class: 'u-seg' }, h('button', { class: 'u-btn sm' + (U.cscope === 'all' ? ' on' : ''), onclick: () => { U.cscope = 'all'; saveU(); renderBottom(); } }, 'All Sheets'), h('button', { class: 'u-btn sm' + (U.cscope === 'sheet' ? ' on' : ''), onclick: () => { U.cscope = 'sheet'; saveU(); renderBottom(); } }, 'This Sheet')),
    h('span', { class: 'sp' }),
    h('label', { class: 'u-search', style: { flex: '0 1 220px' } }, ic('search'), h('input', { placeholder: 'Filter', value: S.cq, spellcheck: 'false', oninput: e => { S.cq = e.target.value; const b = $('#p-bottom .u-pbody'); if (b) { b.innerHTML = ''; renderConsole(b, allProblems()); const i = b.querySelector('input'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } } })),
    h('button', { class: 'u-cnt error' + (U.csev.error ? ' on' : ''), title: 'Show errors', onclick: () => flip('error') }, ic('error'), ne),
    h('button', { class: 'u-cnt warn' + (U.csev.warn ? ' on' : ''), title: 'Show warnings', onclick: () => flip('warn') }, ic('alert'), nw)), list);
  if (!rows.length) { list.append(h('div', { class: 'u-empty' }, scoped.length ? 'Everything is filtered out.' : 'No problems: every variable, function, op and target checks out.')); return; }
  for (const p of rows.slice(0, 400)) list.append(h('div', { class: 'u-crow ' + (p.sev === 'error' ? 'error' : 'warn'), title: 'Click to select it', onclick: () => jumpTo(p.sheet, p.obj) }, ic(p.sev === 'error' ? 'error' : 'alert'), h('div', null, p.msg, h('small', null, `${p.sheet.name}  ›  ${evSummary(p.ev).slice(0, 80)}`)), typeof qfBtn === 'function' ? qfBtn(p) : null));
}

/* =========================================================================================
   status bar
   ========================================================================================= */
function setStatus(msg, o = {}) {
  const st = $('#ustatus'); if (!st || !S.proj) return;
  if (msg !== undefined) S.ustat = { msg, err: !!o.err };
  const dirty = dirtyFiles().length;
  st.replaceChildren(
    S.ustat ? h('span', { class: 'u-smsg' + (S.ustat.err ? ' err' : '') }, ic(S.ustat.err ? 'error' : 'info'), S.ustat.msg) : h('span', { class: 'u-smsg' }, 'Ready'),
    h('span', { class: 'sp' }),
    h('button', { class: 'u-sfmt', title: 'Project: save as, open, close', onclick: e => projectMenu(e.currentTarget) }, ic(S.proj.src.kind === 'file' || S.proj.src.kind === 'upload' ? 'zip' : 'folder'), `${fmtLabel(S.proj)} · ${srcName(S.proj)}`, S.proj.mode === 'fs' ? null : h('span', { class: 'u-ro' }, 'read-only')),
    h('span', { class: dirty ? 'u-dirty' : 'u-clean' }, ic(dirty ? 'dot' : 'check'), saveState()));
}
function uDirtyMarks() { // cheap refresh while typing
  const t = $('#utool .u-title'); if (t) t.textContent = `${S.proj.name}  —  ${S.cur.name}${isDirty(S.cur) ? '*' : ''}`;
  renderSheetTabs(); setTitle();
  const r = $('#hier-list .u-hrow.root .u-hl'); if (r) r.textContent = S.cur.name + (isDirty(S.cur) ? '*' : '');
  if (U.btab === 'project' && U.pf === 'sheets') renderBottom();
  setStatus();
}

/* =========================================================================================
   keys + hover tracking (⇧Space maximises the panel under the mouse)
   ========================================================================================= */
document.addEventListener('mouseover', e => { const p = e.target.closest && e.target.closest('.u-panel'); if (p) S.hoverPanel = p.dataset.p; });
document.addEventListener('keydown', e => {
  if (!S.proj || S.layout !== 'unity') return;
  const inField = e.target.closest && e.target.closest('input,textarea,[contenteditable]');
  if (inField || $('#pal') || $('#modal')) return;
  if (e.key === ' ' && e.shiftKey) { e.preventDefault(); toggleMax(S.hoverPanel || 'scene'); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.key === 'f' || e.key === 'F') && S.sel) { e.preventDefault(); frameSel(); }
  else if (e.key === 'F2') { e.preventDefault(); renameSel(); }
});
