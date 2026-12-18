/* =========================================================================================
   C3 Studio · workspace engine: the C3 Unpacker and C3 Merge cores, ported as they are.
   - Unpack: a checksum-verified .c3p reader, so nothing is deleted unless the .c3p is fully readable.
   - Merge: a keyed JSON diff of a MODIFIED project against its LIVE project (everything with a sid / uid is
     matched by id), dependency linking, building the merged LIVE files and checking them before writing.
   Sealed in one scope (its helper names would clash with the editor's); C3M exposes what the UI needs.
   ========================================================================================= */
const C3M = (() => {
'use strict';

// ---------- small helpers (C3 Merge) ----------
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
// JSON with sorted keys, so equal content always gives the same string
function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (isObj(v)) return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}
const same = (a, b) => stable(a) === stable(b);
function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}
const utf8 = new TextDecoder(), toUtf8 = new TextEncoder();
const bytesEqual = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
const short = (v, n = 90) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s && s.length > n ? `${s.slice(0, n - 1)}…` : (s ?? ''); };
const humanize = id => String(id || '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// C3 saves JSON with tab indentation and no trailing newline
const c3json = obj => JSON.stringify(obj, null, '\t');

// ---------- reading and writing project folders (C3 Merge) ----------
// Construct's editor-state files are not part of the project content.
const ignoredPath = path => path.split('/').some(s => s.startsWith('.') || s === 'uistate') || /\.uistate\.json$/i.test(path);

async function readProject(dir) {
  const files = new Map();
  async function walk(d, prefix) {
    for await (const [name, h] of d.entries()) {
      const path = prefix + name;
      if (ignoredPath(path)) continue;
      if (h.kind === 'directory') await walk(h, path + '/');
      else files.set(path, new Uint8Array(await (await h.getFile()).arrayBuffer()));
    }
  }
  await walk(dir, '');
  return files;
}

async function writeFile(root, path, bytes) {
  const segs = path.split('/');
  const name = segs.pop();
  let dir = root;
  for (const s of segs) dir = await dir.getDirectoryHandle(s, { create: true });
  const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await w.write(bytes);
  await w.close();
}
async function deleteFile(root, path) {
  const segs = path.split('/');
  const name = segs.pop();
  let dir = root;
  try { for (const s of segs) dir = await dir.getDirectoryHandle(s); await dir.removeEntry(name); } catch { /* already gone */ }
}

// Folders under root that contain a project.c3proj, with their path.
async function findProjects(root) {
  const out = [];
  async function walk(d, path, depth) {
    let isProject = false;
    const subs = [];
    for await (const [name, h] of d.entries()) {
      if (name === 'project.c3proj' && h.kind === 'file') isProject = true;
      else if (h.kind === 'directory' && !name.startsWith('.')) subs.push([name, h]);
    }
    if (isProject) { out.push({ name: d.name, path, handle: d }); return; }
    if (depth < 5) for (const [name, h] of subs) await walk(h, path ? `${path}/${name}` : name, depth + 1);
  }
  await walk(root, '', 0);
  return out;
}
// ======================================================================
// Keyed JSON diff — everything in a C3 project with a "sid" (events, conditions, actions,
// layers, object types, variables…) or a "uid" (layout instances) is matched by that id,
// so a change is found wherever it is and merged at the right place.
// ======================================================================
const rawId = o => (isObj(o) ? (o.sid !== undefined ? `s${o.sid}` : o.uid !== undefined ? `u${o.uid}` : null) : null);
const isKeyedArray = a => Array.isArray(a) && a.some(x => rawId(x));

// Keys for the items of an array. Unique ids stand alone (so moves are detected); duplicated ids
// and items without an id (comments) are scoped to their parent.
function keysOf(arr, parentKey, prop, dup) {
  const seen = new Map();
  return arr.map(x => {
    const id = rawId(x);
    if (id && !dup.has(id)) return id;
    const base = id || `c${hash(stable(x))}`;
    const n = seen.get(base) || 0;
    seen.set(base, n + 1);
    return `${base}@${parentKey}.${prop}#${n}`;
  });
}
const keyedPropsOf = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(p => isKeyedArray(a && a[p]) || isKeyedArray(b && b[p]));
function ownOf(o, keyedProps) { const out = {}; for (const k of Object.keys(o)) if (!keyedProps.includes(k)) out[k] = o[k]; return out; }

function idCounts(root) {
  const counts = new Map();
  (function walk(v) {
    if (Array.isArray(v)) v.forEach(walk);
    else if (isObj(v)) { const id = rawId(v); if (id) counts.set(id, (counts.get(id) || 0) + 1); Object.values(v).forEach(walk); }
  })(root);
  return counts;
}
function dupIds(...roots) {
  const dup = new Set();
  for (const r of roots) for (const [id, n] of idCounts(r)) if (n > 1) dup.add(id);
  return dup;
}

// Every keyed node: key → { node, parent, parentKey, prop, arr, index, crumbs }
function indexTree(root, dup, withCrumbs = false) {
  const map = new Map();
  (function walk(node, nodeKey, crumbs) {
    for (const p of keyedPropsOf(node)) {
      const arr = node[p];
      const keys = keysOf(arr, nodeKey, p, dup);
      arr.forEach((child, i) => {
        map.set(keys[i], { node: child, parent: node, parentKey: nodeKey, prop: p, arr, index: i, crumbs });
        if (isObj(child)) walk(child, keys[i], withCrumbs ? [...crumbs, describe(child, p)] : crumbs);
      });
    }
  })(root, 'root', []);
  return map;
}

// Compares one JSON file. ctx: { file, area, push(change) }
function diffJsonFile(L, M, ctx) {
  const dup = dupIds(L, M);
  const gL = indexTree(L, dup, true), gM = indexTree(M, dup);
  ctx.dup = dup;
  diffNode(L, M, 'root', [], 'root', ctx, gL, gM);
}

function diffNode(L, M, key, crumbs, prop, ctx, gL, gM) {
  const keyed = keyedPropsOf(L, M);
  const ownL = ownOf(L, keyed), ownM = ownOf(M, keyed);
  if (!same(ownL, ownM)) {
    ctx.push({ kind: 'changed', scope: 'node', key, prop, crumbs: crumbs.slice(0, -1), title: crumbs.length ? crumbs[crumbs.length - 1] : typeof M.name === 'string' ? `${ctx.area} “${M.name}” — its own settings` : `${ctx.area} settings`, lNode: L, mNode: M, ownL, ownM, keyed });
  }
  for (const p of keyed) diffList(L[p] || [], M[p] || [], key, p, crumbs, ctx, gL, gM);
}

function diffList(Larr, Marr, parentKey, prop, crumbs, ctx, gL, gM) {
  const dup = ctx.dup;
  const Lkeys = keysOf(Larr, parentKey, prop, dup), Mkeys = keysOf(Marr, parentKey, prop, dup);
  const Lpos = new Map(Lkeys.map((k, i) => [k, i])), Mpos = new Map(Mkeys.map((k, i) => [k, i]));
  Marr.forEach((m, i) => {
    const k = Mkeys[i];
    const prevKeys = Mkeys.slice(0, i).reverse();
    const label = describe(m, prop);
    if (Lpos.has(k)) {
      const l = Larr[Lpos.get(k)];
      if (isObj(l) && isObj(m)) diffNode(l, m, k, [...crumbs, label], prop, ctx, gL, gM);
      else if (!same(l, m)) ctx.push({ kind: 'changed', scope: 'value', key: k, parentKey, prop, crumbs, title: label, lNode: l, mNode: m });
    } else if (!k.includes('@') && gL.has(k)) {
      const from = gL.get(k);
      ctx.push({ kind: 'moved', scope: 'node', key: k, parentKey, prop, prevKeys, crumbs, title: label, mNode: m, lNode: from.node, fromCrumbs: from.crumbs });
      if (isObj(from.node) && isObj(m)) diffNode(from.node, m, k, [...crumbs, label], prop, ctx, gL, gM);
    } else {
      // items of this new subtree that LIVE has elsewhere move into it along with it
      const absorbs = [...indexTree({ x: [m] }, ctx.dup).keys()].filter(x => !x.includes('@') && gL.has(x));
      const anchor = prevKeys.find(x => Lpos.has(x)) || '^';
      ctx.push({ kind: 'added', scope: 'node', key: k, parentKey, prop, prevKeys, crumbs, title: label, mNode: m, absorbs, anchor });
    }
  });
  Larr.forEach((l, i) => {
    const k = Lkeys[i];
    if (Mpos.has(k)) return;
    if (!k.includes('@') && gM.has(k)) return;   // moved: reported from the MODIFIED side
    const anchor = Lkeys.slice(0, i).reverse().find(x => Mpos.has(x)) || '^';
    ctx.push({ kind: 'removed', scope: 'node', key: k, parentKey, prop, crumbs, title: describe(l, prop), lNode: l, anchor });
  });
}

// ---------- applying node changes to a copy of the LIVE file ----------
function locate(root, key, dup) { return indexTree(root, dup).get(key); }

function insertAt(root, c, node, dup) {
  const parent = c.parentKey === 'root' ? root : locate(root, c.parentKey, dup)?.node;
  if (!parent) throw new Error(`can't find where “${c.title}” goes in LIVE`);
  if (!Array.isArray(parent[c.prop])) parent[c.prop] = [];
  const arr = parent[c.prop];
  const keys = keysOf(arr, c.parentKey, c.prop, dup);
  let at = 0;
  for (const pk of c.prevKeys || []) { const i = keys.indexOf(pk); if (i >= 0) { at = i + 1; break; } }
  arr.splice(at, 0, node);
}
function detach(root, key, dup) {
  const loc = locate(root, key, dup);
  if (!loc) return null;
  loc.arr.splice(loc.arr.indexOf(loc.node), 1);
  return loc.node;
}
// Replaces a node's own values with MODIFIED's, keeping its (separately merged) child lists and key order.
function replaceOwn(node, m, keyed) {
  const next = {};
  for (const k of Object.keys(m)) next[k] = keyed.includes(k) ? (node[k] ?? []) : clone(m[k]);
  for (const k of Object.keys(node)) if (keyed.includes(k) && !(k in next)) next[k] = node[k];
  for (const k of Object.keys(node)) delete node[k];
  Object.assign(node, next);
}

const APPLY_ORDER = { changed: 0, moved: 1, added: 2, removed: 3 };
function applyNodeChanges(root, list, dup, fresh) {
  for (const c of [...list].sort((a, b) => APPLY_ORDER[a.kind] - APPLY_ORDER[b.kind])) {
    if (c.kind === 'changed') {
      if (c.key === 'root') { replaceOwn(root, c.mNode, c.keyed); continue; }
      const loc = locate(root, c.key, dup);
      if (!loc) throw new Error(`can't find “${c.title}” in LIVE`);
      if (c.scope === 'value') loc.arr[loc.arr.indexOf(loc.node)] = clone(c.mNode);
      else replaceOwn(loc.node, c.mNode, c.keyed);
    } else if (c.kind === 'moved') {
      const node = detach(root, c.key, dup);
      if (!node) throw new Error(`can't find “${c.title}” in LIVE`);
      insertAt(root, c, node, dup);
    } else if (c.kind === 'added') {
      for (const k of c.absorbs) detach(root, k, dup);
      const node = clone(c.mNode);
      insertAt(root, c, node, dup);
      fresh.push(node);
    } else if (c.kind === 'removed') {
      detach(root, c.key, dup);
    }
  }
}
// ======================================================================
// project.c3proj — settings, plugins and the Project panel folders
// ======================================================================
const TREE_KEYS = ['eventSheets', 'layouts', 'objectTypes', 'families', 'timelines', 'flowcharts', 'models3d'];
const TREE_LABEL = { eventSheets: 'Event sheets', layouts: 'Layouts', objectTypes: 'Object types', families: 'Families', timelines: 'Timelines', flowcharts: 'Flowcharts', models3d: '3D models' };
const DIR_TREE = { eventSheets: 'eventSheets', layouts: 'layouts', objectTypes: 'objectTypes', families: 'families', timelines: 'timelines', flowcharts: 'flowcharts' };
const PROJECT_IGNORED = new Set(['name', 'usedAddons', ...TREE_KEYS]);

function treeEntries(tree, path = []) {   // [{ name, path }] in order
  if (!tree) return [];
  return [...(tree.items || []).filter(x => typeof x === 'string').map(name => ({ name, path })),
    ...(tree.subfolders || []).flatMap(s => treeEntries(s, [...path, s.name]))];
}
function treeNames(tree) { return new Set(treeEntries(tree).map(e => e.name)); }
function folderAt(tree, path) {
  let f = tree;
  for (const name of path) {
    f.subfolders ??= [];
    let next = f.subfolders.find(s => s.name === name);
    if (!next) { next = { name, items: [], subfolders: [] }; f.subfolders.push(next); }
    f = next;
  }
  f.items ??= [];
  return f;
}
function pruneTree(tree, keep) {
  tree.items = (tree.items || []).filter(x => typeof x !== 'string' || keep(x));
  for (const s of tree.subfolders || []) pruneTree(s, keep);
}
function placeName(tree, refTree, name) {   // puts name in the same folder and after the same neighbour as in refTree
  const entry = treeEntries(refTree).find(e => e.name === name);
  const folder = folderAt(tree, entry ? entry.path : []);
  if (folder.items.includes(name)) return;
  const refFolder = entry ? folderAt(clone(refTree), entry.path) : null;
  const before = refFolder ? refFolder.items.slice(0, refFolder.items.indexOf(name)).reverse() : [];
  const anchor = before.find(n => folder.items.includes(n));
  folder.items.splice(anchor === undefined ? 0 : folder.items.indexOf(anchor) + 1, 0, name);
}
const restrictTree = (tree, names) => { const t = clone(tree) || { items: [], subfolders: [] }; pruneTree(t, n => names.has(n)); return t; };

function diffProject(pL, pM, push) {
  for (const key of new Set([...Object.keys(pL), ...Object.keys(pM)])) {
    if (PROJECT_IGNORED.has(key) || same(pL[key], pM[key])) continue;
    push({ kind: key in pL ? (key in pM ? 'changed' : 'removed') : 'added', scope: 'setting', key, title: `Project setting “${key}”`, crumbs: ['Project'], lNode: pL[key], mNode: pM[key] });
  }
  const aL = pL.usedAddons || [], aM = pM.usedAddons || [];
  const byId = list => new Map(list.map(a => [`${a.type}:${a.id}`, a]));
  const mapL = byId(aL), mapM = byId(aM);
  aM.forEach((a, i) => {
    const k = `${a.type}:${a.id}`;
    const title = `${a.type === 'behavior' ? 'Behavior' : 'Plugin'} “${a.name || a.id}”`;
    if (!mapL.has(k)) push({ kind: 'added', scope: 'addon', key: k, title, crumbs: ['Project', 'Addons'], mNode: a, prevKeys: aM.slice(0, i).reverse().map(x => `${x.type}:${x.id}`) });
    else if (!same(mapL.get(k), a)) push({ kind: 'changed', scope: 'addon', key: k, title, crumbs: ['Project', 'Addons'], lNode: mapL.get(k), mNode: a });
  });
  for (const [k, a] of mapL) if (!mapM.has(k)) push({ kind: 'removed', scope: 'addon', key: k, title: `${a.type === 'behavior' ? 'Behavior' : 'Plugin'} “${a.name || a.id}”`, crumbs: ['Project', 'Addons'], lNode: a });
  for (const key of TREE_KEYS) {
    const common = new Set([...treeNames(pL[key])].filter(n => treeNames(pM[key]).has(n)));
    const tL = restrictTree(pL[key], common), tM = restrictTree(pM[key], common);
    if (!same(tL, tM)) push({ kind: 'changed', scope: 'tree', key, title: `${TREE_LABEL[key]}: folders & order in the Project panel`, crumbs: ['Project'], lNode: tL, mNode: tM });
  }
}

function buildProject(pL, pM, picked, fileChanges) {
  const p = clone(pL);
  for (const c of picked) {
    if (c.scope === 'setting') { if (c.kind === 'removed') delete p[c.key]; else p[c.key] = clone(pM[c.key]); }
  }
  const addons = p.usedAddons || (p.usedAddons = []);
  const addonKey = a => `${a.type}:${a.id}`;
  for (const c of picked.filter(c => c.scope === 'addon')) {
    const i = addons.findIndex(a => addonKey(a) === c.key);
    if (c.kind === 'removed') { if (i >= 0) addons.splice(i, 1); }
    else if (c.kind === 'changed') { if (i >= 0) addons[i] = clone(c.mNode); }
    else if (i < 0) {
      const anchor = (c.prevKeys || []).map(k => addons.findIndex(a => addonKey(a) === k)).find(x => x >= 0);
      addons.splice(anchor === undefined ? 0 : anchor + 1, 0, clone(c.mNode));
    }
  }
  for (const key of TREE_KEYS) {
    if (!pL[key] && !pM[key]) continue;
    const adds = fileChanges.filter(c => c.tree === key && c.kind === 'added').map(c => c.itemName);
    const removes = new Set(fileChanges.filter(c => c.tree === key && c.kind === 'removed').map(c => c.itemName));
    const org = picked.some(c => c.scope === 'tree' && c.key === key);
    const base = pL[key] || { items: [], subfolders: [] };
    let tree;
    if (org) {
      const final = new Set([...treeNames(base), ...adds].filter(n => !removes.has(n)));
      tree = restrictTree(pM[key], final);
      for (const n of treeNames(base)) if (final.has(n) && !treeNames(tree).has(n)) placeName(tree, base, n);
    } else {
      tree = clone(base);
      pruneTree(tree, n => !removes.has(n));
    }
    for (const n of adds) placeName(tree, pM[key], n);
    if (pL[key] || tree.items.length || tree.subfolders.length) p[key] = tree;
  }
  return p;
}
// ======================================================================
// Human-readable descriptions
// ======================================================================
const OPS = ['=', '≠', '<', '≤', '>', '≥'];
function ace(a, full = false) {
  const cut = (x, n) => short(x, full ? 5000 : n);
  const p = a.parameters;
  if (a.callFunction) return `Call ${a.callFunction}(${(Array.isArray(p) ? p : []).map(x => cut(x, 40)).join(', ')})`;
  const who = a.behaviorType ? `${a.objectClass}.${a.behaviorType}` : a.objectClass;
  if (p && !Array.isArray(p)) {
    if (a.id === 'compare-two-values') return `${cut(p['first-value'], 60)} ${OPS[p.comparison] ?? '?'} ${cut(p['second-value'], 60)}`;
    if (a.id === 'set-eventvar-value') return `Set ${p.variable} to ${cut(p.value, 70)}`;
    if (a.id === 'add-to-eventvar') return `Add ${cut(p.value, 50)} to ${p.variable}`;
    if (a.id === 'subtract-from-eventvar') return `Subtract ${cut(p.value, 50)} from ${p.variable}`;
    if (a.id === 'compare-eventvar') return `${p.variable} ${OPS[p.comparison] ?? '?'} ${cut(p.value, 60)}`;
  }
  const args = p && !Array.isArray(p) ? Object.values(p).map(x => cut(x, 40)).join(', ') : '';
  return `${who}: ${humanize(a.id)}${args ? ` (${args})` : ''}`;
}
function eventTitle(e) {
  switch (e.eventType) {
    case 'comment': return `Comment “${short(e.text, 70)}”`;
    case 'variable': return `${e.isConstant ? 'Constant' : e.isStatic ? 'Static variable' : 'Variable'} ${e.name} = ${short(e.initialValue, 40)}`;
    case 'function-block': return `Function ${e.functionName}(${(e.functionParameters || []).map(x => x.name).join(', ')})`;
    case 'group': return `Group “${e.title}”`;
    case 'include': return `Include sheet ${e.includeSheet}`;
    case 'script': return 'Script block';
    case 'block': {
      const c = (e.conditions || []).map(ace);
      return c.length ? `Event: ${short(c.join(' and '), 110)}` : 'Event (no conditions)';
    }
    default: return humanize(e.eventType);
  }
}
function describe(n, prop) {
  if (!isObj(n)) return short(n, 60);
  if (prop === 'conditions') return `Condition · ${ace(n)}`;
  if (prop === 'actions') return `Action · ${ace(n)}`;
  if (n.eventType) return eventTitle(n);
  if (prop === 'layers' || prop === 'subLayers') return `Layer “${n.name}”`;
  if (prop === 'instances' || prop === 'nonworld-instances') return `${n.type} instance (uid ${n.uid})`;
  if (prop === 'instanceVariables') return `Instance variable ${n.name}`;
  if (prop === 'behaviorTypes') return `Behavior ${n.name}${n.behaviorId && n.behaviorId !== n.name ? ` (${n.behaviorId})` : ''}`;
  if (prop === 'animations') return `Animation “${n.name}”`;
  if (prop === 'nodes') return `Node ${n.name || n.title || ''}`.trim();
  return n.name || n.title || n.id || n.type || `Item #${n.sid ?? n.uid ?? ''}`;
}

const AREA = { eventSheets: ['Event sheet', '📜'], layouts: ['Layout', '🗺️'], objectTypes: ['Object type', '🧩'], families: ['Family', '👪'], timelines: ['Timeline', '⏱️'], flowcharts: ['Flowchart', '🔀'], icons: ['Icon', '🖼️'] };
const areaOf = path => (path === 'project.c3proj' ? ['Project', '⚙️'] : AREA[path.split('/')[0]] || ['File', '📄']);
const fileOrder = path => {
  if (path === 'project.c3proj') return 0;
  const i = ['eventSheets', 'layouts', 'objectTypes', 'families', 'timelines', 'flowcharts'].indexOf(path.split('/')[0]);
  return i < 0 ? 9 : i + 1;
};
const isJsonPath = p => /\.(json|c3proj)$/i.test(p);
const isTextPath = p => /\.(md|txt|js|ts|mjs|css|html|csv|xml|svg)$/i.test(p);
const isImagePath = p => /\.(png|jpe?g|webp|gif)$/i.test(p);
// ======================================================================
// Comparing a MODIFIED project with its LIVE project
// ======================================================================
function parseJson(bytes) { try { return JSON.parse(utf8.decode(bytes)); } catch { return undefined; } }

function compareProjects(Lfiles, Mfiles) {
  const changes = [];
  const push = file => c => {
    c.file = file;
    c.id = `${file}|${c.scope}|${c.kind}|${c.key}`;
    changes.push(c);
  };
  const parsedL = new Map(), parsedM = new Map();
  const json = (files, cache, path) => { if (!cache.has(path)) cache.set(path, isJsonPath(path) ? parseJson(files.get(path)) : undefined); return cache.get(path); };

  const paths = [...new Set([...Lfiles.keys(), ...Mfiles.keys()])].sort();
  for (const path of paths) {
    const inL = Lfiles.has(path), inM = Mfiles.has(path);
    const [area] = areaOf(path);
    if (path === 'project.c3proj') {
      const pL = json(Lfiles, parsedL, path), pM = json(Mfiles, parsedM, path);
      if (pL && pM) diffProject(pL, pM, push(path));
      continue;
    }
    const tree = DIR_TREE[path.split('/')[0]];
    if (inL && inM) {
      if (bytesEqual(Lfiles.get(path), Mfiles.get(path))) continue;
      const L = json(Lfiles, parsedL, path), M = json(Mfiles, parsedM, path);
      if (isObj(L) && isObj(M)) diffJsonFile(L, M, { file: path, area, push: push(path) });
      else push(path)({ kind: 'changed', scope: 'file', key: path, title: `${area} file ${path.split('/').pop()}`, crumbs: [] });
    } else {
      const bytes = (inM ? Mfiles : Lfiles).get(path);
      const j = json(inM ? Mfiles : Lfiles, inM ? parsedM : parsedL, path);
      const itemName = tree && isObj(j) ? j.name : undefined;
      push(path)({
        kind: inM ? 'added' : 'removed', scope: 'file', key: path, tree: itemName ? tree : undefined, itemName,
        title: itemName ? `${area} “${itemName}”` : `File ${path.split('/').pop()}`, crumbs: [], size: bytes.length,
      });
    }
  }
  return { changes, parsedL, parsedM };
}

// ---------- what each change needs ----------
// Names a change's MODIFIED content refers to: objects, plugins, functions, sheets and identifiers.
function collectRefs(v, out) {
  (function walk(x, prop) {
    if (Array.isArray(x)) { x.forEach(y => walk(y, prop)); return; }
    if (isObj(x)) {
      if (x.objectClass) out.types.add(x.objectClass);
      if (x.uid !== undefined && typeof x.type === 'string') out.types.add(x.type);
      if (x['plugin-id']) out.addons.add(x['plugin-id']);
      if (x.behaviorId) out.addons.add(x.behaviorId);
      if (x.callFunction) out.funcs.add(x.callFunction);
      if (x.includeSheet) out.sheets.add(x.includeSheet);
      if (typeof x.eventSheet === 'string') out.sheets.add(x.eventSheet);
      if (Array.isArray(x.members)) x.members.forEach(m => typeof m === 'string' && out.types.add(m));
      for (const [k, y] of Object.entries(x)) walk(y, k);
      return;
    }
    if (typeof x === 'string' && x.length < 5000) for (const t of x.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []) out.words.add(t);
  })(v);
  return out;
}
const contentOf = (c, cmp) => (c.scope === 'file' ? cmp.parsedM.get(c.file) : c.scope === 'node' && c.kind === 'changed' ? c.ownM : c.mNode);

function linkDependencies(changes, cmp) {
  const prov = { types: new Map(), addons: new Map(), funcs: new Map(), sheets: new Map(), vars: new Map() };
  const provideFrom = (c, v) => (function walk(x) {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!isObj(x)) return;
    if (x.eventType === 'function-block' && x.functionName) prov.funcs.set(x.functionName, c);
    if (x.eventType === 'variable' && x.name) prov.vars.set(x.name, c);
    Object.values(x).forEach(walk);
  })(v);
  for (const c of changes) {
    c.deps = new Set(); c.dependents = new Set(); c.warnings = [];
    if (c.kind !== 'added') continue;
    if (c.scope === 'addon') prov.addons.set(c.mNode.id, c);
    if (c.scope === 'file') {
      if (c.tree === 'objectTypes' || c.tree === 'families') prov.types.set(c.itemName, c);
      if (c.tree === 'eventSheets') prov.sheets.set(c.itemName, c);
    }
    const v = contentOf(c, cmp);
    if (c.file.startsWith('eventSheets/') && v) provideFrom(c, v);
  }
  for (const c of changes) {
    if (c.kind === 'removed') continue;
    const v = contentOf(c, cmp);
    if (v === undefined) continue;
    const r = collectRefs(v, { types: new Set(), addons: new Set(), funcs: new Set(), sheets: new Set(), words: new Set() });
    const add = d => { if (d && d !== c) c.deps.add(d.id); };
    r.types.forEach(n => add(prov.types.get(n)));
    r.addons.forEach(n => add(prov.addons.get(n)));
    r.funcs.forEach(n => add(prov.funcs.get(n)));
    r.sheets.forEach(n => add(prov.sheets.get(n)));
    r.words.forEach(n => { add(prov.vars.get(n)); add(prov.funcs.get(n)); });
  }
  const byId = new Map(changes.map(c => [c.id, c]));
  for (const c of changes) for (const d of c.deps) byId.get(d).dependents.add(c.id);

  // An item edited in MODIFIED sometimes gets a new id from Construct, so it shows up as “removed” + “added”
  // at the same spot. Pair them up so they're ticked together (ticking only one would leave both, or neither).
  const sig = n => (isObj(n) ? (n.objectClass !== undefined ? `${n.objectClass}.${n.id}` : n.eventType || (n.uid !== undefined ? `inst:${n.type}` : n.name || '')) : typeof n);
  const slots = new Map();
  for (const c of changes) {
    if (c.scope !== 'node' || !c.anchor || (c.kind !== 'added' && c.kind !== 'removed')) continue;
    const k = `${c.file}|${c.parentKey}|${c.prop}|${c.anchor}|${sig(c.kind === 'added' ? c.mNode : c.lNode)}`;
    if (!slots.has(k)) slots.set(k, { added: [], removed: [] });
    slots.get(k)[c.kind].push(c);
  }
  for (const { added, removed } of slots.values()) {
    for (let i = 0; i < Math.min(added.length, removed.length); i++) { added[i].twin = removed[i].id; removed[i].twin = added[i].id; }
  }

  // Removing an object type / family needs the changes that take its uses out of LIVE
  // (its instances, the events that use it …); if LIVE still uses it elsewhere, warn.
  const refsIn = v => collectRefs(v, { types: new Set(), addons: new Set(), funcs: new Set(), sheets: new Set(), words: new Set() }).types;
  const removedTypes = changes.filter(c => c.kind === 'removed' && c.scope === 'file' && (c.tree === 'objectTypes' || c.tree === 'families'));
  if (removedTypes.length) {
    const liveSide = c => (c.scope === 'file' ? cmp.parsedL.get(c.file) : c.scope === 'node' && c.kind === 'changed' ? c.ownL : c.lNode);
    const typeRefs = new Map(changes.map(c => {
      if (c.kind === 'added' || c.kind === 'moved') return [c, null];
      const l = liveSide(c);
      if (l === undefined) return [c, null];
      const m = c.kind === 'removed' ? new Set() : refsIn(contentOf(c, cmp));
      return [c, [...refsIn(l)].filter(t => !m.has(t))];   // types this change takes out of LIVE
    }));
    for (const c of removedTypes) {
      for (const [o, gone] of typeRefs) if (o !== c && gone && gone.includes(c.itemName)) { c.deps.add(o.id); o.dependents.add(c.id); }
      const covered = new Set([...c.deps].map(id => byId.get(id)).filter(o => o.scope === 'file').map(o => o.file));
      const filesWithRemovals = new Set([...c.deps].map(id => byId.get(id).file));
      let uses = 0;
      for (const [path, j] of cmp.allL()) {
        if (path === c.file || covered.has(path) || !isObj(j)) continue;
        if (!refsIn(j).has(c.itemName)) continue;
        // still used here unless MODIFIED's version of the file no longer uses it (then the ticked changes remove it)
        const m = cmp.parsedM.get(path);
        if (filesWithRemovals.has(path) && isObj(m) && !refsIn(m).has(c.itemName)) continue;
        uses++;
      }
      if (uses) c.warnings.push(`Still used in ${uses} LIVE file${uses === 1 ? '' : 's'}`);
    }
  }
}
// ======================================================================
// Building the merged LIVE files, and checking them before anything is written
// ======================================================================
function buildMerge(pair, picked) {
  const { Lfiles, Mfiles, cmp } = pair;
  const objs = new Map();           // path → merged JSON object
  const out = new Map();            // path → Uint8Array, or null to delete
  const fresh = [];                 // items copied in from MODIFIED
  const byFile = new Map();
  for (const c of picked) { if (!byFile.has(c.file)) byFile.set(c.file, []); byFile.get(c.file).push(c); }
  const fileChanges = picked.filter(c => c.scope === 'file');

  for (const [path, list] of byFile) {
    if (path === 'project.c3proj') continue;
    const fileLevel = list.find(c => c.scope === 'file');
    if (fileLevel) {
      const j = cmp.parsedM.get(path);
      if (fileLevel.kind === 'removed') out.set(path, null);
      else if (fileLevel.kind === 'added' && isObj(j)) { const o = clone(j); objs.set(path, o); fresh.push(o); }
      else out.set(path, Mfiles.get(path));
      continue;
    }
    const L = clone(cmp.parsedL.get(path));
    const dup = dupIds(cmp.parsedL.get(path), cmp.parsedM.get(path));
    try { applyNodeChanges(L, list, dup, fresh); }
    catch (e) { throw new Error(`${path}: ${e.message}`); }
    objs.set(path, L);
  }
  const projectPicked = byFile.get('project.c3proj') || [];
  if (projectPicked.length || fileChanges.some(c => c.tree)) {
    objs.set('project.c3proj', buildProject(cmp.parsedL.get('project.c3proj'), cmp.parsedM.get('project.c3proj'), projectPicked, fileChanges));
  }

  const renumbered = giveFreshIds(cmp, objs, out, fresh);
  for (const [path, o] of objs) {
    const text = c3json(o);
    const orig = Mfiles.get(path) && !Lfiles.has(path) ? Mfiles.get(path) : null;
    out.set(path, orig && utf8.decode(orig) === text ? orig : toUtf8.encode(text));
  }
  for (const [path, bytes] of [...out]) if (bytes && Lfiles.has(path) && bytesEqual(bytes, Lfiles.get(path))) out.delete(path);
  return { out, renumbered };
}

