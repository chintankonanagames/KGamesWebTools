/* =========================================================================================
   Clarity: rainbow brackets and richer expression colours, every use of a name lit up on hover,
   hover cards for variables / functions / ops / objects, a colour per object, trigger icons,
   focus mode, appearance preferences (density, accent) and a What's New tour.
   ========================================================================================= */
ICONS.hand = '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5v-6a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L4 15.6a1.5 1.5 0 0 1 2.3-1.9L8 15.5"/>';
ICONS.burst = '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2 19 19M5 19l2.8-2.8M16.2 7.8 19 5"/>';
ICONS.cloud = '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z"/>';
ICONS.cloudx = '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z"/><path d="M10 11.5l4 4M14 11.5l-4 4"/>';
ICONS.play = '<path d="M7 4.5v15l13-7.5z"/>';
ICONS.clock = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
ICONS.signal = '<path d="M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4"/><circle cx="12" cy="12" r="1.5"/>';
ICONS.focus = '<circle cx="12" cy="12" r="3"/><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>';
ICONS.palette = '<path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.8-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>';
ICONS.sparkle = '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>';
ICONS.cube = '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>';
ICONS.family = '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 20a5 5 0 0 1 10 0M11 20a5 5 0 0 1 10 0"/>';
ICONS.target = '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>';

/* ---------- preferences ---------- */
for (const [k, v] of Object.entries({ density: 'cozy', accent: 'default', peek: true, symhl: true, rainbow: true, odots: true })) if (!(k in PREF)) PREF[k] = v;
const ACCENTS = { default: null, ocean: '#2f7fe0', grape: '#8b5cf6', forest: '#12a17d', rose: '#e0457b', amber: '#de8f12', slate: '#64748b' };
function visApply() {
  const r = document.documentElement;
  r.dataset.density = PREF.density;
  r.classList.toggle('no-rainbow', !PREF.rainbow);
  r.classList.toggle('no-odots', !PREF.odots);
  const c = ACCENTS[PREF.accent];
  if (!c) for (const p of ['--accent', '--accent2', '--accentbg', '--u-focus', '--u-sel']) r.style.removeProperty(p);
  else {
    r.style.setProperty('--accent', c); r.style.setProperty('--accent2', `color-mix(in srgb,${c} 82%,black)`);
    r.style.setProperty('--accentbg', `color-mix(in srgb,${c} 16%,transparent)`);
    r.style.setProperty('--u-focus', c); r.style.setProperty('--u-sel', `color-mix(in srgb,${c} 80%,black)`);
  }
}
{ const base = applyPrefs; applyPrefs = function () { base(); visApply(); }; }
visApply();

function visPrefRows(row, seg, sw) {
  const set = (k, v) => { PREF[k] = v; savePrefs(); applyPrefs(); };
  const acc = h('div', { class: 'accpick' });
  for (const [k, c] of Object.entries(ACCENTS)) acc.append(h('button', {
    class: 'accsw' + (PREF.accent === k ? ' on' : '') + (c ? '' : ' auto'), title: c ? k[0].toUpperCase() + k.slice(1) : 'Default (clay in Studio, blue in Unity)', style: c ? { '--sw': c } : null,
    onclick: e => { set('accent', k); [...acc.children].forEach(b => b.classList.toggle('on', b === e.currentTarget)); },
  }));
  return [
    h('div', { class: 'prefsec' }, 'Clarity'),
    row('Density', 'How much room each event gets.', seg([['compact', 'Compact'], ['cozy', 'Comfortable'], ['roomy', 'Spacious']], () => PREF.density, v => set('density', v))),
    row('Accent colour', 'Buttons, focus rings and highlights.', acc),
    row('Hover cards', 'Point at a variable, function, op or object to see what it is, where it lives and how often it is used.', sw(() => PREF.peek, v => set('peek', v))),
    row('Light up matching names', 'Every use of the name under the pointer is highlighted in the sheet.', sw(() => PREF.symhl, v => set('symhl', v))),
    row('Rainbow brackets', 'Each pair of ( ) in an expression gets its own colour.', sw(() => PREF.rainbow, v => set('rainbow', v))),
    row('Object colours', 'Every object gets its own colour dot; families get a ring.', sw(() => PREF.odots, v => set('odots', v))),
    h('div', { class: 'prefsec' }, 'General'),
  ];
}

