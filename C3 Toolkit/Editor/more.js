/* =========================================================================================
   Things Construct doesn't have: a change gutter and a readable diff before you save, bookmarks,
   a scrollbar map, fold to level, quick fixes, snippets that travel between projects,
   a duplicate-code finder, a project overview, TODOs, and export as Markdown.
   ========================================================================================= */
ICONS.bookmark = '<path d="M6 3h12v18l-6-4.5L6 21z"/>';
ICONS.bulb = '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3z"/>';
ICONS.diff = '<path d="M7 3v10M2 8h10M14 18h8"/><rect x="3" y="16" width="8" height="5" rx="1"/><rect x="13" y="3" width="8" height="10" rx="1"/>';
ICONS.snippet = '<path d="M8 4H7a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h1M16 4h1a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-1"/>';
ICONS.dashboard = '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>';
ICONS.markdown = '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 15V9l3 3 3-3v6M17 9v6M14.5 12.5L17 15l2.5-2.5"/>';
ICONS.todo = '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12l2.5 2.5 4.5-5"/>';
ICONS.twins = '<rect x="3" y="3" width="11" height="11" rx="2"/><rect x="10" y="10" width="11" height="11" rx="2"/>';
ICONS.fold = '<path d="M4 6h16M8 12h12M12 18h8"/>';

const IDENT_OK = s => /^[A-Za-z_][A-Za-z0-9_]*$/.test(s);
const noSid = o => JSON.stringify(o, (k, v) => k === 'sid' ? undefined : v);
function findBySid(sh, sid) { let f = null; walkEvents(sh.data.events, ev => { if (!f && ev.sid === sid) f = ev; }); return f; }
function lev(a, b) { // edit distance, for "did you mean"
  a = a.toLowerCase(); b = b.toLowerCase(); if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length];
}
const closest = (name, list, n = 3) => list.map(x => [x, lev(name, x)]).filter(([x, d]) => x !== name && d <= Math.max(2, Math.round(name.length / 4))).sort((p, q) => p[1] - q[1]).slice(0, n).map(p => p[0]);

/* =========================================================================================
   what changed since the last save: per event, per action
   ========================================================================================= */
const headJson = ev => JSON.stringify(ev, (k, v) => k === 'children' || k === 'actions' ? undefined : v);
function baseIndex(sh) { // the saved file, indexed by sid (parsed once per save)
  if (sh._bKey === sh.base) return sh._bIx;
  let d; try { d = JSON.parse(sh.base); } catch { d = { events: [] }; }
  const ix = { ev: new Map(), loose: new Set(), sids: new Set(), data: d };
  walkEvents(d.events, ev => {
    if (ev.sid == null) { ix.loose.add(JSON.stringify(ev)); return; }
    const acts = new Map(), aloose = new Set();
    for (const a of ev.actions || []) a.sid != null ? acts.set(a.sid, JSON.stringify(a)) : aloose.add(JSON.stringify(a));
    ix.ev.set(ev.sid, { head: headJson(ev), acts, aloose }); ix.sids.add(ev.sid);
  });
  sh._bKey = sh.base; sh._bIx = ix; return ix;
}
function changesOf(sh) { // Map(object → 'add' | 'mod' | 'del'), plus how many events went away
  const m = new Map(); if (!isDirty(sh)) return { m, gone: 0 };
  const b = baseIndex(sh); const seen = new Set();
  walkEvents(sh.data.events, ev => {
    if (ev.sid == null) { if (!b.loose.has(JSON.stringify(ev))) m.set(ev, 'add'); return; }
    seen.add(ev.sid); const o = b.ev.get(ev.sid);
    if (!o) { m.set(ev, 'add'); for (const a of ev.actions || []) m.set(a, 'add'); return; }
    if (o.head !== headJson(ev)) m.set(ev, 'mod');
    const here = new Set();
    for (const a of ev.actions || []) {
      if (a.sid == null) { if (!o.aloose.has(JSON.stringify(a))) m.set(a, 'add'); continue; }
      here.add(a.sid); const was = o.acts.get(a.sid);
      if (was === undefined) m.set(a, 'add'); else if (was !== JSON.stringify(a)) m.set(a, 'mod');
    }
    if ([...o.acts.keys()].some(s => !here.has(s)) && !m.has(ev)) m.set(ev, 'del');
  });
  let gone = 0; for (const s of b.sids) if (!seen.has(s)) gone++;
  return { m, gone };
}

/* marks on the sheet: change bars, bookmarks, quick-fix bulbs — redrawn after every render */
let marksT = 0;
function refreshMarks() { clearTimeout(marksT); marksT = setTimeout(drawMarks, 60); }
function drawMarks() {
  if (!S.proj || !S.cur || !$('#sheet')) return;
  $$('#sheet .chg-add,#sheet .chg-mod,#sheet .chg-del,#sheet .bm').forEach(x => x.classList.remove('chg-add', 'chg-mod', 'chg-del', 'bm'));
  $$('#sheet .qfb').forEach(x => x.remove());
  const { m } = changesOf(S.cur); S.chgEls = [];
  for (const [o, k] of m) {
    let el = S.elMap.get(o); if (!el) continue;
    if (el.classList.contains('sec')) el = el._head || el;
    el.classList.add('chg-' + k); S.chgEls.push([el, k]);
  }
  for (const b of liveBms()) if (b.sh === S.cur) { const el = S.elMap.get(b.ev); if (el && el._head) el._head.classList.add('bm'); }
  for (const p of problemsFor(S.cur)) {
    const fx = quickFixes(p); if (!fx.length) continue;
    let el = S.elMap.get(p.obj) || S.elMap.get(p.ev); if (!el) continue;
    const at = el.querySelector(':scope > .ac') || el.querySelector(':scope > .head .lines .ct') || el.querySelector('.ct') || el;
    if (at.querySelector(':scope > .qfb')) continue;
    at.append(h('button', { class: 'qfb', title: 'Quick fix: ' + p.msg, onmousedown: e => e.stopPropagation(), onclick: e => { e.stopPropagation(); fixMenu(e.currentTarget, p); } }, ic('bulb')));
  }
  drawMap();
}

/* =========================================================================================
   scrollbar map: errors, warnings, changes, bookmarks, functions — click to jump
   ========================================================================================= */
