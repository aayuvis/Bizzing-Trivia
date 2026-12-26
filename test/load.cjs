/* load.cjs — the shipped files, loaded in node exactly as the page loads them. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..', 'app'), read = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
const W = { location: { search: '' }, JSON, Math, Date, Promise }; W.window = W;
const mem = {}; W.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
W.crypto = require('crypto').webcrypto; const ctx = vm.createContext(W), run = (f) => vm.runInContext(read(f), ctx, { filename: f });
['bank/index.js', 'bank/niche.js', 'bank/visual.js', 'bank.js', 'engine.js', 'store.js', 'buzz.js'].forEach(run);
let n = 0; const bad = [];
function ok(v, msg) { n++; if (!v) bad.push(msg); }
function done(name) { if (bad.length) { console.error(`${name}: ${bad.length} of ${n} checks FAILED`); bad.slice(0, +process.env.SHOW || 25).forEach((b) => console.error('  ✗ ' + b)); process.exit(1); } console.log(`${name}: ${n.toLocaleString('en-US')} checks pass`); }
/* a fixed run of "random" numbers, so a failure can be repeated */
function seeded(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
module.exports = { APP, W, mem, read, run, ok, done, seeded };
