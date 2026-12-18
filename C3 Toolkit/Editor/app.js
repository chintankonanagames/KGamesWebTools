/* C3 Studio — a code-style editor for Construct 3 event sheets (unzipped .c3p folders).
   Reads project.c3proj + eventSheets/objectTypes/families, renders each sheet as readable
   WHEN / IF / ELSE / FUNCTION blocks, edits in place and writes the JSON back with tabs,
   byte-compatible with what Construct saves. Op docs come from ../Learn/ops.js (window.OPS). */
'use strict';

/* =========================================================================================
   tiny helpers
   ========================================================================================= */
const $ = (s, r = document) => r.querySelector(s);
const ICONS = {
  logo: '<path d="M8 6l-5 6 5 6M16 6l5 6-5 6M13.5 4l-3 16"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  save: '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8M7 21v-7h10v7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  sheet: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  fn: '<path d="M9 20c2 0 3-1 3.5-4l2-9C15 4 16 3 18 3M7 10h9"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>', down: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  right: '<path d="M5 12h14M12 5l7 7-7 7"/>', left: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  var: '<path d="M7 4c-2 2-3 5-3 8s1 6 3 8M17 4c2 2 3 5 3 8s-1 6-3 8M9 9l6 6M15 9l-6 6"/>',
  note: '<path d="M4 4h16v12H8l-4 4z"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  goto: '<path d="M7 17L17 7M8 7h9v9"/>',
  grip: '<circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/>',
};
const ic = (n, extra = '') => { const t = document.createElement('template'); t.innerHTML = `<svg class="i ${extra}" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`; return t.content.firstChild; };

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') { for (const sk in v) { if (sk.startsWith('--')) { if (v[sk] != null && v[sk] !== '') el.style.setProperty(sk, v[sk]); } else el.style[sk] = v[sk]; } }
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) { if (c == null || c === false) continue; el.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return el;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const NUMRE = /^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? '⌘' : 'Ctrl';

/* =========================================================================================
   C3 expressions, bridge params and a relaxed JSON value model
   ========================================================================================= */
const BRIDGE = /^execute_bundle_operation\d*$/;
const isBridge = a => !!(a && a.callFunction && BRIDGE.test(a.callFunction));
// One C3 string literal → its text; anything else (concatenation, numbers, vars) → null.
function c3Unlit(raw) {
  if (typeof raw !== 'string') return null;
  const t = raw.trim();
  if (t.length < 2 || t[0] !== '"' || t[t.length - 1] !== '"') return null;
  const inner = t.slice(1, -1); let out = '';
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '"') { if (inner[i + 1] === '"') { out += '"'; i++; } else return null; }
    else out += inner[i];
  }
  return out;
}
const c3Lit = s => '"' + String(s).replace(/"/g, '""') + '"';

// Value model keeps number text (1.0 stays 1.0) and bare expressions ({"Phase":tmp_x}).
//   string | true | false | null | {t:'num',raw} | {t:'expr',raw} | {t:'obj',entries:[[k,v]]} | {t:'arr',items:[]}
function parseRelaxed(src) {
  const s = src; let i = 0;
  const fail = m => { throw new Error(m + ' at ' + i); };
  const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  function str() {
    let j = i + 1;
    while (j < s.length && s[j] !== '"') { if (s[j] === '\\') j++; j++; }
    if (j >= s.length) fail('unterminated string');
    const v = JSON.parse(s.slice(i, j + 1)); i = j + 1; return v;
  }
  function val() {
    ws(); const c = s[i];
    if (c === '{') {
      i++; const entries = []; ws();
      if (s[i] === '}') { i++; return { t: 'obj', entries }; }
      for (;;) {
        ws(); if (s[i] !== '"') fail('expected key'); const k = str(); ws();
        if (s[i] !== ':') fail('expected :'); i++;
        entries.push([k, val()]); ws();
        if (s[i] === ',') { i++; continue; }
        if (s[i] === '}') { i++; break; }
        fail('expected , or }');
      }
      return { t: 'obj', entries };
    }
    if (c === '[') {
      i++; const items = []; ws();
      if (s[i] === ']') { i++; return { t: 'arr', items }; }
      for (;;) {
        items.push(val()); ws();
        if (s[i] === ',') { i++; continue; }
        if (s[i] === ']') { i++; break; }
        fail('expected , or ]');
      }
      return { t: 'arr', items };
    }
    if (c === '"') return str();
    const start = i; let depth = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '"') { i++; while (i < s.length && s[i] !== '"') { if (s[i] === '\\') i++; i++; } i++; continue; }
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') { if (depth === 0) break; depth--; }
      else if ((ch === ',' || ch === '}') && depth === 0) break;
      i++;
    }
    const raw = s.slice(start, i).trim();
    if (!raw) fail('expected value');
    if (NUMRE.test(raw)) return { t: 'num', raw };
    if (raw === 'true') return true; if (raw === 'false') return false; if (raw === 'null') return null;
    return { t: 'expr', raw };
  }
  const v = val(); ws(); if (i < s.length) fail('unexpected text'); return v;
}
function ser(v) {
  if (v === null) return 'null';
  if (v === true || v === false) return String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') return String(v);
  if (v.t === 'num' || v.t === 'expr') return v.raw;
  if (v.t === 'obj') return '{' + v.entries.map(([k, x]) => JSON.stringify(k) + ':' + ser(x)).join(',') + '}';
  if (v.t === 'arr') return '[' + v.items.map(ser).join(',') + ']';
  return 'null';
}
const isPrim = v => v === null || typeof v !== 'object' || v.t === 'num' || v.t === 'expr';
function toModel(js) { // plain JS (ops.js examples) → value model
  if (js === null || js === undefined) return null;
  if (typeof js === 'boolean') return js;
  if (typeof js === 'number') return { t: 'num', raw: String(js) };
  if (typeof js === 'string') { const m = /^__F(-?[\d.]+)__$/.exec(js); return m ? { t: 'num', raw: m[1] } : js; }
  if (Array.isArray(js)) return { t: 'arr', items: js.map(toModel) };
  return { t: 'obj', entries: Object.entries(js).map(([k, v]) => [k, toModel(v)]) };
}
const PRIMARY = { PlayAnimation: 'trigger', PlayHaptic: 'pattern', PlayAudio: 'audioUrl', StartTimer: 'timerId', AddToCollection: 'collectionId', ResetCollection: 'collectionId', SetText: 'text', setText: 'text', LoadLevel: 'levelId', loadLevel: 'levelId', SetClickable: 'value' };
const primaryKey = op => PRIMARY[op] || 'value';

function parseBridgeParams(raw) {
  if (raw === undefined || raw === null) return { mode: 'empty' };
  if (typeof raw !== 'string') return { mode: 'expr', expr: String(raw) };
  const lit = c3Unlit(raw);
  if (lit === null) return raw.trim() === '' ? { mode: 'empty' } : { mode: 'expr', expr: raw };
  const t = lit.trim();
  if (!t) return { mode: 'empty' };
  if (t[0] === '{' && t[t.length - 1] === '}') {
    let strict = true; try { JSON.parse(t); } catch { strict = false; }
    try { return { mode: 'obj', v: parseRelaxed(t), strict }; } catch (e) { return { mode: 'bare', value: lit, err: e.message }; }
  }
  return { mode: 'bare', value: lit };
}
function serBridgeParams(pm) {
  if (pm.mode === 'empty') return '""';
  if (pm.mode === 'expr') return pm.expr;
  if (pm.mode === 'bare') return c3Lit(pm.value);
  return pm.v.entries.length ? c3Lit(ser(pm.v)) : '""';
}
const primToModel = s => (s === 'true' ? true : s === 'false' ? false : NUMRE.test(s.trim()) ? { t: 'num', raw: s.trim() } : s);

/* =========================================================================================
   op catalogue (ops.js)
   ========================================================================================= */
const OPS = (window.OPS || []).slice().sort((a, b) => a.n.localeCompare(b.n));
const OPMAP = new Map(OPS.map(o => [o.n.toLowerCase(), o]));
const opInfo = n => (n ? OPMAP.get(String(n).toLowerCase()) : null) || null;
// A reference param name can list several keys: "x / y", "sound / group", "point1..N".
const pnames = n => String(n).replace(/\(.*?\)/g, '').split(/[\/,]/).map(w => w.trim()).filter(w => /^[A-Za-z_]\w*(\.\.N)?$/.test(w));
const pmatch = (n, k) => pnames(n).some(w => w.endsWith('..N') ? new RegExp('^' + w.slice(0, -4) + '\\d+$').test(k) : w === k);
// Keys the converter lifts out of any op's params onto the op itself.
const LIFTED = {
  TargetCollectionId: 'Run the op once per object in this collection (the converter moves it onto the op)',
  collectionOrder: '"ascending" (default) or "descending" (the converter moves it onto the op)',
  collectionIntervalMs: 'Gap between objects; 0 runs them all at once (the converter moves it onto the op)',
};
function pdefFor(info, k) {
  if (LIFTED[k]) return [k, 'any op', '—', LIFTED[k]];
  const d = info && info.p.find(x => pmatch(x[0], k));
  return d ? [k, d[1], d[2], d[3]] : null;
}
// the reference's params as single keys, for pickers
const pkeys = info => !info ? [] : info.p.flatMap(x => pnames(x[0]).filter(w => !w.endsWith('..N')).map(w => [w, x[1], x[2], x[3]]));
const GROUP_COLORS = {
  'Transform': '#3b82f6', 'Tweens': '#0ea5b7', 'Animation': '#9b51e0', 'Audio': '#e0468b', 'Feedback': '#f2762e', 'Text & UI': '#12a594',
  'Variables': '#2f6fd1', 'Control flow': '#d4a106', 'Picking & loops': '#6aa30f', 'Collections': '#0f9f6e', 'Level flow': '#e5484d', 'Area & player': '#e2446c',
  'Physics': '#5b5bd6', 'Windows': '#8e4ec6', 'Rewards': '#e6a100', 'Timing': '#0b8fd6', 'Signals': '#c2399f', 'Interaction': '#30a46c', 'Reset': '#6f6e77', 'Slide': '#0d74ce', 'Bumpers': '#7a4fd6',
  'AJAX': '#64748b', 'JSON': '#64748b', 'Array': '#64748b', 'Dictionary': '#64748b', 'List': '#7c7c8a', 'Text input': '#7c7c8a', 'Browser': '#7c7c8a', 'Web elements': '#7c7c8a',
};
const groupColor = g => GROUP_COLORS[g] || '#8a8780';
const OPGROUPS = [...new Set(OPS.map(o => o.g))];
function exampleJson(ex) { return JSON.stringify(ex, null, 2).replace(/"__F(-?[\d.]+)__"/g, '$1'); }
function defaultFor(type, def) {
  const t = String(type || '').toLowerCase(); const d = String(def ?? '').trim();
  if (t.includes('op list')) return { t: 'arr', items: [] };
  if (/^(int\/)?bool/.test(t)) return d === 'true';
  if (t === 'object') return { t: 'obj', entries: [] };
  if (/int|float|number|ms|deg|px|^s$|0\.\.1| k/.test(t) && !t.includes('string')) return NUMRE.test(d) ? { t: 'num', raw: d } : { t: 'num', raw: '0' };
  if (d === '—' || d === '-' || d === '""') return '';
  return d.replace(/^"(.*)"$/, '$1');
}

/* =========================================================================================
   state
   ========================================================================================= */
const S = {
  proj: null, cur: null, sel: null, undo: [], redo: [], editSnap: null, collapsed: new Set(), ix: null,
  sideTab: 'guide', guideOp: null, probScope: 'sheet', outlineQ: '', clip: null, drag: null, exprMode: new WeakSet(), elMap: new Map(),
  layout: localStorage.getItem('c3s.layout') || 'unity', navcol: localStorage.getItem('c3s.navcol') === '1', editOrigin: 'sheet',
  histN: 0, histBase: 0, histTrim: false, histSaved: 0, editRef: null, dragOp: null,
};
const sheetByName = n => S.proj.sheets.find(s => s.name === n);
const serSheet = sh => JSON.stringify(sh.data, null, '\t');
const isDirty = sh => serSheet(sh) !== sh.base;
/* sheets and layouts with unsaved changes (layouts are tracked by the objects Layout View touched) */
const dirtyFiles = () => S.proj ? [...S.proj.sheets.filter(isDirty), ...(S.proj.layouts || []).filter(layDirty), ...(typeof pjDirty === 'function' ? pjDirty(S.proj) : [])] : [];

/* =========================================================================================
   event-sheet semantics
   ========================================================================================= */
const isElse = ev => ev && ev.eventType === 'block' && ev.conditions && ev.conditions[0] && ev.conditions[0].id === 'else';
const isTrigger = c => !!c && (/^on-/.test(c.id) || c.id === 'every-x-seconds' || c.id === 'every-tick');
function walkEvents(arr, fn, parent = null) {
  for (const ev of arr || []) { fn(ev, arr, parent); if (ev.children) walkEvents(ev.children, fn, ev); }
}
const CMP = ['=', '≠', '<', '≤', '>', '≥'];
const CMPWORD = ['equals', 'not equal', 'less than', 'less or equal', 'greater than', 'greater or equal'];
function newSid() {
  let s; do { s = Math.floor(100000000000000 + Math.random() * 899999999999999); } while (S.ix && S.ix.sids.has(s));
  if (S.ix) S.ix.sids.add(s); return s;
}
function resid(o) { // new sids for pasted / duplicated content
  if (Array.isArray(o)) o.forEach(resid);
  else if (o && typeof o === 'object') for (const k in o) { if (k === 'sid' && typeof o[k] === 'number') o[k] = newSid(); else resid(o[k]); }
  return o;
}
function condText(c) {
  const p = c.parameters || {}; const L = x => c3Unlit(x) ?? x;
  switch (c.id) {
    case 'on-start-of-layout': return 'Layout starts';
    case 'on-touched-object': return `Touch ${p.type || 'start'} on ${p.object}`;
    case 'is-touching-object': return `Touching ${p.object}`;
    case 'on-collision-with-another-object': return `${c.objectClass} collides with ${p.object}`;
    case 'is-overlapping-another-object': return `${c.objectClass} overlaps ${p.object}`;
    case 'on-completed': return `AJAX ${L(p.tag)} completed`;
    case 'on-error': return `AJAX ${L(p.tag)} failed`;
    case 'on-signal': return `Signal ${L(p.tag)}`;
    case 'every-x-seconds': return `Every ${p['interval-seconds']}s`;
    case 'compare-eventvar': return `${p.variable} ${CMP[p.comparison] || '?'} ${p.value}`;
    case 'compare-two-values': return `${p['first-value']} ${CMP[p.comparison] || '?'} ${p['second-value']}`;
    case 'else': return 'else';
    default: return `${c.objectClass} ${prettyId(c.id)}`;
  }
}
const prettyId = id => String(id || '').replace(/-/g, ' ');
function evSummary(ev) {
  if (ev.eventType === 'function-block') return 'ƒ ' + ev.functionName;
  if (ev.eventType === 'variable') return 'var ' + ev.name;
  if (ev.eventType === 'comment') return '// ' + (ev.text || '').slice(0, 60);
  const cs = (ev.conditions || []).filter(c => c.id !== 'else');
  if (!cs.length) return isElse(ev) ? 'else' : 'every tick';
  return (isElse(ev) ? 'else if ' : '') + cs.map(condText).join(' and ');
}

/* =========================================================================================
   project index + problems
   ========================================================================================= */
const TOKRE = /(?<![\w.$])[A-Za-z_]\w*/g;
function scanStrings(v, fn) {
  if (typeof v === 'string') fn(v);
  else if (Array.isArray(v)) v.forEach(x => scanStrings(x, fn));
  else if (v && typeof v === 'object') for (const k in v) scanStrings(v[k], fn);
}
function buildIndex() {
  const P = S.proj;
  const ix = { vars: new Map(), funcs: new Map(), calls: new Map(), ops: new Map(), tokens: new Map(), sids: new Set(), objs: new Set([...P.types.keys(), ...P.fams.keys()]) };
  const tok = s => { for (const m of s.matchAll(TOKRE)) ix.tokens.set(m[0], (ix.tokens.get(m[0]) || 0) + 1); };
  for (const sh of P.sheets) {
    walkEvents(sh.data.events, (ev, arr, parent) => {
      if (typeof ev.sid === 'number') ix.sids.add(ev.sid);
      if (ev.eventType === 'variable' && !ix.vars.has(ev.name)) ix.vars.set(ev.name, { sheet: sh, ev, local: !!parent });
      if (ev.eventType === 'function-block') ix.funcs.set(ev.functionName, { sheet: sh, ev });
      for (const c of ev.conditions || []) { if (c.sid) ix.sids.add(c.sid); scanStrings(c.parameters, tok); }
      for (const a of ev.actions || []) {
        if (a.sid) ix.sids.add(a.sid);
        if (isBridge(a)) { const op = c3Unlit((a.parameters || [])[1]); if (op) ix.ops.set(op, (ix.ops.get(op) || 0) + 1); }
        else if (a.callFunction) { if (!ix.calls.has(a.callFunction)) ix.calls.set(a.callFunction, []); ix.calls.get(a.callFunction).push({ sheet: sh, act: a, ev }); }
        scanStrings(a.parameters, tok);
        if (isBridge(a)) { const raw = (a.parameters || [])[2]; if (typeof raw === 'string') for (const m of raw.matchAll(/""([A-Za-z_]\w*)""/g)) { if (ix.funcs.has(m[1]) || true) { const k = '§fn:' + m[1]; ix.tokens.set(k, (ix.tokens.get(k) || 0) + 1); } } }
      }
    });
  }
  S.ix = ix;
}
const targetOk = t => t === '' || t[0] === '$' || t[0] === '@' || S.ix.objs.has(t) || S.ix.objs.has(t.split('/')[0]) || S.ix.vars.has(t);
function problemsFor(sh) {
  const out = []; const ix = S.ix;
  const P = (sev, msg, ev, obj) => out.push({ sev, msg, sheet: sh, ev, obj: obj || ev });
  walkEvents(sh.data.events, (ev, arr) => {
    if (isElse(ev)) {
      const prev = arr[arr.indexOf(ev) - 1];
      if (!prev || (prev.eventType !== 'block' && prev.eventType !== 'function-block')) P('warn', 'This Else has no event right above it to pair with', ev);
      if ((ev.conditions || []).length > 1) P('warn', 'Else-if: the converter drops conditions on an Else, so in Unity this runs as a plain else', ev);
    }
    if (ev.eventType === 'function-block' && ix.funcs.has(ev.functionName) && ix.funcs.get(ev.functionName).ev !== ev) P('error', `Another function is already called “${ev.functionName}” — Construct needs unique names`, ev);
    for (const c of ev.conditions || []) {
      if (c.id === 'compare-eventvar' && c.parameters && c.parameters.variable && !ix.vars.has(c.parameters.variable)) P('error', `Unknown variable “${c.parameters.variable}”`, ev, c);
    }
    for (const a of ev.actions || []) {
      if (a.disabled) continue;
      if (isBridge(a)) {
        const p = a.parameters || []; const op = c3Unlit(p[1]);
        if (!op) P('error', 'Unity op has no name', ev, a);
        else if (!opInfo(op)) P('warn', `“${op}” is not in the op reference (ops.js)`, ev, a);
        const tl = c3Unlit(p[0]); if (tl && !targetOk(tl)) P('warn', `Target “${tl}” is not an object type or family in this project`, ev, a);
        const pm = parseBridgeParams(p[2]);
        if (pm.mode === 'bare' && pm.err) P('warn', `${op}: params look like JSON but don't parse — the converter passes them as one value`, ev, a);
        if (pm.mode === 'obj' && !pm.strict && op && !ANIM_PAYLOAD.has(op.toLowerCase())) P('warn', `${op}: params use bare values, so they are not valid JSON — the converter passes them as one value`, ev, a);
      } else if (a.callFunction) {
        if (!ix.funcs.has(a.callFunction)) P('error', `Calls “${a.callFunction}”, which doesn't exist`, ev, a);
      } else if (a.parameters && /eventvar/.test(a.id || '') && a.parameters.variable !== undefined && !ix.vars.has(a.parameters.variable)) {
        P('error', `Unknown variable “${a.parameters.variable}”`, ev, a);
      }
    }
  });
  return out;
}
const allProblems = () => S.proj.sheets.flatMap(problemsFor);
const ANIM_PAYLOAD = new Set(['playanimation', 'setvideostage']); // read {"Param":value} as animator payload