function drawMap() {
  const sc = $('#scroller'); if (!sc || !S.proj) return;
  const host = sc.parentElement; let map = host.querySelector(':scope > .ovmap');
  if (!map) {
    map = h('div', { class: 'ovmap', title: 'Click to scroll there' }, h('div', { class: 'ovview' }), h('div', { class: 'ovmarks' }));
    map.addEventListener('mousedown', e => { if (e.target.closest('.ovm')) return; const r = map.getBoundingClientRect(); sc.scrollTo({ top: (e.clientY - r.top) / r.height * sc.scrollHeight - sc.clientHeight / 2, behavior: 'smooth' }); });
    host.append(map); sc.addEventListener('scroll', () => ovView(sc, map), { passive: true });
  }
  map.style.top = sc.offsetTop + 'px'; map.style.height = sc.clientHeight + 'px'; map.style.right = (sc.offsetWidth - sc.clientWidth) + 'px';
  const marks = map.querySelector('.ovmarks'); marks.innerHTML = '';
  const H = sc.scrollHeight, top0 = sc.getBoundingClientRect().top - sc.scrollTop;
  if (H <= sc.clientHeight + 4) { map.classList.add('short'); } else map.classList.remove('short');
  const put = (el, cls, title, go) => {
    if (!el || !el.isConnected) return; const r = el.getBoundingClientRect(); if (!r.height) return;
    const y = (r.top - top0) / H * 100, hh = Math.max(.35, r.height / H * 100);
    marks.append(h('div', { class: 'ovm ' + cls, title, style: { top: y + '%', height: cls === 'fn' ? '2px' : `max(3px, ${hh}%)` }, onclick: go || (() => el.scrollIntoView({ block: 'center', behavior: 'smooth' })) }));
  };
  for (const sec of $$('#sheet .sec.k-fn')) put(sec._head, 'fn', 'ƒ ' + sec._ref.obj.functionName);
  for (const [el, k] of S.chgEls || []) put(el, 'c-' + k, k === 'add' ? 'Added' : k === 'del' ? 'Something removed here' : 'Changed');
  for (const el of $$('#sheet .head.bm')) put(el, 'bmk', 'Bookmark');
  for (const p of problemsFor(S.cur)) put(S.elMap.get(p.obj) || S.elMap.get(p.ev), p.sev === 'error' ? 'err' : 'warn', p.msg, () => jumpTo(p.sheet, p.obj));
  ovView(sc, map);
}
function ovView(sc, map) { const v = map.querySelector('.ovview'); const H = sc.scrollHeight || 1; v.style.top = sc.scrollTop / H * 100 + '%'; v.style.height = sc.clientHeight / H * 100 + '%'; }
addEventListener('resize', () => S.proj && refreshMarks());

/* =========================================================================================
   bookmarks (per project, kept in this browser): ⌥⌘K toggle · ⌥⌘L next · ⌥⌘J previous
   ========================================================================================= */
function bms() {
  if (S._bmFor !== S.proj.name) { S._bmFor = S.proj.name; try { S.bm = JSON.parse(localStorage.getItem('c3s.bm.' + S.proj.name) || '[]'); } catch { S.bm = []; } }
  return S.bm;
}
const saveBm = () => localStorage.setItem('c3s.bm.' + S.proj.name, JSON.stringify(S.bm));
function liveBms() {
  if (!S.proj) return [];
  const order = new Map(); let n = 0;
  S.proj.sheets.forEach(sh => walkEvents(sh.data.events, ev => order.set(ev, n++)));
  return bms().map(b => { const sh = sheetByName(b.sheet); const ev = sh && findBySid(sh, b.sid); return ev ? { ...b, sh, ev, k: order.get(ev) } : null; }).filter(Boolean).sort((a, b) => a.k - b.k);
}
function toggleBookmark(ref = S.sel) {
  const ev = ref && (ref.kind === 'event' ? ref.obj : ref.ev);
  if (!ev || ev.sid == null || ev.eventType === 'variable') return toast('Select an event or function to bookmark it');
  const list = bms(); const i = list.findIndex(b => b.sheet === S.cur.name && b.sid === ev.sid);
  if (i >= 0) { list.splice(i, 1); toast('Bookmark removed', { icon: 'bookmark' }); }
  else { list.push({ sheet: S.cur.name, sid: ev.sid, label: (ev.eventType === 'function-block' ? 'ƒ ' + ev.functionName : evSummary(ev)).slice(0, 90), t: Date.now() }); toast(`Bookmarked · ⌥${MOD}L jumps to the next one`, { icon: 'bookmark' }); }
  saveBm(); refreshMarks(); if ($('#hub')) hubRender();
}
function stepBookmark(d) {
  const L = liveBms(); if (!L.length) return toast(`No bookmarks yet — select an event and press ⌥${MOD}K`, { icon: 'bookmark' });
  let i = L.findIndex(b => b.sh === S.cur && S.sel && (S.sel.obj === b.ev));
  i = i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length;
  const b = L[i]; jumpTo(b.sh, b.ev); toast(`Bookmark ${i + 1} / ${L.length} · ${b.label}`, { icon: 'bookmark' });
}

/* ---------- fold to level: ⌥⌘1 / 2 / 3, ⌥⌘0 unfolds everything ---------- */
function foldTo(n) {
  const walk = (arr, d) => { for (const ev of arr) {
    if ((ev.eventType === 'block' || ev.eventType === 'function-block') && ((ev.actions || []).length || (ev.children || []).length)) {
      if (ev.sid == null) continue; if (n && d >= n - 1) S.collapsed.add(ev.sid); else S.collapsed.delete(ev.sid);
    }
    if (ev.children) walk(ev.children, d + 1);
  } };
  walk(S.cur.data.events, 0); saveCollapsed(); renderSheet();
  toast(n ? `Folded to level ${n}` : 'Unfolded everything', { icon: 'fold' });
}

/* =========================================================================================
   quick fixes: the light bulb next to a problem
   ========================================================================================= */
