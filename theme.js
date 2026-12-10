/* Light / dark mode.
   - Dark mode inverts the page (html filter), so it works on every page without touching the
     site's compiled CSS. The inversion is a plain one, which can be undone exactly: photos,
     project images, videos and embeds are inverted back and keep their real colours.
   - A plain inversion would also swap interface colours (blue-greys would turn cream, orange
     would turn blue), so while dark mode is on, those colours are rewritten in the style rules
     ("retint" below). Black, white and plain grey need no change.
   - Two controls, always in sync: a round sun/moon button in the corner and a sliding
     Light/Dark switch in the footer.
   - The choice is remembered (localStorage "hb-theme"). Default is light.
   Loaded synchronously from <head> so the saved theme is applied before the first paint. */
(function () {
  var KEY = 'hb-theme';
  var root = document.documentElement;

  var CSS = '' +
    /* ---- dark theme ---- */
    'html[data-theme="dark"]{filter:invert(1) contrast(.88);background:#fff}' +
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
    '.tm-btn{position:fixed;right:20px;bottom:20px;z-index:10010;width:44px;height:44px;border-radius:50%;border:1px solid #e5e7eb;background:#fff;color:#111827;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.12);transition:transform .25s cubic-bezier(.2,.7,.2,1),box-shadow .25s,border-color .25s;padding:0}' +
    '.tm-btn:hover{transform:translateY(-2px) rotate(12deg);box-shadow:0 10px 26px rgba(0,0,0,.16);background:#111827;color:#fff;border-color:#111827}' +
    '.tm-btn:focus-visible,.tm-switch:focus-visible{outline:2px solid #3b82f6;outline-offset:3px}' +
    '.tm-btn svg{width:20px;height:20px;display:block}' +
    '.tm-btn .sun{display:none}html[data-theme="dark"] .tm-btn .sun{display:block}html[data-theme="dark"] .tm-btn .moon{display:none}' +
    '.tm-row{display:flex;align-items:center;justify-content:center;gap:12px;padding:6px 16px 30px;font-family:FunnelDisplay,sans-serif;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#9ca3af}' +
    '.tm-row .lab{transition:color .3s}.tm-row .lab.on{color:#111827}' +
    '.tm-switch{all:unset;box-sizing:border-box;cursor:pointer;display:inline-block}' +
    '.tm-track{position:relative;display:block;width:56px;height:30px;border-radius:999px;background:#e5e7eb;border:1px solid #d1d5db;transition:background .35s,border-color .35s}' +
    '.tm-track svg{position:absolute;top:7px;width:14px;height:14px;color:#6b7280}' +
    '.tm-track .s{left:8px}.tm-track .m{right:8px}' +
    '.tm-knob{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.28);transition:transform .35s cubic-bezier(.2,.7,.2,1)}' +
    '.tm-switch[aria-checked="true"] .tm-track{background:#111827;border-color:#111827}' +
    '.tm-switch[aria-checked="true"] .tm-track svg{color:#9ca3af}' +
    '.tm-switch[aria-checked="true"] .tm-knob{transform:translateX(26px)}' +
    '.tm-switch:hover .tm-knob{box-shadow:0 2px 8px rgba(0,0,0,.34)}' +
    '@media (max-width:767px){.tm-btn{right:14px;bottom:14px;width:40px;height:40px}}' +
    '@media (prefers-reduced-motion:reduce){.tm-btn,.tm-knob,.tm-track{transition:none}html.theme-anim,html.theme-anim body,html.theme-anim img,html.theme-anim iframe{transition:none}}';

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
    var dark = current() === 'dark';
    var b = document.querySelectorAll('.tm-btn,.tm-switch');
    for (var i = 0; i < b.length; i++) {
      if (b[i].classList.contains('tm-switch')) b[i].setAttribute('aria-checked', dark ? 'true' : 'false');
      else b[i].setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    var l = document.querySelectorAll('.tm-row .lab');
    for (var j = 0; j < l.length; j++) l[j].classList.toggle('on', (l[j].getAttribute('data-for') === 'dark') === dark);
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

  // 2) controls (added after the page has hydrated, and put back if the page re-renders)
  function button() {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tm-btn'; b.innerHTML = '<span class="moon">' + MOON + '</span><span class="sun">' + SUN + '</span>';
    b.addEventListener('click', toggle);
    return b;
  }
  function row() {
    var d = document.createElement('div');
    d.className = 'tm-row';
    d.innerHTML = '<span class="lab" data-for="light">Light</span>' +
      '<button type="button" class="tm-switch" role="switch" aria-checked="false" aria-label="Dark mode"><span class="tm-track">' +
      '<span class="s">' + SUN + '</span><span class="m">' + MOON + '</span><span class="tm-knob"></span></span></button>' +
      '<span class="lab" data-for="dark">Dark</span>';
    d.querySelector('.tm-switch').addEventListener('click', toggle);
    return d;
  }
  function place() {
    if (!document.body) return false;
    if (!document.querySelector('.tm-btn')) document.body.appendChild(button());
    var f = document.querySelector('footer');
    if (f && !f.querySelector('.tm-row')) f.appendChild(row());
    sync();
    return !!f;
  }
  function start() {
    var n = 0;
    (function tick() {
      if (place() || ++n > 40) {
        new MutationObserver(function () { place(); }).observe(document.body, { childList: true, subtree: true });
        return;
      }
      setTimeout(tick, 250);
    })();
  }
  if (document.readyState === 'complete') setTimeout(start, 1200);
  else window.addEventListener('load', function () { setTimeout(start, 1200); });

  // keep several open tabs in step
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(e.newValue === 'dark' ? 'dark' : 'light', true); });
  // public hook, e.g. window.setTheme('dark')
  window.setTheme = function (t) { save(t === 'dark' ? 'dark' : 'light'); apply(t === 'dark' ? 'dark' : 'light', true); };
})();