// Items copied from MODIFIED keep their ids unless LIVE already uses one of them (e.g. instance uids,
// which count up in both projects) — those get a new id, like Construct does when you paste.
function giveFreshIds(cmp, objs, out, fresh) {
  const freshObjs = new Set();
  const each = (v, fn) => { if (Array.isArray(v)) v.forEach(x => each(x, fn)); else if (isObj(v)) { fn(v); Object.values(v).forEach(x => each(x, fn)); } };
  fresh.forEach(n => each(n, o => freshObjs.add(o)));
  const sids = new Set(), uids = new Set();
  const finals = [...objs.values()];
  for (const [path, j] of cmp.parsedL) if (!objs.has(path) && !out.has(path) && isObj(j)) finals.push(j);
  for (const j of finals) each(j, o => { if (freshObjs.has(o)) return; if (o.sid !== undefined) sids.add(o.sid); if (o.uid !== undefined) uids.add(o.uid); });
  let maxUid = Math.max(-1, ...[...uids].filter(Number.isInteger));
  const newSid = () => { let x; do { x = Math.floor(Math.random() * 9e14) + 1e14; } while (sids.has(x)); return x; };
  let n = 0;
  for (const j of finals) each(j, o => {
    if (!freshObjs.has(o)) return;
    if (o.sid !== undefined) { if (sids.has(o.sid)) { o.sid = newSid(); n++; } sids.add(o.sid); }
    if (o.uid !== undefined && Number.isInteger(o.uid)) { if (uids.has(o.uid)) { o.uid = ++maxUid; n++; } uids.add(o.uid); maxUid = Math.max(maxUid, o.uid); }
  });
  return n;
}

