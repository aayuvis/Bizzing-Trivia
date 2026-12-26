/* hive-bridge.js — how an app that was built to live alone lives in the Hive, without a line of it changed.
   Bee, English, Geography and India each keep a household, coins and a time log in the browser's localStorage. Here the
   Hive opens first; then the app's own page is written, and what it calls localStorage is this file: the one child is the
   Hive's child, the wallet is the Hive's purse, and the record goes to the Hive, which saves and syncs it. Everything
   else (sound, dark, a downloaded pack) goes to the real storage under the app's own name and never leaves the device. */
(function () {
  'use strict';
  var APP = document.currentScript.dataset.app, real = null, P = window.HivePlan; try { real = window.localStorage; } catch (e) {}
  var w, doc, own = {}, foreign = null, timer = null, leaving = false, asked = false, right = 0, WALLET = 'bizzing.wallet', ACTIVITY = 'bizzing.activity', TIME = 1000;
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function ymd() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plan() { return Hive.can(APP, 99) ? 'family' : 'free'; }
  function first(h) { return h && h.kids && (h.kids.filter(function (k) { return k.id === h.active; })[0] || h.kids[0]); }

  /* one entry an app: `keys` are the ones that belong to the child, `load` turns the record into what the app expects to
     find (`v` is null for a child it has not met), and `keep` takes the name out again before it is saved. `keep` returns
     null when the app is trying to add, change or erase a child: that is the Hive's job. */
  /* the one child is kept as `kid`, not as a list of one: two copies of a list would be joined into two children */
  function households(band, more) { return {
    load: function (v) { var h = v || { v: more.v, active: null, parent: more.parent, kid: Object.assign({ avatar: more.face, created: Date.now() }, more.kid(w)) }, k = h.kid, b = band[w.band]; if (!v || h.hiveBand !== w.band) k.band = b; h.hiveBand = w.band; k.id = w.id; k.name = w.name; h.active = w.id; h.parent = Object.assign({}, h.parent, { plan: plan() }); if (more.load) more.load(h, k); delete h.kid; h.kids = [k]; return h; },
    keep: function (h) { if (!h || !h.kids || h.kids.length !== 1 || h.kids[0].id !== w.id) return null; h = copy(h); var k = h.kid = h.kids[0]; delete h.kids; delete k.id; delete k.name; delete h.active; h.hiveBand = w.band; if (more.keep) more.keep(h, k); return h; } }; }
  var APPS = {
    english: { main: 'bizzing-english.household', keys: ['bizzing-english.household'], at: households([1, 2, 2, 3], { v: 8, face: 'quill', parent: { pin: null, plan: 'free', tester: false, hiveLink: true },
      kid: function (c) { var y = c.band === 0, o = c.band === 3; return { owned: [], worlds: [], world: 1, stops: {}, mastery: {}, misses: [], bank: {}, reading: {}, book: null, medals: {}, seen: {}, games: {}, stage: {}, contests: [], extras: { owned: [], wear: {} }, copy: {}, days: {}, last: null, targets: { app: y ? 15 : o ? 30 : 20, prac: y ? 10 : o ? 15 : 10, right: y ? 10 : o ? 20 : 15, pages: 1, made: 1 }, slips: [], prefs: { readAloud: y }, milestones: [], writing: {}, place: null }; },
      /* what a child writes freely never leaves the device: English promises it */
      load: function (h, k) { try { k.writing = JSON.parse(real.getItem('hive.private.english.' + w.id)) || {}; } catch (e) { k.writing = {}; } },
      keep: function (h, k) { try { if (k.writing && Object.keys(k.writing).length) real.setItem('hive.private.english.' + w.id, JSON.stringify(k.writing)); } catch (e) {} delete k.writing; } }) },
    geography: { main: 'bzg_household', keys: ['bzg_household'], at: households(['6-7', '8-10', '8-10', '11-14'], { v: 6, face: 'shelly', parent: { pin: null, tester: false, streetview: false, plan: 'free' },
      kid: function (c) { return { xp: 0, stops: {}, road: { level: [1, 3, 3, 6][c.band], finished: [], checks: {} }, lib: {}, days: {}, exp: {}, prefs: {}, shop: { owned: ['pin:dot', 'frame:plain'], pin: 'dot', frame: 'plain' }, medals: {}, owned: [], worlds: [], miss: {} }; },
      load: function (h) { h.parent.streetview = false; } }) },
    bee: { main: 'sb_saas_v2', keys: ['sb_saas_v2', 'sb_daily', 'sb_arc_best', 'sb_mockbee'], at: {
      load: function (v) { var h = v || { activeIdx: 0, theme: 'spellbound', kid: { avatar: 'bizzy', theme: 'spellbound', goal: 10, level: 1, acc: 0, xp: 0, fr: ymd() } }, k = h.kid, b = [['5-7', 7], ['8-10', 9], ['8-10', 10], ['11-13', 12]][w.band]; if (!v || h.hiveBand !== w.band) { k.age = b[1]; k.ageBand = b[0]; } h.hiveBand = w.band; k.name = w.name; k.tier = plan() === 'family' ? 'regional' : 'free'; k.walletV = 1; k.walletWho = w.name.toLowerCase(); k.coins = Hive.coins(); delete h.kid; h.children = [k]; return h; },
      keep: function (h) { if (!h || !h.children || h.children.length !== 1 || h.children[0].name !== w.name) return null; h = copy(h); var k = h.kid = h.children[0]; delete h.children; delete k.name; delete k.walletWho; delete k.coins; h.hiveBand = w.band; return h; } } },
    /* Money's town is one ledger: two copies are never added up, the one played last stands (plan.js LATEST) */
    finance: { main: 'bzf_profile', keys: ['bzf_profile'], at: {
      load: function (v) { var now = Date.now(), day = Math.floor(now / 864e5), b = w.band < 2 ? 'sprout' : 'builder', h = v || { v: 15, parent: { created: now, pin: null }, ui: { nav: 'home', sub: 'wallet' }, settings: { sound: true }, clock: { lastSeen: now }, kid: town(now, day) }, k = h.kid; if (!v || h.hiveBand !== w.band) k.band = b; h.hiveBand = w.band; k.id = w.id; k.name = w.name; h.active = 0; delete h.kid; h.kids = [k]; return h; },
      keep: function (h) { if (!h || !h.kids || h.kids.length !== 1 || h.kids[0].id !== w.id) return null; h = copy(h); var k = h.kid = h.kids[0]; delete h.kids; delete k.id; delete k.name; delete h.active; h.hiveBand = w.band; return h; } } },
    india: { main: 'bi_v1', each: true, keys: ['bi_v1', 'india.sabhyata.v2', 'india.nagar.v1', 'india.rangoli.lvl', 'india.gyanpati.v1', 'india.ludo.v1', 'carrom.gattu', 'carrom.matches', 'carrom.pulled', 'carrom.slid', 'pz.gattu', 'pz.open', 'pz.coached'], at: {
      load: function (v) { var a = [6, 9, 10, 12][w.band], h = v || { schemaVersion: 3, tongue: null, buddy: 'pt_tortoise', world: 'delhi6', voice: 'f', hindi: false, rate: 1, sikke: 0, xp: 0, own: { worlds: [], packs: [], avatars: [] }, lit: {}, read: {}, lang: {}, streak: { days: [], last: null, count: 0 }, goal: 3, todayCount: 0, todayOn: null, started: ymd(), grown: { m: 0, l: 0 }, medals: {} }; if (!v || h.hiveBand !== w.band) { h.age = a; h.mode = a <= 7 ? 'chhote' : 'bade'; } h.hiveBand = w.band; h.name = w.name; return h; },
      keep: function (h) { if (!h || h.name !== w.name) return null; h = copy(h); delete h.name; return h; } } }
  }, A = APPS[APP];

  /* a child's first day in Bizzington, as its own sim.js makes it: three dollars from Nana and a wage of five. The app draws its
     own market from the day they arrived, and changes the money to another currency in its settings. */
  function town(now, day) { var pay = new Date(now); pay.setHours(9, 0, 0, 0); pay.setDate(pay.getDate() + (((5 - pay.getDay() + 7) % 7) || 7));
    return { currency: 'USD', created: now, avatar: 'pip', money: { wallet: 3, extraBills: [], jars: { spend: 0, save: 0, grow: 0, give: 0 }, rules: { spend: 40, save: 30, grow: 20, give: 10 }, goals: [], txns: [{ id: 't0', t: now, kind: 'in', amt: 3, label: 'Starting float from Nana', cat: 'gift' }], wage: 5, bills: [], nextPay: pay.getTime(), bank: { balance: 0, rate: 0.02, opened: false, loan: null, trust: 50, repaid: 0 } },
      learn: { xp: 0, level: 1, done: {}, openCard: null, drill: null, testedOut: {}, checkpoints: {} }, market: { seed: 1, series: null, step: 8, lastMove: 1, holdings: {}, best: null }, biz: null, goodDays: [], lastDay: day, postbox: { day: day, idx: 0, answered: false, log: [], fuses: [] }, companion: null, keepsakes: [], overnight: null, deeds: [], puzzle: null, maths: null, answers: [], stall: null, tgt: { app: 30, prac: 15, right: 10 }, dayLog: {}, shop: { owned: [], cooling: {} },
      fam: { owned: [], worlds: [], extras: [], frame: null, board: null, look: 'market' }, mistakes: [], wages: {}, jobs: {}, home: { tier: 0, since: now, mortgage: null }, world: 0, fix: { prog: {}, done: [] }, quests: { day: day, list: [], prog: {}, claimed: {}, bonus: false }, mastery: { rec: {}, seen: [] }, decisions: [], badges: [], history: [{ t: now, v: 3 }], family: { allowance: null, payWeekday: 5, chores: [], coolOff: false } }; }

  function text(v) { return typeof v === 'string' ? v : JSON.stringify(v); }
  function base(k) { return A.each ? (k.slice(-w.id.length - 1) === '.' + w.id ? k.slice(0, -w.id.length - 1) : null) : k; }
  function mine(k) { var b = base(k); return b && A.keys.indexOf(b) >= 0 ? b : null; }
  function room(k) { return 'hive.' + APP + '.' + k; }
  function blank() { return { v: 1, keys: {}, log: [] }; }
  /* the record, made ready for the app. Each value is kept as text, exactly as the app will read it back. */
  function open() { own = {}; Object.keys(doc.keys).forEach(function (b) { if (b !== A.main) own[b] = text(doc.keys[b]); }); own[A.main] = JSON.stringify(A.at.load(doc.keys[A.main] ? copy(doc.keys[A.main]) : null)); }

  /* saving: the app writes on nearly every tap, so the Hive hears a moment later. A page that is closing cannot wait for a
     database, so it also leaves the record in the browser's own storage, and the next visit takes it in. */
  function late() { try { if (real) real.setItem('hive.late.' + APP + '.' + w.id, JSON.stringify(doc)); } catch (e) {} }
  function push() { clearTimeout(timer); timer = null; if (foreign) doc = P.merge(APP, doc, foreign); Hive.save(copy(doc)); }
  function soon() { if (leaving) { push(); late(); } else if (!timer) timer = setTimeout(push, 300); }
  function away(to) { if (asked) return; asked = true; push(); Hive.settled().then(function () { location.replace('../' + to); }); }

  /* the purse. An app adds a row to its own ledger; the row is read here and paid through the Hive, which holds the cap. */
  function ledger() { return Hive.ledger().map(function (c) { return { a: c.app, t: c.at || c.d * 864e5 + 432e5, n: c.n, why: c.why }; }).sort(function (a, b) { return a.t - b.t; }).slice(-2000); }
  function wallet() { var o = { v: 1, kids: {} }; o.kids[w.name.trim().toLowerCase()] = { coins: Hive.coins(), ledger: ledger() }; return JSON.stringify(o); }
  function paid(raw) { var o; try { o = JSON.parse(raw); } catch (e) { return; } var k = o && o.kids && o.kids[w.name.trim().toLowerCase()]; if (!k || !Array.isArray(k.ledger)) return; var had = ledger().length, l = k.ledger.slice(had < 2000 ? had : -1);
    l.forEach(function (r) { if (r.a !== APP || !Number.isInteger(r.n) || r.why === 'migrated') return; if (r.n < 0) { Hive.spend(-r.n, r.why); return; } Hive.earn(r.why, r.n); if (r.why === 'answer') { if (++right < 5) return; right = 0; } else if (!P.PAY[r.why]) return; did(r.why === 'answer' ? 'Practice' : r.why === 'contest' ? 'A contest' : r.why === 'mastery' ? 'Something mastered' : 'A lesson'); }); }
  function did(note) { Hive.record({ step: 'go', note: note }); }
  /* the time log and the milestones: only this app's rows are kept, and none of them carries a name */
  function times() { return JSON.stringify({ v: 1, s: doc.log.map(function (r) { return Object.assign({ a: APP, who: w.name }, r); }) }); }
  function timed(raw) { var o; try { o = JSON.parse(raw); } catch (e) { return; } if (!o || !Array.isArray(o.s)) return; var was = doc.log.length; doc.log = o.s.filter(function (r) { return r.a === APP; }).map(function (r) { r = Object.assign({}, r); delete r.a; delete r.who; return r; }).slice(-TIME);
    if (doc.log.length > was) doc.log.slice(was).forEach(function (r) { if (r.ev) Hive.record({ step: APP + '-' + r.ev, note: String(r.label || '').slice(0, 80) }); }); soon(); }

  function put(b, v) {
    v = String(v); own[b] = v; var x; try { x = JSON.parse(v); if (typeof x === 'string') x = v; } catch (e) { x = v; }
    if (b === A.main) { x = A.at.keep(x); if (!x) return away('#/me'); } doc.keys[b] = x; soon();
  }
  var HOUSE = 'bi_house', box = {
    getItem: function (k) { k = String(k); if (k === WALLET) return wallet(); if (k === ACTIVITY) return times(); if (A.each && k === HOUSE) return JSON.stringify({ v: 1, active: w.id, order: [w.id], next: 2, adding: null }); var b = mine(k); if (b) return b in own ? own[b] : null; try { return real ? real.getItem(room(k)) : null; } catch (e) { return null; } },
    setItem: function (k, v) { k = String(k); if (k === WALLET) return paid(v); if (k === ACTIVITY) return timed(v); if (A.each && k === HOUSE) { try { if (JSON.parse(v).active === w.id) return; } catch (e) {} return away('#/me'); } var b = mine(k); if (b) return put(b, v); if (real) real.setItem(room(k), String(v)); },
    removeItem: function (k) { k = String(k); if (k === WALLET || k === ACTIVITY || k === HOUSE) return; var b = mine(k); if (b === A.main) return away('#/grown'); if (b) { delete own[b]; delete doc.keys[b]; return soon(); } try { if (real) real.removeItem(room(k)); } catch (e) {} },
    clear: function () { away('#/grown'); }, key: function (i) { return names()[i] || null; }
  };
  function names() { var l = Object.keys(own).map(function (b) { return A.each ? b + '.' + w.id : b; }), pre = room(''); try { for (var i = 0; real && i < real.length; i++) if (real.key(i).indexOf(pre) === 0) l.push(real.key(i).slice(pre.length)); } catch (e) {} return l; }
  Object.defineProperty(box, 'length', { get: function () { return names().length; } });

  /* writing the app's page clears every listener on this one, so these are set after it and before the app's own */
  function listen() {
    addEventListener('beforeunload', function () { leaving = true; push(); late(); }); addEventListener('pagehide', function () { leaving = true; push(); late(); }); addEventListener('pageshow', function () { leaving = false; });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { push(); late(); } else asked = false; });
    addEventListener('hashchange', guard); addEventListener('resize', function () { document.querySelectorAll('[data-hive]').forEach(function (a) { fit(a.parentElement); }); }); if (Hive.cloud.listen) Hive.cloud.listen();
  }
  /* pages about who is playing are the Hive's */
  function guard() { if (/^#\/(welcome|who|setup|signin|onboard|landing)\b/.test(location.hash)) away('#/me'); }
  /* the way back: the first tab of the app's own tabs, bar or rail, put back each time the app draws itself again */
  var TAB = '.sbs-tab,.ens-tab,.gs-tab,.lk-tab,.n5-tab', due = false;
  function home() { due = false; var seen = []; document.querySelectorAll('nav').forEach(function (n) { var t = n.querySelector(TAB), row = t && t.parentElement; if (!row || seen.indexOf(row) >= 0) return; seen.push(row); if (row.querySelector(':scope > [data-hive]')) return; var a = document.createElement('a'); a.className = t.className.replace(/ ?\bon\b/, ''); a.href = '../'; a.style.textDecoration = 'none'; a.setAttribute('data-hive', ''); a.innerHTML = '<img src="../kit/hive.webp" alt="" width="24" height="24" style="width:24px;height:24px;border-radius:6px"><span>Hive</span>'; row.insertBefore(a, row.firstChild); fit(row); }); }
  /* a bar drawn as a grid of five needs a sixth column; the same tabs as a rail on a wide screen must be left alone */
  function fit(row) { row.style.gridTemplateColumns = ''; var cs = getComputedStyle(row); if (cs.display === 'grid' && cs.gridTemplateColumns.split(' ').length > 1) row.style.gridTemplateColumns = 'repeat(' + row.children.length + ', minmax(0, 1fr))'; }
  function watch() { new MutationObserver(function () { if (!due) { due = true; requestAnimationFrame(home); } }).observe(document, { childList: true, subtree: true }); document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-hive]'); if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); away(''); }, true); }
  function start() {
    w = Hive.who(); if (!w) return location.replace('../?then=' + APP + '#/new');
    var d = Hive.load(APP), key = 'hive.late.' + APP + '.' + w.id, l = null; try { l = JSON.parse(real.getItem(key)); real.removeItem(key); } catch (e) {}
    doc = d && d.v === 1 ? copy(d) : blank(); if (l && l.v === 1 && JSON.stringify(l) !== JSON.stringify(d)) { doc = d ? P.merge(APP, l, doc) : l; Hive.save(copy(doc)); }
    open(); Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return box; } });
    Hive.offer([{ id: 'go', title: document.title.replace('Bizzing ', '') + ': carry on', line: 'The next step on your road', mins: 8, go: '#/continue' }]);
    /* another device has added to this record. Nothing on screen? Start again with both. Otherwise join them at each save. */
    Hive.onmerge(function (n) { if (!n || n.v !== 1 || JSON.stringify(n) === JSON.stringify(doc)) return; foreign = n; if (document.visibilityState === 'hidden') { push(); Hive.settled().then(function () { location.reload(); }); } });
    Hive.onchange(function () { var k = Hive.who(); if (!k || k.id !== w.id) location.replace('../'); });
    if (/^#\/(welcome|who|setup|signin|onboard|landing)\b/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    document.open(); listen(); watch(); document.write(window.HIVE_PAGE); document.close(); window.HIVE_PAGE = null;
  }
  window.HIVE_BRIDGE = { doc: function () { return doc; } };
  Hive.ready(APP).then(function () { return Hive.cloud.first(); }).then(start);
})();
