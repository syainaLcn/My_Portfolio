/* Projects tab ng admin: add, edit, delete. Gamit ang login ng poem admin. */
(function () {
  var URL_ = 'https://xbdjigqrhsptepibvmgq.supabase.co', KEY = 'sb_publishable_1F9D8VbT7O7V6TN_Hx07gw_R0IrJIrA';
  var $ = function (id) { return document.getElementById(id); }, editing = null, oldImg = null;
  var F = ['title', 'tag', 'description', 'link', 'link_label', 'link2', 'link2_label', 'design'];
  function token() { try { return JSON.parse(localStorage.getItem('fow_session')).access; } catch (e) { return ''; } }
  function H(extra) { return Object.assign({ apikey: KEY, Authorization: 'Bearer ' + token() }, extra || {}); }
  function say(t) { $('p_msg').textContent = t; }
  function reset() { editing = oldImg = null; F.concat('img').forEach(function (k) { $('p_' + k).value = ''; }); $('p_save').textContent = 'Add project'; $('p_cancel').hidden = true; }

  async function load() {
    var r = await fetch(URL_ + '/rest/v1/projects?select=*&order=created_at.desc', { headers: H() });
    if (!r.ok) return say('Could not load. Run projects.sql in Supabase first.');
    var rows = await r.json(), box = $('p_list');
    box.textContent = rows.length ? '' : 'No projects added here yet.';
    rows.forEach(function (x) {
      var row = document.createElement('div'), name = document.createElement('span');
      row.className = 'p-row'; name.textContent = x.title; row.appendChild(name);
      ['Edit', 'Delete'].forEach(function (label) {
        var b = document.createElement('button'); b.className = 'ghost'; b.textContent = label;
        b.onclick = async function () {
          if (label === 'Edit') {
            editing = x.id; oldImg = x.image_url; F.forEach(function (k) { $('p_' + k).value = x[k] || ''; });
            $('p_save').textContent = 'Save changes'; $('p_cancel').hidden = false; $('p_title').scrollIntoView();
            return;
          }
          if (!(await Ask.del('Delete "' + x.title + '"?\nYou can bring it back in History.', { title: 'Delete project?' }))) return;
          try { await SiteHistory('project', { id: x.id, target: x }, 'Deleted ' + x.title); } catch (e) { return say(e.message); }
          var d = await fetch(URL_ + '/rest/v1/projects?id=eq.' + x.id, { method: 'DELETE', headers: H() });
          say(d.ok ? 'Deleted.' : 'Not deleted. Please log in again.'); load();
        };
        row.appendChild(b);
      });
      box.appendChild(row);
    });
  }

  async function save() {
    var data = {}, file = $('p_img').files[0];
    F.forEach(function (k) { data[k] = $('p_' + k).value.trim() || null; });
    if (!data.title || !data.description) return say('Add a title and description.');
    if (!(await Ask.confirm('"' + data.title + '"', { title: editing ? 'Save your changes?' : 'Add this project?', ok: editing ? 'Save' : 'Add' }))) return;
    $('p_save').disabled = true; say('Saving…');
    try {
      data.image_url = oldImg;
      if (file) {
        var name = 'project-' + Date.now() + '.jpg';
        var up = await fetch(URL_ + '/storage/v1/object/portfolio-assets/uploads/' + name, { method: 'POST', headers: H({ 'Content-Type': 'image/jpeg' }), body: await shrinkImage(file) });
        if (!up.ok) throw new Error('The picture did not upload.');
        data.image_url = URL_ + '/storage/v1/object/public/portfolio-assets/uploads/' + name;
      }
      var old = editing ? (await (await fetch(URL_ + '/rest/v1/projects?id=eq.' + editing, { headers: H() })).json())[0] : null;
      var r = await fetch(URL_ + '/rest/v1/projects' + (editing ? '?id=eq.' + editing : ''), {
        method: editing ? 'PATCH' : 'POST', headers: H({ 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify(data) });
      var saved = r.ok ? await r.json() : [];
      if (!saved.length) throw new Error('Not saved. Check projects.sql or log in again.');
      await SiteHistory('project', { id: saved[0].id, target: old }, (old ? 'Edited ' : 'Added ') + data.title + ' (restore undoes this)');
      reset(); say('Saved. It is now on the Projects page.'); load();
    } catch (e) { say(e.message); }
    $('p_save').disabled = false;
  }

  document.addEventListener('DOMContentLoaded', function () {
    (window.ProjectDesigns || []).forEach(function (k) { $('p_design').add(new Option(k, k)); });
    $('p_save').onclick = save;
    $('p_cancel').onclick = reset;
    document.addEventListener('click', function (e) { if (e.target.dataset && e.target.dataset.t === 'projects') load(); });
  });
})();
