#!/usr/bin/env node
/* migrate-bank.cjs — brings Bizzing Bee's trivia here, question by question.

     node tools/migrate-bank.cjs

   Reads the SERVED bank from from-bee/ (trivia-data.js, trivia-q1..q5.js, trivia-words.js, kid-safe.js,
   trivia-icons.js), never trivia-all.json: the served files carry the owner's deletions and corrected credits, the
   master does not. Writes:
     app/bank/index.js            themes, counts per level
     app/bank/<theme>-<level>.js  the questions; one file is what one stop needs (~10–40 KB gzipped)
     app/bank/pool-*.js           the true/false, picture and listening questions, gathered for the games
     app/topic-icons.js           Bee's topic stickers
     docs/bank-report.json        every question held back or reworded, by id, with the reason
   Ids are Bee's own, so a question can be traced back. c[0] is ALWAYS the right answer; the app shuffles.
   Nothing here writes a fact. The text changes are the few in fix() and the ones the fact check made (fact-fixes.cjs). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), BEE = path.join(ROOT, 'from-bee/spellbound-app');
const sha = /commit `([0-9a-f]{40})`/.exec(fs.readFileSync(path.join(ROOT, 'from-bee/README.md'), 'utf8'))[1];
const read = (f) => fs.readFileSync(path.join(BEE, f), 'utf8');

/* ---- load Bee's files the way its page does */
const W = {}; W.window = W; const ctx = vm.createContext(W);
vm.runInContext(read('trivia-data.js'), ctx);
const Q = []; W.SB_TRIVIA._add = (lv, a) => Q.push(...a);
for (let i = 1; i <= 5; i++) vm.runInContext(read(`trivia-q${i}.js`), ctx);
vm.runInContext(read('trivia-words.js'), ctx); Q.push(...W.SB_TRIVIA.questions);
vm.runInContext(read('kid-safe.js'), ctx); vm.runInContext(read('trivia-icons.js'), ctx);
const themes = W.SB_TRIVIA.themes, SAFE = W.SB_KID_SAFE;
const total = Q.length;

