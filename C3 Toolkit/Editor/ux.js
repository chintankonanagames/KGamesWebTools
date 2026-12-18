/* =========================================================================================
   Everyday comforts: window title, text size, event numbers, the "where am I" bar, sheet tabs,
   scroll memory per sheet, F8 through problems, copy an event as text, preferences, project menus.
   ========================================================================================= */
ICONS.gear = '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>';
ICONS.textsize = '<path d="M4 18L9 6l5 12M5.8 14h6.4M15 18l3-7 3 7M15.9 16h4.2"/>';
ICONS.hashtag = '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>';
ICONS.dot = '<circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none"/>';
ICONS.clipboard = '<rect x="7" y="4" width="10" height="4" rx="1"/><path d="M7 6H5v15h14V6h-2"/>';

const PREF = Object.assign({ sz: 1, evnum: true, quiet: true }, JSON.parse(localStorage.getItem('c3s.prefs') || '{}'));
const savePrefs = () => localStorage.setItem('c3s.prefs', JSON.stringify(PREF));
function applyPrefs() {
  const r = document.documentElement;
  r.style.setProperty('--sz', PREF.sz);
  r.classList.toggle('no-evnum', !PREF.evnum);
  r.classList.toggle('quiet-adds', !!PREF.quiet);
}
applyPrefs();

/* ---------- window title: ● when there is something to save ---------- */
function setTitle() {
  if (!S.proj) { document.title = 'C3 Studio'; return; }
  const n = dirtyFiles().length;
  document.title = `${n ? '● ' : ''}${S.cur.name} — ${S.proj.name} · C3 Studio`;
}

/* ---------- text size (⌘= / ⌘- / ⌘0) ---------- */
function setTextSize(v) {
  PREF.sz = Math.round(Math.min(1.6, Math.max(.7, v)) * 100) / 100; savePrefs(); applyPrefs();
  toast(`Text size ${Math.round(PREF.sz * 100)}%`, { icon: 'textsize' });
}

/* ---------- event numbers, like Construct's left column ---------- */
function numberEvents(events) {
  const m = new Map(); let n = 0;
  walkEvents(events, ev => { if (ev.eventType === 'block' || ev.eventType === 'function-block') m.set(ev, ++n); });
  S.evNum = m; return m;
}
const evNumEl = ev => { const n = S.evNum && S.evNum.get(ev); return n ? h('span', { class: 'evn', title: `Event ${n}` }, n) : null; };

/* ---------- the "where am I" bar: the blocks around the top of the view ---------- */
let ctxRaf = 0;
function ctxBar() {
  const sc = $('#scroller'); if (!sc) return null;
  let bar = sc.querySelector(':scope > .ctxbar');
  if (!bar) { bar = h('div', { class: 'ctxbar' }, h('div', { class: 'ctxin' })); sc.prepend(bar); sc.addEventListener('scroll', () => { cancelAnimationFrame(ctxRaf); ctxRaf = requestAnimationFrame(ctxUpdate); }, { passive: true }); }
  return bar;
}
function ctxUpdate() {
  const sc = $('#scroller'); const bar = ctxBar(); if (!sc || !bar) return;
  const r = sc.getBoundingClientRect(); const probeY = r.top + 6;
  const chain = [];
  for (const sec of sc.querySelectorAll('#sheet .sec')) {
    const b = sec.getBoundingClientRect();
    if (b.top < probeY && b.bottom > probeY + 30) { const head = sec._head && sec._head.getBoundingClientRect(); if (head && head.bottom < probeY + 4) chain.push(sec); }
  }
  const inner = bar.firstChild; inner.innerHTML = '';
  bar.classList.toggle('on', chain.length > 0);
  chain.forEach((sec, i) => {
    const ev = sec._ref.obj; const isFn = ev.eventType === 'function-block';
    const k = isFn ? 'fn' : isElse(ev) ? 'else' : !(ev.conditions || []).length ? 'tick' : isTrigger(ev.conditions[0]) ? 'when' : 'if';
    if (i) inner.append(h('span', { class: 'ctxsep' }, '›'));
    inner.append(h('button', { class: 'ctxc k-' + k, title: 'Scroll to this block', onclick: () => { sec.scrollIntoView({ block: 'start', behavior: 'smooth' }); select(sec._ref); } },
      h('i', null, isFn ? 'ƒ' : k === 'when' ? 'WHEN' : k === 'else' ? 'ELSE' : k === 'tick' ? '∞' : 'IF'),
      (isFn ? ev.functionName : evSummary(ev).replace(/^else (if )?/, '')).slice(0, 60)));
  });
}

