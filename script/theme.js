/* Theme switcher (dark default) + small polish. Load in <head>. */
(function () {
  var KEY = 'lucena-theme', root = document.documentElement, saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var mode = saved || 'dark';
  root.setAttribute('data-theme', mode);

  function setMode(m, btn) {
    mode = m; root.setAttribute('data-theme', m);
    try { localStorage.setItem(KEY, m); } catch (e) {}
    root.classList.add('theme-anim'); setTimeout(function () { root.classList.remove('theme-anim'); }, 450);
    if (btn) { btn.setAttribute('aria-pressed', m === 'dark'); btn.title = m === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'; }
    var mc = document.querySelector('meta[name=theme-color]');
    if (mc) mc.setAttribute('content', m === 'dark' ? '#2d2829' : '#fff5f0');
  }

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'theme-toggle'; btn.setAttribute('aria-label', 'Toggle dark and light mode');
    btn.innerHTML =
      '<svg class="i-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
      '<svg class="i-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    btn.addEventListener('click', function () { setMode(mode === 'dark' ? 'light' : 'dark', btn); });
    var host = document.querySelector('.navbar') || document.querySelector('.topbar');
    if (host) { if (host.classList.contains('topbar')) { var burger = host.querySelector('.burger'); host.insertBefore(btn, burger); btn.classList.add('in-topbar'); } else host.appendChild(btn); }
    else document.body.appendChild(btn);
    setMode(mode, btn);

    /* scroll progress + back to top */
    var bar = document.createElement('div'); bar.className = 'scroll-progress'; document.body.appendChild(bar);
    var top = document.createElement('button'); top.type = 'button'; top.className = 'to-top'; top.setAttribute('aria-label', 'Back to top'); top.textContent = '↑';
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(top);
    function onScroll() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
      top.classList.toggle('show', window.scrollY > 600);
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  });
})();

/* cursor sheen on cards */
document.addEventListener('pointermove', function (e) {
  var c = e.target.closest && e.target.closest('.project-card, .p-card');
  if (!c) return;
  var r = c.getBoundingClientRect();
  c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
  c.style.setProperty('--my', (e.clientY - r.top) + 'px');
}, { passive: true });

/* ---------- quick jump (Ctrl/Cmd+K or "/") ---------- */
document.addEventListener('DOMContentLoaded', function () {
  var G = 'https://syainalcn.github.io/';
  var items = [
    ['Home', 'Page', 'index.html'], ['About', 'Page', 'about.html'], ['Skills', 'Page', 'skill.html'],
    ['Projects', 'Page', 'projects.html'], ['Poems — Forest of Words', 'Page', 'poems.html'], ['Download CV', 'File', 'assets/cv.pdf'],
    ['Lucky 9', 'Game', G + 'lucky-9-game/'], ['Number Guessing', 'Game', G + 'guessing_game/'], ['Gravity Drift', 'Game', G + 'gravity-drift/'],
    ['Hexakill', 'Game', G + 'hexakill/'], ['Voidstreaks', 'Game', G + 'Voidstreaks/'], ['Pathfinder', 'Game', G + 'Pathfinder/'],
    ['Flight', 'Game', G + 'flight-game/'], ['Cyber-Sweeper', 'Game', G + 'Cyber-Sweeper/'], ['Bato Bato Pick', 'Game', G + 'bato-bato-pick/'],
    ['Memory Match', 'Game', G + 'mermory-match/'], ['Virus Hunter', 'Game', G + 'Virus-Hunter/'], ['Snake', 'Game', G + 'snakes/'],
    ['Chess', 'Game', G + 'chess/'], ['Scientific Calculator', 'Tool', G + 'scientific-calculator/'], ['Toggle dark / light mode', 'Action', '#theme']
  ];
  var ov = document.createElement('div'); ov.className = 'cmdk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Quick jump');
  ov.innerHTML = '<div class="cmdk"><input type="text" placeholder="Jump to a page, game or action…" aria-label="Quick jump search" autocomplete="off"><ul></ul><div class="cmdk-foot"><span>↑↓ move</span><span>↵ open</span><span>esc close</span></div></div>';
  document.body.appendChild(ov);
  var inp = ov.querySelector('input'), ul = ov.querySelector('ul'), cur = 0, shown = [];
  function render() {
    var q = inp.value.trim().toLowerCase();
    shown = items.filter(function (i) { return !q || (i[0] + ' ' + i[1]).toLowerCase().indexOf(q) > -1; });
    cur = Math.min(cur, Math.max(shown.length - 1, 0));
    ul.innerHTML = shown.length ? shown.map(function (i, n) { return '<li data-n="' + n + '" class="' + (n === cur ? 'act' : '') + '">' + i[0] + '<small>' + i[1] + '</small></li>'; }).join('') : '<div class="none">Nothing found.</div>';
  }
  function go(i) {
    if (!i) return; close();
    if (i[2] === '#theme') { var t = document.querySelector('.theme-toggle'); if (t) t.click(); }
    else if (/^https?:/.test(i[2])) window.open(i[2], '_blank', 'noopener');
    else location.href = i[2];
  }
  function open() { ov.classList.add('open'); inp.value = ''; cur = 0; render(); setTimeout(function () { inp.focus(); }, 30); }
  function close() { ov.classList.remove('open'); }
  ul.addEventListener('click', function (e) { var li = e.target.closest('li[data-n]'); if (li) go(shown[+li.dataset.n]); });
  ul.addEventListener('mousemove', function (e) { var li = e.target.closest('li[data-n]'); if (li && +li.dataset.n !== cur) { cur = +li.dataset.n; render(); } });
  ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  inp.addEventListener('input', function () { cur = 0; render(); });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { cur = Math.min(cur + 1, shown.length - 1); render(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { cur = Math.max(cur - 1, 0); render(); e.preventDefault(); }
    else if (e.key === 'Enter') { go(shown[cur]); }
    var a = ul.querySelector('.act'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' });
  });
  document.addEventListener('keydown', function (e) {
    var typing = /input|textarea/i.test((document.activeElement || {}).tagName || '');
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); ov.classList.contains('open') ? close() : open(); }
    else if (e.key === 'Escape') close();
  });
  var b = document.createElement('button'); b.type = 'button'; b.className = 'cmdk-btn'; b.setAttribute('aria-label', 'Quick jump');
  b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span class="lbl">Jump</span><kbd>/</kbd>';
  b.addEventListener('click', open);
  var host = document.querySelector('.navbar') || document.querySelector('.topbar');
  if (host && host.classList.contains('topbar')) { /* poems has its own search bar: keep the top bar clean (shortcut still works) */ }
  else if (host) host.appendChild(b);

  /* mouse spotlight + magnetic buttons (mouse devices only) */
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var sp = document.createElement('div'); sp.className = 'mouse-glow'; document.body.appendChild(sp);
    var x = 0, y = 0, raf = 0;
    document.addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY; sp.classList.add('on');
      if (!raf) raf = requestAnimationFrame(function () { sp.style.transform = 'translate(' + x + 'px,' + y + 'px)'; raf = 0; });
      var m = e.target.closest && e.target.closest('.btn-cta, .btn-fill, .btn-otl, .surprise-btn');
      document.querySelectorAll('.is-mag').forEach(function (el) { if (el !== m) { el.style.transform = ''; el.classList.remove('is-mag'); } });
      if (m) { var r = m.getBoundingClientRect(); m.classList.add('is-mag'); m.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18) + 'px,' + ((e.clientY - r.top - r.height / 2) * .28) + 'px)'; }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { sp.classList.remove('on'); });
  }
});
