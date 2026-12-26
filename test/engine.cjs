/* engine.cjs — the rules of engine.js and store.js, and the promises the code itself must keep. */
'use strict';
const fs = require('fs'), path = require('path'), { APP, W, mem, read, run, ok, done, seeded } = require('./load.cjs');
const E = W.BT_E, X = W.BT_INDEX, B = W.BT_BANK, ST = W.BT_STORE, D = 20000; B.files().forEach((f) => run(`bank/${f}.js`));
const kid = (b = 2, f = ['animals', 'space', 'myth']) => E.newKid('a', 'Ada', b, 'brainiac', f), Q = B.get('animals-3');

/* ---- known means remembered */
{ const k = kid(), q = Q[0]; ok(E.answer(k, q, true, D).pay && E.knows(k, q), 'right the first time is known'); ok(!E.answer(k, q, true, D).pay, 'a known answer pays once');
  E.answer(k, q, false, D); ok(!E.knows(k, q) && E.inMiss(k, q), 'a miss is no longer known'); ok(!E.due(k, D).length && E.due(k, D + 1).length === 1, 'a miss comes back tomorrow');
  const s = E.answer(k, q, true, D); ok(!s.pay && !s.back && E.inMiss(k, q), 'right again the same day is not memory');
  ok(!E.answer(k, q, true, D + 1).back && E.inMiss(k, q), 'one later day is not enough'); ok(!E.due(k, D + 3).length && E.due(k, D + 4).length === 1, 'then three days');
  ok(!E.answer(k, q, true, D + 3).pay, 'too soon'); ok(E.answer(k, q, true, D + 4).back && E.knows(k, q) && !E.inMiss(k, q) && k.back === 1, 'two later days win it back');
  E.answer(k, q, false, D + 5); E.answer(k, q, true, D + 6); E.answer(k, q, false, D + 9); ok(!E.answer(k, q, true, D + 10).back, 'a second miss starts it again');
  const g = kid(), r = E.answer(g, Q[1], true, D, true); ok(!r.pay && !E.known(g) && !Object.keys(g.acc).length, 'a game against the clock is not evidence'); E.answer(g, Q[1], false, D, true); ok(E.inMiss(g, Q[1]), 'but its miss still comes back'); }

