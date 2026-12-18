/* =========================================================================================
   Find window: Find & Replace · Usage · Clean-up
     ⌘F this sheet · ⇧⌘F every sheet · ⌥⌘F with Replace open
   plus code navigation: F12 / ⌘-click go to definition, ⇧F12 find references,
   ⌘[ / ⌘] (or ⌥← / ⌥→) back and forward, and Extract to function.
   ========================================================================================= */
ICONS.replace = '<path d="M4 8h12l-3-3M20 16H8l3 3"/>';
ICONS.chart = '<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>';
ICONS.broom = '<path d="M14 4l6 6M12 9l3 3-6 8H4v-5z"/><path d="M8 13l3 3"/>';
ICONS.regex = '<path d="M17 3v8M13.5 5l7 4M20.5 5l-7 4"/><rect x="4" y="15" width="5" height="5" rx="1"/>';

const FRU = Object.assign({ cs: false, ww: false, re: false, kind: 'all', scope: 'all', showR: false }, JSON.parse(localStorage.getItem('c3s.fr') || '{}'));
const frSaveU = () => localStorage.setItem('c3s.fr', JSON.stringify(FRU));
let FR = null; // { tab, q, r, op, off: Set, active, res, err, more }

const FR_KINDS = [['all', 'All'], ['op', 'Ops'], ['obj', 'Objects'], ['param', 'Params'], ['fn', 'Functions'], ['var', 'Variables'], ['value', 'Values'], ['note', 'Comments'], ['layout', 'Layout']];
const FR_BADGE = { op: 'op', obj: 'object', param: 'params', fn: 'function', var: 'variable', value: 'value', note: 'comment', layout: 'layout' };
const IDENT = /^[A-Za-z_]\w*$/;

/* ---------- every searchable text in the project, each with a way to write it back ---------- */
const rawF = (o, k) => ({ get: () => (typeof o[k] === 'string' ? o[k] : ''), set: s => { o[k] = s; } });
// a value stored as one C3 string literal reads and writes as its text; an expression stays as typed
const litF = (o, k) => ({ get: () => { const v = o[k]; const t = c3Unlit(v); return t ?? (typeof v === 'string' ? v : ''); },
  set: s => { const v = o[k]; o[k] = (v === undefined || c3Unlit(v) !== null) ? c3Lit(s) : s; } });
const paramCat = k => k === 'variable' ? 'var' : k === 'object' ? 'obj' : 'value';

function frSites(sheets) {
  const out = [];
  for (const sh of sheets) walkEvents(sh.data.events, (ev, arr) => {
    const add = (obj, cat, f, x = {}) => out.push({ sh, ev, arr, obj, cat, ...f, ...x });
    if (ev.eventType === 'function-block') { add(ev, 'fn', rawF(ev, 'functionName'), { def: 'fn', field: 'function' }); if (ev.functionDescription) add(ev, 'note', rawF(ev, 'functionDescription'), { field: 'description' }); }
    if (ev.eventType === 'variable') { add(ev, 'var', rawF(ev, 'name'), { def: 'var', field: 'variable' }); add(ev, 'value', rawF(ev, 'initialValue'), { field: 'initial value' }); if (ev.comment) add(ev, 'note', rawF(ev, 'comment'), { field: 'comment' }); }
    if (ev.eventType === 'comment') add(ev, 'note', rawF(ev, 'text'), { field: 'comment' });
    for (const c of ev.conditions || []) {
      if (c.objectClass && c.objectClass !== 'System') add(c, 'obj', rawF(c, 'objectClass'), { field: 'object' });
      for (const k in c.parameters || {}) if (typeof c.parameters[k] === 'string') add(c, paramCat(k), rawF(c.parameters, k), { field: k });
    }
    for (const a of ev.actions || []) {
      const A = { act: a };
      if (a.type === 'comment') { add(a, 'note', rawF(a, 'text'), { ...A, field: 'note' }); continue; }
      if (isBridge(a)) {
        const p = a.parameters || []; const op = c3Unlit(p[1]) || '';
        A.op = op;
        add(a, 'obj', litF(p, 0), { ...A, field: 'target' });
        add(a, 'op', litF(p, 1), { ...A, field: 'op' });
        add(a, 'param', litF(p, 2), { ...A, field: 'params' });
        const txt = c3Unlit(p[2]) || '';
        for (const n of new Set([...txt.matchAll(/"([A-Za-z_]\w*)"/g)].map(m => m[1]))) if (S.ix.funcs.has(n))
          add(a, 'fn', { get: () => n, set: s => { const t = c3Unlit(p[2]) || ''; p[2] = c3Lit(t.split('"' + n + '"').join('"' + s + '"')); } }, { ...A, field: 'function in params', mention: true });
      } else if (a.callFunction) {
        add(a, 'fn', rawF(a, 'callFunction'), { ...A, field: 'call' });
        (a.parameters || []).forEach((v, i) => { if (typeof v === 'string') add(a, 'value', rawF(a.parameters, i), { ...A, field: 'argument ' + (i + 1) }); });
      } else {
        if (a.objectClass && a.objectClass !== 'System') add(a, 'obj', rawF(a, 'objectClass'), { ...A, field: 'object' });
        for (const k in a.parameters || {}) if (typeof a.parameters[k] === 'string') add(a, paramCat(k), rawF(a.parameters, k), { ...A, field: k });
      }
    }
  });
  return out;
}
function frLayoutSites() { // read-only: layout objects are edited in Layout View
  const out = [];
  for (const lay of S.proj.layouts || []) for (const { L } of lvLayers(lay)) for (const o of L.instances || []) {
    const add = (field, v) => { if (typeof v === 'string' && v) out.push({ lay, uid: o.uid, cat: 'layout', field, layer: L.name, inst: o, get: () => v }); };
    add('object', o.type);
    for (const k in o.properties || {}) if (k !== PV) add(k.replace(/^kg-/, ''), o.properties[k]);
    for (const k in o.instanceVariables || {}) add(k, String(o.instanceVariables[k]));
    add('tags', o.tags);
  }
  return out;
}

