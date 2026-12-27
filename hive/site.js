/* two small helps; every page reads the same without them */
(function () {
  var o = document.querySelector('.opts'), y = document.getElementById('why'), c = document.getElementById('cover'), t = document.getElementById('tt');
  if (o) o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var ok = b.dataset.n === '56'; o.querySelectorAll('button').forEach(function (x) { x.className = x.dataset.n === '56' ? 'yes' : x === b ? 'no' : ''; }); y.textContent = (ok ? 'Yes, 56.' : 'It is 56.') + ' Five eights are 40, two more are 16, and 40 + 16 = 56. That works for the whole seven times table.'; });
  if (c && t) { c.hidden = false; var word = c.textContent; c.addEventListener('click', function () { var on = t.classList.toggle('covered'); c.setAttribute('aria-pressed', on); c.textContent = on ? 'Show them all' : word; t.querySelectorAll('b').forEach(function (b) { b.classList.remove('seen'); if (on) { b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Show the answer'); } else { b.removeAttribute('tabindex'); b.removeAttribute('role'); b.removeAttribute('aria-label'); } }); });
    var show = function (e) { var p = e.target.closest('p'); if (!p || !t.classList.contains('covered') || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); var b = p.querySelector('b'); b.classList.add('seen'); b.removeAttribute('aria-label'); }; t.addEventListener('click', show); t.addEventListener('keydown', show); }

  /* the long word: see a piece, hide it, type it; then all of it */
  var sp = document.getElementById('spell');
  if (sp) (function () {
    var P = sp.dataset.parts.split(','), M = sp.dataset.means.split('|'), W = P.join(''), $ = function (x) { return document.getElementById('sp-' + x); }, at = 0, hid = false, inp = $('in'), go = $('go');
    function bar() { $('bar').style.width = Math.min(at, P.length) / P.length * 100 + '%'; }
    function draw(say) { var all = at >= P.length; $('step').textContent = all ? 'The whole word, all 45 letters' : 'Piece ' + (at + 1) + ' of ' + P.length; $('show').className = 'show' + (all ? ' whole' : ''); $('show').textContent = hid ? '' : all ? P.join('·') : P[at]; $('mean').textContent = all ? 'Say each piece to yourself as you type.' : 'Means: ' + M[at]; $('label').textContent = all ? 'Type the whole word' : 'Type this piece'; inp.hidden = !hid; go.textContent = hid ? 'Check' : 'Hide it, I’m ready'; $('say').textContent = say || ''; bar(); if (hid) inp.focus(); else if (say !== undefined) go.focus(); }
    function off(a, b) { for (var i = 0; i < b.length; i++) if (a[i] !== b[i]) return i; return b.length; }
    $('form').addEventListener('submit', function (e) { e.preventDefault(); if (at > P.length) { at = 0; hid = false; inp.value = ''; draw(''); return; } if (!hid) { hid = true; inp.value = ''; draw(''); return; }
      var all = at === P.length, want = all ? W : P[at], got = inp.value.toLowerCase().replace(/[^a-z]/g, ''); if (!got) { inp.focus(); return; }
      if (got === want) { at++; hid = false; if (all) { $('step').textContent = 'Done'; $('show').textContent = W; $('mean').textContent = 'You spelled a 45-letter word from memory.'; $('say').textContent = 'Now go and ask a grown-up to try.'; inp.hidden = true; go.textContent = 'Go again'; bar(); go.focus(); } else draw(at === P.length ? 'Right. That is all seven. Look once more, then try the lot.' : 'Right. ' + P.slice(0, at).join('').length + ' letters done, ' + (45 - P.slice(0, at).join('').length) + ' to go.'); }
      else { var i = off(got, want); hid = false; draw(got.length > want.length && i === want.length ? 'Right up to there, then a few letters too many. Look again.' : i ? 'Right as far as “' + want.slice(0, i) + '”. The next letter is ' + want[i] + '. Look again.' : 'It starts with ' + want[0] + '. Look again.'); } });
    sp.hidden = false; draw();
  })();
  /* money left alone: the chart, with your own numbers */
  var gr = document.getElementById('grow');
  if (gr) (function () {
    var f = document.getElementById('gr-form'), g = function (x) { return document.getElementById('gr-' + x); }, bs = gr.querySelectorAll('.bars p'), m = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
    f.hidden = false; f.addEventListener('submit', function (e) { e.preventDefault(); });
    f.addEventListener('input', function () { var p = Math.max(0, Math.min(1e5, +g('p').value || 0)), a = Math.max(0, Math.min(1e4, +g('m').value || 0)), r = +g('r').value / 100, at = function (y) { var v = p; for (var i = 0; i < y; i++) v = v * (1 + r) + a * 12; return v; }, top = at(20) || 1; bs.forEach(function (b, i) { var v = at(i * 5); b.querySelector('i').style.width = v / top * 100 + '%'; b.querySelector('b').textContent = m(v); }); var put = p + a * 240; g('say').textContent = 'You put in ' + m(put) + '. After 20 years you have about ' + m(at(20)) + '. The other ' + m(at(20) - put) + ' is growth.'; });
  })();
})();