/* ---- helpers */
const norm = (s) => String(s).toLowerCase().replace(/−|(?<!\w)-(?=\d)/g, 'minus ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const bare = (s) => norm(s).replace(/^(a|an|the) /, '');
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const same = (a, b) => { const f = (x) => String(NUM[bare(x)] || bare(x)); return f(a) === f(b); };
const has = (text, x) => (' ' + norm(text) + ' ').includes(' ' + x + ' ');
const WORDY = new Set(['wmeaning', 'wroots', 'wbreak', 'wstories', 'words', 'eponyms']);

/* ---- what is held back, and why. Bee's own kid-safe list, with the innocent senses spared. */
const SPARE = /\bdumbo\b|looney tunes|imaginary invalid|le malade|hunchback of notre|rio negro|maggot|dopey|de beers|assassinate painting|murders? (of|in) (the rue|crows|the orient)|crux|nutters' dance|root beer|ginger beer|naked eye|invalid/i;
const wordRe = Object.entries(SAFE.words).map(([k, l]) => [k, new RegExp('\\b(' + l.join('|') + ')\\b', 'i')]);
const youngRe = new RegExp('\\b(' + SAFE.young.words.join('|') + '|wine|vape|naked)\\b', 'i');
const defRe = SAFE.defs.map((d) => new RegExp(d, 'i'));
const EXTRA = /\b(nazis?|nazism|hitler|gestapo|rape[ds]?|rapist|sex|incest|penis|vagina|testic\w+|hang(ed|ing) himself|hanged herself|transgender|homosexual\w*|lesbian|bisexual|lynch\w*)\b/i;
function unsafe(x) {
  const t = [x.q, x.say, x.f, ...x.c].filter(Boolean).join(' | ').replace(new RegExp(SPARE, 'gi'), ' ');
  if (/group of crows/i.test(x.q)) return '';
  for (const [k, re] of wordRe) if (re.test(t)) return `${k}: ${re.exec(t)[0]}`;
  if (EXTRA.test(t)) return `not for children: ${EXTRA.exec(t)[0]}`;
  if (x.lv <= 2 && youngRe.test(t)) return `too old for level ${x.lv}: ${youngRe.exec(t)[0]}`;
  for (const re of defRe) if (re.test(t)) return `kid-safe: ${re.exec(t)[0]}`;
  return '';
}
/* the answer stands in the question, and no other choice does (a "which is bigger, a or b" names both) */
function leaks(x) { if (x.c.length < 3) return false; const a = bare(x.c[0]); return a.length > 2 && has(x.q, a) && !x.c.slice(1).some((c) => has(x.q, bare(c))); }

/* ---- small text repairs, each one mechanical */
const cap = (s) => s.replace(/^\p{Ll}/u, (m) => m.toUpperCase());
const reworded = [], A = require('./fact-fixes.cjs'), A2 = require('./fact-fixes-2.json');
/* the first check's changes, then the full read's; the full read wins where both speak */
const PUT = { ...A.PUT }, DROP = { ...A.DROP, ...A2.DROP };
for (const [id, p] of Object.entries(A2.PUT)) PUT[id] = { ...PUT[id], ...p };
/* a meaning Bee's list cut off at a name ("hymn to Apollo" became "hymn to"), whole again wherever it is a choice */
const CLIPPED = { 'hymn to': 'hymn to Apollo', 'the mountain of': 'a holy mountain', 'city of': 'city of the gods', 'mineral from': 'mineral from Magnesia', 'temple of': 'temple of Jupiter', 'day of': 'day of the war god', 'seat of the': 'seat of the Muses', 'grove near': 'grove near Athens', 'to make one': "to make one's own", 'a flower sacred to': 'a flower sacred to Apollo', 'women of': 'women of a Greek town', 'title of': 'title of an emperor', 'daughter of': 'daughter of a sea god', 'surname of': 'surname of a mathematician', 'cloak of': 'cloak of wool', 'the art of the': 'the art of the Magi', 'title of a popular': 'title of a popular poem', 'from lin': 'flax' };
/* a fact that is simply wrong, put right: elephants are not the only animals that cannot jump */
const FACTS = { t2458: "An elephant's trunk has no bones in it at all." };
function fix(x) {
  const y = { ...x, c: x.c.map((c) => String(c).trim()) }, why = [];
  if (PUT[y.id]) { Object.assign(y, PUT[y.id]); why.push('fact check'); }
  if (/^w/.test(y.id) && y.c.some((c) => CLIPPED[c])) { y.c = y.c.map((c) => CLIPPED[c] || c); why.push('a meaning cut off'); }
  if (FACTS[y.id]) { y.f = FACTS[y.id]; why.push('a wrong fact'); }
  if (/Bizzy's riddle/.test(y.q)) { y.q = y.q.replace(/Bizzy's riddle/, 'the riddle'); why.push('host'); }
  if (y.f && /[^.!?…”"')] Put the pieces together/.test(y.f)) { y.f = y.f.replace(/([^.!?…”"')]) Put the pieces together/, '$1. Put the pieces together'); why.push('full stop'); }
  else if (y.f && /[)] Put the pieces together/.test(y.f)) { y.f = y.f.replace(/[)] Put the pieces together/, '). Put the pieces together'); why.push('full stop'); }
  /* a choice that is dressed differently gives itself away: one capital among small letters, one full stop among none */
  if (y.th !== 'code' && y.c.length > 2) {
    const up = y.c.filter((c) => /^\p{Lu}/u.test(c)).length, lo = y.c.filter((c) => /^\p{Ll}/u.test(c)).length;
    if (up && lo) { y.c = y.c.map(cap); why.push('capitals'); }
    const st = y.c.filter((c) => /[^.]\.$/.test(c)).length;
    if (st && st < y.c.length && !y.c.some((c) => /\b(\w\.\w|Dr|Mr|Mrs|St|Jr|Sr|Inc|Co|etc)\.$/.test(c))) { y.c = y.c.map((c) => c.replace(/([^.])\.$/, '$1')); why.push('full stops'); }
  }
  if (why.length) reworded.push([x.id, why.join(', ')]);
  return y;
}

/* ---- sort them */
for (const id of [...Object.keys(PUT), ...Object.keys(DROP)]) if (!Q.some((x) => x.id === id)) throw new Error('the fact fixes name ' + id + ', which is not in the bank');
const held = [], keep = [], seen = new Map();
const hold = (x, why) => held.push({ id: x.id, topic: x.th, level: x.lv, why, q: x.q, a: x.c[0] });
for (const raw of Q) {
  const x = fix(raw), bad = unsafe(x);
  if (bad) { hold(x, bad); continue; }
  if (DROP[x.id]) { hold(x, 'fact check: ' + DROP[x.id]); continue; }
  if (leaks(x)) { hold(x, 'the question prints its answer'); continue; }
  if (new Set(x.c.map(norm)).size < x.c.length) { hold(x, 'two choices are the same'); continue; }
  if (WORDY.has(x.th) && x.c.some((c) => /…$|\.\.\.$/.test(c))) { hold(x, 'a choice is cut off'); continue; }
  if (/^There (was|were) an? [^.]*\b(scientists|doctors|brothers|physicians|botanists|surgeons|neurologists)\./.test(x.q)) { hold(x, 'broken grammar'); continue; }
  const k = norm(x.q) + '|' + (x.v || '') + (x.svg || '') + norm(x.say || ''), twin = (seen.get(k) || []).find((o) => same(o.c[0], x.c[0]));
  if (twin) { hold(x, `the same question as ${twin.id}`); continue; }
  seen.set(k, [...(seen.get(k) || []), x]); keep.push(x);
}