// Problems a merge would introduce (ones LIVE already had are ignored).
function projectProblems(files) {
  const problems = new Set();
  const json = new Map();
  for (const [path, bytes] of files) if (isJsonPath(path)) json.set(path, parseJson(bytes));
  const proj = json.get('project.c3proj');
  if (!isObj(proj)) return problems;
  const known = new Set([...treeNames(proj.objectTypes), ...treeNames(proj.families)]);
  const counts = new Map(), where = new Map();
  const bump = (id, path) => { counts.set(id, (counts.get(id) || 0) + 1); if (!where.has(id)) where.set(id, new Set()); where.get(id).add(path); };
  for (const [path, j] of json) {
    if (j === undefined) { problems.add(`${path} is not valid JSON`); continue; }
    (function walk(v) {
      if (Array.isArray(v)) return v.forEach(walk);
      if (!isObj(v)) return;
      if (v.sid !== undefined) bump(`sid ${v.sid}`, path);
      if (v.uid !== undefined) bump(`uid ${v.uid}`, path);
      if (path.startsWith('eventSheets/') && v.objectClass && v.objectClass !== 'System' && !known.has(v.objectClass)) problems.add(`${path} uses “${v.objectClass}”, which wouldn't exist in LIVE — tick the change that adds it, or untick the one that removes it`);
      if (path.startsWith('layouts/') && v.uid !== undefined && typeof v.type === 'string' && !known.has(v.type)) problems.add(`${path} has an instance of “${v.type}”, which wouldn't exist in LIVE — tick the change that adds it, or untick the one that removes it`);
      Object.values(v).forEach(walk);
    })(j);
  }
  for (const [id, n] of counts) if (n > 1) problems.add(`${id} would be used ${n} times (${[...where.get(id)].join(', ')}) — tick the matching change in the other place too`);
  for (const key of TREE_KEYS) {
    const dir = Object.keys(DIR_TREE).find(d => DIR_TREE[d] === key);
    if (!dir) continue;
    const listed = treeNames(proj[key]);
    const onDisk = new Set([...json].filter(([p, j]) => p.startsWith(dir + '/') && isObj(j)).map(([, j]) => j.name));
    for (const n of onDisk) if (!listed.has(n)) problems.add(`${TREE_LABEL[key]}: “${n}” has a file but isn't listed in the project`);
    for (const n of listed) if (!onDisk.has(n)) problems.add(`${TREE_LABEL[key]}: “${n}” is listed in the project but has no file`);
  }
  return problems;
}
function newProblems(pair, out) {
  const after = new Map(pair.Lfiles);
  for (const [path, bytes] of out) bytes ? after.set(path, bytes) : after.delete(path);
  const before = projectProblems(pair.Lfiles);
  return [...projectProblems(after)].filter(p => !before.has(p));
}