/* ---------- matching ---------- */
function frRegex() {
  if (!FR.q) return null;
  let src = FRU.re ? FR.q : FR.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (FRU.ww) src = `(?<![\\w$])(?:${src})(?![\\w$])`;
  try { return new RegExp(src, 'g' + (FRU.cs ? '' : 'i')); } catch (e) { return { err: e.message.replace(/^.*: /, '') }; }
}
function frRun() {
  FR.res = []; FR.err = null; FR.more = false;
  const rx = FR.rx = frRegex(); if (!rx) return; if (rx.err) { FR.err = rx.err; return; }
  const sheets = FRU.scope === 'sheet' ? [S.cur] : S.proj.sheets;
  const sites = FRU.kind === 'layout' ? [] : frSites(sheets);
  if ((FRU.kind === 'all' || FRU.kind === 'layout') && FRU.scope === 'all' && !FR.op) sites.push(...frLayoutSites());
  for (const s of sites) {
    if (FRU.kind === 'all' ? s.mention : s.cat !== FRU.kind) continue;
    if (FR.op && s.op !== FR.op) continue;
    const text = s.get(); if (!text) continue;
    rx.lastIndex = 0; const ms = [...text.matchAll(rx)].filter(m => m[0].length);
    if (!ms.length) continue;
    s.text = text; s.ms = ms;
    s.key = s.lay ? `L|${s.lay.name}|${s.uid}|${s.field}` : `${s.sh.name}|${s.obj.sid || s.ev.sid}|${s.cat}|${s.field}|${s.mention ? s.get() : ''}`;
    FR.res.push(s);
    if (FR.res.length >= 1500) { FR.more = true; break; }
  }
  frCheck();
}
const frRepl = m => FRU.re ? m[0].replace(new RegExp(FR.rx.source, FR.rx.flags.replace('g', '')), FR.r) : FR.r;
const frAfter = s => { FR.rx.lastIndex = 0; return s.text.replace(FR.rx, (...a) => frRepl(a)); };
/* what a replacement would break: these results are skipped by Replace all */
function frCheck() {
  const empty = FR.rx && !FR.rx.err && new RegExp(FR.rx.source, FR.rx.flags.replace('g', '')).test('');
  for (const s of FR.res) {
    s.bad = s.warn = null;
    if (!FRU.showR) continue;
    if (s.lay) { s.bad = 'view only: edit layout objects in Layout View'; continue; }
    if (empty) { s.bad = 'the pattern also matches empty text'; continue; }
    const after = frAfter(s);
    if (after === s.text) continue;
    if (s.cat === 'param' && /^\s*\{/.test(s.text)) { let ok0 = true, ok1 = true; try { JSON.parse(s.text); } catch { ok0 = false; } try { JSON.parse(after); } catch { ok1 = false; } if (ok0 && !ok1) s.bad = 'would break the params JSON'; }
    if (s.def && !IDENT.test(after)) s.bad = 'not a valid name';
    else if (s.def === 'fn' && S.ix.funcs.has(after) && after !== s.text) s.bad = `a function called “${after}” already exists`;
    else if (s.def === 'var' && S.ix.vars.has(after) && after !== s.text) s.bad = `a variable called “${after}” already exists`;
    if (s.cat === 'op' && !opInfo(after)) s.warn = 'not in the op reference';
    if (s.cat === 'fn' && !s.def && !S.ix.funcs.has(after) && !FR.res.some(x => x.def === 'fn' && frAfter(x) === after)) s.warn = 'no function has this name';
  }
}

/* ---------- open / close ---------- */
function openFind(o = {}) {
  if (!S.proj || $('#lv')) return;
  if (o.scope) FRU.scope = o.scope;
  if (o.kind) FRU.kind = o.kind;
  if (o.ww !== undefined) FRU.ww = o.ww;
  if (o.replace !== undefined) FRU.showR = o.replace;
  frSaveU();
  if (!FR) FR = { tab: 'find', q: '', r: '', op: '', off: new Set(), active: -1, res: [] };
  if (o.tab) FR.tab = o.tab;
  if (o.q !== undefined) { FR.q = o.q; FR.op = o.op || ''; FR.off.clear(); FR.active = -1; FR.tab = 'find'; }
  else if (!o.tab) { const t = String(getSelection() || '').trim(); if (t && t.length < 80 && !t.includes('\n')) { FR.q = t; FR.tab = 'find'; } }
  frRender();
  if (FR.tab === 'find') { const i = $('#fr .fr-q'); if (i) { i.focus(); i.select(); } }
}
function closeFind() { const el = $('#fr'); if (el) el.remove(); FR && (FR.open = false); }
let frTimer = 0;
function frRefresh() { if (!$('#fr')) return; clearTimeout(frTimer); frTimer = setTimeout(() => frRender(true), 120); } // the project changed

/* ---------- the window ---------- */
function frRender(keepFocus) {
  const old = $('#fr'); const foc = keepFocus && old && document.activeElement && old.contains(document.activeElement) ? document.activeElement.className : null;
  const caret = foc && document.activeElement.selectionStart;
  const listTop = old && old.querySelector('.fr-list') ? old.querySelector('.fr-list').scrollTop : 0;
  const tab = (id, label, icon) => h('button', { class: 'fr-tab' + (FR.tab === id ? ' on' : ''), onclick: () => { FR.tab = id; frRender(); } }, ic(icon), label);
  const body = h('div', { class: 'fr-body' });
  const box = h('div', { id: 'fr', onkeydown: frKeys },
    h('div', { class: 'fr-head' }, tab('find', 'Find', 'search'), tab('usage', 'Usage', 'chart'), tab('clean', 'Clean-up', 'broom'), h('span', { class: 'sp' }),
      h('button', { class: 'fr-x', title: 'Close (Esc)', onclick: closeFind }, ic('x'))),
    body);
  FR.open = true;
  if (FR.tab === 'find') frFindTab(body); else if (FR.tab === 'usage') frUsageTab(body); else frCleanTab(body);
  if (old) old.replaceWith(box); else { box.classList.add('enter'); document.body.append(box); }
  if (foc) { const el = box.getElementsByClassName(foc.split(' ')[0])[0]; if (el) { el.focus(); if (caret != null && el.setSelectionRange) el.setSelectionRange(caret, caret); } }
  const l = box.querySelector('.fr-list'); if (l) l.scrollTop = listTop;
}
function frKeys(e) {
  if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); closeFind(); return; }
  const inQ = e.target.classList.contains('fr-q'), inR = e.target.classList.contains('fr-r');
  if (e.key === 'Enter' && (inQ || inR) && FR.tab === 'find') {
    e.preventDefault(); e.stopPropagation();
    if (inR && (e.metaKey || e.ctrlKey)) return frReplace(FR.res);
    if (inR) { const s = FR.res[FR.active] || FR.res[0]; if (s && !s.bad) { frReplace([s]); } return; }
    frStep(e.shiftKey ? -1 : 1);
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') return; // Save still works
  e.stopPropagation(); // typing here must not reach the sheet's shortcuts
}
function frStep(d) {
  if (!FR.res.length) return;
  FR.active = (FR.active + d + FR.res.length) % FR.res.length;
  frGo(FR.res[FR.active]);
  document.querySelectorAll('#fr .fr-row').forEach(r => r.classList.toggle('on', r._s === FR.res[FR.active]));
  const r = [...document.querySelectorAll('#fr .fr-row')].find(r => r._s === FR.res[FR.active]); if (r) r.scrollIntoView({ block: 'nearest' });
  const c = $('#fr .fr-count'); if (c) c.textContent = frCountText();
}
function frGo(s) {
  if (s.lay) { closeFind(); openLayoutView({ layout: s.lay.name, uid: s.uid }); return; }
  jumpTo(s.sh, s.obj);
}
const frCountText = () => !FR.q ? '' : FR.err ? 'Bad pattern' : !FR.res.length ? 'No results' : (FR.active >= 0 ? `${FR.active + 1} of ` : '') + `${FR.res.length}${FR.more ? '+' : ''} result${FR.res.length === 1 ? '' : 's'}`;

