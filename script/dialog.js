/* Magandang popup na pamalit sa confirm / prompt / alert ng browser.
   Gamit: await Ask.confirm('Message', { title, ok, cancel, danger })
          await Ask.prompt('Label', 'current value', { title, ok, multiline })
          await Ask.alert('Message', { title }) */
(function () {
  var css = '' +
    '.ask-back{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(28,20,23,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .18s}' +
    '.ask-back.in{opacity:1}' +
    '.ask-box{--ak-bg:#fff7f8;--ak-ink:#3a2a31;--ak-soft:#7d646c;--ak-line:#e2bcc5;--ak-rose:#a9606f;--ak-field:#fbeaee;width:min(400px,100%);box-sizing:border-box;padding:26px 22px 20px;border-radius:26px;background:var(--ak-bg);color:var(--ak-ink);border:1px solid var(--ak-line);box-shadow:0 0 0 5px var(--ak-bg),0 0 0 6px var(--ak-line),0 24px 60px rgba(60,20,35,.35);font-family:"DM Sans",system-ui,sans-serif;transform:translateY(14px) scale(.97);transition:transform .2s cubic-bezier(.2,.9,.3,1.2);text-align:center}' +
    'html[data-theme="dark"] .ask-box{--ak-bg:#2a1f24;--ak-ink:#f7eaee;--ak-soft:#c9aeb6;--ak-line:#6d525b;--ak-rose:#d49aa9;--ak-field:#1d1417}' +
    '.ask-back.in .ask-box{transform:none}' +
    '.ask-icon{width:46px;height:46px;margin:0 auto 10px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.35rem;background:var(--ak-field);border:1px solid var(--ak-line)}' +
    '.ask-title{margin:0 0 6px;font:italic 600 1.7rem/1.1 "Cormorant Garamond",Georgia,serif;color:var(--ak-ink)}' +
    '.ask-msg{margin:0 0 4px;font-size:.92rem;line-height:1.55;color:var(--ak-soft);white-space:pre-line;word-break:break-word}' +
    '.ask-field{display:block;width:100%;box-sizing:border-box;margin:14px 0 0;padding:12px 14px;border-radius:14px;border:1px solid var(--ak-line);background:var(--ak-field);color:var(--ak-ink);font:500 .98rem "DM Sans",system-ui,sans-serif;outline:0;resize:vertical}' +
    '.ask-field:focus{border-color:var(--ak-rose);box-shadow:0 0 0 3px color-mix(in srgb,var(--ak-rose) 28%,transparent)}' +
    '.ask-row{display:flex;gap:10px;margin-top:20px}' +
    '.ask-row button{flex:1;padding:12px 10px;border-radius:999px;font:700 .9rem "DM Sans",system-ui,sans-serif;cursor:pointer;border:1px solid var(--ak-line);background:transparent;color:var(--ak-ink);-webkit-text-fill-color:var(--ak-ink);transition:transform .12s,filter .12s}' +
    '.ask-row button:active{transform:scale(.96)}' +
    '.ask-box .ask-row button{background:transparent!important;box-shadow:none!important;border-radius:999px!important;color:var(--ak-ink)!important;-webkit-text-fill-color:var(--ak-ink)!important;border:1px solid var(--ak-line)!important}' +
    '.ask-box .ask-row .ask-ok{background:var(--ak-rose)!important;border-color:var(--ak-rose)!important;color:#fff!important;-webkit-text-fill-color:#fff!important}' +
    '.ask-box.danger .ask-row .ask-ok{background:#b4435a!important;border-color:#b4435a!important}' +
    '.ask-box.danger .ask-icon{background:#fbe3e8;border-color:#e7a5b3}' +
    '.ask-col{display:flex;flex-direction:column;gap:10px;margin-top:18px}' +
    '.ask-col button{padding:13px 10px;border-radius:999px!important;font:700 .92rem "DM Sans",system-ui,sans-serif;cursor:pointer;background:transparent!important;box-shadow:none!important;color:var(--ak-ink)!important;-webkit-text-fill-color:var(--ak-ink)!important;border:1px solid var(--ak-line)!important}' +
    '.ask-col .ask-ok{background:var(--ak-rose)!important;border-color:var(--ak-rose)!important;color:#fff!important;-webkit-text-fill-color:#fff!important}' +
    '.ask-col .ask-skip{border:0!important;opacity:.7;font-weight:600}' +
    '.ask-toast{position:fixed;left:50%;bottom:92px;z-index:100001;transform:translate(-50%,16px);max-width:calc(100vw - 32px);padding:12px 20px;border-radius:999px;background:#2d2226;color:#fff;border:1px solid #d9aeb9;font:600 .88rem "DM Sans",system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3);opacity:0;transition:.25s;pointer-events:none}' +
    '.ask-toast.in{opacity:1;transform:translate(-50%,0)}';
  var tag = document.createElement('style'); tag.textContent = css; document.head.appendChild(tag);

  function build(o) {
    return new Promise(function (resolve) {
      var back = document.createElement('div'), box = document.createElement('div'), field = null;
      back.className = 'ask-back'; box.className = 'ask-box' + (o.danger ? ' danger' : '');
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      function add(tagName, cls, text) { var e = document.createElement(tagName); e.className = cls; if (text != null) e.textContent = text; box.appendChild(e); return e; }
      add('div', 'ask-icon', o.icon || '✿');
      add('h3', 'ask-title', o.title || '');
      if (o.message) add('p', 'ask-msg', o.message);
      if (o.prompt) {
        field = document.createElement(o.multiline ? 'textarea' : 'input');
        field.className = 'ask-field'; field.value = o.value || ''; if (o.multiline) field.rows = 4;
        box.appendChild(field);
      }
      var row = add('div', 'ask-row'), cancel = null, ok = document.createElement('button');
      if (!o.single) { cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = o.cancel || 'Cancel'; row.appendChild(cancel); }
      ok.type = 'button'; ok.className = 'ask-ok'; ok.textContent = o.ok || 'OK'; row.appendChild(ok);
      back.appendChild(box); document.body.appendChild(back);
      requestAnimationFrame(function () { back.classList.add('in'); });
      var prevFocus = document.activeElement;
      function done(v) {
        document.removeEventListener('keydown', key, true);
        back.classList.remove('in');
        setTimeout(function () { back.remove(); try { prevFocus && prevFocus.focus && prevFocus.focus(); } catch (e) {} }, 180);
        resolve(v);
      }
      function accept() { done(field ? field.value : true); }
      function key(e) {
        if (e.key === 'Escape') { e.stopPropagation(); done(field ? null : (o.single ? true : false)); }
        else if (e.key === 'Enter' && !(o.multiline && !e.ctrlKey)) { e.preventDefault(); e.stopPropagation(); accept(); }
      }
      document.addEventListener('keydown', key, true);
      ok.onclick = accept;
      if (cancel) cancel.onclick = function () { done(field ? null : false); };
      back.addEventListener('mousedown', function (e) { if (e.target === back && !o.single) done(field ? null : false); });
      setTimeout(function () { if (field) { field.focus(); field.select(); } else ok.focus(); }, 30);
    });
  }
  function opts(base, extra) { return Object.assign({}, base, extra || {}); }

  window.Ask = {
    confirm: function (message, o) { return build(opts({ message: message, title: 'Are you sure?', icon: '❀', ok: 'Yes' }, o)); },
    del: function (message, o) { return build(opts({ message: message, title: 'Delete this?', icon: '🗑', ok: 'Delete', danger: true }, o)); },
    prompt: function (label, value, o) { return build(opts({ prompt: true, message: label, value: value, title: 'Edit', icon: '✎', ok: 'Save' }, o)); },
    choice: function (message, options, o) {
      return new Promise(function (resolve) {
        var back = document.createElement('div'), box = document.createElement('div');
        back.className = 'ask-back'; box.className = 'ask-box';
        function add(tag, cls, text) { var e = document.createElement(tag); e.className = cls; if (text != null) e.textContent = text; box.appendChild(e); return e; }
        add('div', 'ask-icon', (o && o.icon) || '✿'); add('h3', 'ask-title', (o && o.title) || 'Choose'); if (message) add('p', 'ask-msg', message);
        var col = add('div', 'ask-col');
        function done(v) { back.classList.remove('in'); setTimeout(function () { back.remove(); }, 180); document.removeEventListener('keydown', key, true); resolve(v); }
        function key(e) { if (e.key === 'Escape') { e.stopPropagation(); done(null); } }
        document.addEventListener('keydown', key, true);
        options.forEach(function (op, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = op.label; if (i === 0) b.className = 'ask-ok'; b.onclick = function () { done(op.value); }; col.appendChild(b); });
        var c = document.createElement('button'); c.type = 'button'; c.className = 'ask-skip'; c.textContent = 'Cancel'; c.onclick = function () { done(null); }; col.appendChild(c);
        back.appendChild(box); document.body.appendChild(back);
        back.addEventListener('mousedown', function (e) { if (e.target === back) done(null); });
        requestAnimationFrame(function () { back.classList.add('in'); });
      });
    },
    toast: function (message) {
      document.querySelectorAll('.ask-toast').forEach(function (o) { o.remove(); }); var t = document.createElement('div'); t.className = 'ask-toast'; t.textContent = message; document.body.appendChild(t);
      requestAnimationFrame(function () { t.classList.add('in'); });
      setTimeout(function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 300); }, 2200);
    },
    alert: function (message, o) { return build(opts({ message: message, title: 'Notice', icon: '✿', single: true }, o)); }
  };
})();
