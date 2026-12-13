/* Bawat project may sariling cover. Ang mga bago ay galing sa admin (Supabase table "projects"). */
(function () {
  var URL_ = 'https://xbdjigqrhsptepibvmgq.supabase.co', KEY = 'sb_publishable_1F9D8VbT7O7V6TN_Hx07gw_R0IrJIrA';
  var ART = {web:'globe code laptop',scrapbook:'book-open heart camera',blocks:'cubes shapes pen-nib',code:'terminal code keyboard',space:'rocket meteor star',night:'moon star city',stack:'layer-group database server',library:'book-bookmark book barcode',lucky:'coins clover sack-dollar',cards:'diamond heart clover',guess:'circle-question magnifying-glass lightbulb',dice:'dice hashtag question',paw:'paw dog cat',story:'feather-pointed book-open pen',gravity:'atom circle arrow-down',tap:'skull-crossbones bolt heart-pulse',rhythm:'music bolt wave-square',path:'route location-dot flag',flight:'paper-plane cloud wind',mine:'bomb flag land-mine-on',hands:'hand-scissors hand hand-back-fist',memory:'brain clone puzzle-piece',virus:'virus-slash shield-virus crosshairs',chess:'chess-knight chess-rook chess-pawn',calc:'calculator plus divide',snake:'staff-snake apple-whole gamepad',bloom:'wand-magic-sparkles star heart'};
  var WORDS = [[/ws101|web/i,'web'],[/scrapbook/i,'scrapbook'],[/block/i,'blocks'],[/programming/i,'code'],[/space/i,'space'],[/night/i,'night'],[/stack/i,'stack'],[/library/i,'library'],[/lucky 9:/i,'cards'],[/lucky/i,'lucky'],[/number guessing/i,'guess'],[/guessing/i,'dice'],[/furreal|pet/i,'paw'],[/story/i,'story'],[/gravity/i,'gravity'],[/^tap/i,'tap'],[/rhyth|rhytmn/i,'rhythm'],[/pathfinder/i,'path'],[/flight/i,'flight'],[/sweeper/i,'mine'],[/bato/i,'hands'],[/memory/i,'memory'],[/virus/i,'virus'],[/chess/i,'chess'],[/calculator/i,'calc'],[/snake/i,'snake']];
  var TINTS = ['#e7a9b8','#c3addf','#f0b695','#a9b4dc','#c9b08f','#9fc3b5','#d99ac0','#dfa3a3'];
  var grid = document.querySelector('.projects-flex');

  function dress(el, i) {
    var title = (el.querySelector('h3') || el).textContent.trim();
    el.className = el.className.replace('project-card', 'pj').replace('bl-proj', '');
    el.setAttribute('data-shape', i % 6);
    el.style.setProperty('--tint', TINTS[(i * 3) % TINTS.length]);
    if (el.querySelector(':scope > img')) return;
    var key = el.getAttribute('data-design') || (WORDS.filter(function (w) { return w[0].test(title); })[0] || [])[1];
    var cover = document.createElement('div');
    cover.className = 'pj-art';
    var n = (ART[key] || ART.bloom).split(' ');
    el.setAttribute('data-pattern', (i + Math.floor(i / 6)) % 6);
    cover.innerHTML = '<span class="medal"><i class="fa-solid fa-' + n[0] + '"></i></span><span class="mini"><i class="fa-solid fa-' + n[1] + '"></i></span><span class="mini"><i class="fa-solid fa-' + n[2] + '"></i></span>';
    cover.setAttribute('aria-hidden', 'true');
    el.insertBefore(cover, el.firstChild);
  }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  function safe(u) { return /^(https?:\/\/|assets\/)/i.test(u || '') ? u : ''; }

  function card(x) {
    var d = el('div', '', 'project-card'), links = el('div', '', 'project-links');
    if (safe(x.image_url)) { var img = el('img'); img.src = x.image_url; img.alt = x.title; d.appendChild(img); }
    if (x.design) d.setAttribute('data-design', x.design);
    d.appendChild(el('h3', x.title));
    if (x.tag) d.appendChild(el('span', x.tag, 'tech-badge'));
    d.appendChild(el('p', x.description));
    [[x.link, x.link_label || 'View Project', 'btn-small'], [x.link2, x.link2_label || 'Preview', 'btn-outline']].forEach(function (l) {
      if (!safe(l[0])) return;
      var a = el('a', l[1], l[2]); a.href = l[0]; a.target = '_blank'; a.rel = 'noopener'; links.appendChild(a);
    });
    d.appendChild(links);
    return d;
  }

  window.ProjectDesigns = Object.keys(ART);
  if (!grid) return;
  var list = grid.querySelectorAll('.project-card');
  Array.prototype.forEach.call(list, dress);
  fetch(URL_ + '/rest/v1/projects?select=*&order=created_at.asc', { headers: { apikey: KEY } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) { rows.forEach(function (x, i) { var d = card(x); grid.insertBefore(d, grid.firstChild); dress(d, list.length + i); if (window.SiteContent) SiteContent.card(d); }); })
    .catch(function () {});
})();