/* ---------- expressions: rainbow brackets, namespaces, booleans, colour swatches ---------- */
const NS_ROOTS = new Set(['User', 'Wallet', 'Level', 'Area', 'Audio', 'AJAX', 'JSON', 'Browser', 'Game', 'Config', 'System', 'Math']);
const HEXCOL = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
hlExpr = function (src) {
  src = String(src ?? '');
  let out = ''; let i = 0; let depth = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"') {
      let j = i + 1; while (j < src.length) { if (src[j] === '"') { if (src[j + 1] === '"') { j += 2; continue; } break; } j++; }
      const body = src.slice(i + 1, j); const col = HEXCOL.test(body) ? body : '';
      out += `<span class="t-s${col ? ' t-col' : ''}"${col ? ` style="--sw:${col}"` : ''}>${esc(src.slice(i, j + 1))}</span>`; i = j + 1; continue;
    }
    if (/\d/.test(c)) { const m = /^\d+(\.\d+)?/.exec(src.slice(i)); out += `<span class="t-n">${m[0]}</span>`; i += m[0].length; continue; }
    if (/[A-Za-z_$]/.test(c)) {
      const m = /^[\w$]+(\.[\w$]+)*/.exec(src.slice(i)); const w = m[0]; const root = w.split('.')[0]; const next = src.slice(i + w.length).trimStart()[0];
      const ix = S.ix; let cls = ''; let sym = '';
      if (w === 'true' || w === 'false') cls = 't-bool';
      else if (root === 'Functions' && w.includes('.')) { cls = 't-f'; sym = 'f:' + w.slice(10); }
      else if (next === '(' && !w.includes('.')) cls = 't-f';
      else if (ix && ix.vars.has(w)) { cls = 't-v'; sym = 'v:' + w; }
      else if (NS_ROOTS.has(root) && w.includes('.') && !(ix && ix.objs.has(root))) cls = 't-ns';
      else if (ix && ix.objs.has(root)) { cls = 't-o'; sym = 'o:' + root; }
      else if (w.includes('.')) cls = 't-o';
      else if (root[0] === '$') { cls = 't-k'; if (w === '$self' || w === '$peer') sym = 'o:' + w; }
      out += cls ? `<span class="${cls}"${sym ? ` data-sym="${esc(sym)}"` : ''}>${esc(w)}</span>` : esc(w); i += w.length; continue;
    }
    if (c === '(' || c === ')') { const d = c === '(' ? depth++ : --depth; out += `<span class="t-p t-b${(Math.max(0, d) % 3) + 1}">${c}</span>`; i++; continue; }
    if (/[&+\-*/%<>=?:,!]/.test(c)) { out += `<span class="t-p${c === '&' ? ' t-cat' : ''}">${esc(c)}</span>`; i++; continue; }
    out += esc(c); i++;
  }
  return out;
};

