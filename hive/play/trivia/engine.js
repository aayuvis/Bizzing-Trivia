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
  var TEN = 10, PASS = 0.7, GAPS = [1, 3], CAP = 100, PAY = { answer: 1, stop: 5, game: 5, contest: 10, mastery: 20 };
  var SETS = 5, CROWN = 12, CROWN_PASS = 0.8, PACK = 10;
  var SIMPLE = ['animals', 'ocean', 'bugs', 'plants', 'space', 'weather', 'body', 'food', 'sports', 'music', 'art', 'story', 'world'];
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
      know: {}, miss: {}, stops: {}, acc: {}, days: {}, back: 0, best: {}, medals: {}, coins: { n: 0, led: [] }, ten: null, last: null,
      crowns: {}, title: null, pocket: [], seen: [], flips: 0, looks: ['plain'], look: 'plain', helps: 1, buzz: {} };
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
      if (topicLand[q.th]) out.move = nudge(k, q.lv, ok);        /* a picture or niche topic has no level to judge by */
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
  /* a card a child has just turned over: a right answer minutes later is a start, not knowledge. It goes to Review for
     tomorrow, and is known only when it is still there on two later days. */
  function learnCard(k, q, ok, day) {
    if (knows(k, q)) return { pay: false, back: false, move: 0 };
    if (inMiss(k, q)) return answer(k, q, ok, day);
    (k.miss[q.s] = k.miss[q.s] || {})[q.id] = [0, day + GAPS[0]]; if (ok) k.days[day] = (k.days[day] || 0) + 1;
    return { pay: !!ok, back: false, move: 0 };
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
    var st = starsFor(right, of), was = stopStars(k, shard, n), out = { stars: st, first: st > 0 && !was, coins: 0 };
    k.last = shard;
    if (st > was) (k.stops[shard] = k.stops[shard] || {})[n] = st;
    if (out.first) out.coins += earn(k, 'stop', day);
    return out;
  }
  /* mastery: five sets, then a crown quiz drawn from all of them, eight in ten to win. A crown is a title and is never lost. */
  function setsOf(len) { return Math.min(SETS, stopCount(len)); }
  function setsDone(k, shard, len) { var n = 0; for (var i = 0; i < setsOf(len); i++) if (stopStars(k, shard, i)) n++; return n; }
  function crownOpen(k, shard, len) { return setsDone(k, shard, len) === setsOf(len); }
  function crownPick(list, rnd) { var l = []; for (var i = 0; i < setsOf(list.length); i++) l = l.concat(stopSlice(list, i)); return shuffle(l, rnd).slice(0, CROWN); }
  function finishCrown(k, shard, right, of, day) { var out = { won: of > 0 && right / of >= CROWN_PASS, first: false, coins: 0 }; if (out.won && !k.crowns[shard]) { k.crowns[shard] = day; k.title = shard; out.first = true; out.coins = earn(k, 'mastery', day); } return out; }
  /* THE next thing to master, the only one any screen offers: what was begun last, else a topic the child likes */
  function nextUp(k, T) {
    var lv = level(k), l = [], out = null; if (k.last && !k.crowns[k.last]) l.push(k.last);
    (k.faves.length ? k.faves : ['animals', 'space', 'food']).forEach(function (t) { for (var i = lv; i <= 5; i++) if (!k.crowns[t + '-' + i]) { l.push(t + '-' + i); break; } });
    l.some(function (sh) { var p = split(sh), t = T[p.th], len = t && t.n[p.lv - 1]; if (!len) return false; var n = setsDone(k, sh, len); out = { shard: sh, th: p.th, lv: p.lv, n: n, of: setsOf(len), crown: n === setsOf(len) }; return true; });
    return out;
  }

  /* ---------------------------------------------------------------- cards
     A card is a question that makes sense without its choices, turned over for the answer and the fact. The better story
     wins the draw: a fact with a number, a record or a surprise in it beats a definition. */
  var NOCARD = /_{2}|\bwhich (one )?of\b|\bof these\b|\bnot\b|\bexcept\b|\bshadow\b|\bpicture\b|\.\.\.|…|\bput these\b|\bfirst\?$|^the saying|\bodd one\b|^true or/i;
  function cardable(q) { return !!q.f && !q.clip && q.c.length === 4 && (q.img ? true : !q.v && !q.svg && q.q.length < 150 && q.c[0].length < 60 && !NOCARD.test(q.q) && !/^w(mean|roots|break)/.test(q.th || '')); }
  function wow(q) { var t = q.f, n = 0; if (/\d/.test(t)) n += 2; if (/\b(only|largest|biggest|smallest|fastest|oldest|longest|tallest|deepest|heaviest|strongest|never|secret|survive|actually|really|even|enough|without|million|billion|every|weigh|taller|faster|bigger|longer|hidden|accident|once)\b/i.test(t)) n += 2; if (/\b(comes? from|means?|meaning|latin|greek|word)\b/i.test(q.q)) n -= 2; if (q.img) n += 1; return n; }
  function drawCards(k, lists, n, rnd) {
    var seen = {}, used = {}; k.seen.forEach(function (id) { seen[id] = 1; });
    var decks = lists.map(function (l) { var f = l.filter(function (q) { return cardable(q) && !knows(k, q) && !inMiss(k, q); }), g = f.filter(function (q) { return !seen[q.id]; }); return shuffle(g.length >= 3 ? g : f.length ? f : l.filter(cardable), rnd); }), out = [], i = 0;
    while (out.length < n && decks.some(function (d) { return d.length; })) { var d = decks[i++ % decks.length].splice(0, 3); if (!d.length) continue; d.sort(function (a, b) { return wow(b) - wow(a); }); var q = d[0]; if (!used[q.id]) { used[q.id] = 1; out.push(q); } }
    return out;
  }
  function sawCard(k, q) { k.flips++; if (k.seen.indexOf(q.id) < 0) k.seen.push(q.id); if (k.seen.length > 800) k.seen.splice(0, k.seen.length - 800); }
  function pocketed(k, q) { return k.pocket.some(function (p) { return p[1] === q.id; }); }
  function pocket(k, q) { var i = k.pocket.findIndex(function (p) { return p[1] === q.id; }); if (i >= 0) k.pocket.splice(i, 1); else { k.pocket.push([q.s, q.id]); if (k.pocket.length > 100) k.pocket.shift(); } }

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
  function crownTitle(shard, label) { var p = split(shard); return label + ' ' + (topicLand[p.th] ? LEVELS[p.lv].name : 'Master'); }
  function find(list, id) { return (list || []).filter(function (q) { return q.id === id; })[0] || null; }
  function weekBars(k, day) { var l = []; for (var i = 6; i >= 0; i--) l.push({ day: day - i, n: k.days[day - i] || 0 }); return l; }

  /* ---------------------------------------------------------------- coins: the family's four events and amounts, 100 a day */
  /* in the Hive the coins are the family's, not this app's: `bank` is the kit, and k.coins is only a view of it */
  var bank = null;
  function earn(k, ev, day) {
    if (bank) { var got = bank.earn(ev, PAY[ev] || 0); k.coins = bank.view(); return got; }
    var led = k.coins.led, today = led.filter(function (x) { return x.d === day && x.n > 0; }).reduce(function (a, x) { return a + x.n; }, 0);
    var n = Math.min(PAY[ev] || 0, Math.max(0, CAP - today)); if (!n) return 0;
    k.coins.n += n; var last = led[led.length - 1];
    if (last && last.d === day && last.why === ev) last.n += n; else led.push({ d: day, n: n, why: ev });
    if (led.length > 400) led.splice(0, led.length - 400);
    return n;
  }
  function payRound(k, worth, right, of, day) { var n = 0; if (of && right / of >= 0.6) for (var i = 0; i < worth; i++) n += earn(k, 'answer', day); return n; }
  /* a game that is quick or guessable is not evidence of knowing; playing it WELL earns five. share: how well, 0 to 1 */
  function payGame(k, share, day) { return share >= 0.8 ? earn(k, 'game', day) : 0; }
  /* the shop: a look for the cards, and a help that takes two choices away. A help never counts as knowing. */
  var BACKS = [{ id: 'plain', name: 'Plain', price: 0 }, { id: 'dots', name: 'Dots', price: 40 }, { id: 'stripes', name: 'Stripes', price: 40 }, { id: 'waves', name: 'Waves', price: 80 }, { id: 'checks', name: 'Checks', price: 80 }, { id: 'comb', name: 'Honeycomb', price: 120 }, { id: 'rays', name: 'Sunrays', price: 160 }, { id: 'night', name: 'Night Sky', price: 240 }], HELP = 15;
  function spend(k, n, why, day) { if (k.coins.n < n) return false; if (bank) { if (!bank.spend(n, why)) return false; k.coins = bank.view(); return true; } k.coins.n -= n; k.coins.led.push({ d: day, n: -n, why: why }); return true; }
  function buyBack(k, id, day) { var b = BACKS.filter(function (x) { return x.id === id; })[0]; if (!b || k.looks.indexOf(id) >= 0 || !spend(k, b.price, 'back:' + id, day)) return false; k.looks.push(id); k.look = id; return true; }
  function buyHelp(k, day) { if (k.helps >= 9 || !spend(k, HELP, 'help', day)) return false; k.helps++; return true; }
  function ownsFace(k, id) { var f = FACES[id]; return !!f && (f.price === 0 || k.faces.indexOf(id) >= 0); }
  function buyFace(k, id, day) {
    var f = FACES[id]; if (!f || ownsFace(k, id) || (f.need && !k.medals[f.need]) || k.coins.n < f.price) return false;
    if (!spend(k, f.price, 'face:' + id, day)) return false; k.faces.push(id); return true;
  }

  /* ---------------------------------------------------------------- medals: each one is evidence, and is given once */
  function stats(k) {
    var s = { stops: 0, perfect: 0, topics: {}, known: known(k), back: k.back, full: 0 };
    for (var sh in k.stops) { var ks = Object.keys(k.stops[sh]); s.stops += ks.length; s.topics[split(sh).th] = 1; ks.forEach(function (n) { if (k.stops[sh][n] === 3) s.perfect++; }); }
    s.ntopics = Object.keys(s.topics).filter(function (t) { return topicLand[t]; }).length; var cs = Object.keys(k.crowns); s.crowns = cs.length; s.niche = cs.filter(function (c) { return !topicLand[split(c).th]; }).length; return s;
  }
  var MEDALS = [];
  function medal(id, name, why, need, of) { MEDALS.push({ id: id, name: name, why: why, need: need, of: of }); }
  [[1, 'First set'], [10, 'Ten sets'], [50, 'Fifty sets'], [150, 'Trailblazer']].forEach(function (m) { medal('stops' + m[0], m[1], m[0] === 1 ? 'Finish a set' : 'Finish ' + m[0] + ' sets', m[0], function (s) { return s.stops; }); });
  [[50, 'Curious'], [250, 'Fact finder'], [1000, 'Walking library'], [3000, 'Encyclopedia']].forEach(function (m) { medal('known' + m[0], m[1], 'Know ' + m[0].toLocaleString('en-US') + ' answers', m[0], function (s) { return s.known; }); });
  [[5, 'Comeback'], [25, 'Second chances'], [100, 'Never stuck']].forEach(function (m) { medal('back' + m[0], m[1], 'Remember ' + m[0] + ' answers on later days', m[0], function (s) { return s.back; }); });
  [[1, 'Ten out of ten'], [10, 'Sharp shooter']].forEach(function (m) { medal('perfect' + m[0], m[1], m[0] === 1 ? 'Finish a set with no misses' : 'Finish ' + m[0] + ' sets with no misses', m[0], function (s) { return s.perfect; }); });
  [[10, 'All-rounder'], [33, 'Every topic']].forEach(function (m) { medal('topics' + m[0], m[1], 'Finish a set in ' + m[0] + ' topics', m[0], function (s) { return s.ntopics; }); });
  [[1, 'First crown'], [5, 'Five crowns'], [25, 'Crown collector']].forEach(function (m) { medal('crowns' + m[0], m[1], m[0] === 1 ? 'Master a topic' : 'Win ' + m[0] + ' crowns', m[0], function (s) { return s.crowns; }); });
  medal('niche5', 'Specialist', 'Master 5 niche or picture topics', 5, function (s) { return s.niche; });
  medal('buzz', 'Newshound', 'Get 8 in 10 in a month’s Buzz quiz', 1, function (s, k) { return Object.keys(k.buzz).some(function (m) { return k.buzz[m] >= 8; }) ? 1 : 0; });
  medal('duel', 'Beat the brain', 'Beat Brainiac in a Duel', 1, function (s, k) { return k.best.duel >= 4 ? 1 : 0; });
  LANDS.forEach(function (l) { medal('land-' + l.id, l.name, 'Finish a set in every ' + l.name + ' topic', l.topics.length, function (s) { return l.topics.filter(function (t) { return s.topics[t]; }).length; }); });
  medal('climb', 'Summit', 'Reach the top of The Climb', 1, function (s, k) { return k.best.climb >= 12 ? 1 : 0; });
  medal('squares', 'Three in a row', 'Win a game of Trivia Squares', 1, function (s, k) { return k.best.squares ? 1 : 0; });
  /* "more like this": the narrowest niche a question belongs to, else its own topic */
  function likeThis(q, niches) { var t = q.q + ' | ' + q.c[0], l = niches.filter(function (n) { return n.in.indexOf(q.th) >= 0 && new RegExp('(^|[^\\p{L}])(' + n.re + ')(?![\\p{L}])', 'iu').test(t); }).sort(function (a, b) { return a.in.length - b.in.length || a.n - b.n; }); return l.length ? l[0].id + '-1' : q.s; }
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
  /* the rivals of a Duel: how often each is right, by how strong they are. They answer from the same choices. */
  var FOES = [{ id: 'duckie', name: 'Duckie', p: 0.45 }, { id: 'froggy', name: 'Froggy', p: 0.6 }, { id: 'wordowl', name: 'Word Owl', p: 0.75 }, { id: 'brainiac', name: 'Brainiac', p: 0.88 }];
  /* Match Up: clues and answers short enough to read at a glance, every answer different */
  function drawPairs(lists, n, rnd) { var out = [], had = {}; shuffle([].concat.apply([], lists), rnd).some(function (q) { var a = q.c[0].toLowerCase(); if (!cardable(q) || q.img || q.q.length > 78 || a.length > 24 || had[a]) return false; had[a] = 1; out.push(q); return out.length === n; }); return out; }
  /* Spell It: one word, plain letters, plus three that do not belong */
  function spellable(q) { return cardable(q) && !q.img && /^[A-Za-z]{4,9}$/.test(q.c[0]); }
  function tiles(q, rnd) { var w = q.c[0].toUpperCase().split(''), x = 'AEIORSTLNDPCMGH'.split('').filter(function (c) { return w.indexOf(c) < 0; }); return shuffle(w.concat(shuffle(x, rnd).slice(0, 3)), rnd); }
  /* the choices as they are shown. True/False keeps its order; the rest are shuffled */
  function choices(q, rnd) { var l = q.c.map(function (t, i) { return { t: t, ok: i === 0 }; }); if (q.c.length === 2 && /^(true|false)$/i.test(q.c[0])) return l.sort(function (a) { return /^true$/i.test(a.t) ? -1 : 1; }); return shuffle(l, rnd); }

  var E = { LEVELS: LEVELS, BANDS: BANDS, LANDS: LANDS, PACKS: PACKS, FACES: FACES, RARE: RARE, MEDALS: MEDALS, PAY: PAY, CAP: CAP, RUNGS: RUNGS, SAFE: SAFE, topicLand: topicLand,
    dayOf: dayOf, split: split, newKid: newKid, level: level, known: known, knows: knows, inMiss: inMiss, answer: answer, misses: misses, due: due,
    stopCount: stopCount, stopSlice: stopSlice, stopStars: stopStars, stopOpen: stopOpen, nowStop: nowStop, passed: passed, starsFor: starsFor, finishStop: finishStop, nextUp: nextUp, crownTitle: crownTitle, likeThis: likeThis, SETS: SETS, CROWN_PASS: CROWN_PASS, PACK: PACK, SIMPLE: SIMPLE, setsOf: setsOf, setsDone: setsDone, crownOpen: crownOpen, crownPick: crownPick, finishCrown: finishCrown, learnCard: learnCard, cardable: cardable, wow: wow, drawCards: drawCards, sawCard: sawCard, pocketed: pocketed, pocket: pocket, payGame: payGame, BACKS: BACKS, HELP: HELP, buyBack: buyBack, buyHelp: buyHelp, FOES: FOES, drawPairs: drawPairs, spellable: spellable, tiles: tiles,
    tenTopics: tenTopics, tenShards: tenShards, makeTen: makeTen, pick: pick, shuffle: shuffle, find: find, weekBars: weekBars, earn: earn, payRound: payRound, ownsFace: ownsFace, buyFace: buyFace,
    setBank: function (b) { bank = b; }, stats: stats, newMedals: newMedals, coach: coach, climbLevels: climbLevels, climbBank: climbBank, squaresState: squaresState, drawTF: drawTF, choices: choices };
  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.BT_E = E;
})(typeof window !== 'undefined' ? window : this);