function fnTemplate(name, actions = []) {
  return { functionName: name, functionDescription: '', functionCategory: '', functionReturnType: 'none', functionCopyPicked: false, functionIsAsync: false, functionParameters: [],
    eventType: 'function-block', conditions: [], actions, sid: newSid(), children: [] };
}
function createFn(sh, name) {
  let fn; mutate(() => { fn = fnTemplate(name); sh.data.events.push(fn); }, { sheets: [...new Set([S.cur.name, sh.name])], label: `Created function ${name}` });
  jumpTo(sh, fn);
}
function createVar(sh, name) {
  let v; mutate(() => { const arr = sh.data.events; let i = 0; while (i < arr.length && arr[i].eventType === 'variable') i++; v = newVariable(name); arr.splice(i, 0, v); }, { sheets: [...new Set([S.cur.name, sh.name])], label: `Created variable ${name}` });
  jumpTo(sh, v);
}
function quickFixes(p) {
  const out = []; let m; const o = p.obj; const ms = { sheets: [...new Set([S.cur.name, p.sheet.name])] };
  if ((m = /^Calls “(.+)”, which doesn't exist$/.exec(p.msg))) {
    for (const n of closest(m[1], [...S.ix.funcs.keys()])) out.push({ label: `Call ${n} instead`, icon: 'fn', run: () => mutate(() => { o.callFunction = n; }, { ...ms, label: `Call ${n} instead of ${m[1]}` }) });
    out.push({ label: `Create function ${m[1]}`, icon: 'plus', desc: 'An empty function at the end of ' + p.sheet.name, run: () => createFn(p.sheet, m[1]) });
  } else if ((m = /^Unknown variable “(.+)”$/.exec(p.msg))) {
    for (const n of closest(m[1], [...S.ix.vars.keys()])) out.push({ label: `Use ${n} instead`, icon: 'right', run: () => mutate(() => { o.parameters.variable = n; }, { ...ms, label: `Use ${n} instead of ${m[1]}` }) });
    if (IDENT_OK(m[1])) out.push({ label: `Create variable ${m[1]}`, icon: 'plus', desc: 'A global number = 0 at the top of ' + p.sheet.name, run: () => createVar(p.sheet, m[1]) });
  } else if ((m = /^Another function is already called “(.+)”/.exec(p.msg))) {
    let i = 2; while (S.ix.funcs.has(m[1] + i)) i++;
    out.push({ label: `Rename this one to ${m[1] + i}`, icon: 'fn', run: () => mutate(() => { o.functionName = m[1] + i; }, { ...ms, label: `Renamed duplicate ${m[1]} → ${m[1] + i}` }) });
  } else if ((m = /^“(.+)” is not in the op reference/.exec(p.msg))) {
    for (const n of closest(m[1], OPS.map(x => x.n))) out.push({ label: `Change to ${n}`, icon: 'right', desc: (opInfo(n) || {}).d, run: () => mutate(() => { o.parameters[1] = c3Lit(n); }, { ...ms, label: `${m[1]} → ${n}` }) });
  } else if ((m = /^Target “(.+)” is not an object type or family/.exec(p.msg))) {
    for (const n of closest(m[1], [...S.proj.types.keys(), ...S.proj.fams.keys()])) out.push({ label: `Target ${n} instead`, icon: 'cube', run: () => mutate(() => { o.parameters[0] = c3Lit(n); }, { ...ms, label: `Target ${m[1]} → ${n}` }) });
  } else if (/params use bare values, so they are not valid JSON/.test(p.msg) && !ANIM_PAYLOAD.has(String(c3Unlit(o.parameters[1]) || '').toLowerCase())) {
    out.push({ label: 'Rewrite the params as strict JSON', icon: 'check', desc: 'Same values, quoted the way the converter needs', run: () => { if (ANIM_PAYLOAD.has(String(c3Unlit(o.parameters[1]) || '').toLowerCase())) return toast('Animator payloads stay as they are'); mutate(() => { o.parameters[2] = serBridgeParams(parseBridgeParams(o.parameters[2])); }, { ...ms, label: 'Params rewritten as strict JSON' }); } });
  }
  return out;
}
function fixMenu(anchor, p) {
  const fx = quickFixes(p); if (!fx.length) return toast('No automatic fix for this one');
  menu(anchor, [{ label: p.msg, icon: p.sev === 'error' ? 'error' : 'alert', desc: 'Pick a fix — ' + MOD + 'Z undoes it', onClick: () => jumpTo(p.sheet, p.obj) }, 'sep', ...fx.map(f => ({ label: f.label, icon: f.icon, desc: f.desc, onClick: f.run }))], { width: 360 });
}
const qfBtn = p => quickFixes(p).length ? h('span', { class: 'qfb inl', role: 'button', title: 'Quick fix', onclick: e => { e.stopPropagation(); fixMenu(e.currentTarget, p); } }, ic('bulb')) : null;

/* =========================================================================================
   snippets: save an event or action once, insert it anywhere, in any project
   ========================================================================================= */
const snippets = () => { try { return JSON.parse(localStorage.getItem('c3s.snippets') || '[]'); } catch { return []; } };
const saveSnippets = l => localStorage.setItem('c3s.snippets', JSON.stringify(l));
async function saveSnippet(ref = S.sel) {
  if (!ref || !ref.obj || !['event', 'action', 'comment', 'var'].includes(ref.kind)) return toast('Select an event or action first');
  const kind = ref.kind === 'action' ? 'action' : 'event'; const o = ref.obj;
  const guess = o.eventType === 'function-block' ? o.functionName : kind === 'action' ? actText(o).split(' on ')[0] : evSummary(o).slice(0, 40);
  const name = await promptBox('Save as snippet', 'Snippets stay in this browser and work in every project. Insert one from the right-click menu or ' + MOD + 'K → Insert snippet.', guess, 'Save');
  if (!name) return;
  const l = snippets().filter(s => s.name !== name);
  l.unshift({ name, kind, json: JSON.stringify(o), text: kind === 'action' ? evText({ eventType: 'block', conditions: [], actions: [o] }).split('\n').slice(1).join('\n').trim() : evText(o), t: Date.now(), from: S.proj.name });
  saveSnippets(l); toast(`Saved snippet “${name}”`, { icon: 'snippet' });
}
function insertSnippet(s, ref = S.sel) {
  if (s.kind === 'action' && !(ref && (ref.kind === 'action' || (ref.kind === 'event' && ref.obj.actions)))) return toast('Select an event or action to put this action into');
  const old = S.clip; S.clip = { kind: s.kind, json: s.json }; try { pasteAt(ref); } finally { S.clip = old; }
  toast(`Inserted “${s.name}”`, { icon: 'snippet' });
}
function snippetsMenu(anchor, ref = S.sel) {
  const l = snippets(); if (!l.length) return toast('No snippets yet — right-click an event or action → Save as snippet', { icon: 'snippet' });
  menu(anchor, l.map(s => ({ label: s.name, icon: s.kind === 'action' ? 'bolt' : 'snippet', desc: s.text.split('\n')[0].slice(0, 80), onClick: () => insertSnippet(s, ref) })), { search: 'Insert snippet…', width: 420 });
}

/* =========================================================================================
   duplicate code: the same list of actions in more than one event
   ========================================================================================= */
function findDuplicates() {
  const groups = new Map();
  for (const sh of S.proj.sheets) walkEvents(sh.data.events, (ev, arr) => {
    if (ev.eventType !== 'block' && ev.eventType !== 'function-block') return;
    const acts = (ev.actions || []).filter(a => a.type !== 'comment' && !a.disabled);
    if (acts.length < 2 || (acts.length === 1 && acts[0].callFunction)) return;
    const key = acts.map(noSid).join('\n');
    if (!groups.has(key)) groups.set(key, { acts: acts.length, items: [], fn: null });
    const g = groups.get(key);
    if (ev.eventType === 'function-block' && !g.fn) g.fn = { sh, ev }; else if (ev.eventType === 'block') g.items.push({ sh, ev, acts });
  });
  return [...groups.values()].filter(g => g.items.length >= 2 || (g.fn && g.items.length >= 1))
    .sort((a, b) => b.acts * b.items.length - a.acts * a.items.length);
}
function replaceWithCall(g, name) {
  for (const it of g.items) {
    const idx = it.ev.actions.indexOf(it.acts[0]);
    it.ev.actions = it.ev.actions.filter(a => !it.acts.includes(a));
    it.ev.actions.splice(Math.max(0, Math.min(idx, it.ev.actions.length)), 0, { callFunction: name, sid: newSid() });
  }
}
async function dedupe(g) {
  const sheets = [...new Set([S.cur.name, ...g.items.map(i => i.sh.name), g.fn ? g.fn.sh.name : null].filter(Boolean))];
  if (g.fn) {
    const n = g.fn.ev.functionName;
    mutate(() => replaceWithCall(g, n), { sheets, label: `${g.items.length} copies → call ${n}` });
    toast(`${g.items.length} event${g.items.length > 1 ? 's' : ''} now call ${n}`, { icon: 'check' }); return hubRender();
  }
  let i = 1; const base = 'Shared'; while (S.ix.funcs.has(base + i)) i++;
  const multi = new Set(g.items.map(x => x.sh.name)).size > 1;
  const name = await promptBox('Extract the copies into one function', `${g.items.length} events run the same ${g.acts} actions. They become one function in ${g.items[0].sh.name}, and each event calls it.` + (multi ? ' (The copies are in different sheets: Construct only runs functions from sheets the layout includes.)' : ''), base + i, 'Extract');
  if (!name) return;
  if (!IDENT_OK(name)) return toast('Use letters, digits and _ only', { err: true });
  if (S.ix.funcs.has(name)) return toast(`A function called “${name}” already exists`, { err: true });
  let fn; mutate(() => { fn = fnTemplate(name, g.items[0].acts.map(a => resid(JSON.parse(JSON.stringify(a))))); g.items[0].sh.data.events.push(fn); replaceWithCall(g, name); }, { sheets, label: `${g.items.length} copies → function ${name}` });
  toast(`Made ${name} and replaced ${g.items.length} copies`, { icon: 'check', celebrate: true }); hubRender();
}

/* =========================================================================================
   text views: whole-sheet pseudo-code with the event behind each line, Markdown export, diff
   ========================================================================================= */
function sheetLines(events) {
  const out = [];
  const walk = (arr, ind) => { for (const ev of arr) { evText({ ...ev, children: [] }, ind).split('\n').forEach(t => out.push({ t, ev })); if ((ev.children || []).length) walk(ev.children, ind + '    '); } };
  walk(events || [], ''); return out;
}
function mdExport(sheets) {
  const multi = sheets.length > 1; const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  let md = `# ${S.proj.name}${multi ? '' : ' — ' + sheets[0].name}\n\nEvent sheets as readable pseudo-code (exported by C3 Studio). \`when\` = trigger, \`if\` = condition, indented lines run inside.\n\n`;
  if (multi) md += sheets.map(sh => `- [${sh.name}](#${slug(sh.name)})`).join('\n') + '\n\n';
  for (const sh of sheets) {
    const parts = []; let vars = [];
    for (const ev of sh.data.events) { if (ev.eventType === 'variable') { vars.push(evText(ev)); continue; } if (vars.length) { parts.push(vars.join('\n')); vars = []; } parts.push(evText(ev)); }
    if (vars.length) parts.push(vars.join('\n'));
    md += (multi ? `## ${sh.name}\n\n` : '') + '```\n' + parts.join('\n\n') + '\n```\n\n';
  }
  return md;
}
function diffLines(a, b) { // → [{op:' '|'-'|'+', a, b}] (line indexes)
  let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++;
  let e = 0; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e), n = A.length, m = B.length, out = [];
  for (let i = 0; i < s; i++) out.push({ op: ' ', a: i, b: i });
  if (n * m > 6e6) { A.forEach((_, i) => out.push({ op: '-', a: s + i })); B.forEach((_, j) => out.push({ op: '+', b: s + j })); }
  else {
    const W = m + 1, L = new Uint32Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * W + j] = A[i] === B[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === B[j]) { out.push({ op: ' ', a: s + i, b: s + j }); i++; j++; }
      else if (i < n && (j === m || L[(i + 1) * W + j] >= L[i * W + j + 1])) { out.push({ op: '-', a: s + i }); i++; }
      else { out.push({ op: '+', b: s + j }); j++; }
    }
  }
  for (let k = 0; k < e; k++) out.push({ op: ' ', a: a.length - e + k, b: b.length - e + k });
  return out;
}
function hunks(d, ctx = 2) {
  const keep = new Uint8Array(d.length);
  d.forEach((x, k) => { if (x.op !== ' ') for (let q = Math.max(0, k - ctx); q <= Math.min(d.length - 1, k + ctx); q++) keep[q] = 1; });
  const out = []; let cur = null;
  d.forEach((x, k) => { if (!keep[k]) { cur = null; return; } if (!cur) out.push(cur = []); cur.push(x); });
  return out;
}

