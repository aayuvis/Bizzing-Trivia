/* views.js — the five tabs and the pages behind them, each a function of the state that returns HTML.
   Cards, Master, Buzz, Play, Me, in Bizzing Bee's five-tab layout: a bar on a phone, a rail from 900px; any page behind a tab fills the window with one
   close button. One accent button a page (.go): the next thing to do. */
(function () {
  'use strict';
  var S = window.BT, E = window.BT_E, X = window.BT_INDEX, esc = S.esc, act = S.act, go = S.go, btn = S.btn;
  var TABS = [['cards', 'Cards', 'sparkle'], ['master', 'Master', 'crown'], ['buzz', 'Buzz', 'bulb'], ['play', 'Play', 'gamepad'], ['me', 'Me', 'users']], SHORT = 'JanFebMarAprMayJunJulAugSepOctNovDec';
  var h1 = function (t) { return '<h1 class="h" tabindex="-1">' + esc(t) + '</h1>'; };
  function stat(n, l) { return '<div class="stat"><b>' + (typeof n === 'number' ? n.toLocaleString('en-US') : esc(n)) + '</b><span>' + esc(l) + '</span></div>'; }

  function top(title, sub) { return '<div class="top"><div>' + h1(title) + (sub ? '<p class="hi">' + esc(sub) + '</p>' : '') + '</div>' + S.chip() + '</div>'; }
  function wearing(k) { var p = k.title && E.split(k.title); return p && S.T[p.th] ? E.crownTitle(k.title, S.topic(p.th)) : ''; }

  /* ------------------------------------------------------------------ Cards: the deck, and three doors beside it */
  function cards() {
    var k = S.kid(), d = S.today(), due = E.due(k, d).length, nx = E.nextUp(k, S.T), b = window.BT_BUZZ[0], st = b.stories[d % b.stories.length];
    return top('Cards', wearing(k) || 'Hi, ' + k.name) + '<div class="home">' + BT_CARDS.view() + '<div class="doors">' +
      (due ? door('review', 'retry', 'Do you still know these?', S.plural(due, 'card') + ' to bring back', 'num', due) : '') +
      (nx ? '<button class="door sc"' + act('nav', 'topic/' + nx.th + (S.T[nx.th].more ? '' : '/' + nx.lv)) + ' style="--c:' + S.landColor(nx.th) + '">' + S.scene(S.plate(nx.th)) + '<span class="dt"><span>Next crown</span><b>' + esc(S.topic(nx.th)) + '</b><span>' + (nx.crown ? 'The crown quiz is open' : nx.n + ' of ' + nx.of + ' sets done') + '</span></span></button>' : '') +
      '<button class="door sc"' + act('nav', 'buzz') + ' style="--c:' + st.c + '">' + bigOf(st) + '<span class="dt"><span>The Buzz, ' + esc(b.name) + '</span><b>' + esc(st.head) + '</b></span></button>' +
      (k.pocket.length ? door('nav', 'heart', 'My pocket', S.plural(k.pocket.length, 'fact') + ' to tell people', 'arg', 'pocket') : '') + '</div></div>';
  }
  function door(a, icon, t, sub, kind, v) { return '<button class="door"' + act(a, kind === 'arg' ? v : null) + '><span class="dn">' + (kind === 'num' ? v : S.ic(icon, 28)) + '</span><span class="dt"><b>' + t + '</b><span>' + esc(sub) + '</span></span></button>'; }
  function pocket() {
    var k = S.kid(), h = h1('My pocket'), l = k.pocket.slice().reverse(), names = l.map(function (p) { return p[0]; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    if (!l.length) return h + '<p class="note">Tap the heart on a card to keep it here. Then go and tell somebody.</p>';
    if (names.some(function (n) { return !BT_BANK.get(n); })) { BT_BANK.need(names).then(S.paint, function () { S.ui.pocketBad = true; S.paint(); }); return h + '<p class="note">' + (S.ui.pocketBad ? 'These facts did not arrive. Check the connection, then come back.' : 'Emptying the pocket') + '</p>'; }
    h += '<div class="wide">' + go('Stump a grown-up', 'game', 'stump') + '</div><div class="facts">';
    l.forEach(function (p) { var q = E.find(BT_BANK.get(p[0]), p[1]); if (q) h += '<article style="--c:' + S.landColor(q.th) + '">' + (q.img ? '<img src="' + S.shot(q.img) + '" alt="" loading="lazy">' : '') + '<div><p>' + esc(q.q) + '</p><b>' + esc(q.c[0]) + '</b><p>' + esc(q.f) + '</p></div><button' + act('unpocket', p[0] + ':' + p[1]) + ' aria-label="Take ' + esc(q.c[0]) + ' out of my pocket">' + S.ic('x', 22) + '</button></article>'; });
    return h + '</div>';
  }

  /* ------------------------------------------------------------------ Master: from simple to niche */
  var SHELF = [['simple', 'Simple'], ['deep', 'Deeper'], ['niche', 'Niche'], ['see', 'Pictures']];
  function shelfOf(id) { var all = X.themes.map(function (t) { return t.id; }); return id === 'niche' ? X.niche.map(function (t) { return t.id; }) : id === 'see' ? X.visual.map(function (t) { return t.id; }) : all.filter(function (t) { return (E.SIMPLE.indexOf(t) >= 0) === (id === 'simple'); }); }
  function master() {
    var k = S.kid(), sh = S.ui.shelf || 'simple', f = S.ui.find || '', nx = E.nextUp(k, S.T), n = E.stats(k).crowns;
    return top('Master', n ? S.plural(n, 'crown') + (wearing(k) ? ', ' + wearing(k) : '') : 'Five sets and a crown quiz make you the expert') +
      (nx ? '<section class="lead" style="--c:' + S.landColor(nx.th) + '">' + S.scene(S.plate(nx.th)) + '<div><b>' + esc(S.topic(nx.th)) + (S.T[nx.th].more ? '' : ', level ' + nx.lv) + '</b>' + setPips(k, nx.shard, nx.of) + '</div>' + (nx.crown ? go('Crown quiz', 'crown', nx.shard) : go('Set ' + (nx.n + 1), 'learnset', nx.shard + ':' + nx.n)) + '</section>' : '') +
      '<div class="pills" role="group" aria-label="Shelf">' + SHELF.map(function (x) { return '<button class="pill"' + act('set', 'shelf:' + x[0]) + ' aria-pressed="' + (sh === x[0]) + '">' + x[1] + '<span>' + shelfOf(x[0]).length + '</span></button>'; }).join('') + '</div>' +
      '<label class="find">' + S.ic('search', 22) + '<span class="sr">Find a topic</span><input id="find" type="search" autocomplete="off" placeholder="Sharks? Chess? Volcanoes?" value="' + esc(f) + '"></label><div id="hits">' + hits(f) + '</div>' +
      '<div class="topics">' + shelfOf(sh).map(function (t) { return tile(k, t); }).join('') + '</div>';
  }
  function setPips(k, shard, of) { var s = ''; for (var i = 0; i < of; i++) s += '<i class="' + (E.stopStars(k, shard, i) ? 'on' : '') + '"></i>'; return '<span class="pip5" role="img" aria-label="' + E.setsDone(k, shard, 10 * of) + ' of ' + of + ' sets done">' + s + '</span>'; }
  function tile(k, t) {
    var T = S.T[t], lv = T.more ? 1 : E.level(k), sh = t + '-' + lv, of = E.setsOf(T.n[lv - 1]), crown = k.crowns[sh], pic = !T.more || T.see;
    return '<button class="topic' + (pic ? ' scenic' : '') + '" style="--c:' + S.landColor(t) + '"' + act('nav', 'topic/' + t) + '>' + (pic ? S.view(t) : '') + '<span class="tk">' + S.mark(t) + '</span><b>' + esc(S.topic(t)) + '</b>' + (crown ? '<span class="tc">' + S.ic('crown', 20) + ' Mastered</span>' : setPips(k, sh, of)) + '</button>';
  }
  function hits(f) {
    var q = f.trim().toLowerCase(); if (!q) return '';
    var l = Object.keys(S.T).filter(function (t) { return (S.topic(t) + ' ' + (S.T[t].re || '')).toLowerCase().indexOf(q) >= 0 || (S.T[t].more && !S.T[t].see && X.niche.some(function (n) { return n.id === t && n.re.toLowerCase().indexOf(q) >= 0; })); }).slice(0, 12).map(function (t) { return btn(S.topic(t), 'nav', 'topic/' + t); });
    return '<div class="hits">' + (l.join('') || '<p class="note">No topic has that name yet.</p>') + '</div>';
  }
  function topic(arg) {
    var k = S.kid(), p = String(arg || '').split('/'), t = S.T[p[0]] ? p[0] : 'animals', T = S.T[t], lv = T.more ? 1 : T.n[+p[1] - 1] ? +p[1] : E.level(k), sh = t + '-' + lv, len = T.n[lv - 1], n = E.stopCount(len), of = E.setsOf(len), now = E.nowStop(k, sh, len), done = E.setsDone(k, sh, len), crown = k.crowns[sh], h = '';
    h += '<section class="hero" style="--c:' + S.landColor(t) + '">' + S.scene(S.plate(t)) + '<div class="hb">' + S.mark(t) + '<div>' + h1(S.topic(t)) + '<p>' + (crown ? 'You are ' + esc(E.crownTitle(sh, S.topic(t))) : done ? done + ' of ' + of + ' sets, then the crown' : of > 1 ? of + ' sets, then the crown' : 'One set, then the crown') + '</p></div></div></section>';
    if (!T.more) h += '<div class="pills" role="group" aria-label="Level">' + [1, 2, 3, 4, 5].map(function (l) { return '<button class="pill"' + act('nav', 'topic/' + t + '/' + l) + ' aria-pressed="' + (l === lv) + '"><b>' + l + '</b><span>' + E.LEVELS[l].name + '</span>' + (k.crowns[t + '-' + l] ? S.ic('crown', 18) : '') + '</button>'; }).join('') + '</div>';
    h += '<ol class="sets" style="--c:' + S.landColor(t) + '">';
    for (var i = 0; i < of; i++) { var st = E.stopStars(k, sh, i), open = E.stopOpen(k, sh, i), lead = i === now && !crown;
      h += '<li class="' + (st ? 'done' : lead ? 'now' : open ? '' : 'shut') + '"><b>' + (open ? i + 1 : S.ic('lock', 20)) + '</b><span class="sn">Set ' + (i + 1) + (st ? S.stars(st) : '') + '</span>' + (open ? (/^wmeaning|^wroots|^wbreak/.test(t) ? '' : btn('Cards', 'learnset', sh + ':' + i)) + (lead ? go('Quiz', 'stop', sh + ':' + i) : btn('Quiz', 'stop', sh + ':' + i)) : '') + '</li>'; }
    h += '<li class="crownrow ' + (crown ? 'done' : done === of ? 'now' : 'shut') + '"><b>' + S.ic('crown', 26) + '</b><span class="sn">' + (crown ? 'Crown won' : 'Crown quiz') + '<em>' + Math.min(12, len) + ' questions from ' + (of > 1 ? 'every set' : 'the set') + '</em></span>' + (done === of ? (crown ? btn('Again', 'crown', sh) : go('Take it', 'crown', sh)) : '') + '</li></ol>';
    if (n > of) { h += '<h2 class="h2">More sets</h2><ol class="road" style="--c:' + S.landColor(t) + '">'; for (i = of; i < n; i++) { st = E.stopStars(k, sh, i); open = E.stopOpen(k, sh, i); h += '<li><button class="stp' + (st ? ' done' : '') + '"' + act('stop', sh + ':' + i) + (open ? '' : ' disabled') + ' aria-label="Set ' + (i + 1) + (st ? ', done with ' + st + ' of 3 stars' : open ? '' : ', locked') + '"><b>' + (open ? i + 1 : S.ic('lock', 20)) + '</b>' + S.stars(st) + '</button></li>'; } h += '</ol>'; }
    return h;
  }
  function crowns() { var k = S.kid(), l = Object.keys(k.crowns).sort(function (a, b) { return k.crowns[b] - k.crowns[a]; }); return h1('My crowns') + (l.length ? '<p class="note">Tap a crown to wear its title.</p><div class="crowns">' + l.map(function (sh) { var p = E.split(sh); return '<button' + act('title', sh) + ' aria-pressed="' + (k.title === sh) + '" style="--c:' + S.landColor(p.th) + '">' + S.mark(p.th) + '<b>' + esc(E.crownTitle(sh, S.topic(p.th))) + '</b><span>' + (k.title === sh ? 'Wearing' : 'Won ' + date(k.crowns[sh])) + '</span></button>'; }).join('') + '</div>' : '<p class="note">Finish the sets of a topic, then win its crown quiz. The crown and its title are yours for good.</p>' + btn('Pick a topic', 'nav', 'master')); }

  /* ------------------------------------------------------------------ The Buzz: this month's news worth knowing */
  /* a story's own number, in place of a picture: news never carries a painting */
  function bigOf(s) { return '<span class="big"><b>' + esc(s.big[0]) + '</b> ' + esc(s.big[1]) + '</span>'; }
  function buzz() {
    var k = S.kid(), id = S.ui.month || window.BT_BUZZ[0].id, b = window.BT_BUZZ.filter(function (x) { return x.id === id; })[0] || window.BT_BUZZ[0], best = k.buzz[b.id];
    var h = top('The Buzz', b.name) + (window.BT_BUZZ.length > 1 ? '<div class="pills">' + window.BT_BUZZ.map(function (x) { return '<button class="pill"' + act('set', 'month:' + x.id) + ' aria-pressed="' + (x === b) + '">' + esc(x.name) + '</button>'; }).join('') + '</div>' : '');
    h += '<section class="block now"><b class="num">' + (best == null ? '10' : best) + '</b><div class="bt"><b>' + (best == null ? 'The Buzz quiz' : best >= 8 ? 'Newshound' : 'Your best this month') + '</b><span>' + (best == null ? 'Every answer is in the stories below' : 'of 10. Eight wins the medal') + '</span></div>' + go(best == null ? 'Take the quiz' : 'Again', 'buzz', b.id) + '</section><div class="news">';
    b.stories.forEach(function (s, i) { h += '<article class="' + (i === 0 ? 'first' : '') + '" style="--c:' + s.c + '">' + bigOf(s) + '<div><span class="ctag">' + esc(s.tag) + '</span><h2>' + esc(s.head) + '</h2><p>' + esc(s.text) + '</p><p class="wow">' + esc(s.wow) + '</p><p class="src">' + esc(s.on) + '. From ' + esc(s.from) + '</p></div></article>'; });
    return h + '</div>';
  }

  /* ------------------------------------------------------------------ Play */
  var HUBS = [['see', 'Look closely'], ['big', 'Big games'], ['fast', 'Quick games'], ['us', 'Play together']];
  function gtile(id) { var G = S.GAMES[id], b = S.kid().best[id]; var best = id === 'squares' ? (b ? 'Won' : '') : id === 'duel' ? (b ? 'Beat ' + E.FOES[b - 1].name : '') : id === 'stump' ? '' : id === 'climb' ? (b ? 'Best: rung ' + b : '') : b ? 'Best: ' + b : '';
    return '<button class="gt" style="--g:' + G.color + '"' + act('nav', 'game/' + id) + '><span class="gp">' + S.scene(G.art) + S.face(G.hero) + '</span><b>' + esc(G.name) + '</b><span>' + esc(best || G.line) + '</span></button>'; }
  function play() {
    var k = S.kid(), d = S.today(), t = k.ten && k.ten.d === d ? k.ten : null, part = t && t.res.length, done = t && t.done, ids = Object.keys(S.GAMES);
    return top('Play', 'Win coins, spend them in the shop') + '<section class="block now"><b class="num">' + (done ? t.res.filter(Boolean).length : 10) + '</b><div class="bt"><b>Today’s ten</b><span>' + (done ? 'right today. Ten more tomorrow' : part ? part + ' done' : 'The same ten all day, from your topics and a few surprises') + '</span></div>' + (done ? '' : go(part ? 'Carry on' : 'Start', 'ten')) + '</section>' +
      HUBS.map(function (g) { return '<h2 class="h2">' + g[1] + '</h2><div class="tiles">' + ids.filter(function (x) { return S.GAMES[x].hub === g[0]; }).map(gtile).join('') + '</div>'; }).join('');
  }

  /* ------------------------------------------------------------------ Review, and the coach */
  function review() {
    var k = S.kid(), d = S.today(), all = E.misses(k), due = E.due(k, d), C = E.coach(k), h = h1('Review');
    if (due.length) h += '<section class="block now"><b class="num">' + due.length + '</b><div class="bt"><b>Do you still know these?</b><span>Right today and once more in three days, and it is yours for good</span></div>' + go('Review ' + Math.min(10, due.length), 'review') + '</section>';
    else { var when = all.length ? all[0].due - d : 0; h += '<section class="block"><b class="num">0</b><div class="bt"><b>Nothing to review today</b><span>' + (all.length ? S.plural(all.length, 'question') + ' waiting. The first comes back ' + (when === 1 ? 'tomorrow' : 'in ' + when + ' days') : 'Cards you turn over and questions you miss come back here the next day') + '</span></div></section>'; }
    if (C.all.length) {
      var w = C.weak[0] || null, s = C.strong[0] || null;
      h += '<h2 class="h2">Coach</h2><section class="block coach">' + S.face('brainiac') + '<div class="bt"><b>' + (w ? esc(S.topic(w.th)) + ' trips you most' : s ? 'You are strongest in ' + esc(S.topic(s.th)) : 'You are steady in every topic so far') + '</b><span>' + (w ? w.right + ' of ' + w.of + ' right first time. Read the fact after each answer, then try a stop one level down' : 'Try a topic you have not opened yet') + '</span></div>' + (w ? btn('Practise', 'nav', 'topic/' + w.th + '/' + Math.max(1, E.level(k) - 1)) : btn('Topics', 'nav', 'master')) + '</section>';
      h += '<div class="chart">' + C.all.map(function (x) { return '<button' + act('nav', 'topic/' + x.th) + '><span>' + esc(S.topic(x.th)) + '</span><i><em style="width:' + Math.round(100 * x.pct) + '%;background:' + S.landColor(x.th) + '"></em></i><b>' + Math.round(100 * x.pct) + '%</b></button>'; }).join('') + '</div><p class="note">Right the first time, in topics with ten or more tries.</p>';
    }
    return h;
  }

  function gamePage(id) {
    var G = S.GAMES[id], k = S.kid(); if (!G) return play(); var lv = S.ui.lv || E.level(k), h = '<div class="setup">' + S.scene(G.art) + '<div class="setup-h">' + S.face(G.hero, 'hero') + '<div>' + h1(G.name) + '<p>' + esc(G.line) + '</p></div></div>';
    if (id === 'classic' || id === 'match') h += pick('Topics', [['all', 'A mix'], ['lore', 'Word Lore']].concat(k.faves.map(function (t) { return [t, S.topic(t)]; })), S.ui.th || 'all', 'th');
    if (id === 'flags') h += pick('Where', [['all', 'The world'], ['vflagsas', 'Asia'], ['vflagseu', 'Europe'], ['vflagsaf', 'Africa'], ['vflagsam', 'Americas'], ['vflagsoc', 'Oceania']], S.ui.area || 'all', 'area');
    if (id === 'places') h += pick('What', [['all', 'A mix'], ['vbuilt', 'Buildings'], ['vwild', 'Nature'], ['vparks', 'US parks']], S.ui.area || 'all', 'area');
    if (id === 'duel') h += '<div class="pick"><span id="p-foe">Your rival</span><div class="foes" role="group" aria-labelledby="p-foe">' + E.FOES.map(function (f, i) { return '<button' + act('set', 'foe:' + i) + ' aria-pressed="' + ((S.ui.foe || 0) === i) + '">' + S.face(f.id) + '<b>' + f.name + '</b><span>' + ['Easy-going', 'Sharp', 'Very sharp', 'Nearly perfect'][i] + '</span></button>'; }).join('') + '</div></div>';
    if (id === 'squares' || id === 'clock') h += pick('Topics', [['all', 'General'], ['lore', 'Word Lore']], S.ui.th === 'lore' ? 'lore' : 'all', 'th');
    if (id === 'night') { ready(); h += pick('Players', [[2, '2'], [3, '3'], [4, '4']], S.ui.np, 'np') + '<div class="players">' + S.ui.players.slice(0, S.ui.np).map(function (p, i) { return '<div class="player"><label><span class="sr">Player ' + (i + 1) + ' name</span><input data-player="' + i + '" maxlength="14" value="' + esc(p.name) + '"></label><button class="btn"' + act('plv', i) + ' aria-label="' + esc(p.name) + ', level ' + p.lv + '. Change level">Level ' + p.lv + '</button></div>'; }).join('') + '</div><p class="note">Give a grown-up level 5 and a six-year-old level 1, and it is a fair match.</p>'; }
    else if (!/^(climb|reveal|stump)$/.test(id)) h += pick('Level', [1, 2, 3, 4, 5].map(function (l) { return [l, String(l)]; }), lv, 'lv');
    return h + '<button class="dark"' + act('game', id) + '>Start</button></div>';
  }
  function ready() { if (!S.ui.players) { var k = S.kid(); S.ui.np = 2; S.ui.players = [{ name: k.name, lv: E.level(k) }, { name: 'Player 2', lv: 5 }, { name: 'Player 3', lv: 3 }, { name: 'Player 4', lv: 3 }]; } }
  function pick(label, opts, on, key) { return '<div class="pick"><span id="p-' + key + '">' + label + '</span><div class="pills" role="group" aria-labelledby="p-' + key + '">' + opts.map(function (o) { return '<button class="pill"' + act('set', key + ':' + o[0]) + ' aria-pressed="' + (String(o[0]) === String(on)) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div></div>'; }

  /* ------------------------------------------------------------------ Me */
  function me() {
    var k = S.kid(), d = S.today(), st = E.stats(k), due = E.due(k, d).length, h = top('Me');
    h += '<section class="block"><span class="av">' + S.face(k.face) + '</span><div class="bt"><b>' + esc(k.name) + '</b><span>' + esc(wearing(k) || 'No title yet. Win a crown') + '</span></div>' + btn('Change face', 'nav', 'faces') + '</section>';
    var W = E.weekBars(k, d), max = Math.max(10, Math.max.apply(null, W.map(function (x) { return x.n; }))), sum = W.reduce(function (a, x) { return a + x.n; }, 0);
    h += '<div class="stats">' + stat(st.crowns, st.crowns === 1 ? 'crown' : 'crowns') + stat(st.known, 'answers known') + stat(k.flips, 'cards turned') + '</div>';
    h += '<section class="block week"><div class="bt"><b class="num">' + sum + '</b><span>right in the last seven days</span></div><div class="bars" aria-hidden="true">' + W.map(function (x) { return '<span class="' + (x.day === d ? 'on' : '') + '"><i style="height:' + Math.max(6, Math.round(64 * x.n / max)) + 'px"></i><em>' + 'TFSSMTW'[((x.day % 7) + 7) % 7] + '</em></span>'; }).join('') + '</div></section>';
    h += '<div class="list">' + row('Review and coach', due ? due + ' ready' : 'Nothing due', 'review', 'retry') + row('My crowns', st.crowns ? String(st.crowns) : '', 'crowns', 'crown') + row('My pocket', k.pocket.length ? S.plural(k.pocket.length, 'fact') : '', 'pocket', 'heart') + row('Medals', Object.keys(k.medals).length + ' of ' + E.MEDALS.length, 'medals', 'trophy') + row('Shop', S.plural(k.coins.n, 'coin'), 'shop', 'coin') + row('My topics', k.faves.map(S.topic).join(', ') || 'Choose three', 'faves', 'star') + row('Settings', '', 'settings', 'sliders') + row('Grown-ups', '', 'grown', 'lock') + '</div>';
    h += '<h2 class="h2">Who is playing</h2><div class="kids">' + S.h.kids.map(function (c) { return '<button class="kidb"' + act('who', c.id) + ' aria-pressed="' + (c.id === k.id) + '">' + S.face(c.face) + '<b>' + esc(c.name) + '</b></button>'; }).join('') + '<button class="kidb add"' + act('nav', 'setup') + '>' + S.ic('plus', 30) + '<b>Add a child</b></button></div>';
    return h;
  }
  /* ------------------------------------------------------------------ the shop: looks and helps, never questions */
  function shop() { var k = S.kid(), h = h1('Shop') + '<p class="purse">' + S.ic('coin', 26) + ' ' + S.plural(k.coins.n, 'coin') + ' ' + btn('How I earned them', 'nav', 'coins') + '</p>';
    h += '<section class="block"><b class="num">' + k.helps + '</b><div class="bt"><b>Take two away</b><span>' + (k.helps === 1 ? 'help' : 'helps') + ' left. It clears two wrong choices in a game</span></div>' + '<button class="btn"' + act('buyhelp') + (k.coins.n < E.HELP || k.helps >= 9 ? ' disabled' : '') + '>' + (k.helps >= 9 ? 'Nine is the most' : E.HELP + ' coins') + '</button></section>';
    h += '<h2 class="h2">Card looks</h2><div class="looks">' + E.BACKS.map(function (b) { var own = k.looks.indexOf(b.id) >= 0, on = k.look === b.id; return '<button' + act(own ? 'wearback' : 'buyback', b.id) + (!own && k.coins.n < b.price ? ' disabled' : '') + ' aria-pressed="' + on + '"><span class="card mini b-' + b.id + '" style="--c:#FF8FC6"></span><b>' + b.name + '</b><span>' + (on ? 'Using' : own ? 'Use' : b.price + ' coins') + '</span></button>'; }).join('') + '</div>';
    return h + facePacks(k); }
  function row(t, v, to, icon) { return '<button class="rowb"' + act('nav', to) + '>' + S.ic(icon, 24) + '<b>' + t + '</b><span>' + esc(v) + '</span></button>'; }
  function medals() { var k = S.kid(), s = E.stats(k); return h1('Medals') + '<div class="medals">' + E.MEDALS.map(function (m) { var got = k.medals[m.id], n = Math.min(m.need, m.of(s, k)); return '<div class="medal' + (got ? ' got' : '') + '"><span>' + S.ic(/^crowns|^niche/.test(m.id) ? 'crown' : m.id === 'buzz' ? 'bulb' : m.id === 'duel' ? 'swords' : /^land/.test(m.id) ? 'compass' : /^known/.test(m.id) ? 'bulb' : /^back/.test(m.id) ? 'retry' : /^perfect/.test(m.id) ? 'target' : 'trophy', 34) + '</span><b>' + esc(m.name) + '</b><p>' + esc(m.why) + '</p>' + (got ? '<em>Won ' + date(got) + '</em>' : m.need > 1 ? '<em>' + n.toLocaleString('en-US') + ' of ' + m.need.toLocaleString('en-US') + '</em>' : '') + '</div>'; }).join('') + '</div>'; }
  function date(d) { return new Date(d * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); }
  function faces() { var k = S.kid(); return h1('Faces') + '<p class="purse">' + S.ic('coin', 26) + ' ' + S.plural(k.coins.n, 'coin') + '</p>' + facePacks(k); }
  function facePacks(k) { return E.PACKS.map(function (p) { return '<h2 class="h2">' + p.name + '</h2><div class="faces">' + p.f.map(function (f) { var F = E.FACES[f[0]], own = E.ownsFace(k, F.id), lock = F.need && !k.medals[F.need], m = lock && E.MEDALS.filter(function (x) { return x.id === F.need; })[0];
      var st = k.face === F.id ? 'Wearing' : own ? 'Wear' : lock ? 'Medal: ' + m.name : F.price + ' coins';
      return '<button class="fc' + (own ? '' : ' shut') + '"' + act(own ? 'wear' : 'buy', F.id) + (!own && (lock || k.coins.n < F.price) ? ' disabled' : '') + ' aria-pressed="' + (k.face === F.id) + '">' + S.face(F.id) + '<b>' + esc(F.name) + '</b><span>' + esc(st) + '</span></button>'; }).join('') + '</div>'; }).join(''); }
  var WHY = { answer: 'Right answers', stop: 'Sets finished', game: 'Games played well', contest: 'The summit of The Climb', mastery: 'Crowns won', help: 'Take two away' };
  function why(w) { return WHY[w] || (/^back:/.test(w) ? 'The card look ' + (E.BACKS.filter(function (b) { return 'back:' + b.id === w; })[0] || {}).name : 'The face ' + ((E.FACES[String(w).slice(5)] || {}).name || '')); }
  function coins() { var k = S.kid(), l = k.coins.led.slice().reverse().slice(0, 60); return h1('Coins') + '<div class="stats">' + stat(k.coins.n, 'coins') + '</div><p class="note">A new right answer is 1 coin when six in ten of the round are right. A set is 5, a game played well 5, the summit 10, a crown 20. At most 100 a day.</p><div class="ledger">' + (l.map(function (x) { return '<div><span>' + date(x.d) + '</span><b>' + esc(why(x.why)) + '</b><em>' + (x.n > 0 ? '+' : '−') + Math.abs(x.n) + '</em></div>'; }).join('') || '<p class="note">Your first coins will show here.</p>') + '</div>'; }
  function favePick(list) { return '<div class="fpick">' + E.LANDS.map(function (l) { return l.topics.filter(function (t) { return l.id !== 'lore' || t === 'words' || t === 'eponyms'; }).map(function (t) { return '<button style="--c:' + S.COLOR[l.id] + '"' + act('fave', t) + ' aria-pressed="' + (list.indexOf(t) >= 0) + '">' + S.sticker(t) + '<span>' + esc(S.topic(t)) + '</span></button>'; }).join(''); }).join('') + '</div>'; }
  function faves() { return h1('My topics') + '<p class="note">Choose up to three. Your cards and Today’s ten lean towards these.</p>' + favePick(S.kid().faves); }
  function settings() { var P = S.h.prefs; return h1('Settings') + '<div class="setl">' + pick('Look', [['auto', 'Device'], ['light', 'Light'], ['dusk', 'Dusk']], P.look, 'look') + pick('Sound', [['true', 'On'], ['false', 'Off']], P.sound, 'sound') + pick('Read questions aloud', [['auto', 'Ages 6–7'], ['on', 'Always'], ['off', 'Never']], P.read, 'read') +
    (location.protocol === 'file:' ? '' : '<div class="pick"><span>Play without the internet</span>' + btn(S.ui.saveAll || 'Save everything (60 MB)', 'saveall') + '</div>') + '</div><p class="note"><a href="privacy.html">Privacy</a></p>'; }

  /* ------------------------------------------------------------------ Grown-ups */
  function grown() {
    if (!S.ui.adult && !BT_STORE.DEMO) { var set = S.h.pin; return '<form class="pin" data-form="pin">' + h1('Grown-ups') + '<label for="pin">' + (set ? 'Your four-digit PIN' : 'Choose a four-digit PIN') + '</label><input id="pin" name="pin" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" type="password" required>' + (S.ui.pinBad ? '<p class="bad" role="alert">That is not the PIN</p>' : '') + '<button class="dark">' + (set ? 'Open' : 'Set the PIN') + '</button><p class="note">The PIN keeps small hands out. It is not security: anyone who can clear this browser can remove it.</p></form>'; }
    var h = h1('Grown-ups'), d = S.today();
    S.h.kids.forEach(function (k) { var C = E.coach(k), W = E.weekBars(k, d).reduce(function (a, x) { return a + x.n; }, 0), slip = E.misses(k).length;
      h += '<section class="report"><div class="rep-h">' + S.face(k.face) + '<h2>' + esc(k.name) + '</h2></div><div class="stats">' + stat(E.known(k), 'answers known') + stat(W, 'right this week') + stat(k.back, 'remembered on later days') + stat(slip, 'waiting in Review') + '</div>' +
        (C.all.length ? '<p>' + (C.strong.length ? 'Strongest: ' + esc(C.strong.slice(0, 3).map(function (x) { return S.topic(x.th); }).join(', ')) + '. ' : '') + (C.weak.length ? 'Needs help: ' + esc(C.weak.slice(0, 3).map(function (x) { return S.topic(x.th); }).join(', ')) + '. Ask about one of these at dinner.' : 'No weak topic so far.') + '</p>' : '<p>The report fills in after ten questions in a topic.</p>') +
        pick('Level', [['0', 'Automatic (' + E.level(Object.assign({}, k, { fixed: 0 })) + ')'], 1, 2, 3, 4, 5].map(function (l) { return Array.isArray(l) ? l : [l, String(l)]; }), k.fixed || 0, 'fix-' + k.id) + '<div class="row">' + (S.ui.sure === k.id ? '<b>Remove ' + esc(k.name) + ' and everything they have done?</b>' + btn('Remove', 'rmkid', k.id) + btn('Keep', 'sure', '') : btn('Remove ' + k.name, 'sure', k.id)) + '</div></section>'; });
    h += '<h2 class="h2">Marked questions</h2>' + (S.h.flags.length ? '<div class="flags">' + S.h.flags.map(function (f) { return '<div><b>' + esc(f.q) + '</b><span>Marked answer: ' + esc(f.a) + '. Question ' + esc(f.id) + '</span></div>'; }).join('') + '</div><div class="row">' + btn('Copy the list', 'copyflags') + btn('Clear it', 'clearflags') + '</div>' : '<p class="note">When a child taps “Something wrong?” the question is listed here. Nothing is sent.</p>');
    h += '<h2 class="h2">Backup</h2><div class="row">' + btn('Save a backup file', 'backup') + '<label class="btn file"><span>Restore from a file</span><input type="file" id="restore" accept="application/json,.json"></label></div>';
    h += '<h2 class="h2">Erase</h2><div class="row">' + (S.ui.sure === 'all' ? '<b>Erase every child on this device? This cannot be undone.</b>' + btn('Erase everything', 'erase') + btn('Keep', 'sure', '') : btn('Erase everything on this device', 'sure', 'all')) + '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ the front door */
  function landing() {
    var P = [['Cards', 'Turn over a fact you will want to tell somebody. ' + X.total.toLocaleString('en-US') + ' to find.', 'fair', '#FF8FC6'], ['Master', 'From animals to octopuses to secret codes. Win the crown and the title is yours.', 'climb', '#FFC233'], ['Buzz', 'The month’s news worth knowing, written for children.', '', '#5FD6C4'], ['Play', Object.keys(S.GAMES).length + ' games, from flags to spelling duels. Win coins and spend them.', 'stage', '#B9A0FF']];
    return '<div class="land"><header><span class="brand"><img src="faces/brainiac.webp" alt="" width="44" height="44">Bizzing Trivia</span><button class="btn"' + act('demo') + '><span>See a sample child</span></button></header><main id="main"><div class="land-h"><div class="land-w"><h1 class="big" tabindex="-1">Know what nobody else knows.</h1><p>Amazing facts for ages 6 to 14. Turn over a card, master a topic, beat your grown-ups.</p>' + '<button class="dark"' + act('setup') + '>Start your own</button></div>' + BT_CARDS.view() + '</div>' +
      '<div class="land-t">' + P.map(function (p) { return '<section style="--c:' + p[3] + '">' + (p[2] ? S.scene(p[2]) : bigOf({ big: [window.BT_BUZZ[0].stories.length, 'stories, ' + window.BT_BUZZ[0].name] })) + '<h2>' + p[0] + '</h2><p>' + p[1] + '</p></section>'; }).join('') + '</div><footer><p>No ads, no accounts, nothing sent anywhere. <a href="privacy.html">Privacy</a></p></footer></main></div>';
  }
  function setup() {
    var u = S.ui.new = S.ui.new || { step: 1, name: '', band: null, face: 'brainiac', faves: [] }, h = '<div class="setup">';
    if (u.step === 1) h += '<form data-form="name">' + h1('Who is playing?') + '<label for="name">First name</label><input id="name" name="name" maxlength="16" autocomplete="off" required value="' + esc(u.name) + '"><fieldset><legend>Age</legend><div class="pills">' + E.BANDS.map(function (b) { return '<button type="button" class="pill"' + act('band', b.id) + ' aria-pressed="' + (u.band === b.id) + '">' + b.label + '</button>'; }).join('') + '</div></fieldset>' + (u.bad ? '<p class="bad" role="alert">' + u.bad + '</p>' : '') + '<button class="dark">Next</button></form>';
    if (u.step === 2) h += h1('Pick a face') + '<div class="faces">' + E.PACKS.map(function (p) { return p.f.slice(0, 2).map(function (f) { return '<button class="fc"' + act('nface', f[0]) + ' aria-pressed="' + (u.face === f[0]) + '">' + S.face(f[0]) + '<b>' + f[1] + '</b></button>'; }).join(''); }).join('') + '</div><button class="dark"' + act('step', 3) + '>Next</button>';
    if (u.step === 3) h += h1('What do you like?') + '<p class="note">Choose up to three.</p>' + favePick(u.faves) + '<button class="dark"' + act('make') + '>Start</button>';
    return h + '</div>';
  }

  /* ------------------------------------------------------------------ the frame */
  var PAGES = { review: review, pocket: pocket, crowns: crowns, shop: shop, topic: topic, game: gamePage, medals: medals, faces: faces, coins: coins, faves: faves, settings: settings, grown: grown, setup: setup }, MAIN = { cards: cards, master: master, buzz: buzz, play: play, me: me };
  function app() {
    var t = S.ui.toast ? '<div class="toast" role="status">' + esc(S.ui.toast) + '</div>' : '', demo = BT_STORE.DEMO ? '<p class="demo">A sample child. Nothing here is saved. <a href="./">Leave the sample</a></p>' : '';
    if (S.ui.noSave) demo += '<p class="demo" role="alert">This device is not saving. ' + (BT_STORE.isReadOnly() ? 'A newer version of the app wrote this household; reload the page.' : 'Its storage is full or switched off.') + '</p>';
    if (S.nav === 'round' && S.R) return BT_GAMES.view() + t;
    if (!S.kid() && S.nav !== 'setup') return landing() + t;
    if (PAGES[S.nav]) { var G = S.nav === 'game' && S.GAMES[S.arg]; return '<div class="focus' + (G ? ' ingame" style="--g:' + G.color : '') + '"><button class="x"' + act('close') + ' aria-label="Close">' + S.ic('x', 24) + '</button><main id="main">' + demo + PAGES[S.nav](S.arg) + '</main></div>' + t; }
    var tabs = TABS.map(function (x) { return '<button class="tab"' + act('nav', x[0]) + (S.nav === x[0] ? ' aria-current="page"' : '') + '>' + S.ic(x[2], 24) + '<span>' + x[1] + '</span></button>'; }).join('');
    return '<div class="shell"><nav class="nav" aria-label="Main"><span class="brand"><img src="faces/brainiac.webp" alt="" width="40" height="40">Bizzing Trivia</span>' + tabs + '</nav><main id="main" data-swipe="tabs">' + demo + (MAIN[S.nav] || cards)() + '</main></div>' + t;
  }
  window.BT_VIEWS = { app: app, hits: hits, TABS: TABS.map(function (t) { return t[0]; }), PAGES: PAGES, MAIN: MAIN, ready: ready };
})();