/* ---- the order inside a file: mixed by id so a stop is not ten neighbours from one writing session, and no two
   questions in the same ten share an answer (the first would give the second away) */
const mix = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
function order(list) {
  const pool = list.slice().sort((a, b) => mix(a.id) - mix(b.id) || (a.id < b.id ? -1 : 1)), out = [];
  while (pool.length) {
    const ten = out.slice(out.length - (out.length % 10));
    const clash = (x) => x.c.length > 2 && ten.some((o) => o.c.length > 2 && (same(o.c[0], x.c[0]) || (bare(x.c[0]).length > 3 && has(o.q + ' ' + (o.f || ''), bare(x.c[0])))));
    let i = pool.findIndex((x) => !clash(x)); if (i < 0) i = 0;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
const pack = (x, shard) => { const o = { id: x.id, q: x.q, c: x.c }; if (x.f) o.f = x.f; for (const k of ['v', 'sil', 'svg', 'say', 'clip']) if (x[k]) o[k] = x[k]; if (o.say && !o.clip && x.ty !== 'aud') delete o.say; if (shard) o.s = `${x.th}-${x.lv}`; return o; };
const OUT = path.join(ROOT, 'app/bank'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const write = (name, list, shard) => fs.writeFileSync(path.join(OUT, name + '.js'), `BT_BANK.add(${JSON.stringify(name)},[\n${list.map((x) => JSON.stringify(pack(x, shard))).join(',\n')}\n]);\n`);
const rev = require('crypto').createHash('sha256').update(JSON.stringify(keep)).digest('hex').slice(0, 10);   /* names the saved copy on a device */
const n = {};
for (const t of themes) { n[t.id] = []; for (let lv = 1; lv <= 5; lv++) { const l = order(keep.filter((x) => x.th === t.id && x.lv === lv)); n[t.id].push(l.length); write(`${t.id}-${lv}`, l); } }
const pools = {};
for (let lv = 1; lv <= 5; lv++) { const l = order(keep.filter((x) => x.ty === 'tf' && x.lv === lv)); pools[`tf-${lv}`] = l.length; write(`pool-tf-${lv}`, l, true); }
for (const k of ['vis', 'aud']) { const l = keep.filter((x) => x.ty === k); pools[k] = l.length; write(`pool-${k}`, l, true); }
fs.writeFileSync(path.join(OUT, 'index.js'), `/* made by tools/migrate-bank.cjs from Bizzing Bee ${sha.slice(0, 9)}; do not edit */\nwindow.BT_INDEX=${JSON.stringify({ from: sha.slice(0, 9), rev, total: keep.length, themes: themes.map((t) => ({ id: t.id, label: t.label, n: n[t.id] })), pools })};\n`);
fs.writeFileSync(path.join(ROOT, 'app/topic-icons.js'), `/* Bizzing Bee's topic stickers (trivia-icons.js), copied by tools/migrate-bank.cjs */\nwindow.BT_TOPIC_ART=${JSON.stringify(W.SB_TT_ICON_ART)};\n`);

/* ---- the riddles' recordings */
const VO = path.join(ROOT, 'app/voice'); fs.rmSync(VO, { recursive: true, force: true }); fs.mkdirSync(VO, { recursive: true });
const clips = keep.filter((x) => x.clip).map((x) => x.clip);
for (const c of clips) fs.copyFileSync(path.join(BEE, 'voice', c), path.join(VO, c));

const by = {}; for (const h of held) { const k = h.why.replace(/ as .*| for level.*|:.*/, ''); by[k] = (by[k] || 0) + 1; }
fs.writeFileSync(path.join(ROOT, 'docs/bank-report.json'), JSON.stringify({ bee: sha, inBee: total, here: keep.length, heldBack: held.length, heldBy: by, held, reworded }, null, 1) + '\n');
/* the loader wants both lists: niche.cjs fills the first now, tools/visual.mjs the second (run it next) */
for (const k of ['niche', 'visual']) fs.writeFileSync(path.join(OUT, k + '.js'), `window.BT_INDEX.${k}=[];\n`);
require('./niche.cjs');
console.log({ bee: sha.slice(0, 9), inBee: total, here: keep.length, heldBack: held.length, by, reworded: reworded.length, clips: clips.length, pools });
