/* views.js — the five tabs and the pages behind them, each a function of the state that returns HTML.
   Bizzing Bee's five-tab layout: a bar on a phone, a rail from 900px; any page behind a tab fills the window with one
   close button. One accent button a page (.go): the next thing to do. */
(function () {
  'use strict';
  var S = window.BT, E = window.BT_E, X = window.BT_INDEX, esc = S.esc, act = S.act, go = S.go, btn = S.btn;
  var TABS = [['today', 'Today', 'home'], ['learn', 'Learn', 'book'], ['review', 'Review', 'retry'], ['explore', 'Explore', 'compass'], ['me', 'Me', 'users']];
  var h1 = function (t) { return '<h1 class="h" tabindex="-1">' + esc(t) + '</h1>'; };
  function stat(n, l) { return '<div class="stat"><b>' + (typeof n === 'number' ? n.toLocaleString('en-US') : esc(n)) + '</b><span>' + esc(l) + '</span></div>'; }

  /* ------------------------------------------------------------------ Today */
  function today() {
    var k = S.kid(), d = S.today(), t = k.ten && k.ten.d === d ? k.ten : null, due = E.due(k, d).length, nx = E.nextStop(k, X), h = '';
    var tenDone = !!(t && t.done), part = t && t.res.length, isNew = !E.stats(k).stops && !tenDone && !part, lead = tenDone ? 'stop' : 'ten';
    h += '<p class="hi">Hi, ' + esc(k.name) + '</p>' + h1('Today');
    var ten = '<section class="block' + (lead === 'ten' ? ' now' : '') + '"><b class="num">' + (tenDone ? t.res.filter(Boolean).length : 10) + '</b><div class="bt"><b>Today’s ten</b><span>' + (tenDone ? 'right today. Ten more tomorrow' : part ? part + ' done' : isNew ? 'a few from your topics, a few surprises' : due ? Math.min(4, due) + ' to win back, the rest new' : 'all new') + '</span></div>' + (tenDone ? '' : lead === 'ten' ? go(part ? 'Carry on' : 'Start', 'ten') : btn('Start', 'ten')) + '</section>';
    var stop = nx ? '<section class="block pic' + (lead === 'stop' ? ' now' : '') + '" style="--c:' + S.landColor(nx.th) + '"><span class="tile">' + S.sticker(nx.th) + '</span><div class="bt"><span>Up next to learn</span><b>' + esc(S.topic(nx.th)) + '</b><span>Level ' + nx.lv + ', stop ' + (nx.n + 1) + ' of ' + nx.of + '</span></div>' + (lead === 'stop' ? go('Start', 'stop', nx.shard + ':' + nx.n) : btn('Start', 'stop', nx.shard + ':' + nx.n)) + '</section>' : '';
    h += tenDone ? stop + ten : ten + stop;
    var W = E.weekBars(k, d), max = Math.max(10, Math.max.apply(null, W.map(function (x) { return x.n; }))), sum = W.reduce(function (a, x) { return a + x.n; }, 0);
    h += '<section class="block week"><div class="bt"><b class="num">' + sum + '</b><span>right in the last seven days</span></div><div class="bars" aria-hidden="true">' + W.map(function (x) { return '<span class="' + (x.day === d ? 'on' : '') + '"><i style="height:' + Math.max(6, Math.round(64 * x.n / max)) + 'px"></i><em>' + 'TFSSMTW'[((x.day % 7) + 7) % 7] + '</em></span>'; }).join('') + '</div></section>';
    h += '<div class="stats">' + stat(E.known(k), 'answers known') + stat(due, 'to review') + stat(E.level(k), 'your level') + '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ Learn: seven lands, thirty-three topics */
  function learn() {
    var k = S.kid(), lv = E.level(k), h = h1('Learn');
    E.LANDS.forEach(function (l) {
      h += '<h2 class="h2">' + esc(l.name) + '</h2><div class="topics" style="--c:' + S.COLOR[l.id] + '">' + l.topics.map(function (t) {
        var done = 0, n = E.stopCount(S.T[t].n[lv - 1]), sh = t + '-' + lv; done = E.passed(k, sh);
        return '<button class="topic"' + act('nav', 'topic/' + t) + '>' + S.sticker(t) + '<b>' + esc(S.topic(t)) + '</b><span class="meter"><i style="width:' + Math.round(100 * done / n) + '%"></i></span><span>' + (done ? done + ' of ' + n + ' stops' : n + ' stops') + '</span></button>'; }).join('') + '</div>';
    });
    return h;
  }
  function topic(arg) {
    var k = S.kid(), p = String(arg || '').split('/'), t = S.T[p[0]] ? p[0] : 'animals', lv = +p[1] || E.level(k), sh = t + '-' + lv, len = S.T[t].n[lv - 1], n = E.stopCount(len), now = E.nowStop(k, sh, len), h = '';
    h += '<section class="hero" style="--c:' + S.landColor(t) + '">' + S.sticker(t) + '<div>' + h1(S.topic(t)) + '<p>' + (E.passed(k, sh) ? E.passed(k, sh) + ' of ' + n + ' stops passed' : n + ' stops of ten questions') + '</p></div></section>';
    h += '<div class="pills" role="group" aria-label="Level">' + [1, 2, 3, 4, 5].map(function (l) { return '<button class="pill"' + act('nav', 'topic/' + t + '/' + l) + ' aria-pressed="' + (l === lv) + '"><b>' + l + '</b><span>' + E.LEVELS[l].name + '</span></button>'; }).join('') + '</div>';
    if (now < n) h += '<div class="wide">' + go((now ? 'Next: stop ' : 'Start stop ') + (now + 1), 'stop', sh + ':' + now) + '</div>';
    h += '<ol class="road" style="--c:' + S.landColor(t) + '">'; for (var i = 0; i < n; i++) { var st = E.stopStars(k, sh, i), open = E.stopOpen(k, sh, i);
      h += '<li><button class="stp' + (st ? ' done' : i === now ? ' now' : '') + '"' + act('stop', sh + ':' + i) + (open ? '' : ' disabled') + ' aria-label="Stop ' + (i + 1) + (st ? ', passed with ' + st + ' of 3 stars' : open ? ', next' : ', locked') + '"><b>' + (i === now && !st ? S.face(k.face) : open ? i + 1 : S.ic('lock', 20)) + '</b>' + S.stars(st) + '</button></li>'; }
    return h + '</ol>';
  }

  /* ------------------------------------------------------------------ Review, and the coach */
  function review() {
    var k = S.kid(), d = S.today(), all = E.misses(k), due = E.due(k, d), C = E.coach(k), h = h1('Review');
    if (due.length) h += '<section class="block now"><b class="num">' + due.length + '</b><div class="bt"><b>Ready to win back</b><span>Right today and once more in three days, and it’s yours</span></div>' + go('Review ' + Math.min(10, due.length), 'review') + '</section>';
    else { var when = all.length ? all[0].due - d : 0; h += '<section class="block"><b class="num">0</b><div class="bt"><b>Nothing to review today</b><span>' + (all.length ? S.plural(all.length, 'question') + ' waiting. The first comes back ' + (when === 1 ? 'tomorrow' : 'in ' + when + ' days') : 'Questions you miss come back here the next day') + '</span></div></section>'; }
    if (C.all.length) {
      var w = C.weak[0] || null, s = C.strong[0] || null;
      h += '<h2 class="h2">Coach</h2><section class="block coach">' + S.face('brainiac') + '<div class="bt"><b>' + (w ? esc(S.topic(w.th)) + ' trips you most' : s ? 'You are strongest in ' + esc(S.topic(s.th)) : 'You are steady in every topic so far') + '</b><span>' + (w ? w.right + ' of ' + w.of + ' right first time. Read the fact after each answer, then try a stop one level down' : 'Try a topic you have not opened yet') + '</span></div>' + (w ? btn('Practise', 'nav', 'topic/' + w.th + '/' + Math.max(1, E.level(k) - 1)) : btn('Topics', 'nav', 'learn')) + '</section>';
      h += '<div class="chart">' + C.all.map(function (x) { return '<button' + act('nav', 'topic/' + x.th) + '><span>' + esc(S.topic(x.th)) + '</span><i><em style="width:' + Math.round(100 * x.pct) + '%;background:' + S.landColor(x.th) + '"></em></i><b>' + Math.round(100 * x.pct) + '%</b></button>'; }).join('') + '</div><p class="note">Right the first time, in topics with ten or more tries.</p>';
    }
    return h;
  }

  /* ------------------------------------------------------------------ Explore */
  function gtile(id) { var G = S.GAMES[id], b = S.kid().best[id]; var best = id === 'squares' ? (b ? 'Won' : '') : id === 'climb' ? (b ? 'Best: rung ' + b : '') : b ? 'Best: ' + b : '';
    return '<button class="gt" style="--g:' + G.color + '"' + act('nav', 'game/' + id) + '><span class="gp">' + S.face(G.hero) + '</span><b>' + esc(G.name) + '</b><span>' + esc(best || G.line) + '</span></button>'; }
  function explore() {
    var ids = Object.keys(S.GAMES), f = S.ui.find || '', h = h1('Explore');
    h += '<label class="find">' + S.ic('search', 22) + '<span class="sr">Find a topic or a game</span><input id="find" type="search" autocomplete="off" placeholder="Find a topic or a game" value="' + esc(f) + '"></label><div id="hits">' + hits(f) + '</div>';
    h += '<section class="hive" style="--g:#FF8FC6"><div class="hive-t">' + S.face('brainiac') + '<div><h2>Hive Mind</h2><p>General knowledge, three ways</p></div></div><div class="tiles">' + ids.filter(function (g) { return S.GAMES[g].hub === 'hive'; }).map(gtile).join('') + '</div></section>';
    h += '<h2 class="h2">More games</h2><div class="tiles">' + ids.filter(function (g) { return S.GAMES[g].hub === 'more'; }).map(gtile).join('') + '</div>';
    return h;
  }
  function hits(f) {
    var q = f.trim().toLowerCase(); if (!q) return '';
    var l = X.themes.filter(function (t) { return (t.label + ' ' + E.topicLand[t.id].name).toLowerCase().indexOf(q) >= 0; }).map(function (t) { return btn(t.label, 'nav', 'topic/' + t.id); })
      .concat(Object.keys(S.GAMES).filter(function (g) { return (S.GAMES[g].name + ' ' + (S.GAMES[g].hub === 'hive' ? 'hive mind' : '')).toLowerCase().indexOf(q) >= 0; }).map(function (g) { return btn(S.GAMES[g].name, 'nav', 'game/' + g); }));
    return '<div class="hits">' + (l.join('') || '<p class="note">No topic or game has that name.</p>') + '</div>';
  }
  function gamePage(id) {
    var G = S.GAMES[id], k = S.kid(); if (!G) return explore(); var lv = S.ui.lv || E.level(k), h = '<div class="setup"><div class="setup-h">' + S.face(G.hero, 'hero') + '<div>' + h1(G.name) + '<p>' + esc(G.line) + '</p></div></div>';
    if (id === 'classic') h += pick('Topics', [['all', 'A mix'], ['lore', 'Word Lore']].concat(k.faves.map(function (t) { return [t, S.topic(t)]; })), S.ui.th || 'all', 'th');
    if (id === 'squares' || id === 'clock') h += pick('Topics', [['all', 'General'], ['lore', 'Word Lore']], S.ui.th === 'lore' ? 'lore' : 'all', 'th');
    if (id === 'night') { ready(); h += pick('Players', [[2, '2'], [3, '3'], [4, '4']], S.ui.np, 'np') + '<div class="players">' + S.ui.players.slice(0, S.ui.np).map(function (p, i) { return '<div class="player"><label><span class="sr">Player ' + (i + 1) + ' name</span><input data-player="' + i + '" maxlength="14" value="' + esc(p.name) + '"></label><button class="btn"' + act('plv', i) + ' aria-label="' + esc(p.name) + ', level ' + p.lv + '. Change level">Level ' + p.lv + '</button></div>'; }).join('') + '</div><p class="note">Give a grown-up level 5 and a six-year-old level 1, and it is a fair match.</p>'; }
    else if (id !== 'climb') h += pick('Level', [1, 2, 3, 4, 5].map(function (l) { return [l, String(l)]; }), lv, 'lv');
    return h + '<button class="dark"' + act('game', id) + '>Start</button></div>';
  }
  function ready() { if (!S.ui.players) { var k = S.kid(); S.ui.np = 2; S.ui.players = [{ name: k.name, lv: E.level(k) }, { name: 'Player 2', lv: 5 }, { name: 'Player 3', lv: 3 }, { name: 'Player 4', lv: 3 }]; } }
  function pick(label, opts, on, key) { return '<div class="pick"><span id="p-' + key + '">' + label + '</span><div class="pills" role="group" aria-labelledby="p-' + key + '">' + opts.map(function (o) { return '<button class="pill"' + act('set', key + ':' + o[0]) + ' aria-pressed="' + (String(o[0]) === String(on)) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div></div>'; }

  /* ------------------------------------------------------------------ Me */
  function me() {
    var k = S.kid(), h = h1('Me'), nm = Object.keys(k.medals).length;
    h += '<section class="block"><span class="av">' + S.face(k.face) + '</span><div class="bt"><b>' + esc(k.name) + '</b><span>Level ' + E.level(k) + ', ' + E.LEVELS[E.level(k)].name + '</span></div>' + btn('Change face', 'nav', 'faces') + '</section>';
    h += '<div class="stats">' + stat(E.known(k), 'answers known') + stat(k.back, 'won back') + stat(E.stats(k).stops, 'stops passed') + '</div>';
    h += '<div class="list">' + row('Medals', nm + ' of ' + E.MEDALS.length, 'medals', 'trophy') + row('Faces', E.PACKS.length * 8 + ' to collect', 'faces', 'star') + row('Coins', k.coins.n.toLocaleString('en-US'), 'coins', 'coin') + row('My topics', k.faves.map(S.topic).join(', ') || 'Choose three', 'faves', 'heart') + row('Settings', '', 'settings', 'sliders') + row('Grown-ups', '', 'grown', 'lock') + '</div>';
    h += '<h2 class="h2">Who is playing</h2><div class="kids">' + S.h.kids.map(function (c) { return '<button class="kidb"' + act('who', c.id) + ' aria-pressed="' + (c.id === k.id) + '">' + S.face(c.face) + '<b>' + esc(c.name) + '</b></button>'; }).join('') + '<button class="kidb add"' + act('nav', 'setup') + '>' + S.ic('plus', 30) + '<b>Add a child</b></button></div>';
    return h;
  }
  function row(t, v, to, icon) { return '<button class="rowb"' + act('nav', to) + '>' + S.ic(icon, 24) + '<b>' + t + '</b><span>' + esc(v) + '</span></button>'; }
  function medals() { var k = S.kid(), s = E.stats(k); return h1('Medals') + '<div class="medals">' + E.MEDALS.map(function (m) { var got = k.medals[m.id], n = Math.min(m.need, m.of(s, k)); return '<div class="medal' + (got ? ' got' : '') + '"><span>' + S.ic(/^land/.test(m.id) ? 'compass' : /^known/.test(m.id) ? 'bulb' : /^back/.test(m.id) ? 'retry' : /^perfect/.test(m.id) ? 'target' : 'trophy', 34) + '</span><b>' + esc(m.name) + '</b><p>' + esc(m.why) + '</p>' + (got ? '<em>Won ' + date(got) + '</em>' : m.need > 1 ? '<em>' + n.toLocaleString('en-US') + ' of ' + m.need.toLocaleString('en-US') + '</em>' : '') + '</div>'; }).join('') + '</div>'; }
  function date(d) { return new Date(d * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); }
  function faces() { var k = S.kid(); return h1('Faces') + '<p class="purse">' + S.ic('coin', 22) + ' ' + S.plural(k.coins.n, 'coin') + '</p>' + E.PACKS.map(function (p) { return '<h2 class="h2">' + p.name + '</h2><div class="faces">' + p.f.map(function (f) { var F = E.FACES[f[0]], own = E.ownsFace(k, F.id), lock = F.need && !k.medals[F.need], m = lock && E.MEDALS.filter(function (x) { return x.id === F.need; })[0];
      var st = k.face === F.id ? 'Wearing' : own ? 'Wear' : lock ? 'Medal: ' + m.name : F.price + ' coins';
      return '<button class="fc' + (own ? '' : ' shut') + '"' + act(own ? 'wear' : 'buy', F.id) + (!own && (lock || k.coins.n < F.price) ? ' disabled' : '') + ' aria-pressed="' + (k.face === F.id) + '">' + S.face(F.id) + '<b>' + esc(F.name) + '</b><span>' + esc(st) + '</span></button>'; }).join('') + '</div>'; }).join(''); }
  var WHY = { answer: 'Right answers', stop: 'Stops passed', contest: 'The summit of The Climb', mastery: 'A whole level finished' };
  function coins() { var k = S.kid(), l = k.coins.led.slice().reverse().slice(0, 60); return h1('Coins') + '<div class="stats">' + stat(k.coins.n, 'coins') + '</div><p class="note">A new right answer is 1 coin when six in ten of the round are right. A stop is 5, the summit 10, a whole level 20. At most 100 a day.</p><div class="ledger">' + (l.map(function (x) { return '<div><span>' + date(x.d) + '</span><b>' + esc(WHY[x.why] || 'The face ' + ((E.FACES[String(x.why).slice(5)] || {}).name || '')) + '</b><em>' + (x.n > 0 ? '+' : '−') + Math.abs(x.n) + '</em></div>'; }).join('') || '<p class="note">Your first coins will show here.</p>') + '</div>'; }
  function favePick(list) { return '<div class="fpick">' + E.LANDS.map(function (l) { return l.topics.filter(function (t) { return l.id !== 'lore' || t === 'words' || t === 'eponyms'; }).map(function (t) { return '<button style="--c:' + S.COLOR[l.id] + '"' + act('fave', t) + ' aria-pressed="' + (list.indexOf(t) >= 0) + '">' + S.sticker(t) + '<span>' + esc(S.topic(t)) + '</span></button>'; }).join(''); }).join('') + '</div>'; }
  function faves() { return h1('My topics') + '<p class="note">Choose up to three. Today’s ten and your next stop start from these.</p>' + favePick(S.kid().faves); }
  function settings() { var P = S.h.prefs; return h1('Settings') + '<div class="setl">' + pick('Look', [['auto', 'Device'], ['light', 'Light'], ['dusk', 'Dusk']], P.look, 'look') + pick('Sound', [['true', 'On'], ['false', 'Off']], P.sound, 'sound') + pick('Read questions aloud', [['auto', 'Ages 6–7'], ['on', 'Always'], ['off', 'Never']], P.read, 'read') +
    (location.protocol === 'file:' ? '' : '<div class="pick"><span>Play without the internet</span>' + btn(S.ui.saveAll || 'Save every question', 'saveall') + '</div>') + '</div><p class="note"><a href="privacy.html">Privacy</a></p>'; }

  /* ------------------------------------------------------------------ Grown-ups */
  function grown() {
    if (!S.ui.adult && !BT_STORE.DEMO) { var set = S.h.pin; return '<form class="pin" data-form="pin">' + h1('Grown-ups') + '<label for="pin">' + (set ? 'Your four-digit PIN' : 'Choose a four-digit PIN') + '</label><input id="pin" name="pin" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" type="password" required>' + (S.ui.pinBad ? '<p class="bad" role="alert">That is not the PIN</p>' : '') + '<button class="dark">' + (set ? 'Open' : 'Set the PIN') + '</button><p class="note">The PIN keeps small hands out. It is not security: anyone who can clear this browser can remove it.</p></form>'; }
    var h = h1('Grown-ups'), d = S.today();
    S.h.kids.forEach(function (k) { var C = E.coach(k), W = E.weekBars(k, d).reduce(function (a, x) { return a + x.n; }, 0), slip = E.misses(k).length;
      h += '<section class="report"><div class="rep-h">' + S.face(k.face) + '<h2>' + esc(k.name) + '</h2></div><div class="stats">' + stat(E.known(k), 'answers known') + stat(W, 'right this week') + stat(k.back, 'missed, then won back') + stat(slip, 'still slipping') + '</div>' +
        (C.all.length ? '<p>' + (C.strong.length ? 'Strongest: ' + esc(C.strong.slice(0, 3).map(function (x) { return S.topic(x.th); }).join(', ')) + '. ' : '') + (C.weak.length ? 'Needs help: ' + esc(C.weak.slice(0, 3).map(function (x) { return S.topic(x.th); }).join(', ')) + '. Ask about one of these at dinner.' : 'No weak topic so far.') + '</p>' : '<p>The report fills in after ten questions in a topic.</p>') +
        pick('Level', [['0', 'Automatic (' + E.level(Object.assign({}, k, { fixed: 0 })) + ')'], 1, 2, 3, 4, 5].map(function (l) { return Array.isArray(l) ? l : [l, String(l)]; }), k.fixed || 0, 'fix-' + k.id) + '<div class="row">' + (S.ui.sure === k.id ? '<b>Remove ' + esc(k.name) + ' and everything they have done?</b>' + btn('Remove', 'rmkid', k.id) + btn('Keep', 'sure', '') : btn('Remove ' + k.name, 'sure', k.id)) + '</div></section>'; });
    h += '<h2 class="h2">Marked questions</h2>' + (S.h.flags.length ? '<div class="flags">' + S.h.flags.map(function (f) { return '<div><b>' + esc(f.q) + '</b><span>Marked answer: ' + esc(f.a) + '. Question ' + esc(f.id) + '</span></div>'; }).join('') + '</div><div class="row">' + btn('Copy the list', 'copyflags') + btn('Clear it', 'clearflags') + '</div>' : '<p class="note">When a child taps “Something wrong?” the question is listed here. Nothing is sent.</p>');
    h += '<h2 class="h2">Backup</h2><div class="row">' + btn('Save a backup file', 'backup') + '<label class="btn file"><span>Restore from a file</span><input type="file" id="restore" accept="application/json,.json"></label></div>';
    h += '<h2 class="h2">Erase</h2><div class="row">' + (S.ui.sure === 'all' ? '<b>Erase every child on this device? This cannot be undone.</b>' + btn('Erase everything', 'erase') + btn('Keep', 'sure', '') : btn('Erase everything on this device', 'sure', 'all')) + '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ the front door */
  function landing() {
    return '<div class="land"><header><span class="brand"><img src="faces/brainiac.webp" alt="" width="44" height="44">Bizzing Trivia</span><button class="btn"' + act('demo') + '><span>See a sample child</span></button></header><main id="main"><div class="land-h"><div><h1 class="big" tabindex="-1">Know a little about everything.</h1><p>' + X.total.toLocaleString('en-US') + ' questions for ages 6 to 14, from octopus hearts to the first computers. Every answer comes with a fact, and every miss comes back until it sticks.</p><div class="row">' + go('Play five now', 'taste') + btn('Start your own', 'setup') + '</div></div><img src="icons/brainiac.webp" alt="Brainiac, a pink brain in round glasses, reading a book" width="384" height="384"></div>' +
      '<div class="land-t">' + E.LANDS.map(function (l) { return '<section style="--c:' + S.COLOR[l.id] + '"><div>' + l.topics.slice(0, 4).map(S.sticker).join('') + '</div><h2>' + esc(l.name) + '</h2><p>' + esc(l.topics.map(S.topic).join(', ')) + '</p></section>'; }).join('') + '</div><footer><p>No ads, no accounts, nothing sent anywhere. <a href="privacy.html">Privacy</a></p></footer></main></div>';
  }
  function setup() {
    var u = S.ui.new = S.ui.new || { step: 1, name: '', band: null, face: 'brainiac', faves: [] }, h = '<div class="setup">';
    if (u.step === 1) h += '<form data-form="name">' + h1('Who is playing?') + '<label for="name">First name</label><input id="name" name="name" maxlength="16" autocomplete="off" required value="' + esc(u.name) + '"><fieldset><legend>Age</legend><div class="pills">' + E.BANDS.map(function (b) { return '<button type="button" class="pill"' + act('band', b.id) + ' aria-pressed="' + (u.band === b.id) + '">' + b.label + '</button>'; }).join('') + '</div></fieldset>' + (u.bad ? '<p class="bad" role="alert">' + u.bad + '</p>' : '') + '<button class="dark">Next</button></form>';
    if (u.step === 2) h += h1('Pick a face') + '<div class="faces">' + E.PACKS.map(function (p) { return p.f.slice(0, 2).map(function (f) { return '<button class="fc"' + act('nface', f[0]) + ' aria-pressed="' + (u.face === f[0]) + '">' + S.face(f[0]) + '<b>' + f[1] + '</b></button>'; }).join(''); }).join('') + '</div><button class="dark"' + act('step', 3) + '>Next</button>';
    if (u.step === 3) h += h1('What do you like?') + '<p class="note">Choose up to three.</p>' + favePick(u.faves) + '<button class="dark"' + act('make') + '>Start</button>';
    return h + '</div>';
  }

  /* ------------------------------------------------------------------ the frame */
  var PAGES = { topic: topic, game: gamePage, medals: medals, faces: faces, coins: coins, faves: faves, settings: settings, grown: grown, setup: setup }, MAIN = { today: today, learn: learn, review: review, explore: explore, me: me };
  function app() {
    var t = S.ui.toast ? '<div class="toast" role="status">' + esc(S.ui.toast) + '</div>' : '', demo = BT_STORE.DEMO ? '<p class="demo">A sample child. Nothing here is saved. <a href="./">Leave the sample</a></p>' : '';
    if (S.ui.noSave) demo += '<p class="demo" role="alert">This device is not saving. ' + (BT_STORE.isReadOnly() ? 'A newer version of the app wrote this household; reload the page.' : 'Its storage is full or switched off.') + '</p>';
    if (S.nav === 'play' && S.R) return BT_GAMES.view() + t;
    if (!S.kid() && S.nav !== 'setup') return landing() + t;
    if (PAGES[S.nav]) { var G = S.nav === 'game' && S.GAMES[S.arg]; return '<div class="focus' + (G ? ' ingame" style="--g:' + G.color : '') + '"><button class="x"' + act('close') + ' aria-label="Close">' + S.ic('x', 24) + '</button><main id="main">' + demo + PAGES[S.nav](S.arg) + '</main></div>' + t; }
    var tabs = TABS.map(function (x) { return '<button class="tab"' + act('nav', x[0]) + (S.nav === x[0] ? ' aria-current="page"' : '') + '>' + S.ic(x[2], 24) + '<span>' + x[1] + '</span></button>'; }).join('');
    return '<div class="shell"><nav class="nav" aria-label="Main"><span class="brand"><img src="faces/brainiac.webp" alt="" width="40" height="40">Bizzing Trivia</span>' + tabs + '</nav><main id="main" data-swipe="tabs">' + demo + (MAIN[S.nav] || today)() + '</main></div>' + t;
  }
  window.BT_VIEWS = { app: app, hits: hits, TABS: TABS.map(function (t) { return t[0]; }), PAGES: PAGES, MAIN: MAIN, ready: ready };
})();
