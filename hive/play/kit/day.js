/* day.js — the schedule's rules, with no screen and no storage. A child's week is a set of blocks: school, soccer, piano,
   and Bizzing time, which holds the day's lessons. After Bizzing Schedule, in the Hive's own shape.
   A block is chosen from a fixed list, never typed, so nothing private can end up in the family account.
   A day is days since 1970; a time is minutes after midnight; weekdays run Monday 0 to Sunday 6.
   The record: b = blocks { a activity, s start, m minutes, d weekdays as text, o one day only, f from, u until, l times a grown-up fixed or freed it (odd is fixed) }, log = what was
   ticked, mv = moved for one day, c = big days ahead (kit/contests.js), biz = when Bizzing time starts. Nothing is deleted, only ended: a deleted row would come
   back from another device, and last week must stay as it was. No streaks; a day with nothing ticked costs nothing. */
(function (root) {
  'use strict';
  var KINDS = { learn: ['School and study', '#A9BEFF'], biz: ['Bizzing', '#FFC233'], move: ['Sport', '#A5E39A'], make: ['Music and making', '#FFB3DE'], play: ['Play', '#FFC79A'], home: ['Home and family', '#EBD58F'], rest: ['Screens and rest', '#BFD9E6'] };
  /* name, kind, usual start, usual minutes, usual days; true when it simply happens and needs no tick */
  var A = {
    biz: ['Bizzing time', 'biz', 1020, 20, '0123456'],
    school: ['School', 'learn', 510, 390, '01234', true], homework: ['Homework', 'learn', 960, 45, '0123'], reading: ['Reading', 'learn', 1170, 20, '0123456'], class: ['Extra class', 'learn', 990, 60, '2'], language: ['Language class', 'learn', 600, 60, '5'],
    soccer: ['Soccer', 'move', 990, 60, '1'], football: ['Football', 'move', 990, 60, '1'], cricket: ['Cricket', 'move', 990, 60, '5'], basketball: ['Basketball', 'move', 990, 60, '2'], tennis: ['Tennis', 'move', 990, 60, '3'], swimming: ['Swimming', 'move', 990, 45, '2'], gym: ['Gymnastics', 'move', 990, 60, '4'], dance: ['Dance', 'move', 990, 60, '4'], martial: ['Martial arts', 'move', 990, 60, '3'], outside: ['Bike or run', 'move', 960, 30, '56'],
    piano: ['Piano', 'make', 1080, 30, '024'], guitar: ['Guitar', 'make', 1080, 30, '024'], violin: ['Violin', 'make', 1080, 30, '024'], singing: ['Singing', 'make', 1080, 30, '1'], art: ['Art', 'make', 900, 60, '5'], coding: ['Coding', 'make', 900, 45, '5'], chess: ['Chess', 'make', 990, 45, '4'],
    friends: ['Friends', 'play', 900, 90, '5'], park: ['Park', 'play', 960, 60, '6'], free: ['Free play', 'play', 930, 45, '0123456'],
    dinner: ['Dinner', 'home', 1110, 40, '0123456', true], help: ['Help at home', 'home', 600, 20, '5'], family: ['Family time', 'home', 1080, 60, '6'], worship: ['Worship', 'home', 600, 60, '6'],
    screens: ['TV and games', 'rest', 1140, 30, '456'], bed: ['Bedtime', 'rest', 1230, 30, '0123456', true]
  };
  function weekday(day) { return (((day + 3) % 7) + 7) % 7; }
  function fresh() { return { v: 1, b: {}, log: {}, mv: {} }; }
  function whole(doc) { doc = doc && typeof doc === 'object' ? doc : {}; ['b', 'log', 'mv'].forEach(function (k) { if (!doc[k] || typeof doc[k] !== 'object') doc[k] = {}; }); doc.v = 1; return doc; }
  function on(b, day) { return !!A[b.a] && (b.u == null || day <= b.u) && (b.o != null ? b.o === day : day >= (b.f || 0) && String(b.d).indexOf(weekday(day)) >= 0); }
  function clamp(s, m) { return Math.max(0, Math.min(1440 - m, Math.round(s / 5) * 5)); }

  /* one day, in order. Bizzing time is there whenever the day has minutes. */
  function blocks(doc, day, mins) {
    doc = whole(doc); var mv = doc.mv[day] || {}, l = Object.keys(doc.b).filter(function (id) { return on(doc.b[id], day); }).map(function (id) { var b = doc.b[id]; return { id: id, a: b.a, s: mv[id] != null ? mv[id] : b.s, m: b.m, once: b.o != null }; });
    if (mins > 0) l.push({ id: 'biz', a: 'biz', s: mv.biz != null ? mv.biz : doc.biz != null ? doc.biz : A.biz[2], m: mins });
    return l.map(function (b) { b.name = A[b.a][0]; b.kind = A[b.a][1]; b.color = KINDS[b.kind][1]; b.auto = !!A[b.a][5]; b.end = b.s + b.m; b.fixed = !!(doc.b[b.id] && doc.b[b.id].l % 2); b.moved = mv[b.id] != null; return b; }).sort(function (x, y) { return x.s - y.s || (x.name < y.name ? -1 : 1); });
  }
  /* done, now, next or past. Past and unticked is only "past": the Hive never calls it a miss. */
  function state(doc, day, b, today, now, bizDone) {
    if (b.id === 'biz' ? bizDone : ((whole(doc).log[day] || {})[b.id] === 'd')) return 'done'; if (day < today || (day === today && b.end <= now)) return b.auto ? 'done' : 'past';
    return day === today && b.s <= now ? 'now' : 'later';
  }
  function tick(doc, day, id, yes) { doc = whole(doc); (doc.log[day] = doc.log[day] || {})[id] = yes ? 'd' : ''; Object.keys(doc.log).forEach(function (d) { if (+d < day - 90) delete doc.log[d]; }); Object.keys(doc.mv).forEach(function (d) { if (+d < day - 30) delete doc.mv[d]; }); return doc; }
  function add(doc, id, o, today) { doc = whole(doc); var a = A[o.a]; if (!a || o.a === 'biz') return doc; var m = Math.max(5, Math.min(720, o.m || a[3])), b = { a: o.a, s: clamp(o.s == null ? a[2] : o.s, m), m: m }; if (o.o != null) b.o = o.o; else { b.d = String(o.d || a[4]); b.f = today; } doc.b[id] = b; return doc; }
  /* what has a history is ended and replaced, so last week does not change */
  function end(doc, id, today) { var b = whole(doc).b[id]; if (b) b.u = (b.o != null ? b.o : b.f) >= today ? -1 : today - 1; return doc; }
  function change(doc, id, o, today, newId) { var b = whole(doc).b[id]; if (!b) return doc; end(doc, id, today); add(doc, newId, { a: b.a, s: o.s, m: o.m, d: o.d, o: o.o }, today); if (b.l % 2) doc.b[newId].l = 1; return doc; }
  /* one day of something that repeats, put on another day or time: the other days stay where they are */
  function shift(doc, id, from, to, s, today, ids) { var b = whole(doc).b[id]; if (!b || b.l % 2) return doc; if (b.o != null) return change(doc, id, { s: s, m: b.m, o: today + (to - weekday(today) + 7) % 7 }, today, ids[0]); var rest = String(b.d).replace(from, ''); if (rest) change(doc, id, { s: b.s, m: b.m, d: rest }, today, ids[0]); else end(doc, id, today); return add(doc, ids[1], { a: b.a, s: s, m: b.m, d: String(to) }, today); }
  /* only today: later or earlier, and back again */
  function nudge(doc, day, id, s) { doc = whole(doc); var m = (doc.b[id] || {}).m || 20; (doc.mv[day] = doc.mv[day] || {})[id] = clamp(s, m); return doc; }
  /* free minutes between the end of school and bedtime. A day with none of it is too full. */
  function room(l) { var from = 900, to = 1230, n = 0; l.forEach(function (b) { if (b.a === 'school') from = Math.max(from, b.end); if (b.a === 'bed') to = b.s; }); for (var t = from; t < to; t += 5) if (l.every(function (b) { return b.a === 'free' || t < b.s || t >= b.end; })) n += 5; return n; }
  function kinds(l) { var o = {}; l.forEach(function (b) { if (b.a !== 'school' && b.a !== 'bed') o[b.kind] = (o[b.kind] || 0) + b.m; }); return o; }
  /* a goal is one thing on the plan and how many days a week, counted from the ticks of this Monday to Sunday. 0 is no goal. */
  function aim(doc, a, n) { doc = whole(doc); doc.aim = doc.aim || {}; if (A[a] && !A[a][5]) doc.aim[a] = Math.max(0, Math.min(7, n | 0)); return doc; }
  function aims(doc, today) { doc = whole(doc); var mon = today - weekday(today); return Object.keys(doc.aim || {}).filter(function (a) { return doc.aim[a] && A[a]; }).map(function (a) { var got = 0; for (var d = mon; d < mon + 7; d++) if (Object.keys(doc.log[d] || {}).some(function (id) { return doc.log[d][id] === 'd' && (id === a || (doc.b[id] || {}).a === a); })) got++; return { a: a, name: A[a][0], n: doc.aim[a], got: got, color: KINDS[A[a][1]][1] }; }); }
  /* a kind word from a grown-up, chosen from a list. seen only grows, so opening it on one device opens it on all. */
  var KUDOS = ['You kept going when it got hard', 'You started without being asked', 'You planned your own week', 'You helped without being asked', 'You tried again after a mistake', 'You were kind today'];
  function praise(doc, id, t, day) { doc = whole(doc); doc.kd = doc.kd || {}; if (KUDOS[t]) doc.kd[id] = { t: t, at: day, seen: 0 }; Object.keys(doc.kd).forEach(function (x) { if (doc.kd[x].at < day - 90) delete doc.kd[x]; }); return doc; }
  function clash(l) { var o = {}; l.forEach(function (x, i) { l.slice(i + 1).forEach(function (y) { if (y.s < x.end) { o[x.id] = o[y.id] = 1; } }); }); return o; }
  /* the first free time after school that is free on every one of these days */
  function free(doc, days, m, week, today) { var mon = today - weekday(today); for (var t = 930; t + m <= 1260; t += 15) if (String(days).split('').every(function (d) { return blocks(doc, mon + 7 + +d, week[+d]).every(function (b) { return t + m <= b.s || t >= b.end; }); })) return t; return null; }
  function clock(t) { var h = Math.floor(t / 60) % 24, m = t % 60; return (h % 12 || 12) + (m ? ':' + ('0' + m).slice(-2) : '') + (h < 12 ? ' am' : ' pm'); }
  function long(m) { return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 : ''); }
  var D = { KINDS: KINDS, A: A, weekday: weekday, fresh: fresh, whole: whole, blocks: blocks, state: state, tick: tick, add: add, end: end, change: change, clash: clash, shift: shift, nudge: nudge, room: room, aim: aim, aims: aims, kinds: kinds, KUDOS: KUDOS, praise: praise, free: free, clock: clock, long: long }; root.HiveDay = D; if (typeof window !== 'undefined') window.HiveDay = D;
})(typeof window !== 'undefined' ? window : globalThis);