/* ---------- names: what the thing under the pointer is ---------- */
const SYMSEL = '[data-sym],.ed.var,.ed.fnn,.ed.tgt,.ed.objn,.opn';
function symKey(node) {
  const t = node && node.closest ? node.closest(SYMSEL) : null; if (!t) return null;
  if (t.dataset.sym) return { key: t.dataset.sym, el: t };
  const txt = t.textContent.trim(); if (!txt) return null;
  if (t.classList.contains('opn')) return t.classList.contains('unknown') && txt === 'Pick an op' ? null : { key: 'op:' + txt.toLowerCase(), el: t };
  if (t.classList.contains('var')) return { key: 'v:' + txt, el: t };
  if (t.classList.contains('fnn')) return { key: 'f:' + txt, el: t };
  return { key: 'o:' + txt.split('/')[0], el: t };
}
const SYM = { el: null, key: null, lit: [] };
function symClear() { for (const x of SYM.lit) x.classList.remove('symhl', 'symcur'); SYM.lit = []; SYM.el = null; SYM.key = null; }
function symLight(s) {
  symClear(); SYM.el = s.el; SYM.key = s.key;
  const root = $('#sheet'); if (!root) return;
  for (const x of root.querySelectorAll(SYMSEL)) { const k = symKey(x); if (k && k.el === x && k.key === s.key) SYM.lit.push(x); }
  if (!SYM.lit.includes(s.el)) SYM.lit.push(s.el);
  if (!PREF.symhl) return;
  for (const x of SYM.lit) x.classList.add('symhl'); s.el.classList.add('symcur');
}
const hereCount = key => { if (SYM.key === key) return SYM.lit.filter(x => x.closest('#sheet')).length; return 0; };

/* ---------- hover cards ---------- */
const PK = { el: null, for: null, t: 0, ht: 0 };
const pkRow = (k, ...v) => h('div', { class: 'pk-r' }, h('span', { class: 'pk-k' }, k), h('span', { class: 'pk-v' }, ...v));
const pkBtn = (label, icon, fn) => h('button', { class: 'pk-b', onclick: () => { hidePeek(); fn(); } }, ic(icon), label);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function pk(o) {
  return h('div', { class: 'pk-in', style: { '--pc': o.color } },
    h('div', { class: 'pk-h' }, h('span', { class: 'pk-ic' }, ic(o.icon)), h('div', { class: 'pk-t' }, h('b', null, o.title), h('small', null, o.sub)), o.badge ? h('span', { class: 'pk-badge' }, o.badge) : null),
    ...(o.body || []).filter(Boolean),
    o.btns && o.btns.length ? h('div', { class: 'pk-f' }, ...o.btns) : null);
}
const usesText = (key, n) => { const here = hereCount(key); return `${plural(n, 'use')} in the project` + (here ? ` · ${here} in this sheet` : ''); };
function nearText(name, list) { const n = closest(name, list, 2); return n.length ? `Did you mean ${n.join(' or ')}?` : ''; }