/* ---- the road: every question of every file is on exactly one stop */
for (const t of X.themes) t.n.forEach((n, i) => { const l = B.get(`${t.id}-${i + 1}`), c = E.stopCount(n), seen = []; for (let s = 0; s < c; s++) { const it = E.stopSlice(l, s); ok(it.length >= (n < 5 ? 1 : 5) && it.length <= 14, `${t.id}-${i + 1} stop ${s + 1} has ${it.length}`); seen.push(...it); } ok(seen.length === n && new Set(seen).size === n, `${t.id}-${i + 1}: the stops hold ${seen.length} of ${n}`); });
ok(E.starsFor(6, 10) === 0 && E.starsFor(7, 10) === 1 && E.starsFor(9, 10) === 2 && E.starsFor(10, 10) === 3, 'stars');
{ const k = kid(), len = Q.length; ok(E.stopOpen(k, 'animals-3', 0) && !E.stopOpen(k, 'animals-3', 1), 'one stop is open'); ok(!E.finishStop(k, 'animals-3', 0, 6, 10, len, D).stars && !E.stopOpen(k, 'animals-3', 1), 'six in ten does not pass');
  ok(E.finishStop(k, 'animals-3', 0, 10, 10, len, D).coins === 5 && E.stopOpen(k, 'animals-3', 1), 'a pass opens the next and pays five'); ok(E.finishStop(k, 'animals-3', 0, 7, 10, len, D).coins === 0 && E.stopStars(k, 'animals-3', 0) === 3, 'once, and stars never fall');
  const T = Object.fromEntries(X.themes.map((t) => [t.id, t]).concat(X.niche.concat(X.visual).map((t) => [t.id, { id: t.id, n: [t.n] }]))), n = E.nextUp(k, T); ok(n.shard === 'animals-3' && n.n === 1 && n.of === 5 && !n.crown, 'what was begun comes next');
  for (const b of [0, 1, 2, 3]) for (const f of [[], ['wstories'], ['code', 'lit', 'words']]) { const j = E.nextUp(kid(b, f), T); ok(j && B.get(j.shard), `band ${b} has a next topic`); }
  /* the crown: every set first, then ten of twelve, and it pays and titles once */
  for (let i = 1; i < 5; i++) { ok(!E.crownOpen(k, 'animals-3', len), 'the crown waits for five sets'); E.finishStop(k, 'animals-3', i, 8, 10, len, D); } ok(E.crownOpen(k, 'animals-3', len) && E.nextUp(k, T).crown, 'five sets open it');
  const c = E.crownPick(Q, seeded(3)); ok(c.length === 12 && new Set(c).size === 12 && c.every((q) => Q.indexOf(q) < 50), 'twelve, from those sets'); ok(!E.finishCrown(k, 'animals-3', 9, 12, D).won && !k.title, 'nine is not enough'); const w = E.finishCrown(k, 'animals-3', 10, 12, D); ok(w.won && w.coins === 20 && k.title === 'animals-3' && E.crownTitle('animals-3', 'Amazing Animals') === 'Amazing Animals Brainiac' && E.crownTitle('nsharks-1', 'Sharks') === 'Sharks Master', 'ten wins the crown and its title'); ok(E.finishCrown(k, 'animals-3', 12, 12, D).coins === 0, 'paid once'); ok(E.nextUp(k, T).shard !== 'animals-3', 'then something else comes next');
  const z = kid(); for (const t of X.visual) { const L = B.get(t.id + '-1'); for (let i = 0; i < E.setsOf(L.length); i++) { ok(E.stopSlice(L, i).length >= 5, `${t.id} set ${i + 1}`); E.finishStop(z, t.id + '-1', i, 10, 10, L.length, D); } ok(E.crownOpen(z, t.id + '-1', L.length), `${t.id} can be won`); } ok(E.stats(z).ntopics === 0, 'a picture topic is not one of the thirty-three'); }

/* ---- cards: read, turned, and not yet known */
{ const k = kid(), r = seeded(9); let n = 0; for (const t of X.themes) for (let l = 1; l <= 5; l++) { const c = B.get(`${t.id}-${l}`).filter(E.cardable); n += c.length; if (E.topicLand[t.id].id !== 'lore') ok(c.length >= 20, `${t.id}-${l} has ${c.length} cards`); } ok(n > 15000, `${n} cards`);
  for (let i = 0; i < 60; i++) { const d = E.drawCards(k, ['animals-3', 'space-3', 'food-3', 'vbeasts-1'].map((x) => B.get(x)), 10, r); ok(d.length === 10 && new Set(d.map((q) => q.id)).size === 10 && d.every((q) => q.f && !/_{2}|which of|of these/i.test(q.q)), 'ten different cards that make sense alone'); if (i < 20) ok(d.every((q) => !k.seen.includes(q.id)), 'none seen lately'); d.forEach((q) => E.sawCard(k, q)); } ok(k.seen.length <= 800 && k.flips === 600, 'the list of cards seen has an end');
  const q = Q[4], a = E.learnCard(k, q, true, D); ok(a.pay && !E.knows(k, q) && E.due(k, D + 1).length === 1, 'right just after the card is a start, not knowledge'); ok(!E.learnCard(k, q, true, D).pay, 'and pays once'); E.answer(k, q, true, D + 1); ok(E.answer(k, q, true, D + 4).back && E.knows(k, q), 'two later days make it known');
  E.pocket(k, q); ok(E.pocketed(k, q)); E.pocket(k, q); ok(!E.pocketed(k, q), 'in and out of the pocket');
  for (const t of X.niche) { const l = B.get(t.id + '-1'); ok(B.get(E.likeThis(l[0], X.niche)), 'more like this leads somewhere'); } ok(/^n/.test(E.likeThis(B.get('nsharks-1')[0], X.niche)), 'a shark leads to a niche'); }

