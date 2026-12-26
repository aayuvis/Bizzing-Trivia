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
/* a niche topic is the same questions again, under the topic they came from, and every one is about it */
const word = (re, q) => new RegExp(`(^|[^\\p{L}])(${re})(?![\\p{L}])`, 'iu').test(q.q + ' | ' + q.c[0]);
for (const t of X.niche) { const l = B.get(t.id + '-1'); ok(l.length === t.n && t.n >= 30 && t.n <= 50, `${t.id}: ${l.length}, the index says ${t.n}`); ok(t.in.every((x) => X.themes.some((y) => y.id === x)), `${t.id}: a home that is not a topic`);
  for (const q of l) { const o = all.get(q.id); ok(o && o.s === q.s && o.q === q.q && o.f === q.f && o.c.join() === q.c.join(), `${t.id}: ${q.id} differs from its topic's copy`); ok(word(t.re, q), `${t.id}: ${q.id} is about something else`); } }
/* picture topics: a picture that is there, four different choices, no answer in the question, no two near-identical flags together */
const TW = ['TD RO', 'ID MC', 'NL LU', 'ID PL', 'MC PL', 'AU NZ', 'IE CI', 'SN ML'].map((x) => x.toLowerCase().split(' ')), vids = new Set(), used = new Set(), ccOf = {}; for (const t of X.visual) if (t.see === 'flag') for (const q of B.get(t.id + '-1')) ccOf[q.c[0]] = q.id.slice(3);
ok(Object.keys(ccOf).length === 195, `${Object.keys(ccOf).length} flags`);
for (const t of X.visual) { const l = B.get(t.id + '-1'); ok(l.length === t.n && t.n >= 14, `${t.id}: ${l.length}, the index says ${t.n}`);
  for (const q of l) { ok(!all.has(q.id) && !vids.has(q.id), `${q.id} is there twice`); vids.add(q.id); ok(q.c.length === 4 && new Set(q.c.map(nude)).size === 4 && q.c.every((x) => x && x.trim()), `${q.id}: choices ${q.c.join(' | ')}`); ok(q.f && !/undefined|\[object/.test(q.f + q.q), `${q.id}: its fact`); ok(!` ${flat(q.q)} `.includes(` ${nude(q.c[0])} `), `${q.id} prints its answer: ${q.q}`); ok(!BAD.test([q.q, q.f, ...q.c].join(' ')), `${q.id}: not for children`);
    if (t.see === 'text') ok(!q.img, `${q.id} is words only`); else { ok(q.img && fs.existsSync(path.join(APP, q.img)), `${q.id}: no picture`); used.add(q.img); const b = q.img && fs.existsSync(path.join(APP, q.img)) ? fs.statSync(path.join(APP, q.img)).size : 0; ok(b < 260e3, `${q.img} is ${b} bytes`); }
    if (/^(flag|shape)$/.test(t.see) && fs.existsSync(path.join(APP, q.img))) { const svg = fs.readFileSync(path.join(APP, q.img), 'utf8'); ok(/^<svg[^>]+xmlns/.test(svg) && !/<script|\son\w+=|https?:\/\/(?!www\.w3\.org)|aria-label|<title/i.test(svg), `${q.img}: more than a drawing, or it names itself`); }
    if (t.see === 'flag') { const cc = q.c.map((c) => ccOf[c]); ok(cc.every(Boolean), `${q.id}: a choice that is not one of the 195`); for (const [a, b] of TW) ok(!(cc.includes(a) && cc.includes(b)), `${q.id}: ${a} and ${b} look alike`); } } }
for (const d of ['flags', 'shapes', 'places', 'beasts', 'eras', 'tales', 'greats', 'india']) for (const f of fs.readdirSync(path.join(APP, 'pics', d))) ok(used.has(`pics/${d}/${f}`), `pics/${d}/${f} belongs to no question`);
/* the Buzz: ten questions a month, each answered in that month's own stories, each story with its sources */
for (const b of W.BT_BUZZ) { const l = B.get(b.shard), t = flat(b.stories.map((s) => [s.head, s.text, s.wow].join(' ')).join(' ')); ok(l && l.length === 10, `${b.id}: ten questions`); ok(b.stories.length >= 6 && b.stories.every((s) => s.from.split(',').length >= 2 && s.on && s.text && s.wow && fs.existsSync(path.join(APP, 'pics/plates', s.art + '.webp'))), `${b.id}: a story with fewer than two sources`);
  for (const q of l) { ok(q.c.length === 4 && new Set(q.c.map(nude)).size === 4 && q.f, `${q.id}: choices`); const a = flat(q.c[0]).split(' ').filter((w) => w.length > 3 || /\d/.test(w)); ok(a.some((w) => t.includes(w.replace(/s$/, ''))), `${q.id}: "${q.c[0]}" is not in the month's stories`); ok(!` ${flat(q.q)} `.includes(` ${nude(q.c[0])} `), `${q.id} prints its answer`); } }
/* the fact check of 26 Dec 2026: sayings nobody can trace are never handed to a person flatly, and records that have fallen stay fallen */
const LOOSE = [/everyone else is already taken/i, /language which the deaf can hear/i, /secret of getting ahead/i, /only friends you haven't yet met/i, /smallest act of kindness/i, /grow sharper'/i, /never quit and quitters/i, /confidently in the direction of your dreams/i, /try ignorance/i, /dressed in overalls/i, /most room in your heart/i, /pessimist sees difficulty/i, /stranger than we can think/i, /patience is bitter/i, /find it within himself/i];
/* what the full read of December 2026 put right, and must not come back: scraps of code, meanings cut off at a name, popular myths */
for (const q of all.values()) { const t = [q.q, q.f || '', ...q.c].join(' | ');
  ok(!/global\.window|word wizardry/i.test(t), `${q.id}: a scrap that is not a sentence: ${t}`);
  if (/^w/.test(q.id)) ok(!q.c.some((c) => /^(hymn|temple|mountain|city|seat|day|daughter|women|surname|the art|the mountain|grove|mineral|title) (to|of|of the|near|from)$/i.test(c.trim())), `${q.id}: a meaning is cut off: ${q.c.join(' / ')}`);
  ok(!/100 lightning bolts|heart[^|]*(size of a small car|car-sized|as big as a small car)|painted it lying on his back|grit[^|]*pearl|soldiers received a salt/i.test(t), `${q.id}: a myth is back: ${t}`); }
for (const re of LOOSE) { const l = [...all.values()].filter((q) => re.test(q.q)); ok(l.length > 0, `${re} is asked nowhere: take it off this list`); for (const q of l) ok(/credit|attributed/i.test(q.q), `${q.id} gives a doubtful saying to someone as a fact: ${q.q}`); }
for (const q of all.values()) { const t = `${q.q} ${q.c[0]} ${q.f || ''}`; ok(!/still the tallest rocket|more goals than anyone in hockey|farther from Earth than any humans before or since|Nobel Prize returned|longest undersea section of any/i.test(t), `${q.id} is out of date or wrong: ${t}`); }
const clips = new Set([...all.values()].filter((q) => q.clip).map((q) => q.clip)); for (const f of fs.readdirSync(path.join(APP, 'voice'))) ok(clips.has(f), `voice/${f} belongs to no question`);
for (const f of fs.readdirSync(path.join(APP, 'bank'))) ok(/^(index|niche|visual)\.js$/.test(f) || files.includes(f.replace(/\.js$/, '')), `bank/${f} is on no list`);
/* nothing disappeared without a reason: what Bee had is here or is named in the report */
const R = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs/bank-report.json'), 'utf8')); ok(R.inBee === total + R.held.length, `Bee had ${R.inBee}; ${total} here and ${R.held.length} held back`); ok(R.held.every((h) => h.why && !all.has(h.id)), 'a held question is served, or has no reason');
done('bank');