// ---------- one MODIFIED / LIVE pair (C3 Merge's comparePair, unchanged apart from taking the pair) ----------
async function comparePair(pair, selection) {
  pair.Lfiles = await readProject(pair.live.handle);
  pair.Mfiles = await readProject(pair.mod.handle);
  const cmp = compareProjects(pair.Lfiles, pair.Mfiles);
  cmp.allL = () => [...pair.Lfiles.keys()].filter(isJsonPath).map(p => [p, cmp.parsedL.has(p) ? cmp.parsedL.get(p) : (cmp.parsedL.set(p, parseJson(pair.Lfiles.get(p))), cmp.parsedL.get(p))]);
  for (const p of pair.Lfiles.keys()) if (isJsonPath(p) && !cmp.parsedL.has(p)) cmp.parsedL.set(p, parseJson(pair.Lfiles.get(p)));
  for (const p of pair.Mfiles.keys()) if (isJsonPath(p) && !cmp.parsedM.has(p)) cmp.parsedM.set(p, parseJson(pair.Mfiles.get(p)));
  linkDependencies(cmp.changes, cmp);
  pair.cmp = cmp;
  const sorted = cmp.changes.sort((a, b) => fileOrder(a.file) - fileOrder(b.file) || a.file.localeCompare(b.file));
  const twinOf = new Map(sorted.filter(c => c.twin && c.kind === 'removed').map(c => [c.twin, c]));
  pair.changes = sorted.flatMap(c => (c.twin && c.kind === 'removed' ? [] : twinOf.has(c.id) ? [c, twinOf.get(c.id)] : [c]));   // show each replaced item right under its replacement
  pair.byId = new Map(pair.changes.map(c => [c.id, c]));
  if (selection) { const sel = selection.get(pair.key) || new Set(); selection.set(pair.key, new Set([...sel].filter(id => pair.byId.has(id)))); }   // keep ticks that still apply
}
// a node without its child events (those are separate changes), conditions/actions kept for context
const shallow = (n, keyed) => (isObj(n) ? Object.fromEntries(Object.entries(n).filter(([k]) => !keyed.includes(k) || k === 'conditions' || k === 'actions')) : n);
const elideData = v => JSON.stringify(v, (k, x) => (typeof x === 'string' && x.startsWith('data:') && x.length > 120 ? `${x.slice(0, 40)}… (${x.length} chars)` : x), 2);
// Line diff (LCS after trimming the common start and end), shown with 3 lines of context.
function lineDiff(a, b) {
  let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++;
  let e = 0; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e);
  const mid = [];
  if (A.length * B.length > 4e6) { A.forEach(x => mid.push(['-', x])); B.forEach(x => mid.push(['+', x])); }
  else {
    const n = A.length, m = B.length, dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    let i = 0, j = 0;
    while (i < n && j < m) { if (A[i] === B[j]) { mid.push([' ', A[i]]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) mid.push(['-', A[i++]]); else mid.push(['+', B[j++]]); }
    while (i < n) mid.push(['-', A[i++]]);
    while (j < m) mid.push(['+', B[j++]]);
  }
  return [...a.slice(0, s).map(x => [' ', x]), ...mid, ...a.slice(a.length - e).map(x => [' ', x])];
}

