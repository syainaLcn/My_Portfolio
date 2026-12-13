/* Undo / Redo engine. Lahat ng binago, ng Undo, at ng Redo ay naka-save bilang sariling row sa Supabase (site_history),
   kaya may bakas ang lahat at puwede mong ibalik anumang oras.
   Note format: "Undid [#12] text" / "Redid [#12] text"  (#12 = ang row na binago ng undo/redo) */
(function () {
  var URL_ = 'https://xbdjigqrhsptepibvmgq.supabase.co', KEY = 'sb_publishable_1F9D8VbT7O7V6TN_Hx07gw_R0IrJIrA';
  function session() { try { return JSON.parse(localStorage.getItem('fow_session')) || {}; } catch (e) { return {}; } }
  async function fresh() {
    var s = session();
    if (!s.refresh || s.exp > Date.now() / 1000 + 60) return;
    var r = await fetch(URL_ + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh }) });
    if (!r.ok) return;
    var d = await r.json();
    localStorage.setItem('fow_session', JSON.stringify({ access: d.access_token, refresh: d.refresh_token, exp: d.expires_at || Math.floor(Date.now() / 1000) + d.expires_in }));
  }
  async function rest(path, method, body, prefer) {
    await fresh();
    var r = await fetch(URL_ + '/rest/v1/' + path, { method: method || 'GET', headers: { apikey: KEY, Authorization: 'Bearer ' + (session().access || ''), 'Content-Type': 'application/json', Prefer: prefer || 'return=representation' }, body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error('Failed. Log in again in the admin, or run supabase.sql.');
    return r.status === 204 ? [] : r.json();
  }
  function log(page, data, note) { return rest('site_history', 'POST', { page: page, data: data, note: String(note || '').slice(0, 300) }); }

  function parse(row) {
    var m = /^(Undid|Redid) \[#(\d+)\] ?([\s\S]*)$/.exec(row.note || '');
    if (m) return { kind: m[1] === 'Undid' ? 'undo' : 'redo', ref: +m[2], text: m[3] };
    return { kind: 'edit', text: (row.note || '').replace(/^Restored: /, '') };
  }
  /* alin ang puwedeng i-undo (newest first) at alin ang puwedeng i-redo */
  function stacks(rows) {
    var asc = rows.slice().sort(function (a, b) { return a.id - b.id; }), U = [], R = [];
    asc.forEach(function (r) {
      var p = parse(r), i;
      if (p.kind === 'edit') { U.push(r.id); R = []; }
      else if (p.kind === 'undo') { i = U.indexOf(p.ref); if (i > -1) { U.splice(i, 1); R.push({ ref: p.ref, undoId: r.id }); } }
      else { i = R.findIndex(function (x) { return x.ref === p.ref; }); if (i > -1) { R.splice(i, 1); U.push(p.ref); } }
    });
    return { undo: U.reverse(), redo: R.reverse() };
  }
  async function load(page) {
    return rest('site_history?select=*&order=id.desc&limit=500' + (page ? '&page=eq.' + page : ''));
  }
  function diffApply(now, before, after, forward) {
    var next = Object.assign({}, now), from = forward ? before : after, to = forward ? after : before;
    Object.keys(Object.assign({}, before, after)).forEach(function (k) {
      if (JSON.stringify(from[k]) === JSON.stringify(to[k])) return;
      if (k in to) next[k] = to[k]; else delete next[k];
    });
    return next;
  }
  async function pageNext(row, forward) {
    var q = 'site_history?select=data&page=eq.' + row.page;
    var prev = await rest(q + '&id=lt.' + row.id + '&order=id.desc&limit=1');
    var latest = await rest(q + '&order=id.desc&limit=1');
    var now = latest[0] ? latest[0].data : {};
    var next = diffApply(now, prev[0] ? prev[0].data : {}, row.data || {}, forward);
    return JSON.stringify(next) === JSON.stringify(now) ? null : next;
  }
  async function putProject(id, state) {
    if (state) await rest('projects?on_conflict=id', 'POST', state, 'return=representation,resolution=merge-duplicates');
    else await rest('projects?id=eq.' + id, 'DELETE');
  }
  /* true = nagbago, false = walang binago */
  async function undo(row) {
    var p = parse(row), note = 'Undid [#' + row.id + '] ' + p.text;
    if (row.page === 'project') {
      var d = row.data, now = await rest('projects?id=eq.' + d.id);
      await putProject(d.id, d.target);
      await log('project', { id: d.id, before: now[0] || null, target: now[0] || null, after: d.target }, note);
      return true;
    }
    var next = await pageNext(row, false);
    if (!next) return false;
    await log(row.page, next, note); return true;
  }
  async function redo(row, undoId) {
    var p = parse(row), note = 'Redid [#' + row.id + '] ' + p.text;
    if (row.page === 'project') {
      var u = (await rest('site_history?select=*&id=eq.' + undoId))[0];
      if (!u) return false;
      var d = u.data, now = await rest('projects?id=eq.' + d.id);
      await putProject(d.id, d.target);
      await log('project', { id: d.id, before: now[0] || null, target: now[0] || null, after: d.target }, note);
      return true;
    }
    var next = await pageNext(row, true);
    if (!next) return false;
    await log(row.page, next, note); return true;
  }
  async function reset(page, name) {
    var latest = await rest('site_history?select=data&page=eq.' + page + '&order=id.desc&limit=1');
    if (!latest[0] || !Object.keys(latest[0].data || {}).length) return false;
    await log(page, {}, 'Reset ' + name + ' page to the original'); return true;
  }
  window.HistoryEngine = { load: load, stacks: stacks, parse: parse, undo: undo, redo: redo, reset: reset };
})();
