/* engine.js — every rule about what a child knows, what comes next and what is earned. No screen, no storage, no clock
   of its own (`day` and `rnd` are passed in), so test/engine.cjs runs it in node.

   A question a child got right the first time is KNOWN. A question they missed goes into `miss` and comes back
   tomorrow; it is WON BACK, and known, only after two right answers on later days (1 day, then 3). A second miss
   starts it again. Nothing here counts time, days in a row, or luck. */
(function (root) {
  'use strict';
  var LEVELS = [null, { name: 'Rookie', age: '6–7' }, { name: 'Explorer', age: '8–9' }, { name: 'Brainiac', age: '10–11' }, { name: 'Whiz', age: '12–13' }, { name: 'Champion', age: '14 and up' }];
  var BANDS = [{ id: 0, label: '6–7', lv: 1 }, { id: 1, label: '8–9', lv: 2 }, { id: 2, label: '10–11', lv: 3 }, { id: 3, label: '12–14', lv: 4 }];
  var LANDS = [
    { id: 'wild', name: 'Wild World', topics: ['animals', 'ocean', 'bugs', 'plants'] },
    { id: 'earth', name: 'Earth and Space', topics: ['space', 'world', 'weather', 'explore'] },
    { id: 'works', name: 'How It Works', topics: ['body', 'science', 'machines', 'numbers', 'code'] },
    { id: 'past', name: 'People and Past', topics: ['history', 'myth', 'india', 'fest', 'langs'] },
    { id: 'fun', name: 'Arts and Fun', topics: ['sports', 'food', 'music', 'art', 'ent', 'brands'] },
    { id: 'books', name: 'Books and Sayings', topics: ['story', 'lit', 'quotes'] },
    { id: 'lore', name: 'Word Lore', topics: ['words', 'eponyms', 'wstories', 'wroots', 'wbreak', 'wmeaning'] }];
  var TEN = 10, PASS = 0.7, GAPS = [1, 3], CAP = 100, PAY = { answer: 1, stop: 5, contest: 10, mastery: 20 };
  var RARE = { c: { name: 'Common', price: 0 }, r: { name: 'Rare', price: 120 }, e: { name: 'Epic', price: 250 }, l: { name: 'Legendary', price: 500 } };
  /* six packs of eight: 2 common, 3 rare, 2 epic, 1 legendary, as every Bizzing pack is. [id, name] in that order. */
  var PACKS = [
    { id: 'lab', name: 'The Lab', need: 'known250', f: [['brainiac', 'Brainiac'], ['beaker', 'Beaker'], ['atom', 'Atom'], ['magnet', 'Magnet'], ['germy', 'Germy'], ['robo', 'Robo'], ['scopey', 'Scopey'], ['volt', 'Volt']] },
    { id: 'crew', name: 'Critter Crew', need: 'land-wild', f: [['capy', 'Capy'], ['ottie', 'Ottie'], ['corg', 'Corg'], ['redpanda', 'Red Panda'], ['panda', 'Panda'], ['slowmo', 'Slow-Mo'], ['snowfox', 'Snow Fox'], ['wordowl', 'Word Owl']] },
    { id: 'deep', name: 'The Deep', need: 'back25', f: [['pengu', 'Pengu'], ['duckie', 'Duckie'], ['axo', 'Axo'], ['narly', 'Narly'], ['sharky', 'Sharky'], ['koi', 'Koi'], ['kraken', 'Kraken'], ['bluewhale', 'Blue Whale']] },
    { id: 'sky', name: 'Out There', need: 'land-earth', f: [['star', 'Star'], ['alien', 'Alien'], ['comet', 'Comet'], ['saturn', 'Saturn'], ['luna', 'Luna'], ['astro', 'Astro'], ['ufo', 'UFO'], ['supernova', 'Supernova']] },
    { id: 'dino', name: 'Dinosaurs', need: 'stops50', f: [['rexy', 'Rexy'], ['trice', 'Trice'], ['stego', 'Stego'], ['bronto', 'Bronto'], ['ptero', 'Ptero'], ['spino', 'Spino'], ['raptor', 'Raptor'], ['rexking', 'Rex King']] },
    { id: 'tales', name: 'Tall Tales', need: 'climb', f: [['froggy', 'Froggy'], ['uni', 'Uni'], ['griff', 'Griff'], ['nessie', 'Nessie'], ['yeti', 'Yeti'], ['pegasus', 'Pegasus'], ['phoenix', 'Phoenix'], ['dragonmaster', 'Dragon Master']] }];
  var RAR = 'ccrrreel', FACES = {};
  PACKS.forEach(function (p) { p.f.forEach(function (f, i) { FACES[f[0]] = { id: f[0], name: f[1], pack: p.id, rare: RAR[i], price: RARE[RAR[i]].price, need: RAR[i] === 'l' ? p.need : null }; }); });

  var topicLand = {}; LANDS.forEach(function (l) { l.topics.forEach(function (t) { topicLand[t] = l; }); });
  function clamp(n) { return Math.max(1, Math.min(5, n)); }
  function dayOf(d) { d = d || new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
  function split(shard) { var m = /^(.*)-(\d)$/.exec(shard); return { th: m[1], lv: +m[2] }; }

  function newKid(id, name, band, face, faves) {
    return { id: id, name: name, band: band, face: face || 'brainiac', faces: [], faves: (faves || []).slice(), pin: null, adj: 0, fixed: 0, recent: [],
      know: {}, miss: {}, stops: {}, acc: {}, days: {}, back: 0, best: {}, medals: {}, coins: { n: 0, led: [] }, ten: null, last: null };
  }

  /* ---------------------------------------------------------------- level
     Starts from the age band; twenty first tries at 90% or better move it up one, under 50% down one. A grown-up may fix it. */
  function level(k) { return k.fixed ? clamp(k.fixed) : clamp(BANDS[k.band].lv + (k.adj || 0)); }
  function nudge(k, lv, ok) {
    if (k.fixed || lv !== level(k)) return 0;
    k.recent.push(ok ? 1 : 0); if (k.recent.length < 20) return 0;
    var r = k.recent.reduce(function (a, b) { return a + b; }, 0) / k.recent.length, was = level(k);
    if (r >= 0.9) k.adj++; else if (r < 0.5) k.adj--; else { k.recent.shift(); return 0; }
    k.recent = []; var now = level(k); k.adj = now - BANDS[k.band].lv; return now - was;
  }

  /* ---------------------------------------------------------------- what is known */
  function inMiss(k, q) { return !!(k.miss[q.s] && k.miss[q.s][q.id]); }
  function knows(k, q) { return !!(k.know[q.s] && k.know[q.s][q.id]); }
  function known(k) { var n = 0; for (var s in k.know) n += Object.keys(k.know[s]).length; return n; }
  function learn(k, q) { (k.know[q.s] = k.know[q.s] || {})[q.id] = 1; }
  function drop(o, q) { if (!o[q.s]) return; delete o[q.s][q.id]; if (!Object.keys(o[q.s]).length) delete o[q.s]; }

  /* one first try. light: a game against the clock or a coin-flip (true/false): a miss still comes back in Review, but a
     right answer is not evidence and pays nothing. Returns {pay, back, move}; pay means the answer is worth a coin when
     the round ends well (payRound), so tapping at random earns nothing. */
  function answer(k, q, ok, day, light) {
    var out = { pay: false, back: false, move: 0 }, a, m;
    if (!light) {
      a = k.acc[q.th] = k.acc[q.th] || [0, 0]; a[1]++; if (ok) a[0]++;
      if (ok) k.days[day] = (k.days[day] || 0) + 1;
      out.move = nudge(k, q.lv, ok);
    }
    if (!ok) { (k.miss[q.s] = k.miss[q.s] || {})[q.id] = [0, day + GAPS[0]]; drop(k.know, q); return out; }
    if (light) return out;
    if (inMiss(k, q)) {
      m = k.miss[q.s][q.id]; if (day < m[1]) return out;            /* too soon to be memory */
      if (m[0] + 1 < GAPS.length) { k.miss[q.s][q.id] = [m[0] + 1, day + GAPS[m[0] + 1]]; }
      else { drop(k.miss, q); learn(k, q); k.back++; out.back = true; }
      out.pay = true; return out;
    }
    if (!knows(k, q)) { learn(k, q); out.pay = true; }
    return out;
  }
  function misses(k) { var l = []; for (var s in k.miss) for (var id in k.miss[s]) l.push({ s: s, id: id, box: k.miss[s][id][0], due: k.miss[s][id][1] }); return l.sort(function (a, b) { return a.due - b.due || (a.id < b.id ? -1 : 1); }); }
  function due(k, day) { return misses(k).filter(function (m) { return m.due <= day; }); }

  /* ---------------------------------------------------------------- the road: a file is cut into tens; a last piece under five joins the one before */
  function stopCount(len) { var n = Math.floor(len / TEN), r = len % TEN; return Math.max(1, n + (r >= 5 ? 1 : 0)); }
  function stopSlice(list, n) { var c = stopCount(list.length); return list.slice(n * TEN, n === c - 1 ? list.length : (n + 1) * TEN); }
  function stopStars(k, shard, n) { var s = k.stops[shard] && k.stops[shard][n]; return s || 0; }
  function passed(k, shard) { return Object.keys(k.stops[shard] || {}).length; }
  function stopOpen(k, shard, n) { return n === 0 || stopStars(k, shard, n - 1) > 0; }
  function nowStop(k, shard, len) { var c = stopCount(len), i = 0; while (i < c && stopStars(k, shard, i)) i++; return i; }   /* === count when all are done */
  function starsFor(right, of) { var r = right / of; return r >= 1 ? 3 : r >= 0.85 ? 2 : r >= PASS ? 1 : 0; }
  function finishStop(k, shard, n, right, of, len, day) {
    var st = starsFor(right, of), was = stopStars(k, shard, n), out = { stars: st, first: st > 0 && !was, level: false, coins: 0 };
    k.last = shard;
    if (st > was) (k.stops[shard] = k.stops[shard] || {})[n] = st;
    if (out.first) { out.coins += earn(k, 'stop', day); if (passed(k, shard) === stopCount(len)) { out.level = true; out.coins += earn(k, 'mastery', day); } }
    return out;
  }
  /* THE next stop, the only one any screen offers: among the child's own topics, the one walked least at their level */
  function nextStop(k, INDEX) {
    var lv = level(k), faves = k.faves.length ? k.faves : LANDS.map(function (l) { return l.topics[0]; }), best = null;
    var T = {}; INDEX.themes.forEach(function (t) { T[t.id] = t; });
    for (var up = 0; up < 5 && !best; up++) faves.forEach(function (th) {
      var L = lv + up; if (L > 5) return; var len = T[th].n[L - 1], sh = th + '-' + L, n = nowStop(k, sh, len);
      if (n < stopCount(len) && (!best || n < best.n)) best = { shard: sh, th: th, lv: L, n: n, of: stopCount(len) };
    });
    return best;
  }

  /* ---------------------------------------------------------------- Today's ten: up to four that slipped, the rest new, from six topics */
  function shuffle(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function tenTopics(k, day) {
    var all = []; LANDS.forEach(function (l) { all = all.concat(l.id === 'lore' ? l.topics.slice(0, 2) : l.topics); });
    var out = k.faves.slice(0, 3), i = 0; while (out.length < 6 && i < all.length) { var t = all[(day * 7 + i * 5) % all.length]; if (out.indexOf(t) < 0) out.push(t); i++; }
    return out;
  }
  function tenShards(k, day) { var lv = level(k), s = tenTopics(k, day).map(function (t) { return t + '-' + lv; }); due(k, day).slice(0, 4).forEach(function (m) { if (s.indexOf(m.s) < 0) s.push(m.s); }); return s; }
  function pick(k, list, n, rnd) {     /* new ones first; then known ones; one waiting in Review only when nothing else is left */
    var by = function (f) { return shuffle(list.filter(f), rnd); };
    return by(function (q) { return !knows(k, q) && !inMiss(k, q); }).concat(by(function (q) { return knows(k, q); }), by(function (q) { return inMiss(k, q); })).slice(0, n);
  }
  function makeTen(k, day, get, rnd) {
    var out = due(k, day).slice(0, 4).map(function (m) { return find(get(m.s), m.id); }).filter(Boolean);
    var tops = tenTopics(k, day), lv = level(k), decks = tops.map(function (t) { return pick(k, get(t + '-' + lv) || [], TEN, rnd); }), i = 0;
    while (out.length < TEN && decks.some(function (d) { return d.length; })) { var q = decks[i++ % decks.length].shift(); if (q && out.indexOf(q) < 0) out.push(q); }
    return out;
  }
  function find(list, id) { return (list || []).filter(function (q) { return q.id === id; })[0] || null; }
  function weekBars(k, day) { var l = []; for (var i = 6; i >= 0; i--) l.push({ day: day - i, n: k.days[day - i] || 0 }); return l; }

  /* ---------------------------------------------------------------- coins: the family's four events and amounts, 100 a day */
  function earn(k, ev, day) {
    var led = k.coins.led, today = led.filter(function (x) { return x.d === day && x.n > 0; }).reduce(function (a, x) { return a + x.n; }, 0);
    var n = Math.min(PAY[ev] || 0, Math.max(0, CAP - today)); if (!n) return 0;
    k.coins.n += n; var last = led[led.length - 1];
    if (last && last.d === day && last.why === ev) last.n += n; else led.push({ d: day, n: n, why: ev });
    if (led.length > 400) led.splice(0, led.length - 400);
    return n;
  }
  function payRound(k, worth, right, of, day) { var n = 0; if (of && right / of >= 0.6) for (var i = 0; i < worth; i++) n += earn(k, 'answer', day); return n; }
  function ownsFace(k, id) { var f = FACES[id]; return !!f && (f.price === 0 || k.faces.indexOf(id) >= 0); }
  function buyFace(k, id, day) {
    var f = FACES[id]; if (!f || ownsFace(k, id) || (f.need && !k.medals[f.need]) || k.coins.n < f.price) return false;
    k.coins.n -= f.price; k.coins.led.push({ d: day, n: -f.price, why: 'face:' + id }); k.faces.push(id); return true;
  }

  /* ---------------------------------------------------------------- medals: each one is evidence, and is given once */
  function stats(k) {
    var s = { stops: 0, perfect: 0, topics: {}, known: known(k), back: k.back, full: 0 };
    for (var sh in k.stops) { var ks = Object.keys(k.stops[sh]); s.stops += ks.length; s.topics[split(sh).th] = 1; ks.forEach(function (n) { if (k.stops[sh][n] === 3) s.perfect++; }); }
    s.ntopics = Object.keys(s.topics).length; return s;
  }
  var MEDALS = [];
  function medal(id, name, why, need, of) { MEDALS.push({ id: id, name: name, why: why, need: need, of: of }); }
  [[1, 'First stop'], [10, 'Ten stops'], [50, 'Fifty stops'], [150, 'Trailblazer']].forEach(function (m) { medal('stops' + m[0], m[1], m[0] === 1 ? 'Pass a stop' : 'Pass ' + m[0] + ' stops', m[0], function (s) { return s.stops; }); });
  [[50, 'Curious'], [250, 'Fact finder'], [1000, 'Walking library'], [3000, 'Encyclopedia']].forEach(function (m) { medal('known' + m[0], m[1], 'Know ' + m[0].toLocaleString('en-US') + ' answers', m[0], function (s) { return s.known; }); });
  [[5, 'Comeback'], [25, 'Second chances'], [100, 'Never stuck']].forEach(function (m) { medal('back' + m[0], m[1], 'Win back ' + m[0] + ' you once missed', m[0], function (s) { return s.back; }); });
  [[1, 'Ten out of ten'], [10, 'Sharp shooter']].forEach(function (m) { medal('perfect' + m[0], m[1], m[0] === 1 ? 'Finish a stop with no misses' : 'Finish ' + m[0] + ' stops with no misses', m[0], function (s) { return s.perfect; }); });
  [[10, 'All-rounder'], [33, 'Every topic']].forEach(function (m) { medal('topics' + m[0], m[1], 'Pass a stop in ' + m[0] + ' topics', m[0], function (s) { return s.ntopics; }); });
  LANDS.forEach(function (l) { medal('land-' + l.id, l.name, 'Pass a stop in every ' + l.name + ' topic', l.topics.length, function (s) { return l.topics.filter(function (t) { return s.topics[t]; }).length; }); });
  medal('climb', 'Summit', 'Reach the top of The Climb', 1, function (s, k) { return k.best.climb >= 12 ? 1 : 0; });
  medal('squares', 'Three in a row', 'Win a game of Trivia Squares', 1, function (s, k) { return k.best.squares ? 1 : 0; });
  function newMedals(k, day) { var s = stats(k); return MEDALS.filter(function (m) { if (k.medals[m.id] || m.of(s, k) < m.need) return false; k.medals[m.id] = day; return true; }); }

  /* ---------------------------------------------------------------- the coach: topics with at least ten tries, by how often the first try was right */
  function coach(k) {
    var l = Object.keys(k.acc).map(function (t) { return { th: t, right: k.acc[t][0], of: k.acc[t][1], pct: k.acc[t][0] / k.acc[t][1] }; }).filter(function (x) { return x.of >= 10; }).sort(function (a, b) { return a.pct - b.pct; });
    return { all: l, weak: l.filter(function (x) { return x.pct < 0.7; }), strong: l.filter(function (x) { return x.pct >= 0.85; }).reverse() };
  }

  /* ---------------------------------------------------------------- the games' own rules */
  var RUNGS = 12, SAFE = [4, 8];
  function climbLevels(lv) { return [-1, -1, -1, 0, 0, 0, 0, 1, 1, 1, 2, 2].map(function (d) { return clamp(lv + d); }); }
  function climbBank(done) { var s = 0; SAFE.forEach(function (n) { if (done >= n) s = n; }); return done >= RUNGS ? RUNGS : s; }
  var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function squaresState(b) {           /* b: nine of 0 open, 1 yours, 2 lost */
    if (LINES.some(function (l) { return l.every(function (i) { return b[i] === 1; }); })) return 'won';
    return LINES.some(function (l) { return l.every(function (i) { return b[i] !== 2; }); }) ? 'play' : 'over';
  }
  /* true and false in equal number: four in five of Bee's statements are true, so an even draw would teach "say true" */
  function drawTF(k, list, n, rnd) {
    var h = n / 2, f = function (v) { return pick(k, list.filter(function (q) { return q.c[0] === v; }), h, rnd); };
    return shuffle(f('True').concat(f('False')), rnd);
  }
  /* the choices as they are shown. True/False keeps its order; the rest are shuffled */
  function choices(q, rnd) { var l = q.c.map(function (t, i) { return { t: t, ok: i === 0 }; }); if (q.c.length === 2 && /^(true|false)$/i.test(q.c[0])) return l.sort(function (a) { return /^true$/i.test(a.t) ? -1 : 1; }); return shuffle(l, rnd); }

  var E = { LEVELS: LEVELS, BANDS: BANDS, LANDS: LANDS, PACKS: PACKS, FACES: FACES, RARE: RARE, MEDALS: MEDALS, PAY: PAY, CAP: CAP, RUNGS: RUNGS, SAFE: SAFE, topicLand: topicLand,
    dayOf: dayOf, split: split, newKid: newKid, level: level, known: known, knows: knows, inMiss: inMiss, answer: answer, misses: misses, due: due,
    stopCount: stopCount, stopSlice: stopSlice, stopStars: stopStars, stopOpen: stopOpen, nowStop: nowStop, passed: passed, starsFor: starsFor, finishStop: finishStop, nextStop: nextStop,
    tenTopics: tenTopics, tenShards: tenShards, makeTen: makeTen, pick: pick, shuffle: shuffle, find: find, weekBars: weekBars, earn: earn, payRound: payRound, ownsFace: ownsFace, buyFace: buyFace,
    stats: stats, newMedals: newMedals, coach: coach, climbLevels: climbLevels, climbBank: climbBank, squaresState: squaresState, drawTF: drawTF, choices: choices };
  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.BT_E = E;
})(typeof window !== 'undefined' ? window : this);
