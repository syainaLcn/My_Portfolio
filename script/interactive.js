/* Interactive layer: Home, About, Projects */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function countUp(el) {
    const target = parseInt(el.dataset.to, 10);
    if (isNaN(target)) return;
    if (reduce) { el.textContent = String(target).padStart(2, '0'); return; }
    const t0 = performance.now(), dur = 1200;
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * e)).padStart(2, '0');
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function watchStats(root) {
    const els = $$('[data-to]', root);
    if (!('IntersectionObserver' in window)) { els.forEach(countUp); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { countUp(e.target); io.unobserve(e.target); }
    }), { threshold: .5 });
    els.forEach(el => io.observe(el));
  }
  function statRow(items) {
    const d = document.createElement('div');
    d.className = 'stat-row';
    d.innerHTML = items.map(i => i.inf
      ? `<div class="stat"><b>∞</b><span>${i.label}</span></div>`
      : `<div class="stat"><b data-to="${i.n}">00</b><span>${i.label}</span></div>`).join('');
    return d;
  }
  function chips(list, onPick) {
    const row = document.createElement('div');
    row.className = 'chip-row';
    row.setAttribute('role', 'tablist');
    list.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip' + (i === 0 ? ' on' : '');
      b.dataset.key = c.key;
      b.innerHTML = c.label + (c.count != null ? `<em>${c.count}</em>` : '');
      b.addEventListener('click', () => {
        $$('.chip', row).forEach(x => x.classList.toggle('on', x === b));
        onPick(c.key);
      });
      row.appendChild(b);
    });
    return row;
  }

  /* ---------------- PROJECTS ---------------- */
  function initProjects() {
    const sec = $('.projects'); if (!sec) return;
    const cards = $$('.project-card, .pj', sec);
    const map = {
      'WS101': 'web', 'Digital Scrapbook': 'web', 'ARAE': 'design', 'FurReal': 'design', 'Digital Story Hub': 'design',
      'Programming Fundamentals': 'office', 'Moving Space': 'office', 'Beauty of the Night': 'office',
      'Modern Tech Stack': 'office', 'Library Transaction': 'office',
      'Lucky 9: Card Game': 'java', 'Guessing Number': 'java',
      'Calculator': 'web'
    };
    const games = ['Lucky 9', 'Number Guessing', 'Gravity Drift', 'TAP', 'Rhytmn', 'Pathfinder', 'Flight',
      'Cyber-Sweeper', 'Bato Bato', 'Memory Match', 'Virus Hunter', 'Chess', 'Snake'];
    const label = { games: 'Games', web: 'Web', design: 'Design', java: 'Java', office: 'Office' };

    cards.forEach(c => {
      const title = ($('h3', c).textContent || '').trim();
      let cat = null;
      Object.keys(map).forEach(k => { if (title.startsWith(k)) cat = map[k]; });
      if (!cat && games.some(g => title.startsWith(g))) cat = 'games';
      if (title.startsWith('Lucky 9') && !title.includes(':')) cat = 'games';
      c.dataset.cat = cat || 'web';
      const tags = document.createElement('div');
      tags.className = 'cat-tags';
      tags.innerHTML = `<i>${label[c.dataset.cat]}</i>`;
      const badge = $('.tech-badge-container', c);
      if (badge) badge.after(tags);
    });

    const h2 = $('h2', sec);
    h2.insertAdjacentHTML('beforebegin', '<span class="eyebrow-lbl">Things I’ve built &amp; designed</span>');
    h2.innerHTML = 'My Projects<span class="gold-dot">.</span>';

    const keys = ['games', 'web', 'design', 'java', 'office'];
    const total = cards.length;
    const stats = statRow([
      { n: total, label: 'Projects' },
      { n: cards.filter(c => c.dataset.cat === 'games').length, label: 'Games' },
      { n: keys.length, label: 'Areas' },
      { inf: 1, label: 'Ideas to try' }
    ]);
    h2.after(stats); watchStats(stats);

    const count = document.createElement('p'); count.className = 'proj-count';
    const empty = document.createElement('p'); empty.className = 'proj-empty'; empty.textContent = 'Nothing here yet — try another word.';
    let cat = 'all', q = '';

    function apply() {
      let n = 0;
      cards.forEach(c => {
        const text = c.textContent.toLowerCase();
        const ok = (cat === 'all' || c.dataset.cat === cat) && (!q || text.includes(q));
        const was = c.classList.contains('is-hidden');
        c.classList.toggle('is-hidden', !ok);
        if (ok) { n++; if (was && !reduce) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
        if (ok) c.classList.add('in-view');
      });
      count.textContent = `Showing ${n} of ${total} projects`;
      empty.style.display = n ? 'none' : 'block';
    }
    const list = [{ key: 'all', label: 'All', count: total }].concat(
      keys.map(k => ({ key: k, label: label[k], count: cards.filter(c => c.dataset.cat === k).length })));
    const row = chips(list, k => { cat = k; apply(); });

    const tools = document.createElement('div'); tools.className = 'proj-tools';
    tools.innerHTML = '<div class="proj-search"><input type="search" placeholder="Search projects…" aria-label="Search projects"></div>' +
      '<button type="button" class="surprise-btn">✨ Surprise me</button>';
    $('input', tools).addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); apply(); });
    $('.surprise-btn', tools).addEventListener('click', () => {
      const play = cards.map(c => $('.project-links a[href^="https://syainalcn"]', c)).filter(Boolean);
      if (play.length) window.open(play[Math.floor(Math.random() * play.length)].href, '_blank', 'noopener');
    });
    stats.after(row); row.after(tools); tools.after(count);
    $('.projects-flex', sec).after(empty);
    apply();
  }

  /* ---------------- HOME ---------------- */
  function initHome() {
    const hero = $('.about-hero'); const featured = $('.f-proj');
    if (!hero || !featured) return;

    // hero polish: role pills instead of one long line, floating dust, scroll cue
    const sub = $('.sub-headlines', hero);
    if (sub) {
      // typewriter "I make ..." line, written like a pen on paper
      const line = document.createElement('p'); line.className = 'role-line';
      line.innerHTML = '<span class="role-pre">I make</span> <b></b><span class="caret"></span>';
      sub.after(line);
      const words = ['games that fight back', 'secure, tidy systems', 'Figma prototypes', 'poems about quiet things', 'things that work'];
      const out = $('b', line);
      if (reduce) out.textContent = words[0];
      else {
        let w = 0, i = 0, del = false;
        (function type() {
          const word = words[w];
          i += del ? -1 : 1;
          out.textContent = word.slice(0, i);
          let wait = del ? 28 : 70 + Math.random() * 60;
          if (!del && i === word.length) { del = true; wait = 1700; }
          else if (del && i === 0) { del = false; w = (w + 1) % words.length; wait = 400; }
          setTimeout(type, wait);
        })();
      }
    }
    if (!reduce) {
      const dust = document.createElement('div'); dust.className = 'hero-dust'; dust.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 22; i++) {
        const d = document.createElement('i');
        d.style.left = (Math.random() * 100) + '%';
        d.style.setProperty('--s', (2 + Math.random() * 3.5) + 'px');
        d.style.animationDuration = (9 + Math.random() * 10) + 's';
        d.style.animationDelay = (-Math.random() * 16) + 's';
        dust.appendChild(d);
      }
      hero.prepend(dust);
    }
    const cue = document.createElement('a'); cue.className = 'scroll-cue'; cue.href = '#home-stats'; cue.setAttribute('aria-label', 'Scroll down');
    cue.innerHTML = '<span></span>';
    hero.appendChild(cue);

    // tilt on profile
    const card = $('.profile-card', hero);
    if (card && !reduce && window.matchMedia('(hover:hover)').matches) {
      hero.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height;
        card.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
      });
      hero.addEventListener('mouseleave', () => { card.style.transform = ''; });
    }

    // stats strip after hero divider
    const hr = hero.nextElementSibling;
    const stats = statRow([{ n: 26, label: 'Projects' }, { n: 13, label: 'Games' }, { n: 4, label: 'Skill areas' }, { inf: 1, label: 'Room to grow' }]);
    stats.id = 'home-stats';
    (hr && hr.tagName === 'HR' ? hr : hero).after(stats); watchStats(stats);

    // featured switcher
    const B = 'https://syainalcn.github.io/';
    const picks = [
      { key: 'calc', label: 'Calculator', icon: 'fa-calculator', name: 'CALCULATOR', desc: 'Scientific calculator that performs arithmetic operations correctly and efficiently.', cta: 'Try It', href: B + 'scientific-calculator/' },
      { key: 'lucky', label: 'Lucky 9', icon: 'fa-clone', name: 'LUCKY 9', desc: 'Casino simulator with automated player AI, dynamic betting and a persistent leaderboard.', cta: 'Play Game', href: B + 'lucky-9-game/' },
      { key: 'chess', label: 'Chess', icon: 'fa-chess-board', name: 'CHESS BOARD', desc: 'A working chessboard layout with movable pieces and classic styling.', cta: 'View Board', href: B + 'chess/' },
      { key: 'sweep', label: 'Cyber-Sweeper', icon: 'fa-burst', name: 'CYBER-SWEEPER', desc: 'Grid-based strategy puzzle with flood-fill tile clearing and flag tracking.', cta: 'Play Game', href: B + 'Cyber-Sweeper/' },
      { key: 'snake', label: 'Snake', icon: 'fa-gamepad', name: 'SNAKE GAME', desc: 'Control the snake, eat, and beat your high score!', cta: 'Play Game', href: B + 'snakes/' }
    ];
    const wrap = $('.f-wrap', featured); const pc = $('.p-card', wrap);
    const row = chips(picks.map(p => ({ key: p.key, label: p.label })), k => {
      const p = picks.find(x => x.key === k);
      $('.c-icon', pc).className = 'fa-solid ' + p.icon + ' c-icon';
      $('.c-name', pc).textContent = p.name;
      $('.c-desc', pc).textContent = p.desc;
      const a = $('.btn-otl', pc); a.textContent = p.cta; a.href = p.href;
      pc.classList.remove('swap'); void pc.offsetWidth; if (!reduce) pc.classList.add('swap');
    });
    $('.f-title', wrap).after(row);
    $('.btn-otl', pc).setAttribute('rel', 'noopener');
  }

  /* ---------------- ABOUT ---------------- */
  function initAbout() {
    const box = $('.about-container'); const hero = $('.about-hero');
    if (!box || !hero || !$('.education-card', box)) return;
    const greet = $('.greeting', hero);
    if (greet) greet.insertAdjacentHTML('beforebegin', '<span class="eyebrow-lbl">A little about me</span>');

    const groups = [
      { key: 'all', label: 'All' },
      { key: 'education-card', label: 'Education' },
      { key: 'hobbies-card', label: 'Beyond the Code' },
      { key: 'values-card', label: 'Core Values' },
      { key: 'about-visual', label: 'Quick Facts' }
    ];
    const row = chips(groups, k => {
      Array.from(box.children).forEach(ch => {
        const show = k === 'all' || ch.classList.contains(k);
        const was = ch.classList.contains('is-hidden');
        ch.classList.toggle('is-hidden', !show);
        if (show && was && !reduce) { ch.classList.remove('pop'); void ch.offsetWidth; ch.classList.add('pop'); }
        if (show) ch.classList.add('in-view');
      });
      if (k === 'about-visual') typeCode();
    });
    box.before(row);
    row.style.marginTop = '30px';

    // values: click to pick
    $$('.values-card li', box).forEach(li => li.addEventListener('click', () => li.classList.toggle('picked')));

    // code typing
    const code = $('.code-box code', box);
    const pre = code ? code.parentNode : null;
    const original = code ? code.innerHTML : '';
    let typing = false;
    function typeCode() {
      if (!code || typing) return;
      if (reduce) { code.innerHTML = original; return; }
      typing = true;
      const tmp = document.createElement('div'); tmp.innerHTML = original;
      const total = tmp.textContent.length;
      let shown = 0;
      function render() {
        const clone = tmp.cloneNode(true); let left = shown;
        const w = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT); const nodes = [];
        while (w.nextNode()) nodes.push(w.currentNode);
        nodes.forEach(n => { if (left <= 0) n.textContent = ''; else { n.textContent = n.textContent.slice(0, left); left -= n.textContent.length; } });
        code.innerHTML = clone.innerHTML + '<span class="caret"></span>';
      }
      (function step() {
        shown += 2; render();
        if (shown < total) setTimeout(step, 22); else { code.innerHTML = original; typing = false; }
      })();
    }
    if ('IntersectionObserver' in window && code) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { typeCode(); io.disconnect(); } }), { threshold: .6 });
      code.innerHTML = reduce ? original : '';
      io.observe($('.code-box', box));
    }
    const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'replay-btn'; rb.textContent = '↻ Replay';
    rb.addEventListener('click', typeCode);
    $('.code-box', box).appendChild(rb);
  }

  document.addEventListener('DOMContentLoaded', () => { initProjects(); initHome(); initAbout(); });
})();

