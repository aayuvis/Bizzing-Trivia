/* bank.js — the questions, fetched as they are needed. One file is one topic at one level (bank/<topic>-<level>.js);
   index.js (small, on the first screen) says what exists. Script tags, not fetch, so the app also runs from a folder. */
(function () {
  'use strict';
  var got = {}, wait = {}, INDEX = window.BT_INDEX;
  function add(name, list) {
    var m = /^(.*)-(\d)$/.exec(name);
    list.forEach(function (x) { if (!x.s) x.s = name; var p = /^(.*)-(\d)$/.exec(x.s); x.th = p[1]; x.lv = +p[2]; });
    got[name] = list; return m;
  }
  function url(name) { return 'bank/' + name + '.js?v=' + ((INDEX.visual || []).some(function (t) { return t.id + '-1' === name; }) ? INDEX.vrev : INDEX.rev); }
  function one(name, tries) {
    if (got[name]) return Promise.resolve(got[name]);
    if (wait[name]) return wait[name];
    var p = new Promise(function (yes, no) {
      var s = document.createElement('script'); s.src = url(name);
      s.onload = function () { s.remove(); got[name] ? yes(got[name]) : no(new Error('empty: ' + name)); };
      s.onerror = function () { s.remove(); no(new Error('no file: ' + name)); };
      document.head.appendChild(s);
    }).catch(function (e) {             /* a phone drops a request now and then: ask twice more before giving up */
      if ((tries || 0) >= 2) throw e;
      return new Promise(function (r) { setTimeout(r, 400 * ((tries || 0) + 1)); }).then(function () { delete wait[name]; return one(name, (tries || 0) + 1); });
    });
    wait[name] = p; p.catch(function () {}).then(function () { delete wait[name]; });
    return p;
  }
  function need(names) { return Promise.all(names.map(function (n) { return one(n); })); }
  function files() { var l = []; INDEX.themes.forEach(function (t) { t.n.forEach(function (n, i) { l.push(t.id + '-' + (i + 1)); }); }); (INDEX.niche || []).concat(INDEX.visual || []).forEach(function (t) { l.push(t.id + '-1'); }); Object.keys(INDEX.pools).forEach(function (k) { l.push('pool-' + k); }); return l; }
  window.BT_BANK = { add: add, need: need, get: function (n) { return got[n] || null; }, url: url, files: files };
})();