/* ---------- sheet tabs (Unity layout): the sheets you have open, like scene tabs ---------- */
function tabsFor() {
  if (!S.proj) return [];
  if (!S.tabs || S.tabsFor !== S.proj.name) { S.tabsFor = S.proj.name; try { S.tabs = JSON.parse(localStorage.getItem('c3s.tabs.' + S.proj.name) || '[]'); } catch { S.tabs = []; } }
  S.tabs = S.tabs.filter(n => sheetByName(n));
  if (S.cur && !S.tabs.includes(S.cur.name)) S.tabs.push(S.cur.name);
  return S.tabs;
}
const saveTabs = () => localStorage.setItem('c3s.tabs.' + S.proj.name, JSON.stringify(S.tabs));
function closeTab(name) {
  const t = tabsFor(); const i = t.indexOf(name); if (i < 0 || t.length === 1) return;
  t.splice(i, 1); saveTabs();
  if (S.cur.name === name) switchSheet(sheetByName(t[Math.min(i, t.length - 1)])); else renderSheetTabs();
}
function renderSheetTabs() {
  const box = $('#sheet-tabs'); if (!box || !S.proj) return;
  const t = tabsFor(); saveTabs(); box.innerHTML = '';
  for (const n of t) {
    const sh = sheetByName(n); const on = sh === S.cur; const d = isDirty(sh);
    const errs = problemsFor(sh).filter(p => p.sev === 'error').length;
    const tab = h('div', { class: 'u-stab' + (on ? ' on' : ''), title: `${n}${d ? ' · unsaved changes' : ''}${errs ? ` · ${errs} error${errs > 1 ? 's' : ''}` : ''}`, draggable: 'true',
      onclick: e => { if (!e.target.closest('.u-stx') && !on) switchSheet(sh); }, onauxclick: e => { if (e.button === 1) { e.preventDefault(); closeTab(n); } } },
      ic('hash'), h('span', { class: 'nm' }, n), errs ? h('span', { class: 'u-ste' }, errs) : null,
      h('button', { class: 'u-stx' + (d ? ' dirty' : ''), title: t.length > 1 ? 'Close tab (middle-click)' : '', onclick: () => closeTab(n) }, h('i'), ic('x')));
    tab.addEventListener('dragstart', e => { e.dataTransfer.setData('text/c3tab', n); e.dataTransfer.effectAllowed = 'move'; });
    tab.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('text/c3tab')) { e.preventDefault(); e.stopPropagation(); } });
    tab.addEventListener('drop', e => { const from = e.dataTransfer.getData('text/c3tab'); if (!from || from === n) return; e.preventDefault(); e.stopPropagation(); const tt = tabsFor(); tt.splice(tt.indexOf(from), 1); tt.splice(tt.indexOf(n) + (e.offsetX > tab.offsetWidth / 2 ? 1 : 0), 0, from); saveTabs(); renderSheetTabs(); });
    box.append(tab);
  }
  box.append(h('button', { class: 'u-stadd', title: 'Open a sheet in a new tab', onclick: e => menu(e.currentTarget, S.proj.sheets.map(sh => ({ label: sh.name, icon: tabsFor().includes(sh.name) ? 'check' : 'sheet', desc: `${sh.data.events.length} events${isDirty(sh) ? ' · unsaved' : ''}`, onClick: () => switchSheet(sh) })), { search: 'Open a sheet…', width: 280 }) }, ic('plus')));
  const on = box.querySelector('.u-stab.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function stepSheet(d) { // ⇧⌘[ / ⇧⌘]: previous / next tab (Studio: previous / next sheet)
  const list = S.layout === 'unity' ? tabsFor().map(sheetByName) : S.proj.sheets;
  const i = list.indexOf(S.cur); const sh = list[(i + d + list.length) % list.length]; if (sh && sh !== S.cur) switchSheet(sh);
}

/* ---------- F8 / ⇧F8: walk through every problem in the project ---------- */
function nextProblem(d) {
  const ps = allProblems(); if (!ps.length) return toast('No problems — all clear', { icon: 'check' });
  ps.sort((a, b) => S.proj.sheets.indexOf(a.sheet) - S.proj.sheets.indexOf(b.sheet));
  S.probI = ((S.probI ?? -1) + d + ps.length) % ps.length;
  const p = ps[S.probI]; jumpTo(p.sheet, p.obj);
  toast(`${S.probI + 1} / ${ps.length} · ${p.msg}`, { err: p.sev === 'error', icon: 'alert' });
}

