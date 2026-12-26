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
    S.hush(); var tok = S.R = { loading: true, retry: function () { begin(names, make); } }; S.nav = 'play'; S.paint();
    B.need(names).then(function () { if (S.R !== tok) return; S.R = make(); show(); }, function () { if (S.R !== tok) return; tok.failed = true; S.paint(); });
  }
  function round(o) { return Object.assign({ i: 0, right: 0, of: 0, worth: 0, log: [], back: 0, phase: 'q', from: S.tab || 'today' }, o); }
  function lvOf(k) { return S.ui.lv || E.level(k); }

  function stop(shard, n) {
    var p = E.split(shard);
    begin([shard], function () { var l = E.stopSlice(B.get(shard), n); return round({ kind: 'stop', shard: shard, n: n, len: B.get(shard).length, title: S.topic(p.th), color: S.landColor(p.th), hero: S.kid().face, items: l, first: l.length }); });
  }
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
    if (id === 'night') { var P = S.ui.players.slice(0, S.ui.np), N = some(GENERAL, 8), files = []; P.forEach(function (p) { N.forEach(function (t) { files.push(t + '-' + p.lv); }); });
      return begin(uniq(files), function () {
        var used = {}, items = []; for (var r = 0; r < 5; r++) P.forEach(function (p, j) { var pool = B.get(N[(r + j) % N.length] + '-' + p.lv).filter(function (q) { return q.c.length === 4 && !used[q.id]; }); var q = some(pool, 1)[0]; used[q.id] = 1; items.push(q); });
        return round(Object.assign(base, { items: items, players: P.map(function (p) { return { name: p.name, lv: p.lv, n: 0 }; }), phase: 'pass', free: true })); }); }
  }
  /* the five a visitor plays before they have a name; nothing is kept */
  function taste() { var s = ['animals-1', 'space-2', 'food-2', 'sports-2', 'myth-2'];
    begin(s, function () { return round({ kind: 'taste', title: 'Try five', color: '#FF8FC6', hero: 'brainiac', free: true, items: s.map(function (x) { return some(B.get(x).filter(function (q) { return q.c.length === 4 && q.f && !q.clip; }), 1)[0]; }) }); }); }

  /* ------------------------------------------------------------------ one question */
  function cur(R) { return R.kind === 'squares' ? R.cells[R.sel] : R.items[R.i]; }
  function show() {                       /* draws R as it stands; a fresh question gets its choices once */
    var R = S.R; if (!R) return;
    if (R.phase === 'q' && cur(R) && R.qid !== cur(R)) { R.qid = cur(R); R.opts = E.choices(cur(R), rnd); R.pick = null; R.out = []; R.res = null; R.words = false; }
    if (R.kind === 'clock' && !R.tick && R.phase !== 'end') { R.end = Date.now() + R.left * 1000; R.tick = setInterval(tick, 200); }
    S.paint();
    var k = S.kid(); if (R.phase === 'q' && R.pick == null && k && (S.h.prefs.read === 'on' || (S.h.prefs.read === 'auto' && k.band === 0)) && R.kind !== 'clock' && !cur(R).clip) readAloud();
  }
  function readAloud() { var R = S.R, q = cur(R); if (!q) return; if (q.clip) return S.play(q.clip, q.say); S.speak(q.q.replace(/_+/g, 'blank') + ' ' + R.opts.filter(function (o, i) { return R.out.indexOf(i) < 0; }).map(function (o) { return o.t; }).join(', ')); }
  function tick() { var R = S.R; if (!R || R.kind !== 'clock' || R.phase === 'end') { return; } if (R.held) return;
    R.left = Math.max(0, (R.end - Date.now()) / 1000); var e = document.querySelector('[data-clock]'); if (e) e.textContent = Math.ceil(R.left); if (R.left <= 0) finish(); }

  function choose(i) {
    var R = S.R; if (!R || R.phase !== 'q' || R.pick != null || !R.opts[i] || R.out.indexOf(i) >= 0) return;
    var k = S.kid(), q = cur(R), ok = R.opts[i].ok, d = S.today(), again = R.first && R.i >= R.first;
    if (R.kind === 'climb' && !ok && R.armed) { R.armed = false; R.out.push(i); S.sfx('no'); S.paint(); return; }
    R.pick = i; R.armed = false; S.hush(); S.sfx(ok ? 'yes' : 'no');
    if (R.free) { if (R.players && ok) R.players[R.i % R.players.length].n++; }
    else if (!again) { R.res = E.answer(k, q, ok, d, !!R.light); if (R.res.pay) R.worth++; if (R.res.back) R.back++; if (R.res.move) R.move = R.res.move; }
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

  function finish() {
    var R = S.R, k = S.kid(), d = S.today(); if (R.phase === 'end') return; R.phase = 'end'; clearInterval(R.tick); S.hush();
    if (!R.free && k) {
      R.coins = E.payRound(k, R.worth, R.right, R.of, d);
      if (R.kind === 'stop') { R.done = E.finishStop(k, R.shard, R.n, R.right, R.first, R.len, d); R.coins += R.done.coins; }
      if (R.kind === 'ten') k.ten.done = 1;
      var sc = R.kind === 'climb' ? E.climbBank(R.right) : R.kind === 'squares' ? (E.squaresState(R.board) === 'won' ? 1 : 0) : R.right;
      if (R.game) { R.score = sc; R.record = sc > (k.best[R.game] || 0) && !!k.best[R.game]; if (sc > (k.best[R.game] || 0)) k.best[R.game] = sc; }
      if (R.kind === 'climb' && sc >= E.RUNGS) R.coins += E.earn(k, 'contest', d);
      R.medals = E.newMedals(k, d); S.save();
    }
    S.sfx('end'); S.paint(); S.focus('.endcard h1');
  }
  function leave() { var R = S.R; if (R) clearInterval(R.tick); S.hush(); S.R = null; }

  /* ------------------------------------------------------------------ the pages of a round */
  function bar(R, n, of) { var s = ''; if (R.kind === 'stop' && !R.free) of = R.first; if (of > 20) return '';
    for (var i = 0; i < of; i++) { var l = R.log[i]; s += '<i class="' + (l ? (l.ok ? 'ok' : 'no') : i === n ? 'now' : '') + '"></i>'; } return '<div class="prog" role="img" aria-label="Question ' + Math.min(n + 1, of) + ' of ' + of + '">' + s + '</div>'; }
  function pic(q) { if (q.svg) return '<div class="vis svg">' + q.svg + '</div>'; if (q.v) return '<div class="vis' + (q.sil ? ' sil' : '') + '" aria-hidden="true">' + esc(q.v) + '</div>'; return ''; }
  function qText(q) { return esc(q.q).replace(/_{2,}/g, '<span class="blank" aria-label="blank"></span>'); }

  function view() {
    var R = S.R; if (!R) return '';
    if (R.loading) return stage({ title: '', color: '#FF8FC6' }, '', R.failed
      ? '<div class="endcard"><h1 tabindex="-1">These questions did not arrive</h1><p>Check the connection, then try again.</p><button class="dark"' + act('retry') + '>Try again</button></div>'
      : '<div class="wait"><img src="faces/brainiac.webp" alt="" width="120" height="120"><p>Finding questions</p></div>');
    if (R.phase === 'end') return stage(R, '', endCard(R));
    if (R.phase === 'board') return stage(R, '', board(R));
    if (R.phase === 'pass') { var p = R.players[R.i % R.players.length]; return stage(R, bar(R, R.i, R.items.length), '<div class="endcard"><p>Pass to</p><h1 tabindex="-1">' + esc(p.name) + '</h1><p>Round ' + (Math.floor(R.i / R.players.length) + 1) + ' of 5</p>' + scores(R) + '<button class="dark"' + act('next') + '>I’m ready</button></div>'); }
    return stage(R, R.kind === 'clock' ? '<div class="clockn"><b data-clock>' + Math.ceil(R.left) + '</b><span>seconds</span></div>' : R.kind === 'climb' ? rungs(R) : R.kind === 'squares' ? '' : bar(R, R.i, R.items.length), question(R));
  }
  function stage(R, mid, body) {
    var side = R.kind === 'clock' ? S.plural(R.right, 'right', 'right') : R.players && R.phase === 'q' ? R.players[R.i % R.players.length].name : '';
    return '<div class="stage" style="--g:' + R.color + '"><header class="st-top"><button class="x"' + act('leave') + ' aria-label="Close">' + S.ic('x', 24) + '</button><strong>' + esc(R.title || '') + '</strong>' + (side ? '<span class="pill">' + esc(side) + '</span>' : '<span></span>') + '</header>' + mid + '<main class="st-main" id="main">' + body + '</main></div>';
  }
  function question(R) {
    var q = cur(R), done = R.pick != null, tf = q.c.length === 2, again = R.first && R.i >= R.first;
    var h = '<section class="ask' + (tf ? ' tf' : '') + '"' + (R.kind === 'tf' ? ' data-swipe="tf"' : '') + '>';
    var tag = again ? 'One more go at this one' : R.kind === 'squares' || R.kind === 'climb' || R.kind === 'classic' || R.kind === 'ten' || R.kind === 'review' || R.players ? S.topic(q.th) : '';
    if (tag) h += '<p class="tag">' + esc(tag) + '</p>';
    if (q.clip) h += '<button class="hear"' + act('read') + '>' + S.ic('speaker', 24) + '<span>Hear the riddle</span></button>' + (R.words || done ? '<p class="said">' + esc(q.say) + '</p>' : '<button class="link"' + act('words') + '>Show the words</button>');
    else h += pic(q);
    var long = q.q.length > 120 ? ' long' : q.q.length > 70 ? ' mid' : '';
    h += '<h1 class="q' + long + '" tabindex="-1">' + (q.clip ? 'What is it?' : qText(q)) + '</h1>';
    if (!q.clip && R.kind !== 'clock') h += '<button class="read"' + act('read') + ' aria-label="Read it to me">' + S.ic('speaker', 22) + '</button>';
    h += '</section><section class="right"><div class="ans' + (tf ? ' two' : '') + '" role="group" aria-label="Choices">';
    R.opts.forEach(function (o, i) { var out = R.out.indexOf(i) >= 0, c = done ? (o.ok ? ' ok' : i === R.pick ? ' no' : ' dim') : out ? ' dim' : '';
      h += '<button class="opt' + c + '"' + act('pick', i) + (done || out ? ' disabled' : '') + '><b>' + (done && o.ok ? S.ic('check', 20) : done && i === R.pick ? S.ic('x', 20) : i + 1) + '</b><span>' + esc(o.t) + '</span></button>'; });
    h += '</div>';
    if (R.kind === 'climb' && !done) h += '<div class="lives">' + [['half', 'Take two away'], ['swap', 'Swap the question'], ['again', R.armed ? 'Two tries now' : 'Two tries']].map(function (l) { return '<button' + act('life', l[0]) + (R.life[l[0]] ? '' : ' disabled') + '>' + l[1] + '</button>'; }).join('') + '</div>';
    if (done && !(R.kind === 'clock' && R.opts[R.pick].ok)) h += sheet(R, q);
    return '<div class="play">' + h + '</section></div>';
  }
  function sheet(R, q) {
    var ok = R.opts[R.pick].ok, say = ok ? (R.res && R.res.back ? 'Won back' : 'Right') : 'It’s ' + q.c[0], more = '';
    if (!ok && !R.free) more = 'Back in Review tomorrow'; else if (ok && R.res && !R.res.back && E.inMiss(S.kid(), q)) more = 'Once more on a later day and it is yours';
    return '<div class="sheet ' + (ok ? 'ok' : 'no') + '" role="status"><strong>' + esc(say) + '</strong>' + (q.f ? '<p>' + esc(q.f) + '</p>' : '') + (more ? '<p class="small">' + more + '</p>' : '') + '<div class="row"><button class="dark"' + act('next') + '>Next</button>' + (R.free ? '' : '<button class="link"' + act('flag', q.id) + '>' + (S.h.flags.some(function (f) { return f.id === q.id; }) ? 'Marked for a grown-up' : 'Something wrong?') + '</button>') + '</div></div>';
  }
  function rungs(R) { var s = ''; for (var i = 0; i < E.RUNGS; i++) s += '<i class="' + (i < R.i ? 'ok' : i === R.i ? 'now' : '') + (E.SAFE.indexOf(i + 1) >= 0 ? ' safe' : '') + '">' + (i + 1) + '</i>'; return '<div class="rungs" role="img" aria-label="Rung ' + (R.i + 1) + ' of 12. Rungs 4 and 8 are safe.">' + s + '</div>'; }
  function board(R) { return '<h1 class="q mid" tabindex="-1">Pick a square</h1><div class="board">' + R.cells.map(function (q, i) { var b = R.board[i]; return '<button class="cell' + (b === 1 ? ' won' : b === 2 ? ' lost' : '') + '"' + act('cell', i) + (b ? ' disabled' : '') + ' aria-label="' + esc(S.topic(q.th)) + (b === 1 ? ', yours' : b === 2 ? ', lost' : '') + '">' + (b === 1 ? S.ic('check', 34) : b === 2 ? S.ic('x', 34) : S.sticker(q.th)) + '<span>' + esc(S.topic(q.th)) + '</span></button>'; }).join('') + '</div>'; }
  function scores(R) { return '<ul class="scores">' + R.players.map(function (p) { return '<li><span>' + esc(p.name) + '</span><b>' + p.n + '</b></li>'; }).join('') + '</ul>'; }

  function endCard(R) {
    var k = S.kid(), big, line = '', acts = '', head = '', miss = R.log.filter(function (l) { return !l.ok; });
    if (R.players) { var top = Math.max.apply(null, R.players.map(function (p) { return p.n; })), w = R.players.filter(function (p) { return p.n === top; }).map(function (p) { return p.name; });
      return '<div class="endcard">' + S.face(R.hero, 'hero') + '<h1 tabindex="-1">' + (w.length > 1 ? 'A draw: ' + esc(w.join(' and ')) : esc(w[0]) + ' wins') + '</h1>' + scores(R) + '<div class="row"><button class="dark"' + act('game', 'night') + '>Play again</button><button class="alt"' + act('leave') + '>Done</button></div></div>'; }
    if (!R.of && R.kind !== 'clock') return '<div class="endcard"><h1 tabindex="-1">Nothing to play here yet</h1><button class="dark"' + act('leave') + '>Done</button></div>';
    big = '<div class="score"><b>' + R.right + '</b><span>' + (R.kind === 'clock' ? 'right in<br>sixty seconds' : 'of ' + R.of + '<br>right') + '</span></div>';
    if (R.kind === 'stop') { head = S.stars(R.done.stars); line = R.done.stars ? (R.done.level ? S.topic(E.split(R.shard).th) + ', level ' + E.split(R.shard).lv + ': every stop passed' : 'Stop ' + (R.n + 1) + ' passed') : 'Seven in ten passes the stop';
      acts = R.done.stars && R.n + 1 < E.stopCount(R.len) ? '<button class="dark"' + act('stop', R.shard + ':' + (R.n + 1)) + '>Stop ' + (R.n + 2) + '</button>' : R.done.stars ? '' : '<button class="dark"' + act('stop', R.shard + ':' + R.n) + '>Try again</button>'; }
    else if (R.kind === 'climb') { big = '<div class="score"><b>' + R.score + '</b><span>of 12<br>rungs kept</span></div>'; line = R.score >= 12 ? 'You reached the summit' : 'You climbed ' + S.plural(R.right, 'rung') + '. Rungs 4 and 8 are safe'; }
    else if (R.kind === 'squares') line = R.score ? 'Three in a row' : 'No line left to make';
    else if (R.kind === 'taste') { line = 'There are ' + BT_INDEX.total.toLocaleString('en-US') + ' more'; acts = '<button class="dark"' + act('setup') + '>Start your own</button>'; }
    else if (R.kind === 'review') line = R.back ? S.plural(R.back, 'question') + ' won back' : 'Each one comes back until it sticks';
    if (R.record) line = (line ? line + '. ' : '') + 'Your best yet';
    if (R.move) line += (line ? '. ' : '') + (R.move > 0 ? 'Your questions just got harder' : 'Your questions just got easier');
    if (R.game) acts = '<button class="dark"' + act('game', R.game) + '>Play again</button>';
    var h = '<div class="endcard">' + S.face(R.hero, 'hero') + head + '<h1 tabindex="-1" class="sr">Round finished</h1>' + big + (line ? '<p class="line">' + esc(line) + '</p>' : '');
    if (R.coins) h += '<p class="coins">' + S.ic('coin', 22) + ' ' + S.plural(R.coins, 'coin') + '</p>';
    (R.medals || []).forEach(function (m) { h += '<p class="won">' + S.ic('trophy', 24) + ' <b>' + esc(m.name) + '</b> ' + esc(m.why) + '</p>'; });
    h += '<div class="row">' + acts + '<button class="' + (acts ? 'alt' : 'dark') + '"' + act('leave') + '>Done</button></div></div>';
    if (miss.length && R.kind !== 'taste') h += '<section class="missed"><h2>To remember</h2>' + miss.map(function (l) { return '<div><p>' + (l.q.clip ? esc(l.q.say) : qText(l.q)) + '</p><b>' + esc(l.q.c[0]) + '</b></div>'; }).join('') + '</section>';
    return h;
  }
  window.BT_GAMES = { GENERAL: GENERAL, stop: stop, ten: ten, review: review, game: game, taste: taste, choose: choose, next: next, cell: cell, life: life, leave: leave, view: view, cur: cur, readAloud: readAloud, show: show };
})();
