/* Light / dark mode.
   - Dark mode inverts the page (html filter), so it works on every page without touching the
     site's compiled CSS. The inversion is a plain one, which can be undone exactly: photos,
     project images, videos and embeds are inverted back and keep their real colours.
   - A plain inversion would also swap interface colours (blue-greys would turn cream, orange
     would turn blue), so while dark mode is on, those colours are rewritten in the style rules
     ("retint" below). Black, white and plain grey need no change.
   - The menu switch displays the current mode and both icons.
   - The choice is remembered (localStorage "hb-theme"). Default is light.
   Loaded synchronously from <head> so the saved theme is applied before the first paint. */
(function () {
  var KEY = 'hb-theme';
  var root = document.documentElement;

  var CSS = '' +
    /* ---- dark theme ---- */
    'html[data-theme="dark"]{filter:invert(1) contrast(.88);background:#ffffff}' +
    'html[data-theme="dark"] body{background:transparent}' +   /* so the page grid behind it (site-grid.js) still shows */
    /* put real-colour media back: photos, project art, videos, embeds. This exactly undoes the page filter above.
       (.svg pictures are the one-colour logos, which should invert; coloured ones set their own rule) */
    'html[data-theme="dark"] img:not([src$=".svg"]),' +
    'html[data-theme="dark"] video,html[data-theme="dark"] iframe{filter:invert(1) contrast(1.13636)!important}' +
    /* the 3D drawings invert like the rest of the page, with their hues turned back */
    'html[data-theme="dark"] canvas{filter:hue-rotate(180deg)}' +
    'html[data-theme="dark"] #camera-3d{filter:none}' +   /* sets its own dark colours (camera-3d.js) */
    'html.theme-anim,html.theme-anim body{transition:filter .45s ease,background-color .45s ease}' +
    'html.theme-anim img,html.theme-anim iframe{transition:filter .45s ease}' +
    /* ---- controls ---- */
    '.tm-btn{display:none}' +
    '.hn-theme-slot .tm-btn{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;max-width:156px;min-height:44px;padding:0;border:0;background:transparent;color:#181818;font:500 clamp(12px,3.4vw,14px)/1.3 DMSans,sans-serif;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.tm-track{position:relative;display:grid;grid-template-columns:1fr 1fr;flex:none;width:min(66px,44%);height:34px;border:1px solid #a2a2a2;background:#fff}' +
    '.tm-track svg{width:17px;height:17px;place-self:center;position:relative;color:#666;transition:color .2s}' +
    '.tm-knob{position:absolute;inset:0 50% 0 0;background:#181818;transition:transform .24s cubic-bezier(.22,.8,.2,1)}' +
    '.tm-btn[aria-checked=true] .tm-knob{transform:translateX(100%)}' +
    '.tm-btn[aria-checked=false] svg:first-of-type,.tm-btn[aria-checked=true] svg:last-of-type{color:#fff}' +
    '.tm-btn:is(:hover,:focus-visible) .tm-track{border-color:#181818}' +
    '@media (prefers-reduced-motion:reduce){.tm-knob,.tm-track svg,html.theme-anim,html.theme-anim body,html.theme-anim img,html.theme-anim iframe{transition:none}}';

  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z"/></svg>';

  /* ---------- retint: interface colours for dark mode ----------
     Rewrites coloured values inside the style rules while dark mode is on, and puts them back afterwards.
     Rules are changed where they stand, so which rule wins stays exactly as before.
     - Blue-tinted greys get the value that makes them look cool grey once the page is inverted.
     - Stronger colours (accents, brand colours) are pre-inverted, so they show as their true colour. */
  var TINT = 45;   /* up to this spread between channels a colour counts as a tinted grey */
  var HUE = [[-0.574, 1.43, 0.144], [0.426, 0.43, 0.144], [0.426, 1.43, -0.856]];   /* hue turned half way round */
  var COLOUR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|rgba?\(\s*[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+(?:\s*[,\/]\s*[\d.]+%?)?\s*\)/gi;
  /* the sandbox devices turn back as a whole (see .sb-device in the page styles), so their own colours stay */
  var DEVICE = /\.(sb-(device|mac|iphone|watch|quest|svg|screen|menubar|notch|home|tile|slot|ic|view|winbar|x|win-title|phone|island|status|bar|btn|over|crown|side|meta|frame)|q-(strap|rib|shell|plate|line))(?![\w-])/;
  var repainted = new Map(), looked = new WeakSet();

  function darkValue(found) {
    var r, g, b, a = null;
    if (found.charAt(0) === '#') {
      var h = found.slice(1);
      if (h.length < 6) h = h.replace(/./g, '$&$&');
      r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
      if (h.length === 8) a = Math.round(parseInt(h.slice(6), 16) / 255 * 1000) / 1000;
    } else {
      var n = found.slice(found.indexOf('(') + 1, -1).split(/[\s,\/]+/).filter(Boolean);
      r = +n[0]; g = +n[1]; b = +n[2]; if (n.length > 3) a = n[3];
    }
    var spread = Math.max(r, g, b) - Math.min(r, g, b);
    if (!spread) return found;
    var out = spread > TINT ? [255 - r, 255 - g, 255 - b] : HUE.map(function (m) {
      return Math.max(0, Math.min(255, Math.round(m[0] * r + m[1] * g + m[2] * b)));
    });
    return a === null ? 'rgb(' + out.join(', ') + ')' : 'rgba(' + out.join(', ') + ', ' + a + ')';
  }
  function repaint(style) {
    if (looked.has(style)) return;
    looked.add(style);
    var changes = [];
    for (var i = 0; i < style.length; i++) {
      var prop = style[i];
      if (prop.indexOf('filter') > -1) continue;
      var was = style.getPropertyValue(prop);
      if (!was || was.indexOf('url(') > -1) continue;
      var now = was.replace(COLOUR, darkValue);
      if (now !== was) changes.push([prop, was, style.getPropertyPriority(prop), now]);
    }
    if (!changes.length) return;
    changes.forEach(function (c) { style.setProperty(c[0], c[3], c[2]); });
    repainted.set(style, changes);
  }
  function walk(rules) {
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      var deviceOnly = rule.selectorText && rule.selectorText.split(',').every(function (part) { return DEVICE.test(part); });
      if (rule.style && !deviceOnly) repaint(rule.style);
      if (rule.cssRules && rule.cssRules.length) walk(rule.cssRules);
    }
  }
  function retint() {
    if (current() !== 'dark') {
      repainted.forEach(function (changes, style) { changes.forEach(function (c) { style.setProperty(c[0], c[1], c[2]); }); });
      repainted.clear(); looked = new WeakSet();
      return;
    }
    for (var i = 0; i < document.styleSheets.length; i++) {
      try { walk(document.styleSheets[i].cssRules); } catch (e) {}   /* sheets from other sites cannot be read */
    }
    var inline = document.querySelectorAll('[style*="#"],[style*="rgb"]');
    for (var j = 0; j < inline.length; j++) if (!inline[j].closest('.sb-device')) repaint(inline[j].style);
  }
  /* style sheets and elements that arrive later (while the page loads, or added by scripts) are retinted as they come */
  function watch() {
    var due = false;
    function soon() { if (due || current() !== 'dark') return; due = true; Promise.resolve().then(function () { due = false; retint(); }); }
    if (window.MutationObserver) new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var added = list[i].addedNodes;
        for (var j = 0; j < added.length; j++) if (added[j].nodeType === 1 || list[i].target.nodeName === 'STYLE') return soon();
      }
    }).observe(root, { childList: true, subtree: true });
    document.addEventListener('load', function (e) { if (e.target && e.target.nodeName === 'LINK') soon(); }, true);
    document.addEventListener('DOMContentLoaded', soon);
    window.addEventListener('load', soon);
  }

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(t) { try { localStorage.setItem(KEY, t); } catch (e) {} }
  function current() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

  function sync() {
    var b = document.querySelector('.tm-btn');
    if (b) {
      var dark = current() === 'dark';
      b.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
      b.setAttribute('aria-checked', dark ? 'true' : 'false');
      var label = b.querySelector('.tm-label');
      if (label && label.textContent !== (dark ? 'Dark mode' : 'Light mode')) label.textContent = dark ? 'Dark mode' : 'Light mode';
    }
  }

  function apply(t, animate) {
    if (animate) {
      root.classList.add('theme-anim');
      clearTimeout(apply.timer);
      apply.timer = setTimeout(function () { root.classList.remove('theme-anim'); }, 700);
    }
    if (t === 'dark') root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    retint();
    sync();
  }

  function toggle() { var t = current() === 'dark' ? 'light' : 'dark'; save(t); apply(t, true); }

  // 1) apply the saved theme immediately (before paint) and inject the styles
  var st = document.createElement('style');
  st.id = 'tm-style';
  st.textContent = CSS;
  (document.head || root).appendChild(st);
  if (stored() === 'dark') root.setAttribute('data-theme', 'dark');
  retint();
  watch();

  // 2) the button (added after the page has hydrated, and put back if the page re-renders)
  function button() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tm-btn';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-label', 'Dark mode');
    b.innerHTML = '<span class="tm-label"></span><span class="tm-track" aria-hidden="true"><span class="tm-knob"></span>' + SUN + MOON + '</span>';
    b.addEventListener('click', toggle);
    return b;
  }
  function place() {
    if (!document.querySelector('.tm-btn')) (document.querySelector('.hn-theme-slot') || document.body).appendChild(button());
    sync();
  }
  function start() {
    place();
    new MutationObserver(place).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();

  // keep several open tabs in step
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(e.newValue === 'dark' ? 'dark' : 'light', true); });
  // public hook, e.g. window.setTheme('dark')
  window.setTheme = function (t) { save(t === 'dark' ? 'dark' : 'light'); apply(t === 'dark' ? 'dark' : 'light', true); };
})();
