/* planner.js — the front page's working model of the schedule, on the Hive's own rules (day.js, plan.js). The build draws the first
   day with the same function, so the page is whole without a script. Nothing is saved or sent. */
(function (root) {
  'use strict';
  var A = { bee: ['Spelling', 'Ten words for your level', '#FFC233'], maths: ['Maths', 'The next stop on the road', '#86C5FF'], english: ['English', 'A story, then its questions', '#FF9D73'], geography: ['Geography', 'Capitals of Asia', '#8EDB8A'], india: ['India', 'A tale from the Panchatantra', '#5FD6C4'], trivia: ['Trivia', 'Ten fact cards', '#FF9FCE'], finance: ['Money', 'Your first wage', '#BBA8FF'] };
  var BIG = { none: ['Nothing yet', null], bee: ['Spelling bee', 'bee'], maths: ['Maths contest', 'maths'], geography: ['Geography bee', 'geography'] };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function html(st) {
    var D = root.HiveDay, P = root.HivePlan, MON = 4, doc = D.fresh(); st.on.forEach(function (a) { D.add(doc, a, { a: a, d: '0', s: a === 'soccer' || a === 'piano' ? D.free(doc, '0', D.A[a][3], [20, 0, 0, 0, 0, 0, 0], MON) : null }, MON); });
    if (st.big !== 'none') doc.c = { x: { k: 'x', a: BIG[st.big][1], d: MON + 7 + 42, in: 1, out: 0 } };
    var ids = Object.keys(A), offers = ids.map(function (a) { return [{ app: a, id: a, mins: 8 }]; }), l = P.plan(20, P.lead(P.turn(offers, 1), P.ahead(doc, MON + 7)));
    return (doc.c ? '<p class="pbig" style="--c:' + A[BIG[st.big][1]][2] + '"><b>42</b><span>days to the ' + BIG[st.big][0].toLowerCase() + '. ' + A[BIG[st.big][1]][0] + ' leads today’s lessons.</span></p>' : '') + '<ol class="pday">' + D.blocks(doc, MON + 7, 20).map(function (b) { return '<li style="--c:' + b.color + '"><time>' + D.clock(b.s) + '</time><div><b>' + esc(b.name) + '</b>' + (b.id === 'biz' ? l.map(function (s) { return '<span class="les"><i style="background:' + A[s.app][2] + '"></i><b>' + A[s.app][0] + '</b> ' + A[s.app][1] + '</span>'; }).join('') : '<span>' + D.long(b.m) + '</span>') + '</div></li>'; }).join('') + '</ol>';
  }
  root.Planner = { html: html, BIG: BIG, first: { on: ['school', 'homework', 'dinner', 'bed'], big: 'none' }, CAN: ['school', 'homework', 'soccer', 'piano', 'reading', 'dinner', 'bed'] };
  if (typeof document === 'undefined') return; var e = document.getElementById('planner'); if (!e) return;
  var st = { on: root.Planner.first.on.slice(), big: 'none' }, out = document.getElementById('pl-out'); e.querySelectorAll('.ctl').forEach(function (x) { x.hidden = false; });
  e.addEventListener('click', function (v) { var b = v.target.closest('button[data-k]'); if (!b) return; var k = b.dataset.k, x = b.dataset.v;
    if (k === 'on') { var i = st.on.indexOf(x); if (i < 0) st.on.push(x); else st.on.splice(i, 1); b.setAttribute('aria-pressed', i < 0); } else { st.big = x; e.querySelectorAll('[data-k=big]').forEach(function (y) { y.setAttribute('aria-pressed', y === b); }); }
    out.innerHTML = html(st); });
})(typeof window !== 'undefined' ? window : globalThis);
