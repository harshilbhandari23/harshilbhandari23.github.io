/* The HB logo at the top of the homepage.

   It runs through the logo's versions (the original, then Design, Fine Arts, Photography and Research). The logo
   stays flat and its outline stays still. The black behaves like a liquid inside the logo's pieces, as if they were
   tubes: at each change it drains out of the parts that turn grey, pulling back towards where it is needed next, and
   runs into the parts that turn black from the nearest black, splitting to go both ways round a ring and joining up
   on the far side. It never shows outside the pieces. It changes by itself every few seconds; a click or tap opens the displayed section, and the word under it ("Explore …") changes with it; on hover the logo grows a little (in index.html's CSS). While changing into Design the logo turns a
   quarter turn, so its black arch reads as a D, and while changing into Research it flips over; both turn back
   for the version after.

   The plain logo stays in the page underneath: it is what shows without WebGL, while this loads, and for visitors
   who reduce motion. */
import {
  CanvasTexture, DataTexture, DoubleSide, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene,
  ShaderMaterial, Vector2, WebGLRenderer
} from '/vendor/three.module.min.js';

const LOGOS = ['hb', 'hb-design', 'hb-fine-arts', 'hb-photography', 'hb-research'];
const WORDS = ['All Work', 'Design', 'Fine Arts', 'Photography', 'Research'];   /* under the logo, after "Explore" */
const HOLD = 2.4, CHANGE = 3.5;     /* seconds each version rests, and how long the liquid takes to move into the next */
const TW = 1200, TH = 1520, LW = 840; /* each version is drawn LW wide in the middle of a TW x TH picture */
const GW = 150, GH = 190;           /* the coarser grid the liquid's paths are worked out on */
const FILL = 1.18;                  /* the picture's height against the box's, so the logo itself fills 86% of it */
/* how each version is turned: Design a quarter turn clockwise, so its black arch stands up as a D; Research flipped */
const TURN = [0, -Math.PI / 2, 0, 0, 0], FLIP = [1, 1, 1, 1, -1];

const box = document.querySelector('.ph-logo');
const canvas = box && box.querySelector('canvas');
const calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
if (canvas && !calm) start().catch(() => {});   /* any failure leaves the plain logo in place */

/* one version: its picture for the screen, and on the coarse grid which cells are logo and which are black */
function version(name) {
  return new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = TW; c.height = TH;
      const lh = LW * 110.35 / 83.88;   /* the logos' own proportions (their viewBox) */
      c.getContext('2d').drawImage(img, (TW - LW) / 2, (TH - lh) / 2, LW, lh);
      const g = document.createElement('canvas');
      g.width = GW; g.height = GH;
      const gx = g.getContext('2d');
      gx.drawImage(c, 0, 0, GW, GH);
      const px = gx.getImageData(0, 0, GW, GH).data, shape = new Uint8Array(GW * GH), ink = new Uint8Array(GW * GH);
      for (let i = 0; i < GW * GH; i++) {
        shape[i] = px[i * 4 + 3] > 90 ? 1 : 0;
        ink[i] = px[i * 4 + 3] > 90 && px[i * 4] < 110 ? 1 : 0;
      }
      const t = new CanvasTexture(c);
      t.premultiplyAlpha = true;
      done({ tex: t, shape, ink });
    };
    img.onerror = fail;
    img.src = '/images/mine/' + name + '.svg';
  });
}

/* distance from the given cells, travelling only through cells where inside is set (all cells when it is null).
   Steps cost 2 straight and 3 diagonal, so a queue per distance (Dial's method) finds the shortest ways quickly. */
function reach(from, inside) {
  const n = GW * GH, dist = new Int32Array(n).fill(1 << 30), queue = [];
  for (const i of from) dist[i] = 0;
  queue[0] = from.slice();
  const steps = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
  for (let d = 0; d < queue.length; d++) {
    const now = queue[d];
    if (!now) continue;
    for (let q = 0; q < now.length; q++) {
      const i = now[q];
      if (dist[i] !== d) continue;
      const x = i % GW, y = (i / GW) | 0;
      for (let s = 0; s < 8; s++) {
        const nx = x + steps[s][0], ny = y + steps[s][1];
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx, nd = d + steps[s][2];
        if ((inside && !inside[j]) || nd >= dist[j]) continue;
        dist[j] = nd;
        (queue[nd] || (queue[nd] = [])).push(j);
      }
    }
    queue[d] = null;
  }
  return dist;
}

