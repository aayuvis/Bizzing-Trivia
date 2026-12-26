/* store.js — the seam, now on the Hive's kit. The child, their coins, their face and the settings are the Hive's; this
   app keeps only what they know about trivia, with no name in it. ?demo keeps everything in memory and never opens the kit. */
(function () {
  'use strict';
  var H = window.Hive, DEMO = false, mem = null, OURS = ['id', 'name', 'band', 'face', 'faces', 'coins']; try { DEMO = /[?&]demo\b/.test(location.search); } catch (e) {}
  function fresh() { return { sv: 2, kids: [], cur: null, pin: null, prefs: { look: 'auto', sound: true, read: 'auto' }, flags: [] }; }
  function view() { return { n: H.coins(), led: H.ledger().sort(function (a, b) { return (a.at || a.d * 864e5) - (b.at || b.d * 864e5); }).map(function (c) { return { d: c.d, n: c.n, why: c.why }; }) }; }
  function only(k) { var o = {}; Object.keys(k).forEach(function (p) { if (OURS.indexOf(p) < 0) o[p] = k[p]; }); return o; }
  function load() {
    if (DEMO) return mem || (mem = fresh()); var h = fresh(), w = H.live() || H.kids ? (function () { try { return H.who(); } catch (e) { return null; } })() : null; if (!w) return h;
    var d = H.load(), k = Object.assign(BT_E.newKid(w.id, w.name, w.band, w.face, []), d ? JSON.parse(JSON.stringify(d)) : {}); h.flags = k.flags || []; delete k.flags;
    Object.assign(k, { id: w.id, name: w.name, band: w.band, face: BT_E.FACES[w.face] ? w.face : 'brainiac', faces: w.faces, coins: view() });
    h.kids = [k]; h.cur = k.id; h.pin = H.hasPin() || null; h.prefs = Object.assign({}, H.prefs()); return h;
  }
  function save(h) {
    if (DEMO) { mem = h; return true; } var k = h.kids[0], w = H.who(); if (!k || !w || w.id !== k.id) return H.saves;
    H.save(Object.assign(only(k), { flags: h.flags })); if (k.face !== w.face || k.faces.join() !== w.faces.join()) H.edit(k.id, { face: k.face, faces: k.faces.slice() });
    Object.keys(h.prefs).forEach(function (p) { if (H.prefs()[p] !== h.prefs[p]) H.pref(p, h.prefs[p]); }); offer(k);
    var st = BT_E.stats(k), C = BT_E.coach(k); note('trivia.report', { known: st.known, back: k.back, slip: BT_E.misses(k).length, strong: C.strong.slice(0, 3).map(name), weak: C.weak.slice(0, 3).map(name) }); return H.saves;
  }
  function name(x) { return BT.T[x.th] ? BT.T[x.th].label : x.th; }
  function note(n, v) { if (JSON.stringify(H.load(n)) !== JSON.stringify(v)) H.save(v, n); }
  /* the next steps, best first: what slipped, today's ten, the topic being mastered, a pack of cards */
  function offer(k) {
    var d = BT_E.dayOf(new Date()), due = BT_E.due(k, d).length, n = BT_E.nextUp(k, BT.T), l = []; if (due > 2) l.push({ id: 'review', title: 'Try ' + Math.min(10, due) + ' again', line: 'Ones that slipped', mins: 5, go: '#/review' });
    l.push({ id: 'ten', title: 'Today’s ten', line: 'Six topics, one round', mins: 6, go: '#/play' }); if (n) l.push({ id: 'set', title: BT.T[n.th].label, line: n.crown ? 'The crown quiz' : 'Set ' + (n.n + 1) + ' of ' + n.of, mins: 6, go: '#/topic/' + n.th + '/' + n.lv }); l.push({ id: 'cards', title: 'Ten fact cards', line: 'Guess, then turn it over', mins: 5, go: '#/cards' }); H.offer(l);
  }
  /* a round finished: what the Hive hears. The step is what today's plan ticks off. */
  function finished(R) { if (DEMO) return; var s = R.kind === 'ten' ? 'ten' : R.kind === 'review' ? 'review' : R.kind === 'stop' || R.kind === 'crown' ? 'set' : R.kind === 'quick' ? 'cards' : 'game'; H.record({ step: s, right: R.right || 0, of: R.of || 0, note: String(R.title || 'Trivia') }); }
  window.BT_STORE = { DEMO: DEMO, fresh: fresh, load: load, save: save, finished: finished,
    ready: function () { return H.ready('trivia').then(function () { return H.cloud.first(); }).then(function () { BT_E.setBank({ earn: H.earn, spend: H.spend, view: view }); }); },
    home: function (to) { (DEMO ? Promise.resolve() : H.settled()).then(function () { location.href = '../' + (to || ''); }); },
    follow: function (f, kid) { H.onchange(f); H.onmerge(function (d) { var k = kid(), w = H.who(); if (!k || !w || w.id !== k.id) return; var m = H.plan.merge('trivia', only(k), d); delete m.flags; Object.assign(k, m); }); },
    pin: function (v) { return H.hasPin() ? H.checkPin(v) : H.setPin(v).then(function () { return true; }); } };
})();