/* =========================================================================================
   the hub: Overview · Changes · Bookmarks · TODOs · Duplicates · Snippets · Export
   ========================================================================================= */
const HUB_TABS = [['overview', 'Overview', 'dashboard'], ['changes', 'Changes', 'diff'], ['bookmarks', 'Bookmarks', 'bookmark'], ['todos', 'TODOs & notes', 'todo'], ['dupes', 'Duplicate code', 'twins'], ['snippets', 'Snippets', 'snippet'], ['export', 'Export', 'markdown']];
function openHub(tab) {
  if (!S.proj) return; closePop();
  S.hubTab = tab || S.hubTab || 'overview';
  let el = $('#hub');
  if (!el) {
    el = h('div', { id: 'hub', onmousedown: e => { if (e.target === el) closeHub(); } }, h('div', { class: 'hubwin' }, h('nav', { class: 'hubnav' }), h('section', { class: 'hubmain' })));
    document.body.append(el); el.tabIndex = -1; el.focus();
  }
  hubRender();
}
function closeHub() { const el = $('#hub'); if (el) el.remove(); }
function hubCounts() {
  return { changes: dirtyFiles().length, bookmarks: liveBms().length, todos: findTodos().length, dupes: findDuplicates().length, snippets: snippets().length };
}
function hubRender() {
  const el = $('#hub'); if (!el || !S.proj) return;
  const nav = el.querySelector('.hubnav'), main = el.querySelector('.hubmain'); const c = hubCounts();
  nav.replaceChildren(h('div', { class: 'hubtitle' }, h('b', null, S.proj.name), h('small', null, `${S.proj.sheets.length} sheets · ${fmtLabel(S.proj) || 'folder'}`)),
    ...HUB_TABS.map(([id, label, icon]) => h('button', { class: 'hubtab' + (S.hubTab === id ? ' on' : ''), onclick: () => { S.hubTab = id; hubRender(); } }, ic(icon), h('span', null, label), c[id] ? h('i', { class: id === 'changes' ? 'hot' : '' }, c[id]) : null)),
    h('span', { class: 'sp' }), h('button', { class: 'hubtab', onclick: closeHub }, ic('x'), h('span', null, 'Close'), h('kbd', null, 'Esc')));
  main.innerHTML = ''; main.scrollTop = 0;
  ({ overview: hubOverview, changes: hubChanges, bookmarks: hubBookmarks, todos: hubTodos, dupes: hubDupes, snippets: hubSnippets, export: hubExport })[S.hubTab](main);
}
const hubHead = (title, sub, ...tools) => h('div', { class: 'hubhead' }, h('div', null, h('h2', null, title), sub ? h('p', null, sub) : null), h('div', { class: 'hubtools' }, ...tools));
const hubEmpty = (icon, title, text) => h('div', { class: 'hubempty' }, ic(icon), h('b', null, title), h('p', null, text));
const go = (sh, obj) => { closeHub(); jumpTo(sh, obj); };