/* ---- the shop, and the games that pay for playing well */
{ const k = kid(); ok(!E.buyHelp(k, D) && !E.buyBack(k, 'dots', D), 'no coins, no shopping'); k.coins.n = 100; ok(E.buyBack(k, 'dots', D) && k.look === 'dots' && k.coins.n === 60 && !E.buyBack(k, 'dots', D), 'a look is bought once'); ok(E.buyHelp(k, D) && k.helps === 2 && k.coins.n === 45, 'a help is fifteen');
  const r = seeded(21); let paid = 0; for (let i = 0; i < 4000; i++) { let n = 0; for (let j = 0; j < 12; j++) if (r() < 0.5) n++; if (E.payGame(kid(), n / 12, D)) paid++; } ok(paid / 4000 < 0.035, `a coin-flipper is paid in ${paid} of 4000 games of True or False`); }

/* ---- Today's ten, for a hundred days and every age */
for (let d = 0; d < 100; d++) for (const b of [0, 1, 2, 3]) { const k = kid(b, d % 2 ? [] : ['ocean']), r = seeded(d * 7 + b); if (d % 3 === 0) B.get('food-1').slice(0, 6).forEach((q) => E.answer(k, q, false, D + d - 1));
  const names = E.tenShards(k, D + d); ok(names.every((n) => B.get(n)), 'its files exist'); const l = E.makeTen(k, D + d, (n) => (names.includes(n) ? B.get(n) : null), r);
  ok(l.length === 10 && new Set(l.map((q) => q.id)).size === 10, `day ${d}: ten different questions`); ok(new Set(l.map((q) => q.th)).size >= 5, `day ${d}: at least five topics`); if (d % 3 === 0) ok(l.slice(0, 4).every((q) => q.s === 'food-1'), 'what slipped comes first'); }

/* ---- coins: tapping at random earns nothing worth having, and a day has a ceiling */
{ const r = seeded(11), k = kid(); let rounds = 0, paid = 0; for (let i = 0; i < 3000; i++) { let right = 0, worth = 0; const o = E.pick(k, Q, 10, r); o.forEach((q) => { const ok1 = r() < 1 / q.c.length; if (ok1) right++; if (ok1) worth++; }); const c = E.payRound(k, worth, right, 10, D + i); rounds++; if (c) paid++; } ok(paid / rounds < 0.03, `a guesser is paid in ${paid} of ${rounds} rounds`);
  const z = kid(); for (let i = 0; i < 300; i++) E.earn(z, 'answer', D); ok(z.coins.n === E.CAP, 'a hundred a day'); E.earn(z, 'answer', D + 1); ok(z.coins.n === E.CAP + 1, 'tomorrow starts again'); ok(z.coins.led.reduce((a, x) => a + x.n, 0) === z.coins.n, 'the ledger adds up'); ok(E.earn(z, 'nonsense', D + 1) === 0, 'no other event pays');
  ok(!E.buyFace(z, 'robo', D + 1) && E.buyFace(z, 'atom', D + 1) === false, 'not enough is not enough'); z.coins.n = 1000; ok(E.buyFace(z, 'atom', D) && z.coins.n === 880 && !E.buyFace(z, 'atom', D), 'bought once at the printed price'); ok(!E.buyFace(z, 'volt', D), 'a legendary face asks for its medal first'); z.medals.known250 = D; ok(E.buyFace(z, 'volt', D) && z.coins.n === 380, 'then its price'); }

/* ---- the level moves on twenty first tries at that level, and only then */
{ const k = kid(1); const L = B.get('animals-2'); for (let i = 0; i < 19; i++) E.answer(k, L[i], true, D); ok(E.level(k) === 2, 'not yet'); ok(E.answer(k, L[19], true, D).move === 1 && E.level(k) === 3, 'up one');
  const j = kid(1); for (let i = 0; i < 20; i++) E.answer(j, L[i], i % 3 === 0, D); ok(E.level(j) === 1, 'down one'); const f = kid(1); f.fixed = 4; for (let i = 0; i < 40; i++) E.answer(f, B.get('animals-4')[i], true, D); ok(E.level(f) === 4, 'a level a grown-up fixed stays'); const lo = kid(0); for (let i = 0; i < 60; i++) E.answer(lo, B.get('animals-1')[i], false, D); ok(E.level(lo) === 1, 'never under one'); }