/* ---------------- SKILLS ---------------- */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('DOMContentLoaded', () => {
    const grid = $('.skills-grid'); const sec = $('.skills-section');
    if (!grid || !sec) return;

    const data = [];
    $$('.skill-card', grid).forEach(card => {
      const cat = $('h3', card).textContent.trim();
      const catIcon = $('h3 i', card);
      $$('.skill-item', card).forEach(it => {
        const ic = $('.skill-info i', it);
        const name = $('.skill-info span', it).textContent.trim();
        const pct = parseInt($('.skill-info span:last-child', it).textContent, 10);
        data.push({ name, pct, cat, icon: ic ? ic.className : 'fas fa-star' });
      });
    });
    const cats = [...new Set(data.map(d => d.cat))];
    const level = p => p >= 85 ? ['Strong', 'Something I reach for with confidence and can teach to others.']
      : p >= 65 ? ['Confident', 'Comfortable using this on real projects with little help.']
      : p >= 45 ? ['Comfortable', 'I can build with it on my own and keep sharpening the details.']
      : p >= 25 ? ['Learning', 'I know the basics and am growing through practice and mistakes.']
      : ['Just starting', 'Early on this path — curious, practicing, and not stopping.'];
    const step = p => Math.max(1, Math.ceil(p / 20));

    const title = $('.section-title', sec);
    title.className = 'sk-head section-title';
    title.innerHTML = '<span class="eyebrow-lbl">The things I’m learning &amp; building</span>' +
      '<h2>My Skills<span class="gold-dot">.</span></h2>' +
      '<p class="skill-intro">A growing collection of technical, creative, and personal skills. Pick a category, then select a skill to see its current self-rating.</p>';

    const stats = statRowLocal([{ n: cats.length, label: 'Areas' }, { n: data.length, label: 'Skills' }, { inf: 1, label: 'Room to grow' }]);
    title.after(stats);
    countStats(stats);

    const row = chipsLocal([{ key: 'all', label: 'All skills', count: data.length }]
      .concat(cats.map(c => ({ key: c, label: c, count: data.filter(d => d.cat === c).length }))), k => {
        let first = null;
        $$('.sk-tile').forEach((t, i) => {
          const ok = k === 'all' || t.dataset.cat === k;
          const was = t.classList.contains('is-hidden');
          t.classList.toggle('is-hidden', !ok);
          if (ok && !first) first = t;
          if (ok && was && !reduce) { t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); }
        });
        if (first && (!$('.sk-tile.sel') || $('.sk-tile.sel').classList.contains('is-hidden'))) pick(first);
      });
    stats.after(row);

    const stage = document.createElement('div'); stage.className = 'sk-stage';
    const tiles = document.createElement('div'); tiles.className = 'sk-grid';
    const hint = document.createElement('p'); hint.className = 'sk-hintline'; hint.textContent = 'Tap a skill to see how it’s going';
    data.forEach(d => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sk-tile'; b.dataset.cat = d.cat; b.dataset.name = d.name;
      b.innerHTML = `<i class="${d.icon}"></i><b>${d.name}</b><div class="mini"><span data-w="${d.pct}"></span></div>`;
      b.addEventListener('click', () => pick(b));
      tiles.appendChild(b);
    });
    const left = document.createElement('div'); left.append(hint, tiles);
    const panel = document.createElement('aside'); panel.className = 'sk-panel'; panel.setAttribute('aria-live', 'polite');
    panel.innerHTML = '<span class="eyebrow-lbl"></span><div class="sk-ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="50"/><circle class="fg" cx="60" cy="60" r="50"/></svg><div class="num"><span><b>0</b><small>%</small></span></div></div><h3></h3><span class="lvl"></span><p></p><div class="sk-steps"><span></span><span></span><span></span><span></span><span></span></div>';
    stage.append(left, panel);
    row.after(stage);
    grid.style.display = 'none';

    function pick(tile) {
      $$('.sk-tile').forEach(t => t.classList.toggle('sel', t === tile));
      const d = data.find(x => x.name === tile.dataset.name && x.cat === tile.dataset.cat);
      const [lv, note] = level(d.pct);
      $('.eyebrow-lbl', panel).textContent = d.cat;
      $('h3', panel).textContent = d.name;
      $('.lvl', panel).textContent = lv;
      $('p', panel).textContent = note + ' (Self-rated ' + d.pct + '%.)';
      $$('.sk-steps span', panel).forEach((s, i) => s.classList.toggle('on', i < step(d.pct)));
      const fg = $('.fg', panel); fg.style.strokeDashoffset = 314 - 314 * d.pct / 100;
      const num = $('.num b', panel);
      if (reduce) num.textContent = d.pct;
      else { const t0 = performance.now(); (function tick(t) { const p = Math.min((t - t0) / 700, 1); num.textContent = Math.round(d.pct * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); })(t0); }
    }
    // animate mini bars when visible, select the top skill
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { $$('.mini span', tiles).forEach(s => s.style.width = s.dataset.w + '%'); io.disconnect(); }
    }), { threshold: .2 }) : null;
    if (io) io.observe(tiles); else $$('.mini span', tiles).forEach(s => s.style.width = s.dataset.w + '%');
    const best = $$('.sk-tile').sort((a, b) => 0)[0];
    pick(best);
    // keyboard: arrow keys move through tiles
    tiles.addEventListener('keydown', e => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const vis = $$('.sk-tile:not(.is-hidden)'); const i = vis.indexOf(document.activeElement); if (i < 0) return;
      const n = vis[(i + (e.key === 'ArrowRight' ? 1 : -1) + vis.length) % vis.length]; n.focus(); pick(n); e.preventDefault();
    });
  });

  function statRowLocal(items) {
    const d = document.createElement('div'); d.className = 'stat-row';
    d.innerHTML = items.map(i => i.inf ? `<div class="stat"><b>∞</b><span>${i.label}</span></div>` : `<div class="stat"><b data-to="${i.n}">00</b><span>${i.label}</span></div>`).join('');
    return d;
  }
  function countStats(root) {
    $$('[data-to]', root).forEach(el => {
      const target = +el.dataset.to; const t0 = performance.now();
      if (reduce) { el.textContent = String(target).padStart(2, '0'); return; }
      (function tick(t) { const p = Math.min((t - t0) / 1100, 1); el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3)))).padStart(2, '0'); if (p < 1) requestAnimationFrame(tick); })(t0);
    });
  }
  function chipsLocal(list, onPick) {
    const row = document.createElement('div'); row.className = 'chip-row';
    list.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (i === 0 ? ' on' : '');
      b.innerHTML = c.label + `<em>${c.count}</em>`;
      b.addEventListener('click', () => { $$('.chip', row).forEach(x => x.classList.toggle('on', x === b)); onPick(c.key); });
      row.appendChild(b);
    });
    return row;
  }
})();

/* ---------------- HOME: skills marquee ---------------- */
document.addEventListener('DOMContentLoaded', function () {
  var strip = document.querySelector('.stat-row'); var hero = document.querySelector('.about-hero');
  if (!strip || !hero || !document.querySelector('.f-proj')) return;
  var names = ['Java', 'Python', 'JavaScript', 'C++', 'HTML', 'CSS', 'SQL Server', 'MySQL', 'Excel', 'PowerPoint', 'Figma', 'Hardware Repair', 'Networking', 'C# Windows Forms', 'Problem Solving', 'Poetry'];
  var tags = names.map(function (n) { return '<a href="skill.html">' + n + '</a>'; }).join('');
  var m = document.createElement('div'); m.className = 'marquee'; m.setAttribute('aria-label', 'Skills');
  m.innerHTML = '<div class="marquee-track">' + tags + tags + '</div>';
  strip.after(m);
});