/* ---------- overview ---------- */
function projectStats() {
  const st = { events: 0, fns: [], vars: 0, acts: 0, bridge: 0, calls: 0, ops: new Map(), sheets: [] };
  const fnSize = ev => { let n = (ev.actions || []).length; for (const c of ev.children || []) n += fnSize(c); return n; };
  for (const sh of S.proj.sheets) {
    const row = { sh, events: 0, fns: 0, ops: 0, probs: problemsFor(sh) };
    walkEvents(sh.data.events, ev => {
      if (ev.eventType === 'block') { st.events++; row.events++; }
      if (ev.eventType === 'function-block') { st.fns.push({ sh, ev, size: fnSize(ev), calls: (S.ix.calls.get(ev.functionName) || []).length }); row.fns++; }
      if (ev.eventType === 'variable') st.vars++;
      for (const a of ev.actions || []) { st.acts++; if (isBridge(a)) { st.bridge++; row.ops++; const op = c3Unlit((a.parameters || [])[1]) || '?'; st.ops.set(op, (st.ops.get(op) || 0) + 1); } else if (a.callFunction) st.calls++; }
    });
    st.sheets.push(row);
  }
  return st;
}
function bars(rows, color) { // [[label, n, onClick]]
  const max = Math.max(1, ...rows.map(r => r[1]));
  return h('div', { class: 'hbars' }, ...rows.map(([l, n, fn, sub]) => h('button', { class: 'hbar', onclick: fn, title: sub || '' }, h('span', { class: 'hbl' }, l), h('span', { class: 'hbt' }, h('i', { style: { width: (n / max * 100) + '%', background: color } })), h('b', null, n))));
}
function hubOverview(main) {
  const st = projectStats(); const probs = allProblems(); const ne = probs.filter(p => p.sev === 'error').length;
  const card = (n, label, icon, sub, fn) => h('button', { class: 'hstat', onclick: fn, disabled: !fn }, ic(icon), h('b', null, n.toLocaleString()), h('span', null, label), sub ? h('small', null, sub) : null);
  const unusedFns = st.fns.filter(f => !f.calls && !(S.ix.tokens.get('§fn:' + f.ev.functionName)) && !/^Timer_/i.test(f.ev.functionName)).length;
  main.append(hubHead('Project overview', 'Everything in this project at a glance. Click anything to go there.'),
    h('div', { class: 'hstats' },
      card(S.proj.sheets.length, 'Event sheets', 'sheet'), card(st.events, 'Events', 'bolt'), card(st.fns.length, 'Functions', 'fn', unusedFns ? `${unusedFns} never called` : 'all called', unusedFns ? () => { closeHub(); openFind({ tab: 'clean' }); } : null),
      card(st.vars, 'Variables', 'hash'), card(st.bridge, 'Unity op calls', 'layers', `${st.ops.size} different ops`, () => { closeHub(); openFind({ tab: 'usage' }); }),
      card(probs.length, 'Problems', 'alert', ne ? `${ne} error${ne > 1 ? 's' : ''}` : 'no errors', probs.length ? () => { closeHub(); nextProblem(1); } : null),
      card(dirtyFiles().length, 'Unsaved files', 'save', dirtyFiles().length ? 'review them' : 'all saved', dirtyFiles().length ? () => { S.hubTab = 'changes'; hubRender(); } : null)),
    h('div', { class: 'hgrid' },
      h('div', { class: 'hpanel' }, h('h3', null, 'Most used ops'), bars([...st.ops].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([op, n]) => [op, n, () => { closeHub(); openFind({ q: op, kind: 'op', scope: 'all', ww: true }); }, (opInfo(op) || {}).d]), 'var(--accent)')),
      h('div', { class: 'hpanel' }, h('h3', null, 'Most called functions'), bars(st.fns.slice().sort((a, b) => b.calls - a.calls).slice(0, 10).map(f => [f.ev.functionName, f.calls, () => go(f.sh, f.ev), f.sh.name]), 'var(--fn)')),
      h('div', { class: 'hpanel' }, h('h3', null, 'Biggest functions', h('small', null, 'actions, sub-events included — split the big ones')), bars(st.fns.slice().sort((a, b) => b.size - a.size).slice(0, 10).map(f => [f.ev.functionName, f.size, () => go(f.sh, f.ev), f.sh.name]), 'var(--when)')),
      h('div', { class: 'hpanel' }, h('h3', null, 'Sheets'), h('table', { class: 'htable' }, h('tr', null, h('th', null, 'Sheet'), h('th', null, 'Events'), h('th', null, 'Functions'), h('th', null, 'Ops'), h('th', null, 'Problems')),
        ...st.sheets.map(r => h('tr', { onclick: () => { closeHub(); switchSheet(r.sh); } }, h('td', null, r.sh.name, isDirty(r.sh) ? h('i', { class: 'hdot', title: 'Unsaved changes' }) : null), h('td', null, r.events), h('td', null, r.fns), h('td', null, r.ops),
          h('td', { class: r.probs.some(p => p.sev === 'error') ? 'bad' : r.probs.length ? 'meh' : 'ok' }, r.probs.length || '✓')))))));
}

