/* ui.js — the small pieces every screen is made of, and the app's one state object. */
(function () {
  'use strict';
  var E = window.BT_E, X = window.BT_INDEX;
  var S = window.BT = { h: BT_STORE.load(), nav: 'today', arg: null, R: null, ui: {}, say: '' };
  var T = {}; X.themes.forEach(function (t) { T[t.id] = t; });
  var COLOR = { wild: '#8EDB4F', earth: '#86AEFF', works: '#FFB43D', past: '#FF9166', fun: '#FF8FC6', books: '#5FD6C4', lore: '#B9A0FF' };
  /* a game is one bright colour and one character, as in Bee. Hive Mind keeps its own: pink, and Brainiac. */
  var GAMES = {
    classic: { hub: 'hive', name: 'Classic', line: 'Ten questions, and a fact with every answer', color: '#FF8FC6', hero: 'brainiac' },
    squares: { hub: 'hive', name: 'Trivia Squares', line: 'Nine topics. Win three in a row', color: '#86AEFF', hero: 'robo' },
    clock: { hub: 'hive', name: 'Against the Clock', line: 'As many as you can in sixty seconds', color: '#FFC233', hero: 'volt' },
    climb: { hub: 'more', name: 'The Climb', line: 'Twelve rungs, each one harder', color: '#8EDB4F', hero: 'yeti' },
    night: { hub: 'more', name: 'Quiz Night', line: 'Two to four players, one device', color: '#FF8A8F', hero: 'capy' },
    tf: { hub: 'more', name: 'True or False', line: 'Swipe right for true, left for false', color: '#FF9F5A', hero: 'panda' },
    pics: { hub: 'more', name: 'Picture Round', line: 'Shadows, symbols and things to count', color: '#5FD6C4', hero: 'froggy' },
    ears: { hub: 'more', name: 'Riddles Aloud', line: 'Listen, then guess what it is', color: '#B9A0FF', hero: 'wordowl' }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(n, s) { return window.SB_ICON(n, { size: s || 24 }); }
  function act(a, arg) { return ' data-act="' + a + '"' + (arg == null ? '' : ' data-arg="' + esc(arg) + '"'); }
  function go(label, a, arg) { return '<button class="go"' + act(a, arg) + '>' + esc(label) + '</button>'; }
  function btn(label, a, arg, icon) { return '<button class="btn"' + act(a, arg) + '>' + (icon ? ic(icon, 20) : '') + '<span>' + esc(label) + '</span></button>'; }
  function face(id, cls) { return '<img class="face ' + (cls || '') + '" src="faces/' + esc(id) + '.webp" alt="" width="256" height="256">'; }
  function sticker(th) { return '<span class="stk" aria-hidden="true">' + (window.BT_TOPIC_ART[th] || '') + '</span>'; }
  function stars(n) { var s = ''; for (var i = 0; i < 3; i++) s += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return '<span class="stars" role="img" aria-label="' + n + ' of 3 stars">' + s + '</span>'; }
  function kid() { return S.h.kids.filter(function (k) { return k.id === S.h.cur; })[0] || null; }
  function today() { return E.dayOf(new Date()); }
  function topic(th) { return T[th] ? T[th].label : th; }
  function landColor(th) { return COLOR[E.topicLand[th].id]; }
  function save() { if (!BT_STORE.save(S.h)) S.ui.noSave = true; }
  function plural(n, one, many) { return n.toLocaleString('en-US') + ' ' + (n === 1 ? one : many || one + 's'); }
  function toast(t) { S.ui.toast = t; clearTimeout(S.ui.tt); S.ui.tt = setTimeout(function () { S.ui.toast = ''; var e = document.querySelector('.toast'); if (e) e.remove(); }, 3200); }

  /* sound: two short notes made in code; and the device's own voice for reading aloud */
  var ac;
  function note(f, at, len, vol) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(vol, ac.currentTime + at); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + len); o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + at); o.stop(ac.currentTime + at + len); }
  function sfx(k) { if (!S.h.prefs.sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    if (k === 'yes') { note(660, 0, 0.12, 0.14); note(880, 0.09, 0.2, 0.14); } else if (k === 'no') note(220, 0, 0.22, 0.1); else [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * 0.1, 0.25, 0.12); }); } catch (e) {} }
  var clip = null;
  function hush() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} if (clip) { clip.pause(); clip = null; } }
  function speak(t) { hush(); try { var u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().filter(function (x) { return x.lang === 'en-US'; })[0]; if (v) u.voice = v; u.lang = 'en-US'; u.rate = 0.95; speechSynthesis.speak(u); } catch (e) {} }
  /* a clip that fails fires twice (the element's error and play()'s promise): the device voice answers once */
  function play(file, text) { hush(); var done = false, back = function () { if (done || clip !== a) return; done = true; speak(text); }, a = clip = new Audio('voice/' + file); a.onerror = back; var p = a.play(); if (p && p.catch) p.catch(back); }

  Object.assign(S, { T: T, COLOR: COLOR, GAMES: GAMES, esc: esc, ic: ic, act: act, go: go, btn: btn, face: face, sticker: sticker, stars: stars, kid: kid, today: today, topic: topic, landColor: landColor, save: save, plural: plural, toast: toast, sfx: sfx, hush: hush, speak: speak, play: play });
})();
