/* Editable text at pictures ng pages. Ang pinakabagong history row ang lumalabas sa site. */
(function () {
  /* Lahat ng assets at bagong uploads ay nasa Supabase Storage bucket na "portfolio-assets":
     site/...    = mga file na galing sa assets/ folder (tools/upload-assets.mjs)
     uploads/... = mga pic/video na pinalitan mo sa edit mode */
  var BASE = 'https://xbdjigqrhsptepibvmgq.supabase.co/storage/v1/object/public/portfolio-assets/', BUCKET = 'portfolio-assets';
  var UP = '/storage/v1/object/' + BUCKET + '/uploads/', PUB = BASE + 'uploads/';
  /* rel(): (para sa Supabase URL ng assets) ibabalik sa lumang "assets/..." na pangalan para hindi masira ang mga naka-save nang edit sa History */
  function rel(u) { return u && u.indexOf(BASE + 'site/') === 0 ? 'assets/' + u.slice((BASE + 'site/').length).split('?')[0] : u; }
  function abs(u) { return u; }
  var SKIP = 'nav,footer,script,style,noscript,svg,form,button,.overlay-container,.p-card,.social-links';
  function items(doc) {
    var out = [], seen = {}, n, w = doc.createTreeWalker(doc.body, 5);
    while ((n = w.nextNode())) {
      var isImg = n.nodeName === 'IMG', el = isImg ? n : n.parentElement;
      if ((n.nodeType !== 3 && !isImg) || el.closest(SKIP)) continue;
      var v = isImg ? rel(n.getAttribute('src')) : n.nodeValue.replace(/\s+/g, ' ').trim();
      if (!v) continue;
      var k = (isImg ? 'img:' : 't:') + v;
      seen[k] = (seen[k] || 0) + 1;
      out.push({ key: k + '#' + seen[k], node: n, img: isImg, value: v });
    }
    return out;
  }
  window.SiteContent = { items: items };
  var page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  if (!/^(index|about|skill|projects|poems)$/.test(page)) return;
  var URL_ = 'https://xbdjigqrhsptepibvmgq.supabase.co', KEY = 'sb_publishable_1F9D8VbT7O7V6TN_Hx07gw_R0IrJIrA';
  var list = items(document), data = {}, loaded = false, token = '';
  try { token = JSON.parse(localStorage.getItem('fow_session')).access; } catch (e) {}
  var editing = location.hash === '#edit' && !!token;
  /* sabay na request para tama na ang laman bago gumana ang ibang script */
  try {
    var q = new XMLHttpRequest();
    q.open('GET', URL_ + '/rest/v1/site_history?select=data&page=eq.' + page + '&order=id.desc&limit=1', false);
    q.setRequestHeader('apikey', KEY); q.send();
    if (q.status === 200) { var rows = JSON.parse(q.responseText); data = rows[0] ? rows[0].data : {}; loaded = true; }
  } catch (e) {}

  function setText(x, v) {
    x.node.nodeValue = v;
    var item = x.node.parentElement.closest('.skill-item'), bar = item && item.querySelector('.progress');
    if (bar && /^\d{1,3}%$/.test(v)) bar.style.setProperty('width', v, 'important');
  }
  list.forEach(function (x) {
    var v = data[x.key];
    if (v == null) return;
    if (!x.img) setText(x, v); else if (/^(https:\/\/|assets\/)/.test(v)) x.node.src = abs(v);
  });

  function make(tag, text, cls, parent) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function change(key, items, note) {
    var next = Object.assign({}, data); next[key] = items;
    if (key === 'add') delete next['del:' + items[items.length - 1].n];
    save(next, note).then(function (ok) { if (ok) location.reload(); });
  }
  if (page === 'skill') {
    var groups = document.querySelectorAll('.skill-card');
    (data.add || []).forEach(function (s) {
      if (!groups[s.c]) return;
      var item = make('div', '', 'skill-item', groups[s.c]), info = make('div', '', 'skill-info', item), name = make('span', ' ' + s.n, '', info);
      name.insertBefore(make('i', '', 'fas fa-star'), name.firstChild);
      make('span', s.p + '%', '', info);
      make('div', '', 'progress', make('div', '', 'progress-bar', item)).style.setProperty('width', s.p + '%', 'important');
    });
    if (editing) Array.prototype.forEach.call(groups, function (g, i) {
      make('button', '+ Add skill', 'ed-add', g).onclick = async function () {
        var n = ((await Ask.prompt('What is the skill called?', '', { title: 'New skill', ok: 'Next' })) || '').trim();
        if (!n) return;
        var p = parseInt(await Ask.prompt('How good are you at it? (0 to 100)', '30', { title: n, ok: 'Next' }), 10);
        if (!(p >= 0 && p <= 100) || !(await Ask.confirm('Add ' + n + ' at ' + p + '%?', { title: 'Add skill', ok: 'Add' }))) return;
        change('add', (data.add || []).concat({ c: i, n: n, p: p }), 'Added skill ' + n);
      };
    });
    var certs = data.certs || [], host = document.querySelector('.skills-section');
    if (host && (certs.length || editing)) {
      var sec = make('section', '', 'certs');
      host.parentNode.insertBefore(sec, host.nextSibling);
      make('h2', 'Certifications', '', sec);
      var grid = make('div', '', 'cert-grid', sec);
      certs.forEach(function (c, i) {
        var box = make('article', '', 'cert', grid);
        if (/^https:\/\//.test(c.img || '')) make('img', '', '', box).src = c.img;
        make('h3', c.t, '', box); make('p', c.by, '', box);
        if (!editing) return;
        var pick = make('input', '', '', box); pick.type = 'file'; pick.accept = 'image/*';
        pick.onchange = async function () {
          var file = pick.files[0];
          if (!file || !(await Ask.confirm('Use this picture for ' + c.t + '?', { title: 'New picture', ok: 'Use it' }))) return;
          var name = 'cert-' + Date.now() + '-' + file.name.replace(/[^\w.]/g, '');
          api(UP + name, file.type, file).then(function () {
            var all = certs.slice(); all[i] = { t: c.t, by: c.by, img: PUB + name };
            change('certs', all, 'Picture for ' + c.t);
          }).catch(function () { Ask.alert('The picture did not upload.', { title: 'Not uploaded' }); });
        };
        make('button', '🗑 Delete', 'ed-del', box).onclick = async function () {
          if (await Ask.del('Do you really want to delete "' + c.t + '"?\nYou can bring it back in History.')) change('certs', certs.filter(function (_, k) { return k !== i; }), 'Deleted certificate ' + c.t);
        };
      });
      if (editing) make('button', '+ Add certification', 'ed-add', sec).onclick = async function () {
        var t = ((await Ask.prompt('Certificate title', '', { title: 'New certificate', ok: 'Next' })) || '').trim();
        if (!t) return;
        var by = ((await Ask.prompt('Given by, and year', '', { title: t, ok: 'Next' })) || '').trim();
        if (await Ask.confirm('Add "' + t + '"?', { title: 'Add certificate', ok: 'Add' })) change('certs', certs.concat({ t: t, by: by }), 'Added certificate ' + t);
      };
    }
  }

  function titleOf(c) { var t = c.querySelector('h3, .skill-info span'); return t ? t.textContent.trim() : ''; }
  function card(c) {
    var t = titleOf(c);
    if (data['del:' + t]) return c.remove();
    if (!editing || c.querySelector('.ed-del')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ed-del'; b.textContent = '🗑 Delete';
    b.onclick = async function () {
      if (!(await Ask.del('Do you really want to delete "' + t + '"?\nYou can bring it back in History.'))) return;
      var next = Object.assign({}, data); next['del:' + t] = 1;
      save(next, 'Deleted ' + t).then(function (ok) { if (ok) c.remove(); });
    };
    c.appendChild(b);
  }
  window.SiteContent.card = card;
  Array.prototype.forEach.call(document.querySelectorAll('.project-card, .skill-item'), card);

  /* i-refresh ang login kapag expired na, at sabihin ang totoong dahilan kapag ayaw mag-save */
  function fresh() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem('fow_session')); } catch (e) {}
    if (!s || !s.refresh || s.exp > Date.now() / 1000 + 60) return Promise.resolve();
    return fetch(URL_ + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        token = d.access_token;
        localStorage.setItem('fow_session', JSON.stringify({ access: d.access_token, refresh: d.refresh_token, exp: d.expires_at || Math.floor(Date.now() / 1000) + d.expires_in }));
      });
  }
  function email() { try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email; } catch (e) { return 'unknown'; } }
  function api(path, type, body) {
    return fresh().then(function () {
      return fetch(URL_ + path, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': type }, body: body });
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + ' ' + t.slice(0, 200)); });
    });
  }
  function why(e) {
    var m = String(e.message);
    if (/row-level security|42501/.test(m)) return 'Supabase blocked this account.\nYou are logged in as: ' + email() + '\nPut this exact email in supabase.sql and run it again.';
    if (/^401|JWT|jwt/.test(m)) return 'Your login expired. Open the admin, log out, then log in again.';
    return 'Not saved.\n' + m;
  }
  function save(next, note) {
    if (!loaded) { Ask.alert('Could not load the latest version. Run supabase.sql, then reload.', { title: 'Not loaded' }); return Promise.resolve(false); }
    return api('/rest/v1/site_history', 'application/json', JSON.stringify({ page: page, data: next, note: note.slice(0, 300) }))
      .then(function () { data = next; return true; })
      .catch(function (e) { Ask.alert(why(e), { title: 'Not saved' }); return false; });
  }

  async function editText(x) {
    var old = x.node.nodeValue.trim(), v = await Ask.prompt('Change the text, then save.', old, { title: 'Edit text', multiline: old.length > 50 });
    if (v === null || !v.trim() || v.trim() === old) return;
    if (!(await Ask.confirm('Before:  ' + old + '\n\nAfter:  ' + v.trim(), { title: 'Save this change?', ok: 'Save' }))) return;
    var next = Object.assign({}, data); next[x.key] = v.trim();
    save(next, '“' + old.slice(0, 40) + '” → “' + v.trim().slice(0, 40) + '”').then(function (ok) { if (ok) setText(x, v.trim()); });
  }
  function editImage(x) {
    var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
    f.onchange = async function () {
      var file = f.files[0];
      if (!file || !(await Ask.confirm('The old one can come back from History.', { title: 'Replace this picture?', ok: 'Replace' }))) return;
      var name = 'page-' + Date.now() + '-' + file.name.replace(/[^\w.]/g, '');
      api(UP + name, file.type, file).then(function () {
        var next = Object.assign({}, data), url = PUB + name; next[x.key] = url;
        return save(next, 'New picture').then(function (ok) { if (ok) x.node.src = url; });
      }).catch(function () { Ask.alert('The picture did not upload. Log in again in the admin.', { title: 'Not uploaded' }); });
    };
    f.click();
  }

  /* lahat ng iba pa: menu, footer, buttons, links, placeholders, at text na gawa ng script */
  var NO = 'script,style,textarea,select,.ed-bar,.ed-del,.ed-add,.card,#modal';
  var LINK = /^(https?:|mailto:|assets\/|[\w-]+\.html)/i;
  function swap(el) {
    [['href', 'href:'], ['placeholder', 'ph:'], ['src', 'imgany:']].forEach(function (a) {
      var v = el.getAttribute(a[0]), k = a[0] === 'placeholder' ? v : rel(v), n = k && data[a[1] + k];
      if (n && (a[0] === 'placeholder' || LINK.test(n))) { el.setAttribute('data-was-' + a[0], v); el.setAttribute(a[0], a[0] === 'placeholder' ? n : abs(n)); }
    });
  }
  function applyAny(root) {
    if (root.nodeType === 3) {
      var t = root.nodeValue.trim(), n = data['any:' + t];
      if (n != null && root.nodeValue !== root.edNew) { root.edOld = t; root.edNew = root.nodeValue = n; }
      return;
    }
    if (root.nodeType !== 1 || root.matches('script,style')) return;
    swap(root);
    Array.prototype.forEach.call(root.childNodes, applyAny);
  }
  window.addEventListener('load', function () {
    applyAny(document.body);
    new MutationObserver(function (all) {
      all.forEach(function (m) { if (m.type === 'characterData') applyAny(m.target); else Array.prototype.forEach.call(m.addedNodes, applyAny); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  async function put(key, value, label) {
    if (!(await Ask.confirm(label, { title: 'Save this change?', ok: 'Save' }))) return;
    var next = Object.assign({}, data); next[key] = value;
    save(next, label).then(function (ok) { if (ok) location.reload(); });
  }
  async function editOther(target) {
    var a = target.closest('a[href]'), node = Array.prototype.find.call(target.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
    if (target.matches('input,textarea') && target.placeholder) {
      var p = await Ask.prompt('Edit the hint text.', target.placeholder, { title: 'Hint text' });
      if (p && p !== target.placeholder) put('ph:' + (target.getAttribute('data-was-placeholder') || target.placeholder), p, 'Hint: ' + p);
      return true;
    }
    if (a && (!node || await Ask.confirm('Which one do you want to change?', { title: 'Link or text?', ok: 'The link', cancel: 'The text' }))) {
      var now = rel(a.getAttribute('href')), v = ((await Ask.prompt('Where should this link go?', now, { title: 'Link address' })) || '').trim();
      if (v && v !== now) { if (LINK.test(v)) put('href:' + rel(a.getAttribute('data-was-href') || now), v, 'Link: ' + v); else Ask.alert('Start the link with https:// or mailto:', { title: 'Check the link' }); }
      return true;
    }
    if (target.tagName === 'IMG') { editImage({ node: target, key: 'imgany:' + rel(target.getAttribute('data-was-src') || target.getAttribute('src')) }); return true; }
    if (!node || /^\d+$/.test(node.nodeValue.trim())) return false;
    var old = node.nodeValue.trim(), t = ((await Ask.prompt('Change the text, then save.', old, { title: 'Edit text', multiline: old.length > 50 })) || '').trim();
    if (t && t !== old) put('any:' + (node.edOld || old), t, '“' + old.slice(0, 40) + '” → “' + t.slice(0, 40) + '”');
    return true;
  }

  /* Demo reel video: i-upload o mag-paste ng link (YouTube, Vimeo, o direct .mp4). Naka-save sa history kaya may undo/redo. */
  (function () {
    var KEYV = 'video:demoreel';
    function embed(u) {
      var m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u);
      if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0';
      m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u);
      return m ? 'https://player.vimeo.com/video/' + m[1] : null;
    }
    function setup() {
      var v = document.querySelector('video.my-video');
      if (!v) return;
      var media = v, url = data[KEYV];
      if (url && /^https:\/\//.test(url)) {
        var em = embed(url);
        if (em) {
          media = document.createElement('iframe');
          media.src = em; media.className = 'my-video my-embed'; media.allowFullscreen = true; media.loading = 'lazy';
          media.setAttribute('allow', 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen');
          media.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;display:block';
          v.replaceWith(media);
        } else { v.removeAttribute('poster'); v.src = url; v.setAttribute('playsinline', ''); v.preload = 'metadata'; v.load(); }
      }
      if (!editing || media.parentNode.querySelector('.ed-video')) return;
      var btn = make('button', '🎬 Upload / change demo reel', 'ed-add ed-video', null);
      btn.type = 'button';
      media.parentNode.insertBefore(btn, media.nextSibling);
      function saved(next, note) { return save(next, note).then(function (ok) { if (ok) { try { sessionStorage.setItem('ed-toast', 'Demo reel updated ✓'); } catch (e) {} location.reload(); } }); }
      async function byLink() {
        var link = ((await Ask.prompt('Paste a YouTube or Vimeo link, or a direct .mp4 link.\nYouTube keeps the full quality and has no size limit.', '', { title: 'Video link', icon: '🔗', ok: 'Use link' })) || '').trim();
        if (!link) return;
        if (!/^https:\/\//i.test(link)) { Ask.alert('The link must start with https://', { title: 'Check the link' }); return; }
        if (!embed(link) && !/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(link) && !(await Ask.confirm('This does not look like a YouTube/Vimeo or .mp4 link. Use it anyway?', { title: 'Not sure about this link', ok: 'Use anyway' }))) return;
        var next = Object.assign({}, data); next[KEYV] = link;
        saved(next, 'New demo reel video (link)');
      }
      async function byFile() {
        var f = document.createElement('input'); f.type = 'file'; f.accept = 'video/*';
        f.onchange = async function () {
          var file = f.files[0];
          if (!file) return;
          var mb = file.size / 1048576;
          if (mb > 50) { Ask.alert('This video is ' + Math.round(mb) + ' MB. Uploads here are capped at 50 MB by the free Supabase plan.\n\nFor full quality, upload it to YouTube (Unlisted) and use "Paste a link" instead.', { title: 'Too big to upload' }); return; }
          if (!(await Ask.confirm(file.name + ' · ' + mb.toFixed(1) + ' MB', { title: 'Use this as your demo reel?', ok: 'Upload', icon: '🎬' }))) return;
          var name = 'reel-' + Date.now() + '-' + file.name.replace(/[^\w.]/g, ''), label = btn.textContent;
          btn.disabled = true; btn.textContent = 'Uploading… 0%';
          try {
            await fresh();
            await new Promise(function (ok, bad) {
              var x = new XMLHttpRequest();
              x.open('POST', URL_ + UP + name);
              x.setRequestHeader('apikey', KEY); x.setRequestHeader('Authorization', 'Bearer ' + token); x.setRequestHeader('Content-Type', file.type || 'video/mp4');
              x.upload.onprogress = function (e) { if (e.lengthComputable) btn.textContent = 'Uploading… ' + Math.round(e.loaded / e.total * 100) + '%'; };
              x.onload = function () { x.status < 300 ? ok() : bad(new Error(x.status + ' ' + x.responseText.slice(0, 200))); };
              x.onerror = function () { bad(new Error('Network error. Check your connection and try again.')); };
              x.send(file);
            });
            var next = Object.assign({}, data); next[KEYV] = PUB + name;
            await saved(next, 'New demo reel video');
          } catch (e) {
            var m = String(e.message);
            Ask.alert(/413|too large|exceeded/i.test(m) ? 'The video is bigger than the storage limit. Use "Paste a link" with YouTube for full quality.' : /mime|415|not supported/i.test(m) ? 'Storage does not accept this video type. Use an .mp4 file.' : /401|403|JWT|row-level/i.test(m) ? 'You are not allowed to upload. Log out of the admin, log in again, then retry.' : m, { title: 'Video did not upload' });
          }
          btn.disabled = false; btn.textContent = label;
        };
        f.click();
      }
      btn.onclick = async function () {
        var how = await Ask.choice('Uploads are limited to 50 MB. A link has no limit and keeps the full quality.', [{ label: '🔗 Paste a link (best quality)', value: 'link' }, { label: '📁 Upload a file (up to 50 MB)', value: 'file' }], { title: 'Add your demo reel', icon: '🎬' });
        if (how === 'link') byLink(); else if (how === 'file') byFile();
      };
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
  })();

  if (location.hash === '#edit' && !token) window.addEventListener('load', function () { Ask.alert('Log in to the admin first, then open this page again.', { title: 'Please log in' }); });
  if (!editing) return;
  window.addEventListener('load', function () {
    var map = new Map(), on = true;
    list.forEach(function (x) {
      if (!x.node.isConnected) return;
      var el = x.node;
      if (!x.img) { el = document.createElement('span'); x.node.parentNode.insertBefore(el, x.node); el.appendChild(x.node); }
      el.classList.add('ed'); map.set(el, x);
    });
    var root = document.documentElement;
    root.classList.add('editing');
    var bar = make('div', '', 'ed-bar', document.body);
    var un = make('button', '↶', 'ed-ic ed-undo', bar), re = make('button', '↷', 'ed-ic ed-redo', bar);
    var mode = make('button', '✏️ Editing', 'ed-mode', bar);
    var done = make('button', '✓ Finish', 'ed-finish', bar);
    un.type = re.type = mode.type = done.type = 'button';
    un.disabled = re.disabled = true; un.title = 'Undo last change'; re.title = 'Redo';
    var E = window.HistoryEngine, hrows = [], st = { undo: [], redo: [] };
    function hById(id) { return hrows.find(function (r) { return r.id === id; }); }
    if (E) E.load(page).then(function (r) { hrows = r; st = E.stacks(r); un.disabled = !st.undo.length; re.disabled = !st.redo.length;
      var u = hById(st.undo[0]), d = st.redo[0] && hById(st.redo[0].ref);
      if (u) un.title = 'Undo: ' + E.parse(u).text; if (d) re.title = 'Redo: ' + E.parse(d).text; }).catch(function () {});
    async function run(fn, msg) {
      un.disabled = re.disabled = true;
      try { var ok = await fn(); try { sessionStorage.setItem('ed-toast', ok ? msg : 'Nothing to change'); } catch (e) {} location.reload(); }
      catch (e) { Ask.alert(e.message, { title: 'Not done' }); }
    }
    un.onclick = async function () {
      var r = hById(st.undo[0]);
      if (r && await Ask.confirm(E.parse(r).text, { title: 'Undo this change?', ok: 'Undo', icon: '↶' })) run(function () { return E.undo(r); }, 'Undone ↶');
    };
    re.onclick = function () { var x = st.redo[0], r = x && hById(x.ref); if (r) run(function () { return E.redo(r, x.undoId); }, 'Redone ↷'); };
    document.body.classList.add('has-ed-bar');
    try { var tt = sessionStorage.getItem('ed-toast'); if (tt) { sessionStorage.removeItem('ed-toast'); Ask.toast(tt); } } catch (e) {}
    mode.onclick = function () {
      on = !on; root.classList.toggle('editing', on); bar.classList.toggle('browsing', !on);
      mode.textContent = on ? '✏️ Editing' : '👆 Browsing';
    };
    done.onclick = function () { location.href = 'poems-admin.html#pages'; };
    Array.prototype.forEach.call(document.querySelectorAll('.nav-links a'), function (a) { a.hash = 'edit'; });
    document.addEventListener('click', function (e) {
      if (!on || e.target.closest('.ask-back,.ed-bar,.ed-del,.ed-add,input[type=file]')) return;
      var el = e.target.closest('.ed');
      if (!el && !e.target.closest('a,button,input')) el = document.elementsFromPoint(e.clientX, e.clientY).find(function (n) { return n.tagName === 'IMG' && map.has(n); });
      var x = el && map.get(el);
      if (!x && e.target.closest(NO)) return;
      e.preventDefault(); e.stopPropagation();
      if (!x) editOther(e.target);
      else if (x.img) editImage(x);
      else if (el.closest('a[href]')) {
        Ask.confirm('Which one do you want to change?', { title: 'Link or text?', ok: 'The link', cancel: 'The text' }).then(function (isLink) { if (isLink) editOther(el.closest('a[href]')); else editText(x); });
      } else editText(x);
    }, true);
  });
})();
