/* The Nikon Z6III on the Photography page.

   The model itself is in camera-model.js. Its lines draw themselves in when it first scrolls into view.

   On the page the camera sits in a stage that stays pinned to the window while the visitor scrolls through its section.
   Scrolling turns the camera (it ends showing its back and screen), stirs a ring of particles around it, and carries
   rings of photographs up past it (see "the pinned stage" below). Drag to turn it by hand; a click or tap goes into the
   photos. Visitors who reduce motion get the finished drawing in an ordinary section, still and draggable. */
import {
  Float32BufferAttribute, BufferGeometry, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, WebGLRenderer
} from '/vendor/three.module.min.js';
import { buildNikon } from '/camera-model.js?v=mono1';

const canvas = document.getElementById('camera-3d');
if (canvas) start();

function start() {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (err) {
    return;   /* without WebGL the section stays as the plain list of the camera's details */
  }
  const section = canvas.closest('.pc-scroll');
  section.classList.add('is-live');
  renderer.setClearColor(0x000000, 0);
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- the camera ---------- */
  const { model, ink, bandMat, lineGeo, totalLines, hullMat, offsetZ, SQ, ZM, bx, by } = buildNikon();
  const TAU = Math.PI * 2;
  const scene = new Scene();
  scene.add(model);
  lineGeo.setDrawRange(0, reduced ? totalLines : 0);
  const camera = new PerspectiveCamera(22, 1, 10, 3000);

  /* ---------- particles: a ragged ring of specks around the camera, facing the viewer like a splash. It drifts round
     slowly by itself; scrolling stirs it (it turns faster and spreads a little) and it settles again. Each speck is
     [angle, radius, depth, a random number that sets its own pace, size and strength]. ---------- */
  const DUST = window.innerWidth < 768 ? 1100 : 1900;
  let seed = 20240607;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2;
  const specks = new Float32Array(DUST * 4);
  for (let i = 0; i < DUST; i++) {
    let th, keep;
    /* thicker in some places than others, like the reference splash, never an even circle */
    do { th = rnd() * TAU; keep = 0.16 + 0.84 * Math.pow(0.5 + 0.5 * Math.sin(2 * th + 0.8), 1.6) * (0.55 + 0.45 * Math.sin(5 * th + 2.1)); } while (rnd() > keep);
    let r = 118 + 11 * Math.sin(3 * th + 1.3) + 6 * Math.sin(7 * th + 0.4) + gauss() * 9;
    const fling = rnd();
    if (fling < 0.16) r += 12 + rnd() * rnd() * 70;        /* drops thrown outwards */
    else if (fling < 0.22) r -= 8 + rnd() * 16;            /* and a few inside */
    specks.set([th, r, (rnd() - 0.5) * 46, rnd()], i * 4);
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new Float32BufferAttribute(new Float32Array(DUST * 3), 3));
  dustGeo.setAttribute('speck', new Float32BufferAttribute(specks, 4));
  const dustMat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, swirl: { value: 0 }, spread: { value: 1 }, dpr: { value: 1 }, fade: { value: reduced ? 1 : 0 }, ink: hullMat.uniforms.ink },
    vertexShader: 'attribute vec4 speck; uniform float time, swirl, spread, dpr, fade; varying float strength;'
      + 'void main(){ float s=speck.w;'
      + 'float a=speck.x+swirl*(0.45+s)+0.1*sin(time*0.5+s*37.0);'
      + 'float r=speck.y*spread*(1.0+0.045*sin(time*(0.6+s)+s*91.0));'
      + 'vec3 p=vec3(cos(a)*r, sin(a)*r*0.94, speck.z+6.0*sin(time*0.8+s*53.0));'
      + 'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);'
      + 'gl_PointSize=(1.0+2.1*fract(s*7.31)*fract(s*7.31))*dpr;'
      + 'strength=(0.3+0.7*fract(s*3.17))*fade; }',
    fragmentShader: 'uniform vec3 ink; varying float strength;'
      + 'void main(){ vec2 c=gl_PointCoord-0.5; if(dot(c,c)>0.25) discard; gl_FragColor=vec4(ink,strength); }'
  });
  const dust = new Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  /* ---------- size, looking and turning ---------- */
  const OUTLINE = 1.15;   /* css pixels */
  let outlineNow = reduced ? 1 : 0;
  function setOutline() { hullMat.uniforms.width.value = OUTLINE * renderer.getPixelRatio() * outlineNow; bandMat.opacity = outlineNow; }
  function resize() {
    const box_ = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, box_.width), h = Math.max(1, box_.height), dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    hullMat.uniforms.res.value.set(w * dpr, h * dpr);
    setOutline();
    camera.aspect = w / h;
    /* far enough back that the camera fits at any angle, whatever the canvas shape */
    const half = Math.tan((camera.fov / 2) * Math.PI / 180);
    camera.position.set(0, 0, 96 / Math.min(half, half * camera.aspect));
    camera.updateProjectionMatrix();
    cw = w; ch = h;
    BASE = w < 600 ? 0.74 : 0.7; SPREAD = w < 600 ? 0.8 : 1;
    dustMat.uniforms.dpr.value = dpr;
    /* the rings of photographs: a twelve-sided drum, sized to stand clear of the camera and the particles, and spaced
       so that the camera shows between one ring and the next */
    ringR = Math.round(Math.min(w * (w < 600 ? 0.45 : 0.36), h * 0.42, 340));
    const panelW = 2 * ringR * Math.tan(Math.PI / 12), panelH = panelW * 0.86, band = Math.max(11, panelW * 0.1);
    ringReach = panelH / 2 + band + 6;
    ringPitch = panelH * 2.8 + band * 2;
    grid.style.setProperty('--R', ringR + 'px');
    grid.style.setProperty('--W', panelW.toFixed(1) + 'px');
    grid.style.setProperty('--H', panelH.toFixed(1) + 'px');
    grid.style.setProperty('--B', band.toFixed(1) + 'px');
    if (entering) return;
    tNow = openTarget();
    setOffset();
    layoutRings();
    draw();
  }
  function draw() { renderer.render(scene, camera); }
  /* dark mode inverts the whole page, so there the lines and the red band are drawn in the colours that invert to theirs */
  function paint() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    bandMat.color.setHex(dark ? 0x0eebf2 : 0xe3211b);
    ink.material.color.setHex(0x181818);
    hullMat.uniforms.ink.value.setScalar(24 / 255);
    draw();
  }
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* rotX and rotY are what the visitor has added by dragging. The rest of the pose comes from how far the page has
     scrolled through the section (pNow, 0 to 1): one and a half turns, ending on the camera's back, with a dip to show
     the top plate on the way, and a slow sway so it is never quite still */
  let rotY = 0, rotX = 0, pNow = 0;
  function pose(now) {
    const sway = reduced ? 0 : Math.sin(now / 2600) * 0.09;
    model.rotation.set(0.24 + rotX + Math.sin(pNow * Math.PI) * 0.26, (reduced ? 0.5 : 0.24) + rotY + pNow * Math.PI * 3 + sway, 0);
  }
  let lastFrame = 0;
  let dragging = false, lastX = 0, lastY = 0;
  let inView = false, started = false, startTime = 0, raf = 0;
  const DRAW_MS = 2600;

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* the pointer has already gone */ }
    canvas.classList.add('is-drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    rotY += (e.clientX - lastX) * 0.009;
    rotX = Math.max(-1.2, Math.min(1.2, rotX + (e.clientY - lastY) * 0.006));
    lastX = e.clientX; lastY = e.clientY;
    if (reduced) { pose(0); draw(); }
  });
  const release = () => { dragging = false; canvas.classList.remove('is-drag'); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  /* ---------- the specs: at rest the camera sits in the middle of the section. When the specs open (hover with a mouse,
     a tap on a touch screen, or keyboard focus) they slide in on the right and the camera glides left into the space
     beside them. It moves by shifting the view, not by resizing the canvas, so the drawing stays steady. Phones keep the
     specs below the camera, so nothing moves there. ---------- */
  const grid = canvas.closest('.pc-grid'), info = grid.querySelector('.pc-info');
  const wide = window.matchMedia ? matchMedia('(min-width:768px)') : { matches: true };
  let cw = 1, ch = 1, tNow = 0, shiftRaf = 0, closeTimer = 0, downX = 0, downY = 0;
  /* how big the camera is in its stage: under half the full fit on a wide stage, leaving room for the particles and rings.
     A phone's stage is narrow, so there the camera is drawn larger, and the ring of particles is drawn tighter around it */
  let BASE = 0.46, SPREAD = 1;
  let ringR = 300, ringReach = 120, ringPitch = 300, sidePanel = 0;
  const openTarget = () => (grid.classList.contains('is-open') && wide.matches ? 1 : 0);
  /* tNow runs 0 (centred) to 1 (beside the specs). Open, the camera moves left by half the panel's width and,
     where the space left is narrower than the canvas is tall (tablets), zooms out so all of it still shows. */
  function setOffset() {
    const pw = info.getBoundingClientRect().width || cw * 0.42;
    const fit = Math.min(1, (cw - pw) * 1.04 / Math.min(cw, ch));
    camera.zoom = BASE * (1 - tNow * (1 - fit));
    const shift = tNow * pw / 2;
    sidePanel = pw;
    if (shift < 0.5) camera.clearViewOffset();
    else camera.setViewOffset(cw, ch, shift, 0, cw, ch);
    camera.updateProjectionMatrix();
  }
  function glide() {
    shiftRaf = 0;
    if (entering) return;
    const target = openTarget();
    tNow += (target - tNow) * (reduced ? 1 : 0.14);
    if (Math.abs(target - tNow) < 0.002) tNow = target;
    setOffset();
    layoutRings();
    draw();
    if (tNow !== openTarget()) shiftRaf = requestAnimationFrame(glide);
  }
  const toggle = grid.querySelector('.pc-toggle'), closeBtn = grid.querySelector('.pc-close');
  function setOpen(open) {
    clearTimeout(closeTimer);
    if (grid.classList.contains('is-open') === open) return;
    grid.classList.toggle('is-open', open);
    if (toggle) toggle.setAttribute('aria-expanded', String(open));
    if (!shiftRaf) shiftRaf = requestAnimationFrame(glide);
  }
  /* the "Nikon Z6 III" button under the camera opens and closes the details; so do the panel's close button and Escape */
  if (toggle) toggle.addEventListener('click', () => {
    if (entering) return;
    const open = !grid.classList.contains('is-open');
    setOpen(open);
    if (open && closeBtn) closeBtn.focus({ preventScroll: true });
  });
  if (closeBtn) closeBtn.addEventListener('click', () => { setOpen(false); if (toggle) toggle.focus({ preventScroll: true }); });
  /* a click or tap on the camera (not a drag) opens the photos */
  let downT = 0;
  canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; downT = performance.now(); });
  canvas.addEventListener('pointerup', (e) => {
    const still = Math.abs(e.clientX - downX) < 7 && Math.abs(e.clientY - downY) < 7 && performance.now() - downT < 600;
    if (still) { enterPhotos(); return; }
  });
  /* keyboard: Enter or Space on the camera opens the photos; Escape closes the details */
  grid.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && grid.classList.contains('is-open')) { setOpen(false); if (toggle) toggle.focus({ preventScroll: true }); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target === canvas) { e.preventDefault(); enterPhotos(); }
  });

  /* ---------- into the photos: one continuous move in three beats. The camera turns round to show its back while the
     view moves in close; its screen lights up with the first photograph of the page; then the view plunges into the
     screen until the photograph fills the window, and the photograph settles into its own place in the grid while the
     other photos come up around it. ---------- */
  let entering = false;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const smooth = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  const lerp = (a, b, k) => a + (b - a) * k;
  function tween(ms, step) {
    return new Promise((done) => {
      const t0 = performance.now();
      (function tick(now) {
        const t = Math.min(1, (now - t0) / ms);
        step(t, t * ms);
        if (t < 1) requestAnimationFrame(tick); else done();
      })(t0);
    });
  }
  /* a point of the model, in pixels within the canvas */
  function onCanvas(x, y, z) {
    model.updateMatrixWorld();
    const v = new Vector3(x, y * SQ, z * SQ + offsetZ).applyMatrix4(model.matrixWorld).project(camera);
    return [(v.x + 1) / 2 * cw, (1 - v.y) / 2 * ch];
  }
  const SCREEN = [[bx(175), by(345)], [bx(478), by(345)], [bx(478), by(523)], [bx(175), by(523)]];
  function photosIn() {
    /* the photo sections after the camera, each one revealed a beat after the one before */
    const secs = [].slice.call(document.querySelectorAll('.ph-sub')).filter((el) => el.id !== 'camera');
    const marks = [];
    secs.forEach((sec, i) => [].slice.call(sec.querySelectorAll('.cs-reveal')).forEach((el, j) => {
      el.classList.remove('in');
      el.style.transitionDelay = (i * 0.32 + Math.min(j, 8) * 0.07).toFixed(2) + 's';
      marks.push(el);
    }));
    return () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const lim = window.innerHeight * 1.05, later = [];
        marks.forEach((el) => { if (el.getBoundingClientRect().top < lim) el.classList.add('in'); else { el.style.transitionDelay = ''; later.push(el); } });
        /* the rest come up as they are scrolled to */
        if (later.length && window.IntersectionObserver) {
          const io = new IntersectionObserver((list) => list.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
          later.forEach((el) => io.observe(el));
        } else later.forEach((el) => el.classList.add('in'));
        setTimeout(() => marks.forEach((el) => { el.style.transitionDelay = ''; }), 2600);
      }));
    };
  }
  function goToPhotos() {
    const first = document.querySelector('.ph-sub:not(#camera)');
    if (!first) return;
    const top = first.getBoundingClientRect().top + window.scrollY - 76;   /* clear of the floating menu bar */
    window.scrollTo({ top, behavior: 'instant' });
    const h = first.querySelector('h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  /* the screen's middle and size in the canvas, for the camera's pose at this moment, seen in the plain view */
  function screenNow() {
    camera.zoom = BASE; camera.clearViewOffset(); camera.updateProjectionMatrix();
    const pts = SCREEN.map(([x, y]) => onCanvas(x, y, ZM - 0.05));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  }
  function place(el, r, radius) {
    el.style.transform = 'translate3d(' + r.x.toFixed(2) + 'px,' + r.y.toFixed(2) + 'px,0)';
    el.style.width = r.w.toFixed(2) + 'px';
    el.style.height = r.h.toFixed(2) + 'px';
    el.style.borderRadius = radius.toFixed(2) + 'px';
  }
  async function enterPhotos(auto) {
    if (entering) return;
    if (reduced) { const show = photosIn(); goToPhotos(); show(); return; }
    entering = true;
    grid.classList.add('is-entering');
    clearTimeout(closeTimer);
    canvas.classList.remove('is-drag');
    /* Use the same responsive image on the camera and in the first gallery slot. */
    const first = document.querySelector('#birds .ph-item:first-child img');
    const pic = document.createElement('img');
    let picOk = false;
    if (first) {
      first.loading = 'eager';
      pic.alt = '';
      pic.sizes = first.sizes;
      pic.srcset = first.srcset;
      pic.src = first.currentSrc || first.src;
      (pic.decode ? pic.decode() : Promise.resolve()).then(() => { picOk = true; }, () => {});
    }
    /* bring the camera to the middle of the window first */
    const r0 = canvas.getBoundingClientRect(), off = r0.top + r0.height / 2 - window.innerHeight / 2;
    if (Math.abs(off) > 30) {
      const from = window.scrollY;
      await tween(420, (t) => window.scrollTo({ top: from + off * ease(t), behavior: 'instant' }));
    }
    grid.classList.remove('is-open');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    /* a phone cannot cancel a flick that is already coasting, and a script cannot stop it either, so the page keeps
       scrolling while the dive plays. The camera's stage is therefore fixed to the screen exactly where it stands now,
       so nothing under it can move it; and the page is told to stop taking touches until the photographs are on screen */
    let lockY = window.scrollY;
    const hold_ = () => { if (Math.abs(window.scrollY - lockY) > 0.5) window.scrollTo({ top: lockY, behavior: 'instant' }); };
    const rootEl = document.documentElement, prevTouch = rootEl.style.touchAction, prevOverflow = rootEl.style.overflow;
    /* a hard flick can have carried the stage partly off the screen: keep it where the whole of it shows */
    const stage = pin.getBoundingClientRect(), stageCss = pin.style.cssText;
    const stageTop = Math.min(Math.max(stage.top, 0), Math.max(0, window.innerHeight - stage.height));
    pin.style.cssText = stageCss + ';position:fixed;z-index:10002;top:' + stageTop + 'px;left:' + stage.left + 'px;width:' + stage.width + 'px;height:' + stage.height + 'px;margin:0';
    /* the stage is see-through, so any page that still moves under it (a flick coasting on) would show round the camera:
       a plain sheet behind it, under the menu bar, hides the page until the photographs are ready */
    const sheet = document.createElement('div');
    sheet.style.cssText = 'position:fixed;inset:0;z-index:10001;background:#ffffff;pointer-events:none';
    document.body.appendChild(sheet);
    rootEl.style.touchAction = 'none';
    if (matchMedia('(pointer:coarse)').matches) rootEl.style.overflow = 'hidden';
    const freeStage = () => { pin.style.cssText = stageCss; sheet.remove(); };
    const x0 = model.rotation.x, y0 = model.rotation.y, t0 = tNow, s0 = swirl, f0 = dustMat.uniforms.fade.value;
    let turn = Math.PI - (((y0 % TAU) + TAU) % TAU);
    if (turn > Math.PI) turn -= TAU;
    if (turn < -Math.PI) turn += TAU;
    /* a tap on a camera that is already facing the right way adds a full flourish; arriving by scrolling does not, as the camera has just turned */
    if (!auto && Math.abs(turn) < 1.2) turn += turn < 0 ? -TAU : TAU;
    /* how far in to go: until the screen, in its final pose, covers the whole window with room to spare */
    const box = canvas.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    model.rotation.set(0, y0 + turn, 0);
    const fin = screenNow();
    model.rotation.set(x0, y0, 0);
    const zMax = Math.max(vw / fin.w, vh / fin.h) * 1.18;
    /* the close-up: the camera's back fills most of the stage, the screen about two fifths of its width (and never
       more than a third of its height, for tall phone screens) */
    const zNear = Math.min(zMax * 0.5, Math.max(1, Math.min(Math.min(cw, vw) * 0.44 / fin.w, ch * 0.3 / fin.h)));
    const mid = { x: box.left + cw / 2, y: box.top + ch / 2 };
    const full = { x: -2, y: -2, w: vw + 4, h: vh + 4 };
    /* the glowing screen, laid over the drawn one */
    const veil = document.createElement('div');
    veil.className = 'pc-veil';
    veil.appendChild(pic);
    veil.appendChild(document.createElement('b'));
    veil.style.visibility = 'hidden';
    document.body.appendChild(veil);
    /* the timeline, in milliseconds: the turn 0-1000; moving in close 250-1150; the screen lights 950-1450;
       the plunge 1450-2200, the last part of which stretches the screen to the window's edges */
    const TURN = 1000, NEAR0 = 250, NEAR1 = 1150, LIT0 = 950, LIT1 = 1450, DIVE1 = 2200, FILL0 = 1820;
    let litFrom = -1;
    /* a camera still drawing itself in finishes its lines during the turn */
    const lines0 = lineGeo.drawRange.count === Infinity ? totalLines : Math.min(totalLines, lineGeo.drawRange.count), outline0 = outlineNow;   /* when the screen starts to light: on time, or as soon as the photograph has loaded */
    await tween(DIVE1, (_, ms) => {
      hold_();
      const kt = ease(Math.min(1, ms / TURN));
      if (lines0 < totalLines || outline0 < 1) {
        const kl = smooth(0, 700, ms);
        lineGeo.setDrawRange(0, Math.floor((lines0 + (totalLines - lines0) * kl) / 2) * 2);
        outlineNow = outline0 + (1 - outline0) * kl; setOutline();
      }
      tNow = t0 * (1 - smooth(0, NEAR0, ms));
      model.rotation.set(x0 * (1 - kt), y0 + turn * kt, 0);
      dustMat.uniforms.swirl.value = s0 + kt * 0.8;
      dustMat.uniforms.fade.value = f0 * (1 - smooth(0, 800, ms));
      if (ms < NEAR0) { setOffset(); draw(); return; }
      /* zoom grows on a log scale, so equal times feel like equal steps; the screen is kept in the middle of the canvas */
      const kn = ease(Math.min(1, (ms - NEAR0) / (NEAR1 - NEAR0)));
      const u = Math.min(1, Math.max(0, (ms - LIT1) / (DIVE1 - LIT1)));
      const kp = u * u * (1.6 - 0.6 * u);   /* starts gently, ends fastest: a plunge */
      const z = Math.exp(Math.log(zNear) * kn + Math.log(zMax / zNear) * kp);
      const sc = screenNow(), centre = smooth(NEAR0, NEAR1, ms);
      camera.zoom = BASE * z;
      camera.setViewOffset(cw, ch, (sc.cx - cw / 2) * z * centre, (sc.cy - ch / 2) * z * centre, cw, ch);
      camera.updateProjectionMatrix();
      draw();
      if (ms < LIT0) return;
      /* the screen lights up with the photograph, then reaches out to the edges of the window */
      veil.style.visibility = '';
      const sw = sc.w * z, sh = sc.h * z;
      let r = { x: mid.x - sw / 2, y: mid.y - sh / 2, w: sw, h: sh };
      const x1 = Math.max(r.x, full.x), y1 = Math.max(r.y, full.y);
      r = { x: x1, y: y1, w: Math.min(r.x + r.w, full.x + full.w) - x1, h: Math.min(r.y + r.h, full.y + full.h) - y1 };
      const m = smooth(FILL0, DIVE1, ms);
      /* The iPhone toolbar can change the viewport during a flick. */
      full.w = window.innerWidth + 4;
      full.h = window.innerHeight + 4;
      place(veil, { x: lerp(r.x, full.x, m), y: lerp(r.y, full.y, m), w: lerp(r.w, full.w, m), h: lerp(r.h, full.h, m) }, 4 * (1 - m));
      if (picOk && litFrom < 0) litFrom = ms;
      pic.style.opacity = litFrom < 0 ? '0' : smooth(litFrom, litFrom + Math.max(220, LIT1 - litFrom), ms).toFixed(3);
      veil.style.setProperty('--glare', (1 - m).toFixed(3));
    });
    swirl = s0 + 0.8;
    await sleep(90);
    /* Cover the page even if the photograph hasn't finished loading. Restore the
       scrolling viewport before measuring, while the full-screen image hides reflow. */
    veil.style.backgroundColor = '#fff';
    veil.style.boxShadow = 'none';
    if (picOk) pic.style.opacity = '1';
    const show = photosIn();
    canvas.style.visibility = 'hidden';
    freeStage();
    rootEl.style.overflow = prevOverflow;
    goToPhotos();
    lockY = window.scrollY;
    const item = first && first.closest('.ph-item');
    if (item) {
      item.style.transition = 'none';
      item.classList.add('in');
    }
    show();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    hold_();
    const target = first && first.getBoundingClientRect();
    if (target && picOk && target.width > 20 && target.bottom > 0 && target.top < window.innerHeight) {
      /* Keep just one owl visible until both frames coincide. Follow layout
         changes during the landing rather than snapping to a stale rectangle. */
      item.style.visibility = 'hidden';
      pic.style.opacity = '1';
      await tween(760, (t) => {
        hold_();
        const rect = first.getBoundingClientRect();
        const k = ease(t);
        place(veil, { x: lerp(full.x, rect.left, k), y: lerp(full.y, rect.top, k), w: lerp(full.w, rect.width, k), h: lerp(full.h, rect.height, k) }, 0);
      });
      item.style.visibility = '';
    } else {
      /* without the photograph, the screen simply fades away */
      veil.style.transition = 'opacity .5s ease';
      veil.style.opacity = '0';
      await sleep(520);
    }
    if (item) item.style.transition = '';
    veil.remove();
    rootEl.style.touchAction = prevTouch;
    /* put the camera back as it was, ready for when the visitor scrolls back up */
    rotX = 0; rotY = 0; tNow = 0; pNow = progress();
    started = true; startTime = performance.now() - DRAW_MS;   /* the drawing is complete; it does not draw itself in again */
    grid.classList.remove('is-entering');
    setOffset();
    layoutRings();
    pose(performance.now()); draw();
    canvas.style.visibility = '';
    entering = false;
    wake();
  }

  /* ---------- the pinned stage ---------- */
  /* how far the page has scrolled through the section: 0 as the stage pins, 1 as it lets go */
  const pin = section.querySelector('.pc-pin');
  /* browsers too old for overflow:clip cannot pin the stage with CSS on this page, so there it is carried down by hand */
  const carry = !reduced && !(window.CSS && CSS.supports && CSS.supports('overflow-x', 'clip'));
  const END = 0.9;   /* the turning and the rings are done by this far through the scroll; the rest is held for the dive */
  function progress() {
    /* the stage sticks at pinTop from the top of the window (0 on a wide screen) and is pin.offsetHeight tall */
    const r = section.getBoundingClientRect(), span = r.height - pin.offsetHeight, pinTop = parseFloat(getComputedStyle(pin).top) || 0;
    if (carry && span > 0) pin.style.transform = 'translateY(' + Math.min(span, Math.max(0, pinTop - r.top)).toFixed(1) + 'px)';
    return span > 0 ? Math.min(1, Math.max(0, (pinTop - r.top) / (span * END))) : 0;
  }
  /* the rings: the whole stack rides up through the stage as the page scrolls, from below the bottom edge to above the
     top one, while each ring turns on its own axis, neighbours in opposite directions. Both layers (behind and in front
     of the camera) are moved alike. When the details panel is open the rings move left with the camera. */
  const stacks = [].slice.call(grid.querySelectorAll('.pc-stack'));
  const rings = stacks.map((st) => [].slice.call(st.querySelectorAll('.pc-ring')));
  let clock = 0, swirl = 0, energy = 0, lastScroll = window.scrollY;
  function layoutRings() {
    if (!stacks.length || reduced) return;
    /* the far side of a ring shows nearer the middle of the stage than its near side, so start and end well clear */
    const n = rings[0].length, from = ch * 0.64 + ringReach, to = -ringPitch * (n - 1) - ch * 0.64 - ringReach;
    const k = Math.min(1, Math.max(0, (pNow - 0.03) / 0.94));
    const y = from + (to - from) * k, x = -tNow * sidePanel / 2;
    for (let l = 0; l < stacks.length; l++) {
      stacks[l].style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      for (let i = 0; i < n; i++) {
        const turn = (i % 2 ? -1 : 1) * (clock * 6 + pNow * 540) + i * 23;
        const away = Math.abs(y + i * ringPitch) > ch * 0.72 + ringReach;   /* out of sight: skip it */
        if (rings[l][i].hidden !== away) rings[l][i].hidden = away;
        if (!away) rings[l][i].style.transform = 'translateY(' + (i * ringPitch).toFixed(1) + 'px) rotateY(' + turn.toFixed(2) + 'deg)';
      }
    }
  }
  /* the dive: when the page has been scrolled to the end of the stage, the same zoom that a tap starts plays by itself, once.
     It only counts when the visitor scrolled up to it (a jump from a link or a search result, or scrolling back up, does not
     start it), and it is armed again only after they have scrolled back well away from the end. While it plays, the page does
     not scroll. */
  let armed = true, prevTarget = progress();
  const hold = (e) => { if (entering && e.cancelable) e.preventDefault(); };
  window.addEventListener('wheel', hold, { passive: false });
  window.addEventListener('touchmove', hold, { passive: false });
  function checkEnd(target) {
    if (target < 0.8) armed = true;
    if (armed && !entering && !reduced && prevTarget < 0.98 && target >= 0.98 && section.getBoundingClientRect().bottom > window.innerHeight * 0.15) {
      armed = false;
      enterPhotos(true);
    }
    prevTarget = target;
  }
  function frame(now) {
    raf = 0;
    if (!inView || document.hidden || entering) return;
    if (!started) { started = true; startTime = now; lastFrame = now; }
    if (!reduced) {
      const dt = Math.min(now - lastFrame, 50) / 1000;
      lastFrame = now;
      const p = Math.min(1, (now - startTime) / DRAW_MS);
      lineGeo.setDrawRange(0, Math.floor((1 - Math.pow(1 - p, 2.2)) * totalLines / 2) * 2);
      const o = Math.min(1, Math.max(0, (p - 0.55) / 0.45));
      if (o !== outlineNow) { outlineNow = o; setOutline(); }
      /* follow the scroll a little behind it, so the turning feels weighted */
      const target = progress();
      checkEnd(target);
      if (entering) return;
      pNow += (target - pNow) * 0.1;
      if (Math.abs(target - pNow) < 0.0003) pNow = target;
      /* scrolling stirs the particles */
      const moved = Math.abs(window.scrollY - lastScroll);
      lastScroll = window.scrollY;
      energy += (Math.min(1, moved / 45) - energy) * 0.07;
      clock += dt;
      swirl += dt * (0.09 + energy * 1.5);
      const u = dustMat.uniforms;
      u.time.value = clock; u.swirl.value = swirl; u.spread.value = SPREAD * (1 + energy * 0.16);
      u.fade.value = Math.min(1, Math.max(0, (p - 0.3) / 0.6));
      layoutRings();
    }
    pose(now);
    draw();
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && inView && !document.hidden) raf = requestAnimationFrame(frame); }

  new IntersectionObserver((en) => { inView = en[0].isIntersecting; wake(); }, { threshold: 0.2 }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  else window.addEventListener('resize', resize);

  /* phones: a hard flick would carry the page through the whole camera section in a moment, so the turning, the rings and
     the dive could not play. While a finger is on the screen, or a flick is still coasting, the page may not move faster
     than MAXV pixels a second while this section is on screen. A tap on a link lifts the limit, so jumps are not slowed. */
  if (!reduced && window.matchMedia && matchMedia('(pointer:coarse)').matches) {
    const MAXV = 2000;
    let flicking = false, idle = 0, lastY = window.scrollY, lastT = performance.now();
    const touching = () => { flicking = true; clearTimeout(idle); };
    window.addEventListener('touchstart', touching, { passive: true });
    window.addEventListener('touchmove', touching, { passive: true });
    window.addEventListener('touchend', () => { clearTimeout(idle); idle = setTimeout(() => { flicking = false; }, 3500); }, { passive: true });
    window.addEventListener('click', () => { flicking = false; }, true);
    window.addEventListener('scroll', () => {
      const now = performance.now(), dt = Math.min(64, Math.max(1, now - lastT));
      let y = window.scrollY;
      if (flicking && !entering) {
        const r = section.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          const max = MAXV * dt / 1000, dy = y - lastY;
          if (Math.abs(dy) > max) { y = lastY + Math.sign(dy) * max; window.scrollTo({ top: y, behavior: 'instant' }); }
        }
      }
      lastY = y; lastT = now;
    }, { passive: true });
  }

  /* wait for the loading animation to open, so the lines don't draw behind it */
  (function holdForLoader() {
    if (document.documentElement.hasAttribute('data-hb-wait')) { setTimeout(holdForLoader, 100); return; }
    resize();
    pNow = progress();
    pose(performance.now());
    layoutRings();
    paint();
    wake();
  })();
}