function varCard(name, key) {
  const d = S.ix.vars.get(name); const uses = S.ix.tokens.get(name) || 0;
  if (!d) return pk({ color: 'var(--err)', icon: 'var', title: name, sub: 'Not declared anywhere in this project',
    body: [h('p', null, nearText(name, [...S.ix.vars.keys()]) || 'Construct will refuse this name. Declare it, or check the spelling.')],
    btns: [pkBtn('Create it', 'plus', () => createVar(S.cur, name))] });
  const v = d.ev; const typ = v.type || 'number';
  const start = typ === 'string' ? JSON.stringify(String(v.initialValue ?? '')) : String(v.initialValue ?? (typ === 'boolean' ? 'false' : '0'));
  const flags = [v.isConstant && 'constant', v.isStatic && 'static', /^tmp_/.test(name) && 'tmp_ (never uploaded)'].filter(Boolean);
  return pk({ color: 'var(--var)', icon: 'var', title: name, sub: `${d.local ? 'Local' : 'Global'} ${typ} · ${d.sheet.name}`, badge: typ,
    body: [pkRow('Starts as', h('code', { class: 'pk-code' }, start)), pkRow('Used', usesText(key, uses)), flags.length ? pkRow('Flags', flags.join(' · ')) : null,
      v.comment ? h('p', { class: 'pk-note' }, v.comment) : null],
    btns: [pkBtn('Go to declaration', 'goto', () => jumpTo(d.sheet, v)), pkBtn('Find uses', 'search', () => openFind({ q: name, kind: 'var', ww: true, scope: 'all', replace: false }))] });
}
function fnCard(name, key) {
  const d = S.ix.funcs.get(name);
  if (!d) return pk({ color: 'var(--err)', icon: 'fn', title: name, sub: 'No function has this name',
    body: [h('p', null, nearText(name, [...S.ix.funcs.keys()]) || 'Calling it does nothing. Create it, or check the spelling.')],
    btns: [pkBtn('Create it', 'plus', () => createFn(S.cur, name))] });
  const ev = d.ev; const prm = ev.functionParameters || [];
  const calls = S.ix.calls.get(name) || []; const nCalls = calls.length + (S.ix.tokens.get('§fn:' + name) || 0);
  const acts = (ev.actions || []).filter(a => a.type !== 'comment'); const kids = (ev.children || []).length;
  const sig = h('code', { class: 'pk-sig' }, h('b', null, name), '(', ...prm.flatMap((p, i) => [i ? ', ' : '', h('i', null, p.name), `: ${p.type || 'number'}`]), ')',
    ev.functionReturnType && ev.functionReturnType !== 'none' ? ` → ${ev.functionReturnType}` : '');
  const body = h('div', { class: 'pk-body' }, ...acts.slice(0, 5).map(a => h('div', { class: 'pk-l' }, actText(a))),
    acts.length > 5 || kids ? h('div', { class: 'pk-more' }, [acts.length > 5 && `+ ${acts.length - 5} more action${acts.length - 5 === 1 ? '' : 's'}`, kids && plural(kids, 'sub-event')].filter(Boolean).join(' · ')) : null,
    !acts.length && !kids ? h('div', { class: 'pk-more' }, 'Empty — it does nothing yet') : null);
  const callers = calls.slice(0, 3).map(c => h('button', { class: 'pk-call', onclick: () => { hidePeek(); jumpTo(c.sheet, c.act); } }, ic('goto'),
    h('span', null, c.sheet.name, ' › ', (c.ev.eventType === 'function-block' ? c.ev.functionName : evSummary(c.ev)).slice(0, 46))));
  return pk({ color: 'var(--fn)', icon: 'fn', title: name, sub: `Function · ${d.sheet.name}`, badge: ev.functionIsAsync ? 'async' : null,
    body: [sig, ev.functionDescription ? h('p', { class: 'pk-note' }, ev.functionDescription) : null, body,
      pkRow('Called', nCalls ? plural(nCalls, 'time') : h('span', { class: 'pk-warn' }, 'never — nothing calls it')),
      callers.length ? h('div', { class: 'pk-calls' }, ...callers, calls.length > 3 ? h('div', { class: 'pk-more' }, `+ ${calls.length - 3} more`) : null) : null],
    btns: [pkBtn('Go to function', 'goto', () => jumpTo(d.sheet, ev)), pkBtn('Find calls', 'search', () => openFind({ q: name, kind: 'fn', ww: true, scope: 'all', replace: false }))] });
}
function opCard(name) {
  const info = opInfo(name);
  if (!info) return pk({ color: 'var(--err)', icon: 'bolt', title: name, sub: 'Not in the op reference',
    body: [h('p', null, nearText(name, OPS.map(o => o.n)) || 'Unity will skip an op it does not know.')] });
  const used = S.ix.ops.get(info.n) || [...S.ix.ops].filter(([k]) => k.toLowerCase() === info.n.toLowerCase()).reduce((s, [, n]) => s + n, 0);
  const prm = info.p || [];
  return pk({ color: groupColor(info.g), icon: 'bolt', title: info.n, sub: `${info.g} · ${info.t === 'none' ? 'no target' : 'needs a target'}`, badge: info.k,
    body: [h('p', null, info.d),
      prm.length ? h('div', { class: 'pk-params' }, ...prm.slice(0, 7).map(([n, t, def, mean]) => h('div', { class: 'pk-p' }, h('code', null, n), h('span', { class: 'pk-ty' }, t || ''), h('span', { class: 'pk-m' }, String(mean || (def != null && def !== '' ? 'default ' + def : '')).slice(0, 90)))),
        prm.length > 7 ? h('div', { class: 'pk-more' }, `+ ${prm.length - 7} more in the docs`) : null) : null,
      info.tip ? h('div', { class: 'pk-tip' }, ic('bulb'), h('span', null, info.tip)) : null,
      pkRow('Used', plural(used, 'time') + ' in the project')],
    btns: [pkBtn('Open docs', 'book', () => showOpDoc(info.n)), pkBtn('Find uses', 'search', () => openFind({ q: info.n, kind: 'op', ww: true, scope: 'all', replace: false }))] });
}
function layoutInstances(names) {
  const out = []; const walk = (L, arr) => { for (const ly of arr || []) { for (const o of ly.instances || []) if (names.has(o.type)) out.push({ L, o }); walk(L, ly.subLayers); } };
  for (const L of S.proj.layouts || []) walk(L, L.data.layers);
  return out;
}
const listOf = (a, n = 6) => a.length ? a.slice(0, n).join(', ') + (a.length > n ? ` +${a.length - n}` : '') : '—';
const ivars = d => { let a = d && d.instanceVariables; if (!Array.isArray(a)) return []; return a.map(v => `${v.name}${v.type ? ': ' + v.type : ''}`); };
function objCard(name, key) {
  if (name === '$self') return pk({ color: 'var(--when)', icon: 'target', title: '$self', sub: 'The object this event runs for', body: [h('p', null, 'The one that was touched, dropped or collided — Construct’s “picked” instance. In Unity: the event’s own object.')] });
  if (name === '$peer') return pk({ color: 'var(--when)', icon: 'target', title: '$peer', sub: 'The other object in a collision', body: [h('p', null, 'In “on collision with”, the object it hit. Empty outside collision events.')] });
  if (name[0] === '@') return pk({ color: 'var(--when)', icon: 'target', title: name, sub: 'Area target', body: [h('p', null, 'Resolved when the level loads, against the area manifest and the player’s level (for example @area.machine).')] });
  const P = S.proj; const t = P.types.get(name); const f = P.fams.get(name); const uses = S.ix.tokens.get(name) || 0;
  if (!t && !f) {
    if (S.ix.vars.has(name)) return pk({ color: 'var(--var)', icon: 'var', title: name, sub: 'A variable used as the target', body: [h('p', null, 'Its value names the object at run time.')], btns: [pkBtn('Go to declaration', 'goto', () => { const d = S.ix.vars.get(name); jumpTo(d.sheet, d.ev); })] });
    return pk({ color: 'var(--warn)', icon: 'cube', title: name, sub: 'Not an object type or family in this project', body: [h('p', null, nearText(name, [...P.types.keys(), ...P.fams.keys()]) || 'Unless Unity knows an object by this id, the op finds nothing to act on.')] });
  }
  const members = f ? (f.members || []) : [];
  const inFams = t ? [...P.fams].filter(([, F]) => (F.members || []).includes(name)).map(([n]) => n) : [];
  const beh = ((t || f).behaviorTypes || []).map(b => b.name || b.behaviorId);
  const inst = layoutInstances(new Set(f ? members : [name]));
  const byLay = new Map(); for (const { L } of inst) byLay.set(L.name, (byLay.get(L.name) || 0) + 1);
  const where = [...byLay].map(([n, c]) => `${c} in ${n}`);
  const hue = hueOf(name);
  return pk({ color: `hsl(${hue} 65% 52%)`, icon: f ? 'family' : 'cube', title: name, sub: f ? `Family · ${plural(members.length, 'member')}` : `${shortPlugin(t['plugin-id']) || 'object'} type`,
    badge: f ? 'family' : null,
    body: [f ? pkRow('Members', listOf(members)) : null, inFams.length ? pkRow('Families', listOf(inFams)) : null,
      ivars(t || f).length ? pkRow('Variables', listOf(ivars(t || f), 5)) : null, beh.length ? pkRow('Behaviors', listOf(beh)) : null,
      pkRow('On layouts', where.length ? listOf(where, 3) : 'not placed on any layout'), pkRow('Used', usesText(key, uses))],
    btns: [inst.length ? pkBtn('Show in Layout View', 'layers', () => {
      openLayoutView({ layout: inst[0].L.name });
      setTimeout(() => { if (typeof LV !== 'undefined' && LV && LV.lay === inst[0].L) { LV.sel = new Set(inst.filter(x => x.L === inst[0].L).map(x => x.o.uid)); if (typeof lvSelChanged === 'function') lvSelChanged(); } }, 60);
    }) : null, pkBtn('Find uses', 'search', () => openFind({ q: name, kind: 'obj', ww: true, scope: 'all', replace: false }))].filter(Boolean) });
}
function peekCard(s) {
  const i = s.key.indexOf(':'); const kind = s.key.slice(0, i); const name = s.key.slice(i + 1);
  if (kind === 'v') return varCard(name, s.key);
  if (kind === 'f') return fnCard(name, s.key);
  if (kind === 'op') return opCard(s.el.textContent.trim() || name);
  if (kind === 'o') return objCard(name, s.key);
  return null;
}
const editingNow = () => { const a = document.activeElement; return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
const peekBlocked = () => (typeof popEl !== 'undefined' && popEl) || $('#modal') || $('#pal') || $('#lv') || editingNow();
function showPeek(s) {
  if (!PREF.peek || !S.proj || !document.body.contains(s.el) || peekBlocked()) return;
  let inner; try { inner = peekCard(s); } catch (err) { console.warn('[peek]', err); return; }
  if (!inner) return;
  hidePeek();
  const card = h('div', { id: 'peek', class: 'pk' }, inner);
  card.addEventListener('mouseenter', () => clearTimeout(PK.ht));
  card.addEventListener('mouseleave', schedHide);
  document.body.append(card); PK.el = card; PK.for = s.el;
  const r = s.el.getBoundingClientRect(); const W = card.offsetWidth; const H = card.offsetHeight;
  let x = Math.max(10, Math.min(r.left - 8, innerWidth - W - 10)); let y = r.bottom + 6;
  if (y + H > innerHeight - 10) { y = r.top - H - 6; card.classList.add('up'); }
  card.style.left = x + 'px'; card.style.top = Math.max(10, y) + 'px';
}
function hidePeek() { clearTimeout(PK.t); clearTimeout(PK.ht); if (PK.el) { PK.el.remove(); PK.el = null; PK.for = null; } }
function schedHide() { clearTimeout(PK.t); clearTimeout(PK.ht); PK.ht = setTimeout(hidePeek, 240); }
document.addEventListener('mouseover', e => {
  const tg = e.target; if (!tg.closest) return;
  if (tg.closest('#peek')) { clearTimeout(PK.ht); return; }
  const s = !e.buttons && tg.closest('#sheet,#p-insp') ? symKey(tg) : null;
  if (!s) { if (SYM.el) symClear(); clearTimeout(PK.t); if (PK.el) schedHide(); return; }
  if (s.el === PK.for) { clearTimeout(PK.ht); return; }
  if (s.el !== SYM.el) symLight(s);
  if (PK.el) schedHide(); else clearTimeout(PK.t);
  if (PREF.peek) PK.t = setTimeout(() => showPeek(s), PK.el ? 140 : 600);
});
document.addEventListener('mousedown', e => { if (!(e.target.closest && e.target.closest('#peek'))) hidePeek(); }, true);
document.addEventListener('scroll', e => { if (PK.el && !(e.target.closest && e.target.closest('#peek'))) hidePeek(); }, true);
addEventListener('blur', hidePeek);

/* ---------- a colour per object (dot), a ring for families ---------- */
const hueOf = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0) % 360; };
function decorate() {
  if (!S.proj) return;
  for (const el of document.querySelectorAll('.ed.tgt,.ed.objn')) {
    const t = el.textContent.trim(); if (el.dataset.oc === t) continue; el.dataset.oc = t;
    const nm = t.split('/')[0]; const fam = S.proj.fams.has(nm); const typ = S.proj.types.has(nm);
    el.classList.toggle('odot', fam || typ); el.classList.toggle('ofam', fam);
    if (fam || typ) el.style.setProperty('--oh', hueOf(nm)); else el.style.removeProperty('--oh');
  }
}
let decT = 0;
new MutationObserver(() => { if (!decT) decT = setTimeout(() => { decT = 0; decorate(); }, 40); }).observe(document.body, { childList: true, subtree: true });

