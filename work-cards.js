/* Homepage work section, in two parts:
   1. one folder card for each category with a picture (FILTERS), stacking while you scroll: each pins
      under the nav and the next slides up over it, its tab landing beside the earlier ones
   2. below it, a hairline overview: a statement, then numbered columns listing the work by category
   Both play a line-by-line reveal when they first scroll into view (format from thestart.com.au).
   - Edit FILTERS to rename categories or change their intros. Keep them in step with WORK in site-nav.js.
     A category with an `img` gets a folder card; `pos` sets which part stays in view when cropped.
   - Edit INTRO for the statement above the columns.
   Loaded from <head> so the old cards never flash; the folders are added after the page hydrates. */
(function () {
  var FILTERS = [
    { id: 'design', name: 'Design', href: '/design/', img: '/images/mine/ecoverse.webp', intro: 'App case studies, brand identity, advertising and motion graphics, and interactive 3D and AR keepsakes.' },
    { id: 'fine', name: 'Fine Arts', href: '/fine-arts/', img: '/images/mine/canvas-painting.jpeg', intro: 'Painting, illustration, digital art and 3D, from canvas and watercolour to photo restoration.' },
    { id: 'photo', name: 'Photography', href: '/photography/', img: '/images/mine/photography/birds/32-spotted-owlet.jpg', intro: 'Birds, wildlife, night skies, studio shots and landscapes.' },
    { id: 'research', name: 'Research', href: '/publications/', overviewOnly: true, intro: 'Papers, conference talks, data visualization and 3D models that give research a visible form.' }
  ];




  var INTRO = {
    statement: 'Work across four areas: design, fine arts, photography and research.',
    text: 'I am a doctoral scholar at Dhirubhai Ambani University and a Junior Research Fellow at its Smart Energy Learning Centre. I work across UI/UX, interaction design, digital heritage and XR/AR, with a focus on sustainability and inclusive design.',
    about: { label: 'About me', href: '/about' }
  };

  var ARROW = '<svg xmlns="http://www.w3.org/2000/svg" height="14" width="14" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M251.77-254.23 210-296l393.62-394H245.77v-60h460v460h-60v-357.85l-394 393.62Z"/></svg>';
  var CHEV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  var CSS = '' +
    /* the app's original cards stay in the page for React, just hidden */
    '#work .relative>.flex.flex-col.gap-10{display:none!important}' +
    /* hold the section's space from the start, so a /#work link can scroll down before the cards are added */
    '' +
    /* homepage sections whose projects are on the category pages. Delete this line to bring them back */
    '[data-section="visual-identity"],[data-section="proposals"],[data-section="unplugged"],[data-section="lab"]{display:none!important}' +
    '.wc{--card:min(1320px,calc(100vw - 48px));--line:#e5e7eb;--top:72px;--tab:40px;--h:min(760px,calc(100svh - 128px),calc(var(--card) * .72));position:relative;z-index:1}' +
    /* waiting for its reveal, and the masks that lines of text rise out of */
    '.hb-pre{opacity:0!important}' +
    '.hb-mask{display:block;overflow:hidden;overflow:clip;padding-bottom:.14em;margin-bottom:-.14em}' +
    '.hb-line{display:block}' +
    /* filters */
    /* stack: every card pins at the same height. The card box itself lets clicks through to the tabs under it */
    '.wc-stack{width:var(--card);margin-left:calc(50% - var(--card)/2)}' +
    '.wc-card{position:sticky;top:var(--top);box-sizing:border-box;height:calc(var(--h) + var(--tab));padding-top:var(--tab);pointer-events:none}' +
    '.wc-card+.wc-card{margin-top:96px}' +
    '.wc-body{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:minmax(0,1fr);height:100%;box-sizing:border-box;overflow:hidden;border:1px solid var(--line);background:#fff;box-shadow:0 -10px 30px rgba(17,24,39,.07);pointer-events:auto}' +
    '.wc-tab{appearance:none;position:absolute;top:0;left:calc(var(--slot) * (100% + 8px) / 3);width:calc((100% - 16px) / 3);height:calc(var(--tab) + 1px);z-index:1;display:flex;align-items:center;justify-content:center;margin:0;padding:0;box-sizing:border-box;background:#fff;border:1px solid var(--line);border-bottom:0;font:400 12px/1 FunnelDisplay,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#111827;cursor:pointer;pointer-events:auto}' +
    '.wc-tab[aria-current="true"]{color:#f97316}' +
    '.wc-ghost{z-index:0;border-style:dashed;border-color:#cbd5e1;color:#9ca3af;cursor:default;pointer-events:none}' +
    '.wc-text{display:flex;flex-direction:column;justify-content:space-between;padding:40px;min-width:0;min-height:0}' +
    '.wc-text h3{margin:0 0 16px;font-family:HBSerif,serif;font-weight:300;font-size:30px;line-height:1.15;color:#000}' +
    '.wc-text p{margin:0;max-width:24rem;font-family:FunnelDisplay,sans-serif;font-size:14px;line-height:1.625;color:#6b7280}' +
    '.wc-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-top:32px}' +
    '.wc-go{display:inline-flex;align-items:center;gap:8px;flex:none;padding:8px 16px;border:1px solid #111827;background:#fff;font-family:FunnelDisplay,sans-serif;font-size:12px;line-height:1.35;color:#111827;text-decoration:none;cursor:pointer;transition:background-color .2s,color .2s}' +
    '@media (hover:hover){.wc-go:hover{background:#111827;color:#fff}.wc-pic:hover img{transform:scale(1.04)}}' +
    '.wc-navs{display:flex;gap:8px}' +
    '.wc-nav{appearance:none;display:flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;background:#fff;border:1px solid #111827;color:#111827;cursor:pointer;transition:background-color .2s,color .2s}' +
    '.wc-nav.prev svg{transform:rotate(180deg)}' +
    '.wc-nav:disabled{opacity:.35;border-color:#d1d5db;cursor:default}' +
    '@media (hover:hover){.wc-nav:not(:disabled):hover{background:#111827;color:#fff}}' +
    '.wc-pic{position:relative;display:block;min-height:0;overflow:hidden;background:#f3f4f6}' +
    '.wc-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transition:transform 1s cubic-bezier(.2,.7,.2,1);-webkit-user-drag:none}' +
    '.wc-go:focus-visible,.wc-nav:focus-visible,.wc-tab:focus-visible{outline:2px solid #f97316;outline-offset:2px}' +
    /* a card being covered fades and blurs, so the eye goes to the one arriving (--dim is set in mark) */
    '.wc-body>*{opacity:calc(1 - var(--dim,0) * .85);filter:blur(calc(var(--dim,0) * 4px))}' +
    /* desktop: more of the card for the picture, larger text */
    '@media (min-width:768px){' +
      '.wc-body{grid-template-columns:minmax(340px,2fr) minmax(0,3fr)}' +
      '.wc-text{padding:clamp(32px,3.6vw,56px)}' +
      '.wc-text h3{font-size:clamp(34px,3.4vw,48px)}' +
      '.wc-text p{font-size:16px}' +
      '.wc-foot{flex-wrap:wrap}' +
    '}' +
    '@media (min-width:768px){.wc{--top:90px;--h:min(760px,calc(100svh - 146px),calc(var(--card) * .72))}}' +
    /* phone: image on top */
    '@media (max-width:767px){' +
      '.wc{--card:calc(100vw - 32px);--h:min(600px,calc(100svh - 140px))}' +
      '.wc-tab{font-size:11px;letter-spacing:.03em}' +
      '.wc-card+.wc-card{margin-top:64px}' +
      '.wc-body{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}' +
      '.wc-pic{order:1}.wc-text{order:2;padding:20px}' +
      '.wc-text h3{font-size:24px;margin-bottom:10px}' +
      '.wc-foot{margin-top:18px}' +
    '}' +
    /* too short to pin a whole card (a phone on its side): an ordinary list */
    '@media (max-height:520px){' +
      '.wc-card{position:relative;top:0;height:auto}' +
      '.wc-body{height:auto;grid-template-rows:auto}' +
      '.wc-pic{aspect-ratio:1/1}' +
    '}' +
    /* overview: statement and numbered columns */
    '.wi{--line:#e5e7eb;position:relative;z-index:1;width:100vw;margin:88px 0 0 calc(50% - 50vw);background:#fff}' +
    '.wi-in{max-width:1520px;margin:0 auto;padding:0 36px;box-sizing:border-box}' +
    '.wi-frame{border:1px solid var(--line)}' +
    '.wi-link{display:inline-flex;align-items:center;gap:10px;font-family:FunnelDisplay,sans-serif;font-size:12px;line-height:1.3;letter-spacing:.1em;text-transform:uppercase;color:#111827;text-decoration:none;transition:color .2s}' +
    '.wi-link svg{flex:none}' +
    '@media (hover:hover){.wi-link:hover{color:#f97316}}' +
    '.wi-intro{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-bottom:1px solid var(--line)}' +
    '.wi-state{position:relative;padding:32px 40px 56px 28px;border-right:1px solid var(--line)}' +
    '.wi-state h2{margin:0;max-width:36rem;font-family:HBSerif,serif;font-weight:300;font-size:clamp(26px,2.6vw,36px);line-height:1.2;color:#000}' +
    '.wi-side{display:flex;flex-direction:column}' +
    '.wi-side p{margin:0;padding:32px 28px;font-family:FunnelDisplay,sans-serif;font-size:15px;line-height:1.65;color:#374151;flex:1}' +
    '.wi-side .wi-link{padding:24px 28px;border-top:1px solid var(--line)}' +
    '.wi-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:auto auto 1fr}' +
    '.wi-col{display:grid;grid-template-rows:subgrid;grid-row:span 3;border-right:1px solid var(--line);min-width:0}' +
    '.wi-col:last-child{border-right:0}' +
    /* the interactive drawing at the top of each column (work-3d.js) */
    '.wi-view{position:relative;aspect-ratio:5/4;overflow:hidden;background:#fff;border-bottom:1px solid var(--line)}' +
    '.wi-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
    '.wi-view canvas.is-drag{cursor:grabbing}' +
    '.wi-n{position:absolute;left:20px;top:18px;font-family:FunnelDisplay,sans-serif;font-size:15px;font-weight:600;letter-spacing:.04em;color:#111827;transition:color .45s ease;pointer-events:none}' +
    /* the number is black at rest, like its drawing (which gets its colour in figure-models.js) */
    '.wi-view.is-colour .wi-n{color:#f97316}' +
    '.wi-tx{padding:28px 28px 32px;border-bottom:1px solid var(--line)}' +
    '.wi-tx h3{margin:0 0 14px;font-family:HBSerif,serif;font-weight:300;font-size:24px;line-height:1.2;color:#000}' +
    '.wi-tx p{margin:0;font-family:FunnelDisplay,sans-serif;font-size:14px;line-height:1.65;color:#6b7280}' +
    '.wi-rows{display:flex;flex-direction:column}' +
    '.wi-row{position:relative;display:block;padding:15px 28px;border-bottom:1px solid var(--line);font-family:FunnelDisplay,sans-serif;font-size:14px;line-height:1.35;color:#111827;text-decoration:none;overflow:hidden}' +
    '.wi-row:last-child{border-bottom:0}' +
    '.wi-go{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:22px 28px}' +
    '.wi-go svg{position:relative;z-index:1;flex:none;transition:color .3s}' +
    '@media (hover:hover){.wi-go:hover svg{color:#fff}}' +
    '.wi-row span{position:relative;z-index:1;display:inline-block;max-width:100%;transition:color .3s}' +
    '.wi-row:after{content:"";position:absolute;left:0;right:0;bottom:0;height:0;background:#111827;transition:height .3s cubic-bezier(.7,0,.2,1)}' +
    '@media (hover:hover){.wi-row:hover span{color:#fff}.wi-row:hover:after{height:100%}}' +
    '.wi-link:focus-visible,.wi-row:focus-visible{outline:2px solid #f97316;outline-offset:-2px}' +
    '[data-busy]{white-space:nowrap;overflow:hidden}' +
    '@media (max-width:1099px){' +
      '.wi-in{padding:0 24px}' +
      '.wi-cols{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none}' +
      '.wi-col:nth-child(2n){border-right:0}' +
      '.wi-col:nth-child(n+3){border-top:1px solid var(--line)}' +
    '}' +
    '@media (max-width:767px){' +
      '.wi{margin-top:64px}' +
      '.wi-in{padding:0 16px}' +
      '.wi-intro{grid-template-columns:minmax(0,1fr)}' +
      '.wi-state{padding:24px 20px 32px;border-right:0;border-bottom:1px solid var(--line)}' +
      '.wi-side p{padding:24px 20px}.wi-side .wi-link{padding:18px 20px}' +
      '.wi-cols{grid-template-columns:minmax(0,1fr)}' +
      '.wi-col{border-right:0}' +
      '.wi-col:nth-child(n+2){border-top:1px solid var(--line)}' +
      '.wi-n{left:16px;top:14px}.wi-tx{padding:22px 20px 24px}.wi-row{padding:14px 20px}' +
    '}' +
    '@media (prefers-reduced-motion:reduce){.wi-n,.wc-pic img,.wi-row:after,.wi-row span{transition:none}}';

  var st = document.createElement('style');
  st.id = 'wc-style';
  st.textContent = CSS;
  (document.head || document.documentElement).appendChild(st);

  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var sec, list, overview;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function arrow(dir, to, end) {
    return '<button type="button" class="wc-nav ' + dir + '" data-to="' + to + '" aria-label="' + (dir === 'prev' ? 'Previous' : 'Next') + ' category"' + (end ? ' disabled' : '') + '>' + CHEV + '</button>';
  }

  /* the first card carries dashed outlines where the other tabs will land */
  function markup() {
    var cats = FILTERS.filter(function (f) { return f.img; });
    var ghosts = cats.slice(1).map(function (f, i) {
      return '<span class="wc-tab wc-ghost" style="--slot:' + (i + 1) + '" aria-hidden="true">' + esc(f.name) + '</span>';
    }).join('');
    return '<div class="wc-stack">' + cats.map(function (f, i) {
      var href = esc(f.href);
      return '<article class="wc-card">' + (i ? '' : ghosts) +
        '<button type="button" class="wc-tab" style="--slot:' + i + '" aria-label="Show ' + esc(f.name) + '">' + esc(f.name) + '</button>' +
        '<div class="wc-body">' +
          '<div class="wc-text"><div><h3>' + esc(f.name) + '</h3><p>' + esc(f.intro) + '</p></div>' +
            '<div class="wc-foot"><div class="wc-navs">' + arrow('prev', i - 1, !i) + arrow('next', i + 1, i === cats.length - 1) + '</div><a class="wc-go" href="' + href + '">Explore ' + esc(f.name) + ARROW + '</a></div></div>' +
          '<a class="wc-pic" href="' + href + '" tabindex="-1" aria-hidden="true"><img src="' + esc(f.img) + '" alt=""' + (i ? ' loading="lazy"' : '') + ' decoding="async"' + (f.pos ? ' style="object-position:' + esc(f.pos) + '"' : '') + '></a>' +
        '</div></article>';
    }).join('') + '</div>';
  }

  /* scroll to the point where this card is the one on top (a pinned card cannot report that itself) */
  function show(card) {
    var stack = card.parentNode, i = [].indexOf.call(stack.children, card);
    var gap = i ? parseFloat(getComputedStyle(card).marginTop) : 0;
    var y = stack.getBoundingClientRect().top + window.pageYOffset + i * (card.offsetHeight + gap) - (parseFloat(getComputedStyle(card).top) || 84);
    window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }

  /* text scrambles briefly on hover */
  function scramble(btn) {
    if (reduced || btn.getAttribute('data-busy')) return;
    var text = btn.textContent, frame = 0, total = 12;
    var chars = getComputedStyle(btn).textTransform === 'uppercase' ? 'ABCDEFGHKLMNOPRSTUXZ' : 'abcdefghklmnoprstuxz';
    btn.style.width = btn.offsetWidth + 'px';
    btn.style.height = btn.offsetHeight + 'px';
    btn.setAttribute('data-busy', '1');
    var timer = setInterval(function () {
      frame++;
      var shown = Math.floor(text.length * frame / total), out = text.slice(0, shown);
      for (var i = shown; i < text.length; i++) out += text.charAt(i) === ' ' ? ' ' : chars.charAt(Math.floor(Math.random() * chars.length));
      btn.textContent = out;
      if (frame >= total) { clearInterval(timer); btn.textContent = text; btn.style.width = ''; btn.style.height = ''; btn.removeAttribute('data-busy'); }
    }, 28);
  }

  /* the tab of the card in front turns orange: the last one to have covered at least half its way up */
  var marking = false;
  function mark() {
    marking = false;
    var cards = [].slice.call(list.children);
    var line = (parseFloat(getComputedStyle(cards[0]).top) || 84) + cards[0].offsetHeight / 2, on = 0;
    cards.forEach(function (c, i) { if (c.getBoundingClientRect().top <= line) on = i; });
    cards.forEach(function (c, i) { c.querySelector('button.wc-tab').setAttribute('aria-current', i === on ? 'true' : 'false'); });
    /* how far the next card has come over this one: 0 untouched, 1 from about 60% covered */
    cards.map(function (c, i) {
      var next = cards[i + 1];
      return next ? Math.max(0, Math.min(1, (c.getBoundingClientRect().bottom - next.getBoundingClientRect().top) / c.offsetHeight * 1.6)) : 0;
    }).forEach(function (d, i) { cards[i].style.setProperty('--dim', d.toFixed(3)); });
  }
  function queueMark() { if (!marking) { marking = true; requestAnimationFrame(mark); } }

  function build() {
    sec = document.createElement('section');
    sec.className = 'wc';
    sec.setAttribute('aria-label', 'Work by category');
    sec.innerHTML = markup();
    list = sec.querySelector('.wc-stack');

    list.addEventListener('click', function (e) {
      var tab = e.target.closest('.wc-tab'), nav = e.target.closest('.wc-nav');
      if (tab) show(tab.parentNode);
      if (nav) {
        /* carry the keyboard along, so pressing Enter again keeps going */
        var to = list.children[+nav.getAttribute('data-to')];
        (to.querySelector('.wc-nav.' + nav.classList[1] + ':not(:disabled)') || to.querySelector('.wc-nav:not(:disabled)')).focus({ preventScroll: true });
        show(to);
      }
    });
    /* tabbing backwards can land on a card that another one is covering */
    list.addEventListener('focusin', function (e) {
      var card = e.target.closest('.wc-card'), over = card && card.nextElementSibling;
      if (over && !e.target.classList.contains('wc-tab') && over.getBoundingClientRect().top < card.getBoundingClientRect().bottom - 8) show(card);
    });
  }

  /* ---------- overview: statement and numbered columns ---------- */
  function linkHTML(l) {
    return '<a class="wi-link" href="' + esc(l.href) + '"><span>' + esc(l.label) + '</span>' + ARROW + '</a>';
  }
  function overviewHTML() {
    var cols = FILTERS.map(function (f, n) {
      return '<div class="wi-col"><div class="wi-view" data-figure="' + f.id + '" data-href="' + esc(f.href) + '"><canvas></canvas>' +
          '<span class="wi-n">' + pad(n + 1) + '</span>' + '</div>' +
        '<div class="wi-tx"><h3>' + esc(f.name) + '</h3><p>' + esc(f.intro) + '</p></div>' +
        '<div class="wi-rows"><a class="wi-row wi-go" href="' + esc(f.href) + '"><span>Explore ' + esc(f.name) + '</span>' + ARROW + '</a></div></div>';
    }).join('');
    return '<div class="wi-in"><div class="wi-frame">' +
      '<div class="wi-intro"><div class="wi-state"><h2>' + esc(INTRO.statement) + '</h2></div>' +
        '<div class="wi-side"><p>' + esc(INTRO.text) + '</p>' + linkHTML(INTRO.about) + '</div></div>' +
      '<div class="wi-cols">' + cols + '</div>' +
    '</div></div>';
  }
  function buildOverview() {
    overview = document.createElement('section');
    overview.className = 'wi';
    overview.setAttribute('aria-label', 'Work by category');
    overview.innerHTML = overviewHTML();
    if (window.HBFigures) [].forEach.call(overview.querySelectorAll('.wi-view'), function (v) {
      window.HBFigures.mount(v, v.getAttribute('data-figure'), v.getAttribute('data-href'));
    });
    [].forEach.call(overview.querySelectorAll('.wi-link,.wi-row'), function (a) {
      a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') scramble(a.querySelector('span')); });
    });
  }

  /* ---------- reveal: text rises line by line out of a mask, everything else fades up ---------- */
  var EASE = 'cubic-bezier(.22,.8,.24,1)';

  /* wrap each rendered line of a plain-text element in a mask */
  function splitLines(el) {
    var text = el.textContent;
    el.innerHTML = text.split(' ').map(function (w) { return '<span>' + esc(w) + '</span>'; }).join(' ');
    var lines = [], top = null;
    [].forEach.call(el.children, function (w) {
      if (top === null || Math.abs(w.offsetTop - top) > 4) { lines.push([]); top = w.offsetTop; }
      lines[lines.length - 1].push(w.textContent);
    });
    el.innerHTML = lines.map(function (l) { return '<span class="hb-mask"><span class="hb-line">' + esc(l.join(' ')) + '</span></span>'; }).join('');
    return { lines: [].slice.call(el.querySelectorAll('.hb-line')), restore: function () { el.textContent = text; } };
  }

  /* lines of an element rise in turn. Afterwards it goes back to plain text, so it can rewrap on resize */
  function riseLines(el, delay) {
    var s = splitLines(el), last;
    el.classList.remove('hb-pre');
    s.lines.forEach(function (line, i) {
      last = line.animate([{ opacity: 0, transform: 'translateY(100%)' }, { opacity: 1, transform: 'none' }],
        { duration: 760, delay: delay + i * 90, easing: EASE, fill: 'backwards' });
    });
    if (last) last.onfinish = s.restore; else s.restore();
    return delay + s.lines.length * 90;
  }

  function riseIn(el, delay, to) {
    el.classList.remove('hb-pre');
    el.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: to === undefined ? 1 : to, transform: 'none' }],
      { duration: 700, delay: delay, easing: EASE, fill: 'backwards' });
  }

  /* run once when the element reaches the viewport and the loading animation has opened */
  function whenSeen(el, play) {
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      var tries = 0;
      (function wait() {
        if (document.documentElement.hasAttribute('data-hb-wait') && ++tries < 100) { setTimeout(wait, 100); return; }
        var fonts = document.fonts && document.fonts.ready;
        if (fonts) fonts.then(play); else play();
      })();
    }, { rootMargin: '0px 0px -20% 0px' });
    io.observe(el);
  }

  function hide(list) { list.forEach(function (e) { if (e) e.classList.add('hb-pre'); }); }

  function setupCardsReveal() {
    var card = list.querySelector('.wc-card');
    var h3 = card.querySelector('h3'), p = card.querySelector('p'), foot = card.querySelector('.wc-foot');
    var pic = card.querySelector('.wc-pic img');
    hide([h3, p, foot, pic]);
    whenSeen(sec, function () {
      pic.classList.remove('hb-pre');
      pic.animate([{ opacity: 0, clipPath: 'inset(100% 0 0 0)', transform: 'scale(1.08)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)', transform: 'none' }],
        { duration: 1100, delay: 120, easing: EASE, fill: 'backwards' });
      var d = riseLines(h3, 220);
      d = riseLines(p, d + 60);
      riseIn(foot, d + 60);
    });
  }

  function setupOverviewReveal() {
    var q = function (s) { return [].slice.call(overview.querySelectorAll(s)); };
    var h2 = overview.querySelector('.wi-state h2');
    var side = overview.querySelector('.wi-side p'), links = q('.wi-link');
    hide([h2, side].concat(links));
    whenSeen(overview.querySelector('.wi-intro'), function () {
      var d = riseLines(h2, 60);
      var e = riseLines(side, 300);
      riseIn(links[0], Math.max(d, e) + 40);
    });
    q('.wi-col').forEach(function (col) {
      var h3 = col.querySelector('h3'), p = col.querySelector('.wi-tx p'), n = col.querySelector('.wi-view');
      var rows = [].slice.call(col.querySelectorAll('.wi-row span'));
      hide([n, h3, p].concat(rows));
      whenSeen(col, function () {
        var offset = 120 * [].indexOf.call(col.parentNode.children, col);
        riseIn(n, offset);
        var d = riseLines(h3, offset + 60);
        d = riseLines(p, d + 40);
        rows.forEach(function (r, i) { riseIn(r, d + 40 + i * 45); });
      });
    });
  }

  function setupReveal() {
    if (reduced || !window.IntersectionObserver || !list.animate) return;
    setupCardsReveal();
    setupOverviewReveal();
  }

  function host() {
    return document.getElementById('work');
  }

  function place() {
    var h = host();
    if (!h) return false;
    var fresh = !sec;
    if (fresh) { build(); buildOverview(); }
    if (sec.parentNode !== h) h.appendChild(sec);
    var w = document.getElementById('work');
    if (overview.parentNode !== w) w.appendChild(overview);
    if (fresh) {
      setupReveal();
      mark();
      window.addEventListener('scroll', queueMark, { passive: true });
      window.addEventListener('resize', queueMark);
    }
    return true;
  }

  function hydrated() { return !!document.getElementById('work'); }

  function start() {
    var n = 0;
    (function wait() {
      if ((hydrated() || ++n > 60) && place()) {
        /* put it back if the page ever re-renders the section */
        new MutationObserver(function () { place(); }).observe(document.getElementById('work'), { childList: true, subtree: true });
        return;
      }
      setTimeout(wait, 100);
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
