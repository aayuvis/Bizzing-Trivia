/* plan.js — the Hive's rules, with no screen and no storage in them, so node can test every one.
   A day is a whole number: days since 1970 in the child's own time zone. */
(function (root) {
  'use strict';
  var BANDS = ['6–7', '8–9', '10–11', '12–14'], CAP = 100, MINUTES = [0, 10, 20, 30], WEEK = [20, 20, 20, 20, 20, 20, 20];   /* Monday first; 0 is a day off */
  /* what each event is worth. The server holds the same table and has the last word once a family syncs. */
  var PAY = { answer: 1, stop: 5, game: 5, contest: 10, mastery: 20 };
  function dayOf(d) { d = d || new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
  function weekday(day) { return (((day + 3) % 7) + 7) % 7; }   /* 1 January 1970 was a Thursday, which is 3 */
  function total(coins) { return coins.reduce(function (a, c) { return a + c.n; }, 0); }
  function earnedToday(coins, app, day) { return coins.reduce(function (a, c) { return a + (c.app === app && c.d === day && c.n > 0 ? c.n : 0); }, 0); }
  /* coins an app may still give today: never more than the cap, never less than nothing */
  function allow(coins, app, day, n) { return n <= 0 ? n : Math.min(n, Math.max(0, CAP - earnedToday(coins, app, day))); }

  /* today's plan: each app offers steps in its own order of what matters. Take one from each app in turn until the
     time is used, three at most, and always at least one unless the day is off. The same offers give the same plan. */
  function plan(minutes, offers) {
    if (!minutes) return []; var out = [], left = minutes, i = 0, live = offers.map(function (o) { return o.slice(); }).filter(function (o) { return o.length; });
    while (live.length && out.length < 3) { var l = live[i % live.length], s = l.shift(); if (!out.length || s.mins <= left) { out.push(s); left -= s.mins; } if (!l.length) live.splice(i % live.length, 1); else i++; }
    return out;
  }
  /* a different app leads each day. With seven apps, three steps a day bring every app round within three days; two longer ones, within five. */
  function turn(l, day) { var n = l.length ? (day * 3 + (l.length % 3 ? 0 : Math.floor(day / 2))) % l.length : 0; return l.slice(n).concat(l.slice(0, n)); }
  /* a big day ahead, such as a spelling bee, leads the plan: its app comes first every other day for the last eight weeks, and
     every day for the last two. The other subjects keep their turn after it. */
  function ahead(doc, day) { var c = (doc && doc.c) || {}, x = Object.keys(c).map(function (id) { return c[id]; }).filter(function (b) { return b && b.a && b.in > b.out && b.d >= day && b.d - day <= 56; }).sort(function (a, b) { return a.d - b.d || (a.a < b.a ? -1 : 1); })[0]; return x && (x.d - day <= 14 || (x.d - day) % 2 === 0) ? x.a : null; }
  function lead(l, app) { var i = l.map(function (o) { return o.length ? o[0].app : ''; }).indexOf(app); return app && i > 0 ? [l[i]].concat(l.slice(0, i), l.slice(i + 1)) : l; }
  function done(step, events, day) { return events.some(function (e) { return e.d === day && e.app === step.app && e.step === step.id; }); }

  /* what is unlocked. Until payments open nothing is locked. Afterwards the first levels stay free for good, and a paid
     plan is read from the pass, which works offline until the date in it. */
  var FREE = { trivia: 2, bee: 3, maths: 3, english: 3, geography: 3, india: 3, finance: 3 };
  /* the whole price list, in dollars: one app or all seven for one child, then what each further child adds. A year, and the same by the month. The public page and the till read it here. */
  var PRICE = { one: [69, 34], all: [129, 69] }, MONTHLY = { one: [7.99, 3.99], all: [14.99, 7.99] };
  function price(what, kids) { return PRICE[what][0] + PRICE[what][1] * (Math.max(1, kids) - 1); }
  function can(paywall, pass, app, level, now) { if (!paywall || level <= (FREE[app] || 0)) return true; return !!pass && pass.until > now && (pass.plan === 'all' || (pass.plan === 'one' && pass.app === app)); }

  /* two copies of one app's record, made on two devices: nothing earned is lost. Counts take the larger, collections are
     joined, and the fields named here (a setting, today's round) follow the copy that was changed last. */
  var LATEST = { hive: ['a', 's', 'm', 'd', 'o', 'f', 'u', 'k', 't', 'at', 'aim', 'biz'], finance: ['money', 'market', 'biz', 'home', 'stall', 'companion', 'postbox', 'family', 'quests', 'shop', 'jobs', 'settings', 'ui', 'clock', 'parent', 'avatar', 'band', 'hiveBand', 'currency', 'created', 'world', 'overnight', 'puzzle', 'maths', 'tgt', 'v'], english: ['prefs', 'avatar', 'band', 'hiveBand', 'world', 'last', 'targets', 'book', 'place', 'wear', 'parent', 'v'], geography: ['prefs', 'avatar', 'band', 'hiveBand', 'pin', 'frame', 'parent', 'v'], bee: ['avatar', 'theme', 'goal', 'age', 'ageBand', 'hiveBand', 'tier', 'sb_daily'], india: ['buddy', 'world', 'age', 'mode', 'hiveBand', 'tongue', 'voice', 'hindi', 'rate', 'goal', 'resume', 'last', 'todayCount', 'todayOn'], trivia: ['faves', 'recent', 'ten', 'last', 'title', 'look', 'adj', 'fixed', 'pocket', 'flags'], maths: ['prefs', 'avatar', 'band', 'placed', 'paperDraft', 'v', 'parent', 'created', 'starter', 'worn'] };
  function merge(app, mine, theirs) {
    var last = LATEST[app] || [];
    function join(a, b) {
      if (a === undefined || a === null) return b === undefined ? null : b; if (b === undefined || b === null) return a;
      if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b); if (typeof a === 'boolean' && typeof b === 'boolean') return a || b;
      if (Array.isArray(a) && Array.isArray(b)) { var seen = {}; return b.concat(a).filter(function (x) { var k = JSON.stringify(x); if (seen[k]) return false; seen[k] = 1; return true; }); }
      if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) { var o = {}; Object.keys(b).concat(Object.keys(a)).forEach(function (k) { if (k === '__proto__' || k in o) return; o[k] = last.indexOf(k) >= 0 && a[k] !== undefined ? a[k] : join(a[k], b[k]); }); return o; }
      return a;
    }
    var out = join(mine, theirs);
    /* a question is either known or waiting to be tried again, never both: this device's own word stands */
    if (app === 'trivia' && out && out.know && out.miss) Object.keys(out.miss).forEach(function (s) { Object.keys(out.miss[s]).forEach(function (id) { if (!out.know[s] || out.know[s][id] === undefined) return; var waiting = mine && mine.miss && mine.miss[s] && mine.miss[s][id] !== undefined || !(mine && mine.know && mine.know[s] && mine.know[s][id] !== undefined); delete (waiting ? out.know : out.miss)[s][id]; }); });
    return out;
  }

  /* one child as the Hive knows them, or null when a file or an old save is not whole */
  function child(k) { return !!k && typeof k.id === 'string' && /^[0-9a-f-]{36}$/.test(k.id) && typeof k.name === 'string' && k.name.length <= 20 && BANDS[k.band] !== undefined && typeof k.face === 'string' && /^[a-z0-9]+$/.test(k.face) && Array.isArray(k.faces) && k.faces.every(function (f) { return /^[a-z0-9]+$/.test(f); }) ? { id: k.id, name: k.name, band: k.band, face: k.face, faces: k.faces.slice(), week: Array.isArray(k.week) && k.week.length === 7 && k.week.every(function (m) { return MINUTES.indexOf(m) >= 0; }) ? k.week.slice() : WEEK.slice(), at: Number.isInteger(k.at) ? k.at : 0 } : null; }
  var P = { BANDS: BANDS, CAP: CAP, PAY: PAY, MINUTES: MINUTES, WEEK: WEEK, FREE: FREE, PRICE: PRICE, MONTHLY: MONTHLY, price: price, dayOf: dayOf, weekday: weekday, total: total, allow: allow, plan: plan, turn: turn, ahead: ahead, lead: lead, done: done, can: can, merge: merge, child: child };
  root.HivePlan = P;
})(typeof window === 'object' ? window : globalThis);