/* the separate pieces of the logo: each cell's piece number, or -1 */
function pieces(shape) {
  const id = new Int32Array(GW * GH).fill(-1);
  let count = 0;
  for (let s = 0; s < GW * GH; s++) {
    if (!shape[s] || id[s] >= 0) continue;
    const stack = [s];
    id[s] = count;
    while (stack.length) {
      const i = stack.pop(), x = i % GW, y = (i / GW) | 0;
      for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + sx, ny = y + sy, j = ny * GW + nx;
        if (nx >= 0 && ny >= 0 && nx < GW && ny < GH && shape[j] && id[j] < 0) { id[j] = count; stack.push(j); }
      }
    }
    count++;
  }
  return { id, count };
}

/* for the change from version a to b, over every piece, each from 0 to 1 (blue is how far from the piece's wall):
   red, for black that goes: it clears from the far end first, pulling back towards where black will be;
   green, for black that comes: it runs in from the nearest black there already, spreading both ways */
/* average each cell with its neighbours in the same piece, a few times over:
   the grid's step costs leave kinks and stair-steps that would make the liquid's front move mechanically */
function soften(f, id, passes) {
  let src = Float32Array.from(f), dst = new Float32Array(f.length);   /* own buffers: the input may hold whole numbers only */
  for (let k = 0; k < passes; k++) {
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = y * GW + x, p = id[i];
      if (p < 0) { dst[i] = src[i]; continue; }
      let sum = 0, w = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue;
        const j = yy * GW + xx;
        if (id[j] === p && src[j] < 1e8) { sum += src[j]; w++; }
      }
      dst[i] = w ? sum / w : src[i];
    }
    [src, dst] = [dst, src];
  }
  return src;
}

/* the pieces, plus the empty cells that lie on a short crossing between two different pieces: the gaps the liquid may cross */
const GAP = 28;   /* in reach's units, 2 a cell: crossings up to about 14 cells (11 logo units) */
function bridges(shape, id, count) {
  const n = GW * GH, way = Uint8Array.from(shape);
  const first = new Int32Array(n).fill(1 << 30), second = new Int32Array(n).fill(1 << 30);
  for (let p = 0; p < count; p++) {
    const own = [];
    for (let i = 0; i < n; i++) if (id[i] === p) own.push(i);
    const d = reach(own, null);
    for (let i = 0; i < n; i++) {
      if (d[i] < first[i]) { second[i] = first[i]; first[i] = d[i]; } else if (d[i] < second[i]) second[i] = d[i];
    }
  }
  for (let i = 0; i < n; i++) if (!shape[i] && first[i] + second[i] <= GAP) way[i] = 1;
  return way;
}