/* ---------- trigger icons on WHEN ---------- */
function trigIcon(c) {
  const id = c.id || ''; const oc = c.objectClass || '';
  if (/touch|tap|click|pointer|mouse|gesture/.test(id) || oc === 'Touch' || oc === 'Mouse') return ['hand', 'Touch / click'];
  if (/collision|overlap/.test(id)) return ['burst', 'Collision'];
  if (oc === 'AJAX' || /ajax|request/.test(id)) return id === 'on-error' ? ['cloudx', 'Request failed'] : ['cloud', 'Request finished'];
  if (/layout|loader|start/.test(id)) return ['play', 'Start'];
  if (/every|timer|after|tick/.test(id)) return ['clock', 'Timer'];
  if (/signal|message/.test(id)) return ['signal', 'Signal'];
  return ['bolt', 'Trigger'];
}
{ const base = condLine; condLine = function (ev, ci, kw) {
  const line = base(ev, ci, kw); const c = ev.conditions[ci];
  if (isTrigger(c)) { const k = line.querySelector('.kw'); if (k) { const [icn, what] = trigIcon(c); k.prepend(ic(icn, 'kwi')); k.classList.add('trig'); k.title = `${what} trigger — drag to move`; } }
  return line;
}; }

/* ---------- focus mode: dim everything except the selected event ---------- */
S.focus = false;
function focusMark() {
  for (const x of document.querySelectorAll('#sheet .focus-on,#sheet .focus-path')) x.classList.remove('focus-on', 'focus-path');
  if (!S.focus || !S.sel) return;
  const r = S.sel; const el = S.elMap.get(r.kind === 'action' || r.kind === 'cond' ? r.ev : r.obj); if (!el) return;
  el.classList.add('focus-on');
  for (let p = el.parentElement && el.parentElement.closest('.sec'); p; p = p.parentElement && p.parentElement.closest('.sec')) p.classList.add('focus-path');
}
function toggleFocus(on = !S.focus) {
  S.focus = on; document.documentElement.classList.toggle('focus-mode', on); focusMark();
  toast(on ? (S.sel ? 'Focus mode: everything but this event is dimmed' : 'Focus mode: select an event to focus on it') + ` · ⌥${MOD}F leaves` : 'Focus mode off', { icon: 'focus' });
}
{ const base = markSel; markSel = function () { base(); focusMark(); }; }
{ const base = renderSheet; renderSheet = function (...a) { const r = base.apply(this, a); symClear(); hidePeek(); decorate(); focusMark(); return r; }; }