// ---------- unpacking .c3p files (C3 Unpacker) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// C3 writes Windows-style paths ("objectTypes\Button.json"). Returns a clean "a/b/c" path,
// "" for directory entries, or null when the path would escape the target folder.
function cleanZipPath(raw) {
  const segs = raw.replace(/\\/g, '/').split('/').filter(s => s !== '' && s !== '.');
  if (segs.some(s => s === '..' || s.includes(':'))) return null;
  return /[\\/]$/.test(raw) ? '' : segs.join('/');
}

async function inflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// Reads the whole archive into memory and verifies every file's checksum,
// so nothing is deleted from LIVE unless the .c3p is fully readable.
async function readC3p(arrayBuffer) {
  const buf = new Uint8Array(arrayBuffer);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xFFFF); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a valid .c3p (zip) file');
  let count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  if (count === 0xFFFF || p === 0xFFFFFFFF) {
    // ZIP64 (Construct 3 always writes this): the real values live in the ZIP64 end record
    const loc = eocd - 20;
    if (loc < 0 || dv.getUint32(loc, true) !== 0x07064b50) throw new Error('corrupt archive (ZIP64 locator)');
    const z = Number(dv.getBigUint64(loc + 8, true));
    if (dv.getUint32(z, true) !== 0x06064b50) throw new Error('corrupt archive (ZIP64 end record)');
    count = Number(dv.getBigUint64(z + 32, true));
    p = Number(dv.getBigUint64(z + 48, true));
  }

  const utf8 = new TextDecoder();
  const files = [];
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('corrupt archive (central directory)');
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const crc = dv.getUint32(p + 16, true);
    let csize = dv.getUint32(p + 20, true);
    let usize = dv.getUint32(p + 24, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    let local = dv.getUint32(p + 42, true);
    const raw = utf8.decode(buf.subarray(p + 46, p + 46 + nlen));
    // ZIP64 extra field: holds (in this order) only the sizes/offset that were 0xFFFFFFFF above
    for (let x = p + 46 + nlen, end = x + xlen; x + 4 <= end;) {
      const id = dv.getUint16(x, true), len = dv.getUint16(x + 2, true);
      if (id === 0x0001) {
        let q = x + 4;
        if (usize === 0xFFFFFFFF) { usize = Number(dv.getBigUint64(q, true)); q += 8; }
        if (csize === 0xFFFFFFFF) { csize = Number(dv.getBigUint64(q, true)); q += 8; }
        if (local === 0xFFFFFFFF) { local = Number(dv.getBigUint64(q, true)); }
      }
      x += 4 + len;
    }
    p += 46 + nlen + xlen + clen;

    const path = cleanZipPath(raw);
    if (path === null) throw new Error(`unsafe path in archive: ${raw}`);
    if (path === '') continue;
    if (flags & 1) throw new Error(`encrypted entry: ${path}`);
    if (dv.getUint32(local, true) !== 0x04034b50) throw new Error(`corrupt archive (entry ${path})`);
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const comp = buf.subarray(start, start + csize);

    let data;
    if (method === 0) data = comp.slice();
    else if (method === 8) data = await inflateRaw(comp);
    else throw new Error(`unsupported compression (method ${method}) for ${path}`);
    if (data.length !== usize || crc32(data) !== crc) throw new Error(`checksum mismatch for ${path}`);
    files.push({ path, data });
  }
  return files;
}
// ---------- unpacking ----------
async function resolveNewFolder(root, text) {
  const segs = text.replace(/\\/g, '/').split('/').map(s => s.trim()).filter(Boolean);
  if (!segs.length || segs.some(s => s === '.' || s === '..' || s.includes(':'))) throw new Error(`invalid folder path "${text}"`);
  let dir = root;
  for (const s of segs) dir = await dir.getDirectoryHandle(s, { create: true });
  return dir;
}