function paths(a, b) {
  const n = GW * GH, shape = new Uint8Array(n);
  for (let i = 0; i < n; i++) shape[i] = a.shape[i] | b.shape[i];
  const { id, count } = pieces(shape);
  /* it is one liquid: its path may cross the narrow gap where two pieces nearly meet (nothing is drawn there),
     so black leaves one piece where it is closest to the next and carries on in that one */
  const way = bridges(shape, id, count);
  const towards = (ink) => {
    const seeds = [];
    for (let i = 0; i < n; i++) if (way[i] && ink[i]) seeds.push(i);
    return reach(seeds, way);
  };
  const toB = soften(towards(b.ink), id, 6), fromA = soften(towards(a.ink), id, 6);
  /* how far each cell is from the piece's wall, as a share of the widest: the liquid's front leads in the middle */
  const out = [];
  for (let i = 0; i < n; i++) if (!shape[i]) out.push(i);
  const wall = soften(reach(out, null), id, 3), maxWall = new Float32Array(count);
  for (let i = 0; i < n; i++) if (id[i] >= 0) maxWall[id[i]] = Math.max(maxWall[id[i]], wall[i]);
  /* one scale for the whole logo, so black reaches near places first and far ones later, as one liquid travelling */
  let go = 0, come = 0;
  for (let i = 0; i < n; i++) {
    if (id[i] < 0) continue;
    if (a.ink[i] && !b.ink[i] && toB[i] < 1e8) go = Math.max(go, toB[i]);
    if (b.ink[i] && !a.ink[i] && fromA[i] < 1e8) come = Math.max(come, fromA[i]);
  }
  const maxGo = new Float32Array(count).fill(go), maxCome = new Float32Array(count).fill(come);
  const data = new Uint8Array(n * 4);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, o = ((GH - 1 - y) * GW + x) * 4, p = id[i];   /* textures run bottom to top */
    data[o] = p >= 0 && maxGo[p] ? Math.min(255, (toB[i] / maxGo[p]) * 255) : 255;
    data[o + 1] = p >= 0 && maxCome[p] ? Math.min(255, (fromA[i] / maxCome[p]) * 255) : 255;
    data[o + 2] = p >= 0 ? Math.min(255, (wall[i] / maxWall[p]) * 255) : 0;
    // Interpolate travel distances only within the silhouette.
    if (p < 0) data[o] = data[o + 1] = 0;
    data[o + 3] = p < 0 ? 0 : 255;
  }
  const t = new DataTexture(data, GW, GH, RGBAFormat);
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

const vertex = /* glsl */`
  uniform vec2 uFit;
  uniform float uTurn, uFlip, uScale;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec2 p = position.xy * vec2(${(TW / TH).toFixed(5)}, 1.0);   /* the picture, 1 high, centred */
    float depth = p.x * sin(uFlip);
    p.x *= cos(uFlip);
    p = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn)) * p;
    gl_Position = vec4(p * uFit * uScale, 0.0, 1.0 + depth * 0.42);
  }`;

const fragment = /* glsl */`
  uniform sampler2D uA, uB, uPath;
  uniform float uP;
  varying vec2 vUv;

  /* how black a point is: the pictures hold black and grey (#c4c4c4) with their alpha multiplied in */
  float ink(vec4 c) { return step(0.001,c.a) * smoothstep(0.35, 0.65, 1.0 - c.r / max(c.a * 0.7686, 0.001)); }
  float smootherstep(float a, float b, float x) { x = clamp((x - a) / (b - a), 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }

  void main() {
    vec2 uv = vUv;

    vec4 ca = texture2D(uA, uv), cb = texture2D(uB, uv);
    float a = ink(ca), b = ink(cb);
    vec4 field = texture2D(uPath, uv);
    vec3 path = field.rgb / max(field.a, 0.001);

    /* like liquid in a tube, the front leads in the middle and drags at the walls */
    float drag = 0.07 * (1.0 - path.b * (2.0 - path.b));
    /* the leaving black pulls back first, the arriving black runs in a little later; both speed up and settle */
    float go = mix(1.15, -0.15, smootherstep(0.0, 0.86, uP));
    float come = mix(-0.15, 1.15, smootherstep(0.14, 1.0, uP));
    float lv = go - (path.r + 0.07 - drag),   /* leaving runs the other way, so its middle leads the other way too */
          av = come - (path.g + drag);
    float stays = a * b;
    float leaving = a * (1.0 - b) * smoothstep(-1.0, 1.0, lv / max(fwidth(lv), 0.011));
    float arriving = b * (1.0 - a) * smoothstep(-1.0, 1.0, av / max(fwidth(av), 0.011));
    float k = max(stays, max(leaving, arriving));

    /* only inside the pieces, which themselves stay where they are */
    float shape = mix(ca.a, cb.a, smootherstep(0.18, 0.82, uP));
    vec3 rgb = mix(vec3(0.7686), vec3(0.0), k);
    gl_FragColor = vec4(rgb * shape, shape);
  }`;

