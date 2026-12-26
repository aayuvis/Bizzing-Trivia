/* main.js — drawing, the address bar, taps, keys and swipes. Every tap is a data-act; every act is one line in A. */
(function () {
  'use strict';
  var S = window.BT, E = window.BT_E, G = window.BT_GAMES, C = window.BT_CARDS, V = window.BT_VIEWS, root = document.getElementById('root'), last = '';

  /* ------------------------------------------------------------------ drawing */
  function paint() {
    var a = document.activeElement, key = a && a.dataset && a.dataset.act ? '[data-act="' + a.dataset.act + '"]' + (a.dataset.arg != null ? '[data-arg="' + CSS.escape(a.dataset.arg) + '"]' : '') : a && a.id ? '#' + CSS.escape(a.id) : null;
    var html = V.app(); if (html === last) return; last = html; root.innerHTML = html; look();
    if (key) { var e = root.querySelector(key); if (e && !e.disabled) e.focus({ preventScroll: true }); }
  }
  S.paint = paint; S.focus = function (sel) { var e = root.querySelector(sel); if (e) { e.focus({ preventScroll: true }); if (e.closest('.sheet')) e.closest('.sheet').scrollIntoView({ block: 'nearest' }); } };
  function look() { var p = S.h.prefs.look, d = p === 'dusk' || (p === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.look = d ? 'dusk' : 'light'; var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = d ? '#0B0D10' : '#F4F5F7'; }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', look);

  /* ------------------------------------------------------------------ where we are: the address is the only record of it */
  var OLD = { today: 'cards', learn: 'master', explore: 'play', continue: 'cards' };        /* addresses of the first release */
  function to(path) { if (location.hash === '#/' + path) route(); else location.hash = '#/' + path; }
  function route() {
    var p = location.hash.replace(/^#\//, '').split('/'), nav = OLD[p[0]] || p[0] || 'cards', arg = p.slice(1).join('/') || null, was = S.nav + '/' + S.arg;
    if (S.R && nav !== 'round') G.leave();
    if (nav === 'round' && !S.R) nav = 'cards';
    if (!V.PAGES[nav] && !V.MAIN[nav] && nav !== 'round') nav = 'cards';
    if (!S.kid() && nav !== 'setup' && nav !== 'round') nav = 'cards';
    if (V.MAIN[nav]) S.tab = nav; if (nav !== 'grown') { S.ui.adult = false; S.ui.sure = null; S.ui.pinBad = false; } if (nav !== 'master') S.ui.find = '';
    if (nav === 'game' && S.arg !== arg) { S.ui.lv = 0; S.ui.th = null; S.ui.area = null; }
    S.nav = nav; S.arg = arg; paint(); if (was !== S.nav + '/' + S.arg) scrollTo(0, 0);
    document.title = (nav === 'topic' ? S.topic((arg || '').split('/')[0]) : nav === 'game' && S.GAMES[arg] ? S.GAMES[arg].name : { cards: 'Cards', master: 'Master', buzz: 'The Buzz', play: 'Play', me: 'Me', review: 'Review', shop: 'Shop', pocket: 'My pocket', crowns: 'My crowns' }[nav] || 'Bizzing Trivia') + (S.kid() ? ' · Bizzing Trivia' : '');
    if (!S.kid()) document.title = 'Bizzing Trivia: know what nobody else knows';
  }
  addEventListener('hashchange', route);
  /* a round lives at #/round, so the phone's Back leaves the round and not the app */
  function round(f) { var from = S.nav === 'round' ? S.backTo : location.hash.replace(/^#\//, '') || 'cards'; S.backTo = from; if (location.hash !== '#/round') history.pushState(null, '', '#/round'); f(); scrollTo(0, 0); }

  /* ------------------------------------------------------------------ every act */
  function shardArg(a) { var i = a.lastIndexOf(':'); return [a.slice(0, i), +a.slice(i + 1)]; }
  function shardArg2(a) { var i = a.indexOf(':'); return [a.slice(0, i), a.slice(i + 1)]; }
  var A = {
    nav: function (a) { to(a); }, close: function () { if (S.nav === 'setup') { S.ui.new = null; } to(S.nav === 'topic' ? 'master' : S.nav === 'game' ? 'play' : S.nav === 'faces' && S.tab !== 'me' ? 'shop' : S.nav === 'setup' && !S.kid() ? 'cards' : /^(shop|pocket|review|crowns)$/.test(S.nav) ? S.tab || 'me' : S.nav === 'coins' ? 'shop' : 'me'); },
    leave: function () { var b = S.backTo || 'cards'; G.leave(); S.nav = ''; to(b); },
    stop: function (a) { var p = shardArg(a), q = E.split(p[0]); if (!S.T[q.th] || !E.stopOpen(S.kid(), p[0], p[1])) return; round(function () { G.stop(p[0], p[1]); }); },
    crown: function (a) { var p = E.split(a), T = S.T[p.th]; if (!T || !E.crownOpen(S.kid(), a, T.n[p.lv - 1])) return; round(function () { G.crown(a); }); }, buzz: function (a) { round(function () { G.buzz(a); }); },
    /* a set can be read as cards first: they open on the Cards tab, and the quiz follows them */
    learnset: function (a) { var p = shardArg(a), q = E.split(p[0]); if (!S.T[q.th] || !E.stopOpen(S.kid(), p[0], p[1])) return; if (/^w(mean|roots|break)/.test(q.th)) return A.stop(a); C.deal({ shard: p[0], set: p[1], title: S.topic(q.th) + ', set ' + (p[1] + 1) }); to('cards'); scrollTo(0, 0); },
    setquiz: function (a) { var p = shardArg(a); round(function () { G.stop(p[0], p[1], true); }); }, quick: function (D) { round(function () { G.quick(D); }); },
    flip: function () { C.flip(); }, knew: function (a) { C.next(+a); }, heart: function () { C.save(); }, like: function () { C.like(); }, cardread: function () { C.read(); }, pack: function () { C.deal(); if (S.nav === 'round') { G.leave(); S.nav = ''; to('cards'); } else paint(); }, redeal: function () { S.D.retry(); paint(); },
    unpocket: function (a) { var p = shardArg2(a), k = S.kid(); k.pocket = k.pocket.filter(function (x) { return !(x[0] === p[0] && x[1] === p[1]); }); S.save(); paint(); }, title: function (a) { S.kid().title = a; S.save(); paint(); },
    help: function () { G.help(); }, match: function (a) { G.match(a); }, put: function (a) { G.put(+a); }, undo: function () { G.undo(); }, skip: function () { G.skip(); }, stumped: function (a) { G.stumped(a); },
    buyhelp: function () { if (E.buyHelp(S.kid(), S.today())) { S.save(); S.sfx('yes'); } paint(); }, buyback: function (a) { if (E.buyBack(S.kid(), a, S.today())) { S.save(); S.sfx('end'); } paint(); }, wearback: function (a) { S.kid().look = a; S.save(); paint(); },
    ten: function () { round(G.ten); }, review: function () { round(G.review); }, game: function (a) { V.ready(); round(function () { G.game(a); }); }, 
    pick: function (a) { G.choose(+a); }, next: G.next, cell: function (a) { G.cell(+a); }, life: G.life, read: G.readAloud, words: function () { S.R.words = true; paint(); }, retry: function () { S.R.retry(); },
    flag: function () { var q = G.cur(S.R), F = S.h.flags, i = F.findIndex(function (f) { return f.id === q.id; }); if (i >= 0) F.splice(i, 1); else F.push({ id: q.id, q: q.q, a: q.c[0] }); S.save(); paint(); },
    setup: function () { S.R = null; to('setup'); }, demo: function () { location.search = '?demo'; },
    band: function (a) { var n = document.getElementById('name'); S.ui.new.name = n.value; S.ui.new.band = +a; S.ui.new.bad = ''; paint(); }, nface: function (a) { S.ui.new.face = a; paint(); }, step: function (a) { S.ui.new.step = +a; paint(); scrollTo(0, 0); },
    fave: function (a) { var l = S.nav === 'setup' ? S.ui.new.faves : S.kid().faves, i = l.indexOf(a); if (i >= 0) l.splice(i, 1); else if (l.length < 3) l.push(a); else return say('Three is the most. Tap one to let it go'); S.save(); paint(); },
    make: function () { var u = S.ui.new, k = E.newKid('k' + Date.now().toString(36), u.name, u.band, u.face, u.faves); S.h.kids.push(k); S.h.cur = k.id; S.ui.new = null; S.ui.players = null; S.D = null; S.save(); to('cards'); },
    who: function (a) { S.h.cur = a; S.ui.players = null; S.D = null; S.save(); paint(); },
    wear: function (a) { S.kid().face = a; S.save(); paint(); }, buy: function (a) { if (E.buyFace(S.kid(), a, S.today())) { S.kid().face = a; S.save(); S.sfx('end'); } paint(); },
    set: function (a) { var i = a.indexOf(':'), k = a.slice(0, i), v = a.slice(i + 1), P = S.h.prefs; if (k === 'lv' || k === 'np' || k === 'foe') S.ui[k] = +v; else if (k === 'shelf' || k === 'area' || k === 'month') S.ui[k] = v; else if (k === 'th') S.ui.th = v; else if (k === 'sound') P.sound = v === 'true'; else if (/^fix-/.test(k)) { if (!S.ui.adult && !BT_STORE.DEMO) return; S.h.kids.forEach(function (c) { if (c.id === k.slice(4)) { c.fixed = +v; c.recent = []; } }); } else P[k] = v; S.save(); paint(); look(); },
    plv: function (a) { var p = S.ui.players[+a]; p.lv = p.lv % 5 + 1; paint(); },
    sure: function (a) { S.ui.sure = a; paint(); },
    rmkid: function (a) { S.h.kids = S.h.kids.filter(function (k) { return k.id !== a; }); if (S.h.cur === a) S.h.cur = S.h.kids[0] ? S.h.kids[0].id : null; S.ui.sure = null; S.D = null; S.save(); S.h.kids.length ? paint() : to('cards'); },
    erase: function () { BT_STORE.erase(); S.h = BT_STORE.fresh(); S.ui = {}; S.D = null; to('cards'); }, clearflags: function () { S.h.flags = []; S.save(); paint(); },
    copyflags: function () { var t = S.h.flags.map(function (f) { return f.id + ' | ' + f.q + ' | ' + f.a; }).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { say('Copied'); }, function () { say('This browser would not copy it'); }); },
    backup: function () { var b = new Blob([BT_STORE.backup(S.h)], { type: 'application/json' }), l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'bizzing-trivia-backup.json'; l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 5000); },
    saveall: function () { if (S.ui.saving) return; S.ui.saving = true; var l = BT_BANK.files().map(BT_BANK.url), vis = BT_INDEX.visual.map(function (t) { return t.id + '-1'; }), n = 0, fail = 0;
      if (!window.caches) { S.ui.saving = false; return say('This browser cannot save them'); }
      BT_BANK.need(['pool-aud'].concat(vis)).then(function (r) { l = l.concat(r[0].map(function (q) { return 'voice/' + q.clip; })); r.slice(1).forEach(function (x) { x.forEach(function (q) { if (q.img) l.push(S.shot(q.img)); }); }); return caches.open('bt-bank-' + BT_INDEX.rev); }).then(function (c) {
        function one() { var u = l.shift(); if (!u) return Promise.resolve(); return c.match(u).then(function (hit) { return hit || fetch(u).then(function (r) { if (!r.ok) throw 0; return c.put(u, r); }); }).catch(function () { fail++; }).then(function () { n++; if (n % 15 === 0) { S.ui.saveAll = 'Saving, ' + Math.round(100 * n / (n + l.length)) + '%'; paint(); } return one(); }); }
        return Promise.all([one(), one(), one(), one()]); }).then(function () { S.ui.saving = false; S.ui.saveAll = fail ? 'Some did not save. Try again' : 'Everything is saved'; paint(); }, function () { S.ui.saving = false; S.ui.saveAll = 'It did not save. Try again'; paint(); }); }
  };
  function say(t) { S.toast(t); paint(); }

  root.addEventListener('click', function (e) { var b = e.target.closest('[data-act]'); if (b && !b.disabled && A[b.dataset.act]) A[b.dataset.act](b.dataset.arg); });
  root.addEventListener('submit', function (e) { e.preventDefault(); var f = e.target.dataset.form;
    if (f === 'name') { var u = S.ui.new, n = document.getElementById('name').value.trim(); u.name = n; u.bad = !n ? 'Type a first name' : S.h.kids.some(function (k) { return k.name.toLowerCase() === n.toLowerCase(); }) ? 'That name is already playing here' : u.band == null ? 'Choose an age' : ''; if (!u.bad) u.step = 2; paint(); }
    if (f === 'pin') { var v = document.getElementById('pin').value; if (!/^\d{4}$/.test(v)) return; if (!S.h.pin) { S.h.pin = BT_STORE.pinMake(v); S.save(); S.ui.adult = true; } else S.ui.adult = BT_STORE.pinCheck(v, S.h.pin); S.ui.pinBad = !S.ui.adult; paint(); var i = document.getElementById('pin'); if (i) i.focus(); } });
  root.addEventListener('input', function (e) { if (e.target.id === 'find') { S.ui.find = e.target.value; document.getElementById('hits').innerHTML = V.hits(e.target.value); } if (e.target.dataset.player) S.ui.players[+e.target.dataset.player].name = e.target.value.trim() || 'Player ' + (+e.target.dataset.player + 1); });
  root.addEventListener('change', function (e) { if (e.target.id !== 'restore' || !e.target.files[0]) return; e.target.files[0].text().then(function (t) { var b = BT_STORE.restore(t); if (!b) return say('That file is not a Bizzing Trivia backup'); b.pin = S.h.pin; S.h = b; S.D = null; S.save(); say('Restored'); }); });

  /* keys: 1–4 answer, Enter goes on, T and F, ← → turn the tabs (or answer true/false), Esc closes */
  addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (e.key === 'Escape' && e.target.blur) e.target.blur(); return; }
    var R = S.nav === 'round' && S.R, onBtn = e.target.closest && e.target.closest('button,a,label');
    if (e.key === 'Escape') { if (R) A.leave(); else if (V.PAGES[S.nav]) A.close(); return; }
    if (!R && S.D && S.D.items && S.nav === 'cards' && !S.D.loading) {
      if (!S.D.flip && (e.key === ' ' || (e.key === 'Enter' && !onBtn))) { e.preventDefault(); return C.flip(); }
      if (S.D.flip && /^[12]$/.test(e.key)) return C.next(+e.key - 1); if (S.D.flip && /^s$/i.test(e.key)) return C.save();
    }
    if (R && R.phase === 'spell') { if (/^[a-z]$/i.test(e.key)) return G.letter(e.key.toUpperCase()); if (e.key === 'Backspace') { e.preventDefault(); return G.undo(); } if (e.key === 'Enter' && !onBtn && R.ok != null) return G.skip(); return; }
    if (R && (R.phase === 'match' || R.phase === 'stump')) return;
    if (R && R.phase === 'board' && /^[1-9]$/.test(e.key)) return G.cell(+e.key - 1);
    if (R && R.phase === 'q') {
      if (/^[1-4]$/.test(e.key)) return G.choose(+e.key - 1);
      if (R.opts.length === 2 && R.pick == null) { if (/^(t|ArrowRight)$/.test(e.key)) return G.choose(0); if (/^(f|ArrowLeft)$/.test(e.key)) return G.choose(1); }
    }
    if (R) { if (e.key === 'Enter' && !onBtn) { e.preventDefault(); if (R.phase === 'q' || R.phase === 'pass') G.next(); else if (R.phase === 'end') { var b = root.querySelector('.endcard .dark'); if (b) b.click(); } } return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && S.kid()) turn(e.key === 'ArrowRight' ? 1 : -1);
  });
  function turn(d) { var i = V.TABS.indexOf(S.nav); if (i >= 0 && V.TABS[i + d]) to(V.TABS[i + d]); }
  /* a swipe never does what a button cannot; one that starts at the screen's edge is the browser's own */
  var t0 = null;
  addEventListener('touchstart', function (e) { var h = e.target.closest && e.target.closest('[data-swipe]'), t = e.touches[0]; t0 = h && e.touches.length === 1 && t.clientX > 24 && t.clientX < innerWidth - 24 ? { x: t.clientX, y: t.clientY, k: h.dataset.swipe } : null; }, { passive: true });
  addEventListener('touchend', function (e) { if (!t0) return; var t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y, k = t0.k; t0 = null; if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return; if (k === 'card') { if (S.D && S.D.flip) C.next(dx > 0 ? 1 : 0); else C.flip(); } else if (k === 'tabs') turn(dx < 0 ? 1 : -1); else if (S.R && S.R.pick == null) G.choose(dx > 0 ? 0 : 1); }, { passive: true });

  /* ?demo: a child three weeks in, made by answering questions through the engine, kept in memory only */
  function demo() {
    var k = E.newKid('demo', 'Kavya', 2, 'redpanda', ['animals', 'space', 'myth']), d = S.today(), n = 0; k.faces = ['redpanda']; S.h.kids = [k]; S.h.cur = k.id;
    var sh = ['animals-3', 'space-3', 'myth-3', 'food-3', 'history-3', 'ocean-3'];
    return BT_BANK.need(sh.concat('nsharks-1')).then(function () {
      for (var day = 20; day >= 1; day -= day % 3 === 0 ? 2 : 1) { var s = sh[n % 6], l = BT_BANK.get(s), i = E.nowStop(k, s, l.length), right = 0, items = E.stopSlice(l, i), worth = 0;
        items.forEach(function (q, j) { var ok = (n * 7 + j * 3) % (s === 'history-3' ? 2 : 9) !== 0; if (ok) right++; if (E.answer(k, q, ok, d - day).pay) worth++; });
        E.payRound(k, worth, right, items.length, d - day); E.finishStop(k, s, i, right, items.length, l.length, d - day);
        E.due(k, d - day).slice(0, 5).forEach(function (m) { E.answer(k, E.find(BT_BANK.get(m.s), m.id) || {}, true, d - day); }); E.newMedals(k, d - day); n++; }
      var sk = BT_BANK.get('nsharks-1'); for (i = 0; i < E.setsOf(sk.length); i++) { items = E.stopSlice(sk, i); items.forEach(function (q) { E.answer(k, q, true, d - 2); }); E.finishStop(k, 'nsharks-1', i, items.length, items.length, sk.length, d - 2); }
      E.finishCrown(k, 'nsharks-1', 11, 12, d - 1); k.flips = 140; k.last = 'animals-3'; sk.filter(E.cardable).slice(0, 4).forEach(function (q) { E.pocket(k, q); }); E.newMedals(k, d - 1);
    });
  }

  function start() { if (!location.hash) history.replaceState(null, '', '#/cards'); route(); }
  window.BT_APP = { A: A, to: to };
  if (BT_STORE.DEMO) demo().then(start, start); else start();
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && window.BT_V !== 'dev') navigator.serviceWorker.register('sw.js?v=' + window.BT_V).catch(function () {});
})();