async function clearProjectFolder(dir) {
  const names = [];
  for await (const [name] of dir.entries()) if (!name.startsWith('.')) names.push(name);
  for (const name of names) await dir.removeEntry(name, { recursive: true });
  return names.length;
}

async function writeFiles(root, files) {
  const dirs = new Map([['', root]]);
  for (const { path, data } of files) {
    const segs = path.split('/');
    const fileName = segs.pop();
    let key = '', dir = root;
    for (const s of segs) {
      key += s + '/';
      if (!dirs.has(key)) dirs.set(key, await dir.getDirectoryHandle(s, { create: true }));
      dir = dirs.get(key);
    }
    const fh = await dir.getFileHandle(fileName, { create: true });
    const w = await fh.createWritable();
    await w.write(data);
    await w.close();
  }
}

// MODIFIED copies carry their folder name as the project name inside project.c3proj.
function setProjectName(data, newName) {
  const text = new TextDecoder().decode(data);
  let current;
  try { current = JSON.parse(text).name; } catch { return null; }
  if (current === newName) return data;
  const out = text.replace(/("name"\s*:\s*)"(?:[^"\\]|\\.)*"/, `$1${JSON.stringify(newName)}`);
  try { if (JSON.parse(out).name !== newName) return null; } catch { return null; }
  return new TextEncoder().encode(out);
}