/* ---------- changes: a readable diff of every unsaved file ---------- */
function hubChanges(main) {
  const P = S.proj; const sheets = P.sheets.filter(isDirty), lays = (P.layouts || []).filter(layDirty);
  main.append(hubHead('Unsaved changes', sheets.length + lays.length ? 'What Save will write, as readable pseudo-code against the file on disk. Click a line to go there.' : null,
    sheets.length + lays.length ? h('button', { class: 'btn3d sm', onclick: async () => { await save(); hubRender(); } }, ic('save'), 'Save all') : null));
  if (!sheets.length && !lays.length) return main.append(hubEmpty('check', 'Nothing to save', 'Every sheet and layout matches the file on disk.'));
  for (const sh of sheets) {
    const was = sheetLines(baseIndex(sh).data.events), now = sheetLines(sh.data.events);
    const d = diffLines(was.map(x => x.t), now.map(x => x.t)); const add = d.filter(x => x.op === '+').length, del = d.filter(x => x.op === '-').length;
    const { m, gone } = changesOf(sh); let evs = 0; walkEvents(sh.data.events, ev => { if (m.has(ev) || (ev.actions || []).some(a => m.has(a))) evs++; });
    const body = h('div', { class: 'dbody' });
    for (const hk of hunks(d)) {
      const first = hk.find(x => x.b != null), at = first ? first.b + 1 : 1;
      body.append(h('div', { class: 'dhunk' }, `around line ${at}`));
      for (const x of hk) {
        const line = x.op === '-' ? was[x.a] : now[x.b];
        body.append(h('div', { class: 'dl ' + ({ '+': 'add', '-': 'del', ' ': 'ctx' })[x.op], title: x.op === '-' ? 'Removed' : 'Click to go there', onclick: x.op === '-' ? null : () => go(sh, line.ev) },
          h('span', { class: 'dn' }, x.a != null ? x.a + 1 : ''), h('span', { class: 'dn' }, x.b != null ? x.b + 1 : ''), h('span', { class: 'dm' }, x.op === ' ' ? '' : x.op), h('code', null, line.t || ' ')));
      }
    }
    if (!body.children.length) body.append(h('div', { class: 'dhunk' }, 'Only formatting or hidden fields changed (sids, flags) — nothing you would read differently.'));
    main.append(h('div', { class: 'dfile' }, h('div', { class: 'dfh' }, ic('sheet'), h('b', null, sh.name), h('span', { class: 'dstat' }, h('i', { class: 'a' }, '+' + add), h('i', { class: 'd' }, '−' + del), `${evs} event${evs === 1 ? '' : 's'} changed` + (gone ? `, ${gone} removed` : '')), h('span', { class: 'sp' }),
      h('button', { class: 'btn ghost', onclick: () => { closeHub(); switchSheet(sh); } }, 'Open'),
      h('button', { class: 'btn ghost', title: 'Put this sheet back the way the file is (undo with ' + MOD + 'Z)', onclick: () => { mutate(() => { sh.data = JSON.parse(sh.base); S.sel = null; }, { sheets: [...new Set([S.cur.name, sh.name])], label: 'Reverted ' + sh.name }); hubRender(); } }, ic('refresh'), 'Revert')), body));
  }
  for (const l of lays) {
    const names = [...(l.saved || new Map()).keys()].filter(k => lvSnap(l, k) !== l.saved.get(k)).map(k => /^\d/.test(k) ? ((lvInstName(l, +k)) || 'object ' + k) : k === 'layout' ? 'layout properties' : k === 'order' ? 'layer order' : 'layer ' + k.slice(1));
    main.append(h('div', { class: 'dfile' }, h('div', { class: 'dfh' }, ic('cube'), h('b', null, 'Layout · ' + l.name), h('span', { class: 'dstat' }, l.restored ? 'restored from a backup' : `${names.length} change${names.length === 1 ? '' : 's'}`), h('span', { class: 'sp' }),
      h('button', { class: 'btn ghost', onclick: () => { closeHub(); openLayoutView({ layout: l.name }); } }, 'Open'),
      h('button', { class: 'btn ghost', onclick: async () => { if (!(await confirmBox('Revert ' + l.name + '?', 'Puts the layout back the way the file is. This one can’t be undone.', 'Revert'))) return; l.data = JSON.parse(l.orig); l.saved = new Map(); l.prev = null; l.restored = false; lvPrep(l); changed(false); hubRender(); } }, ic('refresh'), 'Revert')),
      names.length ? h('div', { class: 'dbody' }, h('div', { class: 'dchips' }, ...names.slice(0, 60).map(n => h('span', null, n)))) : null));
  }
}
function lvInstName(l, uid) { const f = lvFind(l, uid); if (!f) return null; const t = f.inst.type || f.inst.objectType || ''; return `${t}${t ? ' ' : ''}#${uid}`; }

/* ---------- bookmarks ---------- */
function hubBookmarks(main) {
  const L = liveBms();
  main.append(hubHead('Bookmarks', `Mark the events you keep coming back to. ⌥${MOD}K toggles, ⌥${MOD}L / ⌥${MOD}J jump to the next / previous.`));
  if (!L.length) return main.append(hubEmpty('bookmark', 'No bookmarks yet', `Select an event and press ⌥${MOD}K, or right-click it → Bookmark.`));
  const list = h('div', { class: 'hlist' });
  for (const b of L) list.append(h('div', { class: 'hrow', onclick: () => go(b.sh, b.ev) }, ic('bookmark'), h('span', { class: 'ht' }, h('b', null, b.label), h('small', null, b.sheet)),
    h('button', { class: 'hx', title: 'Remove', onclick: e => { e.stopPropagation(); S.bm = bms().filter(x => !(x.sheet === b.sheet && x.sid === b.sid)); saveBm(); refreshMarks(); hubRender(); } }, ic('x'))));
  main.append(list);
}