function frFindTab(body) {
  frRun();
  const tog = (k, label, title) => h('button', { class: 'fr-opt' + (FRU[k] ? ' on' : ''), title, onclick: () => { FRU[k] = !FRU[k]; frSaveU(); frRender(); $('#fr .fr-q').focus(); } }, label);
  const q = h('input', { class: 'fr-q', placeholder: 'Find ops, functions, variables, objects, text…', value: FR.q, spellcheck: 'false',
    oninput: e => { FR.q = e.target.value; FR.active = -1; FR.off.clear(); frRender(true); } });
  const r = h('input', { class: 'fr-r', placeholder: 'Replace with…', value: FR.r, spellcheck: 'false', oninput: e => { FR.r = e.target.value; frRender(true); } });
  const usedOps = [...S.ix.ops.keys()].sort();
  body.append(
    h('div', { class: 'fr-fields' },
      h('button', { class: 'fr-rt' + (FRU.showR ? ' on' : ''), title: 'Toggle Replace (⌥' + MOD + 'F)', onclick: () => { FRU.showR = !FRU.showR; frSaveU(); frRender(); (FRU.showR ? $('#fr .fr-r') : $('#fr .fr-q')).focus(); } }, ic('chev')),
      h('div', { class: 'fr-inputs' },
        h('div', { class: 'fr-line' }, q, tog('cs', 'Aa', 'Match case'), tog('ww', 'ab', 'Whole word'), tog('re', '.*', 'Regular expression ($1 works in Replace)')),
        FRU.showR ? h('div', { class: 'fr-line' }, r,
          h('button', { class: 'fr-opt wide', title: 'Replace this result (Enter)', disabled: !FR.res.length, onclick: () => { const s = FR.res[FR.active] || FR.res.find(x => !x.bad && !FR.off.has(x.key)); if (s) frReplace([s]); } }, ic('replace')),
          h('button', { class: 'fr-opt wide all', title: 'Replace every ticked result, as one undo step (' + MOD + 'Enter)', disabled: !FR.res.length, onclick: () => frReplace(FR.res) }, 'All')) : null)),
    h('div', { class: 'fr-filters' },
      h('div', { class: 'fr-chips' }, ...FR_KINDS.map(([k, label]) => h('button', { class: 'fr-chip' + (FRU.kind === k ? ' on' : ''), onclick: () => { FRU.kind = k; frSaveU(); frRender(); } }, label))),
      h('div', { class: 'fr-row2' },
        h('div', { class: 'fr-seg' }, ...[['sheet', 'This sheet'], ['all', 'All sheets']].map(([k, label]) => h('button', { class: FRU.scope === k ? 'on' : '', onclick: () => { FRU.scope = k; frSaveU(); frRender(); } }, label))),
        h('label', { class: 'fr-opsel', title: 'Only search inside this op' }, h('span', null, 'in op'),
          h('select', { onchange: e => { FR.op = e.target.value; frRender(); } }, h('option', { value: '' }, 'any'), ...usedOps.map(n => h('option', { value: n, selected: FR.op === n }, n))))),
    ));
  const top = h('div', { class: 'fr-sum' }, h('span', { class: 'fr-count' }, frCountText()));
  const acts = FR.res.filter(s => s.act && !FR.off.has(s.key)); const uniq = [...new Set(acts.map(s => s.act))];
  if (uniq.length) top.append(h('span', { class: 'sp' }),
    h('button', { class: 'fr-mini', title: 'Disable the actions in these results (one undo step)', onclick: () => frSetDisabled(uniq, true) }, ic('eyeoff'), 'Disable ' + uniq.length),
    h('button', { class: 'fr-mini', title: 'Enable the actions in these results', onclick: () => frSetDisabled(uniq, false) }, ic('eye'), 'Enable'));
  if (FR.q) body.append(top);
  const list = h('div', { class: 'fr-list' }); body.append(list);
  if (!FR.q) return frEmpty(list);
  if (FR.err) { list.append(h('div', { class: 'fr-note err' }, FR.err)); return; }
  if (!FR.res.length) { list.append(h('div', { class: 'fr-note' }, 'Nothing matches', FRU.kind !== 'all' ? ` in ${FR_KINDS.find(k => k[0] === FRU.kind)[1].toLowerCase()}` : '', FRU.scope === 'sheet' ? ' on this sheet.' : '.', FRU.scope === 'sheet' ? h('button', { class: 'fr-link', onclick: () => { FRU.scope = 'all'; frSaveU(); frRender(true); } }, 'Search all sheets') : null)); return; }
  const groups = new Map();
  for (const s of FR.res) { const g = s.lay ? 'Layout · ' + s.lay.name : s.sh.name; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(s); }
  for (const [g, rows] of groups) {
    const allOn = rows.every(s => !FR.off.has(s.key));
    list.append(h('div', { class: 'fr-grp' },
      FRU.showR ? h('input', { type: 'checkbox', checked: allOn, title: 'Include these in Replace all', onchange: () => { rows.forEach(s => allOn ? FR.off.add(s.key) : FR.off.delete(s.key)); frRender(true); } }) : null,
      ic(rows[0].lay ? 'cube' : 'sheet'), h('b', null, g), h('span', { class: 'n' }, rows.reduce((n, s) => n + s.ms.length, 0))));
    for (const s of rows) list.append(frRow(s));
  }
  if (FR.more) list.append(h('div', { class: 'fr-note' }, 'Showing the first 1500 results. Narrow the search to see the rest.'));
}
function frRow(s) {
  const off = FR.off.has(s.key);
  const ctx = s.lay ? `${s.inst.type} · UID ${s.uid} · ${s.layer}` : (s.def ? (s.def === 'fn' ? 'function' : 'variable') + ' definition' : evSummary(s.ev)).slice(0, 80);
  const row = h('div', { class: 'fr-row' + (FR.res[FR.active] === s ? ' on' : '') + (off ? ' off' : '') + (s.act && s.act.disabled ? ' dis' : ''), title: s.bad || s.warn || '',
    onclick: e => { if (e.target.closest('input,button')) return; FR.active = FR.res.indexOf(s); frGo(s); document.querySelectorAll('#fr .fr-row').forEach(r => r.classList.toggle('on', r === row)); const c = $('#fr .fr-count'); if (c) c.textContent = frCountText(); } },
    FRU.showR ? h('input', { type: 'checkbox', checked: !off && !s.bad, disabled: !!s.bad, onchange: () => { off ? FR.off.delete(s.key) : FR.off.add(s.key); frRender(true); } }) : null,
    h('div', { class: 'fr-main' },
      h('div', { class: 'fr-top' }, h('span', { class: 'fr-k k-' + s.cat }, FR_BADGE[s.cat]), s.op && s.cat !== 'op' ? h('span', { class: 'fr-op' }, s.op) : null, s.field !== FR_BADGE[s.cat] ? h('span', { class: 'fr-f' }, s.field) : null, s.cat === 'op' && s.act ? h('span', { class: 'fr-f' }, (t => t ? 'on ' + t : 'no target')(c3Unlit(s.act.parameters[0]) ?? s.act.parameters[0])) : null,
        s.act && s.act.disabled ? h('span', { class: 'fr-tag' }, 'disabled') : null,
        s.bad ? h('span', { class: 'fr-tag bad' }, s.bad) : s.warn ? h('span', { class: 'fr-tag warn' }, s.warn) : null),
      h('div', { class: 'fr-snip' }, ...frSnippet(s)),
      h('div', { class: 'fr-ctx' }, ctx)),
    FRU.showR && !s.bad ? h('button', { class: 'fr-one', title: 'Replace this one', onclick: () => frReplace([s], true) }, ic('replace')) : null);
  row._s = s; return row;
}
function frSnippet(s) { // the text around the matches; with Replace open, old struck through and new beside it
  const t = s.text, out = []; const first = s.ms[0].index;
  const from = first > 46 ? first - 40 : 0; let i = from; const end = Math.min(t.length, Math.max(first + 120, from + 150));
  if (from) out.push('…');
  for (const m of s.ms) {
    if (m.index < i) continue; if (m.index >= end) break;
    out.push(t.slice(i, m.index).replace(/\n/g, '⏎'));
    if (FRU.showR && !s.bad) out.push(h('del', null, m[0]), h('ins', null, frRepl(m)));
    else out.push(h('mark', null, m[0]));
    i = m.index + m[0].length;
  }
  out.push(t.slice(i, end).replace(/\n/g, '⏎')); if (end < t.length) out.push('…');
  return out;
}
function frEmpty(list) { // nothing typed: ways in
  const tip = (k, d) => h('div', { class: 'fr-tip' }, h('kbd', null, k), h('span', null, d));
  list.append(h('div', { class: 'fr-hello' },
    h('p', null, 'Search every event sheet: op names, targets, params, function calls, variables, condition values and comments. Pick a kind to narrow it down, and use ', h('b', null, 'in op'), ' to search one op’s params only, e.g. every PlayAnimation trigger.'),
    tip('Enter / ⇧Enter', 'next / previous result'), tip('⌥' + MOD + 'F', 'open Replace'), tip(MOD + 'Enter', 'replace all (one undo step)'),
    tip('F12 · ' + MOD + '-click', 'go to definition'), tip('⇧F12', 'find references of the selection'), tip(MOD + '[ / ' + MOD + ']', 'back / forward after a jump')));
  if (S.ix.ops.size) {
    list.append(h('div', { class: 'fr-sub' }, 'Ops in this project'));
    const top = [...S.ix.ops].sort((a, b) => b[1] - a[1]).slice(0, 24);
    list.append(h('div', { class: 'fr-cloud' }, ...top.map(([n, c]) => h('button', { onclick: () => openFind({ q: n, kind: 'op', ww: true, scope: 'all' }) }, n, h('small', null, c)))));
  }
}