/* =========================================================================================
   history (undo / redo) + change propagation
   ========================================================================================= */
const snap = names => names.map(n => ({ n, j: JSON.stringify(sheetByName(n).data) }));
function pushUndo(e) {
  e.id = e.id || ++S.histN; e.t = e.t || Date.now(); e.sheet = e.sheet || S.cur.name;
  S.undo.push(e); if (S.undo.length > 400) { S.undo.shift(); S.histTrim = true; }
  S.redo = [];
}
function mutate(fn, opts = {}) {
  const names = opts.sheets || [S.cur.name];
  const tb = tally(S.cur.data.events), selBefore = S.sel;
  const e = snap(names);
  const r = fn();
  if (r === false) return;
  e.label = opts.label || autoLabel(tb, tally(S.cur.data.events), selBefore);
  pushUndo(e); changed(opts.render !== false);
}
function beginEdit() { if (!S.editSnap) S.editSnap = { name: S.cur.name, s: snap([S.cur.name]), ref: S.editRef || S.sel }; }
function endEdit() {
  const e = S.editSnap; S.editSnap = null;
  if (e && sheetByName(e.name) && e.s[0].j !== JSON.stringify(sheetByName(e.name).data)) { e.s.label = 'Edited ' + refText(e.ref); e.s.sheet = e.name; pushUndo(e.s); changed(false, S.editOrigin); }
}
/* history labels: what a change did, worked out from before / after counts */
function tally(events) {
  const t = { ev: 0, act: 0, cond: 0, v: 0, cm: 0 };
  walkEvents(events, ev => { if (ev.eventType === 'variable') t.v++; else if (ev.eventType === 'comment') t.cm++; else t.ev++; t.act += (ev.actions || []).length; t.cond += (ev.conditions || []).length; });
  return t;
}
function refText(r) {
  const o = r && r.obj; if (!o) return 'sheet';
  let t;
  if (r.kind === 'action') t = isBridge(o) ? (c3Unlit(o.parameters[1]) || 'op') + (c3Unlit(o.parameters[0]) ? ' on ' + c3Unlit(o.parameters[0]) : '') : o.callFunction ? 'call ' + o.callFunction : o.type === 'comment' ? 'note' : prettyId(o.id || 'action');
  else if (r.kind === 'var') t = o.name;
  else if (r.kind === 'comment') t = 'comment';
  else if (r.kind === 'cond') t = 'condition';
  else if (r.kind === 'event') t = o.eventType === 'function-block' ? o.functionName : evSummary(o);
  else t = 'item';
  return t.length > 60 ? t.slice(0, 58) + '…' : t;
}
function autoLabel(b, a, selBefore) {
  const d = k => a[k] - b[k];
  if (d('ev') > 0) return 'Added ' + (S.sel && S.sel.kind === 'event' && (S.sel.obj.conditions || []).length ? refText(S.sel) : S.sel && S.sel.obj && S.sel.obj.eventType === 'function-block' ? 'function ' + S.sel.obj.functionName : 'event');
  if (d('ev') < 0) return 'Deleted ' + (selBefore && selBefore.kind === 'event' ? refText(selBefore) : 'event');
  if (d('v') > 0) return 'Added variable'; if (d('v') < 0) return 'Deleted variable ' + (selBefore && selBefore.kind === 'var' ? selBefore.obj.name : '');
  if (d('cm') > 0) return 'Added comment'; if (d('cm') < 0) return 'Deleted comment';
  if (d('act') > 0) return 'Added ' + (S.sel && S.sel.kind === 'action' ? refText(S.sel) : 'action');
  if (d('act') < 0) return 'Removed ' + (selBefore && selBefore.kind === 'action' ? refText(selBefore) : 'action');
  if (d('cond') > 0) return 'Added condition'; if (d('cond') < 0) return 'Removed condition';
  return 'Changed ' + refText(selBefore);
}
/* step through history: one step = undo / redo; historyGo(-3) goes back three steps at once */
function stepRaw(from, to) {
  const e = from.pop(); if (!e) return false;
  if (e.layout) { const lay = layoutByName(e.layout); if (lay) lvApply(lay, e.items, from === S.undo ? 'b' : 'a'); to.push(e); return true; } // one Layout View OK
  const s = snap(e.map(x => x.n)); s.label = e.label; s.t = e.t; s.sheet = e.sheet; s.id = e.id; to.push(s);
  for (const x of e) sheetByName(x.n).data = JSON.parse(x.j);
  const sh = sheetByName(e[0].n); if (sh !== S.cur) S.cur = sh;
  return true;
}
function historyGo(steps) {
  if (!steps) return;
  if (document.activeElement && document.activeElement.classList.contains('ed')) document.activeElement.blur();
  const keep = S.sel && S.sel.obj && S.sel.obj.sid, keepLock = S.lock && S.lock.obj && S.lock.obj.sid;
  const up = S.sel && (S.sel.ev || S.sel.parentEv); const keepUp = up && up.sid; // fall back to the parent if the item goes away
  const back = steps < 0;
  for (let n = Math.abs(steps); n > 0; n--) if (!stepRaw(back ? S.undo : S.redo, back ? S.redo : S.undo)) break;
  S.sel = (keep && refBySid(keep)) || (keepUp && refBySid(keepUp)) || null; // keep the selection across undo, like Unity
  if (S.lock) S.lock = keepLock ? refBySid(keepLock) : null;
  changed(true);
}
function travel(from, to) {
  if (document.activeElement && document.activeElement.classList.contains('ed')) document.activeElement.blur();
  if (!from.length) return toast('Nothing to ' + (from === S.undo ? 'undo' : 'redo'));
  historyGo(from === S.undo ? -1 : 1);
}
function refBySid(sid) {
  let r = null;
  walkEvents(S.cur.data.events, (ev, arr, parentEv) => {
    if (r) return;
    if (ev.sid === sid) r = { kind: ev.eventType === 'variable' ? 'var' : ev.eventType === 'comment' ? 'comment' : 'event', obj: ev, arr, parentEv };
    else for (const a of ev.actions || []) if (a.sid === sid) { r = { kind: 'action', obj: a, arr: ev.actions, ev }; break; }
  });
  return r;
}
const undo = () => travel(S.undo, S.redo);
const redo = () => travel(S.redo, S.undo);
let navTimer = 0;
function changed(render, origin) {
  buildIndex();
  if (render) renderSheet();
  // Unity mode shows an action twice (code view + Inspector), each with its own parsed params:
  // after a typed edit in one, rebuild the other right away so it never writes stale params back.
  else if (S.layout === 'unity' && origin === 'insp') renderSheet();
  else if (S.layout === 'unity' && origin === 'sheet') renderInspector();
  clearTimeout(navTimer); navTimer = setTimeout(() => { renderNav(); renderHeader(); renderSide(); }, render ? 0 : 60);
  if (typeof frRefresh === 'function') frRefresh(); // keep Find results current
  scheduleBackup(); setTitle();
}

/* =========================================================================================
   loading projects
   ========================================================================================= */
const flatItems = f => !f ? [] : [...(f.items || []).filter(x => typeof x === 'string'), ...(f.subfolders || []).flatMap(flatItems)];
function buildProject(c3proj, files, src) {
  const sheets = []; const types = new Map(); const fams = new Map(); const layouts = [];
  for (const [path, text] of Object.entries(files)) {
    const [dir, file] = path.split('/');
    let data; try { data = JSON.parse(text); } catch { continue; }
    if (dir === 'eventSheets' && Array.isArray(data.events)) sheets.push({ name: data.name || file.replace(/\.json$/, ''), file, orig: text, data });
    else if (dir === 'objectTypes') types.set(data.name || file.replace(/\.json$/, ''), data);
    else if (dir === 'families') fams.set(data.name || file.replace(/\.json$/, ''), data);
    else if (dir === 'layouts' && Array.isArray(data.layers)) layouts.push({ name: data.name || file.replace(/\.json$/, ''), file, orig: text, data });
  }
  const order = flatItems(c3proj.eventSheets);
  sheets.sort((a, b) => { const ia = order.indexOf(a.name), ib = order.indexOf(b.name); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.name.localeCompare(b.name); });
  if (!sheets.length) throw new Error('No event sheets found in eventSheets/.');
  const lorder = flatItems(c3proj.layouts); layouts.sort((a, b) => lorder.indexOf(a.name) - lorder.indexOf(b.name));
  for (const sh of sheets) sh.base = JSON.stringify(sh.data, null, '\t'); // what "unchanged" looks like, whatever the file's own formatting
  return { name: c3proj.name || 'C3 project', c3proj, sheets, types, fams, layouts, src };
}
function openProject(P) {
  S.proj = P; S.cur = P.sheets.find(s => s.name === localStorage.getItem('c3s.sheet.' + P.name)) || P.sheets[0];
  S.undo = []; S.redo = []; S.histBase = Date.now(); S.histTrim = false; S.histSaved = 0; S.sel = null; S.collapsed = new Set(JSON.parse(localStorage.getItem('c3s.col.' + P.name) || '[]'));
  buildIndex();
  $('#welcome').classList.add('hide'); $('#app').classList.remove('hide');
  renderApp();
  rememberRecent(P); setTitle();
  const n = allProblems().filter(p => p.sev === 'error').length;
  toast(`Opened ${P.name} · ${P.sheets.length} sheets · ${fmtLabel(P) || 'folder'}` + (P.mode !== 'fs' ? ' · read-only: Save asks where' : ''), { icon: 'check' });
  setTimeout(() => offerRestore(P), 300);
  if (n) setTimeout(() => toast(`${n} problem${n > 1 ? 's' : ''} found — see the Problems tab`, { err: true }), 900);
}
async function reloadFromDisk() {
  const P = S.proj; if (!['dir', 'file'].includes(P.src.kind)) return toast('Reload works for projects opened from a folder or a .c3p / .zip file');
  if (dirtyFiles().length && !(await confirmBox('Discard changes?', 'You have unsaved changes. Reloading reads every file again and drops them.', 'Reload'))) return;
  const cur = S.cur.name;
  try {
    const np = P.src.kind === 'dir' ? await loadFromDir(P.src.dir) : await loadFromZipFile(await P.src.handle.getFile(), P.src.handle);
    clearBackup(); S.proj = np; S.cur = sheetByName(cur) || np.sheets[0]; S.undo = []; S.redo = []; S.sel = null; buildIndex(); renderApp(); toast('Reloaded from disk', { icon: 'refresh' });
  } catch (e) { toast(e.message, { err: true }); }
}

/* =========================================================================================
   popovers: menu, suggestions, palette, modal, toast
   ========================================================================================= */
let popEl = null;
function closePop() { if (popEl) { popEl.remove(); popEl = null; } document.querySelectorAll('.u-menu.open').forEach(x => x.classList.remove('open')); }
function placePop(el, anchor) {
  document.body.append(el);
  const r = anchor.getBoundingClientRect(); const pw = el.offsetWidth, ph = el.offsetHeight;
  let x = r.left, y = r.bottom + 4;
  if (x + pw > innerWidth - 8) x = innerWidth - pw - 8;
  if (y + ph > innerHeight - 8) y = r.height === 0 ? Math.max(8, innerHeight - ph - 8) : Math.max(8, r.top - ph - 4); // a right-click menu slides up just enough to fit
  el.style.left = Math.max(8, x) + 'px'; el.style.top = y + 'px';
}
/* items: {label, desc, hint, icon, color, code, danger, group, onClick} | 'sep' */
function menu(anchor, items, opts = {}) {
  closePop();
  const box = h('div', { class: 'pop', style: opts.width ? { width: opts.width + 'px' } : null });
  const list = h('div', { class: 'items' });
  let q = null, active = 0, shown = [];
  const draw = () => {
    list.innerHTML = ''; shown = [];
    const f = q ? q.value.trim().toLowerCase() : '';
    let lastGroup = null; const seen = new Set();
    for (const it of items) {
      if (it === 'sep') { if (!f) list.append(h('div', { class: 'msep' })); continue; }
      if (f && !(it.label + ' ' + (it.desc || '') + ' ' + (it.group || '')).toLowerCase().includes(f)) continue;
      if (f && it.code) { if (seen.has(it.label)) continue; seen.add(it.label); }
      if (it.group && it.group !== lastGroup && !f) { list.append(h('div', { class: 'mgrp' }, it.group)); lastGroup = it.group; }
      const idx = shown.length;
      const b = h('button', { class: 'mi' + (it.danger ? ' danger' : '') + (idx === active ? ' on' : ''), onmousedown: e => e.preventDefault(), onclick: () => { closePop(); it.onClick && it.onClick(); }, onmousemove: () => { if (active !== idx) { active = idx; mark(); } } },
        it.color ? h('span', { class: 'dotop', style: { background: it.color, marginTop: 0 } }) : it.icon ? ic(it.icon) : null,
        h('span', { class: 'mt' }, it.code ? h('code', null, it.label) : it.label, it.desc ? h('span', { class: 'md' }, it.desc) : null),
        it.hint ? h('span', { class: 'mh' }, it.hint) : null);
      shown.push(b); list.append(b);
    }
    if (!shown.length) list.append(h('div', { class: 'empty', style: { padding: '16px' } }, 'No matches'));
  };
  const mark = () => shown.forEach((b, i) => b.classList.toggle('on', i === active));
  if (opts.search) {
    q = h('input', { class: 'q', placeholder: opts.search, oninput: () => { active = 0; draw(); } });
    q.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { active = Math.min(shown.length - 1, active + 1); mark(); shown[active]?.scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); mark(); shown[active]?.scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
      else if (e.key === 'Enter') { shown[active]?.click(); e.preventDefault(); }
      else if (e.key === 'Escape') closePop();
    });
    box.append(q);
  }
  box.append(list); draw();
  placePop(box, anchor); popEl = box;
  if (q) q.focus();
  return box;
}
// suggestions under an editable chip
let sugg = null;
function showSugg(el, items, pick) {
  hideSugg(); if (!items.length) return;
  const box = h('div', { class: 'pop sugg', style: { minWidth: Math.max(220, el.offsetWidth) + 'px' } });
  const list = h('div', { class: 'items' }); box.append(list);
  sugg = { box, items, active: 0, pick, btns: [] };
  items.forEach((it, i) => {
    const b = h('button', { class: 'mi' + (i === 0 ? ' on' : ''), onmousedown: e => { e.preventDefault(); pick(it.v); hideSugg(); } }, h('span', { class: 'mt' }, it.v), it.hint ? h('span', { class: 'mh' }, it.hint) : null);
    sugg.btns.push(b); list.append(b);
  });
  placePop(box, el);
}
function hideSugg() { if (sugg) { sugg.box.remove(); sugg = null; } }
function suggKey(e) {
  if (!sugg) return false;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    sugg.active = (sugg.active + (e.key === 'ArrowDown' ? 1 : -1) + sugg.items.length) % sugg.items.length;
    sugg.btns.forEach((b, i) => b.classList.toggle('on', i === sugg.active)); sugg.btns[sugg.active].scrollIntoView({ block: 'nearest' }); e.preventDefault(); return true;
  }
  if (e.key === 'Enter' || e.key === 'Tab') { const v = sugg.items[sugg.active].v; const p = sugg.pick; hideSugg(); p(v); e.preventDefault(); return true; }
  if (e.key === 'Escape') { hideSugg(); e.preventDefault(); return true; }
  return false;
}
const SRC = {
  objs: () => [{ v: '$self', hint: 'trigger object' }, { v: '$peer', hint: 'other side' }, ...[...S.proj.fams.entries()].map(([n, f]) => ({ v: n, hint: `family · ${(f.members || []).length}` })), ...[...S.proj.types.entries()].map(([n, t]) => ({ v: n, hint: shortPlugin(t['plugin-id']) }))],
  types: () => [...S.proj.fams.keys()].map(n => ({ v: n, hint: 'family' })).concat([...S.proj.types.keys()].map(n => ({ v: n, hint: shortPlugin(S.proj.types.get(n)['plugin-id']) }))),
  vars: () => [...S.ix.vars.entries()].map(([n, v]) => ({ v: n, hint: `${v.ev.type} = ${String(v.ev.initialValue).slice(0, 14)}` })),
  funcs: () => [...S.ix.funcs.keys()].filter(n => !BRIDGE.test(n)).map(n => ({ v: n, hint: (S.ix.calls.get(n) || []).length + ' calls' })),
};
const shortPlugin = p => ({ kononabundleobject: 'bundle', Json: 'JSON', AJAX: 'AJAX', Touch: 'Touch', Text: 'text', TextBox: 'textbox', Sprite: 'sprite' }[p] || p || '');
function filterSugg(list, q) {
  q = (q || '').trim().toLowerCase();
  const out = list.filter(x => !q || x.v.toLowerCase().includes(q));
  out.sort((a, b) => (b.v.toLowerCase().startsWith(q) - a.v.toLowerCase().startsWith(q)) || a.v.length - b.v.length);
  return out.slice(0, 40);
}

let toastN = 0;
function toast(msg, o = {}) {
  const t = h('div', { class: 'toast' + (o.err ? ' err' : '') }, h('span', { class: 'tic' }, ic(o.err ? 'alert' : (o.icon || 'check'))), h('span', null, msg));
  if (o.action) { const b = h('button', { class: 'btn', style: { pointerEvents: 'auto', minHeight: '26px', padding: '3px 10px', marginLeft: '4px' }, onclick: () => { o.action.fn(); t.remove(); } }, o.action.label); t.append(b); }
  $('#toasts').append(t);
  if (S.layout === 'unity' && S.proj) setStatus(msg, o);
  if (o.celebrate && S.layout !== 'unity') confetti();
  const id = ++toastN; setTimeout(() => { t.style.transition = 'opacity .3s,transform .3s'; t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; setTimeout(() => t.remove(), 320); }, o.action ? 7000 : 2600);
  return id;
}
function confetti() {
  const colors = ['#58cc02', '#d97757', '#7c5cff', '#2f74e0', '#f2c14e', '#e0468b'];
  const box = h('div', { style: { position: 'fixed', left: '50%', bottom: '70px', zIndex: 90, pointerEvents: 'none' } }); document.body.append(box);
  for (let i = 0; i < 26; i++) {
    const p = h('i', { style: { position: 'absolute', width: '7px', height: '10px', borderRadius: '2px', background: colors[i % colors.length] } }); box.append(p);
    const a = (Math.random() * Math.PI) + Math.PI, d = 60 + Math.random() * 110;
    p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }], { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
  }
  setTimeout(() => box.remove(), 1300);
}
function confirmBox(title, text, ok = 'OK') {
  return new Promise(res => {
    const close = v => { m.remove(); res(v); };
    const m = h('div', { id: 'modal', onclick: e => { if (e.target === m) close(false); } },
      h('div', { class: 'mbox' }, h('h3', null, title), h('p', null, text),
        h('div', { class: 'row' }, h('button', { class: 'btn3d quiet sm', onclick: () => close(false) }, 'Cancel'), h('button', { class: 'btn3d sm', onclick: () => close(true) }, ok))));
    document.body.append(m); m.querySelector('.btn3d:not(.quiet)').focus();
  });
}
function promptBox(title, text, value = '', ok = 'OK') {
  return new Promise(res => {
    const close = v => { m.remove(); res(v); };
    const inp = h('input', { value, spellcheck: 'false', onkeydown: e => { if (e.key === 'Enter') close(inp.value.trim() || null); if (e.key === 'Escape') close(null); } });
    const m = h('div', { id: 'modal', onclick: e => { if (e.target === m) close(null); } },
      h('div', { class: 'mbox' }, h('h3', null, title), text ? h('p', null, text) : null, inp,
        h('div', { class: 'row' }, h('button', { class: 'btn3d quiet sm', onclick: () => close(null) }, 'Cancel'), h('button', { class: 'btn3d sm', onclick: () => close(inp.value.trim() || null) }, ok))));
    document.body.append(m); inp.focus(); inp.select();
  });
}