// ---------- Google Drive (C3 Unpacker): signs in as the service account the folder is shared with ----------
const DEFAULT_DRIVE_FOLDER = 'https://drive.google.com/drive/folders/1XpbQFPhPRJnICMoArUzzQHxOMBkMaJ3-';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
let driveToken = null, driveTokenExpiry = 0;
function b64url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function readServiceAccountKey(handle) {
  let key;
  try { key = JSON.parse(await (await handle.getFile()).text()); }
  catch { throw new Error(`"${handle.name}" could not be read as a key file.`); }
  if (key.type !== 'service_account' || !key.client_email || !key.private_key) {
    throw new Error(`"${handle.name}" is not a Google service-account key file.`);
  }
  return key;
}
// Exchanges a signed JWT for an access token (valid for an hour, reused until then).
async function getDriveToken(keyHandle) {
  if (driveToken && Date.now() < driveTokenExpiry - 60000) return driveToken;
  const key = await readServiceAccountKey(keyHandle);
  const now = Math.floor(Date.now() / 1000);
  const enc = obj => b64url(new TextEncoder().encode(JSON.stringify(obj)));
  const unsigned = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({
    iss: key.client_email, scope: DRIVE_SCOPE, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  })}`;
  const der = Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')), c => c.charCodeAt(0));
  const signer = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signer, new TextEncoder().encode(unsigned)));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${b64url(sig)}` }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const why = j.error_description || j.error || `error ${r.status}`;
    throw new Error(`Google refused the key: ${why}${/jwt|time|iat|exp/i.test(why) ? ' (check this computer\'s clock)' : ''}`);
  }
  driveToken = j.access_token;
  driveTokenExpiry = Date.now() + j.expires_in * 1000;
  return driveToken;
}

