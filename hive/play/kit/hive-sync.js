/* hive-sync.js — the only file that talks to the Hive's server, and only when a parent has joined (household.cloud).
   Play never waits for it. What has not been sent is marked in the database, so closing the lid mid-send loses nothing:
   it goes next time. The server hands back whatever this device has not seen; a clash is combined, never overwritten. */
(function () {
  'use strict';
  var I = Hive._, P = Hive.plan, ON = document.documentElement.dataset.cloud === '1', timer = null, busy = false, again = false, wait = 0;
  function call(path, body) { return fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error); e.code = j.error; throw e; } return j; }); }); }
  function range(p) { return IDBKeyRange.bound(p, p + '\uffff'); }
  function sayState(o) { Object.assign(Cloud.state, o); dispatchEvent(new Event('hive-cloud')); }
  function joined() { return ON && Hive.live() && I.H().cloud; }

  /* what this child has that the server does not */
  function gather(id) {
    var o = { docs: [], marks: {}, coins: [], events: [], ver: null };
    return I.tx(['kv', 'coins', 'events'], 'readonly', function (t) {
      var kv = t.objectStore('kv'); kv.get('ver/' + id).onsuccess = function (e) { o.ver = e.target.result || { since: { coins: 0, events: 0 }, vers: {} }; };
      kv.openCursor(range('dirty/' + id + '/')).onsuccess = function (e) { var c = e.target.result; if (!c) return; var n = c.key.slice(('dirty/' + id + '/').length), m = c.value; kv.get('app/' + id + '/' + n).onsuccess = function (x) { if (x.target.result && o.docs.length < 10) { o.docs.push({ name: n, data: x.target.result }); o.marks[n] = m; } }; c.continue(); };
      ['coins', 'events'].forEach(function (s) { t.objectStore(s).index('kid').openCursor(IDBKeyRange.only(id)).onsuccess = function (e) { var c = e.target.result; if (!c) return; if (!c.value.s && o[s].length < 300) o[s].push(c.value); c.continue(); }; });
    }).then(function () { return o; });
  }
  function one(id, turn) {
    var kid = I.H().kids.filter(function (k) { return k.id === id; })[0]; if (!kid || turn > 12) return Promise.resolve();
    return gather(id).then(function (o) {
      return call('sync', { child: { id: kid.id, name: kid.name, band: kid.band, face: kid.face, faces: kid.faces, week: kid.week, at: kid.at || 0 }, known: !!kid.sent, docs: o.docs.map(function (d) { return { name: d.name, data: d.data, base: o.ver.vers[d.name] || 0 }; }), coins: o.coins.map(function (c) { return { id: c.id, app: c.app, d: c.d, n: c.n, why: c.why }; }), events: o.events.map(function (e) { return { id: e.id, app: e.app, d: e.d, at: e.at, step: String(e.step).slice(0, 60), right: e.right, of: e.of, note: String(e.note || '').slice(0, 80) }; }), since: o.ver.since, vers: o.ver.vers }).then(function (r) { return take(id, o, r).then(function (more) { if (more || r.more) return one(id, (turn || 0) + 1); }); }, function (e) { if (e.code === 'gone') return Hive.remove(id); throw e; });
    });
  }
  function take(id, o, r) {
    var more = o.coins.length === 300 || o.events.length === 300, ver = o.ver;
    return I.tx(['kv', 'coins', 'events'], 'readwrite', function (t) {
      var kv = t.objectStore('kv');
      ['coins', 'events'].forEach(function (s) { r[s].forEach(function (x) { ver.since[s] = Math.max(ver.since[s], x.seq); var st = t.objectStore(s), q = st.get(x.id); q.onsuccess = function () { var c = Object.assign({}, q.result, x, { kid: id, s: 1 }); delete c.seq; st.put(c); }; }); });
      r.docs.forEach(function (d) { ver.vers[d.name] = d.version; var dk = 'dirty/' + id + '/' + d.name, ak = 'app/' + id + '/' + d.name, q = kv.get(dk);
        q.onsuccess = function () { var mark = q.result; if (d.ok) { if (mark === o.marks[d.name]) kv.delete(dk); else more = true; return; }
          if (!mark) return kv.put(d.data, ak); var a = kv.get(ak); a.onsuccess = function () { more = true; if (!/\./.test(d.name)) kv.put(P.merge(d.name, a.result, d.data), ak); }; }; });   /* a clash: combine and send again. A small note such as today's plan keeps this device's */
      kv.put(ver, 'ver/' + id);
    }).then(function () { return I.change(function (h) { h.kids.forEach(function (k) { if (k.id !== id) return; k.sent = 1; if (r.child.at >= (k.at || 0)) Object.assign(k, r.child); }); }, true); }).then(function () { return more; });
  }
  /* children added or removed on another device */
  function family() {
    return call('family').then(function (f) {
      if (!f.agreed) { sayState({ info: f, need: 'agree' }); return false; }
      return I.change(function (h) { h.cloud = { family: f.family, kind: f.kind, who: f.who }; f.children.forEach(function (c) { if (!h.kids.some(function (k) { return k.id === c.id; })) { var k = P.child(c); if (k) { k.sent = 1; h.kids.push(k); } } }); }, true).then(function () { sayState({ info: f, need: null }); var gone = I.H().kids.filter(function (k) { return k.sent && !f.children.some(function (c) { return c.id === k.id; }); }); return gone.reduce(function (p, k) { return p.then(function () { return Hive.remove(k.id); }); }, Promise.resolve()); }).then(function () { return true; });
    });
  }
  function run(all) {
    if (!joined() || busy) { again = again || busy; return Promise.resolve(); } busy = true; clearTimeout(timer);
    var work = function () { return (all ? family() : Promise.resolve(true)).then(function (ok) { if (!ok) return; var cur = I.H().cur, ids = I.H().kids.map(function (k) { return k.id; }).sort(function (a) { return a === cur ? -1 : 1; }); return (all ? ids : ids.slice(0, 1)).reduce(function (p, id) { return p.then(function () { return one(id, 0); }); }, Promise.resolve()); }); };
    return (navigator.locks ? navigator.locks.request('hive-sync', work) : work()).then(function () { wait = 0; return I.pull().then(function () { var d = Hive.load(I.app()); if (Hive.merged && d) Hive.merged(d); return I.change(function (h) { if (h.cloud) h.cloud.at = Date.now(); }, true); }); }).then(function () { busy = false; sayState({ off: false }); if (Hive.heard) Hive.heard(); if (again) { again = false; soon(); } }, function (e) {
      busy = false; if (e.code === 'signin') return I.change(function (h) { h.cloud = null; h.lost = true; }, true).then(function () { sayState({ info: null, lost: true }); if (Hive.heard) Hive.heard(); });
      sayState({ off: true }); wait = Math.min(600000, Math.max(15000, wait * 2)); timer = setTimeout(function () { run(true); }, wait); });
  }
  function soon() { if (!joined()) return; clearTimeout(timer); timer = setTimeout(run, 1500); }

  /* joining: a child who played here before keeps it all. The same first name in the family is the same child; a child
     from some other family's visit gets a new id, so nothing can land in the wrong home. */
  function rekey(from, to) {
    return I.tx(['kv', 'coins', 'events'], 'readwrite', function (t) { var kv = t.objectStore('kv'), a = 'app/' + from + '/';
      kv.openCursor(range(a)).onsuccess = function (e) { var c = e.target.result; if (!c) return; var n = c.key.slice(a.length); kv.put(c.value, 'app/' + to + '/' + n); kv.put(I.uuid(), 'dirty/' + to + '/' + n); c.delete(); c.continue(); }; kv.delete(range('dirty/' + from + '/')); kv.delete('ver/' + from);
      ['coins', 'events'].forEach(function (s) { t.objectStore(s).index('kid').openCursor(IDBKeyRange.only(from)).onsuccess = function (e) { var c = e.target.result; if (!c) return; var v = c.value; v.kid = to; delete v.s; t.objectStore(s).put(v); c.continue(); }; }); })
      .then(function () { return I.change(function (h) { var old = h.kids.filter(function (k) { return k.id === from; })[0], there = h.kids.some(function (k) { return k.id === to; }); if (!old) return; if (there) h.kids = h.kids.filter(function (k) { return k.id !== from; }); else { old.id = to; delete old.sent; } if (h.cur === from) h.cur = to; }); });
  }
  function join() {
    return call('family').then(function (f) {
      if (!f.agreed) { sayState({ info: f, need: 'agree' }); return f; } var same = I.H().family === f.family;
      return I.H().kids.slice().reduce(function (p, k) { return p.then(function () { if (same && k.sent) return; var twin = f.children.filter(function (c) { return c.name.toLowerCase() === k.name.toLowerCase(); })[0]; if (twin && twin.id !== k.id) return rekey(k.id, twin.id); if (k.sent && !twin) return rekey(k.id, I.uuid()); }); }, Promise.resolve())
        .then(function () { return I.change(function (h) { h.cloud = { family: f.family, kind: f.kind, who: f.who }; h.family = f.family; h.lost = false; }); }).then(function () { sayState({ info: f, need: null, lost: false }); return run(true); }).then(function () { return f; });
    });
  }
  var Cloud = Hive.cloud = {
    on: ON, state: { info: null, need: null, off: false, lost: false }, call: call, join: join, now: function () { return run(true); }, joined: function () { return !!joined(); },
    at: function () { var c = I.H().cloud; return c && c.at || 0; }, kind: function () { var c = I.H().cloud; return c && c.kind; }, lost: function () { return ON && !!I.H().lost; },
    leave: function () { return call('device/leave').catch(function (e) { if (e.code !== 'signin') throw e; }).then(function () { return I.change(function (h) { h.cloud = null; }); }).then(function () { sayState({ info: null }); }); },
    label: function () { var u = navigator.userAgent, d = /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android phone' : 'Android tablet') : /CrOS/.test(u) ? 'Chromebook' : /Windows/.test(u) ? 'Windows computer' : /Macintosh/.test(u) ? 'Mac' : 'Computer'; return d; },
    /* an app opening with a connection takes the family's latest first, but never makes a child wait more than a moment */
    first: function () { return joined() && navigator.onLine ? Promise.race([run(true), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve(); }
  };
  Hive.changed = soon; Cloud.listen = function () { addEventListener('online', function () { wait = 0; run(true); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { if (timer) run(); } else if (joined() && Date.now() - Cloud.at() > 30000) run(true); }); }; Cloud.listen();
})();
