// C3 Template Board — background service worker.
//
// Source of truth = the Construct 3 tabs that are open right now. Every sync:
//   1. read each editor.construct.net tab's title -> project name -> board template
//   2. free template + project just opened      -> claim it for me (auto claim)
//      someone else holds it                    -> in-page popup "X is working on this"
//   3. my auto claims (from this browser) with no open tab -> release them
// Sync runs on tab changes, on popup actions and every 30 seconds (alarm), which also
// polls the activity feed for "someone started working" notifications (desktop + in Construct 3).
import * as B from './lib.js';
import { CONFIG } from './config.js';

const C3_MATCH = 'https://editor.construct.net/*';
const isC3 = u => typeof u === 'string' && u.startsWith('https://editor.construct.net/');
const DEFAULTS = { autoClaim: true, notifyStarts: true, notifyInPage: true };

/* ---------- storage ---------- */
async function getLocal() {
  const d = await chrome.storage.local.get(['me', 'settings', 'links', 'deviceId', 'lastActivityKey', 'lastPrune']);
  if (!d.deviceId) { d.deviceId = B.newId(); await chrome.storage.local.set({ deviceId: d.deviceId }); }
  return { me: d.me || null, settings: { ...DEFAULTS, ...(d.settings || {}) }, links: d.links || {},
           deviceId: d.deviceId, lastActivityKey: d.lastActivityKey || null, lastPrune: d.lastPrune || 0 };
}
// per-tab state lives in session storage (cleared when Chrome quits):
// { [tabId]: { project, tid, state: 'none'|'unknown'|'mine'|'blocked'|'released'|'free', holder } }
const getTabs = async () => (await chrome.storage.session.get('tabs')).tabs || {};
const setTabs = tabs => chrome.storage.session.set({ tabs });

/* ---------- serialized sync ---------- */
let chain = Promise.resolve();
function sync(opts = {}) {
  chain = chain.then(() => doSync(opts))
    .then(() => chrome.storage.session.set({ lastError: null, lastSync: Date.now() }))
    .catch(e => { console.warn('[C3 Board] sync failed:', e); return chrome.storage.session.set({ lastError: String(e.message || e) }); });
  return chain;
}

