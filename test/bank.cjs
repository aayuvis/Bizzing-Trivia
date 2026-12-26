/* bank.cjs — every question a child can be served. The first choice in a file is the right one; the app shuffles.
   These checks read the SHIPPED files and share no code with tools/migrate-bank.cjs, which made them. */
'use strict';
const fs = require('fs'), path = require('path'), { APP, W, run, ok, done } = require('./load.cjs');
const X = W.BT_INDEX, B = W.BT_BANK, files = B.files(), flat = (s) => String(s).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), nude = (s) => flat(s).replace(/^(the|an|a) /, '');
files.forEach((f) => run(`bank/${f}.js`));
const all = new Map(); let total = 0;
for (const t of X.themes) t.n.forEach((n, i) => { const f = `${t.id}-${i + 1}`, l = B.get(f); ok(l.length === n, `${f}: ${l.length} questions, the index says ${n}`); total += l.length;
  for (const q of l) { ok(!all.has(q.id), `${q.id} is in two files`); all.set(q.id, q); ok(q.th === t.id && q.lv === i + 1, `${q.id} is filed wrongly`); } });
ok(total === X.total, `the index says ${X.total}, the files hold ${total}`); ok(X.themes.length === 33, 'thirty-three topics');

const BAD = /\b(porn\w*|fuck\w*|shit\w*|bitch\w*|wank(er|ers|ing)?|penis|vagina|rape[ds]?|rapist|incest|suicide|nazis?|hitler|gestapo|lynch(ed|ing)|heroin|cocaine|prostitut\w*|slut|whore)\b/i;
for (const [id, q] of all) {
  const c = q.c.map(flat);
  ok(typeof q.q === 'string' && q.q.trim().length > 4, `${id}: no question`);
  ok(q.c.length >= 2 && q.c.length <= 4 && q.c.every((x) => typeof x === 'string' && x.trim()), `${id}: choices`);
  ok(new Set(q.c.map((x) => x.trim().toLowerCase())).size === q.c.length, `${id}: two choices are the same: ${q.c.join(' | ')}`);
  if (q.c.length === 2 && /^(true|false)$/i.test(q.c[0])) ok(c.slice().sort().join() === 'false,true', `${id}: true and false`);
  if (q.c.length > 2) { const a = nude(q.c[0]), t = ` ${flat(q.q)} `, inQ = (x) => t.includes(` ${x} `); ok(!(a.length > 2 && inQ(a) && !q.c.slice(1).some((x) => inQ(nude(x)))), `${id}: the question prints its answer: ${q.q} → ${q.c[0]}`); }
  ok(!BAD.test([q.q, q.f, q.say, ...q.c].join(' ')), `${id}: not for children: ${q.q}`);
  ok(!/(?<!')\bundefined\b|\[object|�/.test([q.q, q.f || '', ...q.c].join(' ')), `${id}: broken text`);
  if (q.svg) ok(!/<script|\son\w+=|href=|<foreignObject/i.test(q.svg), `${id}: a drawing that is more than a drawing`);
  if (/shadow/i.test(q.q) && /this/i.test(q.q) && !q.say) ok(q.v || q.svg || q.clip, `${id}: no picture: ${q.q}`);
  if (q.clip) ok(q.say && fs.existsSync(path.join(APP, 'voice', q.clip)), `${id}: the recording ${q.clip} is missing`);
}
/* the pools are the same questions again, never different ones */
for (const [k, n] of Object.entries(X.pools)) { const l = B.get('pool-' + k); ok(l.length === n, `pool-${k}: ${l.length}, the index says ${n}`);
  for (const q of l) { const o = all.get(q.id); ok(o && o.s === q.s && o.q === q.q && o.c[0] === q.c[0], `pool-${k}: ${q.id} differs from its topic's copy`); if (/^tf/.test(k)) ok(/^(True|False)$/.test(q.c[0]), `${q.id} is not true or false`); if (k === 'vis') ok(q.v || q.svg, `${q.id} has no picture`); if (k === 'aud') ok(q.clip, `${q.id} has no recording`); } }
const clips = new Set([...all.values()].filter((q) => q.clip).map((q) => q.clip)); for (const f of fs.readdirSync(path.join(APP, 'voice'))) ok(clips.has(f), `voice/${f} belongs to no question`);
for (const f of fs.readdirSync(path.join(APP, 'bank'))) ok(f === 'index.js' || files.includes(f.replace(/\.js$/, '')), `bank/${f} is on no list`);
/* nothing disappeared without a reason: what Bee had is here or is named in the report */
const R = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs/bank-report.json'), 'utf8')); ok(R.inBee === total + R.held.length, `Bee had ${R.inBee}; ${total} here and ${R.held.length} held back`); ok(R.held.every((h) => h.why && !all.has(h.id)), 'a held question is served, or has no reason');
done('bank');