/* ---- faces and medals */
const ids = E.PACKS.flatMap((p) => p.f.map((f) => f[0])); ok(ids.length === 48 && new Set(ids).size === 48, '48 faces'); ids.forEach((f) => ok(fs.existsSync(path.join(APP, 'faces', f + '.webp')), `faces/${f}.webp`)); E.PACKS.forEach((p) => ok(E.MEDALS.some((m) => m.id === p.need), `${p.id} asks for a medal that exists`));
{ const k = kid(); ok(!E.newMedals(k, D).length, 'no medal for arriving'); k.days[D] = 900; ok(!E.newMedals(k, D).length, 'none for how much was played'); E.finishStop(k, 'animals-3', 0, 7, 10, Q.length, D); ok(E.newMedals(k, D).map((m) => m.id).join() === 'stops1' && !E.newMedals(k, D).length, 'each once'); ok(new Set(E.MEDALS.map((m) => m.id)).size === E.MEDALS.length && E.MEDALS.length === 30, `${E.MEDALS.length} medals`); }
ok(E.LANDS.flatMap((l) => l.topics).sort().join() === X.themes.map((t) => t.id).sort().join(), 'every topic is in one land');

/* ---- the games */
ok(E.climbBank(3) === 0 && E.climbBank(5) === 4 && E.climbBank(11) === 8 && E.climbBank(12) === 12, 'the safe rungs'); for (let l = 1; l <= 5; l++) { const c = E.climbLevels(l); ok(c.length === 12 && c.every((x, i) => x >= 1 && x <= 5 && (!i || x >= c[i - 1])), 'each rung no easier than the last'); }
ok(E.squaresState([1, 1, 1, 0, 0, 0, 0, 0, 0]) === 'won' && E.squaresState([2, 0, 0, 0, 2, 0, 0, 0, 0]) === 'play' && E.squaresState([2, 0, 0, 0, 2, 0, 0, 0, 2]) === 'over' && E.squaresState([2, 1, 2, 1, 2, 1, 1, 2, 1]) === 'over', 'the square board');
for (let l = 1; l <= 5; l++) { const t = E.drawTF(kid(), B.get('pool-tf-' + l), 12, seeded(l)); ok(t.length === 12 && t.filter((q) => q.c[0] === 'True').length === 6, `level ${l}: six true, six false`); }
{ const slot = [0, 0, 0, 0], r = seeded(5); for (let i = 0; i < 8000; i++) slot[E.choices(Q[i % 200], r).findIndex((o) => o.ok)]++; ok(slot.every((n) => Math.abs(n / 8000 - 0.25) < 0.02), `no favourite place for the answer: ${slot}`); }

for (let l = 1; l <= 5; l++) { const names = ['animals', 'space', 'food', 'history', 'sports', 'myth'].map((t) => B.get(`${t}-${l}`)); for (let i = 0; i < 20; i++) { const p = E.drawPairs(names, 5, seeded(i)); ok(p.length === 5 && new Set(p.map((q) => q.c[0].toLowerCase())).size === 5, 'five pairs, five answers'); } const s = names.flat().filter(E.spellable); ok(s.length >= 60, `level ${l}: ${s.length} words to spell`); s.slice(0, 80).forEach((q, i) => { const t = E.tiles(q, seeded(i)), left = t.slice(); ok(t.length === q.c[0].length + 3 && [...q.c[0].toUpperCase()].every((c) => { const j = left.indexOf(c); if (j < 0) return false; left.splice(j, 1); return true; }), `${q.c[0]} can be spelled`); }); }

