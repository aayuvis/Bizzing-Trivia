/* cards.js — the deck on the front tab: read, guess, turn it over. Ten to a pack, then three questions on them.
   A card teaches and proves nothing: what was turned over is asked again tomorrow (engine.learnCard). */
(function () {
  'use strict';
  var S = window.BT, E = window.BT_E, B = window.BT_BANK, X = window.BT_INDEX, rnd = Math.random, esc = S.esc, act = S.act, guest = null;
  function who() { return S.kid() || (guest = guest || E.newKid('guest', 'You', 1, 'brainiac', ['animals', 'space'])); }
  function some(a, n) { return E.shuffle(a, rnd).slice(0, n); }

  /* which files a mixed pack comes from: the child's own topics, some surprises, one picture topic */
  function mixed(k) {
    var lv = E.level(k), all = window.BT_GAMES.GENERAL, f = some(k.faves, 2), o = some(all.filter(function (t) { return f.indexOf(t) < 0; }), 5 - f.length);
    return f.concat(o).map(function (t) { return t + '-' + lv; }).concat(some(X.visual.filter(function (t) { return !/^(vflags|vshapes|vsays|vdishes)/.test(t.id); }), 1).map(function (t) { return t.id + '-1'; }));
  }
  function deal(o) {
    o = o || {}; var k = who(), D = S.D = Object.assign({ loading: true, i: 0, flip: false, log: [], title: '' }, o), names = o.shard ? [o.shard] : k === guest ? ['animals-2', 'space-2', 'vbeasts-1', 'food-2', 'body-2'] : mixed(k);
    D.retry = function () { deal(o); };
    B.need(names).then(function () { if (S.D !== D) return; var l = names.map(function (n) { return B.get(n); });
      D.items = o.set != null ? E.stopSlice(l[0], o.set).filter(E.cardable) : E.drawCards(k, l, k === guest ? 5 : E.PACK, rnd); D.loading = false; S.paint(); }, function () { if (S.D === D) { D.failed = true; S.paint(); } });
  }
  function flip() { var D = S.D; if (!D || D.loading || D.flip) return; D.flip = true; D.turn = true; S.hush(); S.sfx('flip'); if (S.kid()) { E.sawCard(S.kid(), D.items[D.i]); S.save(); } S.paint(); D.turn = false; S.focus('.cardacts [data-arg="1"]'); }
  function next(knew) { var D = S.D; if (!D || !D.flip) return; D.log.push({ q: D.items[D.i], knew: knew ? 1 : 0 }); D.i++; D.flip = false; S.hush(); if (D.i >= D.items.length) { S.D = null; return D.set != null ? window.BT_APP.A.setquiz(D.shard + ':' + D.set) : window.BT_APP.A.quick(D); } D.deal = true; S.paint(); D.deal = false; S.focus('.card'); }
  function like() { var D = S.D, q = D.items[D.i], sh = E.likeThis(q, X.niche); deal({ shard: sh, title: S.topic(E.split(sh).th) }); S.paint(); scrollTo(0, 0); }
  function save() { var D = S.D, k = S.kid(); if (!k) return; E.pocket(k, D.items[D.i]); S.save(); S.paint(); }
  function read() { var D = S.D, q = D.items[D.i]; S.speak(D.flip ? q.c[0] + '. ' + q.f : q.q); }

  function face(q, D) {
    var k = who(), long = q.q.length > 95 ? ' long' : '', c = 'card ' + (D.flip ? 'over ' : '') + 'b-' + k.look + (D.turn ? ' turn' : D.deal ? ' deal' : ''), art = q.img ? '<figure class="cimg ' + q.k + '"><img src="' + S.shot(q.img) + '" alt="' + (D.flip ? '' : 'The picture this card is about') + '">' + (/^(place|era|tale|wild)$/.test(q.k) ? '<figcaption>A painting, not a photo</figcaption>' : '') + '</figure>' : '<div class="cart">' + S.scene(S.plate(q.th)) + '<span class="ctile">' + S.mark(q.th) + '</span></div>';
    var tag = '<span class="ctag">' + esc(S.topic(q.th)) + '</span>';
    if (!D.flip) return '<button class="' + c + '" style="--c:' + S.landColor(q.th) + '"' + act('flip') + ' data-swipe="card">' + art + '<span class="cbody">' + tag + '<strong class="cq' + long + '">' + esc(q.q) + '</strong><span class="chint">Guess, then tap to turn it over</span></span></button>';
    return '<section class="' + c + '" style="--c:' + S.landColor(q.th) + '" data-swipe="card" aria-live="polite">' + (q.img ? art : '') + '<div class="cbody">' + tag + '<p class="cqs">' + esc(q.q) + '</p><strong class="ca' + (q.c[0].length > 28 ? ' long' : '') + '">' + esc(q.c[0]) + '</strong><p class="cf' + (q.f.length > 190 ? ' long' : '') + '">' + esc(q.f) + '</p></div>' +
      '<div class="ctools">' + (S.kid() ? '<button' + act('heart') + ' aria-pressed="' + E.pocketed(k, q) + '">' + S.ic('heart', 22) + '<span>' + (E.pocketed(k, q) ? 'In my pocket' : 'Pocket it') + '</span></button><button' + act('like') + '>' + S.ic('sparkle', 22) + '<span>More like this</span></button>' : '') + '<button' + act('cardread') + ' aria-label="Read it to me">' + S.ic('speaker', 22) + '</button></div></section>';
  }
  function view() {
    var D = S.D; if (!D) { deal(); D = S.D; }
    if (D.loading) return '<div class="card wait2">' + (D.failed ? '<p>These cards did not arrive. Check the connection.</p><button class="dark"' + act('redeal') + '>Try again</button>' : '<img src="faces/brainiac.webp" alt="" width="120" height="120"><p>Shuffling</p>') + '</div>';
    if (!D.items.length) return '<div class="card wait2"><p>No cards here yet.</p><button class="dark"' + act('pack') + '>Shuffle a new pack</button></div>';
    var q = D.items[D.i], pips = D.items.map(function (x, i) { return '<i class="' + (i < D.i ? 'on' : i === D.i ? 'now' : '') + '"></i>'; }).join('');
    return '<div class="deck"><div class="dbar"><div class="pips" role="img" aria-label="Card ' + (D.i + 1) + ' of ' + D.items.length + '">' + pips + '</div>' + (D.title ? '<button class="dname"' + act('pack') + ' aria-label="Leave ' + esc(D.title) + ' and shuffle a mixed pack"><b>' + esc(D.title) + '</b>' + S.ic('x', 18) + '</button>' : '') + '</div>' + face(q, D) + '<div class="cardacts">' + (D.flip ? '<button class="alt"' + act('knew', 0) + '>New to me</button><button class="go"' + act('knew', 1) + '>Knew it</button>' : '<button class="go"' + act('flip') + '>Turn it over</button>') + '</div></div>';
  }
  window.BT_CARDS = { deal: deal, flip: flip, next: next, like: like, save: save, read: read, view: view };
})();
