import * as B from './lib.js';
import { CONFIG } from './config.js';

const $ = s => document.querySelector(s);
const DEFAULTS = { autoClaim: true, notifyStarts: true, notifyInPage: true };
const avatar = (u, size = '') => `<span class="av ${size}" style="--c:${B.esc(u?.color || '#9B978E')}">${B.esc(B.initials(u?.name))}</span>`;
const send = msg => chrome.runtime.sendMessage(msg).catch(() => null);

let D = {};      // everything the popup shows
let query = '';  // template search text
let flash = '';  // one-off message, e.g. someone was faster

async function load(syncFirst = true) {
  if (syncFirst) await send({ type: 'sync' });
  const [local, session, users, templates] = await Promise.all([
    chrome.storage.local.get(['me', 'settings', 'links']),
    chrome.storage.session.get(['tabs', 'lastError']),
    B.get('users').catch(e => ({ __error: e.message })),
    B.get('templates').catch(() => ({})),
  ]);
  D = { me: local.me, settings: { ...DEFAULTS, ...(local.settings || {}) }, links: local.links || {},
        tabs: session.tabs || {}, error: session.lastError || users?.__error, users: users?.__error ? {} : (users || {}), templates: templates || {} };
  render();
}

function render() {
  $('#open-board').hidden = !CONFIG.boardUrl;
  const main = $('#main');
  const err = (D.error ? `<div class="err">Can't reach the board: ${B.esc(D.error)}</div>` : '') +
    (flash ? `<div class="err">${flash}</div>` : '');
  flash = '';

  if (!D.me || !D.users[D.me]) {
    const people = Object.entries(D.users).map(([id, u]) => ({ id, ...u })).sort((a, b) => a.name.localeCompare(b.name));
    main.innerHTML = `${err}<div class="label">Who are you?</div>` + (people.length
      ? `<div class="people">${people.map(u => `<button class="person" data-me="${u.id}" style="--c:${B.esc(u.color)}">${avatar(u, 'lg')}<span>${B.esc(u.name)}</span></button>`).join('')}</div>`
      : `<div class="empty">No one is on the board yet. Ask your admin to add you.</div>`);
    $('#footer').hidden = true;
    return;
  }

  const me = D.users[D.me];
  const tabs = Object.entries(D.tabs).filter(([, s]) => s.project);
  const openC3 = Object.keys(D.tabs).length;
  const tplOptions = Object.entries(D.templates).filter(([, t]) => t?.name)
    .sort(([, a], [, b]) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map(([id, t]) => `<option value="${id}">${B.esc(t.name)}</option>`).join('');

  const card = ([tabId, s]) => {
    const t = D.templates[s.tid];
    const claim = t?.claim;
    const holder = claim ? D.users[claim.by] : null;
    if (s.state === 'unknown' || !t) return `<div class="card"><div class="proj">${B.esc(s.project)}</div>
      <div class="status">⚠️ <span class="grow">Not on the board under this name</span></div>
      <select data-link="${B.esc(B.norm(s.project))}"><option value="">Link to a template…</option>${tplOptions}</select></div>`;
    if (s.state === 'mine' || claim?.by === D.me) return `<div class="card mine" style="--c:${B.esc(me.color)}"><div class="proj">${B.esc(t.name)}</div>
      <div class="status">${avatar(me)}<span class="grow"><b>You're on it</b>${claim ? ' · ' + B.since(claim.at) : ''}</span>
      <button class="btn" data-release="${s.tid}">Done</button></div></div>`;
    if (claim) return `<div class="card blocked" style="--c:${B.esc(holder?.color || '#9B978E')}"><div class="proj">${B.esc(t.name)}</div>
      <div class="status">${avatar(holder)}<span class="grow"><b>${B.esc(holder?.name || 'Someone')}</b> is working on it · ${B.since(claim.at)}</span></div></div>`;
    return `<div class="card"><div class="proj">${B.esc(t.name)}</div>
      <div class="status"><span class="grow">${s.state === 'released' ? 'You marked it done' : 'Free'}</span>
      <button class="btn primary" data-claim="${tabId}">${s.state === 'released' ? 'Claim again' : 'Claim'}</button></div></div>`;
  };

  const working = Object.values(D.templates).filter(t => t?.name && t.claim)
    .sort((a, b) => b.claim.at - a.claim.at);

  // every template on the board, so you can claim one without opening it in C3
  const all = Object.entries(D.templates).filter(([, t]) => t?.name)
    .sort(([, a], [, b]) => (a.group || '~').localeCompare(b.group || '~') || a.name.localeCompare(b.name, undefined, { numeric: true }));
  const freeCount = all.filter(([, t]) => !t.claim).length;
  const pickRow = ([id, t]) => {
    const c = t.claim, u = c ? D.users[c.by] : null;
    const right = !c ? `<button class="btn primary sm" data-pick="${id}">Claim</button>`
      : c.by === D.me ? `${avatar(me)}<button class="btn sm" data-release="${id}">Done</button>`
      : `<span class="holder">${avatar(u)}${B.esc(u?.name || 'Someone')}</span>`;
    const q = `${t.name} ${t.group || ''} ${c ? (u?.name || '') : 'free'}`.toLowerCase();
    return `<div class="trow${c?.by === D.me ? ' mine' : ''}" data-q="${B.esc(q)}" style="--c:${B.esc(me.color)}">
      <span class="tname"><b>${B.esc(t.name)}</b>${t.group ? `<small>${B.esc(t.group)}</small>` : ''}</span>${right}</div>`;
  };

  main.innerHTML = `${err}
    <div class="label">In Construct 3</div>
    ${tabs.length ? tabs.map(card).join('')
      : `<div class="card"><div class="empty">${openC3 ? 'Construct 3 is open, but no project yet.' : 'Open a project at editor.construct.net and it\'s claimed for you automatically.'}</div></div>`}
    <div class="label">Pick a template · ${freeCount} free</div>
    ${all.length ? `<input class="search" id="search" type="search" placeholder="Search templates or people…" value="${B.esc(query)}">
      <div class="tlist" id="tlist">${all.map(pickRow).join('')}<div class="empty" id="nomatch" hidden>No templates match.</div></div>`
      : '<div class="card"><div class="empty">No templates on the board yet.</div></div>'}
    <div class="label">Who's working · ${working.length}</div>
    <div class="list">${working.length ? working.map(t => { const u = D.users[t.claim.by];
      return `<div class="row">${avatar(u)}<span class="who">${B.esc(t.claim.by === D.me ? 'You' : u?.name || 'Someone')}</span><span class="tpl">${B.esc(t.name)}</span><span class="t">${B.since(t.claim.at)}</span></div>`; }).join('')
      : '<div class="empty">Nobody is working on a template right now.</div>'}</div>
    <div class="label">Settings</div>
    <label class="setting"><span>Claim projects I open<small>Marks the project as yours while its tab is open</small></span>
      <input type="checkbox" class="switch" data-set="autoClaim" ${D.settings.autoClaim ? 'checked' : ''}></label>
    <label class="setting"><span>Desktop notifications<small>When a teammate starts on a template, even if Chrome is in the background</small></span>
      <input type="checkbox" class="switch" data-set="notifyStarts" ${D.settings.notifyStarts ? 'checked' : ''}></label>
    <label class="setting"><span>Popups in Construct 3<small>Show the same news inside the editor</small></span>
      <input type="checkbox" class="switch" data-set="notifyInPage" ${D.settings.notifyInPage ? 'checked' : ''}></label>`;
  filterTemplates();

  $('#footer').hidden = false;
  $('#footer').innerHTML = `${avatar(me)}<span class="grow">Signed in as <b>${B.esc(me.name)}</b></span><button class="link" data-switch>Switch</button>`;
}

function filterTemplates() {
  const list = $('#tlist');
  if (!list) return;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  list.querySelectorAll('.trow').forEach(r => { r.hidden = !words.every(w => r.dataset.q.includes(w)); if (!r.hidden) shown++; });
  $('#nomatch').hidden = shown > 0;
}

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-me],[data-claim],[data-pick],[data-release],[data-switch],#open-board');
  if (!el) return;
  if (el.id === 'open-board') { chrome.tabs.create({ url: CONFIG.boardUrl }); return; }
  if (el.dataset.me) { await chrome.storage.local.set({ me: el.dataset.me }); $('#main').innerHTML = '<div class="spin"></div>'; setTimeout(() => load(), 300); return; }
  if (el.hasAttribute('data-switch')) { await chrome.storage.local.remove('me'); D.me = null; render(); return; }
  el.disabled = true;
  if (el.dataset.claim) await send({ type: 'claim', tabId: Number(el.dataset.claim) });
  if (el.dataset.release) await send({ type: 'release', tid: el.dataset.release });
  if (el.dataset.pick) {
    const tid = el.dataset.pick;
    await send({ type: 'claimTpl', tid });
    await load(false);
    const c = D.templates[tid]?.claim;
    if (c && c.by !== D.me) { flash = `Too slow! <b>${B.esc(D.users[c.by]?.name || 'Someone')}</b> just grabbed ${B.esc(D.templates[tid].name)}.`; render(); }
    return;
  }
  load(false);
});

document.addEventListener('input', e => {
  if (e.target.id === 'search') { query = e.target.value; filterTemplates(); }
});

document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.set) {
    D.settings[el.dataset.set] = el.checked;
    await chrome.storage.local.set({ settings: D.settings });
  } else if (el.dataset.link && el.value) {
    D.links[el.dataset.link] = el.value;
    await chrome.storage.local.set({ links: D.links });
    setTimeout(() => load(), 400);
  }
});

load();