async function start() {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const vs = await Promise.all(LOGOS.map(version));
  const way = [];   /* the liquid's paths for each change, worked out shortly before it is needed */
  const ready = (i) => way[i] || (way[i] = paths(vs[i], vs[(i + 1) % vs.length]));

  const fit = new Vector2(1, 1);
  const mat = new ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment,
    uniforms: {
      uA: { value: vs[0].tex }, uB: { value: vs[1].tex }, uPath: { value: ready(0) }, uP: { value: 0 },
      uScale: { value: 1 }, uFit: { value: fit }, uTurn: { value: 0 }, uFlip: { value: 1 }
    },
    side: DoubleSide,   /* flipped, the picture shows its back */
    extensions: { derivatives: true }
  });
  const scene = new Scene();
  scene.add(new Mesh(new PlaneGeometry(1, 1), mat));
  const eye = new OrthographicCamera();   /* unused by the shader, which places the picture itself */

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    fit.set(2 * FILL * h / w, 2 * FILL);   /* from picture units (1 high) to the box, keeping its proportions */
  }
  new ResizeObserver(size).observe(box);
  size();

  let phase = 0, at = 0;
  const destinations = ['#work','/design/','/fine-arts/','/photography/','/publications/'];

  /* ---------- the word under the logo ---------- */
  const word = document.querySelector('.ph-explore b');
  let shown = 0;
  function say(text) {
    if (!word) {
      box.href = destinations[WORDS.indexOf(text)] === '#work' ? '/#work' : destinations[WORDS.indexOf(text)];
      box.setAttribute('aria-label', 'Explore ' + text);
      return;
    }
    const out = word.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-20%)' }],
      { duration: 180, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    out.finished.then(() => {
      const first = document.createElement('i');
      first.textContent = text[0];
      word.replaceChildren(first, text.slice(1));
      const href = destinations[WORDS.indexOf(text)];
      box.setAttribute('href', href);
      box.setAttribute('aria-label', 'Explore ' + text);
      word.closest('a').setAttribute('href', href);
      word.animate([{ opacity: 0, transform: 'translateY(20%)' }, { opacity: 1, transform: 'none' }],
        { duration: 410, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
      out.cancel();
    }, () => {});
  }

  /* ---------- running ---------- */
  let inView = true, raf = 0, last = 0;
  new IntersectionObserver((en) => { inView = en[0].isIntersecting; if (inView && !raf) raf = requestAnimationFrame(frame); }).observe(box);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf) raf = requestAnimationFrame(frame); });
  // A shared clock keeps rotation and ink in sync across refresh rates.
  function ease(t) {
    t = Math.min(1, Math.max(0, t));
    return t*t*t*(10 + t*(-15 + t*6));
  }

  function frame(now) {
    raf = 0;
    if (!inView || document.hidden) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;

    phase += dt;
    if (phase >= HOLD + CHANGE) {
      phase -= HOLD + CHANGE;
      at = (at + 1) % vs.length;
      mat.uniforms.uA.value = vs[at].tex;
      mat.uniforms.uB.value = vs[(at + 1) % vs.length].tex;
      mat.uniforms.uPath.value = ready(at);
      setTimeout(() => ready((at + 1) % vs.length), 300);
    }
    const p = Math.max(0, (phase - HOLD) / CHANGE), nb = (at + 1) % vs.length;
    mat.uniforms.uP.value = p;
    const want = p > 0.45 ? nb : at;   /* the word changes halfway through the liquid's move */
    if (want !== shown) { shown = want; say(WORDS[want]); }
    const turn = ease((p - 0.16) / 0.68);
    const flip = ease((p - 0.21) / 0.58);
    mat.uniforms.uTurn.value = TURN[at] + (TURN[nb] - TURN[at]) * turn;
    mat.uniforms.uFlip.value = Math.PI * (1 - FLIP[at] + (FLIP[at] - FLIP[nb]) * flip) / 2;
    // Leave space for the corners at the widest point of the turn.
    const scale = 1 - 0.165 * Math.abs(Math.sin(2 * mat.uniforms.uTurn.value));
    mat.uniforms.uScale.value = scale;

    renderer.render(scene, eye);
    if (!box.classList.contains('is-live')) box.classList.add('is-live');
  }
  raf = requestAnimationFrame(frame);
}
