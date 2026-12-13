/* Pages editor, confirmation, history, restore, light/dark */
(function () {
  var URL_ = 'https://xbdjigqrhsptepibvmgq.supabase.co', KEY = 'sb_publishable_1F9D8VbT7O7V6TN_Hx07gw_R0IrJIrA';
  var $ = function (id) { return document.getElementById(id); }, current = {};
  var THEME_KEY = 'lucena-theme';
  var NAMES = { index: 'Home', about: 'About', skill: 'Skills', projects: 'Projects', poems: 'Poems' };
  function H(x) { var t = ''; try { t = JSON.parse(localStorage.getItem('fow_session')).access; } catch (e) {} return Object.assign({ apikey: KEY, Authorization: 'Bearer ' + t }, x || {}); }
  async function api(path, method, body, prefer) {
    var r = await fetch(URL_ + '/rest/v1/' + path, { method: method || 'GET', headers: H({ 'Content-Type': 'application/json', Prefer: prefer || 'return=representation' }), body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error('Failed. Run supabase.sql in Supabase, or log in again.');
    return r.status === 204 ? [] : r.json();
  }
  function log(page, data, note) { return api('site_history', 'POST', { page: page, data: data, note: note.slice(0, 300) }); }
  window.SiteHistory = log;
  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  async function skills(change, note) {
    try {
      var rows = await api('site_history?select=data&page=eq.skill&order=id.desc&limit=1'), data = rows[0] ? rows[0].data : {};
      if (change) { change(data); await log('skill', data, note); $('s_msg').textContent = 'Saved. It is on the Skills page.'; }
      var box = $('s_list'), added = data.add || [];
      box.textContent = added.length ? '' : 'No skills added yet.';
      added.forEach(function (s, i) {
        var line = el('div', '', 'p-row'), b = el('button', 'Delete', 'ghost');
        line.append(el('span', s.n + ' (' + s.p + '%)'), b); box.appendChild(line);
        b.onclick = function () {
          Ask.del('Do you really want to delete "' + s.n + '"?').then(function (yes) { if (yes) skills(function (d) { d.add = d.add.filter(function (a) { return a.n !== s.n || a.c !== s.c; }); }, 'Deleted skill ' + s.n); });
        };
      });
    } catch (e) { $('s_msg').textContent = e.message; }
  }
  async function addSkill() {
    var n = $('s_name').value.trim(), p = parseInt($('s_pct').value, 10), c = +$('s_cat').value;
    if (!n || !(p >= 0 && p <= 100)) { $('s_msg').textContent = 'Enter a name and a level from 0 to 100.'; return; }
    if (!(await Ask.confirm('Add ' + n + ' at ' + p + '%?', { title: 'Add skill', ok: 'Add' }))) return;
    skills(function (d) { delete d['del:' + n]; d.add = (d.add || []).concat({ c: c, n: n, p: p }); }, 'Added skill ' + n);
    $('s_name').value = $('s_pct').value = '';
  }

  var HF = { q: '', page: 'all', when: 'all' }, HROWS = [], HST = { undo: [], redo: [] };
  var HPAGES = [['all', 'All'], ['index', 'Home'], ['about', 'About'], ['skill', 'Skills'], ['projects', 'Projects page'], ['poems', 'Poems page'], ['project', 'Added projects']];
  var WHEN = [['all', 'Any time'], ['today', 'Today'], ['week', 'Last 7 days'], ['month', 'Last 30 days']];
  var E = window.HistoryEngine;
  function byId(id) { return HROWS.find(function (r) { return r.id === id; }); }
  function label(row) { return (NAMES[row.page] || 'Project') + ': ' + E.parse(row).text; }

  async function doUndo(row) {
    if (!(await Ask.confirm(E.parse(row).text || 'Go back to how it was before this change?', { title: 'Undo this change?', ok: 'Undo', icon: '↶' }))) return;
    try {
      if (await E.undo(row)) Ask.toast('Undone ↶ — you can Redo it'); else Ask.toast('Already like that — nothing to undo');
      history_();
    } catch (e) { Ask.alert(e.message, { title: 'Could not undo' }); }
  }
  async function doRedo(row, undoId) {
    try {
      if (await E.redo(row, undoId)) Ask.toast('Redone ↷'); else Ask.toast('Already like that — nothing to redo');
      history_();
    } catch (e) { Ask.alert(e.message, { title: 'Could not redo' }); }
  }
  async function doReset(p) {
    if (!(await Ask.confirm('Everything you changed on the ' + NAMES[p] + ' page will go back to the original.\nThis is saved in History, so you can undo it.', { title: 'Back to the original?', ok: 'Reset', icon: '↶', danger: true }))) return;
    try { Ask.toast((await E.reset(p, NAMES[p])) ? 'Reset ✓' : 'Already original'); history_(); } catch (e) { Ask.alert(e.message, { title: 'Could not reset' }); }
  }

  function hMatch(row) {
    if (HF.page !== 'all' && row.page !== HF.page) return false;
    if (HF.when !== 'all') {
      var age = (Date.now() - new Date(row.created_at).getTime()) / 864e5;
      if (age > { today: 1, week: 7, month: 30 }[HF.when]) return false;
    }
    var q = HF.q.trim().toLowerCase();
    return !q || ((row.note || '') + ' ' + (NAMES[row.page] || 'Project') + ' ' + new Date(row.created_at).toLocaleString()).toLowerCase().indexOf(q) > -1;
  }

  function hTop() {
    var u = HST.undo[0] && byId(HST.undo[0]), r = HST.redo[0] && byId(HST.redo[0].ref);
    var bu = $('hist_undo'), br = $('hist_redo');
    if (!bu) return;
    bu.disabled = !u; br.disabled = !r;
    bu.title = u ? 'Undo: ' + label(u) : 'Nothing to undo';
    br.title = r ? 'Redo: ' + label(r) : 'Nothing to redo';
    $('hist_next').textContent = u ? 'Next undo: ' + label(u) : (r ? 'Next redo: ' + label(r) : '');
    $('hist_next').title = $('hist_next').textContent;
  }

  function hRender() {
    var list = $('hist_list'), shown = HROWS.filter(hMatch);
    $('hist_count').textContent = HROWS.length ? shown.length + ' of ' + HROWS.length + ' changes' : '';
    hTop();
    list.textContent = '';
    if (!shown.length) { list.appendChild(el('p', HROWS.length ? 'Nothing matches. Try another word or clear the filters.' : 'No changes yet.', 'hist-empty')); return; }
    shown.forEach(function (row) {
      var p = E.parse(row), line = el('div', '', 'p-row hist-row hist-' + p.kind), info = el('span', '', 'hist-info'), head = el('small', '', 'hist-when');
      var tag = el('em', p.kind === 'undo' ? 'Undo' : p.kind === 'redo' ? 'Redo' : 'Edit', 'hist-tag t-' + p.kind);
      var redoable = HST.redo.find(function (x) { return x.ref === row.id; });
      head.append(tag, document.createTextNode(' ' + new Date(row.created_at).toLocaleString() + ' · ' + (NAMES[row.page] || 'Project')));
      info.append(head, el('span', p.text, 'hist-note'));
      if (redoable) info.append(el('small', 'Undone — tap Redo to bring it back', 'hist-state'));
      line.appendChild(info);
      if (p.kind === 'edit') {
        var b;
        if (HST.undo.indexOf(row.id) > -1) { b = el('button', '↶ Restore', 'ghost hist-btn'); b.onclick = function () { doUndo(row); }; }
        else if (redoable) { b = el('button', '↷ Redo', 'ghost hist-btn'); b.onclick = function () { doRedo(row, redoable.undoId); }; }
        if (b) line.appendChild(b);
      }
      list.appendChild(line);
    });
  }

  function hChips() {
    document.querySelectorAll('#hist_pages button').forEach(function (b) { b.classList.toggle('on', b.dataset.p === HF.page); });
  }

  function hBuild(box) {
    box.textContent = '';
    var acts = el('div', '', 'hist-acts'), bu = el('button', '↶ Undo', 'hist-act'), br = el('button', '↷ Redo', 'hist-act'), nxt = el('small', '', 'hist-next');
    bu.id = 'hist_undo'; br.id = 'hist_redo'; nxt.id = 'hist_next'; bu.type = br.type = 'button';
    bu.onclick = function () { var r = HST.undo[0] && byId(HST.undo[0]); if (r) doUndo(r); };
    br.onclick = function () { var x = HST.redo[0], r = x && byId(x.ref); if (r) doRedo(r, x.undoId); };
    acts.append(bu, br, nxt);
    var bar = el('div', '', 'hist-bar'), q = el('input', '', 'hist-search'), clear = el('button', '✕', 'hist-clear'), chips = el('div', '', 'hist-chips'), sel = el('select', '', 'hist-when-sel');
    q.type = 'search'; q.placeholder = 'Search changes…'; q.value = HF.q; q.id = 'hist_q';
    clear.type = 'button'; clear.title = 'Clear filters';
    q.oninput = function () { HF.q = q.value; hRender(); };
    clear.onclick = function () { HF = { q: '', page: 'all', when: 'all' }; q.value = ''; sel.value = 'all'; hChips(); hRender(); };
    chips.id = 'hist_pages';
    HPAGES.forEach(function (c) {
      var b = el('button', c[1], 'hist-chip'); b.type = 'button'; b.dataset.p = c[0];
      b.onclick = function () { HF.page = c[0]; hChips(); hRender(); };
      chips.appendChild(b);
    });
    WHEN.forEach(function (w) { sel.appendChild(new Option(w[1], w[0])); });
    sel.value = HF.when; sel.onchange = function () { HF.when = sel.value; hRender(); };
    var top = el('div', '', 'hist-top'); top.append(q, clear);
    var meta = el('div', '', 'hist-meta'); meta.append(sel, el('small', '', 'hist-count'));
    meta.lastChild.id = 'hist_count';
    bar.append(top, chips, meta);
    var list = el('div'); list.id = 'hist_list';
    var orig = el('div', '', 'hist-orig'); orig.appendChild(el('small', 'Start over — put a whole page back to how it first was'));
    Object.keys(NAMES).forEach(function (p) {
      var b = el('button', 'Original ' + NAMES[p], 'ghost'); b.onclick = function () { doReset(p); };
      orig.appendChild(b);
    });
    box.append(acts, bar, list, orig);
    hChips();
  }

  async function history_() {
    var box = $('pg_history');
    try {
      HROWS = await E.load();
      HST = E.stacks(HROWS);
      if (!$('hist_list')) hBuild(box);
      hRender();
    } catch (e) { box.textContent = e.message; }
  }

  function theme(m) { document.documentElement.setAttribute('data-theme', m); $('themeBtn').textContent = m === 'dark' ? '☀ Light' : '☾ Dark'; try { localStorage.setItem(THEME_KEY, m); } catch (e) {} }
  document.addEventListener('DOMContentLoaded', function () {
    var saved; try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    theme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    $('themeBtn').onclick = function () { theme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); };
    $('s_save').onclick = addSkill;
    var want = (location.hash || '').slice(1), btn = want && document.querySelector('[data-t="' + want + '"]');
    if (btn) setTimeout(function () { btn.click(); }, 0);
    document.addEventListener('click', function (e) {
      var t = e.target.dataset && e.target.dataset.t;
      if (t === 'history') history_();
      if (t === 'skills') skills();
    });
  });
})();