/* =========================================================================================
   editable chips
   ========================================================================================= */
function hlExpr(src) {
  src = String(src ?? '');
  let out = ''; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"') { let j = i + 1; while (j < src.length) { if (src[j] === '"') { if (src[j + 1] === '"') { j += 2; continue; } break; } j++; } out += `<span class="t-s">${esc(src.slice(i, j + 1))}</span>`; i = j + 1; continue; }
    if (/\d/.test(c)) { const m = /^\d+(\.\d+)?/.exec(src.slice(i)); out += `<span class="t-n">${m[0]}</span>`; i += m[0].length; continue; }
    if (/[A-Za-z_$]/.test(c)) {
      const m = /^[\w$]+(\.[\w$]+)*/.exec(src.slice(i)); const w = m[0]; const root = w.split('.')[0]; const next = src.slice(i + w.length).trimStart()[0];
      let cls = '';
      if (next === '(' && !w.includes('.')) cls = 't-f';
      else if (S.ix && S.ix.vars.has(w)) cls = 't-v';
      else if (w.includes('.') || (S.ix && S.ix.objs.has(root))) cls = 't-o';
      else if (root[0] === '$') cls = 't-k';
      out += cls ? `<span class="${cls}">${esc(w)}</span>` : esc(w); i += w.length; continue;
    }
    if (/[&+\-*/%<>=?:,()!]/.test(c)) { out += `<span class="t-p">${esc(c)}</span>`; i++; continue; }
    out += esc(c); i++;
  }
  return out;
}
/* ed({get,set,cls,ph,hl,suggest,multiline,validate,warn,title,onCommit}) */
function ed(o) {
  const el = h('span', { class: 'ed ' + (o.cls || ''), contenteditable: 'plaintext-only', spellcheck: 'false', 'data-ph': o.ph || '', title: o.title || null });
  let start = '';
  const val = () => String(o.get() ?? '');
  const paint = () => {
    const v = val();
    if (o.hl && v) el.innerHTML = hlExpr(v); else el.textContent = v;
    if (o.validate) el.classList.toggle('bad', !o.validate(v));
    if (o.warn) el.classList.toggle('warnb', !!o.warn(v));
  };
  paint();
  const pick = v => { el.textContent = v; o.set(v); if (o.multiline) return; el.blur(); };
  const doSugg = () => { if (o.suggest) showSugg(el, filterSugg(o.suggest(), el.textContent), pick); };
  el.addEventListener('focus', () => { start = val(); S.editOrigin = el.closest('#p-insp') ? 'insp' : 'sheet'; S.editRef = refOf(el); beginEdit(); doSugg(); });
  el.addEventListener('input', () => { o.set(el.textContent); if (o.validate) el.classList.toggle('bad', !o.validate(el.textContent)); doSugg(); scheduleDirty(); });
  el.addEventListener('keydown', e => {
    if (suggKey(e)) return;
    if (e.key === 'Enter' && !(o.multiline && e.shiftKey)) { e.preventDefault(); el.blur(); }
    else if (e.key === 'Escape') { el.textContent = start; o.set(start); el.blur(); e.stopPropagation(); }
  });
  el.addEventListener('blur', () => { hideSugg(); paint(); if (o.onCommit && val() !== start) o.onCommit(val(), start); endEdit(); });
  return el;
}
let dirtyTimer = 0;
function scheduleDirty() { clearTimeout(dirtyTimer); dirtyTimer = setTimeout(() => { renderHeaderSave(); renderSheetList(); }, 400); }
// expression stored at obj[key] (C3 expression text, sometimes a number)
function exprEd(obj, key, o = {}) {
  return ed({ get: () => obj[key], set: t => { obj[key] = (typeof obj[key] === 'number' && NUMRE.test(t.trim())) ? Number(t) : t; }, cls: o.cls ?? '', hl: true, ph: o.ph || 'value', title: o.title });
}
function nameEd(obj, key, kind, o = {}) {
  const cls = { var: 'var', obj: 'objn', fn: 'fnn' }[kind];
  return ed({
    get: () => obj[key], set: t => { obj[key] = t.trim(); }, cls, ph: o.ph || kind, suggest: kind === 'var' ? SRC.vars : kind === 'fn' ? SRC.funcs : o.src || SRC.types,
    warn: v => v && (kind === 'var' ? !S.ix.vars.has(v) : kind === 'fn' ? !S.ix.funcs.has(v) : !targetOk(v)), onCommit: o.onCommit,
  });
}
function cmpSel(obj, key) {
  return h('button', { class: 'sel cmp', title: CMPWORD[obj[key]] || '', onclick: e => menu(e.currentTarget, CMP.map((s, i) => ({ label: s, desc: CMPWORD[i], onClick: () => mutate(() => { obj[key] = i; }) }))) }, CMP[obj[key]] ?? '?');
}
function choiceSel(obj, key, choices) {
  return h('button', { class: 'sel', onclick: e => menu(e.currentTarget, choices.map(c => ({ label: c, onClick: () => mutate(() => { obj[key] = c; }) }))) }, String(obj[key] ?? choices[0]), ic('chev'));
}
const W = t => h('span', { class: 'w' }, t);

/* =========================================================================================
   app shell
   ========================================================================================= */
function renderApp() {
  const app = $('#app'); app.innerHTML = '';
  const unity = S.layout === 'unity';
  document.documentElement.dataset.skin = unity ? 'unity' : '';
  app.classList.toggle('unity', unity);
  app.classList.toggle('navcol', !unity && S.navcol);
  if (unity) return renderUnityApp();
  const themeIc = () => ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
  app.append(
    h('aside', { id: 'nav' },
      h('div', { class: 'navrail' },
        h('button', { class: 'btn ghost icon', title: `Open sidebar (${MOD}B)`, onclick: toggleNav }, ic('sidebar')),
        h('button', { class: 'btn ghost icon', title: `Jump to anything (${MOD}K)`, onclick: openPalette }, ic('search')),
        h('button', { class: 'btn ghost icon', title: 'Unity layout', onclick: () => setLayout('unity') }, ic('layout')),
        h('span', { class: 'sp' }),
        h('button', { class: 'btn ghost icon', title: 'Close project', onclick: closeProject }, ic('home')),
        h('button', { class: 'btn ghost icon', title: 'Light / dark', onclick: toggleTheme }, themeIc())),
      h('div', { class: 'navtop' },
        h('div', { class: 'proj', role: 'button', title: 'Project: save as, open, close', onclick: e => { if (!e.target.closest('.btn')) projectMenu(e.currentTarget); } }, h('div', { class: 'pic' }, ic('logo')), h('div', { style: { flex: 1, minWidth: 0 } }, h('b', { title: S.proj.name }, S.proj.name, ic('chev', 'pchev')), h('small', null, (fmtLabel(S.proj) ? fmtLabel(S.proj) + ' · ' : '') + (S.proj.mode === 'fs' ? 'saves in place' : 'read-only · Save asks where'))),
          h('button', { class: 'btn ghost icon', title: `Close sidebar (${MOD}B)`, onclick: toggleNav }, ic('sidebar'))),
        h('button', { class: 'searchbtn', onclick: openPalette }, ic('search'), h('span', null, 'Jump to anything…'), h('kbd', null, MOD + 'K'))),
      h('div', { class: 'navscroll' }, h('div', { class: 'navh' }, 'Event sheets'), h('div', { id: 'sheets' }), h('div', { class: 'navh' }, 'Outline'), h('div', { class: 'outline', id: 'outline' })),
      h('div', { class: 'navfoot' },
        h('button', { class: 'btn ghost icon', title: 'Close project', onclick: closeProject }, ic('home')),
        S.proj.dir ? h('button', { class: 'btn ghost icon', title: 'Reload from disk', onclick: reloadFromDisk }, ic('refresh')) : null,
        h('span', { class: 'sp' }),
        h('button', { class: 'btn ghost', title: 'Switch to the Unity layout: Hierarchy, Inspector, Project, Console', onclick: () => setLayout('unity') }, ic('layout'), 'Unity layout'),
        h('button', { class: 'btn ghost icon', title: `Preferences (${MOD},)`, onclick: prefsBox }, ic('gear')),
        h('button', { class: 'btn ghost icon', title: 'Light / dark', onclick: toggleTheme }, themeIc()))),
    h('main', null, h('div', { class: 'mhead', id: 'mhead' }), h('div', { id: 'scroller' }, h('div', { id: 'sheet' }))),
    h('aside', { id: 'side' }));
  renderNav(); renderHeader(); renderSheet(); renderSide();
}
async function closeProject() {
  if (dirtyFiles().length && !(await confirmBox('Leave without saving?', 'You have unsaved changes in this project.', 'Leave'))) return;
  clearTimeout(backupTimer); S.proj = null; $('#app').classList.add('hide'); renderWelcome();
}
function toggleTheme() {
  const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('c3s.theme', d.dataset.theme);
  if (S.proj) renderApp();
}
function toggleNav() { // collapse the left sidebar to an icon rail (Studio) / hide the Hierarchy (Unity)
  if (S.layout === 'unity') return togglePanel('hier');
  S.navcol = !S.navcol; localStorage.setItem('c3s.navcol', S.navcol ? '1' : '');
  $('#app').classList.toggle('navcol', S.navcol);
}
function switchSheet(sh) {
  if (document.activeElement && document.activeElement.classList.contains('ed')) document.activeElement.blur();
  const sc = $('#scroller'); if (!S.scrollMem) S.scrollMem = {}; if (sc && S.cur) S.scrollMem[S.cur.name] = sc.scrollTop;
  S.cur = sh; S.sel = null; localStorage.setItem('c3s.sheet.' + S.proj.name, sh.name);
  renderSheet(); renderNav(); renderHeader(); renderSide(); $('#scroller').scrollTop = S.scrollMem[sh.name] || 0; setTitle(); ctxUpdate();
}
function renderNav() { if (S.layout === 'unity') return renderHierarchy(); renderSheetList(); renderOutline(); }
function renderSheetList() {
  if (S.layout === 'unity') return S.proj && uDirtyMarks();
  const box = $('#sheets'); if (!box || !S.proj) return; box.innerHTML = '';
  for (const sh of S.proj.sheets) {
    const n = sh.data.events.length; const errs = problemsFor(sh).filter(p => p.sev === 'error').length;
    box.append(h('button', { class: 'sheet' + (sh === S.cur ? ' on' : ''), onclick: () => switchSheet(sh) },
      ic('sheet'), h('span', { class: 'nm' }, sh.name), errs ? h('span', { class: 'pe', title: errs + ' problems' }, '●' + errs) : null,
      isDirty(sh) ? h('span', { class: 'dot', title: 'Unsaved changes' }) : h('span', { class: 'n' }, n)));
  }
}
function renderOutline() {
  const box = $('#outline'); if (!box || !S.cur) return; box.innerHTML = '';
  const inp = h('input', { placeholder: 'Filter outline', value: S.outlineQ, oninput: () => { S.outlineQ = inp.value; renderOutlineItems(list); } });
  const list = h('div'); box.append(inp, list); renderOutlineItems(list);
}
function renderOutlineItems(list) {
  list.innerHTML = ''; const q = S.outlineQ.trim().toLowerCase(); const evs = S.cur.data.events;
  let i = 0;
  while (i < evs.length) {
    const ev = evs[i];
    if (ev.eventType === 'variable') { let j = i; while (j < evs.length && evs[j].eventType === 'variable') j++; if (!q) list.append(h('a', { onclick: () => jumpTo(S.cur, ev) }, h('i', { style: { color: 'var(--var)' } }, 'x'), h('span', null, `${j - i} variable${j - i > 1 ? 's' : ''}`))); i = j; continue; }
    let label, icon, color, cls = '';
    if (ev.eventType === 'comment') { if (!isTitle(ev)) { i++; continue; } label = ev.text; icon = '#'; color = 'var(--faint)'; cls = 'sec'; }
    else if (ev.eventType === 'function-block') { if (BRIDGE.test(ev.functionName)) { i++; continue; } label = ev.functionName; icon = 'ƒ'; color = 'var(--fn)'; }
    else if (ev.eventType === 'block') { if (isElse(ev)) { i++; continue; } label = evSummary(ev); const c0 = (ev.conditions || [])[0]; icon = isTrigger(c0) ? '⚡' : c0 ? '?' : '∞'; color = isTrigger(c0) ? 'var(--when)' : 'var(--if)'; }
    else { i++; continue; }
    if (!q || label.toLowerCase().includes(q)) list.append(h('a', { class: cls, title: label, onclick: () => jumpTo(S.cur, ev) }, h('i', { style: { color } }, icon), h('span', null, label)));
    i++;
  }
}
const isTitle = ev => ev.eventType === 'comment' && ev.text && ev.text.length <= 70 && !ev.text.includes('\n');
function renderHeader() {
  if (S.layout === 'unity') { renderToolbar(); renderBottom(); setStatus(); return; }
  const m = $('#mhead'); if (!m) return; m.innerHTML = '';
  const probs = allProblems(); const errs = probs.filter(p => p.sev === 'error').length; const warns = probs.length - errs;
  m.append(
    h('div', { class: 'crumb' }, h('span', null, S.proj.name), h('span', null, '/'), h('b', null, S.cur.name)),
    h('span', { class: 'sp' }),
    h('button', { class: 'btn ghost icon', title: `Undo (${MOD}Z)`, onclick: undo, disabled: !S.undo.length }, ic('undo')),
    h('button', { class: 'btn ghost icon', title: `Redo (${MOD}⇧Z)`, onclick: redo, disabled: !S.redo.length }, ic('redo')),
    h('button', { class: 'pill ' + (errs ? 'err' : probs.length ? '' : 'ok'), title: 'Problems', onclick: () => { S.sideTab = 'problems'; S.probScope = 'all'; showSide(true); renderSide(); } },
      ic(errs || warns ? 'alert' : 'check'), errs || warns ? `${errs} error${errs === 1 ? '' : 's'} · ${warns} warning${warns === 1 ? '' : 's'}` : 'No problems'),
    h('button', { class: 'btn ghost icon', title: `Find & Replace (${MOD}F · ⇧${MOD}F all sheets)`, onclick: () => openFind({ scope: 'all' }) }, ic('search')),
    h('button', { class: 'btn ghost icon', title: `Project overview: stats, changes, bookmarks, TODOs, duplicates, snippets, export (⌥${MOD}O)`, onclick: () => openHub() }, ic('dashboard')),
    (S.proj.layouts || []).length ? h('button', { class: 'btn ghost', title: 'Layout View: the layout in 2D / 3D with object properties (⇧' + MOD + 'L)', onclick: () => openLayoutView() }, ic('cube'), 'Layout View') : null,
    h('button', { class: 'btn ghost icon', title: 'Guide panel', onclick: () => showSide(!sideVisible()) }, ic('panel')),
    h('span', { id: 'savebox' }));
  renderHeaderSave();
}
function renderHeaderSave() {
  if (S.layout === 'unity') return uSaveBtn();
  const box = $('#savebox'); if (!box) return; const n = dirtyFiles().length; box.innerHTML = '';
  box.append(h('button', { class: 'btn3d sm' + (n ? '' : ' quiet'), title: n ? `Save (${MOD}S) · ${saveState()}` : saveState(), onclick: save, disabled: !n }, ic(S.proj.mode === 'fs' ? 'save' : 'download'), S.proj.mode === 'fs' ? 'Save' : 'Save…', n ? h('span', { class: 'count' }, n) : null),
    h('button', { class: 'btn ghost icon', title: `Save As: folder, .c3p or .zip (⇧${MOD}S)`, onclick: () => saveAsDialog(false) }, ic('chev')));
  const ub = $('#mhead [title^="Undo"]'); if (ub) ub.disabled = !S.undo.length && !S.editSnap;
}
const sideVisible = () => { const app = $('#app'); return innerWidth > 1180 ? !app.classList.contains('noside') : app.classList.contains('sideopen'); };
function showSide(on) {
  if (S.layout === 'unity') { // the Guide is the Inspector, Problems is the Console
    if (S.sideTab === 'problems') { U.cscope = S.probScope === 'all' ? 'all' : U.cscope; showBottom('console'); }
    else if (S.sideTab === 'history') showBottom('history');
    else if (on && U.hide.insp) togglePanel('insp', false);
    return;
  }
  const app = $('#app'); if (innerWidth > 1180) app.classList.toggle('noside', !on); else app.classList.toggle('sideopen', on);
}

/* =========================================================================================
   sheet rendering
   ========================================================================================= */
