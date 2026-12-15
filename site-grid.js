/* site-grid.js
   The fine grid in the background of every page, with small plus marks at some of its crossings, like the page loader's (9px, 1px thick). Its squares
   are the hero logo's: on the home page the grid is lined up with the logo (4 squares across it, 5 down, so all its
   edges sit on lines); elsewhere it uses the same squares. It scrolls with the page. Near the mouse the lines darken
   a little and the pluses grow (small ones appear at bare crossings too), following with a slight lag and easing
   back when the mouse stops or leaves. With reduced motion there's no glow. */
(() => {
  const c = document.createElement('canvas');
  c.className = 'site-grid';
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';   /* behind everything */
  document.body.prepend(c);
  const g = c.getContext('2d');
  if (!g) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* the live logo's size in its box, from hero-logo.js: FILL 1.18, logos LW 420 wide in a TH 760 picture, viewBox 83.88 x 110.35 */
  const LOGO_H = 1.18 * (420 * 110.35 / 83.88) / 760, LOGO_W = LOGO_H * 83.88 / 110.35;
  const logo = document.querySelector('.ph-logo');

  let w = 0, h = 0, cw = 68, ch = 72, ox = 0, oy = 0, cell = 70, REACH = 150, raf = 0, last = 0;
  let on = 0, onGoal = 0, px = 0, py = 0, tx = 0, ty = 0;
  /* the same pluses every time: a fixed hash of the crossing's place */
  const pick = (i, j) => Math.abs((Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1) < 0.3;

  function layout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const size = logo && logo.clientHeight ? logo.clientHeight : 420;   /* other pages: the desktop logo's squares */
    cw = size * LOGO_W / 4; ch = size * LOGO_H / 5;
    if (logo && logo.clientHeight) {   /* line up with the logo, in page coordinates */
      let x = 0, y = 0;   /* offsets, not getBoundingClientRect: the hero slides in as it fades, and that mustn't count */
      for (let e = logo; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
      ox = x + (logo.offsetWidth - size * LOGO_W) / 2;
      oy = y + (size - size * LOGO_H) / 2;
    } else { ox = w / 2; oy = 0; }
    cell = (cw + ch) / 2;
    REACH = cell * 2.1;   /* how far from the mouse the crossings respond: about two squares */
    draw();
  }

  /* a plus with arms a px long each way, 1px thick, on the pixel grid so it stays crisp */
  function plus(x, y, a) {
    x = Math.round(x); y = Math.round(y); a = Math.round(a);
    g.fillRect(x - a, y, 2 * a + 1, 1);
    g.fillRect(x, y - a, 1, 2 * a + 1);
  }

  function draw() {
    const sy = scrollY;
    const i0 = Math.floor(-ox / cw), i1 = Math.ceil((w - ox) / cw);
    const j0 = Math.floor((sy - oy) / ch), j1 = Math.ceil((sy + h - oy) / ch);
    const X = (i) => ox + i * cw, Y = (j) => oy + j * ch - sy;
    const lines = (style) => {
      g.strokeStyle = style; g.lineWidth = 1; g.beginPath();
      for (let i = i0; i <= i1; i++) { const x = Math.round(X(i)) + 0.5; g.moveTo(x, 0); g.lineTo(x, h); }
      for (let j = j0; j <= j1; j++) { const y = Math.round(Y(j)) + 0.5; g.moveTo(0, y); g.lineTo(w, y); }
      g.stroke();
    };
    g.clearRect(0, 0, w, h);
    lines('rgba(17,24,39,.02)');
    if (on > 0.01) {
      const lit = g.createRadialGradient(px, py, 0, px, py, REACH * 1.4);
      lit.addColorStop(0, `rgba(17,24,39,${0.035 * on})`);
      lit.addColorStop(1, 'rgba(17,24,39,0)');
      lines(lit);
    }
    g.fillStyle = '#111827';
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = X(i), y = Y(j), lit = on > 0.01 ? on * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * REACH * REACH / 2.2)) : 0;
      const marked = pick(i, j);
      const a = (marked ? 4 : 0) + lit * 4;   /* 9px across at rest, up to 17px near the mouse */
      if (a < 1.5) continue;
      g.globalAlpha = Math.min(1, (marked ? 0.15 : 0) + lit * 0.25);
      plus(x, y, a);
    }
    g.globalAlpha = 1;
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    const ease = (rate) => 1 - Math.exp(-rate * dt);
    on += (onGoal - on) * ease(onGoal ? 6 : 3);
    px += (tx - px) * ease(8); py += (ty - py) * ease(8);
    draw();
    if (Math.abs(onGoal - on) > 0.005 || Math.abs(tx - px) + Math.abs(ty - py) > 0.5) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

  addEventListener('pointermove', (e) => {
    if (still || e.pointerType === 'touch') return;   /* no glow while a finger scrolls the page */
    tx = e.clientX; ty = e.clientY;
    if (on < 0.01) { px = tx; py = ty; }   /* start where the mouse is, not from the last place */
    onGoal = 1;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { onGoal = 0; wake(); });
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', layout);
  if (logo) new ResizeObserver(layout).observe(logo);
  document.fonts && document.fonts.ready.then(layout);   /* the hero text settling can move the logo */
  addEventListener('load', layout);
  layout();
})();
