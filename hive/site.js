/* two small helps; every page reads the same without them */
(function () {
  var o = document.querySelector('.opts'), y = document.getElementById('why'), c = document.getElementById('cover'), t = document.getElementById('tt');
  if (o) o.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var ok = b.dataset.n === '56'; o.querySelectorAll('button').forEach(function (x) { x.className = x.dataset.n === '56' ? 'yes' : x === b ? 'no' : ''; }); y.textContent = (ok ? 'Yes, 56.' : 'It is 56.') + ' Five eights are 40, two more are 16, and 40 + 16 = 56. That works for the whole seven times table.'; });
  if (c && t) { c.hidden = false; var word = c.textContent; c.addEventListener('click', function () { var on = t.classList.toggle('covered'); c.setAttribute('aria-pressed', on); c.textContent = on ? 'Show them all' : word; t.querySelectorAll('b').forEach(function (b) { b.classList.remove('seen'); if (on) { b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Show the answer'); } else { b.removeAttribute('tabindex'); b.removeAttribute('role'); b.removeAttribute('aria-label'); } }); });
    var show = function (e) { var p = e.target.closest('p'); if (!p || !t.classList.contains('covered') || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); var b = p.querySelector('b'); b.classList.add('seen'); b.removeAttribute('aria-label'); }; t.addEventListener('click', show); t.addEventListener('keydown', show); }

  /* the front door: whoever you tap brings their world and asks one thing */
  var mt = document.getElementById('meet'); if (mt) (function () {
    var near = mt.querySelector('.scene img'), far = document.createElement('img'), base = near.src.replace(/hive-morning\.webp.*$/, '');
    far.className = 'far'; far.alt = '';
    function open(id) { var q = document.getElementById('ask-' + id); mt.querySelectorAll('.ask').forEach(function (x) { x.hidden = x !== q; }); mt.classList.add('on'); if (!far.parentNode) near.after(far); far.src = base + 'w-' + id + '.webp'; mt.querySelectorAll('.crew a').forEach(function (a) { a.dataset.app === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); if (scrollY > 40) scrollTo(0, 0); q.querySelector('h2').focus({ preventScroll: true }); }
    mt.addEventListener('click', function (e) { var a = e.target.closest('.crew a'), b = e.target.closest('.ans button'); if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); return open(a.dataset.app); } if (!b) return;
      var q = b.closest('.ask'), n = +q.dataset.n, i = +b.dataset.i, w = q.querySelector('.why'); q.querySelectorAll('.ans button').forEach(function (x, k) { x.disabled = true; x.className = k === n ? 'yes' : k === i ? 'no' : ''; }); if (i === n) q.classList.add('won'); w.hidden = false; w.querySelector('p').insertAdjacentHTML('afterbegin', i === n ? 'Yes! ' : 'Not quite. '); mt.querySelector('.crew [aria-current]').parentNode.classList.add('met'); w.querySelector('a').focus({ preventScroll: true }); });
  })();

  /* the day: the scene holds still, and the hour you are reading sets the sky and the screen */
  var dy = document.getElementById('day'); if (dy && 'IntersectionObserver' in window) (function () {
    var li = [].slice.call(dy.querySelectorAll('.hours li')), set = function (x) { var i = x.dataset.i; dy.dataset.sky = x.dataset.sky; dy.querySelectorAll('[data-i]').forEach(function (e) { e.classList.toggle('now', e.dataset.i === i); }); dy.querySelectorAll('.sky').forEach(function (e) { e.classList.toggle('now', e.dataset.s === x.dataset.sky); }); };
    dy.classList.add('live'); set(li[0]); var io = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) set(e.target); }); }, { rootMargin: '-50% 0px -50% 0px' }); li.forEach(function (x) { io.observe(x); });
  })();
  /* what makes each one different: eight tabs, by tap or by arrow keys */
  var pk = document.querySelector('.pick'); if (pk) (function () { var tb = [].slice.call(pk.children), dp = document.querySelectorAll('.diff .dif'), show = function (n, f) { tb.forEach(function (b, i) { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1; dp[i].hidden = i !== n; }); if (f) tb[n].focus({ preventScroll: true }); var b = tb[n]; pk.scrollLeft = b.offsetLeft - (pk.clientWidth - b.offsetWidth) / 2; };
    dp.forEach(function (x) { x.setAttribute('role', 'tabpanel'); }); pk.hidden = false; show(1); pk.scrollLeft = 0; pk.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(tb.indexOf(b)); });
    pk.addEventListener('keydown', function (e) { var n = tb.indexOf(document.activeElement), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && n >= 0) { e.preventDefault(); show((n + d + tb.length) % tb.length, true); } }); })();

  /* competitions: what has closed since the page was made is left out, then your state, its neighbours and the ones for everyone */
  var lis = [].slice.call(document.querySelectorAll('.comps li')), now = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5); lis = lis.filter(function (x) { var gone = x.dataset.last && +x.dataset.last < now; if (gone) x.remove(); return !gone; });
  var nr = document.getElementById('near'); if (nr && window.HiveContests) (function () {
    var H = window.HiveContests, box = document.querySelector('.pickst'), sub = '', all = false, more = document.createElement('button'), say = document.getElementById('near-say'), keep = lis.slice(); box.hidden = false;
    more.className = 'btn'; more.type = 'button'; more.id = 'more'; keep[0] && keep[0].parentNode.after(more); more.addEventListener('click', function () { all = true; draw(); });
    function draw() { var st = nr.value, by = H.B[st] || [], n = [0, 0], seen = 0, rank = function (x) { return !st ? 0 : x.dataset.st === st ? 0 : !x.dataset.st ? 1 : by.indexOf(x.dataset.st) >= 0 ? 2 : 3; };
      keep.slice().sort(function (a, b) { return rank(a) - rank(b) || keep.indexOf(a) - keep.indexOf(b); }).forEach(function (x) { var r = rank(x), on = r < 3 && (!sub || x.dataset.k === sub); x.hidden = !on || (!all && ++seen > 12); if (on) n[r === 0 && st ? 0 : 1]++; x.parentNode.appendChild(x); });
      say.textContent = st ? (n[0] ? n[0] + ' in ' + H.S[st] : 'None listed in ' + H.S[st] + ' yet') + ', and ' + n[1] + ' next door, online or in every state.' : ''; more.hidden = all || seen <= 12; more.textContent = 'Show all ' + seen; }
    nr.addEventListener('change', draw); box.addEventListener('click', function (e) { var b = e.target.closest('[data-sub]'); if (!b) return; sub = b.dataset.sub; box.querySelectorAll('[data-sub]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); }); draw();
  })();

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