function renderSheet() {
  const root = $('#sheet'); if (!root) return; const sc = $('#scroller'); const st = sc.scrollTop;
  S.elMap = new Map(); root.innerHTML = ''; hideSugg();
  const sh = S.cur; let nev = 0, nfn = 0, nop = 0;
  walkEvents(sh.data.events, ev => { if (ev.eventType === 'block') nev++; if (ev.eventType === 'function-block') nfn++; for (const a of ev.actions || []) if (isBridge(a)) nop++; });
  root.append(h('div', { class: 'shead' },
    h('div', null, h('h1', null, sh.name), h('div', { class: 'stats' }, h('span', { class: 'badge when' }, ic('bolt'), nev + ' events'), h('span', { class: 'badge fn' }, ic('fn'), nfn + ' functions'), h('span', { class: 'badge' }, ic('layers'), nop + ' Unity ops'))),
    h('span', { class: 'sp' }),
    h('div', { class: 'tools', style: { opacity: 1 } },
      h('button', { class: 'btn', onclick: () => setAllCollapsed(true) }, 'Collapse all'),
      h('button', { class: 'btn', onclick: () => setAllCollapsed(false) }, 'Expand all'))));
  numberEvents(sh.data.events);
  const list = h('div', { class: 'list' }); renderList(sh.data.events, list, null); root.append(list);
  const addbar = h('div', { class: 'addbar', title: 'Right-click anywhere on the sheet to add things where you clicked' },
    h('button', { class: 'btn', onclick: () => addEvent(sh.data.events, null, 'block') }, ic('bolt'), 'Event'),
    h('button', { class: 'btn', onclick: () => addEvent(sh.data.events, null, 'function') }, ic('fn'), 'Function'),
    h('button', { class: 'btn', onclick: () => addEvent(sh.data.events, null, 'variable') }, ic('var'), 'Variable'),
    h('button', { class: 'btn', onclick: () => addEvent(sh.data.events, null, 'comment') }, ic('note'), 'Comment'));
  dropTarget(addbar, { kind: 'end', arr: sh.data.events }); root.append(addbar);
  if (!root._ctx) { root._ctx = true; root.addEventListener('contextmenu', e => { if (e.defaultPrevented || editingHere(e)) return; e.preventDefault(); sheetEndMenu(atMouse(e)); }); }
  sc.scrollTop = st;
  markSel();
  ctxBar(); requestAnimationFrame(ctxUpdate);
}
function setAllCollapsed(on) {
  walkEvents(S.cur.data.events, ev => { if (ev.sid && (ev.eventType === 'block' || ev.eventType === 'function-block')) { if (on) S.collapsed.add(ev.sid); else S.collapsed.delete(ev.sid); } });
  saveCollapsed(); renderSheet();
}
const saveCollapsed = () => localStorage.setItem('c3s.col.' + S.proj.name, JSON.stringify([...S.collapsed].slice(-3000)));
function renderList(arr, container, parentEv) {
  let i = 0;
  while (i < arr.length) {
    const ev = arr[i];
    if (ev.eventType === 'variable') { let j = i; while (j < arr.length && arr[j].eventType === 'variable') j++; container.append(varsCard(arr, i, j)); i = j; continue; }
    if (ev.eventType === 'comment') { container.append(commentCard(arr, ev, parentEv)); i++; continue; }
    if (ev.eventType === 'block' || ev.eventType === 'function-block') {
      const chain = [ev]; let j = i + 1;
      while (j < arr.length && isElse(arr[j])) chain.push(arr[j++]);
      const card = h('div', { class: 'card chain' });
      for (const e of chain) card.append(section(arr, e, parentEv));
      container.append(card); i = j; continue;
    }
    container.append(rawCard(arr, ev)); i++;
  }
}
function kwLine(kw, content, extra) {
  const and = kw === 'AND' || kw === 'OR';
  return h('div', { class: 'cline' }, h('span', { class: 'kw' + (and ? ' and' : ''), style: kw.length > 8 ? { fontSize: '9px' } : null }, kw), h('div', { class: 'ct' }, content), extra || null);
}
function section(arr, ev, parentEv) {
  const isFn = ev.eventType === 'function-block'; const conds = ev.conditions || []; const els = isElse(ev);
  const kind = isFn ? 'fn' : els ? 'else' : conds.length === 0 ? 'tick' : isTrigger(conds[0]) ? 'when' : 'if';
  const col = ev.sid && S.collapsed.has(ev.sid);
  const sec = h('div', { class: `sec k-${kind}` + (ev.disabled ? ' disabled' : '') + (col ? ' collapsed' : '') });
  const ref = { kind: 'event', obj: ev, arr, parentEv }; sec._ref = ref; S.elMap.set(ev, sec);
  sec.addEventListener('mousedown', e => { if (e.target.closest('.act,.pop,.vrow,.ccard') || e.target.closest('.sec') !== sec) return; select(ref); });

  const head = h('div', { class: 'head' });
  const grip = h('button', { class: 'grip', draggable: 'true', title: 'Drag to move' }, ic('grip')); dragSource(grip, ref, sec);
  const chev = h('button', { class: 'chev', title: col ? 'Expand' : 'Collapse', onclick: () => { if (!ev.sid) ev.sid = newSid(); S.collapsed.has(ev.sid) ? S.collapsed.delete(ev.sid) : S.collapsed.add(ev.sid); saveCollapsed(); renderSheet(); } }, ic('chev'));
  const lines = h('div', { class: 'lines' });
  if (isFn) lines.append(fnLine(ev));
  conds.forEach((c, ci) => {
    if (ci === 0 && els) { if (conds.length === 1) lines.append(kwLine('ELSE', W('otherwise'))); return; }
    const kw = els && ci === 1 ? 'ELSE IF' : ci === 0 ? (isTrigger(c) ? 'WHEN' : 'IF') : (ev.isOrBlock ? 'OR' : 'AND');
    lines.append(condLine(ev, ci, kw));
  });
  if (!isFn && !conds.length) lines.append(kwLine(parentEv ? 'ALWAYS' : 'EVERY TICK', h('span', { class: 'cmt' }, parentEv ? 'runs whenever the event above runs' : 'runs every frame — add a condition to limit it')));
  if (ev.disabled) lines.append(h('div', { style: { paddingLeft: '80px' } }, h('span', { class: 'badge' }, ic('eyeoff'), 'disabled — Construct skips this')));
  head.append(evNumEl(ev), grip, chev, lines, sectionTools(arr, ev, isFn));
  sec.append(head); sec._head = head;
  dropTarget(sec, ref);
  sec.addEventListener('contextmenu', e => {
    if (e.defaultPrevented || editingHere(e) || e.target.closest('.sec') !== sec) return;
    e.preventDefault(); select(ref); const at = atMouse(e); eventMenu(at, arr, ev, addHereItems(ref, at));
  });

  const acts = ev.actions || []; const kids = ev.children || [];
  if (col) {
    sec.append(h('div', { class: 'csum', onclick: () => chev.click() }, `${acts.length} action${acts.length === 1 ? '' : 's'}` + (kids.length ? ` · ${kids.length} sub-event${kids.length === 1 ? '' : 's'}` : '') + ' — click to expand'));
    return sec;
  }
  const body = h('div', { class: 'body' });
  const al = h('div', { class: 'acts' }); al._ref = { kind: 'acts', arr: acts, ev };
  acts.forEach((a, i) => al.append(actLine(ev, acts, i)));
  dropTarget(al, al._ref);
  body.append(al, h('button', { class: 'add-act', onclick: e => addActionMenu(e.currentTarget, ev, acts.length) }, ic('plus'), acts.length ? 'Add action' : 'Add the first action'));
  if (kids.length) { const cl = h('div', { class: 'list children' }); renderList(kids, cl, ev); body.append(cl); }
  dropTarget(body, { kind: 'body', ev });
  sec.append(body);
  return sec;
}
function fnLine(ev) {
  const calls = (S.ix.calls.get(ev.functionName) || []).length + (S.ix.tokens.get('§fn:' + ev.functionName) || 0);
  const tm = /^Timer_([A-Za-z0-9_\-]+)_(\d+)$/i.exec(ev.functionName);
  const marker = BRIDGE.test(ev.functionName) || (!ev.actions.length && !(ev.children || []).length && (ev.functionParameters || []).length);
  const prms = (ev.functionParameters || []).map(p => p.name);
  const nameEl = ed({
    get: () => ev.functionName, set: t => { ev.functionName = t.trim(); }, cls: 'fnn', ph: 'FunctionName',
    onCommit: (nv, old) => { if (!nv) { ev.functionName = old; return; } ev.functionName = old; S.editSnap = null; renameFunction(old, nv); },
  });
  return kwLine('FUNCTION', [nameEl,
    h('span', { class: 'w', style: { fontFamily: 'var(--mono)' } }, '(' + prms.join(', ') + ')'),
    tm ? h('span', { class: 'badge when', title: 'The converter turns this into a Timers entry' }, `⏱ timer “${tm[1]}” · ${tm[2]} ms`) : null,
    /^async_|_async$/.test(ev.functionName) ? h('span', { class: 'badge', title: 'Called fire-and-forget' }, 'async') : null,
    marker ? h('span', { class: 'badge', title: 'Empty marker the converter reads by name' }, 'bridge marker') : null,
    h('button', { class: 'badge' + (calls ? ' fn' : ''), style: { border: 0, cursor: 'pointer' }, onclick: () => { select(S.elMap.get(ev)._ref); S.sideTab = 'guide'; showSide(true); renderSide(); } }, calls ? `called ${calls}×` : 'never called'),
    ev.functionDescription ? h('span', { class: 'cmt' }, '— ' + ev.functionDescription) : null]);
}
function sectionTools(arr, ev, isFn) {
  const t = h('div', { class: 'tools' });
  t.append(...[
    h('button', { class: 'tbtn k', title: 'Add a condition', onclick: e => addCondMenu(e.currentTarget, ev) }, ic('plus'), 'Condition'),
    h('button', { class: 'tbtn', title: 'Add an action', onclick: e => addActionMenu(e.currentTarget, ev, (ev.actions || []).length) }, ic('plus'), 'Action'),
    !isFn ? h('button', { class: 'tbtn', title: 'Add Else right after this', onclick: () => addElse(arr, ev) }, 'Else') : null,
    h('button', { class: 'tbtn', title: 'More', onclick: e => eventMenu(e.currentTarget, arr, ev) }, ic('more'))].filter(Boolean));
  return t;
}

/* ---------- conditions ---------- */
function condLine(ev, ci, kw) {
  const c = ev.conditions[ci];
  const content = condContent(c);
  if (c.isInverted) content.unshift(h('span', { class: 'badge err' }, 'NOT'));
  const x = h('button', { class: 'x', title: 'Remove condition', onclick: () => mutate(() => { ev.conditions.splice(ci, 1); }) }, ic('x'));
  const line = kwLine(kw, content, x);
  const cref = { kind: 'cond', obj: c, arr: ev.conditions, ev }; line._ref = cref;
  const kwEl = line.querySelector('.kw'); kwEl.title = 'Drag to move this condition'; dragSource(kwEl, cref, line); dropTarget(line, cref);
  line.addEventListener('contextmenu', e => { if (editingHere(e)) return; e.preventDefault(); const at = atMouse(e); menu(at, [...addHereItems(cref, at), 'sep',
    { label: c.isInverted ? 'Remove “not”' : 'Invert (not)', icon: 'refresh', onClick: () => mutate(() => { if (c.isInverted) delete c.isInverted; else c.isInverted = true; }) },
    { label: 'Move up', icon: 'up', onClick: () => mutate(() => { if (ci < 1) return false; ev.conditions.splice(ci - 1, 0, ev.conditions.splice(ci, 1)[0]); }) },
    { label: 'Move down', icon: 'down', onClick: () => mutate(() => { if (ci >= ev.conditions.length - 1) return false; ev.conditions.splice(ci + 1, 0, ev.conditions.splice(ci, 1)[0]); }) },
    'sep', { label: 'Remove condition', icon: 'trash', danger: true, onClick: () => mutate(() => { ev.conditions.splice(ci, 1); }) }]); });
  return line;
}
// the editable words of one condition (shared by the code view and the Inspector)
function condContent(c) {
  const p = c.parameters || {};
  let content;
  switch (c.id) {
    case 'on-start-of-layout': content = [h('span', { class: 'lbl' }, 'the layout starts')]; break;
    case 'on-touched-object': content = [W('touch'), choiceSel(p, 'type', ['start', 'end']), W('on'), nameEd(p, 'object', 'obj')]; break;
    case 'is-touching-object': content = [W('touching'), nameEd(p, 'object', 'obj')]; break;
    case 'on-collision-with-another-object': content = [nameEd(c, 'objectClass', 'obj'), W('collides with'), nameEd(p, 'object', 'obj')]; break;
    case 'is-overlapping-another-object': content = [nameEd(c, 'objectClass', 'obj'), W('is overlapping'), nameEd(p, 'object', 'obj')]; break;
    case 'on-completed': content = [W('AJAX request'), exprEd(p, 'tag', { ph: '"tag"' }), W('completed')]; break;
    case 'on-error': content = [W('AJAX request'), exprEd(p, 'tag', { ph: '"tag"' }), h('span', { class: 'w', style: { color: 'var(--err)' } }, 'failed')]; break;
    case 'on-signal': content = [W('signal'), exprEd(p, 'tag', { ph: '"tag"' }), W('fires')]; break;
    case 'every-x-seconds': content = [W('every'), exprEd(p, 'interval-seconds'), W('seconds')]; break;
    case 'compare-eventvar': content = [nameEd(p, 'variable', 'var'), cmpSel(p, 'comparison'), exprEd(p, 'value')]; break;
    case 'compare-two-values': content = [exprEd(p, 'first-value'), cmpSel(p, 'comparison'), exprEd(p, 'second-value')]; break;
    default:
      content = [h('span', { class: 'obj' }, c.objectClass), h('span', { class: 'lbl' }, prettyId(c.id)),
        ...Object.keys(p).map(k => h('span', { class: 'ptag' }, h('span', { class: 'pk' }, k), typeof p[k] === 'boolean' ? boolTog(p, k) : exprEd(p, k)))];
  }
  return content;
}
function boolTog(obj, key, onFlip) {
  const v = obj[key] === true || obj[key] === 'true';
  return h('button', { class: 'tog ' + (v ? 't' : 'f'), onclick: () => mutate(() => { const nv = !v; obj[key] = typeof obj[key] === 'string' ? String(nv) : nv; onFlip && onFlip(); }) }, v ? 'true' : 'false');
}

/* ---------- actions ---------- */
function actLine(ev, arr, i) {
  const a = arr[i];
  const line = h('div', { class: 'act' + (a.disabled ? ' disabled' : '') });
  const ref = { kind: 'action', obj: a, arr, ev }; line._ref = ref; S.elMap.set(a, line);
  const grip = h('button', { class: 'grip', draggable: 'true', title: 'Drag to move' }, ic('grip')); dragSource(grip, ref, line);
  const dot = h('span', { class: 'dotop' });
  const ac = h('div', { class: 'ac' });
  if (isBridge(a)) { const r = bridgeAct(a, ref); line.style.setProperty('--c', r.color); ac.append(...r.nodes.filter(Boolean)); }
  else if (a.callFunction) { line.style.setProperty('--c', 'var(--fn)'); ac.append(...callAct(a).filter(Boolean)); }
  else if (a.type === 'comment') { dot.style.background = 'var(--warn)'; ac.append(h('span', { class: 'note-act' }, ed({ get: () => a.text, set: t => { a.text = t; }, cls: 'prose', ph: 'Write a note', multiline: true }))); }
  else if (a.id) { line.style.setProperty('--c', a.objectClass === 'System' ? 'var(--var)' : 'var(--obj)'); ac.append(...nativeAct(a).filter(Boolean)); }
  else ac.append(h('span', { class: 'hint' }, 'Unknown action: ' + JSON.stringify(a).slice(0, 120)));
  const x = h('button', { class: 'x', title: 'Delete action', onclick: () => mutate(() => { arr.splice(arr.indexOf(a), 1); if (S.sel && S.sel.obj === a) S.sel = null; }) }, ic('x'));
  line.append(grip, dot, ac, x);
  line.addEventListener('mousedown', e => { if (!e.target.closest('.jop')) select(ref); });
  line.addEventListener('contextmenu', e => { if (e.defaultPrevented || editingHere(e) || e.target.closest('.act') !== line) return; e.preventDefault(); select(ref); const at = atMouse(e); actionMenu(at, ref, addHereItems(ref, at)); });
  dropTarget(line, ref);
  return line;
}
function callAct(a) {
  const def = S.ix.funcs.get(a.callFunction); const names = def ? (def.ev.functionParameters || []).map(p => p.name) : [];
  const nodes = [W('call'), ed({ get: () => a.callFunction, set: t => { a.callFunction = t.trim(); }, cls: 'fnn', suggest: SRC.funcs, warn: v => !S.ix.funcs.has(v), ph: 'Function' }),
    h('button', { class: 'padd', title: 'Go to function', style: { width: '22px' }, onclick: () => { const d = S.ix.funcs.get(a.callFunction); if (d) jumpTo(d.sheet, d.ev); else toast('That function does not exist', { err: true }); } }, ic('goto'))];
  if (a.parameters && a.parameters.length) {
    nodes.push(W('('));
    a.parameters.forEach((_, k) => nodes.push(h('span', { class: 'ptag' }, names[k] ? h('span', { class: 'pk', style: { cursor: 'default' } }, names[k]) : null, exprEd(a.parameters, k))));
    nodes.push(W(')'));
  }
  return nodes;
}
function nativeAct(a) {
  const p = a.parameters || {}; const sys = a.objectClass === 'System';
  const obj = () => nameEd(a, 'objectClass', 'obj');
  switch (a.id) {
    case 'set-eventvar-value': return [h('span', { class: 'lbl' }, 'set'), nameEd(p, 'variable', 'var'), W('='), exprEd(p, 'value')];
    case 'add-to-eventvar': return [h('span', { class: 'lbl' }, 'add'), exprEd(p, 'value'), W('to'), nameEd(p, 'variable', 'var')];
    case 'subtract-from-eventvar': return [h('span', { class: 'lbl' }, 'subtract'), exprEd(p, 'value'), W('from'), nameEd(p, 'variable', 'var')];
    case 'set-boolean-eventvar': return [h('span', { class: 'lbl' }, 'set'), nameEd(p, 'variable', 'var'), W('='), boolTog(p, 'value')];
    case 'toggle-boolean-eventvar': return [h('span', { class: 'lbl' }, 'toggle'), nameEd(p, 'variable', 'var')];
    case 'wait': return [h('span', { class: 'lbl' }, 'wait'), exprEd(p, 'seconds'), W('seconds')];
    case 'request-url': return [h('span', { class: 'lbl' }, 'AJAX GET'), exprEd(p, 'url', { ph: '"url"' }), W('tag'), exprEd(p, 'tag', { ph: '"tag"' })];
    case 'post-to-url': return [h('span', { class: 'lbl' }, 'AJAX'), exprEd(p, 'method'), exprEd(p, 'url', { ph: '"url"' }), W('body'), exprEd(p, 'data'), W('tag'), exprEd(p, 'tag', { ph: '"tag"' })];
    case 'parse': return [obj(), h('span', { class: 'lbl' }, 'parse JSON from'), exprEd(p, 'data')];
    case 'set-value': return [obj(), h('span', { class: 'lbl' }, 'set'), exprEd(p, 'path'), W('='), exprEd(p, 'value')];
    case 'set-visible': return [obj(), h('span', { class: 'lbl' }, 'visibility'), choiceSel(p, 'visibility', ['visible', 'invisible'])];
    case 'set-position': return [obj(), h('span', { class: 'lbl' }, 'move to'), W('x'), exprEd(p, 'x'), W('y'), exprEd(p, 'y')];
    case 'set-immovable': return [obj(), h('span', { class: 'lbl' }, 'physics'), choiceSel(p, 'setting', ['immovable', 'movable'])];
    case 'apply-force-at-angle': return [obj(), h('span', { class: 'lbl' }, 'apply force'), exprEd(p, 'force'), W('at angle'), exprEd(p, 'angle')];
  }
  return [sys ? null : obj(), h('span', { class: 'lbl' }, (sys ? '' : '') + prettyId(a.id)),
    ...Object.keys(p).map(k => h('span', { class: 'ptag' }, h('span', { class: 'pk', style: { cursor: 'default' } }, k), typeof p[k] === 'boolean' ? boolTog(p, k) : exprEd(p, k)))];
}