async function doSync({ poll = false, force = false, claimTab = null, claimTid = null, releaseTid = null } = {}) {
  const L = await getLocal();
  const prevTabs = await getTabs();
  const { hasAuto = false } = await chrome.storage.session.get('hasAuto');
  const open = (await chrome.tabs.query({ url: C3_MATCH })).map(t => ({ id: t.id, project: B.parseProject(t.title) }));

  const needBoard = force || claimTab != null || claimTid != null || releaseTid != null || hasAuto ||
    open.some(t => t.project) || Object.keys(prevTabs).length > 0;
  if (!needBoard) { if (poll && L.me) await pollActivity(L); return; }

  const [templates, users] = (await Promise.all([B.get('templates'), B.get('users')])).map(x => x || {});
  if (L.me && !users[L.me]) { await chrome.storage.local.remove('me'); L.me = null; }   // removed from the board
  const meUser = users[L.me] || null;
  const log = (type, tid, target, via) => B.patch(B.logEntry(type, L.me, meUser, templates[tid]?.name, target ? users[target]?.name : null, via));

  // Popup "Claim" on any template: a normal claim, like clicking it on the web board
  // (not tied to a tab, so it stays until you press Done here or on the board).
  if (claimTid && L.me && templates[claimTid]?.name) {
    const r = await B.transact(`templates/${claimTid}/claim`, cur => (cur ? undefined : { by: L.me, at: Date.now() }));
    if (r.committed) { templates[claimTid].claim = r.value; await log('claim', claimTid, null, 'popup'); }
    else templates[claimTid].claim = r.value;
  }

  // Popup "Done": release now and don't auto-claim it again while the tab stays open.
  if (releaseTid && L.me) {
    const r = await B.transact(`templates/${releaseTid}/claim`, cur => (cur && cur.by === L.me) ? null : undefined);
    if (r.committed) { templates[releaseTid].claim = null; await log('release', releaseTid); }
    for (const s of Object.values(prevTabs)) if (s.tid === releaseTid) s.state = 'released';
  }

  const tabs = {};
  for (const t of open) {
    const prev = prevTabs[t.id];
    const st = { project: t.project, tid: null, state: 'none', holder: null };
    tabs[t.id] = st;
    if (!t.project) continue;
    st.tid = B.matchTemplate(t.project, templates, L.links);
    if (!st.tid) { st.state = 'unknown'; continue; }

    const sameAsBefore = prev && prev.project === t.project && prev.tid === st.tid;
    const prevState = sameAsBefore ? prev.state : 'new';
    const tpl = templates[st.tid];
    const claim = tpl.claim;

    if (claim && claim.by !== L.me) {
      st.state = 'blocked'; st.holder = claim.by;
      if (!(prevState === 'blocked' && prev.holder === claim.by)) {
        await alertTab(t.id, { kind: 'blocked', tpl: tpl.name, holder: pickUser(users[claim.by]), at: claim.at });
      }
    } else if (claim) {
      st.state = 'mine';
    } else {
      const wantClaim = L.me && (claimTab === t.id ||
        (L.settings.autoClaim && ['new', 'blocked', 'free', 'unknown', 'none'].includes(prevState)));
      if (!wantClaim) {
        st.state = ['mine', 'released'].includes(prevState) ? 'released' : 'free';
        continue;
      }
      const r = await B.transact(`templates/${st.tid}/claim`, cur =>
        (cur && cur.by !== L.me) ? undefined : (cur || { by: L.me, at: Date.now(), auto: true, device: L.deviceId }));
      if (r.committed) {
        st.state = 'mine'; tpl.claim = r.value;
        await log('claim', st.tid);
        await alertTab(t.id, { kind: prevState === 'blocked' ? 'nowfree' : 'claimed', tpl: tpl.name, color: meUser?.color });
        if (prevState === 'blocked') notify(`${tpl.name} is free now`, `You're on it. It's marked on the board.`);
      } else {
        st.state = 'blocked'; st.holder = r.value?.by;
        await alertTab(t.id, { kind: 'blocked', tpl: tpl.name, holder: pickUser(users[r.value?.by]), at: r.value?.at });
      }
    }
  }

  // Release my auto claims (from this browser) whose project is no longer open here.
  let autoLeft = false;
  if (L.me) {
    const keep = new Set(Object.values(tabs).filter(s => s.state === 'mine').map(s => s.tid));
    for (const [tid, tpl] of Object.entries(templates)) {
      const c = tpl?.claim;
      if (!c || c.by !== L.me || !c.auto || c.device !== L.deviceId) continue;
      if (keep.has(tid)) { autoLeft = true; continue; }
      const r = await B.transact(`templates/${tid}/claim`, cur =>
        (cur && cur.by === L.me && cur.auto && cur.device === L.deviceId) ? null : undefined);
      if (r.committed) { tpl.claim = null; await log('release', tid); }
    }
  }

  await setTabs(tabs);
  await chrome.storage.session.set({ hasAuto: autoLeft });
  const mine = Object.values(templates).filter(t => L.me && t?.claim?.by === L.me).length;
  await chrome.action.setBadgeText({ text: !L.me ? '?' : mine ? String(mine) : '' });
  await chrome.action.setBadgeBackgroundColor({ color: meUser?.color || '#D97757' });
  if (poll && L.me) await pollActivity(L);
}

const pickUser = u => (u ? { name: u.name, color: u.color } : { name: 'Someone', color: '#9B978E' });

