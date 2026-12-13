/* One design family per page, and every box gets its own drawing (never repeats). */
(function () {
  var page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  if (!/^(index|about|skill|projects|poems)$/.test(page)) page = 'index';
  var C = '#b57f8b', n = 0;

  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function star(x, y, s) { return '<path fill="' + C + '" stroke="none" d="M' + x + ' ' + (y - s) + 'Q' + x + ' ' + y + ' ' + (x + s) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + s) + 'Q' + x + ' ' + y + ' ' + (x - s) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - s) + 'Z"/>'; }
  function dot(x, y, s) { return '<circle cx="' + x + '" cy="' + y + '" r="' + s + '" fill="' + C + '" stroke="none"/>'; }
  function line(d) { return '<path d="' + d + '"/>'; }

  /* one clear crescent shape only (no half moons), always tilted the same way */
  function moon(r) {
    var s = .8 + r() * .35;
    return '<path fill="' + C + '" stroke="none" transform="translate(' + (122 + r() * 8) + ' ' + (8 + r() * 8) + ') scale(' + s + ')" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
  }

  var motif = {
    /* Home: sunburst rays + sparkles */
    index: function (r) {
      var o = '', count = 5 + Math.floor(r() * 5), i, a, len;
      for (i = 0; i < count; i++) {
        a = Math.PI + (i + r() * .5) * (Math.PI / 2) / count; len = 35 + r() * 55;
        o += line('M' + (160 + Math.cos(a) * 22) + ' ' + (100 + Math.sin(a) * 22) + 'L' + (160 + Math.cos(a) * len) + ' ' + (100 + Math.sin(a) * len));
      }
      return o + star(40 + r() * 50, 30 + r() * 40, 7 + r() * 7) + star(95 + r() * 40, 12 + r() * 18, 4 + r() * 4);
    },
    /* About: orbit rings with little planets */
    about: function (r) {
      var o = '', i, rx, ry, t, a, p, x = 110 + r() * 25, y = 55 + r() * 20;
      for (i = 0; i < 2 + Math.floor(r() * 2); i++) {
        rx = 24 + i * 17 + r() * 8; ry = rx * (.3 + r() * .25); t = -35 + r() * 70; a = r() * 6.28; p = t * Math.PI / 180;
        o += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + t + ' ' + x + ' ' + y + ')"/>';
        o += dot(x + Math.cos(a) * rx * Math.cos(p) - Math.sin(a) * ry * Math.sin(p), y + Math.cos(a) * rx * Math.sin(p) + Math.sin(a) * ry * Math.cos(p), 2.5 + r() * 2);
      }
      return o + star(x, y, 6 + r() * 5);
    },
    /* Skills: constellations */
    skill: function (r) {
      var pts = [], i, count = 4 + Math.floor(r() * 3), o;
      for (i = 0; i < count; i++) pts.push([30 + i * (120 / count) + r() * 16, 15 + r() * 70]);
      o = line('M' + pts.map(function (p) { return p.join(' '); }).join('L'));
      pts.forEach(function (p, k) { o += k === count - 1 || r() > .75 ? star(p[0], p[1], 6 + r() * 4) : dot(p[0], p[1], 2 + r() * 1.5); });
      return o;
    },
    /* Projects: circuit traces */
    projects: function (r) {
      var o = '', i, y, x, k;
      for (i = 0; i < 4; i++) {
        y = 20 + i * 20 + r() * 8; x = 35 + r() * 60; k = (r() > .5 ? 1 : -1) * (8 + r() * 12);
        o += line('M160 ' + y + 'H' + (x + 34) + 'l-' + Math.abs(k) + ' ' + k + 'H' + x) + dot(x, y + k, 3);
      }
      return o;
    },
    /* Poems: ink waves + crescent moon */
    poems: function (r) {
      var o = '', i, y = 55 + r() * 10, a = 8 + r() * 20, b = 40 + r() * 50, x = 85 + r() * 50, m = 10 + r() * 16, s = 7 + r() * 6;
      for (i = 0; i < 2 + Math.floor(r() * 2); i++) o += line('M10 ' + (y + i * 11) + 'C' + b + ' ' + (y - a + i * 11) + ' ' + (b + 40) + ' ' + (y + a + i * 11) + ' 160 ' + (y - 8 + i * 9));
      return o + star(30 + r() * 45, 14 + r() * 24, 4 + r() * 5);
    }
  };

  function art(seed, w, h) {
    var r = rng(seed * 7919 + page.length * 104729); r(); r(); r();
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" fill="none" stroke="' + C + '" stroke-width="1.3">' + motif[page](r) + (page === 'poems' || seed % 7 === 0 ? moon(r) : '') + '</svg>') + '")';
  }

  var BOXES = '.sk-tile,.sk-panel,.project-card,.card';
  var TINTS = ['#e7a9b8', '#c3addf', '#f0b695', '#d99ac0', '#a9b4dc', '#dfa3a3', '#c9b08f'];
  function hash(t) { var h = 7, i; for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003; return h; }
  function paint() {
    Array.prototype.forEach.call(document.querySelectorAll(BOXES), function (el) {
      if (el.hasAttribute('data-art')) return;
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--art', art(hash(el.textContent.slice(0, 80)) + i + 1, 160, 100));
      el.setAttribute('data-art', '');
      if (el.classList.contains('sk-panel')) return;
      el.setAttribute('data-frame', i % 8);
      el.style.setProperty('--tint', TINTS[i % TINTS.length]);
      if (el.classList.contains('project-card')) {
        el.style.setProperty('background', band(i) + ' top center / 100% 44px no-repeat, linear-gradient(color-mix(in srgb, var(--tint) 55%, var(--card)) 44px, color-mix(in srgb, var(--tint) 28%, var(--card)) 44px, var(--card) 80%)', 'important');
        return;
      }
      el.style.setProperty('background', 'linear-gradient(' + (135 + (i * 47) % 120) + 'deg, color-mix(in srgb, var(--tint) 30%, var(--card)), var(--card) 75%)', 'important');
    });
  }

  function band(i) {
    var o = '', k = i % 10, gap = 18 + (Math.floor(i / 10) % 4) * 6, x;
    for (x = 8; x < 360; x += gap) {
      if (k === 0) o += '<path d="M' + x + ' 34L' + (x + gap / 2) + ' 12L' + (x + gap) + ' 34"/>';
      if (k === 1) o += '<circle cx="' + x + '" cy="22" r="' + (gap / 4) + '"/><circle cx="' + x + '" cy="22" r="2" fill="' + C + '"/>';
      if (k === 2) o += '<path d="M' + x + ' 38L' + (x + 22) + ' 6"/>';
      if (k === 3) o += '<path d="M' + x + ' 36A' + (gap / 2) + ' ' + (gap / 2) + ' 0 0 1 ' + (x + gap) + ' 36"/>';
      if (k === 4) o += '<rect x="' + x + '" y="16" width="11" height="11" transform="rotate(45 ' + (x + 5.5) + ' 21.5)"/>';
      if (k === 5) o += '<path d="M' + x + ' 16h10M' + (x + 5) + ' 11v10M' + (x + gap / 2) + ' 31h6"/>';
      if (k === 6) o += '<path d="M' + x + ' 24q' + (gap / 4) + ' -16 ' + (gap / 2) + ' 0t' + (gap / 2) + ' 0"/>';
      if (k === 7) o += '<path d="M' + x + ' 8V' + (18 + (x * 7 % 22)) + '" stroke-width="6"/>';
      if (k === 8) o += '<path d="M' + x + ' 30h' + (gap / 2) + 'V14h' + (gap / 2) + 'V30"/>';
      if (k === 9) o += star(x + 4, 14 + (x % 3) * 8, 7);
    }
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 44" preserveAspectRatio="xMidYMid slice" fill="none" stroke="' + C + '" stroke-width="1.8">' + o + '</svg>') + '")';
  }

  /* skill tiles: the two that sit side by side share one shape and colour, also after filtering */
  function pairSkills() {
    var SHAPES = [0, 2, 4, 6];
    Array.prototype.filter.call(document.querySelectorAll('.sk-tile'), function (t) { return !t.classList.contains('is-hidden'); }).forEach(function (t, i) {
      var row = Math.floor(i / 2), f = String(SHAPES[row % 4]), tint = TINTS[row % TINTS.length];
      if (t.getAttribute('data-frame') === f && t.style.getPropertyValue('--tint') === tint) return;
      t.setAttribute('data-frame', f);
      t.style.setProperty('--tint', tint);
    });
  }

  /* the opened poem wears the same design as the preview that was tapped */
  function dressModal() {
    var m = document.getElementById('modal'), last = null;
    if (!m) return;
    document.addEventListener('click', function (e) { var c = e.target.closest && e.target.closest('.card'); if (c) last = c; }, true);
    new MutationObserver(function () {
      if (!m.open) { last = null; return; }
      var title = (document.getElementById('modalTitle') || m).textContent;
      var from = last && last.hasAttribute('data-frame') ? last : null;
      var i = from ? +from.getAttribute('data-frame') : hash(title) % 8;
      var tint = from ? from.style.getPropertyValue('--tint') : TINTS[hash(title) % TINTS.length];
      m.setAttribute('data-frame', i);
      m.style.setProperty('--art', from ? from.style.getPropertyValue('--art') : art(hash(title) + 1, 160, 100));
      m.style.setProperty('--tint', tint);
      m.style.setProperty('background', 'linear-gradient(165deg, color-mix(in srgb, var(--tint) 30%, var(--card)), var(--card) 60%, color-mix(in srgb, var(--tint) 18%, var(--card)))', 'important');
    }).observe(m, { attributes: true, attributeFilter: ['open'] });
  }

  function start() {
    /* Home has its own hand-placed arch design (blossom.css v34), nothing random */
    if (page === 'index' || page === 'about') {
      if (page === 'index') document.body.classList.add('bl-home');
      document.body.style.setProperty('background', 'radial-gradient(120% 45% at 50% 0%, rgba(181,127,139,.18), transparent 70%), var(--bg)', 'important');
      return;
    }
    /* page background uses the same family, spread out */
    var r = rng(page.length * 3571 + page.charCodeAt(0)), body = '', i;
    for (i = 0; i < 3; i++) body += '<g opacity=".5" transform="translate(' + (i % 2 ? 0 : 220) + ' ' + (60 + i * 230) + ')">' + motif[page](r) + (page === 'poems' ? moon(r) : '') + '</g>';
    var bg = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="390" height="760" fill="none" stroke="' + C + '">' + body + '</svg>') + '") top center repeat, var(--bg)';
    document.body.style.setProperty('background', bg, 'important');
    paint();
    pairSkills();
    dressModal();
    new MutationObserver(function () { paint(); pairSkills(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