/* ---------- the bridge: execute_bundle_operation(target, op, params, triggerOnce) ---------- */
function bridgeAct(a, ref) {
  const p = a.parameters || [];
  const pad = () => { if (!a.parameters) a.parameters = p; while (p.length < 3) p.push('""'); if (p.length < 4) p.push(false); };
  const opName = c3Unlit(p[1]) ?? ''; const info = opInfo(opName); const color = groupColor(info && info.g);
  const pm = parseBridgeParams(p[2]);
  const commit = () => { pad(); p[2] = serBridgeParams(pm); };
  ref.opName = opName;
  ref.addParam = (k, type, def) => mutate(() => addParam(pm, opName, k, defaultFor(type, def)) !== false && commit());
  const nodes = [];
  const opBtn = h('button', { class: 'opn' + (info ? '' : ' unknown'), title: info ? info.d : 'Not a known op — pick one', style: { '--c': color }, onclick: e => opMenu(e.currentTarget, n => mutate(() => { pad(); p[1] = c3Lit(n); })) },
    opName || 'Pick an op', ic('chev'));
  nodes.push(opBtn);
  // target
  const tl = c3Unlit(p[0]); const exprMode = tl === null || S.exprMode.has(a);
  const needsTarget = !info || info.t !== 'none';
  if (exprMode) {
    nodes.push(W('on'), ed({ get: () => p[0] ?? '', set: t => { pad(); p[0] = t; }, cls: 'expr', hl: true, ph: 'expression', title: 'Target expression' }));
    if (tl !== null) nodes.push(h('button', { class: 'padd', title: 'Back to plain name', onclick: () => { S.exprMode.delete(a); renderSheet(); } }, 'Aa'));
  } else if (tl || needsTarget) {
    nodes.push(W('on'), ed({ get: () => c3Unlit(p[0]) ?? '', set: t => { pad(); p[0] = c3Lit(t.trim()); }, cls: 'tgt' + (tl ? '' : ' none'), ph: 'no target', suggest: SRC.objs, warn: v => v && !targetOk(v), title: 'Target: object id, family, $self / $peer, or Object/child' }),
      h('button', { class: 'padd', title: 'Use an expression for the target', style: { fontSize: '10px', width: '26px' }, onclick: () => { S.exprMode.add(a); renderSheet(); } }, 'ƒx'));
  }
  // params: a row each, under the op line
  nodes.push(h('span', { class: 'sp' }),
    addParamBtn(e => paramMenu(e.currentTarget, pm.mode === 'obj' ? pm.v : null, info, (k, v) => mutate(() => addParam(pm, opName, k, v) !== false && commit()))),
    h('button', { class: 'once' + (p[3] === true || p[3] === 'true' ? ' on' : ''), title: 'triggerOnce: fire at most once per round', onclick: () => mutate(() => { pad(); p[3] = !(p[3] === true || p[3] === 'true'); }) }, 'once'),
    paramsView(pm, commit, opName));
  return { nodes, color };
}
function addParam(pm, opName, k, v) {
  if (pm.mode === 'expr') { toast('Params are one expression here — edit it directly', { err: true }); return false; }
  if (pm.mode === 'empty') { pm.mode = 'obj'; pm.v = { t: 'obj', entries: [] }; }
  if (pm.mode === 'bare') { pm.mode = 'obj'; pm.v = { t: 'obj', entries: [[primaryKey(opName), primToModel(pm.value)]] }; }
  if (pm.v.entries.some(e => e[0] === k)) { toast(`“${k}” is already there`); return false; }
  pm.v.entries.push([k, v]);
}
/* parameters render as rows under the op: name · value · type · meaning */
const TYPE_LABEL = v => v === null ? 'null' : v === true || v === false ? 'yes/no' : typeof v === 'string' ? 'text' : v.t === 'num' ? 'number' : v.t === 'expr' ? 'ƒx' : v.t === 'obj' ? 'object' : 'list';
function pgrid(rows, keys, cls) {
  const w = Math.min(210, Math.max(72, Math.max(0, ...keys.map(k => String(k).length)) * 8.2 + 22));
  return h('div', { class: 'pgrid' + (cls ? ' ' + cls : ''), style: { '--kw': w + 'px' } }, ...rows);
}
function prow(keyEl, valEl, o = {}) {
  return h('div', { class: 'prow' + (o.block ? ' block' : '') },
    h('div', { class: 'pkc' }, keyEl),
    h('div', { class: 'pvc' }, ...[valEl, o.type, o.meta ? h('span', { class: 'pmeta', title: o.meta }, o.meta) : null].filter(Boolean)),
    o.x || null);
}
const addRow = (label, onclick) => h('button', { class: 'padd-row', onclick }, ic('plus'), label);
const removeBtn = (title, fn) => h('button', { class: 'x', title, onclick: () => mutate(fn) }, ic('x'));
const addParamBtn = onclick => h('button', { class: 'once addp', title: 'Add a parameter', onclick }, ic('plus'), 'param');
function paramsView(pm, commit, opName) {
  const info = opInfo(opName);
  if (pm.mode === 'empty') return null;
  if (pm.mode === 'expr') return pgrid([prow(h('span', { class: 'pk static' }, 'params'), ed({ get: () => pm.expr, set: t => { pm.expr = t; commit(); }, cls: 'expr', hl: true }), { meta: 'one expression builds the whole params object' })], ['params']);
  if (pm.mode === 'bare') {
    const pk = primaryKey(opName); const pdef = pdefFor(info, pk);
    return pgrid([prow(h('span', { class: 'pk static', title: pdef ? pdef[3] : '' }, pk),
      ed({ get: () => pm.value, set: t => { pm.value = t; commit(); }, cls: 'str', ph: 'value' }),
      { type: h('span', { class: 'ptype main', title: `Main value, written without a key. The converter turns it into {"${pk}": …}` }, 'main'), meta: pdef ? pdef[3] : null,
        x: removeBtn('Remove the main value', () => { pm.mode = 'empty'; commit(); }) })], [pk]);
  }
  const { rows, keys } = objRows(pm.v, commit, info);
  if (!pm.strict && info && ANIM_PAYLOAD.has(info.n.toLowerCase())) rows.push(h('div', { class: 'hint prow-hint' }, 'Written as {"Param": value} — read as animator parameters'));
  return rows.length ? pgrid(rows, keys) : null;
}
const OPLIST_LABEL = { operations: 'then', elseOperations: 'else', onComplete: 'on complete', onCrashSave: 'on crash save', actions: 'actions' };
function isOpList(k, v) {
  if (!v || v.t !== 'arr') return false;
  if (!v.items.length) return /operations$|^on[A-Z]\w*$|^actions$/i.test(k);
  return v.items.every(x => x && x.t === 'obj' && x.entries.some(e => e[0] === 'op'));
}
function objRows(objV, commit, info, skip) {
  const rows = [], keys = [];
  objV.entries.forEach(entry => {
    const [k, v] = entry; if (skip && skip.has(k)) return;
    const pdef = pdefFor(info, k);
    const anim = !pdef && info && ANIM_PAYLOAD.has(info.n.toLowerCase()); // PlayAnimation sets any other key as an Animator parameter
    const menuFor = e => keyMenu(e.currentTarget, objV, entry, commit, pdef);
    const keyBtn = h('button', { class: 'pk' + (info && !pdef && !anim ? ' unk' : ''), title: pdef ? `${pdef[3]}\n${pdef[1]} · default ${pdef[2]}` : anim ? 'Set on the Animator as a parameter of this name' : (info ? 'Not in the op reference: Unity ignores it' : k), onclick: menuFor }, k);
    const x = removeBtn('Remove ' + k, () => { objV.entries.splice(objV.entries.indexOf(entry), 1); commit(); });
    if (isOpList(k, v)) { rows.push(h('div', { class: 'prow block' }, opListNest(k, v, commit, keyBtn, x))); return; }
    keys.push(k);
    const type = h('button', { class: 'ptype', title: 'Change type, rename or remove', onclick: menuFor }, TYPE_LABEL(v));
    const meta = pdef ? pdef[3] : anim ? 'Animator parameter' : info ? 'not in the op reference: Unity ignores it' : null;
    if (isPrim(v)) { rows.push(prow(keyBtn, valEd(entry, commit), { type, meta, x })); return; }
    if (v.t === 'obj') { rows.push(prow(keyBtn, objGrid(v, commit), { block: true, x })); return; }
    if (v.items.length && v.items.every(it => it && it.t === 'obj')) { rows.push(prow(keyBtn, itemList(v, commit), { block: true, x })); return; }
    rows.push(prow(keyBtn, rawEd(entry, commit), { type, meta, x }));
  });
  return { rows, keys };
}
function objGrid(objV, commit) {
  const { rows, keys } = objRows(objV, commit, null);
  rows.push(addRow('Add key', e => paramMenu(e.currentTarget, objV, null, (nk, nv) => mutate(() => { if (objV.entries.some(x => x[0] === nk)) { toast(`“${nk}” is already there`); return false; } objV.entries.push([nk, nv]); commit(); }))));
  return pgrid(rows, keys, 'sub');
}
function itemList(v, commit) {
  const box = h('div', { class: 'ilist' });
  v.items.forEach((item, ii) => box.append(h('div', { class: 'item' },
    h('div', { class: 'ihead' }, 'item ' + (ii + 1), removeBtn('Remove item', () => { v.items.splice(ii, 1); commit(); })), objGrid(item, commit))));
  box.append(addRow('Add item', () => mutate(() => { v.items.push(clone(v.items[v.items.length - 1])); commit(); })));
  return box;
}
function valEd(entry, commit) {
  const v = entry[1];
  if (v === true || v === false) return h('button', { class: 'tog ' + (v ? 't' : 'f'), onclick: () => mutate(() => { entry[1] = !entry[1]; commit(); }) }, String(v));
  if (v === null) return h('span', { class: 'ed', style: { color: 'var(--faint)' } }, 'null');
  if (typeof v === 'string') return ed({ get: () => entry[1], set: t => { entry[1] = t; commit(); }, cls: 'str', ph: 'empty' });
  if (v.t === 'num') return ed({ get: () => entry[1].raw, set: t => { entry[1] = { t: 'num', raw: t.trim() }; commit(); }, cls: 'num', validate: t => NUMRE.test(t.trim()), ph: '0' });
  return ed({ get: () => entry[1].raw, set: t => { entry[1] = { t: 'expr', raw: t.trim() || '0' }; commit(); }, cls: 'expr', hl: true, title: 'Bare expression (no quotes)' });
}
function rawEd(entry, commit) {
  let el;
  el = ed({ get: () => ser(entry[1]), set: t => { try { entry[1] = parseRelaxed(t); el.classList.remove('bad'); commit(); } catch { el.classList.add('bad'); } }, cls: '', title: 'JSON' });
  return el;
}
function opListNest(k, v, commit, keyBtn, x) {
  const lbl = OPLIST_LABEL[k] || k; const n = v.items.length;
  const nest = h('div', { class: 'nest' + (k === 'operations' ? ' then' : k === 'elseOperations' ? ' else' : ''), style: { flexBasis: '100%' } },
    h('div', { class: 'nlbl' }, h('span', { class: 'nkw' }, lbl.toUpperCase()), keyBtn || null, h('span', { class: 'hint' }, `${n} op${n === 1 ? '' : 's'}`), x || null));
  v.items.forEach((item, ii) => nest.append(jsonOp(v, ii, commit)));
  nest.append(addRow('Add op', e => opMenu(e.currentTarget, nm => mutate(() => { v.items.push(newJsonOp(nm)); commit(); }))));
  return nest;
}
function newJsonOp(n) {
  const sp = starterParams(n);
  const entries = [['op', n]];
  if (sp.entries.length) entries.push(['params', sp]);
  entries.push(['TargetObjectId', '']);
  return { t: 'obj', entries };
}
function jsonOp(list, ii, commit) {
  const item = list.items[ii];
  const E = k => item.entries.find(e => e[0] === k);
  const setE = (k, v) => { const e = E(k); if (e) e[1] = v; else item.entries.push([k, v]); };
  const name = typeof (E('op') || [])[1] === 'string' ? E('op')[1] : ''; const info = opInfo(name); const color = groupColor(info && info.g);
  const box = h('div', { class: 'jop', style: { '--c': color } });
  const ref = { kind: 'jop', obj: item, opName: name };
  box.addEventListener('mousedown', e => { if (e.target.closest('.jop') !== box) return; e.stopPropagation(); select(ref); });
  const line = h('div', { class: 'jline' }, h('span', { class: 'dotop', style: { marginTop: 0 } }),
    h('button', { class: 'opn' + (info ? '' : ' unknown'), title: info ? info.d : 'Pick an op', onclick: e => opMenu(e.currentTarget, n => mutate(() => { setE('op', n); commit(); })) }, name || 'Pick an op', ic('chev')));
  const tE = E('TargetObjectId');
  if (!info || info.t !== 'none' || (tE && tE[1])) line.append(W('on'), ed({ get: () => (E('TargetObjectId') || [])[1] ?? '', set: t => { setE('TargetObjectId', t.trim()); commit(); }, cls: 'tgt' + (tE && tE[1] ? '' : ' none'), ph: 'no target', suggest: SRC.objs, warn: v => v && !targetOk(v) }));
  let pe = E('params'); if (pe && pe[1] && pe[1].t !== 'obj') pe = null;
  const pv = pe ? pe[1] : null;
  const add = (k, v) => mutate(() => { let e = E('params'); if (!e) { e = ['params', { t: 'obj', entries: [] }]; item.entries.push(e); } if (e[1].entries.some(x => x[0] === k)) { toast(`“${k}” is already there`); return false; } e[1].entries.push([k, v]); commit(); });
  ref.addParam = (k, type, def) => add(k, defaultFor(type, def));
  const once = E('triggerOnce');
  line.append(h('span', { class: 'sp' }),
    addParamBtn(e => paramMenu(e.currentTarget, pv, info, add)),
    h('button', { class: 'once' + (once && once[1] === true ? ' on' : ''), title: 'triggerOnce: fire at most once per round', onclick: () => mutate(() => { if (once && once[1] === true) item.entries.splice(item.entries.indexOf(once), 1); else setE('triggerOnce', true); commit(); }) }, 'once'),
    removeBtn('Remove op', () => { list.items.splice(ii, 1); commit(); }));
  box.append(line);
  const a = pv ? objRows(pv, commit, info) : { rows: [], keys: [] };
  const b = objRows(item, commit, null, new Set(['op', 'TargetObjectId', 'params', 'triggerOnce']));
  if (a.rows.length + b.rows.length) box.append(pgrid(a.rows.concat(b.rows), a.keys.concat(b.keys)));
  return box;
}
function keyMenu(anchor, objV, entry, commit, pdef) {
  const v = entry[1]; const raw = typeof v === 'string' ? v : v && v.raw !== undefined ? v.raw : v === true || v === false ? String(v) : '';
  const conv = (label, mk, on) => ({ label, icon: on ? 'check' : null, onClick: () => mutate(() => { entry[1] = mk(); commit(); }) });
  const isStr = typeof v === 'string', isNum = v && v.t === 'num', isB = v === true || v === false, isEx = v && v.t === 'expr';
  menu(anchor, [
    ...(pdef ? [{ label: pdef[0], desc: `${pdef[3]} (${pdef[1]}, default ${pdef[2]})`, onClick: () => { } }, 'sep'] : []),
    conv('Text  "…"', () => raw, isStr), conv('Number', () => ({ t: 'num', raw: NUMRE.test(raw) ? raw : (parseFloat(raw) || 0) + '' }), isNum),
    conv('True / false', () => raw === 'true' || raw === '1', isB), conv('Expression (no quotes)', () => ({ t: 'expr', raw: raw || '0' }), isEx),
    'sep',
    { label: 'Rename key…', icon: 'note', onClick: async () => { const n = await promptBox('Rename key', null, entry[0], 'Rename'); if (n) mutate(() => { entry[0] = n; commit(); }); } },
    { label: 'Remove', icon: 'trash', danger: true, onClick: () => mutate(() => { objV.entries.splice(objV.entries.indexOf(entry), 1); commit(); }) },
  ]);
}
function paramMenu(anchor, objV, info, add) {
  const have = new Set(objV ? objV.entries.map(e => e[0]) : []);
  const known = pkeys(info).filter(x => !have.has(x[0]));
  const lifted = info ? Object.keys(LIFTED).filter(k => !have.has(k)) : [];
  menu(anchor, [
    ...known.map(x => ({ label: x[0], code: true, desc: x[3], hint: x[1], onClick: () => add(x[0], defaultFor(x[1], x[2])) })),
    ...(known.length ? ['sep'] : []),
    ...lifted.map(k => ({ label: k, code: true, desc: LIFTED[k], hint: 'any op', onClick: () => add(k, '') })),
    ...(lifted.length ? ['sep'] : []),
    { label: 'Custom key…', icon: 'plus', onClick: async () => { const k = await promptBox('New parameter', 'Key name, exactly as the op reads it.', '', 'Add'); if (k) add(k, ''); } },
  ], { search: known.length > 6 ? 'Find a parameter…' : null, width: 340 });
}
function opMenu(anchor, pick) {
  const counts = S.ix.ops;
  const used = OPS.filter(o => counts.has(o.n)).sort((a, b) => counts.get(b.n) - counts.get(a.n)).slice(0, 8);
  menu(anchor, [
    ...used.map(o => ({ label: o.n, code: true, color: groupColor(o.g), desc: o.d.split('. ')[0], hint: `${counts.get(o.n)}×`, group: 'Most used here', onClick: () => pick(o.n) })),
    ...OPS.map(o => ({ label: o.n, code: true, color: groupColor(o.g), desc: o.d.split('. ')[0], hint: o.k, group: o.g, onClick: () => pick(o.n) })).sort((a, b) => OPGROUPS.indexOf(a.group) - OPGROUPS.indexOf(b.group)),
  ], { search: `Search ${OPS.length} ops — name or what it does`, width: 420 });
}

/* ---------- variables, comments, raw ---------- */
function varsCard(arr, from, to) {
  const card = h('div', { class: 'card vcard' });
  const vars = arr.slice(from, to);
  const key = 'v' + (vars[0].sid || vars[0].name); const big = vars.length >= 10;
  const folded = big !== S.collapsed.has(key); // big groups start folded; the click flips it
  const flip = () => { S.collapsed.has(key) ? S.collapsed.delete(key) : S.collapsed.add(key); saveCollapsed(); renderSheet(); };
  card.append(h('div', { class: 'vh', style: { cursor: 'pointer' }, onclick: flip }, h('span', { class: 'chev', style: { height: '18px', width: '18px' } }, ic('chev', folded ? 'rot' : '')), `${vars.length} variable${vars.length > 1 ? 's' : ''}`, h('span', { class: 'sp' }), h('span', { style: { textTransform: 'none', letterSpacing: 0, fontWeight: 500 } }, 'tmp_ = reset on load, never saved')));
  if (folded) {
    const strip = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '5px', padding: '0 6px 6px' } });
    for (const v of vars) { S.elMap.set(v, card); strip.append(h('button', { class: 'ed var', style: { cursor: 'pointer', fontSize: '12px' }, title: `${v.type} = ${v.initialValue}${v.comment ? '\n' + v.comment : ''}`, onclick: () => jumpTo(S.cur, v) }, v.name)); }
    card.append(strip); return card;
  }
  for (const v of vars) card.append(varRow(arr, v));
  card.append(h('button', { class: 'add-act', style: { marginLeft: '4px' }, onclick: () => mutate(() => { arr.splice(arr.indexOf(vars[vars.length - 1]) + 1, 0, newVariable()); }) }, ic('plus'), 'Add variable'));
  return card;
}
function newVariable(name) {
  let n = name || 'tmp_new'; let k = 1; while (S.ix.vars.has(n)) n = (name || 'tmp_new') + (++k);
  return { eventType: 'variable', name: n, type: 'number', initialValue: '0', comment: '', isStatic: false, isConstant: false, sid: newSid() };
}
function varRow(arr, v) {
  const uses = Math.max(0, (S.ix.tokens.get(v.name) || 0));
  const row = h('div', { class: 'vrow' }); const ref = { kind: 'var', obj: v, arr }; row._ref = ref; S.elMap.set(v, row);
  row.addEventListener('mousedown', () => select(ref));
  row.addEventListener('contextmenu', e => { if (editingHere(e)) return; e.preventDefault(); select(ref); varMenu(atMouse(e), ref); });
  dropTarget(row, ref);
  const initCls = v.type === 'string' ? 'str' : v.type === 'number' ? 'num' : '';
  row.append(...[
    (() => { const k = h('span', { class: 'kw', title: 'Drag to move this variable' }, v.isConstant ? 'CONST' : 'VAR'); dragSource(k, ref, row); return k; })(),
    ed({ get: () => v.name, set: t => { v.name = t.trim(); }, cls: 'var', ph: 'name', onCommit: (nv, old) => {
      if (!nv) { v.name = old; return; }
      const n = S.ix.tokens.get(old) || 0;
      if (n > 1) setTimeout(() => toast(`Renamed. ${n - 1} place${n > 2 ? 's' : ''} still use “${old}”`, { action: { label: 'Rename those too', fn: () => renameEverywhere(old, nv) } }), 50);
    } }),
    h('span', { class: 'eq' }, '='),
    v.type === 'boolean' ? boolTog(v, 'initialValue') : ed({ get: () => v.initialValue, set: t => { v.initialValue = t; }, cls: initCls, ph: v.type === 'string' ? 'empty' : '0', validate: t => v.type !== 'number' || NUMRE.test(t.trim()) }),
    h('button', { class: 'sel', title: 'Type', onclick: e => menu(e.currentTarget, ['number', 'string', 'boolean'].map(t => ({ label: t, icon: v.type === t ? 'check' : null, onClick: () => mutate(() => { v.type = t; v.initialValue = t === 'number' ? '0' : t === 'boolean' ? 'false' : ''; }) }))) }, v.type, ic('chev')),
    /^tmp_/.test(v.name) ? h('span', { class: 'badge when', title: 'Reset on every load, never uploaded' }, 'tmp') : null,
    v.isStatic ? h('span', { class: 'badge' }, 'static') : null,
    uses <= 1 ? h('span', { class: 'badge', title: 'Name never appears anywhere else in the project' }, 'unused') : null,
    ed({ get: () => v.comment, set: t => { v.comment = t; }, cls: 'cm', ph: 'add note' }),
    h('span', { style: { flex: 1 } }),
    h('button', { class: 'x', title: 'More', style: { color: 'var(--mute)' }, onclick: e => menu(e.currentTarget, [
      { label: 'Find usages', icon: 'search', onClick: () => { select(ref); S.sideTab = 'guide'; showSide(true); renderSide(); } },
      { label: v.isStatic ? 'Not static' : 'Make static', icon: 'layers', onClick: () => mutate(() => { v.isStatic = !v.isStatic; }) },
      { label: v.isConstant ? 'Not constant' : 'Make constant', icon: 'layers', onClick: () => mutate(() => { v.isConstant = !v.isConstant; }) },
      { label: 'Rename everywhere…', icon: 'note', onClick: async () => { const n = await promptBox('Rename variable everywhere', `Replaces “${v.name}” in every sheet: declarations, conditions, actions and op params.`, v.name, 'Rename'); if (n && n !== v.name) renameEverywhere(v.name, n); } },
      'sep', { label: 'Delete variable', icon: 'trash', danger: true, onClick: () => mutate(() => { arr.splice(arr.indexOf(v), 1); }) }]) }, ic('more'))].filter(Boolean));
  return row;
}
function commentCard(arr, ev, parentEv) {
  const title = !parentEv && isTitle(ev);
  const card = h('div', { class: 'ccard' + (title ? ' title' : '') }); const ref = { kind: 'comment', obj: ev, arr }; card._ref = ref; S.elMap.set(ev, card);
  card.addEventListener('mousedown', () => select(ref));
  const grip = h('button', { class: 'grip', draggable: 'true', style: { opacity: .6 } }, ic('grip')); dragSource(grip, ref, card);
  card.addEventListener('contextmenu', e => { if (editingHere(e)) return; e.preventDefault(); select(ref); commentMenu(atMouse(e), ref); });
  if (!title) card.append(ic('note'));
  card.append(ed({ get: () => ev.text, set: t => { ev.text = t; }, ph: 'Write a comment', multiline: true }),
    h('button', { class: 'x', title: 'Delete comment', onclick: () => mutate(() => { arr.splice(arr.indexOf(ev), 1); }) }, ic('x')));
  dropTarget(card, ref);
  return card;
}
function rawCard(arr, ev) {
  const card = h('div', { class: 'card rawcard' }, h('span', { class: 'badge warn' }, ev.eventType || 'unknown'), ' ', h('span', { class: 'hint' }, 'Shown as-is; this editor keeps it unchanged.'), h('pre', null, JSON.stringify(ev, null, 2).slice(0, 2000)));
  S.elMap.set(ev, card); return card;
}