/* ---------- copy an event as plain text (for chat, docs, reviews) ---------- */
function evText(ev, ind = '') {
  const out = []; const I = ind + '    ';
  if (ev.eventType === 'comment') return ind + '// ' + (ev.text || '').replace(/\n/g, '\n' + ind + '// ');
  if (ev.eventType === 'variable') return `${ind}var ${ev.name} = ${ev.initialValue}${ev.comment ? '   // ' + ev.comment : ''}`;
  if (ev.eventType === 'function-block') out.push(`${ind}function ${ev.functionName}()`);
  const cs = (ev.conditions || []).filter(c => c.id !== 'else');
  if (isElse(ev)) out.push(ind + (cs.length ? 'else if ' + cs.map(condText).join(' and ') : 'else'));
  else if (ev.eventType === 'block') out.push(ind + (cs.length ? (isTrigger(cs[0]) ? 'when ' : 'if ') + cs.map(condText).join(ev.isOrBlock ? ' or ' : ' and ') : 'every tick'));
  if (ev.disabled) out[out.length - 1] += '   // disabled';
  for (const a of ev.actions || []) {
    let t = actText(a);
    if (isBridge(a)) { const pm = c3Unlit((a.parameters || [])[2]); if (pm) t += ' ' + pm; if (a.parameters[3] === true) t += '   // once'; }
    out.push(I + t + (a.disabled ? '   // disabled' : ''));
  }
  for (const c of ev.children || []) out.push(evText(c, I));
  return out.join('\n');
}
async function copyText(ref) {
  const o = ref && ref.obj; if (!o) return;
  const text = ref.kind === 'action' ? (isBridge(o) ? actText(o) + ' ' + (c3Unlit(o.parameters[2]) || '') : actText(o)) : evText(o);
  try { await navigator.clipboard.writeText(text); toast('Copied as text', { icon: 'clipboard' }); } catch { toast('The browser did not allow copying', { err: true }); }
}

