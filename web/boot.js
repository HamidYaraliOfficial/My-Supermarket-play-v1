/* My Supermarket boot loader. Plain ES5 on purpose: it must run on very old WebViews,
   add missing APIs, load game.js and show a readable diagnostics page when anything fails. */
(function () {
  'use strict';
  var errors = [];
  var VERSION = '__VERSION__';
  function note(m) { try { errors.push(String(m)); if (errors.length > 12) errors.shift(); } catch (e) { /* ignore */ } }
  window.__bootNote = note;
  window.__errors = errors;

  /* ---------- polyfills (only what the bundle and three.js may touch) ---------- */
  function def(obj, name, fn) { if (!obj[name]) { try { Object.defineProperty(obj, name, { value: fn, writable: true, configurable: true }); } catch (e) { obj[name] = fn; } } }
  def(Array.prototype, 'includes', function (x, i) { return this.indexOf(x, i) >= 0; });
  def(Array.prototype, 'flat', function (d) { d = d === undefined ? 1 : d; var out = []; (function f(a, k) { for (var i = 0; i < a.length; i++) { if (Array.isArray(a[i]) && k > 0) f(a[i], k - 1); else out.push(a[i]); } })(this, d); return out; });
  def(Array.prototype, 'flatMap', function (fn, t) { return Array.prototype.map.call(this, fn, t).flat(1); });
  def(Array.prototype, 'at', function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; });
  def(Array.prototype, 'fill', function (v, s, e) { var n = this.length; s = s || 0; e = e === undefined ? n : e; for (var i = s; i < e; i++) this[i] = v; return this; });
  def(Object, 'entries', function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); });
  def(Object, 'values', function (o) { return Object.keys(o).map(function (k) { return o[k]; }); });
  def(Object, 'fromEntries', function (it) { var o = {}; var a = Array.from(it); for (var i = 0; i < a.length; i++) o[a[i][0]] = a[i][1]; return o; });
  def(String.prototype, 'padStart', function (n, p) { var s = String(this); p = p === undefined ? ' ' : String(p); while (s.length < n) s = p + s; return s.length > n ? s.slice(s.length - n) : s; });
  def(String.prototype, 'padEnd', function (n, p) { var s = String(this); p = p === undefined ? ' ' : String(p); while (s.length < n) s += p; return s.slice(0, Math.max(n, String(this).length)); });
  def(String.prototype, 'replaceAll', function (a, b) { return typeof a === 'string' ? this.split(a).join(b) : this.replace(a, b); });
  def(String.prototype, 'trimStart', function () { return this.replace(/^\s+/, ''); });
  def(String.prototype, 'trimEnd', function () { return this.replace(/\s+$/, ''); });
  def(Math, 'trunc', function (x) { return x < 0 ? Math.ceil(x) : Math.floor(x); });
  def(Math, 'sign', function (x) { return x > 0 ? 1 : x < 0 ? -1 : 0; });
  def(Number, 'isFinite', function (x) { return typeof x === 'number' && isFinite(x); });
  def(Number, 'isInteger', function (x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; });
  if (typeof Promise !== 'undefined' && !Promise.prototype.finally) {
    Promise.prototype['finally'] = function (f) { var P = this.constructor; return this.then(function (v) { return P.resolve(f()).then(function () { return v; }); }, function (e) { return P.resolve(f()).then(function () { throw e; }); }); };
  }
  if (typeof Element !== 'undefined') {
    def(Element.prototype, 'closest', function (s) { var e = this; while (e && e.nodeType === 1) { if ((e.matches || e.webkitMatchesSelector || e.msMatchesSelector).call(e, s)) return e; e = e.parentElement; } return null; });
    def(Element.prototype, 'matches', Element.prototype.webkitMatchesSelector || Element.prototype.msMatchesSelector);
    def(Element.prototype, 'remove', function () { if (this.parentNode) this.parentNode.removeChild(this); });
  }
  if (!window.requestAnimationFrame) window.requestAnimationFrame = function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  if (!window.performance) window.performance = {};
  if (!window.performance.now) window.performance.now = function () { return Date.now(); };

  /* ---------- diagnostics page ---------- */
  function webglInfo() {
    try { var c = document.createElement('canvas'); var g = c.getContext('webgl2'); if (g) return 'WebGL2 OK'; g = c.getContext('webgl') || c.getContext('experimental-webgl'); return g ? 'WebGL1 only (WebGL2 missing)' : 'NO WebGL'; } catch (e) { return 'WebGL check failed'; }
  }
  function showDiag(title, extra) {
    if (document.getElementById('diag')) { var p0 = document.getElementById('diag-errs'); if (p0) p0.textContent = errors.join('\n') + (extra ? '\n' + extra : ''); return; }
    var l = document.getElementById('loading'); if (l) l.style.display = 'none';
    var d = document.createElement('div'); d.id = 'diag';
    var ua = navigator.userAgent || '';
    d.innerHTML = '<h2 style="margin-top:0">My Supermarket — ' + title + '</h2>' +
      '<p>The game could not start on this device. Please send this screen to the developer (Hamid &amp; Hamed Yarali).<br>' +
      '<span dir="rtl">بازی روی این دستگاه اجرا نشد. لطفاً این صفحه را برای سازنده بفرستید.</span></p>' +
      '<p><b>Version:</b> ' + VERSION + '<br><b>WebGL:</b> ' + webglInfo() + '<br><b>UA:</b> ' + ua.replace(/</g, '&lt;') + '</p>' +
      '<p><b>Errors:</b></p><pre id="diag-errs"></pre>' +
      '<button id="diag-retry" style="padding:10px 18px;font-size:16px">Retry / تلاش دوباره</button>';
    document.body.appendChild(d);
    document.getElementById('diag-errs').textContent = errors.join('\n') + (extra ? '\n' + extra : '');
    document.getElementById('diag-retry').onclick = function () { location.reload(); };
  }
  window.__bootFail = function (e) {
    note(e && e.stack ? e.stack : e);
    if (!window.__booted) showDiag('failed to start');
  };
  window.__bootDone = function () { var l = document.getElementById('loading'); if (l) { l.style.display = 'none'; } };

  window.addEventListener('error', function (e) {
    note((e.message || 'error') + (e.filename ? ' @' + String(e.filename).split('/').pop() + ':' + e.lineno + ':' + e.colno : ''));
    if (!window.__booted) showDiag('script error');
  });
  window.addEventListener('unhandledrejection', function (e) { note('promise: ' + (e && e.reason && (e.reason.stack || e.reason))); });

  /* ---------- load the game bundle ---------- */
  var s = document.createElement('script');
  s.src = 'game.js?v=' + VERSION;
  s.onerror = function () { note('Could not load game.js'); showDiag('missing game file'); };
  document.body.appendChild(s);
  setTimeout(function () { if (!window.__booted) showDiag('start timeout', 'The game did not finish starting within 12 seconds.'); }, 12000);
})();