/* =========================================================================================
   adding things
   ========================================================================================= */
const COND_TEMPLATES = [
  { label: 'Compare variable', desc: 'tmp_x = 1', group: 'Checks', make: () => ({ id: 'compare-eventvar', objectClass: 'System', parameters: { variable: '', comparison: 0, value: '0' } }) },
  { label: 'Compare two values', desc: 'Any two expressions', group: 'Checks', make: () => ({ id: 'compare-two-values', objectClass: 'System', parameters: { 'first-value': '', comparison: 0, 'second-value': '' } }) },
  { label: 'Is touching object', desc: 'Touch is held on an object', group: 'Checks', make: () => ({ id: 'is-touching-object', objectClass: 'Touch', parameters: { object: '' } }) },
  { label: 'Is overlapping', desc: 'Ball overlaps an object (becomes OnTriggerCollide)', group: 'Checks', make: () => ({ id: 'is-overlapping-another-object', objectClass: 'Ball', parameters: { object: '' } }) },
  { label: 'On touched object', desc: 'Click → Actions[obj].OnClick / OnTouchEnd', group: 'Triggers', make: () => ({ id: 'on-touched-object', objectClass: 'Touch', parameters: { object: '', type: 'start' } }) },
  { label: 'On collision', desc: 'Ball hits something → OnCollide', group: 'Triggers', make: () => ({ id: 'on-collision-with-another-object', objectClass: 'Ball', parameters: { object: '' } }) },
  { label: 'On start of layout', desc: 'Runs once after build → Intro', group: 'Triggers', make: () => ({ id: 'on-start-of-layout', objectClass: 'System' }) },
  { label: 'Every X seconds', desc: 'TickEvents with every-Ns', group: 'Triggers', make: () => ({ id: 'every-x-seconds', objectClass: 'System', parameters: { 'interval-seconds': '1' } }) },
  { label: 'AJAX completed', desc: 'AjaxListeners onSuccess', group: 'Triggers', make: () => ({ id: 'on-completed', objectClass: 'AJAX', parameters: { tag: '"tag"' } }) },
  { label: 'AJAX error', desc: 'AjaxListeners onSuccess: false', group: 'Triggers', make: () => ({ id: 'on-error', objectClass: 'AJAX', parameters: { tag: '"tag"' } }) },
  { label: 'On signal', desc: 'SignalListeners', group: 'Triggers', make: () => ({ id: 'on-signal', objectClass: 'System', parameters: { tag: '"tag"' } }) },
];
function addCondMenu(anchor, ev) {
  menu(anchor, COND_TEMPLATES.map(t => ({ label: t.label, desc: t.desc, group: t.group, onClick: () => mutate(() => {
    const c = t.make(); const nc = { id: c.id, objectClass: c.objectClass, sid: newSid() }; if (c.parameters) nc.parameters = c.parameters;
    const cs = ev.conditions || (ev.conditions = []);
    if (isTrigger(nc)) { const at = isElse(ev) ? 1 : 0; cs.splice(at, 0, nc); } else cs.push(nc);
    S.collapsed.delete(ev.sid);
  }) })), { search: 'Add a condition…', width: 340 });
}
function starterParams(n) { // the op's main param (x + y for positions), seeded from the reference example
  const info = opInfo(n); if (!info) return { t: 'obj', entries: [] };
  const ex = (info.ex && info.ex.params) || {};
  const first = info.p.find(x => pnames(x[0]).length);
  const fk = first ? pnames(first[0]) : [];
  const keys = !first ? [] : fk[0] === 'x' && (fk.includes('y') || info.p.some(x => x[0] === 'y')) ? ['x', 'y'] : [fk[0]];
  return { t: 'obj', entries: keys.map(k => { const d = pdefFor(info, k); return [k, k in ex ? toModel(ex[k]) : defaultFor(d && d[1], d && d[2])]; }) };
}
function bridgeAction(n) {
  const sp = starterParams(n);
  const params = sp.entries.length ? c3Lit(ser(sp)) : '""';
  return { callFunction: 'execute_bundle_operation', sid: newSid(), parameters: ['""', c3Lit(n), params, false] };
}
const ACTION_TEMPLATES = [
  { label: 'Set variable', desc: 'tmp_x = value → VariableAction set', icon: 'var', make: () => ({ id: 'set-eventvar-value', objectClass: 'System', sid: newSid(), parameters: { variable: '', value: '0' } }) },
  { label: 'Add to variable', desc: 'VariableAction add', icon: 'plus', make: () => ({ id: 'add-to-eventvar', objectClass: 'System', sid: newSid(), parameters: { variable: '', value: '1' } }) },
  { label: 'Subtract from variable', desc: 'VariableAction subtract', icon: 'plus', make: () => ({ id: 'subtract-from-eventvar', objectClass: 'System', sid: newSid(), parameters: { variable: '', value: '1' } }) },
  { label: 'Set boolean', desc: 'true / false', icon: 'check', make: () => ({ id: 'set-boolean-eventvar', objectClass: 'System', sid: newSid(), parameters: { variable: '', value: 'true' } }) },
  { label: 'Wait', desc: 'Delay the rest of this event', icon: 'refresh', make: () => ({ id: 'wait', objectClass: 'System', sid: newSid(), parameters: { seconds: '0.5', 'use-timescale': true } }) },
  { label: 'AJAX request', desc: 'GET a URL with a tag', icon: 'download', make: () => ({ id: 'request-url', objectClass: 'AJAX', sid: newSid(), parameters: { tag: '"tag"', url: '"https://"' } }) },
  { label: 'AJAX post', desc: 'POST a body with a tag', icon: 'download', make: () => ({ id: 'post-to-url', objectClass: 'AJAX', sid: newSid(), parameters: { tag: '"tag"', url: '"https://"', data: '"{}"', method: '"POST"' } }) },
  { label: 'Comment', desc: 'A note between actions', icon: 'note', make: () => ({ type: 'comment', text: '' }) },
];
function addActionMenu(anchor, ev, at) {
  const ins = a => mutate(() => { const acts = ev.actions || (ev.actions = []); acts.splice(at, 0, a); S.collapsed.delete(ev.sid); S.sel = { kind: 'action', obj: a, arr: acts, ev }; });
  menu(anchor, [
    { label: 'Unity op…', desc: 'execute_bundle_operation — PlayAnimation, SetText, DoMove…', icon: 'layers', onClick: () => setTimeout(() => opMenu(anchor, n => ins(bridgeAction(n))), 0) },
    { label: 'Call function…', desc: 'Run one of your functions', icon: 'fn', onClick: () => setTimeout(() => menu(anchor, SRC.funcs().map(f => ({ label: f.v, code: true, hint: f.hint, onClick: () => ins({ callFunction: f.v, sid: newSid() }) })), { search: 'Find a function…' }), 0) },
    'sep',
    ...ACTION_TEMPLATES.map(t => ({ label: t.label, desc: t.desc, icon: t.icon, onClick: () => ins(t.make()) })),
  ], { width: 340 });
}
function addEvent(arr, at, type, parentEv) {
  const make = {
    block: () => ({ eventType: 'block', conditions: [], actions: [], sid: newSid() }),
    function: () => { let n = 'NewFunction', k = 1; while (S.ix.funcs.has(n)) n = 'NewFunction' + (++k); return { functionName: n, functionDescription: '', functionCategory: '', functionReturnType: 'none', functionCopyPicked: false, functionIsAsync: false, functionParameters: [], eventType: 'function-block', conditions: [], actions: [], sid: newSid() }; },
    variable: () => newVariable(),
    comment: () => ({ eventType: 'comment', text: '' }),
  }[type];
  const ev = make();
  mutate(() => { arr.splice(at == null ? arr.length : at, 0, ev); S.sel = { kind: 'event', obj: ev, arr }; });
  requestAnimationFrame(() => { const el = S.elMap.get(ev); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); const e1 = el.querySelector('.ed'); if (e1 && (type !== 'block')) e1.focus(); } });
}
function addElse(arr, ev) {
  const e = { eventType: 'block', conditions: [{ id: 'else', objectClass: 'System', sid: newSid() }], actions: [], sid: newSid() };
  mutate(() => { let i = arr.indexOf(ev) + 1; if (!isElse(ev)) while (arr[i] && isElse(arr[i])) i++; arr.splice(i, 0, e); });
}
function addSubEvent(ev) {
  const e = { eventType: 'block', conditions: [], actions: [], sid: newSid() };
  mutate(() => { (ev.children || (ev.children = [])).push(e); S.collapsed.delete(ev.sid); S.sel = { kind: 'event', obj: e, arr: ev.children }; });
}

/* =========================================================================================
   menus for events / actions; move, copy, paste
   ========================================================================================= */
// a menu anchor at the mouse, so right-click menus open where you clicked
const atMouse = e => { const x = e.clientX, y = e.clientY; return { getBoundingClientRect: () => ({ left: x, right: x, top: y, bottom: y, width: 0, height: 0 }) }; };
// right-click on a text field you are typing in keeps the browser's own menu (copy / paste)
const editingHere = e => { const f = e.target.closest && e.target.closest('.ed'); return !!f && document.activeElement === f; };
function refOf(el) { let n = el; while (n && !n._ref) n = n.parentElement; return (n && n._ref) || S.sel; }
function insertActionAt(ev, a, at) {
  mutate(() => { const acts = ev.actions || (ev.actions = []); acts.splice(at == null ? acts.length : at, 0, a); S.collapsed.delete(ev.sid); S.sel = { kind: 'action', obj: a, arr: acts, ev }; });
}
const addActionAt = (anchor, ev, at) => S.layout === 'unity' ? addCompPopup(anchor, ev, at) : addActionMenu(anchor, ev, at);
// the "Add here" part of every right-click menu: adds next to (or inside) what was clicked
function addHereItems(ref, anchor) {
  const out = []; const add = (label, icon, fn) => out.push({ label, icon, group: 'Add here', onClick: fn });
  const later = fn => () => setTimeout(fn, 0);
  if (ref.kind === 'end') {
    for (const [t, l, i] of [['block', 'Event', 'bolt'], ['function', 'Function', 'fn'], ['variable', 'Variable', 'var'], ['comment', 'Comment', 'note']]) add(l, i, () => addEvent(ref.arr, null, t));
    return out;
  }
  const ev = ref.kind === 'event' ? ref.obj : ref.ev;
  const holds = !!ev && (ev.eventType === 'block' || ev.eventType === 'function-block');
  if (ref.kind === 'action') {
    const i = ref.arr.indexOf(ref.obj);
    add('Action above…', 'up', later(() => addActionAt(anchor, ev, i)));
    add('Action below…', 'down', later(() => addActionAt(anchor, ev, i + 1)));
    add('Unity op below…', 'layers', later(() => opMenu(anchor, n => insertActionAt(ev, bridgeAction(n), i + 1))));
  }
  if (holds) {
    if (ref.kind !== 'action') add('Action…', 'plus', later(() => addActionAt(anchor, ev, (ev.actions || []).length)));
    add('Condition…', 'bolt', later(() => addCondMenu(anchor, ev)));
    add('Sub-event inside', 'right', () => addSubEvent(ev));
  }
  if (EVK.has(ref.kind) && ref.arr) {
    const arr = ref.arr, i = arr.indexOf(ref.obj);
    let top = i; while (top > 0 && isElse(arr[top])) top--; // never split an IF from its ELSE
    let below = i + 1; while (arr[below] && isElse(arr[below])) below++;
    if (ref.obj.eventType === 'block') add('Else after', 'plus', () => addElse(arr, ref.obj));
    add('Event above', 'up', () => addEvent(arr, top, 'block'));
    add('Event below', 'down', () => addEvent(arr, below, 'block'));
    if (ref.kind === 'var') add('Variable below', 'var', () => addEvent(arr, i + 1, 'variable'));
    else add('Variable above', 'var', () => addEvent(arr, top, 'variable'));
    add('Comment above', 'note', () => addEvent(arr, top, 'comment'));
    add('Function below', 'fn', () => addEvent(arr, below, 'function'));
  }
  return out;
}
function varMenu(anchor, ref) {
  const v = ref.obj;
  menu(anchor, [...addHereItems(ref, anchor), 'sep', ...smartItems(ref),
    { label: 'Rename everywhere…', icon: 'note', onClick: async () => { const n = await promptBox('Rename variable everywhere', `Replaces “${v.name}” in every sheet.`, v.name, 'Rename'); if (n && n !== v.name) renameEverywhere(v.name, n); } },
    { label: 'Duplicate', icon: 'copy', hint: MOD + 'D', onClick: () => duplicateSel(ref) },
    { label: 'Move up', icon: 'up', hint: '⌥↑', onClick: () => moveSel(ref, -1) },
    { label: 'Move down', icon: 'down', hint: '⌥↓', onClick: () => moveSel(ref, 1) },
    'sep', { label: 'Delete', icon: 'trash', danger: true, hint: '⌫', onClick: () => deleteSel(ref) }]);
}
function commentMenu(anchor, ref) {
  menu(anchor, [...addHereItems(ref, anchor), 'sep',
    { label: 'Duplicate', icon: 'copy', hint: MOD + 'D', onClick: () => duplicateSel(ref) },
    { label: 'Move up', icon: 'up', hint: '⌥↑', onClick: () => moveSel(ref, -1) },
    { label: 'Move down', icon: 'down', hint: '⌥↓', onClick: () => moveSel(ref, 1) },
    'sep', { label: 'Delete', icon: 'trash', danger: true, hint: '⌫', onClick: () => deleteSel(ref) }]);
}
function sheetEndMenu(anchor) {
  const arr = S.cur.data.events;
  menu(anchor, [...addHereItems({ kind: 'end', arr }, anchor),
    S.clip && S.clip.kind === 'event' ? 'sep' : null, S.clip && S.clip.kind === 'event' ? { label: 'Paste at the end', icon: 'copy', hint: MOD + 'V', onClick: () => pasteAt(null) } : null].filter(Boolean));
}
function eventMenu(anchor, arr, ev, pre = []) {
  const isFn = ev.eventType === 'function-block';
  menu(anchor, [
    ...pre, pre.length ? 'sep' : null,
    ...smartItems({ kind: 'event', obj: ev, arr }),
    !pre.length ? { label: 'Add sub-event', icon: 'plus', hint: 'runs inside', onClick: () => addSubEvent(ev) } : null,
    !pre.length && !isFn ? { label: 'Add Else', icon: 'plus', onClick: () => addElse(arr, ev) } : null,
    !pre.length ? 'sep' : null,
    { label: 'Duplicate', icon: 'copy', hint: MOD + 'D', onClick: () => duplicateSel({ kind: 'event', obj: ev, arr }) },
    { label: 'Copy', icon: 'copy', hint: MOD + 'C', onClick: () => copySel({ kind: 'event', obj: ev, arr }) },
    S.clip ? { label: S.clip.kind === 'event' ? 'Paste event after' : 'Paste action into', icon: 'copy', hint: MOD + 'V', onClick: () => pasteAt({ kind: 'event', obj: ev, arr }) } : null,
    { label: ev.disabled ? 'Enable' : 'Disable', icon: ev.disabled ? 'eye' : 'eyeoff', onClick: () => mutate(() => { if (ev.disabled) delete ev.disabled; else ev.disabled = true; }) },
    'sep',
    { label: 'Move up', icon: 'up', hint: '⌥↑', onClick: () => moveSel({ kind: 'event', obj: ev, arr }, -1) },
    { label: 'Move down', icon: 'down', hint: '⌥↓', onClick: () => moveSel({ kind: 'event', obj: ev, arr }, 1) },
    { label: 'Make sub-event of the one above', icon: 'right', hint: 'Tab', onClick: () => indentSel({ kind: 'event', obj: ev, arr }) },
    { label: 'Move out one level', icon: 'left', hint: '⇧Tab', onClick: () => outdentSel({ kind: 'event', obj: ev, arr }) },
    'sep',
    { label: 'Delete', icon: 'trash', danger: true, hint: '⌫', onClick: () => deleteSel({ kind: 'event', obj: ev, arr }) },
  ].filter(Boolean));
}
function actionMenu(anchor, ref, pre = []) {
  const a = ref.obj;
  menu(anchor, [
    ...pre, pre.length ? 'sep' : null,
    ...smartItems(ref),
    { label: 'Duplicate', icon: 'copy', hint: MOD + 'D', onClick: () => duplicateSel(ref) },
    { label: 'Copy', icon: 'copy', hint: MOD + 'C', onClick: () => copySel(ref) },
    S.clip ? { label: 'Paste after', icon: 'copy', hint: MOD + 'V', onClick: () => pasteAt(ref) } : null,
    { label: a.disabled ? 'Enable' : 'Disable', icon: a.disabled ? 'eye' : 'eyeoff', onClick: () => mutate(() => { if (a.disabled) delete a.disabled; else a.disabled = true; }) },
    { label: 'Move up', icon: 'up', hint: '⌥↑', onClick: () => moveSel(ref, -1) },
    { label: 'Move down', icon: 'down', hint: '⌥↓', onClick: () => moveSel(ref, 1) },
    isBridge(a) && opInfo(ref.opName) ? { label: 'Open op guide', icon: 'book', onClick: () => { select(ref); S.sideTab = 'guide'; showSide(true); renderSide(); } } : null,
    'sep', { label: 'Delete', icon: 'trash', danger: true, hint: '⌫', onClick: () => deleteSel(ref) },
  ].filter(Boolean));
}
function deleteSel(ref) {
  if (!ref || !['event', 'action', 'var', 'comment'].includes(ref.kind)) return;
  mutate(() => { const i = ref.arr.indexOf(ref.obj); if (i < 0) return false; ref.arr.splice(i, 1); S.sel = null; });
  toast('Deleted', { icon: 'trash', action: { label: 'Undo', fn: undo } });
}
function duplicateSel(ref) {
  if (!ref || !ref.arr) return; const c = resid(clone(ref.obj));
  mutate(() => { ref.arr.splice(ref.arr.indexOf(ref.obj) + 1, 0, c); S.sel = { ...ref, obj: c }; });
}
function copySel(ref) {
  if (!ref || !ref.arr) return;
  const kind = ref.kind === 'action' ? 'action' : 'event';
  S.clip = { kind, json: JSON.stringify(ref.obj) };
  navigator.clipboard && navigator.clipboard.writeText(JSON.stringify({ c3studio: kind, data: ref.obj }, null, '\t')).catch(() => { });
  toast(`Copied ${kind}`, { icon: 'copy' });
}
function pasteAt(ref) {
  if (!S.clip) return toast('Nothing copied yet');
  const obj = resid(JSON.parse(S.clip.json));
  if (S.clip.kind === 'action') {
    if (ref && ref.kind === 'action') mutate(() => { ref.arr.splice(ref.arr.indexOf(ref.obj) + 1, 0, obj); S.sel = { ...ref, obj }; });
    else if (ref && ref.kind === 'event' && ref.obj.actions) mutate(() => { ref.obj.actions.push(obj); S.sel = { kind: 'action', obj, arr: ref.obj.actions, ev: ref.obj }; });
    else toast('Select an event or action to paste into');
  } else {
    const arr = ref && ref.arr && ref.kind !== 'action' ? ref.arr : S.cur.data.events;
    const at = ref && ref.arr === arr ? arr.indexOf(ref.obj) + 1 : arr.length;
    mutate(() => { arr.splice(at, 0, obj); S.sel = { kind: 'event', obj, arr }; });
  }
}
function moveSel(ref, d) {
  if (!ref || !ref.arr) return;
  mutate(() => { const i = ref.arr.indexOf(ref.obj); const j = i + d; if (i < 0 || j < 0 || j >= ref.arr.length) return false; ref.arr.splice(i, 1); ref.arr.splice(j, 0, ref.obj); });
}
function indentSel(ref) {
  if (!ref || ref.kind !== 'event') return;
  const i = ref.arr.indexOf(ref.obj); const prev = ref.arr[i - 1];
  if (!prev || (prev.eventType !== 'block' && prev.eventType !== 'function-block')) return toast('Needs an event right above to go inside');
  mutate(() => { ref.arr.splice(i, 1); (prev.children || (prev.children = [])).push(ref.obj); S.collapsed.delete(prev.sid); S.sel = { kind: 'event', obj: ref.obj, arr: prev.children, parentEv: prev }; });
}
function findParent(obj) {
  let found = null;
  walkEvents(S.cur.data.events, (ev, arr, parent) => { if (ev === obj) found = { arr, parent }; });
  return found;
}
function findArrOf(parent) {
  let found = S.cur.data.events;
  walkEvents(S.cur.data.events, (ev, arr) => { if (ev === parent) found = arr; });
  return found;
}
function outdentSel(ref) {
  if (!ref || ref.kind !== 'event') return;
  const f = findParent(ref.obj); if (!f || !f.parent) return toast('Already at the top level');
  const gArr = findArrOf(f.parent);
  mutate(() => { f.arr.splice(f.arr.indexOf(ref.obj), 1); if (!f.parent.children.length) delete f.parent.children; gArr.splice(gArr.indexOf(f.parent) + 1, 0, ref.obj); S.sel = { kind: 'event', obj: ref.obj, arr: gArr }; });
}

