// C3 Template Board — in-page popups inside the Construct 3 editor.
// Shows "X is working on this" when you open a project someone else has, a small
// confirmation when the project is claimed for you, and "X started on Y" when a teammate
// claims something. Rendered in a shadow root so it can't clash with Construct's own styles.
(() => {
  if (window.__c3BoardAlerts) return;
  window.__c3BoardAlerts = true;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initials = n => { const p = String(n || '?').trim().split(/\s+/); return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase() || '?'; };
  const since = ts => {
    if (!ts) return '';
    const m = Math.floor(Math.max(0, Date.now() - ts) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `for ${m}m`;
    const h = Math.floor(m / 60);
    return h < 24 ? `for ${h}h ${m % 60}m` : `for ${Math.floor(h / 24)}d ${h % 24}h`;
  };

  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;inset:0 auto auto 0;width:0;height:0;z-index:2147483647;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host { all: initial; }
    .stack { position: fixed; top: 56px; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; gap: 10px; align-items: center;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .card { width: min(420px, calc(100vw - 32px)); box-sizing: border-box; background: #262522; color: #F2EFE9; border-radius: 18px; padding: 18px 18px 16px;
      box-shadow: 0 18px 50px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.06); display: flex; gap: 14px; animation: in .28s cubic-bezier(.3,1.4,.5,1);
      border-top: 4px solid var(--c, #D97757); }
    .toast { background: #262522; color: #F2EFE9; border-radius: 99px; padding: 10px 16px 10px 12px; font-size: 14px; display: flex; gap: 10px; align-items: center;
      box-shadow: 0 10px 30px rgba(0,0,0,.4), 0 0 0 1px rgba(255,255,255,.06); animation: in .28s cubic-bezier(.3,1.4,.5,1); }
    .av { flex: none; width: 42px; height: 42px; border-radius: 50%; background: var(--c, #999); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 15px; }
    .av.sm { width: 24px; height: 24px; font-size: 11px; }
    h3 { margin: 2px 0 4px; font-size: 16px; font-weight: 700; line-height: 1.3; }
    p { margin: 0; font-size: 13.5px; color: #B9B4AA; line-height: 1.45; }
    b { color: #fff; }
    .btns { display: flex; gap: 8px; margin-top: 14px; }
    button { font: inherit; font-size: 13.5px; font-weight: 650; border-radius: 10px; padding: 8px 14px; cursor: pointer; border: 0; }
    .primary { background: #D97757; color: #fff; box-shadow: 0 3px 0 #A8573B; }
    .primary:active { transform: translateY(2px); box-shadow: 0 1px 0 #A8573B; }
    .ghost { background: rgba(255,255,255,.08); color: #F2EFE9; }
    .ghost:hover { background: rgba(255,255,255,.14); }
    .out { opacity: 0; transform: translateY(-8px); transition: .2s; }
    @keyframes in { from { opacity: 0; transform: translateY(-12px) scale(.97); } }
  </style><div class="stack"></div>`;
  (document.body || document.documentElement).appendChild(host);
  const stack = root.querySelector('.stack');

  const remove = el => { el.classList.add('out'); setTimeout(() => el.remove(), 200); };

  function blocked(m) {
    stack.querySelectorAll('[data-kind=blocked]').forEach(el => el.remove());
    const el = document.createElement('div');
    el.className = 'card'; el.dataset.kind = 'blocked';
    el.style.setProperty('--c', m.holder?.color || '#9B978E');
    el.innerHTML = `<div class="av">${esc(initials(m.holder?.name))}</div>
      <div><h3>${esc(m.holder?.name || 'Someone')} is working on this</h3>
      <p><b>${esc(m.tpl)}</b> is claimed ${esc(since(m.at))}. Check with them before you change anything.</p>
      <div class="btns"><button class="primary" data-a="ok">Got it</button>${m.boardUrl ? '<button class="ghost" data-a="board">Open board</button>' : ''}</div></div>`;
    el.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'board') window.open(m.boardUrl, '_blank', 'noopener');
      if (a) remove(el);
    });
    stack.appendChild(el);
  }

  function toast(html, color, badge = '✓', ms = 4500) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="av sm" style="--c:${esc(color || '#D97757')}">${esc(badge)}</span><span>${html}</span>`;
    stack.appendChild(el);
    setTimeout(() => remove(el), ms);
  }

  chrome.runtime.onMessage.addListener(m => {
    if (m.kind === 'blocked') blocked(m);
    else if (m.kind === 'claimed') toast(`You're on <b>${esc(m.tpl)}</b>. It's marked on the board.`, m.color);
    else if (m.kind === 'started') toast(`<b>${esc(m.who?.name || 'Someone')}</b> started on <b>${esc(m.tpl)}</b>`, m.who?.color, initials(m.who?.name), 7000);
    else if (m.kind === 'nowfree') {
      stack.querySelectorAll('[data-kind=blocked]').forEach(remove);
      toast(`<b>${esc(m.tpl)}</b> is free now. You're on it.`, m.color);
    }
  });
})();