/* ---------- replace, bulk enable / disable ---------- */
function frReplace(list, one) {
  if (!FRU.showR && !one) return;
  list = list.filter(s => !s.bad && s.set && (one || !FR.off.has(s.key)));
  const todo = list.map(s => [s, frAfter(s)]).filter(([s, a]) => a !== s.text);
  if (!todo.length) return toast('Nothing to replace');
  if (document.activeElement && document.activeElement.classList.contains('ed')) document.activeElement.blur();
  const names = [...new Set(todo.map(([s]) => s.sh.name))];
  if (!names.includes(S.cur.name)) names.push(S.cur.name);
  const n = todo.length;
  mutate(() => { for (const [s, a] of todo) s.set(a); }, { sheets: names, label: `Replaced “${FR.q}” → “${FR.r}”` + (n > 1 ? ` (${n})` : '') });
  toast(`Replaced ${n} place${n === 1 ? '' : 's'}` + (names.length > 1 ? ` in ${names.length} sheets` : ''), { icon: 'check', action: { label: 'Undo', fn: undo } });
}
function frSetDisabled(acts, on) {
  const todo = acts.filter(a => !!a.disabled !== on); if (!todo.length) return toast(on ? 'Already disabled' : 'Already enabled');
  mutate(() => { for (const a of todo) { if (on) a.disabled = true; else delete a.disabled; } }, { sheets: S.proj.sheets.map(s => s.name), label: `${on ? 'Disabled' : 'Enabled'} ${todo.length} action${todo.length === 1 ? '' : 's'}` });
  toast(`${on ? 'Disabled' : 'Enabled'} ${todo.length} action${todo.length === 1 ? '' : 's'}`, { icon: 'check', action: { label: 'Undo', fn: undo } });
}

