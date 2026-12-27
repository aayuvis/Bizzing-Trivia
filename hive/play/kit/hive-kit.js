/* hive-kit.js — the only way an app reaches the Hive. Seven calls: who, can, next, record, load/save, earn/spend, bar.
   Everything is kept in one IndexedDB database on this device, with a drawer for each app and child, so play never
   waits for the network. Nothing here sends anything: hive-sync.js does, once a parent has joined. Call Hive.ready(app) first; after it, every call answers at once from memory.
   Coins and events are separate rows with their own ids, never a running total, so two open tabs cannot undo each
   other and a later sync can send a row twice without counting it twice. */
(function () {
  'use strict';
  var P = window.HivePlan, CONFIG = { paywall: false }, db = null, app = 'hive', H = null, drawers = {}, coins = [], events = [], pass = null, waits = [], writes = 0, held = null;
  var chan = null; try { chan = new BroadcastChannel('hive'); } catch (e) {}
  function fresh() { return { v: 1, kids: [], cur: null, pin: null, prefs: { look: 'auto', sound: true, read: 'auto' }, cloud: null }; }
  function uuid() { return crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, function (c) { return (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16); }); }

  /* ------------------------------------------------------------ the database */
  function open() { return new Promise(function (ok, no) { var r = indexedDB.open('bizzing-hive', 1); r.onupgradeneeded = function () { var d = r.result; d.createObjectStore('kv'); d.createObjectStore('coins', { keyPath: 'id' }).createIndex('kid', 'kid'); d.createObjectStore('events', { keyPath: 'id' }).createIndex('kid', 'kid'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; r.onblocked = function () { no(new Error('blocked')); }; }); }
  function tx(stores, mode, f) { if (!db) return Promise.resolve(); var p = new Promise(function (ok, no) { var t = db.transaction(stores, mode), out; t.oncomplete = function () { ok(out && out.result !== undefined ? out.result : undefined); }; t.onerror = t.onabort = function () { no(t.error); }; out = f(t); }); if (mode === 'readwrite') { writes++; p = p.catch(function () { Hive.saves = false; dispatchEvent(new Event('hive-nosave')); }); waits.push(p); p.then(function () { waits.splice(waits.indexOf(p), 1); }); } return p; }
  function get(k) { return tx(['kv'], 'readonly', function (t) { return t.objectStore('kv').get(k); }); }
  function put(k, v) { v = JSON.parse(JSON.stringify(v)); return tx(['kv'], 'readwrite', function (t) { t.objectStore('kv').put(v, k); }); }
  /* a drawer and the note that it has not been sent are written together, so neither can exist without the other */
  function putDoc(id, name, v) { v = JSON.parse(JSON.stringify(v)); tx(['kv'], 'readwrite', function (t) { var s = t.objectStore('kv'); s.put(v, 'app/' + id + '/' + name); s.put(uuid(), 'dirty/' + id + '/' + name); }).then(told); }
  function rows(store, kid) { return tx([store], 'readonly', function (t) { return t.objectStore(store).index('kid').getAll(kid); }); }
  function told() { if (chan) chan.postMessage('changed'); if (Hive.changed) Hive.changed(); }
  /* the household is read, changed and written in one step, so a second tab's change is never lost */
  function change(f, quiet) { f(H); if (!db) return Promise.resolve(); return tx(['kv'], 'readwrite', function (t) { var s = t.objectStore('kv'), r = s.get('household'); r.onsuccess = function () { var h = r.result || fresh(); f(h); s.put(h, 'household'); H = h; }; }).then(quiet ? function () { if (chan) chan.postMessage('changed'); } : told); }

  /* read everything again, off to one side, and swap it in whole. Memory is never empty while the reading goes on: an app that
     asked at that moment once saw no coins and no record. If something was written meanwhile, read once more. */
  function pull() { var w = writes; return read().then(function (n) { if (w !== writes) return pull(); H = n.H; held = n.id; drawers = n.drawers; coins = n.coins; events = n.events; pass = n.pass; }); }
  function read() {
    return get('household').then(function (h) { var n = { H: h && h.v === 1 ? h : fresh(), drawers: {}, coins: [], events: [], pass: pass }, k = n.H.kids.filter(function (x) { return x.id === n.H.cur; })[0]; n.id = k ? k.id : null; if (!H) H = n.H;
      if (n.id !== held) { drawers = {}; coins = []; events = []; }   /* another child: the last one's things must not show, even for a moment */
      return k ? Promise.all([rows('coins', k.id).then(function (l) { n.coins = l || []; }), rows('events', k.id).then(function (l) { n.events = l || []; }), get('pass').then(function (p) { n.pass = p || null; }), tx(['kv'], 'readonly', function (t) { return t.objectStore('kv').openCursor(IDBKeyRange.bound('app/' + k.id + '/', 'app/' + k.id + '/\uffff')).onsuccess = function (e) { var c = e.target.result; if (c) { n.drawers[c.key.slice(('app/' + k.id + '/').length)] = c.value; c.continue(); } }; })]).then(function () { return n; }) : n; });
  }
  function kid() { return H.kids.filter(function (k) { return k.id === H.cur; })[0] || null; }

  var Hive = window.Hive = {
    saves: true, CONFIG: CONFIG, plan: P,
    ready: function (name) { app = name || 'hive'; return open().then(function (d) { db = d; db.onversionchange = function () { db.close(); }; return pull(); }, function () { db = null; Hive.saves = false; H = fresh(); }); },
    /* 1 */ who: function () { var k = kid(); return k ? { id: k.id, name: k.name, band: k.band, face: k.face, faces: k.faces.slice() } : null; },
    /* 2 */ can: function (a, level) { return P.can(CONFIG.paywall, pass, a, level, Date.now()); },
    /* 3 */ next: function () { return Hive.today().filter(function (s) { return s.app === app && !s.done; })[0] || null; },
    offer: function (steps) { var k = kid(); if (!k) return; var l = steps.slice(0, 4).map(function (s) { return { app: app, id: s.id, title: s.title, line: s.line, mins: s.mins, go: s.go }; }); if (JSON.stringify(drawers[app + '.offers']) !== JSON.stringify(l)) { drawers[app + '.offers'] = l; putDoc(k.id, app + '.offers', l); } },
    /* 4 */ record: function (e) { var k = kid(); if (!k) return; var r = { id: uuid(), kid: k.id, app: app, d: P.dayOf(), at: Date.now(), step: e.step, right: e.right || 0, of: e.of || 0, note: e.note || '' }; events.push(r); tx(['events'], 'readwrite', function (t) { t.objectStore('events').put(r); }).then(told); },
    /* 5 */ load: function (name) { return drawers[name || app] || null; },
    save: function (data, name) { var k = kid(); if (!k) return; drawers[name || app] = data; putDoc(k.id, name || app, data); },
    /* 6 */ coins: function () { return P.total(coins); }, ledger: function () { return coins.slice(); },
    earn: function (why, n) { return move(P.allow(coins, app, P.dayOf(), n || P.PAY[why] || 0), why); }, spend: function (n, why) { return n > 0 && Hive.coins() >= n ? (move(-n, why), true) : false; },
    /* 7 */ bar: function (o) { var k = kid(), e = document.createElement('div'); e.className = 'hivebar'; e.innerHTML = '<a href="' + ((o && o.home) || '../') + '" aria-label="Back to the Hive"><img src="' + ((o && o.kit) || '../kit/') + 'hive.webp" alt="" width="36" height="36"><b>Hive</b></a>' + (k ? '<img class="hb-face" src="' + ((o && o.kit) || '../kit/') + 'faces/' + k.face + '.webp" alt="' + esc(k.name) + '" width="40" height="40">' : ''); return e; },

    /* for the Hive's own pages */
    kids: function () { return H.kids; }, prefs: function () { return H.prefs; }, hasPin: function () { return !!H.pin; }, events: function () { return events.slice(); }, live: function () { return db !== null; },
    /* today's plan is made once a day and kept, so finishing one thing never shuffles the rest */
    today: function () {
      var k = kid(); if (!k) return []; var d = P.dayOf(), day = drawers['hive.day'], mins = k.week[P.weekday(d)];
      if (!day || day.d !== d || day.mins !== mins) { var offers = Hive.first.filter(function (l) { return k.band >= (Hive.from[l[0].app] || 0); }).map(function (l) { return drawers[l[0].app + '.offers'] || l; }); if (!offers.length) offers = Object.keys(drawers).sort().filter(function (n) { return /\.offers$/.test(n); }).map(function (n) { return drawers[n]; }); offers = P.lead(P.turn(offers, d), P.ahead(drawers.hive, d)); day = { d: d, mins: mins, steps: P.plan(mins, offers) }; drawers['hive.day'] = day; putDoc(k.id, 'hive.day', day); }
      return day.steps.map(function (s) { return Object.assign({}, s, { done: P.done(s, events, d) }); });
    },
    first: [], from: {},
    add: function (name, band, face) { var k = { id: uuid(), name: name, band: band, face: face, faces: [], week: P.WEEK.slice(), at: Date.now() }; return change(function (h) { if (!h.kids.some(function (x) { return x.id === k.id; })) h.kids.push(k); h.cur = k.id; }).then(pull); },
    choose: function (id) { return change(function (h) { if (h.kids.some(function (k) { return k.id === id; })) h.cur = id; }).then(pull); },
    edit: function (id, o) { return change(function (h) { h.kids.forEach(function (k) { if (k.id === id) Object.assign(k, o, { at: Date.now() }); }); }); },
    pref: function (k, v) { return change(function (h) { h.prefs[k] = v; }); },
    remove: function (id) { return tx(['kv', 'coins', 'events'], 'readwrite', function (t) { var kv = t.objectStore('kv'), r = kv.get('household'); r.onsuccess = function () { var h = r.result || fresh(); h.kids = h.kids.filter(function (k) { return k.id !== id; }); if (h.cur === id) h.cur = h.kids[0] ? h.kids[0].id : null; kv.put(h, 'household'); }; ['app/', 'dirty/'].forEach(function (x) { kv.delete(IDBKeyRange.bound(x + id + '/', x + id + '/\uffff')); }); kv.delete('ver/' + id); ['coins', 'events'].forEach(function (s) { t.objectStore(s).index('kid').openKeyCursor(IDBKeyRange.only(id)).onsuccess = function (e) { var c = e.target.result; if (c) { t.objectStore(s).delete(c.primaryKey); c.continue(); } }; }); }).then(pull).then(told); },
    erase: function () { return tx(['kv', 'coins', 'events'], 'readwrite', function (t) { ['kv', 'coins', 'events'].forEach(function (s) { t.objectStore(s).clear(); }); }).then(pull).then(told); },
    /* a backup is everything but the PIN. A file that is not whole is refused before anything is touched. */
    backup: function () { return Promise.all([tx(['kv'], 'readonly', function (t) { return t.objectStore('kv').getAllKeys(); }), tx(['kv'], 'readonly', function (t) { return t.objectStore('kv').getAll(); }), tx(['coins'], 'readonly', function (t) { return t.objectStore('coins').getAll(); }), tx(['events'], 'readonly', function (t) { return t.objectStore('events').getAll(); })]).then(function (r) { var kv = {}; r[0].forEach(function (k, i) { if (/^app\//.test(k)) kv[k] = r[1][i]; }); return JSON.stringify({ file: 'bizzing-hive', v: 1, household: Object.assign({}, H, { pin: null, cloud: null }), kv: kv, coins: r[2], events: r[3] }); }); },
    restore: function (text) {
      var b; try { b = JSON.parse(text); } catch (e) { return Promise.resolve(false); }
      if (!b || b.file !== 'bizzing-hive' || b.v !== 1 || !b.household || !Array.isArray(b.household.kids) || !b.household.kids.length || !b.kv || !Array.isArray(b.coins) || !Array.isArray(b.events)) return Promise.resolve(false);
      var kids = b.household.kids.map(P.child); if (kids.some(function (k) { return !k; })) return Promise.resolve(false); var ids = kids.map(function (k) { return k.id; });
      var row = function (c) { return c && typeof c.id === 'string' && ids.indexOf(c.kid) >= 0 && typeof c.app === 'string' && Number.isInteger(c.d); }; if (!b.coins.every(function (c) { return row(c) && Number.isInteger(c.n); }) || !b.events.every(row)) return Promise.resolve(false);
      var keys = Object.keys(b.kv); if (!keys.every(function (k) { return ids.indexOf(k.split('/')[1]) >= 0; })) return Promise.resolve(false);
      var pin = H.pin, h = fresh(); h.kids = kids; h.cur = ids.indexOf(b.household.cur) >= 0 ? b.household.cur : ids[0]; h.pin = pin;
      b.coins.concat(b.events).forEach(function (r) { delete r.s; });
      return tx(['kv', 'coins', 'events'], 'readwrite', function (t) { ['kv', 'coins', 'events'].forEach(function (s) { t.objectStore(s).clear(); }); t.objectStore('kv').put(h, 'household'); keys.forEach(function (k) { t.objectStore('kv').put(b.kv[k], k); t.objectStore('kv').put('restored', k.replace(/^app/, 'dirty')); }); b.coins.forEach(function (c) { t.objectStore('coins').put(c); }); b.events.forEach(function (c) { t.objectStore('events').put(c); }); }).then(pull).then(told).then(function () { return true; });
    },
    /* the grown-ups' PIN: salted, stretched, never kept as digits. It keeps small hands out; it is not security. */
    setPin: function (pin) { var s = Array.from(crypto.getRandomValues(new Uint8Array(16))); return stretch(pin, s).then(function (x) { return change(function (h) { h.pin = { s: s, x: x }; }); }); },
    checkPin: function (pin) { return H.pin ? stretch(pin, H.pin.s).then(function (x) { return x === H.pin.x; }) : Promise.resolve(false); },
    settled: function () { return Promise.all(waits.slice()); }, refresh: pull,
    onchange: function (f) { Hive.heard = f; if (chan) chan.onmessage = function () { pull().then(function () { if (Hive.merged && drawers[app]) Hive.merged(drawers[app]); f(); }); }; },
    /* an app says how to take in a record that another device or tab has added to. It must combine, never replace. */
    onmerge: function (f) { Hive.merged = f; },
    _: { tx: tx, get: get, change: change, pull: pull, kid: kid, uuid: uuid, H: function () { return H; }, app: function () { return app; }, told: told }
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function move(n, why) { var k = kid(); if (!k || !n) return 0; var c = { id: uuid(), kid: k.id, app: app, d: P.dayOf(), n: n, why: String(why).slice(0, 40), at: Date.now() }; coins.push(c); tx(['coins'], 'readwrite', function (t) { t.objectStore('coins').put(c); }).then(told); return n; }
  function stretch(pin, salt) { return crypto.subtle.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']).then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(salt), iterations: 100000 }, k, 256); }).then(function (b) { return Array.from(new Uint8Array(b)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
})();