/* drag & drop: one engine for the code view, Hierarchy, Inspector and the op libraries.
   S.drag = the item being dragged ({kind: event | var | comment | action | cond, obj, arr, ev}); S.dragOp = an op name */
const EVK = new Set(['event', 'var', 'comment']);
const holdsRef = r => r.kind === 'event' && (r.obj.eventType === 'block' || r.obj.eventType === 'function-block');
const clearDrop = () => document.querySelectorAll('.drop-before,.drop-after,.drop-in').forEach(x => x.classList.remove('drop-before', 'drop-after', 'drop-in'));
function dragSource(handle, ref, el) {
  handle.draggable = true;
  handle.addEventListener('dragstart', e => { e.stopPropagation(); S.drag = ref; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'c3'); try { e.dataTransfer.setDragImage(el, 20, 14); } catch { } requestAnimationFrame(() => el.classList.add('dragging')); });
  handle.addEventListener('dragend', () => { el.classList.remove('dragging'); S.drag = null; clearDrop(); });
}
function opDragSource(el, name) { // drag an op from a library onto an event or between actions
  el.draggable = true;
  el.addEventListener('dragstart', e => { S.dragOp = name; e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', name); });
  el.addEventListener('dragend', () => { S.dragOp = null; clearDrop(); });
}
function contains(ev, target) { let f = false; walkEvents(ev.children || [], e => { if (e === target) f = true; }); return f; }
// where a drop on this target would go: 'before' | 'after' | 'in' (inside an event) | null (not allowed)
function dropMode(ref, el, e) {
  const d = S.drag, r = el.getBoundingClientRect(), half = () => e.clientY > r.top + r.height / 2 ? 'after' : 'before';
  if (S.dragOp) return ref.kind === 'action' ? half() : (ref.kind === 'acts' || ref.kind === 'body' || holdsRef(ref)) ? 'in' : null;
  if (!d) return null;
  if (d.kind === 'action') return ref.kind === 'action' ? (ref.obj === d.obj ? null : half()) : (ref.kind === 'acts' || ref.kind === 'body' || holdsRef(ref)) ? 'in' : null;
  if (d.kind === 'cond') return ref.kind === 'cond' ? (ref.obj === d.obj ? null : half()) : holdsRef(ref) ? 'in' : null;
  if (!EVK.has(d.kind)) return null;
  if (ref.kind === 'end') return 'after';
  if (ref.kind === 'body') return d.obj === ref.ev || contains(d.obj, ref.ev) ? null : 'in';
  if (!EVK.has(ref.kind) || ref.obj === d.obj || contains(d.obj, ref.obj)) return null;
  if (holdsRef(ref) && el._head) { const hr = el._head.getBoundingClientRect(); return e.clientY < hr.top + hr.height / 2 ? 'before' : 'in'; }
  return half();
}
function dropTarget(el, ref) {
  el.addEventListener('dragover', e => {
    const m = dropMode(ref, el, e); if (!m) return;
    e.preventDefault(); e.stopPropagation();
    if (!el.classList.contains('drop-' + m)) { clearDrop(); el.classList.add('drop-' + m); }
  });
  el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('drop-before', 'drop-after', 'drop-in'); });
  el.addEventListener('drop', e => {
    const m = dropMode(ref, el, e); if (!m) return;
    e.preventDefault(); e.stopPropagation(); clearDrop(); doDrop(ref, m);
  });
}
const dragText = d => d.kind === 'cond' ? 'condition' : refText(d);
function doDrop(ref, mode) {
  const d = S.drag, op = S.dragOp; S.drag = null; S.dragOp = null;
  const evOf = r => r.kind === 'body' || r.kind === 'acts' || r.kind === 'action' || r.kind === 'cond' ? r.ev : r.obj;
  if (op) {
    const ev = evOf(ref); const a = bridgeAction(op);
    const arr = ref.kind === 'action' ? ref.arr : (ev.actions || (ev.actions = []));
    const at = ref.kind === 'action' ? arr.indexOf(ref.obj) + (mode === 'after' ? 1 : 0) : arr.length;
    mutate(() => { arr.splice(at, 0, a); S.collapsed.delete(ev.sid); S.sel = { kind: 'action', obj: a, arr, ev }; }, { label: 'Added ' + op });
    return;
  }
  if (!d) return;
  mutate(() => {
    const si = d.arr.indexOf(d.obj); if (si < 0) return false;
    let tArr, ev = null;
    if (d.kind === 'action') { ev = evOf(ref); tArr = ref.kind === 'action' ? ref.arr : (ev.actions || (ev.actions = [])); }
    else if (d.kind === 'cond') { ev = evOf(ref); tArr = ref.kind === 'cond' ? ref.arr : (ev.conditions || (ev.conditions = [])); }
    else if (mode === 'in') { const p = ref.kind === 'body' ? ref.ev : ref.obj; tArr = p.children || (p.children = []); S.collapsed.delete(p.sid); if (S.hcol) S.hcol.delete(p.sid); }
    else tArr = ref.arr;
    d.arr.splice(si, 1);
    let ti = mode === 'in' || ref.kind === 'end' ? tArr.length : tArr.indexOf(ref.obj) + (mode === 'after' ? 1 : 0);
    if (d.kind === 'cond' && tArr[0] && tArr[0].id === 'else' && ti === 0) ti = 1; // ELSE stays first
    tArr.splice(ti, 0, d.obj);
    if (EVK.has(d.kind) && d.arr !== tArr && d.arr.length === 0) { const f = findParentOfArr(d.arr); if (f) delete f.children; }
    if (ev) S.collapsed.delete(ev.sid);
    S.sel = d.kind === 'action' ? { kind: 'action', obj: d.obj, arr: tArr, ev } : d.kind === 'cond' ? { kind: 'event', obj: ev, arr: findArrOf(ev) } : { kind: d.kind, obj: d.obj, arr: tArr };
  }, { label: 'Moved ' + dragText(d) });
}
function findParentOfArr(arr) { let f = null; walkEvents(S.cur.data.events, ev => { if (ev.children === arr) f = ev; }); return f; }

/* renames */
function renameFunction(old, nv) {
  if (S.ix.funcs.has(nv)) { toast(`A function called “${nv}” already exists`, { err: true }); renderSheet(); return; }
  let n = 0;
  mutate(() => {
    for (const sh of S.proj.sheets) walkEvents(sh.data.events, ev => {
      if (ev.eventType === 'function-block' && ev.functionName === old) ev.functionName = nv;
      for (const a of ev.actions || []) {
        if (a.callFunction === old) { a.callFunction = nv; n++; }
        if (isBridge(a) && typeof a.parameters[2] === 'string' && a.parameters[2].includes('""' + old + '""')) { a.parameters[2] = a.parameters[2].split('""' + old + '""').join('""' + nv + '""'); n++; }
      }
    });
  }, { sheets: S.proj.sheets.map(s => s.name), label: `Renamed function ${old} → ${nv}` });
  toast(n ? `Renamed — updated ${n} call${n > 1 ? 's' : ''}` : 'Function renamed', { icon: 'check' });
}
function renameEverywhere(old, nv) {
  const re = new RegExp(`(?<![\\w.$])${old.replace(/[$]/g, '\\$')}(?!\\w)`, 'g'); let n = 0;
  const fix = o => { for (const k in o) { if (typeof o[k] === 'string') { const r = o[k].replace(re, () => { n++; return nv; }); o[k] = r; } else if (o[k] && typeof o[k] === 'object') fix(o[k]); } };
  mutate(() => {
    for (const sh of S.proj.sheets) walkEvents(sh.data.events, ev => {
      if (ev.eventType === 'variable' && ev.name === old) { ev.name = nv; n++; }
      for (const c of ev.conditions || []) if (c.parameters) fix(c.parameters);
      for (const a of ev.actions || []) if (a.parameters) fix(a.parameters);
    });
  }, { sheets: S.proj.sheets.map(s => s.name), label: `Renamed ${old} → ${nv} everywhere` });
  toast(`Replaced ${n} place${n === 1 ? '' : 's'}`, { icon: 'check', action: { label: 'Undo', fn: undo } });
}

/* =========================================================================================
   selection, jumping
   ========================================================================================= */
function select(ref) {
  if (S.layout === 'unity') S.asset = null;
  if (S.sel && S.sel.obj === ref.obj && S.sel.kind === ref.kind) { S.sel = ref; if (S.layout === 'unity') hierMark(); return; }
  S.sel = ref; markSel(); renderSide();
  if (S.layout === 'unity') hierMark();
}
function markSel() {
  document.querySelectorAll('#sheet .selected').forEach(x => x.classList.remove('selected'));
  if (!S.sel) return; const el = S.elMap.get(S.sel.obj); if (el) { el.classList.add('selected'); if (el._ref) S.sel = el._ref; }
}
function jumpTo(sh, obj, opts = {}) {
  if (opts.nav !== false && typeof navPush === 'function') navPush(); // for Back (⌘[)
  if (sh !== S.cur) switchSheet(sh);
  // expand every collapsed ancestor
  const path = [];
  const find = (arr, trail) => { for (const ev of arr) { if (ev === obj) { path.push(...trail); return true; } for (const a of [...(ev.actions || []), ...(ev.conditions || [])]) if (a === obj) { path.push(...trail, ev); return true; } if (ev.children && find(ev.children, [...trail, ev])) return true; } return false; };
  find(sh.data.events, []);
  let changedCol = false; for (const e of path) if (e.sid && S.collapsed.has(e.sid)) { S.collapsed.delete(e.sid); changedCol = true; }
  if (obj.eventType === 'variable') { // unfold its variable group if it is folded
    const arr = path.length ? path[path.length - 1].children : sh.data.events; let i = arr ? arr.indexOf(obj) : -1;
    if (i >= 0) { while (i > 0 && arr[i - 1].eventType === 'variable') i--; let j = i; while (j < arr.length && arr[j].eventType === 'variable') j++;
      const key = 'v' + (arr[i].sid || arr[i].name); if ((j - i >= 10) !== S.collapsed.has(key)) { S.collapsed.has(key) ? S.collapsed.delete(key) : S.collapsed.add(key); changedCol = true; } }
  }
  if (changedCol) { saveCollapsed(); renderSheet(); }
  if (S.layout === 'unity') hierReveal(obj);
  requestAnimationFrame(() => {
    const el = S.elMap.get(obj) || S.elMap.get(path[path.length - 1]); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: opts.instant ? 'auto' : 'smooth' });
    const fl = el.closest('.card') && el.classList.contains('sec') ? el.closest('.card') : el;
    fl.classList.remove('flash'); void fl.offsetWidth; fl.classList.add('flash');
    if (el._ref) select(el._ref);
  });
}

/* =========================================================================================
   right panel: guide, problems, ops library
   ========================================================================================= */