/* ---------- Usage: what the project uses, and how often ---------- */
function frCounts() {
  const fnUses = n => (S.ix.calls.get(n) || []).length + (S.ix.tokens.get('§fn:' + n) || 0);
  const objs = new Map(); for (const s of frSites(S.proj.sheets)) if (s.cat === 'obj') { const v = s.get(); if (v) objs.set(v, (objs.get(v) || 0) + 1); }
  return {
    op: [...S.ix.ops],
    fn: [...S.ix.funcs.keys()].filter(n => !BRIDGE.test(n)).map(n => [n, fnUses(n)]),
    var: [...S.ix.vars.keys()].map(n => [n, S.ix.tokens.get(n) || 0]),
    obj: [...objs],
  };
}
function frUsageTab(body) {
  const C = frCounts();
  if (!FR.uq) FR.uq = '';
  const q = h('input', { class: 'fr-q fr-uq', placeholder: 'Filter', value: FR.uq, spellcheck: 'false', oninput: e => { FR.uq = e.target.value; frRender(true); } });
  body.append(h('div', { class: 'fr-fields' }, h('div', { class: 'fr-inputs' }, h('div', { class: 'fr-line' }, q))));
  const list = h('div', { class: 'fr-list' }); body.append(list);
  const f = FR.uq.trim().toLowerCase();
  const sec = (title, kind, rows, icon, color) => {
    rows = rows.filter(([n]) => !f || n.toLowerCase().includes(f)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const max = Math.max(1, ...rows.map(r => r[1])); const unused = rows.filter(r => !r[1]).length;
    list.append(h('div', { class: 'fr-grp' }, ic(icon), h('b', null, title), h('span', { class: 'n' }, rows.length), unused ? h('span', { class: 'fr-tag warn' }, `${unused} unused`) : null));
    for (const [n, c] of rows.slice(0, 400)) list.append(h('button', { class: 'fr-use' + (c ? '' : ' zero'), title: c ? `Find all ${c} use${c === 1 ? '' : 's'}` : 'Not used by any event sheet', onclick: () => openFind({ q: n, kind, ww: true, scope: 'all' }) },
      h('span', { class: 'nm', style: color ? { '--c': color(n) } : null }, n), h('span', { class: 'bar' }, h('i', { style: { width: (c / max * 100) + '%' } })), h('span', { class: 'c' }, c || '—')));
  };
  sec('Ops', 'op', C.op, 'layers', n => { const i = opInfo(n); return i ? groupColor(i.g) : 'var(--err)'; });
  sec('Functions', 'fn', C.fn, 'fn');
  sec('Variables', 'var', C.var, 'var');
  sec('Objects', 'obj', C.obj, 'cube');
}

/* ---------- Clean-up: things nothing uses, events that do nothing, disabled leftovers ---------- */
function frCleanup() {
  const ix = S.ix; const G = { fn: [], var: [], empty: [], dis: [] };
  const used = n => ix.tokens.get(n) || 0;
  for (const sh of S.proj.sheets) walkEvents(sh.data.events, (ev, arr) => {
    if (ev.eventType === 'function-block' && !BRIDGE.test(ev.functionName)) {
      const n = ev.functionName, tm = /^Timer_([A-Za-z0-9_\-]+)_\d+$/i.exec(n);
      if (!(ix.calls.get(n) || []).length && !used(n) && !used('§fn:' + n) && !(tm && used(tm[1]))) G.fn.push({ sh, ev, arr, obj: ev, label: 'ƒ ' + n });
    }
    if (ev.eventType === 'variable' && !used(ev.name)) G.var.push({ sh, ev, arr, obj: ev, label: ev.name });
    if ((ev.eventType === 'block' || ev.eventType === 'function-block') && !(ev.actions || []).length && !(ev.children || []).length && !isElse(ev) && !BRIDGE.test(ev.functionName || ''))
      G.empty.push({ sh, ev, arr, obj: ev, label: evSummary(ev) });
    if (ev.disabled) G.dis.push({ sh, ev, arr, obj: ev, label: evSummary(ev) + '  (whole event)' });
    for (const a of ev.actions || []) if (a.disabled) G.dis.push({ sh, ev, arr: ev.actions, obj: a, label: actText(a) });
  });
  return G;
}
function frCleanTab(body) {
  const G = frCleanup();
  const list = h('div', { class: 'fr-list' }); body.append(list);
  list.append(h('div', { class: 'fr-hello' }, h('p', null, 'Things no event sheet uses. Unity can still use a variable or function by name (linkage listeners, C# code), so check before deleting. Every delete is one undo step.')));
  const sec = (title, desc, rows, icon, what) => {
    list.append(h('div', { class: 'fr-grp' }, ic(icon), h('b', null, title), h('span', { class: 'n' }, rows.length), h('span', { class: 'sp' }),
      rows.length > 1 ? h('button', { class: 'fr-mini danger', onclick: () => frDelete(rows, title.toLowerCase()) }, ic('trash'), 'Delete all') : null));
    if (!rows.length) { list.append(h('div', { class: 'fr-note ok' }, ic('check'), 'Nothing here')); return; }
    list.append(h('div', { class: 'fr-desc' }, desc));
    for (const r of rows.slice(0, 300)) list.append(h('div', { class: 'fr-row', onclick: e => { if (!e.target.closest('button')) jumpTo(r.sh, r.obj); } },
      h('div', { class: 'fr-main' }, h('div', { class: 'fr-snip mono' }, r.label), h('div', { class: 'fr-ctx' }, r.sh.name)),
      h('button', { class: 'fr-one', title: 'Delete ' + what, onclick: () => frDelete([r], what) }, ic('trash'))));
  };
  sec('Unused functions', 'Never called by an action, and their name appears in no op params.', G.fn, 'fn', 'function');
  sec('Unused variables', 'Never read or set by a condition, action or op.', G.var, 'var', 'variable');
  sec('Events that do nothing', 'No actions and no sub-events.', G.empty, 'cube', 'event');
  sec('Disabled', 'Switched off. The converter skips them.', G.dis, 'eyeoff', 'item');
}
async function frDelete(rows, what) {
  if (rows.length > 1 && !(await confirmBox(`Delete ${rows.length} ${what}?`, 'They are removed from every sheet. You can undo it.', 'Delete'))) return;
  const names = [...new Set([S.cur.name, ...rows.map(r => r.sh.name)])];
  mutate(() => { for (const r of rows) { const i = r.arr.indexOf(r.obj); if (i >= 0) r.arr.splice(i, 1); } if (S.sel && rows.some(r => r.obj === S.sel.obj)) S.sel = null; },
    { sheets: names, label: rows.length === 1 ? `Deleted ${rows[0].label.slice(0, 50)}` : `Deleted ${rows.length} ${what}` });
  toast(`Deleted ${rows.length}`, { icon: 'check', action: { label: 'Undo', fn: undo } });
}

/* =========================================================================================
   code navigation
   ========================================================================================= */
function defTarget(ref) { // what "go to definition" does for this item, or null
  if (!ref || !ref.obj) return null;
  const o = ref.obj;
  const fn = n => S.ix.funcs.has(n) ? () => { const f = S.ix.funcs.get(n); jumpTo(f.sheet, f.ev); } : null;
  const vr = n => S.ix.vars.has(n) ? () => { const v = S.ix.vars.get(n); jumpTo(v.sheet, v.ev); } : null;
  if (ref.kind === 'action') {
    if (o.callFunction && !isBridge(o)) return fn(o.callFunction);
    if (isBridge(o)) { const t = c3Unlit((o.parameters || [])[2]) || ''; const n = [...t.matchAll(/"([A-Za-z_]\w*)"/g)].map(m => m[1]).find(n => S.ix.funcs.has(n)); if (n) return fn(n); const op = c3Unlit((o.parameters || [])[1]); return op && opInfo(op) ? () => showOpDoc(op) : null; }
    return o.parameters && typeof o.parameters.variable === 'string' ? vr(o.parameters.variable) : null;
  }
  if (ref.kind === 'cond') return o.parameters && typeof o.parameters.variable === 'string' ? vr(o.parameters.variable) : null;
  return null;
}
function showOpDoc(op) {
  if (S.layout === 'unity') { U.pf = 'ops'; showBottom('project'); selectAsset({ type: 'op', name: op }); }
  else { S.guideOp = op; S.sideTab = 'guide'; showSide(true); renderSide(); }
}
function refTarget(ref) { // the name "find references" searches for
  const o = ref && ref.obj; if (!o) return null;
  if (ref.kind === 'event' && o.eventType === 'function-block') return { q: o.functionName, kind: 'fn' };
  if (ref.kind === 'var') return { q: o.name, kind: 'var' };
  if (ref.kind === 'action' && o.callFunction && !isBridge(o)) return { q: o.callFunction, kind: 'fn' };
  if (ref.kind === 'action' && isBridge(o)) { const op = c3Unlit((o.parameters || [])[1]); if (op) return { q: op, kind: 'op' }; }
  if ((ref.kind === 'action' || ref.kind === 'cond') && o.parameters && typeof o.parameters.variable === 'string' && o.parameters.variable) return { q: o.parameters.variable, kind: 'var' };
  return null;
}
function findRefs(ref) { const t = refTarget(ref); if (!t) return toast('Select a function, variable, call or op first'); openFind({ ...t, ww: true, scope: 'all', replace: false }); }
function goDef(ref) { const f = defTarget(ref); if (f) { f(); return true; } const t = refTarget(ref); if (t) { findRefs(ref); return true; } return false; }

/* back / forward through jumps, like an IDE */
S.navB = []; S.navF = [];
function navHere() {
  if (!S.cur) return null; const r = S.sel;
  const sid = r && ((r.obj && r.obj.sid) || (r.ev && r.ev.sid)) || null;
  return { sheet: S.cur.name, sid };
}
function navPush() {
  const here = navHere(); if (!here) return;
  const t = S.navB[S.navB.length - 1]; if (t && t.sheet === here.sheet && t.sid === here.sid) return;
  S.navB.push(here); if (S.navB.length > 100) S.navB.shift(); S.navF = [];
}
function navGo(back) {
  const from = back ? S.navB : S.navF, to = back ? S.navF : S.navB;
  const loc = from.pop(); if (!loc) return toast(back ? 'Nothing to go back to' : 'Nothing to go forward to');
  const here = navHere(); if (here) to.push(here);
  const sh = sheetByName(loc.sheet); if (!sh) return;
  if (sh !== S.cur) switchSheet(sh);
  const r = loc.sid && refBySid(loc.sid);
  if (r) jumpTo(sh, r.obj, { nav: false });
}

/* Extract to function: move an event's actions (or one action and the ones below it) into a new function */
async function extractFn(ref) {
  let ev, from;
  if (ref.kind === 'event') { ev = ref.obj; from = 0; } else if (ref.kind === 'action') { ev = ref.ev; from = ev ? ev.actions.indexOf(ref.obj) : -1; }
  if (!ev || !ev.actions || from < 0 || from >= ev.actions.length) return toast('No actions to extract', { err: true });
  const n = ev.actions.length - from;
  let base = 'NewFunction', i = 1; while (S.ix.funcs.has(base + (i > 1 ? i : ''))) i++;
  const name = await promptBox('Extract to function', `Moves ${n === 1 ? 'this action' : `${n} actions`} into a new function, right after this event, and calls it from here.`, base + (i > 1 ? i : ''), 'Extract');
  if (!name) return;
  if (!IDENT.test(name)) return toast('Use letters, digits and _ only', { err: true });
  if (S.ix.funcs.has(name)) return toast(`A function called “${name}” already exists`, { err: true });
  const arr = S.cur.data.events; let top = ev;
  walkEvents(arr, e => { if (e.children && contains(e, ev) && arr.includes(e)) top = e; });
  let fn;
  mutate(() => {
    const moved = ev.actions.splice(from, n);
    ev.actions.push({ callFunction: name, sid: newSid() });
    fn = { functionName: name, functionDescription: '', functionCategory: '', functionReturnType: 'none', functionCopyPicked: false, functionIsAsync: false, functionParameters: [],
      eventType: 'function-block', conditions: [], actions: moved, sid: newSid(), children: [] };
    arr.splice(arr.indexOf(top) + 1, 0, fn);
    S.sel = { kind: 'event', obj: fn, arr };
  }, { label: `Extracted ${n} action${n === 1 ? '' : 's'} into ${name}` });
  jumpTo(S.cur, fn);
}

/* extra items for every right-click menu (Studio and Unity) */
function smartItems(ref) {
  if (!ref || !ref.obj) return [];
  const out = []; const d = defTarget(ref), t = refTarget(ref); const o = ref.obj;
  if (d) out.push({ label: 'Go to definition', icon: 'right', hint: 'F12', onClick: d });
  if (t) out.push({ label: t.kind === 'op' ? `Find every ${t.q}` : `Find references to ${t.q}`, icon: 'search', hint: '⇧F12', onClick: () => findRefs(ref) });
  if (ref.kind === 'action' && isBridge(o)) { const tg = c3Unlit((o.parameters || [])[0]); if (tg) out.push({ label: `Find uses of ${tg}`, icon: 'cube', onClick: () => openFind({ q: tg, kind: 'obj', ww: true, scope: 'all', replace: false }) }); }
  if ((ref.kind === 'event' && (o.actions || []).length && o.eventType !== 'variable') || (ref.kind === 'action' && ref.ev))
    out.push({ label: 'Extract to function…', icon: 'fn', desc: ref.kind === 'action' ? 'This action and the ones below it' : 'All of this event’s actions', onClick: () => extractFn(ref) });
  if (['event', 'action', 'var', 'comment'].includes(ref.kind)) out.push({ label: 'Copy as text', icon: 'clipboard', desc: 'Readable pseudo-code, for chat or docs', onClick: () => copyText(ref) });
  return out.length ? [...out, 'sep'] : [];
}

/* ---------- keys and ⌘-click ---------- */
document.addEventListener('keydown', e => {
  if (!S.proj || $('#lv') || $('#modal') || $('#pal')) return;
  const mod = e.metaKey || e.ctrlKey;
  const inField = e.target.closest && e.target.closest('input,textarea,[contenteditable]');
  if (mod && (e.code === 'KeyF' || e.key.toLowerCase() === 'f' || e.key === 'ƒ')) { e.preventDefault(); openFind({ scope: e.shiftKey ? 'all' : (e.altKey ? undefined : 'sheet'), replace: e.altKey ? true : undefined }); return; }
  if (e.key === 'F12') { e.preventDefault(); if (e.shiftKey) findRefs(S.sel); else if (!goDef(S.sel)) toast('Nothing to go to: select a call, op or variable'); return; }
  if (inField) return;
  const br = e.code === 'BracketLeft' || e.key === '[' ? -1 : e.code === 'BracketRight' || e.key === ']' ? 1 : 0;
  if ((mod && br) || (e.altKey && !mod && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))) {
    e.preventDefault(); navGo(br < 0 || e.key === 'ArrowLeft');
  }
});
let frEatClick = false;
document.addEventListener('mousedown', e => {
  if (!S.proj || !(e.metaKey || e.ctrlKey) || e.button !== 0 || $('#lv')) return;
  let n = e.target; while (n && !n._ref) n = n.parentElement;
  const ref = n && n._ref; const d = ref && defTarget(ref);
  if (!d) return;
  e.preventDefault(); e.stopPropagation(); frEatClick = true; d();
}, true);
document.addEventListener('click', e => { if (frEatClick) { frEatClick = false; e.preventDefault(); e.stopPropagation(); } }, true);