/* ---------- TODOs & notes in comments ---------- */
const TODO_RE = /\b(TODO|FIXME|HACK|XXX|BUG|NOTE|TEMP)\b/;
function findTodos() {
  const out = [];
  for (const sh of S.proj.sheets) walkEvents(sh.data.events, ev => {
    const chk = (text, obj) => { const m = TODO_RE.exec(text || ''); if (m) out.push({ sh, ev, obj, tag: m[1], text: String(text).trim() }); };
    if (ev.eventType === 'comment') chk(ev.text, ev);
    if (ev.eventType === 'variable') chk(ev.comment, ev);
    for (const a of ev.actions || []) if (a.type === 'comment') chk(a.text, a);
  });
  return out;
}
function hubTodos(main) {
  const L = findTodos();
  main.append(hubHead('TODOs & notes', 'Comments that start a TODO, FIXME, HACK, BUG, XXX, NOTE or TEMP — your task list, straight from the sheets.'));
  if (!L.length) return main.append(hubEmpty('todo', 'Nothing to do', 'Write “TODO …” in any comment and it shows up here.'));
  const list = h('div', { class: 'hlist' });
  for (const t of L) list.append(h('div', { class: 'hrow', onclick: () => go(t.sh, t.obj) }, h('span', { class: 'htag t-' + t.tag.toLowerCase() }, t.tag), h('span', { class: 'ht' }, h('b', null, t.text.slice(0, 200)), h('small', null, `${t.sh.name} · ${evSummary(t.ev).slice(0, 70)}`))));
  main.append(list);
}

/* ---------- duplicates ---------- */
function hubDupes(main) {
  const G = findDuplicates();
  main.append(hubHead('Duplicate code', 'Events that run exactly the same actions. Turn each group into one function: fix it once, and every copy follows.'));
  if (!G.length) return main.append(hubEmpty('twins', 'No copy-paste found', 'No two events run the same two-or-more actions.'));
  for (const g of G) {
    const sample = g.items[0];
    main.append(h('div', { class: 'dfile' },
      h('div', { class: 'dfh' }, ic('twins'), h('b', null, g.fn ? `Same as function ${g.fn.ev.functionName}` : `${g.items.length} copies`), h('span', { class: 'dstat' }, `${g.acts} actions` + (g.fn ? ` · ${g.items.length} event${g.items.length > 1 ? 's' : ''} could call it` : '')), h('span', { class: 'sp' }),
        h('button', { class: 'btn3d sm', onclick: () => dedupe(g) }, ic('fn'), g.fn ? `Call ${g.fn.ev.functionName} instead` : 'Extract to one function')),
      h('div', { class: 'dbody' }, h('pre', { class: 'dpre' }, sample.acts.map(a => evText({ eventType: 'block', conditions: [], actions: [a] }).split('\n').slice(1).join('\n').trim()).join('\n')),
        h('div', { class: 'dchips' }, ...g.items.map(it => h('button', { onclick: () => go(it.sh, it.ev) }, `${it.sh.name} · ${evSummary(it.ev).slice(0, 50)}`))))));
  }
}

/* ---------- snippets ---------- */
function hubSnippets(main) {
  const L = snippets();
  const imp = h('input', { type: 'file', accept: '.json', class: 'hide', onchange: async () => {
    const f = imp.files[0]; if (!f) return; try { const add = JSON.parse(await f.text()); if (!Array.isArray(add)) throw 0; const cur = snippets(); const names = new Set(add.map(s => s.name)); saveSnippets([...add.filter(s => s && s.name && s.json), ...cur.filter(s => !names.has(s.name))]); toast(`Imported ${add.length} snippets`, { icon: 'snippet' }); hubRender(); } catch { toast('That file is not a C3 Studio snippets file', { err: true }); } } });
  main.append(hubHead('Snippets', 'Your reusable events and actions. They live in this browser and work in every project.',
    L.length ? h('button', { class: 'btn ghost', onclick: () => download(new Blob([JSON.stringify(L, null, '\t')], { type: 'application/json' }), 'c3studio-snippets.json') }, ic('download'), 'Export') : null,
    h('button', { class: 'btn ghost', onclick: () => imp.click() }, ic('upload'), 'Import'), imp));
  if (!L.length) return main.append(hubEmpty('snippet', 'No snippets yet', 'Right-click an event or an action → Save as snippet. Then insert it anywhere from the right-click menu or ' + MOD + 'K.'));
  for (const s of L) main.append(h('div', { class: 'dfile' },
    h('div', { class: 'dfh' }, ic(s.kind === 'action' ? 'bolt' : 'snippet'), h('b', null, s.name), h('span', { class: 'dstat' }, `${s.kind}${s.from ? ' · from ' + s.from : ''} · ${ago(s.t)}`), h('span', { class: 'sp' }),
      h('button', { class: 'btn3d sm', title: 'Insert after the selection', onclick: () => { closeHub(); insertSnippet(s); } }, ic('plus'), 'Insert'),
      h('button', { class: 'btn ghost', onclick: async () => { const n = await promptBox('Rename snippet', '', s.name, 'Rename'); if (!n || n === s.name) return; saveSnippets(snippets().filter(x => x.name !== n).map(x => x.name === s.name ? { ...x, name: n } : x)); hubRender(); } }, 'Rename'),
      h('button', { class: 'btn ghost', title: 'Delete', onclick: () => { saveSnippets(snippets().filter(x => x.name !== s.name)); hubRender(); } }, ic('x'))),
    h('div', { class: 'dbody' }, h('pre', { class: 'dpre' }, s.text))));
}