async function driveFetch(url) {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${driveToken}` } });
  if (r.ok) return r;
  let detail = '';
  try { detail = (await r.json()).error.message; } catch { /* not JSON */ }
  if (r.status === 401) driveToken = null;   // expired: next click signs in again
  throw new Error(`Google Drive error ${r.status}${detail ? `: ${detail}` : ''}`);
}

function parseDriveFolderId(text) {
  const t = text.trim();
  const m = t.match(/\/folders\/([\w-]+)/) || t.match(/[?&]id=([\w-]+)/);
  return m ? m[1] : (/^[\w-]{10,}$/.test(t) ? t : null);
}

// .c3p files directly inside the Drive folder (subfolders are ignored, like the local projects folder).
async function listDriveC3p(folderId) {
  const out = [];
  let pageToken = '';
  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'nextPageToken, files(id, name, mimeType, size, sha256Checksum)',
      pageSize: '1000', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true',
    });
    if (pageToken) params.set('pageToken', pageToken);
    const page = await (await driveFetch(`https://www.googleapis.com/drive/v3/files?${params}`)).json();
    for (const f of page.files) if (/\.c3p$/i.test(f.name) && !/[\\/:]/.test(f.name)) out.push(f);
    pageToken = page.nextPageToken;
  } while (pageToken);
  return out;
}

async function localSha256(dir, name) {
  try {
    const file = await (await dir.getFileHandle(name)).getFile();
    const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch { return null; }   // not there yet
}

return {
  isObj, clone, short, humanize, utf8, toUtf8, c3json,
  readProject, writeFile, deleteFile, findProjects, ignoredPath,
  compareProjects, linkDependencies, comparePair, buildMerge, newProblems, projectProblems,
  describe, ace, eventTitle, areaOf, fileOrder, isJsonPath, isTextPath, isImagePath, treeEntries, TREE_LABEL,
  shallow, elideData, lineDiff,
  readC3p, resolveNewFolder, clearProjectFolder, writeFiles, setProjectName,
  DEFAULT_DRIVE_FOLDER, readServiceAccountKey, getDriveToken, driveFetch, parseDriveFolderId, listDriveC3p, localSha256,
  resetDrive: () => { driveToken = null; driveTokenExpiry = 0; },
};
})();