function renderSide() {
  if (S.layout === 'unity') return S.proj && renderInspector();
  const side = $('#side'); if (!side || !S.proj) return;
  const probs = S.probScope === 'all' ? allProblems() : problemsFor(S.cur);
  const allN = allProblems().length;
  side.innerHTML = '';
  const tab = (id, label, extra) => h('button', { class: 'tab' + (S.sideTab === id ? ' on' : ''), onclick: () => { S.sideTab = id; renderSide(); } }, label, extra || null);
  side.append(h('div', { class: 'tabs' }, tab('guide', 'Guide'), tab('problems', 'Problems', allN ? h('span', { class: 'badge ' + (allProblems().some(p => p.sev === 'error') ? 'err' : 'warn') }, allN) : null), tab('ops', 'Ops'), tab('history', 'History')));
  const body = h('div', { class: 'sidebody' }); side.append(body);
  if (S.sideTab === 'problems') return renderProblems(body, probs);
  if (S.sideTab === 'ops') return renderOpsLib(body);
  if (S.sideTab === 'history') return renderHistory(body);
  renderGuide(body);
}
function renderGuide(body) {
  const sel = S.sel;
  if (S.guideOp) return opDoc(body, S.guideOp, true);
  if (sel && (sel.kind === 'action' || sel.kind === 'jop') && sel.opName && opInfo(sel.opName)) return opDoc(body, sel.opName);
  if (sel && sel.kind === 'event' && sel.obj.eventType === 'function-block') return fnDoc(body, sel.obj);
  if (sel && sel.kind === 'var') return varDoc(body, sel.obj);
  if (sel && sel.kind === 'action' && sel.obj.callFunction && !isBridge(sel.obj)) { const d = S.ix.funcs.get(sel.obj.callFunction); if (d) return fnDoc(body, d.ev); }
  body.append(h('div', { class: 'doc' },
    h('h2', { style: { fontFamily: 'var(--sans)' } }, 'Reading a sheet'),
    h('p', null, 'Every event reads top to bottom like code. Click any op to see what it does and which parameters it takes.'),
    h('div', { class: 'legend' },
      ...[['WHEN', 'when', 'A trigger: touch, collision, layout start, AJAX, signal'], ['IF', 'if', 'A check — all lines must be true (AND)'], ['ELSE', 'else', 'Runs when the event above did not'], ['FUNCTION', 'fn', 'A named list, run with call / CallFunction'], ['EVERY TICK', 'tick', 'No conditions: runs every frame']]
        .map(([k, c, d]) => h('div', { class: `sec k-${c}`, style: { border: 0 } }, h('span', { class: 'kw', style: k.length > 8 ? { fontSize: '9px' } : null }, k), h('span', null, d)))),
    h('h4', null, 'Shortcuts'),
    h('div', { class: 'keys' },
      ...[[MOD + 'K', 'Jump to a sheet, function or variable'], [MOD + 'S', 'Save'], [MOD + 'Z / ' + MOD + '⇧Z', 'Undo / redo'], [MOD + 'C / V / D', 'Copy, paste, duplicate'], ['⌥↑ / ⌥↓', 'Move the selected item'], ['Tab / ⇧Tab', 'Into / out of the event above'], ['⌫', 'Delete the selected item'], ['Right-click', 'More options on any line']]
        .flatMap(([k, d]) => [h('kbd', null, k), h('span', null, d)])),
    h('h4', null, 'Good to know'),
    h('div', { class: 'tip' }, h('b', null, 'Close the project in Construct first. '), 'Construct does not watch the folder or .c3p, so reopen it there after saving here. Files are written the way Construct writes them (tab-indented JSON); every other file of the project is kept byte for byte.')));
}
function opDoc(body, name, fromLib) {
  const o = opInfo(name); if (!o) return;
  const sel = S.sel; const canAdd = !fromLib && sel && sel.addParam;
  let have = new Set();
  if (canAdd && sel.kind === 'action') { const pm = parseBridgeParams(sel.obj.parameters[2]); if (pm.mode === 'obj') have = new Set(pm.v.entries.map(e => e[0])); if (pm.mode === 'bare') have.add(primaryKey(name)); }
  if (canAdd && sel.kind === 'jop') { const pe = sel.obj.entries.find(e => e[0] === 'params'); if (pe && pe[1].t === 'obj') have = new Set(pe[1].entries.map(e => e[0])); }
  const uses = S.ix.ops.get(o.n) || 0;
  const doc = h('div', { class: 'doc' },
    fromLib ? h('button', { class: 'btn ghost', style: { marginLeft: '-8px' }, onclick: () => { S.guideOp = null; S.sideTab = 'ops'; renderSide(); } }, ic('left'), 'All ops') : null,
    h('h2', { style: { color: groupColor(o.g) } }, o.n),
    h('div', { class: 'meta' }, h('span', { class: 'badge', style: { background: groupColor(o.g) + '22', color: groupColor(o.g) } }, o.g), h('span', { class: 'badge' }, o.k === 'async' ? 'pauses its batch' : o.k), h('span', { class: 'badge' }, o.t === 'none' ? 'target ""' : 'needs a target'), uses ? h('span', { class: 'badge ok' }, `used ${uses}× here`) : null),
    h('p', null, o.d));
  if (fromLib) {
    const ref = S.sel; const ev = ref && (ref.kind === 'event' ? ref.obj : ref.ev);
    doc.append(h('button', { class: 'btn3d sm', style: { marginTop: '6px' }, disabled: !ev || !ev.actions, onclick: () => {
      const a = bridgeAction(o.n); const acts = ev.actions; const at = ref.kind === 'action' ? acts.indexOf(ref.obj) + 1 : acts.length;
      S.guideOp = null; mutate(() => { acts.splice(at, 0, a); S.collapsed.delete(ev.sid); S.sel = { kind: 'action', obj: a, arr: acts, ev }; });
      toast(`Added ${o.n}`, { icon: 'plus' });
    } }, ic('plus'), ev ? 'Insert into selected event' : 'Select an event to insert'));
  }
  if (o.p.length) {
    doc.append(h('h4', null, 'Parameters'));
    for (const [k, t, d, m] of o.p) {
      const ks = pnames(k).filter(w => !w.endsWith('..N')); const has = ks.length > 0 && ks.every(w => have.has(w));
      const btn = w => { const on = have.has(w); return h('button', { class: 'padd' + (ks.length > 1 ? ' named' : ''), title: on ? 'Already set' : 'Add ' + w + ' to this op', disabled: on, onclick: () => sel.addParam(w, t, d) }, ks.length > 1 ? w : on ? ic('check') : ic('plus')); };
      doc.append(h('div', { class: 'prm' + (has ? ' has' : '') }, h('div', null, h('b', null, k), ' ', h('span', { class: 'ty' }, `${t} · ${d}`)), h('small', null, m),
        canAdd && ks.length ? h('div', { class: 'addp' }, ...ks.map(btn)) : null));
    }
  } else doc.append(h('p', { class: 'hint' }, 'No parameters.'));
  if (o.tip) doc.append(h('div', { class: 'tip' }, h('b', null, 'Watch out: '), o.tip));
  if (o.ex) doc.append(h('h4', null, 'Example (Unity JSON)'), h('pre', { class: 'ex' }, exampleJson(o.ex)));
  body.append(doc);
}
function usagesOf(pred) {
  const out = [];
  for (const sh of S.proj.sheets) walkEvents(sh.data.events, ev => {
    for (const c of ev.conditions || []) if (pred(c)) out.push({ sh, ev, obj: c, text: condText(c) });
    for (const a of ev.actions || []) if (pred(a)) out.push({ sh, ev, obj: a, text: actText(a) });
  });
  return out;
}
function actText(a) {
  if (isBridge(a)) return `${c3Unlit(a.parameters[1]) || '?'} on ${c3Unlit(a.parameters[0]) ?? a.parameters[0]}`;
  if (a.callFunction) return 'call ' + a.callFunction;
  if (a.type === 'comment') return '// ' + a.text;
  const p = a.parameters || {};
  if (a.id === 'set-eventvar-value') return `set ${p.variable} = ${p.value}`;
  return `${a.objectClass} ${prettyId(a.id)}`;
}
function usesList(body, list) {
  const box = h('div', { class: 'uses' });
  if (!list.length) box.append(h('p', { class: 'hint' }, 'Not used anywhere.'));
  for (const u of list.slice(0, 200)) box.append(h('a', { onclick: () => jumpTo(u.sh, u.obj) }, h('small', null, `${u.sh.name} · ${evSummary(u.ev).slice(0, 50)}`), h('div', { style: { fontFamily: 'var(--mono)', fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, u.text)));
  body.append(box);
}
function fnDoc(body, ev) {
  const name = ev.functionName; const tm = /^Timer_([A-Za-z0-9_\-]+)_(\d+)$/i.exec(name);
  body.append(h('div', { class: 'doc' }, h('h2', { style: { color: 'var(--fn)' } }, 'ƒ ' + name),
    h('div', { class: 'meta' }, h('span', { class: 'badge fn' }, 'function'), /^async_|_async$/.test(name) ? h('span', { class: 'badge' }, 'fire-and-forget') : null),
    h('p', null, tm ? `The converter turns this into a timer called “${tm[1]}” lasting ${tm[2]} ms. Start it with the StartTimer op.` : BRIDGE.test(name) ? 'The bridge. Every call becomes exactly one Unity op: (target, op name, params, triggerOnce).' : 'Becomes Functions[“' + name + '”] in the linkage. Calls become CallFunction; parameters are not supported by the converter — pass values through tmp_ variables.'),
    h('h4', null, 'Called from')));
  const raw = '""' + name + '""';
  usesList(body, usagesOf(a => a.callFunction === name || (isBridge(a) && typeof a.parameters[2] === 'string' && a.parameters[2].includes(raw))));
}
function varDoc(body, v) {
  const re = new RegExp(`(?<![\\w.$])${v.name.replace(/[$]/g, '\\$')}(?!\\w)`);
  const hit = o => { let f = false; scanStrings(o && o.parameters, s => { if (re.test(s)) f = true; }); return f; };
  body.append(h('div', { class: 'doc' }, h('h2', { style: { color: 'var(--var)' } }, v.name),
    h('div', { class: 'meta' }, h('span', { class: 'badge' }, v.type), /^tmp_/.test(v.name) ? h('span', { class: 'badge when' }, 'not saved') : h('span', { class: 'badge ok' }, 'saved to server')),
    h('p', null, /^tmp_/.test(v.name) ? 'A tmp_ variable: goes into defaultLevelProgress and nonPersistedVariables, so it resets on every load and is never uploaded.' : 'Becomes defaultLevelProgress[“' + v.name + '”] = ' + v.initialValue + '. Changes are uploaded with the level progress.'),
    v.comment ? h('div', { class: 'tip' }, v.comment) : null,
    h('h4', null, 'Used in')));
  usesList(body, usagesOf(hit));
}
function renderProblems(body, probs) {
  body.append(h('div', { style: { display: 'flex', gap: '6px', marginBottom: '12px' } },
    h('button', { class: 'btn' + (S.probScope === 'sheet' ? '' : ' ghost'), onclick: () => { S.probScope = 'sheet'; renderSide(); } }, 'This sheet'),
    h('button', { class: 'btn' + (S.probScope === 'all' ? '' : ' ghost'), onclick: () => { S.probScope = 'all'; renderSide(); } }, 'All sheets')));
  if (!probs.length) { body.append(h('div', { class: 'empty' }, h('div', { class: 'big' }, '🎉'), h('b', null, 'All clear'), h('p', null, 'No missing variables, functions, ops or targets.'))); return; }
  const list = h('div', { class: 'plist' });
  probs.sort((a, b) => (a.sev === 'error' ? 0 : 1) - (b.sev === 'error' ? 0 : 1));
  for (const p of probs.slice(0, 300)) list.append(h('button', { class: 'prob', onclick: () => jumpTo(p.sheet, p.obj) }, h('span', { class: 'sv ' + p.sev }), h('span', { style: { flex: 1 } }, p.msg, h('small', null, `${p.sheet.name} · ${evSummary(p.ev).slice(0, 60)}`)), typeof qfBtn === 'function' ? qfBtn(p) : null));
  body.append(list);
}
function renderOpsLib(body) {
  const box = h('div', { class: 'oplib' });
  const inp = h('input', { placeholder: 'Search ops — name or what it does', oninput: () => draw() });
  const list = h('div'); box.append(inp, list); body.append(box);
  const draw = () => {
    list.innerHTML = ''; const q = inp.value.trim().toLowerCase();
    for (const g of OPGROUPS) {
      const ops = OPS.filter(o => o.g === g && (!q || (o.n + ' ' + o.d).toLowerCase().includes(q)));
      if (!ops.length) continue;
      list.append(h('div', { class: 'ogrp' }, h('span', { class: 'dotop', style: { background: groupColor(g), marginTop: 0 } }), g));
      for (const o of ops) list.append((b => (opDragSource(b, o.n), b))(h('button', { class: 'oitem', title: 'Click for docs · drag onto an event to add it', onclick: () => { S.guideOp = o.n; S.sideTab = 'guide'; renderSide(); } }, h('span', { class: 'dotop', style: { background: groupColor(g) } }), h('span', null, h('b', null, o.n, S.ix.ops.get(o.n) ? h('span', { class: 'hint', style: { fontFamily: 'var(--sans)', marginLeft: '6px' } }, S.ix.ops.get(o.n) + '×') : null), h('small', null, o.d)))));
    }
  };
  draw(); setTimeout(() => inp.focus(), 0);
}

/* History: every change this session, newest first. Click a step to go back (or forward) to it. */
ICONS.clock = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
function renderHistory(body) {
  const cur = S.undo.length;
  const rows = [{ label: S.histTrim ? 'Earliest kept step' : 'Opened ' + S.proj.name, t: S.histBase, state: 0, id: 0, base: true }];
  S.undo.forEach((e, i) => rows.push({ label: e.label, t: e.t, sheet: e.sheet, id: e.id, state: i + 1 }));
  for (let k = S.redo.length - 1; k >= 0; k--) { const e = S.redo[k]; rows.push({ label: e.label, t: e.t, sheet: e.sheet, id: e.id, state: cur + (S.redo.length - k) }); }
  const time = t => t ? new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
  const list = h('div', { class: 'hist' });
  for (const r of rows.slice().reverse()) {
    const now = r.state === cur, fut = r.state > cur;
    list.append(h('button', { class: 'hitem' + (now ? ' now' : '') + (fut ? ' fut' : '') + (r.base ? ' base' : ''),
      title: now ? 'You are here' : fut ? 'Redo up to this step' : 'Go back to this step', onclick: () => { if (!now) historyGo(r.state - cur); } },
      h('span', { class: 'hdot' }),
      h('span', { class: 'hlbl' }, r.label || 'Change', r.sheet && S.proj.sheets.length > 1 ? h('small', null, r.sheet) : null),
      S.histSaved === r.id ? h('span', { class: 'hsaved', title: 'The files on disk match this step' }, 'saved') : null,
      now ? h('span', { class: 'hnow' }, 'now') : null,
      h('span', { class: 'htime' }, time(r.t))));
  }
  body.append(
    h('div', { class: 'histbar' },
      h('button', { class: 'btn sm', onclick: undo, disabled: !S.undo.length }, ic('undo'), 'Undo'),
      h('button', { class: 'btn sm', onclick: redo, disabled: !S.redo.length }, ic('redo'), 'Redo'),
      h('span', { class: 'sp' }), h('span', { class: 'hint' }, `${S.undo.length} step${S.undo.length === 1 ? '' : 's'}`)),
    list,
    h('div', { class: 'hnote' }, 'Click any step to jump back (or forward) to it. A new change after jumping back drops the greyed steps. History lasts until the page is closed or reloaded.'));
}

/* =========================================================================================
   command palette
   ========================================================================================= */
function openPalette() {
  if ($('#pal')) return;
  const items = [];
  for (const sh of S.proj.sheets) items.push({ label: sh.name, desc: `${sh.data.events.length} events`, icon: 'sheet', group: 'Sheets', run: () => switchSheet(sh) });
  for (const [n, f] of S.ix.funcs) if (!BRIDGE.test(n)) items.push({ label: n, desc: f.sheet.name, icon: 'fn', group: 'Functions', run: () => jumpTo(f.sheet, f.ev) });
  for (const [n, v] of S.ix.vars) items.push({ label: n, desc: `${v.sheet.name} · ${v.ev.type} = ${v.ev.initialValue}`, icon: 'var', group: 'Variables', run: () => jumpTo(v.sheet, v.ev) });
  for (const sh of S.proj.sheets) for (const ev of sh.data.events) if (ev.eventType === 'block' && isTrigger((ev.conditions || [])[0])) items.push({ label: evSummary(ev), desc: sh.name, icon: 'bolt', group: 'Triggers', run: () => jumpTo(sh, ev) });
  items.push(
    { label: 'Save', icon: 'save', group: 'Commands', hint: MOD + 'S', run: save },
    ...(typeof moreCommands === 'function' ? moreCommands() : []),
    { label: 'Toggle light / dark', icon: 'moon', group: 'Commands', run: toggleTheme },
    S.layout === 'unity' ? { label: 'Switch to the Studio layout', icon: 'sidebar', group: 'Commands', run: () => setLayout('studio') } : { label: 'Switch to the Unity layout', icon: 'layout', group: 'Commands', run: () => setLayout('unity') },
    { label: S.layout === 'unity' ? 'Show / hide the Hierarchy' : 'Open / close the sidebar', icon: 'sidebar', group: 'Commands', hint: MOD + 'B', run: toggleNav },
    { label: 'Collapse all events', icon: 'chev', group: 'Commands', run: () => setAllCollapsed(true) },
    { label: 'Expand all events', icon: 'chev', group: 'Commands', run: () => setAllCollapsed(false) },
    { label: 'Show history (go back to any step)', icon: 'clock', group: 'Commands', run: () => { S.sideTab = 'history'; showSide(true); renderSide(); } },
    { label: 'Open Layout View (2D / 3D objects and properties)', icon: 'cube', group: 'Commands', run: () => openLayoutView() },
    { label: 'Find in this sheet', icon: 'search', group: 'Commands', hint: MOD + 'F', run: () => openFind({ scope: 'sheet' }) },
    { label: 'Find in all sheets', icon: 'search', group: 'Commands', hint: '⇧' + MOD + 'F', run: () => openFind({ scope: 'all' }) },
    { label: 'Replace (ops, functions, variables, text)', icon: 'replace', group: 'Commands', hint: '⌥' + MOD + 'F', run: () => openFind({ replace: true }) },
    { label: 'Usage: what every op, function, variable and object is used by', icon: 'chart', group: 'Commands', run: () => openFind({ tab: 'usage' }) },
    { label: 'Clean-up: unused functions and variables, empty and disabled events', icon: 'broom', group: 'Commands', run: () => openFind({ tab: 'clean' }) },
    { label: 'Go back', icon: 'left', group: 'Commands', hint: MOD + '[', run: () => navGo(true) },
    { label: 'Go forward', icon: 'right', group: 'Commands', hint: MOD + ']', run: () => navGo(false) },
    { label: 'Show problems', icon: 'alert', group: 'Commands', run: () => { S.sideTab = 'problems'; S.probScope = 'all'; showSide(true); renderSide(); } },
    { label: 'Save As… (project folder, .c3p or .zip)', icon: 'download', group: 'Commands', hint: '⇧' + MOD + 'S', run: () => saveAsDialog(false) },
    { label: 'Open .c3p or .zip…', icon: 'zip', group: 'Commands', hint: MOD + 'O', run: pickFile },
    { label: 'Open project folder…', icon: 'folder', group: 'Commands', run: pickFolder },
    { label: 'Preferences (theme, text size, event numbers, backups)', icon: 'gear', group: 'Commands', hint: MOD + ',', run: prefsBox },
    { label: 'Next problem', icon: 'alert', group: 'Commands', hint: 'F8', run: () => nextProblem(1) },
    { label: 'Keyboard shortcuts', icon: 'help', group: 'Commands', hint: '?', run: shortcutsBox },
    { label: 'Close project', icon: 'home', group: 'Commands', run: closeProject });
  const inp = h('input', { placeholder: 'Jump to a sheet, function, variable or trigger…', spellcheck: 'false' });
  const list = h('div', { class: 'items' });
  const pal = h('div', { id: 'pal', onmousedown: e => { if (e.target === pal) pal.remove(); } }, h('div', { class: 'palbox' }, inp, list));
  let shown = [], active = 0;
  const score = (s, q) => { s = s.toLowerCase(); if (!q) return 1; const i = s.indexOf(q); if (i >= 0) return 100 - i - s.length * .05; let j = 0; for (const ch of s) if (ch === q[j]) j++; return j === q.length ? 10 - s.length * .05 : -1; };
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    shown = items.map(it => ({ it, s: score(it.label, q) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 60).map(x => x.it);
    if (!q) shown = items.filter(it => it.group === 'Sheets' || it.group === 'Commands');
    list.innerHTML = ''; active = Math.min(active, Math.max(0, shown.length - 1));
    let g = null;
    shown.forEach((it, i) => {
      if (it.group !== g) { g = it.group; list.append(h('div', { class: 'mgrp' }, g)); }
      list.append(h('button', { class: 'mi' + (i === active ? ' on' : ''), onmousemove: () => { active = i; mark(); }, onclick: () => { pal.remove(); it.run(); } }, ic(it.icon), h('span', { class: 'mt' }, h('code', null, it.label), it.desc ? h('span', { class: 'md' }, it.desc) : null), it.hint ? h('span', { class: 'mh' }, it.hint) : null));
    });
    if (!shown.length) list.append(h('div', { class: 'empty' }, 'Nothing matches'));
  };
  const mark = () => list.querySelectorAll('.mi').forEach((b, i) => b.classList.toggle('on', i === active));
  inp.addEventListener('input', () => { active = 0; draw(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { active = Math.min(shown.length - 1, active + 1); mark(); list.querySelectorAll('.mi')[active]?.scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); mark(); list.querySelectorAll('.mi')[active]?.scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
    else if (e.key === 'Enter') { const it = shown[active]; if (it) { pal.remove(); it.run(); } }
    else if (e.key === 'Escape') pal.remove();
  });
  document.body.append(pal); draw(); inp.focus();
}

/* =========================================================================================
   keyboard
   ========================================================================================= */
document.addEventListener('keydown', e => {
  if (!S.proj) return;
  const mod = e.metaKey || e.ctrlKey; const k = e.key.toLowerCase();
  if ($('#lv')) return; // Layout View has its own keys
  const inField = e.target.closest && e.target.closest('input,textarea,[contenteditable]');
  if (mod && k === 's') { e.preventDefault(); save(); return; }
  if (mod && e.shiftKey && k === 'l') { e.preventDefault(); openLayoutView(); return; }
  if (mod && k === 'k') { e.preventDefault(); openPalette(); return; }
  if (e.key === 'Escape') { if (popEl) { closePop(); return; } if (S.sel || S.asset) { S.sel = null; S.asset = null; markSel(); renderSide(); if (S.layout === 'unity') hierMark(); } return; }
  if (inField || $('#pal') || $('#modal')) return;
  if (mod && k === 'b') { e.preventDefault(); toggleNav(); return; }
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  const sel = S.sel; if (!sel) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSel(sel); }
  else if (mod && k === 'd') { e.preventDefault(); duplicateSel(sel); }
  else if (mod && k === 'c') { e.preventDefault(); copySel(sel); }
  else if (mod && k === 'x') { e.preventDefault(); copySel(sel); deleteSel(sel); }
  else if (mod && k === 'v') { e.preventDefault(); pasteAt(sel); }
  else if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); moveSel(sel, -1); }
  else if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); moveSel(sel, 1); }
  else if (e.key === 'Tab') { e.preventDefault(); e.shiftKey ? outdentSel(sel) : indentSel(sel); }
});
document.addEventListener('mousedown', e => { if (popEl && !popEl.contains(e.target)) closePop(); if (sugg && !sugg.box.contains(e.target)) hideSugg(); }, true);
// scrolling a menu's own list must not close it (it used to, so long menus could not scroll)
document.addEventListener('scroll', e => { const t = e.target; const inside = b => b && t && t.nodeType === 1 && b.contains(t); if (popEl && !inside(popEl)) closePop(); if (sugg && !inside(sugg.box)) hideSugg(); }, true);
window.addEventListener('beforeunload', e => { if (S.proj && dirtyFiles().length) { e.preventDefault(); e.returnValue = ''; } });

/* =========================================================================================
   welcome screen
   ========================================================================================= */
function ago(t) { const s = (Date.now() - t) / 1000; if (s < 90) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; return Math.round(s / 86400) + ' d ago'; }

/* =========================================================================================
   boot
   ========================================================================================= */
// runs once unity.js (loaded after this file) is in, since both share the render functions
document.addEventListener('DOMContentLoaded', function boot() {
  const th = localStorage.getItem('c3s.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = th;
  document.documentElement.dataset.skin = S.layout === 'unity' ? 'unity' : '';
  if (!OPS.length) setTimeout(() => toast('Op reference (../Learn/ops.js) did not load — op docs are off', { err: true }), 400);
  loadRecents();
  const u = new URLSearchParams(location.search).get('project');
  if (u) loadFromUrl(u).then(openProject).catch(e => { renderWelcome(); toast(e.message, { err: true }); });
  else renderWelcome();
});