/* ---------- export ---------- */
function hubExport(main) {
  S.exScope = S.exScope || 'all';
  const md = mdExport(S.exScope === 'all' ? S.proj.sheets : [S.cur]);
  const name = safeName(S.proj.name) + (S.exScope === 'all' ? '' : ' - ' + safeName(S.cur.name)) + '.md';
  main.append(hubHead('Export as Markdown', 'The logic as readable pseudo-code: for docs, code reviews, pull requests, or to give an AI assistant the whole picture (like llm-context.md).',
    h('div', { class: 'prefseg' }, ...[['all', 'Whole project'], ['sheet', 'This sheet']].map(([v, l]) => h('button', { class: S.exScope === v ? 'on' : '', onclick: () => { S.exScope = v; hubRender(); } }, l))),
    h('button', { class: 'btn ghost', onclick: async () => { try { await navigator.clipboard.writeText(md); toast('Copied the Markdown', { icon: 'clipboard' }); } catch { toast('The browser did not allow copying', { err: true }); } } }, ic('clipboard'), 'Copy'),
    h('button', { class: 'btn3d sm', onclick: () => download(new Blob([md], { type: 'text/markdown' }), name) }, ic('download'), 'Download .md')),
    h('div', { class: 'hsub' }, `${md.split('\n').length.toLocaleString()} lines · ${(md.length / 1024).toFixed(0)} KB`),
    h('pre', { class: 'dpre big' }, md.length > 120000 ? md.slice(0, 120000) + '\n… (the download has all of it)' : md));
}

/* =========================================================================================
   hooks: re-mark after every render and change, right-click items, keys, palette
   ========================================================================================= */
{
  const rs = renderSheet; renderSheet = function () { const r = rs.apply(this, arguments); refreshMarks(); return r; };
  const ch = changed; changed = function () { const r = ch.apply(this, arguments); refreshMarks(); if ($('#hub')) { clearTimeout(S._hubT); S._hubT = setTimeout(hubRender, 120); } return r; };
  const si = smartItems; smartItems = function (ref) {
    const base = si(ref); if (!ref || !ref.obj || !S.proj) return base; const out = [];
    const probs = problemsFor(S.cur).filter(p => p.obj === ref.obj || (ref.kind === 'event' && p.ev === ref.obj));
    for (const p of probs) for (const f of quickFixes(p)) out.push({ label: f.label, icon: 'bulb', desc: 'Quick fix · ' + p.msg, onClick: f.run });
    if (out.length) out.push('sep');
    const ev = ref.kind === 'event' ? ref.obj : null;
    if (ev && ev.sid != null && ev.eventType !== 'variable') { const on = bms().some(b => b.sheet === S.cur.name && b.sid === ev.sid); out.push({ label: on ? 'Remove bookmark' : 'Bookmark', icon: 'bookmark', hint: '⌥' + MOD + 'K', onClick: () => toggleBookmark(ref) }); }
    if (['event', 'action', 'comment', 'var'].includes(ref.kind)) out.push({ label: 'Save as snippet…', icon: 'snippet', desc: 'Reuse it anywhere, in any project', onClick: () => saveSnippet(ref) });
    if (snippets().length && ['event', 'action', 'comment', 'var'].includes(ref.kind)) out.push({ label: 'Insert snippet…', icon: 'plus', onClick: () => snippetsMenu(atMouse({ clientX: innerWidth / 2 - 200, clientY: innerHeight / 3 }), ref) });
    return [...out, ...base];
  };
}
document.addEventListener('keydown', e => {
  if (!S.proj || $('#lv') || $('#modal') || $('#pal')) return;
  const mod = e.metaKey || e.ctrlKey;
  if ($('#hub') && !popEl) { // the hub is on top: keep the sheet's shortcuts (⌫, arrows, ⌘C…) away from what is behind it
    if (e.key === 'Escape') { e.preventDefault(); closeHub(); }
    if (!(mod && e.key.toLowerCase() === 's')) e.stopPropagation();
    return;
  }
  if (mod && e.altKey && !e.shiftKey) {
    const c = e.code, k = e.key.toLowerCase();
    const hit = f => { e.preventDefault(); e.stopPropagation(); f(); };
    if (c === 'KeyK' || k === 'k' || k === '˚') return hit(() => toggleBookmark());
    if (c === 'KeyL' || k === 'l' || k === '¬') return hit(() => stepBookmark(1));
    if (c === 'KeyJ' || k === 'j' || k === '∆') return hit(() => stepBookmark(-1));
    if (c === 'KeyS' || k === 's' || k === 'ß') return hit(() => openHub('changes'));
    if (c === 'KeyO' || k === 'o' || k === 'ø') return hit(() => openHub('overview'));
    const dg = /^Digit([0-3])$/.exec(c) || /^([0-3])$/.exec(e.key); if (dg) return hit(() => foldTo(+dg[1]));
  }
}, true);
function moreCommands() { // for the ⌘K palette
  return [
    { label: 'Project overview', icon: 'dashboard', group: 'Commands', hint: '⌥' + MOD + 'O', run: () => openHub('overview') },
    { label: 'Review unsaved changes (diff)', icon: 'diff', group: 'Commands', hint: '⌥' + MOD + 'S', run: () => openHub('changes') },
    { label: 'Bookmarks', icon: 'bookmark', group: 'Commands', run: () => openHub('bookmarks') },
    { label: 'Toggle bookmark on the selection', icon: 'bookmark', group: 'Commands', hint: '⌥' + MOD + 'K', run: () => toggleBookmark() },
    { label: 'Next bookmark', icon: 'bookmark', group: 'Commands', hint: '⌥' + MOD + 'L', run: () => stepBookmark(1) },
    { label: 'TODOs & notes', icon: 'todo', group: 'Commands', run: () => openHub('todos') },
    { label: 'Find duplicate code', icon: 'twins', group: 'Commands', run: () => openHub('dupes') },
    { label: 'Insert snippet…', icon: 'snippet', group: 'Commands', run: () => setTimeout(() => snippetsMenu(atMouse({ clientX: innerWidth / 2 - 200, clientY: innerHeight / 3 })), 30) },
    { label: 'Save the selection as a snippet…', icon: 'snippet', group: 'Commands', run: () => saveSnippet() },
    { label: 'Manage snippets', icon: 'snippet', group: 'Commands', run: () => openHub('snippets') },
    { label: 'Export as Markdown', icon: 'markdown', group: 'Commands', run: () => openHub('export') },
    { label: 'Fold to level 1 (top-level events only)', icon: 'fold', group: 'Commands', hint: '⌥' + MOD + '1', run: () => foldTo(1) },
    { label: 'Fold to level 2', icon: 'fold', group: 'Commands', hint: '⌥' + MOD + '2', run: () => foldTo(2) },
    { label: 'Fold to level 3', icon: 'fold', group: 'Commands', hint: '⌥' + MOD + '3', run: () => foldTo(3) },
    { label: 'Unfold everything', icon: 'fold', group: 'Commands', hint: '⌥' + MOD + '0', run: () => foldTo(0) },
  ];
}