/* ---- the store */
{ const old = kid(); for (const p of ['crowns', 'title', 'pocket', 'seen', 'flips', 'looks', 'look', 'helps', 'buzz']) delete old[p]; old.know = { 'animals-3': { [Q[0].id]: 1 } }; mem.bt_household = JSON.stringify({ sv: 1, kids: [old], cur: 'a', pin: null, prefs: {}, flags: [] }); const h = ST.load(); ok(h.sv === ST.SCHEMA && E.known(h.kids[0]) === 1 && h.kids[0].helps === 1 && h.kids[0].look === 'plain' && h.kids[0].back === 0 && Array.isArray(h.kids[0].pocket), 'a child from the first release keeps everything and gains the rest'); ok(ST.restore(JSON.stringify({ app: 'bizzing-trivia', sv: 1, kids: [old], cur: 'a' })), 'an old backup still comes back'); }
{ const h = ST.fresh(), k = kid(); h.kids = [k]; h.cur = 'a'; h.pin = ST.pinMake('2468'); ok(!/2468/.test(h.pin) && ST.pinCheck('2468', h.pin) && !ST.pinCheck('2469', h.pin), 'the PIN is a salted hash'); ok(ST.save(h) && ST.load().kids[0].name === 'Ada', 'saved and read back');
  const b = ST.backup(h); ok(!b.includes('p1$') && ST.restore(b).kids[0].name === 'Ada', 'a backup has no PIN and comes back'); const G = JSON.parse(b), tamper = (f) => { const x = JSON.parse(b); f(x); return ST.restore(JSON.stringify(x)); };
  ok(!ST.restore('nope') && !ST.restore('{}') && !tamper((x) => { delete x.app; }), 'another file is refused'); ok(!tamper((x) => { x.sv = 99; }), 'a newer one too'); for (const p of ['know', 'miss', 'stops', 'coins', 'faves', 'recent', 'medals']) ok(!tamper((x) => { delete x.kids[0][p]; }), `a child without ${p} is refused`); ok(!tamper((x) => { x.kids[0].face = '../../x'; }) && !tamper((x) => { x.kids = []; }), 'nor a face that is not ours, nor nobody'); ok(tamper((x) => { x.cur = 'gone'; }).cur === 'a' && G.kids.length === 1, 'somebody is always playing');
  mem.bt_household = '{broken'; ok(ST.load().kids.length === 0, 'a broken household opens empty'); mem.bt_household = JSON.stringify({ sv: 99, kids: [] }); const N = ST.load(); ok(ST.isReadOnly() && !ST.save(N), 'a newer household is never overwritten'); }

/* ---- promises in the code */
const src = fs.readdirSync(APP).filter((f) => /\.(js|html|css)$/.test(f)).map((f) => [f, read(f)]);
for (const [f, t] of src) { const code = t.replace(/\/\*[\s\S]*?\*\//g, ''); if (f !== 'store.js') ok(!/localStorage|sessionStorage|indexedDB|document\.cookie/.test(code), `${f} keeps something outside store.js`); ok(!/sendBeacon|XMLHttpRequest|WebSocket|EventSource/.test(code), `${f} could send something`); ok(!/https?:\/\/(?!www\.w3\.org)/.test(code), `${f} names another site`); }
const views = read('views.js') + read('cards.js') + read('games.js') + read('ui.js') + read('main.js'); ok(!/\p{Extended_Pictographic}/u.test(views), 'an emoji in a control');
const M = JSON.parse(read('manifest.json')); M.icons.forEach((i) => ok(fs.existsSync(path.join(APP, i.src)), i.src)); ok(!fs.existsSync(path.join(APP, 'from-bee')), 'the archive is not in the site');
const acts = new Set([...views.matchAll(/(?:act|go|btn)\((?:'[^']*',\s*|[^()]*?,\s*)?'(\w+)'/g)].map((m) => m[1])); const A = /var A = \{([\s\S]*?)\n  \};/.exec(read('main.js'))[1]; for (const m of views.matchAll(/(?:\bact|\bdoor)\('(\w+)'/g)) ok(new RegExp(`\\b${m[1]}:`).test(A), `a button calls "${m[1]}", which does not exist`); void acts;
done('engine');