/* ---------- What's New ---------- */
const VIS_VER = 6;
function whatsNew() {
  hidePeek(); closePop();
  let m; const close = () => m.remove();
  const item = (icon, color, title, text, btn) => h('div', { class: 'wn-i', style: { '--wc': color } }, h('span', { class: 'wn-ic' }, ic(icon)),
    h('div', null, h('b', null, title), h('p', null, text)), btn ? h('button', { class: 'btn sm', onclick: () => { close(); btn[1](); } }, btn[0]) : null);
  m = h('div', { id: 'modal', onclick: e => { if (e.target === m) close(); } },
    h('div', { class: 'mbox wnbox' },
      h('div', { class: 'wn-hero' }, h('span', { class: 'wn-spark' }, ic('sparkle')), h('div', null, h('h3', null, 'What’s new in C3 Studio'), h('p', null, 'Work alongside your team, create objects and events like Construct, and read sheets more clearly.'))),
      h('div', { class: 'wn-grid' },
        item('team', 'hsl(330 65% 55%)', 'Team', 'Pick who you are. See who else has the template open, the event they are on, what they changed (saved or not), and claim LIVE projects on the Template Board.', typeof tmOpenPanel === 'function' ? ['Open', () => tmOpenPanel()] : null),
        item('plus', 'hsl(28 70% 52%)', 'Insert New Object', 'Any plugin (bundle, Sprite, JSON, Text, Touch…) or a copy of an object type, written the way Construct writes it.', S.proj ? ['Insert', () => openInsertObject()] : null),
        item('cube', 'var(--accent)', 'Place objects in Layout View', 'An Objects tab with every type: drag onto the canvas, or right-click → Place Object Here.', S.proj ? ['Open', () => { LVU.ltab = 'objects'; lvSaveU(); openLayoutView(); }] : null),
        item('puzzle', 'var(--when)', 'Any condition or action', 'Pick the object, then the condition or action, then its parameters, like Construct. Unity ops and Call function included.', S.proj ? ['Add event', () => createEventAt()] : null),
        item('search', 'var(--var)', 'Hover cards', 'Point at a variable, function, op or object: what it is, where it is declared, who calls it, how often it is used.'),
        item('target', 'var(--sel)', 'Matching names light up', 'Every use of the name under the pointer is highlighted in the sheet.'),
        item('cube', 'hsl(28 70% 52%)', 'A colour per object', 'Each object gets its own colour dot, families a ring, so “which object?” reads at a glance.'),
        item('hand', 'var(--when)', 'Trigger icons', 'WHEN shows what fires it: touch, collision, request done or failed, start, timer, signal.'),
        item('regex', 'var(--num)', 'Rainbow brackets', 'Matching ( ) share a colour; namespaces, booleans and “#hex” colours stand out.'),
        item('focus', 'var(--accent)', 'Focus mode', `⌥${MOD}F dims everything but the event you are working on.`, ['Try it', () => toggleFocus(true)]),
        item('palette', 'var(--else)', 'Density and accent colour', 'Compact, comfortable or spacious events, and your own accent colour.', ['Preferences', () => prefsBox()]),
        item('dashboard', 'var(--fn)', 'Project window', `Overview, a diff of unsaved changes, bookmarks, TODOs, duplicate code, snippets and export (⌥${MOD}O).`, ['Open', () => openHub('overview')])),
      h('div', { class: 'row', style: { marginTop: '18px', justifyContent: 'flex-end' } }, h('button', { class: 'btn3d sm', onclick: close }, 'Got it'))));
  m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  document.body.append(m); m.querySelector('.btn3d').focus();
  localStorage.setItem('c3s.seen', String(VIS_VER));
}
setTimeout(() => {
  if (+(localStorage.getItem('c3s.seen') || 0) >= VIS_VER) return;
  localStorage.setItem('c3s.seen', String(VIS_VER));
  toast('New: Team — see who’s on your template, where they are and what they changed', { icon: 'sparkle', action: { label: 'What’s new', fn: whatsNew } });
}, 1800);

/* ---------- keys and commands ---------- */
addEventListener('keydown', e => {
  if (PK.el && !['Shift', 'Alt', 'Meta', 'Control'].includes(e.key)) { hidePeek(); if (e.key === 'Escape' && !editingNow()) { e.preventDefault(); e.stopPropagation(); return; } }
  if (!S.proj || $('#lv') || $('#modal') || $('#pal') || $('#hub')) return;
  if ((e.metaKey || e.ctrlKey) && e.altKey && !e.shiftKey && (e.code === 'KeyF' || e.key === 'ƒ')) { e.preventDefault(); e.stopPropagation(); toggleFocus(); }
}, true);
{ const base = moreCommands; moreCommands = function () {
  return [...base(),
    { label: S.focus ? 'Leave focus mode' : 'Focus mode (dim everything but the selection)', icon: 'focus', group: 'Commands', hint: '⌥' + MOD + 'F', run: () => toggleFocus() },
    { label: 'Appearance: density, accent colour, hover cards…', icon: 'palette', group: 'Commands', hint: MOD + ',', run: () => prefsBox() },
    { label: 'What’s new in C3 Studio', icon: 'sparkle', group: 'Commands', run: whatsNew },
  ];
}; }
