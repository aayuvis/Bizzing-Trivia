/* games.js — every round of questions, whatever screen it began on. One round object (BT.R), one question card, one
   way to answer. A round here only decides WHICH questions come and what a right answer moves; what the child knows is
   engine.js's business.

   The answer HOLDS, right or wrong, until Next: in a trivia app the fact is the lesson. Only the clock moves on by itself. */
(function () {
  'use strict';
  var S = window.BT, E = window.BT_E, B = window.BT_BANK, rnd = Math.random;
  var esc = S.esc, act = S.act;
  var GENERAL = [], LORE = E.LANDS[6].topics;
  E.LANDS.forEach(function (l) { if (l.id !== 'lore') GENERAL = GENERAL.concat(l.topics); });

  /* ------------------------------------------------------------------ starting */
  function begin(names, make) {
    S.hush(); var tok = S.R = { loading: true, retry: function () { begin(names, make); } }; S.nav = 'round'; S.paint();
    B.need(names).then(function () { if (S.R !== tok) return; S.R = make(); show(); }, function () { if (S.R !== tok) return; tok.failed = true; S.paint(); });
  }
  function round(o) { return Object.assign({ i: 0, right: 0, of: 0, worth: 0, log: [], back: 0, phase: 'q', from: S.tab || 'cards' }, o); }
  function lvOf(k) { return S.ui.lv || E.level(k); }

  function stop(shard, n, fresh) {
    var p = E.split(shard);
    begin([shard], function () { var l = E.stopSlice(B.get(shard), n); return round({ kind: 'stop', fresh: !!fresh, shard: shard, n: n, len: B.get(shard).length, title: S.topic(p.th), color: S.landColor(p.th), hero: S.kid().face, items: l, first: l.length }); });
  }
  function crown(shard) { var p = E.split(shard); begin([shard], function () { return round({ kind: 'crown', shard: shard, title: S.topic(p.th) + ': the crown', color: '#FFC233', hero: S.kid().face, items: E.crownPick(B.get(shard), rnd) }); }); }
  function buzz(id) { var b = window.BT_BUZZ.filter(function (x) { return x.id === id; })[0]; begin([b.shard], function () { return round({ kind: 'buzz', month: id, title: 'The Buzz', color: '#5FD6C4', hero: S.kid().face, items: E.shuffle(B.get(b.shard), rnd) }); }); }
  /* three questions on the cards just turned; what was new comes first */
  function quick(D) { var l = D.log.slice().sort(function (a, b) { return a.knew - b.knew; }).map(function (x) { return x.q; }).slice(0, 3); begin([], function () { return round({ kind: 'quick', fresh: true, free: !S.kid(), title: 'Quick quiz', color: '#FF8FC6', hero: S.kid() ? S.kid().face : 'brainiac', items: E.shuffle(l, rnd), again: D.shard }); }); }
  function visuals(see) { return window.BT_INDEX.visual.filter(function (t) { return see.indexOf(t.see) >= 0; }).map(function (t) { return t.id + '-1'; }); }
  function ten() {
    var k = S.kid(), d = S.today(), t = k.ten && k.ten.d === d ? k.ten : null;
    var names = t ? uniq(t.items.map(function (x) { return x[0]; })) : E.tenShards(k, d);
    begin(names, function () {
      if (!t) { t = k.ten = { d: d, items: E.makeTen(k, d, B.get, rnd).map(function (q) { return [q.s, q.id]; }), res: [], worth: 0 }; S.save(); }
      var l = t.items.map(function (x) { return E.find(B.get(x[0]), x[1]); }).filter(Boolean), R = round({ kind: 'ten', title: 'Today’s ten', color: '#FFC233', hero: k.face, items: l });
      R.i = Math.min(t.res.length, l.length - 1); R.right = t.res.filter(Boolean).length; R.of = t.res.length; R.worth = t.worth || 0; t.res.forEach(function (ok, i) { R.log.push({ q: l[i], ok: !!ok }); });
      return R;
    });
  }
  function review() {
    var k = S.kid(), l = E.due(k, S.today()).slice(0, 10);
    begin(uniq(l.map(function (m) { return m.s; })), function () {
      var gone = [], items = []; l.forEach(function (m) { var q = E.find(B.get(m.s), m.id); if (q) items.push(q); else gone.push(m); });
      gone.forEach(function (m) { delete k.miss[m.s][m.id]; });         /* a question withdrawn from the bank is nobody's debt */
      return round({ kind: 'review', title: 'Review', color: '#B9A0FF', hero: k.face, items: items, phase: items.length ? 'q' : 'end' });
    });
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function some(a, n) { return E.shuffle(a, rnd).slice(0, n); }

  function game(id) {
    var k = S.kid(), G = S.GAMES[id], lv = lvOf(k), base = { kind: id, game: id, title: G.name, color: G.color, hero: G.hero, lv: lv };
    var th = S.ui.th || 'all', tops = th === 'all' ? GENERAL : th === 'lore' ? LORE : [th];
    if (id === 'classic') { var s = some(tops, Math.min(5, tops.length)).map(function (t) { return t + '-' + lv; });
      return begin(s, function () { var d = s.map(function (x) { return E.pick(k, B.get(x), 10, rnd); }), l = [], i = 0; while (l.length < 10 && d.some(function (y) { return y.length; })) { var q = d[i++ % d.length].shift(); if (q) l.push(q); } return round(Object.assign(base, { items: l })); }); }
    if (id === 'clock') { var c = some(th === 'lore' ? LORE : GENERAL, 6).map(function (t) { return t + '-' + lv; });
      return begin(c, function () { var l = []; c.forEach(function (x) { l = l.concat(E.pick(k, B.get(x).filter(function (q) { return q.c.length > 2 && !q.clip; }), 15, rnd)); }); return round(Object.assign(base, { items: E.shuffle(l, rnd), left: 60, light: true })); }); }
    if (id === 'squares') { var q9 = th === 'lore' ? E.shuffle(LORE.concat(some(LORE, 3)), rnd) : some(GENERAL, 9);
      return begin(uniq(q9).map(function (t) { return t + '-' + lv; }), function () { var used = {}; return round(Object.assign(base, { phase: 'board', board: [0, 0, 0, 0, 0, 0, 0, 0, 0], cells: q9.map(function (t) { return E.pick(k, B.get(t + '-' + lv).filter(function (q) { return !used[q.id]; }), 1, rnd).map(function (q) { used[q.id] = 1; return q; })[0]; }), items: [] })); }); }
    if (id === 'climb') { var ls = E.climbLevels(E.level(k)), ts = E.shuffle(GENERAL, rnd).slice(0, 13), names = ls.map(function (l, i) { return ts[i] + '-' + l; });
      return begin(names, function () { var f = function (q) { return q.c.length === 4 && !q.clip; }; return round(Object.assign(base, { items: names.map(function (x) { return E.pick(k, B.get(x).filter(f), 1, rnd)[0]; }), spare: names.map(function (x) { return E.pick(k, B.get(x).filter(f), 2, rnd)[1]; }), life: { half: 1, swap: 1, again: 1 } })); }); }
    if (id === 'tf') return begin(['pool-tf-' + lv], function () { return round(Object.assign(base, { items: E.drawTF(k, B.get('pool-tf-' + lv), 12, rnd), light: true })); });
    if (id === 'pics' || id === 'ears') { var name = id === 'pics' ? 'pool-vis' : 'pool-aud';
      return begin([name], function () { var all = B.get(name), w = 0, l; do { l = all.filter(function (q) { return Math.abs(q.lv - lv) <= w; }); w++; } while (l.length < 24 && w < 5); return round(Object.assign(base, { items: E.pick(k, l, id === 'pics' ? 10 : 8, rnd) })); }); }
    if (id === 'flags' || id === 'shapes' || id === 'places') { var set = id === 'flags' && S.ui.area && S.ui.area !== 'all' ? [S.ui.area + '-1'] : id === 'places' && S.ui.area && S.ui.area !== 'all' ? [S.ui.area + '-1'] : visuals([id === 'flags' ? 'flag' : id === 'shapes' ? 'shape' : 'place']);
      return begin(set, function () { var d = set.map(function (s) { var l = B.get(s); return E.pick(k, l.slice(0, Math.max(10, Math.ceil(l.length * (0.25 + 0.15 * lv)))), 10, rnd); }), l = [], i = 0; while (l.length < 10) { var q = d[i++ % d.length].shift(); if (q) l.push(q); } return round(Object.assign(base, { items: l })); }); }   /* the biggest countries and the best-known places come first in their files, so a low level sees those */
    if (id === 'reveal') { var rv = visuals(['place', 'beast', 'giant', 'tale', 'era']); return begin(rv, function () { var d = rv.map(function (s) { return some(B.get(s), 10); }), l = [], i = 0; while (l.length < 8) { var q = d[i++ % d.length].shift(); if (q) l.push(q); } return round(Object.assign(base, { items: E.shuffle(l, rnd), pts: 0 })); }); }
    if (id === 'last') { var ls1 = some(GENERAL, 8).map(function (t) { return t + '-' + lv; }); return begin(ls1, function () { var d = ls1.map(function (x) { return E.pick(k, B.get(x), 10, rnd); }), l = []; for (var i = 0; i < 60; i++) { var q = d[i % 8].shift(); if (q) l.push(q); } return round(Object.assign(base, { items: l })); }); }
    if (id === 'duel') { var foe = E.FOES[S.ui.foe == null ? 0 : S.ui.foe], ds = some(GENERAL, 7).map(function (t) { return t + '-' + lv; }); return begin(ds, function () { return round(Object.assign(base, { foe: foe, foeN: 0, items: ds.map(function (x) { return E.pick(k, B.get(x).filter(function (q) { return q.c.length === 4 && !q.clip; }), 1, rnd)[0]; }) })); }); }
    if (id === 'match') { var ms = some(tops, Math.min(6, tops.length)).map(function (t) { return t + '-' + lv; }); return begin(ms, function () { var l = E.drawPairs(ms.map(function (x) { return B.get(x); }), 5, rnd); return round(Object.assign(base, { phase: 'match', light: true, items: l, right2: E.shuffle(l, rnd), got: [], tries: 0 })); }); }
    if (id === 'spell') { var ss = some(GENERAL, 6).map(function (t) { return t + '-' + lv; }); return begin(ss, function () { var l = []; ss.forEach(function (x) { l = l.concat(E.pick(k, B.get(x).filter(E.spellable), 2, rnd)); }); return round(Object.assign(base, { phase: 'spell', items: E.shuffle(l, rnd).slice(0, 5) })); }); }
    if (id === 'stump') { var ps = k.pocket.slice(-15), pn = uniq(ps.map(function (p) { return p[0]; })), more = some(GENERAL, 5).map(function (t) { return t + '-' + lv; }); return begin(uniq(pn.concat(more)), function () { var l = some(ps.map(function (p) { return E.find(B.get(p[0]), p[1]); }).filter(Boolean), 5); if (l.length < 5) l = l.concat(E.drawCards(k, more.map(function (x) { return B.get(x); }), 5 - l.length, rnd)); return round(Object.assign(base, { phase: 'stump', free: true, items: l, won: 0 })); }); }
    if (id === 'night') { var P = S.ui.players.slice(0, S.ui.np), N = some(GENERAL, 8), files = []; P.forEach(function (p) { N.forEach(function (t) { files.push(t + '-' + p.lv); }); });
      return begin(uniq(files), function () {
        var used = {}, items = []; for (var r = 0; r < 5; r++) P.forEach(function (p, j) { var pool = B.get(N[(r + j) % N.length] + '-' + p.lv).filter(function (q) { return q.c.length === 4 && !used[q.id]; }); var q = some(pool, 1)[0]; used[q.id] = 1; items.push(q); });
        return round(Object.assign(base, { items: items, players: P.map(function (p) { return { name: p.name, lv: p.lv, n: 0 }; }), phase: 'pass', free: true })); }); }
  }
  /* ------------------------------------------------------------------ one question */
  function cur(R) { return R.kind === 'squares' ? R.cells[R.sel] : R.items[R.i]; }
  function show() {                       /* draws R as it stands; a fresh question gets its choices once */
    var R = S.R; if (!R) return;
    if (R.phase === 'q' && cur(R) && R.qid !== cur(R)) { R.qid = cur(R); R.opts = E.choices(cur(R), rnd); R.pick = null; R.out = []; R.res = null; R.words = false; R.helped = false; R.born = Date.now(); }
    if (R.phase === 'spell' && R.qid !== R.items[R.i]) { R.qid = R.items[R.i]; R.tiles = E.tiles(R.qid, rnd); R.put = []; R.ok = null; }
    if (R.kind === 'reveal' && !R.tick && R.phase !== 'end') R.tick = setInterval(function () { var e = document.querySelector('[data-pts]'); if (e && R.pick == null) e.textContent = worthNow(R); }, 300);
    if (R.kind === 'clock' && !R.tick && R.phase !== 'end') { R.end = Date.now() + R.left * 1000; R.tick = setInterval(tick, 200); }
    S.paint();
    var k = S.kid(); if (R.phase === 'q' && R.pick == null && k && (S.h.prefs.read === 'on' || (S.h.prefs.read === 'auto' && k.band === 0)) && R.kind !== 'clock' && !cur(R).clip) readAloud();
  }
  function worthNow(R) { return Math.max(1, 5 - Math.floor((Date.now() - R.born) / 3000)); }
  function readAloud() { var R = S.R, q = cur(R); if (!q) return; if (q.clip) return S.play(q.clip, q.say); S.speak(q.q.replace(/_+/g, 'blank') + ' ' + R.opts.filter(function (o, i) { return R.out.indexOf(i) < 0; }).map(function (o) { return o.t; }).join(', ')); }
  function tick() { var R = S.R; if (!R || R.kind !== 'clock' || R.phase === 'end') { return; } if (R.held) return;
    R.left = Math.max(0, (R.end - Date.now()) / 1000); var e = document.querySelector('[data-clock]'); if (e) e.textContent = Math.ceil(R.left); if (R.left <= 0) finish(); }

  function choose(i) {
    var R = S.R; if (!R || R.phase !== 'q' || R.pick != null || !R.opts[i] || R.out.indexOf(i) >= 0) return;
    var k = S.kid(), q = cur(R), ok = R.opts[i].ok, d = S.today(), again = R.first && R.i >= R.first;
    if (R.kind === 'reveal') { R.gain = ok ? worthNow(R) : 0; R.pts += R.gain; }
    if (R.foe) { R.foeOk = rnd() < R.foe.p; var bad = R.opts.map(function (o, j) { return j; }).filter(function (j) { return !R.opts[j].ok; }); R.foePick = R.foeOk ? R.opts.findIndex(function (o) { return o.ok; }) : some(bad, 1)[0]; if (R.foeOk) R.foeN++; }
    if (R.kind === 'climb' && !ok && R.armed) { R.armed = false; R.out.push(i); S.sfx('no'); S.paint(); return; }
    R.pick = i; R.armed = false; S.hush(); S.sfx(ok ? 'yes' : 'no');
    if (R.free) { if (R.players && ok) R.players[R.i % R.players.length].n++; }
    else if (!again) { R.res = R.fresh ? E.learnCard(k, q, ok, d) : E.answer(k, q, ok, d, !!R.light || !!R.helped); if (R.res.pay) R.worth++; if (R.res.back) R.back++; if (R.res.move) R.move = R.res.move; }
    if (!again) { R.of++; if (ok) R.right++; R.log.push({ q: q, ok: ok }); }
    if (R.kind === 'stop' && !ok) R.items = R.items.concat([q]);                 /* a miss comes round once more before the stop ends */
    if (R.kind === 'ten') { k.ten.res[R.i] = ok ? 1 : 0; k.ten.worth = R.worth; }
    if (R.kind === 'squares') R.board[R.sel] = ok ? 1 : 2;
    if (!R.free) S.save();
    if (R.kind === 'clock') { if (ok) { S.paint(); setTimeout(function () { if (S.R === R && R.phase === 'q') next(); }, 260); return; } R.held = true; R.heldAt = Date.now(); }
    S.paint(); S.focus('.sheet .dark');
  }
  function next() {
    var R = S.R; if (!R || R.phase === 'end') return; if (R.phase === 'pass') { R.phase = 'q'; return show(); }
    if (R.pick == null) return;
    if (R.held) { R.end += Date.now() - R.heldAt; R.held = false; }
    if (R.kind === 'squares') { R.sel = null; R.phase = 'board'; R.qid = null; return E.squaresState(R.board) === 'play' ? show() : finish(); }
    if (R.kind === 'climb') { if (!R.opts[R.pick].ok || R.i + 1 >= E.RUNGS) return finish(); }
    if (R.kind === 'last' && !R.opts[R.pick].ok) return finish();
    R.i++; R.qid = null;
    if (R.i >= R.items.length) return finish();
    if (R.kind === 'night') R.phase = 'pass';
    show();
  }
  function cell(i) { var R = S.R; if (!R || R.phase !== 'board' || R.board[i]) return; R.sel = i; R.phase = 'q'; show(); }
  function life(w) { var R = S.R; if (!R || R.kind !== 'climb' || R.pick != null || !R.life[w]) return; if (w === 'swap' && !R.spare[R.i]) return; R.life[w] = 0;
    if (w === 'half') { var bad = R.opts.map(function (o, i) { return i; }).filter(function (i) { return !R.opts[i].ok && R.out.indexOf(i) < 0; }); R.out = R.out.concat(some(bad, Math.min(2, bad.length))); }
    if (w === 'swap') { R.items[R.i] = R.spare[R.i]; R.armed = false; R.qid = null; return show(); }
    if (w === 'again') R.armed = true; S.paint(); }

  /* a help from the shop takes two wrong choices away; the answer that follows is a good answer, not a known one */
  var HELPS = /^(classic|last|duel|flags|shapes|places)$/;
  function help() { var R = S.R, k = S.kid(); if (!R || R.phase !== 'q' || R.pick != null || R.helped || !HELPS.test(R.kind) || !k.helps || R.opts.length !== 4) return; k.helps--; R.helped = true; R.out = some(R.opts.map(function (o, i) { return i; }).filter(function (i) { return !R.opts[i].ok; }), 2); S.save(); S.paint(); }

  /* Match Up: a clue, then its answer */
  function match(a) { var R = S.R; if (!R || R.phase !== 'match') return; var side = a[0], i = +a.slice(1), q = side === 'l' ? R.items[i] : R.right2[i]; if (R.got.indexOf(q.id) >= 0) return; R.miss = null; R[side] = R[side] === i ? null : i;
    if (R.l != null && R.r != null) { var p = R.items[R.l], z = R.right2[R.r], ok = p === z; R.tries++; if (ok) { R.got.push(p.id); R.right++; } else { R.miss = [R.l, R.r]; R.log.push({ q: p, ok: false }); E.answer(S.kid(), p, false, S.today(), true); S.save(); } S.sfx(ok ? 'yes' : 'no'); R.l = R.r = null; if (R.got.length === R.items.length) { R.of = R.items.length; return finish(); } }
    S.paint(); }
  /* Spell It: tiles by touch or letters by key; the last letter settles it */
  function put(i) { var R = S.R; if (!R || R.phase !== 'spell' || R.ok != null || R.put.indexOf(i) >= 0) return; R.put.push(i); var w = R.qid.c[0].toUpperCase();
    if (R.put.length === w.length) { var ok = R.put.map(function (j) { return R.tiles[j]; }).join('') === w, k = S.kid(); R.ok = ok; R.of++; if (ok) R.right++; R.log.push({ q: R.qid, ok: ok }); R.res = E.answer(k, R.qid, ok, S.today()); if (R.res.pay) R.worth++; S.sfx(ok ? 'yes' : 'no'); S.save(); }
    S.paint(); if (R.ok != null) S.focus('.sheet .dark'); }
  function letter(c) { var R = S.R; var i = R.tiles.findIndex(function (t, j) { return t === c && R.put.indexOf(j) < 0; }); if (i >= 0) put(i); }
  function undo() { var R = S.R; if (R && R.phase === 'spell' && R.ok == null && R.put.length) { R.put.pop(); S.paint(); } }
  function skip() { var R = S.R; if (!R) return; if (R.phase === 'spell') { if (R.ok == null) { R.ok = false; R.of++; R.log.push({ q: R.qid, ok: false }); E.answer(S.kid(), R.qid, false, S.today()); S.save(); S.paint(); return S.focus('.sheet .dark'); } R.i++; return R.i >= R.items.length ? finish() : show(); } }
  function stumped(v) { var R = S.R; if (!R || R.phase !== 'stump') return; if (v === 'show') R.shown = true; else { R.of++; if (v === 'yes') { R.won++; R.right++; } R.shown = false; R.i++; if (R.i >= R.items.length) { var k = S.kid(); if (R.won > (k.best.stump || 0)) k.best.stump = R.won; S.save(); return finish(); } } S.paint(); }

  function finish() {
    var R = S.R, k = S.kid(), d = S.today(); if (R.phase === 'end') return; R.phase = 'end'; clearInterval(R.tick); S.hush();
    if (!R.free && k) {
      R.coins = R.kind === 'last' && R.right < 5 ? 0 : E.payRound(k, R.worth, R.right, R.of, d);
      if (R.kind === 'tf') R.coins += E.payGame(k, R.right / R.of, d); if (R.kind === 'clock' && R.right >= 8) R.coins += E.payGame(k, R.right / R.of, d); if (R.kind === 'match') R.coins += E.payGame(k, R.items.length / R.tries, d);
      if (R.kind === 'crown') { R.done = E.finishCrown(k, R.shard, R.right, R.of, d); R.coins += R.done.coins; }
      if (R.kind === 'buzz') { R.record = k.buzz[R.month] != null && R.right > k.buzz[R.month]; k.buzz[R.month] = Math.max(k.buzz[R.month] || 0, R.right); }
      if (R.foe) { R.beat = R.right > R.foeN; var fi = E.FOES.indexOf(R.foe) + 1; if (R.beat && fi > (k.best.duel || 0)) k.best.duel = fi; }
      if (R.kind === 'stop') { R.done = E.finishStop(k, R.shard, R.n, R.right, R.first, R.len, d); R.coins += R.done.coins; }
      if (R.kind === 'ten') k.ten.done = 1;
      var sc = R.kind === 'climb' ? E.climbBank(R.right) : R.kind === 'squares' ? (E.squaresState(R.board) === 'won' ? 1 : 0) : R.kind === 'reveal' ? R.pts : R.kind === 'match' ? Math.max(0, 10 - (R.tries - R.items.length)) : R.right;
      if (R.game && !R.foe) { R.score = sc; R.record = sc > (k.best[R.game] || 0) && !!k.best[R.game]; if (sc > (k.best[R.game] || 0)) k.best[R.game] = sc; }
      if (R.kind === 'climb' && sc >= E.RUNGS) R.coins += E.earn(k, 'contest', d);
      R.medals = E.newMedals(k, d); BT_STORE.finished(R); S.save();
    }
    S.sfx('end'); S.paint(); S.focus('.endcard h1');
  }
  function leave() { var R = S.R; if (R) clearInterval(R.tick); S.hush(); S.R = null; }

  /* ------------------------------------------------------------------ the pages of a round */
  function bar(R, n, of) { var s = ''; if (R.kind === 'stop' && !R.free) of = R.first; if (of > 20) return '';
    for (var i = 0; i < of; i++) { var l = R.log[i]; s += '<i class="' + (l ? (l.ok ? 'ok' : 'no') : i === n ? 'now' : '') + '"></i>'; } return '<div class="prog" role="img" aria-label="Question ' + Math.min(n + 1, of) + ' of ' + of + '">' + s + '</div>'; }
  function pic(q, R) { if (q.img) return '<figure class="vis shot ' + q.k + (R && R.kind === 'reveal' && R.pick == null ? ' slow' : '') + '"><img src="' + S.shot(q.img) + '" alt="The picture this question is about">' + (/^(place|era|tale|wild)$/.test(q.k) ? '<figcaption>A painting, not a photo</figcaption>' : '') + '</figure>'; if (q.svg) return '<div class="vis svg">' + q.svg + '</div>'; if (q.v) return '<div class="vis' + (q.sil ? ' sil' : '') + '" aria-hidden="true">' + esc(q.v) + '</div>'; return ''; }
  function qText(q) { return esc(q.q).replace(/_{2,}/g, '<span class="blank" aria-label="blank"></span>'); }

  function view() {
    var R = S.R; if (!R) return '';
    if (R.loading) return stage({ title: '', color: '#FF8FC6' }, '', R.failed
      ? '<div class="endcard"><h1 tabindex="-1">These questions did not arrive</h1><p>Check the connection, then try again.</p><button class="dark"' + act('retry') + '>Try again</button></div>'
      : '<div class="wait"><img src="faces/brainiac.webp" alt="" width="120" height="120"><p>Finding questions</p></div>');
    if (R.phase === 'end') return stage(R, '', endCard(R));
    if (R.phase === 'board') return stage(R, '', board(R));
    if (R.phase === 'match') return stage(R, '', matchView(R)); if (R.phase === 'spell') return stage(R, bar(R, R.i, R.items.length), spellView(R)); if (R.phase === 'stump') return stage(R, '', stumpView(R));
    if (R.phase === 'pass') { var p = R.players[R.i % R.players.length]; return stage(R, bar(R, R.i, R.items.length), '<div class="endcard"><p>Pass to</p><h1 tabindex="-1">' + esc(p.name) + '</h1><p>Round ' + (Math.floor(R.i / R.players.length) + 1) + ' of 5</p>' + scores(R) + '<button class="dark"' + act('next') + '>I’m ready</button></div>'); }
    return stage(R, R.kind === 'clock' ? '<div class="clockn"><b data-clock>' + Math.ceil(R.left) + '</b><span>seconds</span></div>' : R.kind === 'climb' ? rungs(R) : R.kind === 'squares' || R.kind === 'last' ? '' : R.kind === 'reveal' && R.pick == null ? '<div class="clockn"><b data-pts>' + worthNow(R) + '</b><span>points now</span></div>' : bar(R, R.i, R.items.length), question(R));
  }
  function stage(R, mid, body) {
    var side = R.kind === 'reveal' ? S.plural(R.pts, 'point') : R.kind === 'last' ? S.plural(R.right, 'in a row', 'in a row') : R.foe && R.phase === 'q' ? 'You ' + R.right + ', ' + R.foe.name + ' ' + R.foeN : R.kind === 'clock' ? S.plural(R.right, 'right', 'right') : R.players && R.phase === 'q' ? R.players[R.i % R.players.length].name : '';
    return '<div class="stage" style="--g:' + R.color + '"><header class="st-top"><button class="x"' + act('leave') + ' aria-label="Close">' + S.ic('x', 24) + '</button><strong>' + esc(R.title || '') + '</strong>' + (side ? '<span class="pill">' + esc(side) + '</span>' : '<span></span>') + '</header>' + mid + '<main class="st-main" id="main">' + body + '</main></div>';
  }
  function question(R) {
    var q = cur(R), done = R.pick != null, tf = q.c.length === 2, again = R.first && R.i >= R.first;
    var h = '<section class="ask' + (tf ? ' tf' : '') + '"' + (R.kind === 'tf' ? ' data-swipe="tf"' : '') + '>';
    var tag = again ? 'One more go at this one' : R.kind === 'squares' || R.kind === 'climb' || R.kind === 'classic' || R.kind === 'ten' || R.kind === 'review' || R.kind === 'last' || R.kind === 'quick' || R.foe || R.players ? S.topic(q.th) : '';
    if (tag) h += '<p class="tag">' + esc(tag) + '</p>';
    if (q.clip) h += '<button class="hear"' + act('read') + '>' + S.ic('speaker', 24) + '<span>Hear the riddle</span></button>' + (R.words || done ? '<p class="said">' + esc(q.say) + '</p>' : '<button class="link"' + act('words') + '>Show the words</button>');
    else h += pic(q, R);
    var long = q.q.length > 120 ? ' long' : q.q.length > 70 ? ' mid' : '';
    h += '<h1 class="q' + long + '" tabindex="-1">' + (q.clip ? 'What is it?' : qText(q)) + '</h1>';
    if (!q.clip && R.kind !== 'clock') h += '<button class="read"' + act('read') + ' aria-label="Read it to me">' + S.ic('speaker', 22) + '</button>';
    h += '</section><section class="right"><div class="ans' + (tf ? ' two' : '') + '" role="group" aria-label="Choices">';
    R.opts.forEach(function (o, i) { var out = R.out.indexOf(i) >= 0, c = done ? (o.ok ? ' ok' : i === R.pick ? ' no' : ' dim') : out ? ' dim' : '';
      h += '<button class="opt' + c + '"' + act('pick', i) + (done || out ? ' disabled' : '') + '><b>' + (done && o.ok ? S.ic('check', 20) : done && i === R.pick ? S.ic('x', 20) : i + 1) + '</b><span>' + esc(o.t) + '</span>' + (done && R.foe && R.foePick === i ? '<i class="foe" title="' + esc(R.foe.name) + ' chose this">' + S.face(R.foe.id) + '</i>' : '') + '</button>'; });
    h += '</div>';
    if (R.kind === 'climb' && !done) h += '<div class="lives">' + [['half', 'Take two away'], ['swap', 'Swap the question'], ['again', R.armed ? 'Two tries now' : 'Two tries']].map(function (l) { return '<button' + act('life', l[0]) + (R.life[l[0]] ? '' : ' disabled') + '>' + l[1] + '</button>'; }).join('') + '</div>';
    if (!done && !R.helped && HELPS.test(R.kind) && S.kid().helps && R.opts.length === 4) h += '<div class="lives"><button' + act('help') + '>Take two away (' + S.kid().helps + ')</button></div>';
    if (done && !(R.kind === 'clock' && R.opts[R.pick].ok)) h += sheet(R, q);
    return '<div class="play">' + h + '</section></div>';
  }
  function sheet(R, q) {
    var ok = R.opts[R.pick].ok, say = ok ? (R.res && R.res.back ? 'Remembered' : 'Right') : 'It’s ' + q.c[0], more = ''; if (R.kind === 'reveal' && ok) say = 'Right, for ' + S.plural(R.gain, 'point'); if (R.foe) more = R.foe.name + (R.foeOk ? ' knew it too' : ' missed it'); if (!R.free && R.fresh && ok && E.inMiss(S.kid(), q)) more = 'It comes back tomorrow, to see if it stuck';
    if (more) ; else if (!ok && !R.free) more = 'Back in Review tomorrow'; else if (ok && R.res && !R.res.back && E.inMiss(S.kid(), q)) more = 'Once more on a later day and it is yours';
    return '<div class="sheet ' + (ok ? 'ok' : 'no') + '" role="status"><strong>' + esc(say) + '</strong>' + (q.f ? '<p>' + esc(q.f) + '</p>' : '') + (more ? '<p class="small">' + more + '</p>' : '') + '<div class="row"><button class="dark"' + act('next') + '>Next</button>' + (R.free ? '' : '<button class="link"' + act('flag', q.id) + '>' + (S.h.flags.some(function (f) { return f.id === q.id; }) ? 'Marked for a grown-up' : 'Something wrong?') + '</button>') + '</div></div>';
  }
  function matchView(R) { var col = function (side, l) { return l.map(function (q, i) { var got = R.got.indexOf(q.id) >= 0, bad = R.miss && R.miss[side === 'l' ? 0 : 1] === i; return '<button class="mt ' + side + (got ? ' won' : R[side] === i ? ' on' : bad ? ' bad' : '') + '"' + act('match', side + i) + (got ? ' disabled' : '') + ' aria-pressed="' + (R[side] === i) + '">' + esc(side === 'l' ? q.q : q.c[0]) + '</button>'; }).join(''); };
    return '<h1 class="q mid" tabindex="-1">Tap a clue, then its answer</h1><div class="match"><div>' + col('l', R.items) + '</div><div>' + col('r', R.right2) + '</div></div>'; }
  function spellView(R) { var q = R.qid, w = q.c[0].toUpperCase(), h = '<div class="play"><section class="ask"><p class="tag">' + esc(S.topic(q.th)) + '</p><h1 class="q mid" tabindex="-1">' + qText(q) + '</h1></section><section class="right"><div class="slots" role="status" aria-label="' + (R.put.map(function (i) { return R.tiles[i]; }).join('') || 'Nothing yet') + ', ' + w.length + ' letters">' + w.split('').map(function (c, i) { var t = R.ok === false ? c : R.put[i] == null ? '' : R.tiles[R.put[i]]; return '<i class="' + (R.ok === false ? 'told' : R.ok ? 'ok' : t ? 'in' : '') + '">' + t + '</i>'; }).join('') + '</div>';
    if (R.ok == null) h += '<div class="tls">' + R.tiles.map(function (t, i) { return '<button' + act('put', i) + (R.put.indexOf(i) >= 0 ? ' disabled' : '') + '>' + t + '</button>'; }).join('') + '</div><div class="lives"><button' + act('undo') + (R.put.length ? '' : ' disabled') + '>Undo</button><button' + act('skip') + '>Show me</button></div>';
    else h += '<div class="sheet ' + (R.ok ? 'ok' : 'no') + '" role="status"><strong>' + (R.ok ? 'Right' : 'It’s ' + esc(q.c[0])) + '</strong><p>' + esc(q.f) + '</p><div class="row"><button class="dark"' + act('skip') + '>Next</button></div></div>'; return h + '</section></div>'; }
  function stumpView(R) { var q = R.items[R.i]; return '<div class="play"><section class="ask"><p class="tag">' + (R.i + 1) + ' of ' + R.items.length + '. Read it to a grown-up</p>' + pic(q) + '<h1 class="q" tabindex="-1">' + qText(q) + '</h1></section><section class="right">' + (R.shown ? '<div class="sheet"><strong>' + esc(q.c[0]) + '</strong><p>' + esc(q.f) + '</p></div><div class="two"><button class="alt"' + act('stumped', 'no') + '>They got it</button><button class="dark"' + act('stumped', 'yes') + '>Stumped!</button></div>' : '<button class="dark"' + act('stumped', 'show') + '>Show the answer</button>') + '</section></div>'; }
  function rungs(R) { var s = ''; for (var i = 0; i < E.RUNGS; i++) s += '<i class="' + (i < R.i ? 'ok' : i === R.i ? 'now' : '') + (E.SAFE.indexOf(i + 1) >= 0 ? ' safe' : '') + '">' + (i + 1) + '</i>'; return '<div class="rungs" role="img" aria-label="Rung ' + (R.i + 1) + ' of 12. Rungs 4 and 8 are safe.">' + s + '</div>'; }
  function board(R) { return '<h1 class="q mid" tabindex="-1">Pick a square</h1><div class="board">' + R.cells.map(function (q, i) { var b = R.board[i]; return '<button class="cell' + (b === 1 ? ' won' : b === 2 ? ' lost' : '') + '"' + act('cell', i) + (b ? ' disabled' : '') + ' aria-label="' + esc(S.topic(q.th)) + (b === 1 ? ', yours' : b === 2 ? ', lost' : '') + '">' + (b === 1 ? S.ic('check', 34) : b === 2 ? S.ic('x', 34) : S.sticker(q.th)) + '<span>' + esc(S.topic(q.th)) + '</span></button>'; }).join('') + '</div>'; }
  function scores(R) { return '<ul class="scores">' + R.players.map(function (p) { return '<li><span>' + esc(p.name) + '</span><b>' + p.n + '</b></li>'; }).join('') + '</ul>'; }

  function endCard(R) {
    var k = S.kid(), big, line = '', acts = '', head = '', miss = R.log.filter(function (l) { return !l.ok; });
    if (R.players) { var top = Math.max.apply(null, R.players.map(function (p) { return p.n; })), w = R.players.filter(function (p) { return p.n === top; }).map(function (p) { return p.name; });
      return '<div class="endcard">' + S.face(R.hero, 'hero') + '<h1 tabindex="-1">' + (w.length > 1 ? 'A draw: ' + esc(w.join(' and ')) : esc(w[0]) + ' wins') + '</h1>' + scores(R) + '<div class="row"><button class="dark"' + act('game', 'night') + '>Play again</button><button class="alt"' + act('leave') + '>Done</button></div></div>'; }
    if (R.kind === 'stump') return '<div class="endcard">' + S.face(R.hero, 'hero') + '<h1 tabindex="-1">' + (R.won >= 3 ? 'You win' : R.won ? 'So close' : 'They know their stuff') + '</h1><p class="line">You stumped them ' + S.plural(R.won, 'time') + ' in ' + R.of + '. Tap the heart on a card to save a good one for next time</p><div class="row"><button class="dark"' + act('game', 'stump') + '>Another five</button><button class="alt"' + act('leave') + '>Done</button></div></div>';
    if (!R.of && R.kind !== 'clock') return '<div class="endcard"><h1 tabindex="-1">Nothing to play here yet</h1><button class="dark"' + act('leave') + '>Done</button></div>';
    big = '<div class="score"><b>' + R.right + '</b><span>' + (R.kind === 'clock' ? 'right in<br>sixty seconds' : 'of ' + R.of + '<br>right') + '</span></div>';
    if (R.kind === 'stop') { head = S.stars(R.done.stars); var open = E.crownOpen(k, R.shard, R.len); line = R.done.stars ? (open ? 'The crown quiz is open' : 'Set ' + (R.n + 1) + ' done') : 'Seven in ten passes the set';
      acts = R.done.stars && open && !k.crowns[R.shard] ? '<button class="dark"' + act('crown', R.shard) + '>Go for the crown</button>' : R.done.stars && R.n + 1 < E.stopCount(R.len) ? '<button class="dark"' + act('stop', R.shard + ':' + (R.n + 1)) + '>Set ' + (R.n + 2) + '</button>' : R.done.stars ? '' : '<button class="dark"' + act('stop', R.shard + ':' + R.n) + '>Try again</button>'; }
    else if (R.kind === 'climb') { big = '<div class="score"><b>' + R.score + '</b><span>of 12<br>rungs kept</span></div>'; line = R.score >= 12 ? 'You reached the summit' : 'You climbed ' + S.plural(R.right, 'rung') + '. Rungs 4 and 8 are safe'; }
    else if (R.kind === 'crown') { head = R.done.won ? '<div class="bigcrown">' + S.ic('crown', 72) + '</div>' : ''; line = R.done.won ? 'You are now ' + E.crownTitle(R.shard, S.topic(E.split(R.shard).th)) : 'Ten of twelve wins the crown'; acts = R.done.won ? '<button class="dark"' + act('nav', 'crowns') + '>See my crowns</button>' : '<button class="dark"' + act('crown', R.shard) + '>Try again</button>'; }
    else if (R.kind === 'quick') { line = k ? 'These come back tomorrow, to see if they stuck' : 'There are ' + BT_INDEX.total.toLocaleString('en-US') + ' more'; acts = k ? '<button class="dark"' + act('pack') + '>Another pack</button>' : '<button class="dark"' + act('setup') + '>Start your own</button>'; }
    else if (R.kind === 'buzz') line = R.right >= 8 ? 'You know this month cold' : 'Read the stories once more and try for eight';
    else if (R.foe) line = R.beat ? 'You beat ' + R.foe.name + ', ' + R.right + ' to ' + R.foeN : R.right === R.foeN ? 'A draw with ' + R.foe.name + ', ' + R.right + ' each' : R.foe.name + ' won, ' + R.foeN + ' to ' + R.right;
    else if (R.kind === 'reveal') { big = '<div class="score"><b>' + R.pts + '</b><span>of ' + 5 * R.items.length + '<br>points</span></div>'; line = R.right + ' of ' + R.of + ' right'; }
    else if (R.kind === 'last') { big = '<div class="score"><b>' + R.right + '</b><span>in a row</span></div>'; line = R.right < 5 ? 'Five in a row starts to pay' : ''; }
    else if (R.kind === 'match') { big = '<div class="score"><b>' + R.tries + '</b><span>tries for<br>five pairs</span></div>'; line = R.tries === 5 ? 'Not one wrong' : 'Six tries or fewer pays'; }
    else if (R.kind === 'squares') line = R.score ? 'Three in a row' : 'No line left to make';
    else if (R.kind === 'review') line = R.back ? S.plural(R.back, 'question') + ' remembered for good' : 'Each one comes back until it sticks';
    if (R.record) line = (line ? line + '. ' : '') + 'Your best yet';
    if (R.move) line += (line ? '. ' : '') + (R.move > 0 ? 'Your questions just got harder' : 'Your questions just got easier');
    if (R.game) acts = '<button class="dark"' + act('game', R.game) + '>Play again</button>';
    var h = '<div class="endcard">' + S.face(R.hero, 'hero') + head + '<h1 tabindex="-1" class="sr">Round finished</h1>' + big + (line ? '<p class="line">' + esc(line) + '</p>' : '');
    if (R.coins) h += '<p class="coins">' + S.ic('coin', 22) + ' ' + S.plural(R.coins, 'coin') + '</p>';
    (R.medals || []).forEach(function (m) { h += '<p class="won">' + S.ic('trophy', 24) + ' <b>' + esc(m.name) + '</b> ' + esc(m.why) + '</p>'; });
    h += '<div class="row">' + acts + '<button class="' + (acts ? 'alt' : 'dark') + '"' + act('leave') + '>Done</button></div></div>';
    if (miss.length && R.kind !== 'match') h += '<section class="missed"><h2>To remember</h2>' + miss.map(function (l) { return '<div><p>' + (l.q.clip ? esc(l.q.say) : qText(l.q)) + '</p><b>' + esc(l.q.c[0]) + '</b></div>'; }).join('') + '</section>';
    return h;
  }
  window.BT_GAMES = { crown: crown, buzz: buzz, quick: quick, help: help, match: match, put: put, letter: letter, undo: undo, skip: skip, stumped: stumped, GENERAL: GENERAL, stop: stop, ten: ten, review: review, game: game, choose: choose, next: next, cell: cell, life: life, leave: leave, view: view, cur: cur, readAloud: readAloud, show: show };
})();