/* ---------- "someone started working" notifications ---------- */
async function pollActivity(L) {
  const start = L.lastActivityKey;
  if (!start) { await chrome.storage.local.set({ lastActivityKey: Date.now().toString(36) }); return; }
  const items = (await B.activitySince(start)) || {};
  const fresh = Object.entries(items).filter(([k]) => k > start).sort(([a], [b]) => (a < b ? -1 : 1));
  if (fresh.length) await chrome.storage.local.set({ lastActivityKey: fresh[fresh.length - 1][0] });

  // Claims by anyone else, made on the web board, from the popup or by opening the project in C3.
  if (fresh.length && (L.settings.notifyStarts || L.settings.notifyInPage)) {
    const myName = (await B.get(`users/${L.me}/name`)) || '';
    const starts = fresh.map(([, a]) => a).filter(a => a && a.type === 'claim' &&
      (a.by ? a.by !== L.me : a.name !== myName) && Date.now() - a.at < 15 * 60e3);
    const where = a => (a.via === 'c3' ? 'Opened it in Construct 3' : a.via === 'studio' ? 'Opened it in C3 Studio' : 'Claimed it on the board');
    if (starts.length && L.settings.notifyStarts) {
      if (starts.length > 3) notify(`${starts.length} templates were just claimed`, starts.map(a => `${a.name}: ${a.tpl}`).join('\n'));
      else starts.forEach(a => notify(`${a.name} started on ${a.tpl}`, where(a)));
    }
    if (starts.length && L.settings.notifyInPage) {
      const c3Tabs = await chrome.tabs.query({ url: C3_MATCH });
      for (const t of c3Tabs) {
        for (const a of starts.slice(-3)) {
          await alertTab(t.id, { kind: 'started', tpl: a.tpl, who: { name: a.name, color: a.color }, via: a.via || 'board' });
        }
      }
    }
  }

  // keep the shared activity feed short (the web board does the same)
  if (Date.now() - L.lastPrune > 3600e3) {
    await chrome.storage.local.set({ lastPrune: Date.now() });
    const keys = Object.keys((await B.activityKeys()) || {}).sort();
    if (keys.length > 80) {
      const ch = {};
      keys.slice(0, keys.length - 60).forEach(k => { ch[`activity/${k}`] = null; });
      await B.patch(ch);
    }
  }
}

function notify(title, message) {
  chrome.notifications.create(B.newId(), { type: 'basic', iconUrl: 'icons/icon128.png', title, message, priority: 1 });
}
chrome.notifications.onClicked.addListener(id => {
  chrome.notifications.clear(id);
  if (CONFIG.boardUrl) chrome.tabs.create({ url: CONFIG.boardUrl });
});

/* ---------- in-page popups inside the Construct 3 tab ---------- */
async function alertTab(tabId, msg) {
  msg.boardUrl = CONFIG.boardUrl;
  try { await chrome.tabs.sendMessage(tabId, msg); return; } catch { /* content script not there yet */ }
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await chrome.tabs.sendMessage(tabId, msg);
  } catch {
    if (msg.kind === 'blocked') notify(`${msg.holder?.name || 'Someone'} is working on ${msg.tpl}`, 'Check with them before you change anything.');
  }
}

/* ---------- events ---------- */
function start() {
  chrome.alarms.create('tick', { periodInMinutes: 0.5 });   // 30 s, the shortest Chrome allows
  sync({ force: true, poll: true });
}
chrome.runtime.onInstalled.addListener(start);
chrome.runtime.onStartup.addListener(start);
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'tick') sync({ poll: true }); });

chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (!('title' in info) && !('url' in info) && info.status !== 'loading') return;
  const tracked = (await getTabs())[tabId];
  if (!tracked && !isC3(tab.url)) return;
  if (tracked && isC3(tab.url) && tracked.project === B.parseProject(tab.title) && info.status !== 'loading') return; // only "*" toggled
  sync();
});
chrome.tabs.onRemoved.addListener(async tabId => { if ((await getTabs())[tabId]) sync(); });

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.me) {
    // switching user: hand back the previous person's auto claims from this browser, start fresh
    const old = changes.me.oldValue;
    chain = chain.then(async () => {
      await setTabs({});
      if (!old) return;
      const { deviceId } = await chrome.storage.local.get('deviceId');
      const templates = (await B.get('templates')) || {};
      for (const [tid, t] of Object.entries(templates)) {
        if (t?.claim?.by === old && t.claim.auto && t.claim.device === deviceId)
          await B.transact(`templates/${tid}/claim`, cur => (cur && cur.by === old && cur.device === deviceId) ? null : undefined);
      }
    }).catch(e => console.warn('[C3 Board] switch user:', e));
  }
  if (changes.me || changes.settings || changes.links) sync({ force: true });
});

chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
  const opts = msg.type === 'claim' ? { claimTab: msg.tabId }
    : msg.type === 'claimTpl' ? { claimTid: msg.tid }
    : msg.type === 'release' ? { releaseTid: msg.tid }
    : msg.type === 'sync' ? { force: true } : null;
  if (!opts) return false;
  sync(opts).then(() => respond({ ok: true }));
  return true; // async response
});