/* ---------- preferences (⌘,) ---------- */
function prefsBox() {
  let m; const close = () => { m.remove(); if (S.proj) renderApp(); };
  const row = (label, sub, ctl) => h('div', { class: 'prefrow' }, h('div', null, h('b', null, label), sub ? h('small', null, sub) : null), ctl);
  const seg = (opts, cur, set) => h('div', { class: 'prefseg' }, ...opts.map(([v, l]) => h('button', { class: cur() === v ? 'on' : '', onclick: e => { set(v); [...e.currentTarget.parentElement.children].forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, l)));
  const sw = (get, set) => { const b = h('button', { class: 'prefsw' + (get() ? ' on' : ''), role: 'switch', onclick: () => { set(!get()); b.classList.toggle('on', get()); } }, h('i')); return b; };
  const szOut = h('span', { class: 'prefval' }, Math.round(PREF.sz * 100) + '%');
  const sz = h('input', { type: 'range', min: '70', max: '160', step: '5', value: String(Math.round(PREF.sz * 100)), oninput: e => { PREF.sz = +e.target.value / 100; savePrefs(); applyPrefs(); szOut.textContent = e.target.value + '%'; } });
  const theme = localStorage.getItem('c3s.theme') ? document.documentElement.dataset.theme : 'system';
  m = h('div', { id: 'modal', onclick: e => { if (e.target === m) close(); } },
    h('div', { class: 'mbox prefbox' },
      h('h3', null, ic('gear'), 'Preferences'),
      row('Theme', null, seg([['light', 'Light'], ['dark', 'Dark'], ['system', 'System']], () => theme, v => {
        if (v === 'system') { localStorage.removeItem('c3s.theme'); document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
        else { localStorage.setItem('c3s.theme', v); document.documentElement.dataset.theme = v; } })),
      row('Layout', 'Unity: Hierarchy · Inspector · Project. Studio: readable blocks with a guide.', seg([['unity', 'Unity'], ['studio', 'Studio']], () => S.layout, v => { S.layout = v; localStorage.setItem('c3s.layout', v); document.documentElement.dataset.skin = v === 'unity' ? 'unity' : ''; })),
      row('Text size', `Event sheet text. ${MOD}= / ${MOD}− / ${MOD}0 change it anywhere.`, h('div', { class: 'prefsz' }, sz, szOut)),
      row('Event numbers', 'Number every event like Construct does, so you can say “event 42”.', sw(() => PREF.evnum, v => { PREF.evnum = v; savePrefs(); applyPrefs(); })),
      row('Quiet “Add action” buttons', 'Show them when you point at an event, instead of under every one.', sw(() => PREF.quiet, v => { PREF.quiet = v; savePrefs(); applyPrefs(); })),
      ...(typeof visPrefRows === 'function' ? visPrefRows(row, seg, sw) : []),
      row('Back up unsaved edits', 'Kept in this browser until you save, and offered back if the tab closes.', sw(() => localStorage.getItem('c3s.backup') !== 'off', v => { if (v) localStorage.removeItem('c3s.backup'); else { localStorage.setItem('c3s.backup', 'off'); clearBackup(); } })),
      h('div', { class: 'row', style: { marginTop: '16px', justifyContent: 'flex-end' } }, h('button', { class: 'btn3d sm', onclick: close }, 'Done'))));
  m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.body.append(m); m.querySelector('.btn3d').focus();
}

/* ---------- the project menu (Studio: click the project name) ---------- */
function projectMenu(anchor) {
  const P = S.proj; const n = dirtyFiles().length;
  menu(anchor, [
    { label: n ? `Save ${n} change${n > 1 ? 's' : ''}` : 'Save', icon: 'save', hint: MOD + 'S', desc: P.mode === 'fs' ? `Into ${srcName(P)}` : 'Read-only: asks where', onClick: save },
    { label: 'Save As…', icon: 'download', hint: '⇧' + MOD + 'S', desc: 'A project folder, a .c3p or a .zip', onClick: () => saveAsDialog(false) },
    n ? { label: 'Review changes…', icon: 'diff', hint: '⌥' + MOD + 'S', desc: 'A readable diff before you save', onClick: () => openHub('changes') } : null,
    { label: 'Project overview', icon: 'dashboard', hint: '⌥' + MOD + 'O', onClick: () => openHub('overview') },
    typeof openInsertObject === 'function' ? { label: 'Insert new object…', icon: 'plus', desc: 'Any plugin, like Construct', onClick: () => openInsertObject() } : null,
    typeof createEventAt === 'function' ? { label: 'Add event…', icon: 'puzzle', desc: 'Pick the object, then the condition', onClick: () => createEventAt() } : null,
    { label: 'What’s new', icon: 'sparkle', onClick: () => whatsNew() },
    'sep',
    { label: 'Open .c3p or .zip…', icon: 'zip', hint: MOD + 'O', onClick: pickFile },
    { label: 'Open project folder…', icon: 'folder', onClick: pickFolder },
    { label: 'Project Dashboard', icon: 'dashboard', desc: typeof WS !== 'undefined' && WS.root ? 'LIVE and MODIFIED in ' + WS.root.name : 'Choose your LIVE / MODIFIED folder', onClick: () => wsShowDashboard() },
    ...recentItems().filter(r => r.label !== P.name),
    'sep',
    ['dir', 'file'].includes(P.src.kind) ? { label: 'Reload from disk', icon: 'refresh', onClick: reloadFromDisk } : null,
    { label: 'Preferences…', icon: 'gear', hint: MOD + ',', onClick: prefsBox },
    { label: 'Close project', icon: 'home', onClick: closeProject },
  ].filter(Boolean), { width: 320 });
}
const saveState = () => { const n = dirtyFiles().length; const P = S.proj; return n ? `${n} unsaved file${n > 1 ? 's' : ''}` : P.savedAt ? `Saved ${ago(P.savedAt)}` : 'All saved'; };

/* ---------- keys ---------- */
document.addEventListener('keydown', e => {
  const mod = e.metaKey || e.ctrlKey; const k = e.key.toLowerCase();
  if ($('#lv') || $('#pal')) return;
  if (mod && k === 'o' && !e.shiftKey) { e.preventDefault(); pickFile(); return; }
  if (!S.proj || $('#modal')) return;
  const inField = e.target.closest && e.target.closest('input,textarea,[contenteditable]');
  if (mod && e.shiftKey && k === 's') { e.preventDefault(); e.stopImmediatePropagation(); saveAsDialog(false); return; }
  if (mod && (e.key === '=' || e.key === '+')) { e.preventDefault(); setTextSize(PREF.sz + .1); return; }
  if (mod && e.key === '-') { e.preventDefault(); setTextSize(PREF.sz - .1); return; }
  if (mod && e.key === '0') { e.preventDefault(); setTextSize(1); return; }
  if (mod && e.key === ',') { e.preventDefault(); prefsBox(); return; }
  if (e.key === 'F8') { e.preventDefault(); nextProblem(e.shiftKey ? -1 : 1); return; }
  if (mod && e.shiftKey && (e.key === '[' || e.key === '{' || e.code === 'BracketLeft')) { e.preventDefault(); e.stopImmediatePropagation(); stepSheet(-1); return; }
  if (mod && e.shiftKey && (e.key === ']' || e.key === '}' || e.code === 'BracketRight')) { e.preventDefault(); e.stopImmediatePropagation(); stepSheet(1); return; }
  if (inField) return;
  if (e.key === '?' && !mod) { e.preventDefault(); shortcutsBox(); }
}, true);
