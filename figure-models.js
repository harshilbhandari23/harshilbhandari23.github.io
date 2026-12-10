/* The four line-art models on the homepage: Design, Fine Arts, Photography and Research.
   Each is built from parts that rest close to the ground (a flat top view) and move to their places in 3D
   as t goes from 0 to 1. Units are "plan" units: x to the right, y towards the viewer, z up; each model
   stays within about -100..100 across and -82..82 deep. work-3d.js shows them. */
import { Group } from '/vendor/three.module.min.js';
import {
  Part, INK, ORANGE, GUIDE, SOFT, WHITE, PI, TAU, rect, rrect, oval, arc, smooth, bez, at, grow, add, sub, mul, mix, norm, frame, textWidth, outline, colourOutlines
} from '/line-kit.js?v=6e632a4e54';
import { buildNikon } from '/camera-model.js?v=c43b3ccb46';

export { outline };

/* a model being assembled: parts, and what each does as it lifts */
function stage() {
  const root = new Group(), parts = [], moves = [];
  return {
    root,
    /* rest: how far the part is moved in the flat view. lifted: how far once in 3D */
    part(rest = 0, move, lifted = 0) {
      const p = new Part(root);
      parts.push(p);
      if (rest || lifted) moves.push((t) => p.place(0, 0, rest + (lifted - rest) * t));
      if (move) moves.push((t) => move(p, t));
      return p;
    },
    /* a part that grows up from the height z0 */
    grower(z0 = 0, least = 0.04, hideBelow = 0) {
      return this.part(0, (p, t) => {
        const s = least + (1 - least) * t;
        p.group.scale.y = Math.max(0.001, s);
        p.group.position.y = z0 * (1 - s);
        p.group.visible = t >= hideBelow;
      });
    },
    move(fn) { moves.push(fn); },
    done() {
      parts.forEach((p) => p.build());
      return {
        root,
        update(t) {
          moves.forEach((m) => m(t));
          parts.forEach((p) => p.colour(t));      /* black and white when flat, in colour once lifted */
          colourOutlines(t);
        }
      };
    }
  };
}

/* repeatable scatter, for ripples, grain and lines of text */
function dice(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
const box = (p, x, y, w, h, r, z, color = INK) => p.loop(rrect(x, y, w, h, r), z, color);
const circle = (p, x, y, r, z, color = INK, ry = r) => p.loop(oval(x, y, r, ry, 28), z, color);
const disc = (p, x, y, r, z, color, ry = r) => p.patch(oval(x, y, r, ry, 28), z, color);

/* =====================================================================================================
   01 Design: a phone whose screen comes apart into layout grid, content and actions, with the pen tool,
   a stylus, a fan of colour swatches, a type specimen and a cursor
   ===================================================================================================== */
function design() {
  const S = stage();
  const X = -92, Y = -80, W = 84, H = 160;

  /* ---------- the phone ---------- */
  const phone = S.part();
  phone.prism(rrect(X, Y, W, H, 15, 10), 0, 8, { bevel: 1.6, edge: 24 });
  phone.patch(rrect(X + 3.2, Y + 3.2, W - 6.4, H - 6.4, 12), 8.1, '#f8fafc');
  box(phone, X + 3.2, Y + 3.2, W - 6.4, H - 6.4, 12, 8.3);
  box(phone, X + 4.6, Y + 4.6, W - 9.2, H - 9.2, 10.8, 8.3, GUIDE);
  phone.patch(rrect(X + W / 2 - 13, Y + 7.5, 26, 8, 4), 8.35, INK);
  circle(phone, X + W / 2 + 7, Y + 11.5, 2.3, 8.55, WHITE);
  circle(phone, X + W / 2 + 7, Y + 11.5, 0.9, 8.55, WHITE);
  phone.ribbon([[X + W / 2 - 8, Y + 5], [X + W / 2 + 8, Y + 5]], 8.35, 0.8, SOFT);
  /* side keys */
  [[X + W - 1, -44, 24], [X - 2, -54, 8], [X - 2, -40, 15], [X - 2, -21, 15]].forEach((k) => phone.prism(rrect(k[0], k[1], 3, k[2], 1.4, 4), 2.4, 5.6));
  [-64, 62].forEach((y) => [X - 0.2, X + W + 0.2].forEach((x) => { phone.line([[x, y, 1.6], [x, y, 6.4]]); phone.line([[x, y + 2, 1.6], [x, y + 2, 6.4]]); }));
  /* charging port, speaker and screws on the bottom edge */
  const end = Y + H + 0.2, mid = X + W / 2, onEnd = (list) => list.map((q) => [q[0], end, q[1]]);
  phone.line(onEnd(rrect(mid - 6, 2.6, 12, 2.8, 1.4)), INK, true);
  phone.line(onEnd(rrect(mid - 4.4, 3.5, 8.8, 1, 0.5)), GUIDE, true);
  [-1, 1].forEach((s) => {
    phone.line(onEnd(oval(mid + s * 9, 4, 0.9, 0.9, 10)), INK, true);
    for (let i = 0; i < 5; i++) phone.line(onEnd(oval(mid + s * (13 + i * 3), 4, 0.85, 0.85, 10)), INK, true);
  });

  /* ---------- layer 1: the layout grid ---------- */
  const g = S.part(-23, null, -5);
  g.patch(rrect(X + 6, Y + 19, W - 12, H - 25, 4), 32, '#c7d2fe', 0.22);
  const gx0 = X + 6, gx1 = X + W - 6, gy0 = Y + 19, gy1 = Y + H - 6;
  [[[gx0, gy0], [gx1, gy0]], [[gx1, gy0], [gx1, gy1]], [[gx1, gy1], [gx0, gy1]], [[gx0, gy1], [gx0, gy0]]].forEach((e) => g.dash([...e[0], 32.2], [...e[1], 32.2], SOFT, 2.4, 1.8));
  for (let i = 0; i < 4; i++) box(g, gx0 + 4 + i * 17, gy0 + 3, 13, gy1 - gy0 - 6, 0.4, 32.25, '#a5b4fc');
  for (let y = gy0 + 10; y < gy1 - 4; y += 7.5) g.line([[gx0 + 1.5, y, 32.2], [gx1 - 1.5, y, 32.2]], '#dbe1f6');
  for (let i = 0; i <= 40; i++) g.line([[gx0 - 0.2, gy0 + i * 3.3, 32.2], [gx0 - (i % 5 ? 1.8 : 3.4), gy0 + i * 3.3, 32.2]], SOFT);
  for (let i = 0; i < 3; i++) {
    const a = gx0 + 17 + i * 17, b = a + 4;
    g.line([[a, gy1 + 2.4, 32.2], [b, gy1 + 2.4, 32.2]], ORANGE);
    [a, b].forEach((x) => g.line([[x, gy1 + 1, 32.2], [x, gy1 + 3.8, 32.2]], ORANGE));
  }
  g.text('8', [gx0 + 19, gy1 + 8.6, 32.2], 3.2, { color: ORANGE, align: 'center' });

  /* ---------- layer 2: the content ---------- */
  const c = S.part(-48.5, null, -13);
  const Z = 58, T = 60.25;
  const card = (x, y, w, h, r = 4) => c.prism(rrect(x, y, w, h, r, 4), Z, Z + 2, { bevel: 0.5 });
  /* status bar */
  card(X + 7, Y + 18.6, W - 14, 9.4, 3);
  c.text('9:41', [X + 11, Y + 25.4, T], 4, { weight: 0.55 });
  for (let i = 0; i < 4; i++) c.patch(rect(X + W - 33 + i * 2.2, Y + 25.2 - 1.4 - i * 1.1, 1.4, 1.4 + i * 1.1), T, INK);
  [1.4, 2.9, 4.4].forEach((r) => c.path(arc(X + W - 21, Y + 25.4, r, -PI * 0.76, -PI * 0.24, 10), T));
  box(c, X + W - 16.4, Y + 21.2, 7.6, 4.2, 1.2, T);
  c.patch(rect(X + W - 15.4, Y + 22.2, 4.6, 2.2), T, INK);
  c.line([[X + W - 8, Y + 22.4, T], [X + W - 8, Y + 24.2, T]]);
  /* header */
  c.prism(oval(X + 14.5, Y + 36, 6, 6, 28), Z, Z + 3);
  circle(c, X + 14.5, Y + 34.2, 2.1, Z + 3.25);
  c.path(arc(X + 14.5, Y + 40.4, 3.7, -PI, 0, 14, 3.4), Z + 3.25);
  c.text('ECOVERSE', [X + 23, Y + 36.4, T], 4.6, { weight: 0.8 });
  c.ribbon([[X + 23, Y + 40.2], [X + 46, Y + 40.2]], T, 0.9, GUIDE);
  card(X + W - 20, Y + 30.5, 12, 11, 3);
  [33.6, 36, 38.4].forEach((y) => c.ribbon([[X + W - 17.4, Y + y], [X + W - 10.6, Y + y]], T, 0.8, INK));

  /* picture card */
  card(X + 8, Y + 45, W - 16, 47, 5);
  const px = X + 11, py = Y + 48, pw = W - 22, base = py + 29;
  c.patch(rrect(px, py, pw, 29, 3), T - 0.1, '#fff7ed');
  disc(c, px + 11, py + 8.4, 3.8, T, '#fb923c');
  circle(c, px + 11, py + 8.4, 3.8, T + 0.1, ORANGE);
  for (let i = 0; i < 10; i++) { const a = TAU * i / 10; c.line([[px + 11 + Math.cos(a) * 5.2, py + 8.4 + Math.sin(a) * 5.2, T], [px + 11 + Math.cos(a) * 7, py + 8.4 + Math.sin(a) * 7, T]], ORANGE); }
  const ridge = [[px, base - 5], [px + 15, base - 19], [px + 24, base - 11], [px + 40, base - 25], [px + 51, base - 13], [px + 55, base - 16], [px + pw, base - 8]];
  c.patch(ridge.concat([[px + pw, base], [px, base]]), T + 0.05, '#e2e8f0');
  c.path(ridge, T + 0.3);
  c.path([[px + 35.4, base - 20.6], [px + 37.6, base - 19.4], [px + 39.6, base - 21.2], [px + 41.8, base - 19], [px + 44.4, base - 20.1]], T + 0.3);
  c.path([[px + 12, base - 16.2], [px + 14, base - 15.2], [px + 15.6, base - 16.6], [px + 18, base - 16.4]], T + 0.3);
  for (let i = 0; i < 4; i++) c.line([[px + 40 + i * 2.6, base - 22.5 + i * 2.9, T + 0.3], [px + 41.5 + i * 2.6, base - 14 + i * 2.4, T + 0.3]], GUIDE);
  const hill = bez([px, base - 3], [px + 18, base - 12], [px + 34, base + 2], [px + pw, base - 6]);
  c.patch(hill.concat([[px + pw, base], [px, base]]), T + 0.15, '#cbd5e1');
  c.path(hill, T + 0.35);
  [[7, 3.4], [12, 4.2], [17.5, 2.8], [50, 3.8], [55, 3]].forEach(([dx, s]) => {
    const tx = px + dx, ty = base - 3.4;
    c.patch([[tx, ty - s * 2], [tx + s * 0.6, ty], [tx - s * 0.6, ty]], T + 0.4, SOFT);
    c.line([[tx, ty, T + 0.45], [tx, ty + 1.6, T + 0.45]]);
  });
  box(c, px, py, pw, 29, 3, T + 0.45);
  /* progress ring and caption */
  const ry = Y + 84.5;
  circle(c, X + 18.5, ry, 5.6, T, GUIDE);
  circle(c, X + 18.5, ry, 3.7, T, GUIDE);
  c.ribbon(arc(X + 18.5, ry, 4.65, -PI / 2, -PI / 2 + TAU * 0.72, 30), T + 0.1, 1.9, ORANGE);
  c.text('72', [X + 18.5, ry + 1.3, T + 0.2], 2.6, { align: 'center' });
  c.text('YOUR IMPACT', [X + 28, ry - 0.6, T], 3.5, { weight: 0.55 });
  c.ribbon([[X + 28, ry + 3.6], [X + 60, ry + 3.6]], T, 0.8, GUIDE);

  /* two small cards */
  const sy = Y + 95;
  card(X + 8, sy, 32.5, 24);
  card(X + 43.5, sy, 32.5, 24);
  const leafA = bez([X + 11.5, sy + 11], [X + 11, sy + 3], [X + 18, sy + 2.5], [X + 22, sy + 3.5]);
  const leafB = bez([X + 22, sy + 3.5], [X + 21.6, sy + 10], [X + 17, sy + 12.5], [X + 11.5, sy + 11]);
  c.patch(leafA.concat(leafB.slice(1, -1)), T, '#ffedd5');
  c.path(leafA, T + 0.15); c.path(leafB, T + 0.15);
  c.path([[X + 11.5, sy + 11], [X + 19.5, sy + 5.4]], T + 0.15);
  [[14.2, 9.1, 14, 6], [16.4, 7.5, 16.6, 4.8], [14.2, 9.1, 18, 9.4], [16.4, 7.5, 19.6, 8]].forEach((v) => c.line([[X + v[0], sy + v[1], T + 0.15], [X + v[2], sy + v[3], T + 0.15]]));
  c.text('CO2', [X + 25, sy + 9, T], 3.4, { color: SOFT });
  c.text('2.4', [X + 11.5, sy + 19.5, T], 5, { weight: 0.75 });
  c.path([[X + 25, sy + 19], [X + 27.5, sy + 16.5], [X + 29.5, sy + 17.8], [X + 32, sy + 14], [X + 34.5, sy + 15.4], [X + 37.5, sy + 12.6]], T, ORANGE);
  const drop = bez([X + 51, sy + 3], [X + 54, sy + 7], [X + 55.5, sy + 12.5], [X + 51, sy + 12.5]).concat(bez([X + 51, sy + 12.5], [X + 46.5, sy + 12.5], [X + 48, sy + 7], [X + 51, sy + 3]).slice(1));
  c.patch(drop.slice(0, -1), T, '#dbeafe');
  c.path(drop, T + 0.15);
  c.path(arc(X + 51, sy + 9.4, 1.8, PI * 0.55, PI * 1.05, 8), T + 0.15);
  c.text('H2O', [X + 58.5, sy + 9, T], 3.4, { color: SOFT });
  c.text('86%', [X + 47, sy + 19.5, T], 5, { weight: 0.75 });
  [4, 6.5, 5, 8.5, 7].forEach((h, i) => {
    const bar = rect(X + 63 + i * 2.4, sy + 19.5 - h, 1.5, h);
    c.patch(bar, T, i === 3 ? ORANGE : GUIDE);
    c.loop(bar, T + 0.1, i === 3 ? ORANGE : GUIDE);
  });

  /* ---------- layer 3: the actions ---------- */
  const a = S.part(-73.5, null, -22);
  const A = 84;
  a.prism(rrect(X + 11, Y + 121.5, W - 22, 13.6, 6.8, 8), A, A + 4, { fill: '#ffedd5', hull: ORANGE, bevel: 1.1 });
  a.text('GET STARTED', [X + W / 2 - 4, Y + 130.6, A + 4.3], 4.4, { color: ORANGE, align: 'center', weight: 0.75 });
  a.path([[X + 60, Y + 128.3], [X + 66, Y + 128.3]], A + 4.3, ORANGE);
  a.path([[X + 63.6, Y + 125.9], [X + 66.2, Y + 128.3], [X + 63.6, Y + 130.7]], A + 4.3, ORANGE);
  a.prism(rrect(X + 6.5, Y + 138, W - 13, 16, 7, 6), A, A + 3, { bevel: 0.8 });
  const iy = Y + 145.2, I = A + 3.3, ix = (i) => X + 17 + i * 12.5;
  a.path([[ix(0) - 4, iy], [ix(0), iy - 4], [ix(0) + 4, iy]], I, ORANGE);
  a.path([[ix(0) - 2.8, iy - 0.8], [ix(0) - 2.8, iy + 3.4], [ix(0) + 2.8, iy + 3.4], [ix(0) + 2.8, iy - 0.8]], I, ORANGE);
  a.path([[ix(0) - 1, iy + 3.4], [ix(0) - 1, iy + 1], [ix(0) + 1, iy + 1], [ix(0) + 1, iy + 3.4]], I, ORANGE);
  circle(a, ix(1) - 0.7, iy - 0.7, 2.7, I);
  a.path([[ix(1) + 1.3, iy + 1.3], [ix(1) + 3.8, iy + 3.8]], I);
  a.prism(oval(ix(2), iy, 5.6, 5.6, 28), A + 3, A + 5.2, { fill: ORANGE, hull: ORANGE });
  a.ribbon([[ix(2) - 2.6, iy], [ix(2) + 2.6, iy]], A + 5.5, 1, WHITE);
  a.ribbon([[ix(2), iy - 2.6], [ix(2), iy + 2.6]], A + 5.5, 1, WHITE);
  a.path(bez([ix(3) - 3.8, iy + 2], [ix(3) - 1.6, iy + 0.6], [ix(3) - 3.6, iy - 4], [ix(3), iy - 4]).concat(bez([ix(3), iy - 4], [ix(3) + 3.6, iy - 4], [ix(3) + 1.6, iy + 0.6], [ix(3) + 3.8, iy + 2])), I);
  a.path([[ix(3) - 3.8, iy + 2], [ix(3) + 3.8, iy + 2]], I);
  a.path(arc(ix(3), iy + 2.6, 1.3, 0, PI, 8), I);
  circle(a, ix(3), iy - 4.6, 0.6, I);
  circle(a, ix(4), iy - 1.8, 2.1, I);
  a.path(arc(ix(4), iy + 4, 3.8, -PI, 0, 14, 3.4), I);
  a.ribbon([[X + W / 2 - 11, Y + 157], [X + W / 2 + 11, Y + 157]], A + 0.5, 1.5, INK);

  /* guides joining the layers to the phone */
  const guides = S.grower(8, 0, 0.06);
  [[X + 6, Y + 19], [X + W - 6, Y + 19], [X + W - 6, Y + H - 6], [X + 6, Y + H - 6]].forEach((p) => guides.dash([p[0], p[1], 8], [p[0], p[1], 64], GUIDE, 2, 2.6));

  /* ---------- the pen tool: a selected curve with its anchors and handles ---------- */
  const pen = S.part(-58, null, -16);
  const z = 62, p0 = [16, -18], p1 = [16, -58], p2 = [40, -76], p3 = [55, -54], q1 = [69, -33], q2 = [90, -42], q3 = [90, -70];
  pen.ribbon(bez(p0, p1, p2, p3, 36), z, 1.3, INK);
  pen.ribbon(bez(p3, q1, q2, q3, 36), z, 1.3, INK);
  const bx0 = 11, bx1 = 96, by0 = -76, by1 = -14;
  [[[bx0, by0], [bx1, by0]], [[bx1, by0], [bx1, by1]], [[bx1, by1], [bx0, by1]], [[bx0, by1], [bx0, by0]]].forEach((e) => pen.dash([...e[0], z - 0.3], [...e[1], z - 0.3], '#6366f1', 1.8, 1.6));
  [[bx0, by0], [(bx0 + bx1) / 2, by0], [bx1, by0], [bx1, (by0 + by1) / 2], [bx1, by1], [bx0, by1], [bx0, (by0 + by1) / 2]].forEach((p) => pen.prism(rect(p[0] - 1.4, p[1] - 1.4, 2.8, 2.8), z - 0.4, z + 0.4, { hull: '#6366f1', line: '#6366f1' }));
  [[p0, p1], [p3, p2], [p3, q1], [q3, q2]].forEach((h) => {
    pen.line([[...h[0], z + 0.5], [...h[1], z + 0.5]], ORANGE);
    pen.prism(oval(h[1][0], h[1][1], 2.2, 2.2, 18), z, z + 1.2, { hull: ORANGE, line: ORANGE });
  });
  [p0, p3, q3].forEach((p) => {
    pen.prism(rect(p[0] - 2.8, p[1] - 2.8, 5.6, 5.6), z, z + 1.8);
    pen.loop(rect(p[0] - 1.2, p[1] - 1.2, 2.4, 2.4), z + 2.1);
  });
  pen.prism(rrect(40, -17.4, 28, 8, 2.4), z, z + 1.4, { fill: '#4f46e5', hull: '#4f46e5', line: '#4f46e5' });
  pen.text('84 X 62', [54, -11.6, z + 1.7], 3.4, { color: WHITE, align: 'center' });
  const penDrop = S.grower(0, 0, 0.06);
  [p0, p3, q3].forEach((p) => { penDrop.dash([p[0], p[1], 0], [p[0], p[1], z - 17], GUIDE); penDrop.loop(oval(p[0], p[1], 2.4, 2.4, 16), 0.2, GUIDE); });
  /* the pen-tool nib */
  const nib = S.part(-62, null, -20);
  const turn = -0.62, ca = Math.cos(turn), sa = Math.sin(turn);
  const N = (u, v) => [75 + u * ca - v * sa, -42 + u * sa + v * ca];
  const NL = (list) => list.map((q) => N(q[0], q[1]));
  nib.prism(NL([[0, 0], [5.4, 9.5], [6.8, 16], [4.6, 18.4], [-4.6, 18.4], [-6.8, 16], [-5.4, 9.5]]), 68, 71.4, { bevel: 0.7 });
  nib.prism(NL([[-5, 19.4], [5, 19.4], [5, 25], [-5, 25]]), 68, 71.4, { bevel: 0.7, fill: '#e5e7eb' });
  nib.path(NL([[0, 0.8], [0, 9]]), 71.7);
  nib.loop(NL(oval(0, 11, 2, 2, 20)), 71.7);
  nib.path(NL([[-3.9, 10.4], [-3.4, 16.4], [3.4, 16.4], [3.9, 10.4]]), 71.7, GUIDE);
  [-2.6, 0, 2.6].forEach((u) => nib.path(NL([[u, 20.4], [u, 24]]), 71.7, SOFT));

  /* ---------- a stylus ---------- */
  const sty = S.part(-19);
  const SA = [13, 3.6, 24], SB = [95, -5, 24];
  const sf = sty.tube(SA, SB, [[0, 0.8], [0.012, 2.6], [0.03, 3.3], [0.84, 3.3], [0.853, 3.05], [0.94, 1.5]], { segments: 24 });
  sty.tube(SA, SB, [[0.94, 1.5], [0.985, 0.7], [1, 0.2]], { segments: 24, fill: '#374151' });
  const around = (f, s, r, color = INK, p = sty) => { const ring = []; for (let i = 0; i < 28; i++) ring.push(f.point(s, TAU * i / 28, r)); p.line(ring, color, true); };
  [0.09, 0.115, 0.84].forEach((s) => around(sf, s, 3.4));
  around(sf, 0.875, 2.75, GUIDE);
  sty.line([sf.point(0.15, PI / 2, 3.4), sf.point(0.8, PI / 2, 3.4)], GUIDE);
  sty.line([sf.point(0.15, PI * 0.2, 3.4), sf.point(0.8, PI * 0.2, 3.4)], GUIDE);
  sty.text('PENCIL', add(sf.point(0.34, PI / 2, 0, 3.7), [0, 1.2, 0]), 2.6, { R: norm(sf.axis), U: [-0.1, -1, 0], color: SOFT });

  /* ---------- a fan of colour swatches ---------- */
  const pivot = [29, 75];
  [['#334155', '#64748b', '#cbd5e1', '07 C'], ['#64748b', '#94a3b8', '#e2e8f0', '12 C'], ['#2563eb', '#93c5fd', '#dbeafe', '28 C'], ['#fb923c', '#fdba74', '#ffedd5', '15 C'], ['#ea580c', '#f97316', '#fed7aa', '21 C']].forEach((sw, i) => {
    const angle = (-101 + i * 21.5) * PI / 180, R = [Math.cos(angle), Math.sin(angle)], V = [-R[1], R[0]];
    const P = (u, v) => [pivot[0] + R[0] * u + V[0] * v, pivot[1] + R[1] * u + V[1] * v];
    const PL = (list) => list.map((q) => P(q[0], q[1]));
    const z0 = 2 + i * 6, p = S.part(-(i * 4.2));
    p.prism(PL(rrect(-6, -6.8, 56, 13.6, 3, 5)), z0, z0 + 1.5);
    [[19, 29, sw[0]], [29, 38.5, sw[1]], [38.5, 46.8, sw[2]]].forEach(([u0, u1, col]) => {
      p.patch(PL(rect(u0, -5.2, u1 - u0, 10.4)), z0 + 1.7, col);
      p.loop(PL(rect(u0, -5.2, u1 - u0, 10.4)), z0 + 1.85);
    });
    p.text(sw[3], [...P(6, 0.6), z0 + 1.85], 3, { R: [R[0], R[1], 0], U: [V[0] * -1, V[1] * -1, 0] });
    p.path(PL([[6, 3.6], [16, 3.6]]), z0 + 1.85, GUIDE);
    circle(p, ...pivot, 4.6, z0 + 1.85, GUIDE);
  });
  const rivet = S.part(-18);
  rivet.prism(oval(...pivot, 3.4, 3.4, 24), 26, 31, { bevel: 0.8, fill: '#e5e7eb' });
  circle(rivet, ...pivot, 2.1, 31.3);
  rivet.path([[pivot[0] - 1.8, pivot[1] + 1], [pivot[0] + 1.8, pivot[1] - 1]], 31.3);

  /* ---------- a type specimen, as in a font editor ---------- */
  const ty = S.part();
  ty.prism(rrect(60, 5, 39, 36, 4, 5), 0, 7, { bevel: 0.9 });
  const F = 7.2;
  [13, 20.5, 31].forEach((y) => ty.dash([62, y, F], [97, y, F], '#a5b4fc', 1.4, 1.2));
  const bigA = [[63.5, 31], [70.6, 13], [74.4, 13], [81.5, 31], [77.6, 31], [75.9, 26.4], [69.1, 26.4], [67.4, 31]];
  const counter = [[70.3, 23.4], [74.7, 23.4], [72.5, 17.2]];
  ty.patch(bigA, F + 0.05, '#e5e7eb'); ty.patch(counter, F + 0.1, WHITE);
  ty.loop(bigA, F + 0.25); ty.loop(counter, F + 0.25);
  bigA.forEach((q) => { ty.patch(rect(q[0] - 0.8, q[1] - 0.8, 1.6, 1.6), F + 0.4, WHITE); ty.loop(rect(q[0] - 0.8, q[1] - 0.8, 1.6, 1.6), F + 0.5, '#4f46e5'); });
  const smallA = bez([84.4, 23.4], [86, 20], [95, 19.4], [95, 24]).concat([[95, 31], [91.6, 31], [91.6, 29.4]], bez([91.6, 29.4], [89, 32.4], [83.6, 31.6], [83.6, 28.2]), bez([83.6, 28.2], [83.6, 24.8], [88, 24.8], [91.6, 24.8]), bez([91.6, 24.8], [91.8, 22], [88, 22.4], [87.4, 24.4]).slice(1));
  ty.patch(smallA, F + 0.05, '#e5e7eb'); ty.loop(smallA, F + 0.25);
  ty.loop(bez([91.6, 26.8], [88, 26.8], [86.8, 27.2], [87, 28.4], 12).concat(bez([87, 28.4], [87.4, 30], [91.4, 29.4], [91.6, 27.4], 12)), F + 0.25);
  ty.line([[95, 24, F + 0.4], [95, 18.6, F + 0.4]], ORANGE); circle(ty, 95, 18.6, 0.9, F + 0.4, ORANGE);
  ty.text('ABCDEFG 123', [62.6, 37.6, F], 2.9, { color: SOFT });

  /* ---------- a cursor with its name tag ---------- */
  const cur = S.part(-90, null, -24);
  const arrow = [[0, 0], [0, 22], [5.4, 17], [9.4, 25.6], [13.6, 23.6], [9.6, 15.4], [17, 15.4]].map((q) => [q[0] - 16, q[1] + 40]);
  cur.prism(arrow, 104, 108, { fill: '#1f2937', bevel: 0.8 });
  cur.loop(grow(arrow, -1.7), 108.3, '#9ca3af');
  cur.prism(rrect(1, 66, 31, 10.4, 3.4, 5), 104, 107, { fill: ORANGE, hull: ORANGE, line: ORANGE });
  cur.text('HARSHIL', [16.5, 73.4, 107.3], 4.2, { color: WHITE, align: 'center', weight: 0.6 });

  return S.done();
}

/* =====================================================================================================
   02 Fine Arts: a painting that stands up on a wooden easel, a palette of paint, brushes, a water jar,
   tubes of paint, a pencil and a palette knife
   ===================================================================================================== */
const TILT = 1.33, HINGE = -4, LIFTED = 26, FLAT = 7;
/* a point on the standing canvas: u across, v up from its lower edge, w out of its face */
const onEasel = (u, v, w) => [-8 + u, HINGE + w * Math.sin(TILT) - v * Math.cos(TILT), LIFTED + w * Math.cos(TILT) + v * Math.sin(TILT)];

function painting(p) {
  const P = (u, v) => [-8 + u, -v];
  const L = (list) => list.map((q) => P(q[0], q[1]));
  const draw = (list, z = 0.75, color = INK) => p.path(L(list), z, color);
  const shape = (list, z, color, a) => p.patch(L(list), z, color, a);
  const rnd = dice(77);
  shape(rect(4, 4, 96, 68), 0.12, '#fff7ed');
  /* sun */
  shape(oval(81, 58, 7.6), 0.25, '#fb923c');
  p.loop(L(oval(81, 58, 7.6)), 0.8, ORANGE);
  for (let i = 0; i < 18; i++) { const a = TAU * i / 18, r1 = i % 2 ? 12.4 : 13.4; draw([[81 + Math.cos(a) * 10, 58 + Math.sin(a) * 10], [81 + Math.cos(a) * r1, 58 + Math.sin(a) * r1]], 0.8, ORANGE); }
  /* clouds */
  [[17, 61, 1], [51, 64, 0.8]].forEach(([x, y, s]) => {
    draw([[x - 9 * s, y]].concat(arc(x - 5 * s, y, 4 * s, PI, PI * 0.2, 8, 3.4 * s), arc(x + 1.4 * s, y + 1.4 * s, 5 * s, PI * 0.86, PI * 0.1, 10, 4.6 * s), arc(x + 8 * s, y, 3.6 * s, PI * 0.7, 0, 8, 3 * s)), 0.8, SOFT);
    draw([[x - 9 * s, y], [x + 11.6 * s, y]], 0.8, SOFT);
  });
  /* mountains */
  const far = [[4, 34], [15, 46], [21, 42], [35, 58], [45, 45], [52, 50], [68, 31]];
  shape(far.concat([[68, 29], [4, 29]]), 0.3, '#e2e8f0'); draw(far);
  draw([[29.4, 51.6], [32, 50], [33.6, 52.2], [35.8, 49.6], [37.6, 51.4], [40.4, 51]]);
  draw([[11.6, 42.4], [13.8, 41.6], [15.2, 43.4], [17.4, 41.8], [19, 43.2]]);
  for (let i = 0; i < 7; i++) draw([[36 + i * 2, 56 - i * 2.7], [37.4 + i * 2, 46 - i * 2]], 0.8, GUIDE);
  const near = [[38, 29], [58, 45], [64, 40], [74, 49], [100, 29]];
  shape(near, 0.45, '#cbd5e1'); draw(near);
  draw([[70, 45.6], [72.4, 44.4], [74, 46], [76.4, 44], [78.2, 45.8]]);
  for (let i = 0; i < 8; i++) draw([[75 + i * 2.6, 47 - i * 2], [75.6 + i * 2.6, 36 - i * 0.9]], 0.8, SOFT);
  /* water */
  shape([[4, 29], [100, 29], [100, 4], [4, 4]], 0.5, '#eff6ff');
  draw([[4, 29], [100, 29]]);
  for (let row = 0; row < 8; row++) {
    for (let x = 6 + rnd() * 9; x < 96; x += 9 + rnd() * 13) { const len = 2.5 + rnd() * 6; draw([[x, 26 - row * 2.9], [Math.min(99, x + len), 26 - row * 2.9]], 0.75, row % 2 ? GUIDE : '#93a3c4'); }
  }
  for (let i = 0; i < 6; i++) draw([[76 + i * 0.7 + rnd() * 2, 26.4 - i * 3.1], [86 - i * 0.6 + rnd() * 2, 26.4 - i * 3.1]], 0.9, ORANGE);
  /* pines along the shore */
  [[9, 11], [14, 15], [19.4, 10], [24, 13], [28.6, 8], [55, 7], [59, 10]].forEach(([x, h]) => {
    const tree = [[x, 29 + h]];
    for (let k = 1; k <= 3; k++) tree.push([x + k * 1.25, 29 + h - k * h * 0.28], [x + k * 0.55, 29 + h - k * h * 0.28 + 0.5]);
    const full = tree.concat([[x + 3, 29.2], [x - 3, 29.2]], tree.slice(1).reverse().map((q) => [2 * x - q[0], q[1]]));
    shape(full, 0.65, '#94a3b8'); p.loop(L(full), 0.85);
  });
  /* reeds */
  [[7, 22, -2], [10, 29, 1.5], [13.4, 19, 3], [16, 25, -1], [19, 15, 4], [5.6, 14, -3]].forEach(([x, top, lean], i) => {
    const stem = bez([x, 4], [x, 4 + top * 0.45], [x + lean * 0.3, top * 0.8], [x + lean, top + 4]);
    draw(stem, 0.95);
    if (i % 2 === 0) { const t = stem[stem.length - 3]; shape(oval(t[0], t[1], 0.95, 3), 0.9, '#475569'); p.loop(L(oval(t[0], t[1], 0.95, 3)), 1); }
    else draw(bez([x, 6], [x + 3, 10], [x + 6, 11], [x + 8, 9 + i]), 0.95);
  });
  /* a branch, and a kingfisher on it */
  const limb = bez([100, 15], [88, 21], [76, 18], [60, 23]);
  p.ribbon(L(limb), 1.05, 1.7, '#4b5563');
  draw(bez([84, 19], [80, 15], [76, 14], [72, 11]), 1.15);
  draw(bez([70, 20.4], [66, 24], [64, 27], [60.4, 28]), 1.15);
  [[72, 11, -2.6], [78, 14.4, -1.8], [60.4, 28, 2.5], [60, 23, 3.4], [91, 19.4, 1.1], [94, 15.6, -0.7]].forEach(([x, y, a]) => {
    const R = (d, w) => [x + Math.cos(a) * d - Math.sin(a) * w, y + Math.sin(a) * d + Math.cos(a) * w];
    const leaf = [R(0, 0), R(2, 1.7), R(4.6, 1.7), R(7.4, 0), R(4.6, -1.7), R(2, -1.7)];
    shape(leaf, 1.2, '#bbf7d0'); p.loop(L(leaf), 1.35); draw([R(0, 0), R(6, 0)], 1.35);
  });
  const belly = smooth([[70.6, 33.4], [74.6, 33.6], [79.6, 29], [81, 23.4], [75.6, 22.2], [70.6, 26], [69.6, 30.4]], 6);
  shape(belly, 1.3, '#fb923c'); p.loop(L(belly), 1.55);
  const wing = smooth([[74, 34.4], [79.6, 32], [83.4, 26], [85.6, 20.6], [81, 23], [76.6, 26.4], [73.4, 30.4]], 6);
  shape(wing, 1.45, '#3b82f6'); p.loop(L(wing), 1.65);
  draw([[76.4, 31], [82, 23.4]], 1.7); draw([[75.4, 28.6], [79.6, 24.4]], 1.7); draw([[78.4, 31], [83, 25]], 1.7);
  const tail = [[81, 23.6], [88.4, 15.6], [86.2, 14], [79.4, 22]];
  shape(tail, 1.35, '#1d4ed8'); p.loop(L(tail), 1.6); draw([[80.8, 22.4], [87, 15]], 1.65);
  shape(oval(72.2, 36.2, 4.6, 4.2), 1.5, '#60a5fa'); p.loop(L(oval(72.2, 36.2, 4.6, 4.2)), 1.7);
  shape([[68.4, 37.6], [57.6, 34.6], [68.4, 34.6]], 1.55, '#334155'); p.loop(L([[68.4, 37.6], [57.6, 34.6], [68.4, 34.6]]), 1.75);
  draw([[68.4, 36], [60.6, 34.9]], 1.8, WHITE);
  shape(oval(71.2, 37.4, 1.15), 1.75, INK); p.loop(L(oval(70.8, 37.8, 0.36)), 1.95, WHITE);
  draw([[70.4, 34], [75, 33.4], [77, 35]], 1.8, WHITE);
  [[73.4, 22.8], [77.4, 22.4]].forEach(([x, y]) => { draw([[x, y], [x - 0.4, 20], [x - 2, 19.4]], 1.8, ORANGE); draw([[x - 0.4, 20], [x + 1.2, 19.2]], 1.8, ORANGE); });
  /* birds in the sky, border and signature */
  [[27, 66, 1], [37, 69.4, 0.75], [43.6, 63.6, 0.6], [64, 55, 0.55]].forEach(([x, y, s]) => draw(bez([x - 5 * s, y - 0.4], [x - 3 * s, y + 3 * s], [x - 1 * s, y + 2 * s], [x, y - 0.6 * s], 10).concat(bez([x, y - 0.6 * s], [x + 1 * s, y + 2 * s], [x + 3 * s, y + 3 * s], [x + 5 * s, y - 0.4], 10)), 0.9));
  p.loop(L(rect(4, 4, 96, 68)), 1);
  p.text('HB', [...P(91, 6.6), 1.9], 4, { weight: 0.55 });
}

/* a brush from the tail a to the tip b */
function brush(p, a, b, { type = 'round', handle = '#374151', paint = ORANGE } = {}) {
  const f = p.tube(a, b, [[0, 0.5], [0.012, 1.25], [0.05, 1.5], [0.27, 2.5], [0.45, 2.15], [0.66, 1.4]], { segments: 16, fill: handle });
  p.tube(a, b, [[0.652, 1.75], [0.668, 2], [0.69, 1.75], [0.7, 2], [0.775, 2.15]], { segments: 18, fill: '#e5e7eb' });
  const shapes = {
    round: [[0.775, 1.9, 1.9], [0.84, 2.9, 2.9], [0.9, 2.45, 2.45], [0.97, 0.85, 0.85], [1, 0.15, 0.15]],
    flat: [[0.775, 2.2, 2], [0.815, 3.7, 1.5], [0.93, 4.3, 1.15], [0.95, 4, 0.6]],
    fan: [[0.775, 1.8, 1.7], [0.83, 2.6, 0.95], [0.935, 7.6, 0.55], [0.95, 7.4, 0.35]]
  };
  const hair = shapes[type], split = hair.length - (type === 'round' ? 3 : 2);
  p.tube(a, b, hair.slice(0, split + 1), { segments: 18, fill: '#fef3c7' });
  p.tube(a, b, hair.slice(split), { segments: 18, fill: paint });
  const rAt = (s) => {
    for (let i = 1; i < hair.length; i++) if (s <= hair[i][0]) { const k = (s - hair[i - 1][0]) / (hair[i][0] - hair[i - 1][0]); return [hair[i - 1][1] + (hair[i][1] - hair[i - 1][1]) * k, hair[i - 1][2] + (hair[i][2] - hair[i - 1][2]) * k]; }
    return [hair[hair.length - 1][1], hair[hair.length - 1][2]];
  };
  const fan = type === 'round' ? [0.12, 0.31, 0.5, 0.69, 0.88] : [0.2, 0.32, 0.43, 0.5, 0.57, 0.68, 0.8];
  fan.forEach((k) => {
    const pts = [];
    for (let i = 0; i <= 7; i++) { const s = 0.79 + (type === 'round' ? 0.19 : 0.15) * i / 7, r = rAt(s); pts.push(f.point(s, PI * k, r[0] * 1.03, r[1] * 1.08)); }
    p.line(pts, SOFT);
  });
  const hoop = (s, r) => { const pts = []; for (let i = 0; i < 24; i++) pts.push(f.point(s, TAU * i / 24, r)); p.line(pts, INK, true); };
  hoop(0.66, 1.85); hoop(0.676, 2.08); hoop(0.752, 2.24); hoop(0.766, 2.26); hoop(0.1, 1.72);
  p.line([f.point(0.08, PI * 0.62, 1.75), f.point(0.27, PI * 0.62, 2.58), f.point(0.45, PI * 0.62, 2.25), f.point(0.62, PI * 0.62, 1.62)], handle === WHITE ? GUIDE : '#d1d5db');
}

/* a tube of paint from its crimped end a to its cap b */
function paintTube(p, a, b, size, color, name) {
  const k = (rows) => rows.map(([s, r, r2 = r]) => [s, r * size, r2 * size]);
  const f = p.tube(a, b, k([[0, 7.6, 0.7], [0.075, 7.6, 0.7], [0.11, 7.3, 1.4], [0.3, 6.7, 3.5], [0.7, 6, 4.5], [0.755, 3.2, 3.2]]), { segments: 24 });
  p.tube(a, b, k([[0.755, 2.4], [0.8, 2.4]]), { segments: 18, fill: '#e5e7eb' });
  p.tube(a, b, k([[0.8, 4], [0.815, 4.3], [0.975, 4.3], [1, 3.7]]), { segments: 20, fill: color });
  [0.018, 0.037, 0.056].forEach((s) => p.line([f.point(s, 0, 7.5 * size, 0), f.point(s, PI / 2, 0, 0.95 * size), f.point(s, PI, 7.5 * size, 0)], INK));
  for (let i = 0; i < 18; i++) { const ang = TAU * i / 18; p.line([f.point(0.822, ang, 4.4 * size), f.point(0.97, ang, 4.4 * size)], INK); }
  [0.765, 0.777, 0.789].forEach((s) => { const pts = []; for (let i = 0; i < 20; i++) pts.push(f.point(s, TAU * i / 20, 2.55 * size)); p.line(pts, INK, true); });
  const wide = (s) => (s < 0.3 ? 7.3 - 0.6 * (s - 0.11) / 0.19 : 6.7 - 0.7 * (s - 0.3) / 0.4) * size;
  const tall = (s) => (s < 0.3 ? 1.4 + 2.1 * (s - 0.11) / 0.19 : 3.5 + (s - 0.3) / 0.4) * size;
  const band = (s) => { const pts = []; for (let i = 0; i <= 16; i++) pts.push(f.point(s, PI * i / 16, wide(s) * 1.015, tall(s) * 1.03)); p.line(pts, INK); };
  [0.26, 0.56, 0.66].forEach(band);
  p.tube(a, b, [[0.565, wide(0.565) * 1.01, tall(0.565) * 1.02], [0.655, wide(0.655) * 1.01, tall(0.655) * 1.02]], { segments: 24, fill: color, hull: null, edge: null, caps: false });
  const along = norm(f.axis), level = f.across;
  const R = along, U = level[0] * along[1] - level[1] * along[0] > 0 ? mul(level, -1) : level;
  const words = f.point(0.41, PI / 2, 0, 5.2 * size);
  p.text(name, add(words, mul(U, 0.6 * size)), 2.5 * size, { R, U, align: 'center' });
  p.text('37 ML', add(words, mul(U, -3.2 * size)), 1.9 * size, { R, U, align: 'center', color: SOFT });
}

function fine() {
  const S = stage();

  /* ---------- the canvas, hinged on its lower edge ---------- */
  const cv = S.part(0, (p, t) => { p.group.rotation.x = TILT * t; p.group.position.set(0, FLAT + (LIFTED - FLAT) * t, HINGE); });
  cv.prism(rect(-8, -76, 104, 76), -5, 0, { bevel: 0.7 });
  painting(cv);
  /* tacks and folded corners on the sides */
  [-8.15, 96.15].forEach((x) => {
    for (let v = 9; v < 72; v += 10.5) { cv.line([[x, -v, -2.4], [x, -v - 4.6, -2.4]]); cv.line([[x, -v, -2.4], [x, -v, -1.4]]); cv.line([[x, -v - 4.6, -2.4], [x, -v - 4.6, -1.4]]); }
    cv.line([[x, 0, -0.7], [x, -4, -4.4]]); cv.line([[x, -76, -0.7], [x, -72, -4.4]]);
  });
  /* the wooden stretcher on the back */
  const bar = (x, y, w, h) => cv.prism(rect(x, y, w, h), -7.6, -5.1, { fill: '#fbf3e6' });
  bar(-6, -74, 100, 7); bar(-6, -9, 100, 7); bar(-6, -67, 7, 58); bar(87, -67, 7, 58); bar(40.5, -67, 7, 58);
  [[-6, -74, 1, 1], [94, -74, -1, 1], [-6, -2, 1, -1], [94, -2, -1, -1]].forEach(([x, y, sx, sy]) => {
    cv.line([[x, y, -7.8], [x + 7 * sx, y + 7 * sy, -7.8]]);
    cv.loop([[x + 8.4 * sx, y + 8 * sy], [x + 13.6 * sx, y + 8 * sy], [x + 8.4 * sx, y + 11 * sy]], -7.8);
  });
  cv.path(bez([6, -56], [24, -44], [64, -44], [82, -56]), -7.9, SOFT);
  [6, 82].forEach((x) => circle(cv, x, -56, 1.6, -7.9));
  cv.text('HB', [44, -30, -7.9], 5, { R: [-1, 0, 0], color: SOFT, align: 'center' });

  /* ---------- the easel ---------- */
  const easel = S.grower(0, 0.02, 0.08);
  const wood = { fill: '#fbf3e6' };
  const timber = (a, b, w) => {
    const f = easel.beam(a, b, w, wood), r = w / 2 + 0.12;
    [[PI / 2, -0.18], [PI / 2, 0.24], [0, 0.1], [PI, -0.14]].forEach(([side, off]) => {
      const q = (s) => { const level = side === 0 || side === PI; return f.point(s, side + (level ? off * 0.7 : -off * 0.7), r * (level ? 1.02 : 1.02), r); };
      easel.line([q(0.06), q(0.32)], '#d6c6a8'); easel.line([q(0.4), q(0.93)], '#d6c6a8');
    });
    return f;
  };
  const apexL = onEasel(36, 86, -11), apexR = onEasel(68, 86, -11), footL = [-6, -9, 0], footR = [96, -9, 0];
  timber(footL, apexL, 4.6); timber(footR, apexR, 4.6);
  timber([44, -73, 0], onEasel(52, 82, -14), 4.2);
  timber(onEasel(52, -8, -9.6), onEasel(52, 97, -9.6), 4.8);
  const braceL = mix(footL, apexL, 0.17), braceR = mix(footR, apexR, 0.17);
  timber(braceL, braceR, 3.4);
  timber(onEasel(29, 86.5, -11), onEasel(75, 86.5, -11), 4);
  [footL, footR, [44, -73, 0]].forEach((q) => easel.prism(oval(q[0], q[1], 3.6, 3.6, 20), 0, 3.4, { bevel: 0.8, fill: '#374151' }));
  [braceL, braceR].forEach((q) => { easel.ball(add(q, [0, 3.2, 0]), 2, { fill: '#e5e7eb' }); easel.line([add(q, [-1.2, 5.4, 0]), add(q, [1.2, 5.4, 0])]); });
  /* the tray under the painting, with its lip */
  timber(onEasel(-13, -3.4, 0.5), onEasel(109, -3.4, 0.5), 5.4);
  timber(onEasel(-13, -1.2, 4.2), onEasel(109, -1.2, 4.2), 2.2);
  /* the top clamp and its screw */
  timber(onEasel(41, 79.4, -2), onEasel(63, 79.4, -2), 4.6);
  timber(onEasel(52, 79.4, -9), onEasel(52, 79.4, -2), 3.6);
  const knob = easel.tube(onEasel(52, 86.5, -13), onEasel(52, 86.5, -21), [[0, 1.4], [0.45, 1.4], [0.46, 3.6], [0.94, 3.6], [1, 2.8]], { segments: 18, fill: '#e5e7eb' });
  for (let i = 0; i < 14; i++) easel.line([knob.point(0.48, TAU * i / 14, 3.7), knob.point(0.93, TAU * i / 14, 3.7)]);
  for (let v = 12; v <= 66; v += 6.5) easel.line([onEasel(50.8, v, -12.3), onEasel(53.2, v, -12.3)]);

  /* ---------- the palette ---------- */
  const pal = S.part();
  const edge = smooth([[-97, 22], [-77, -5], [-43, -10], [-9, 7], [6, 33], [-5, 53], [-24, 48], [-31, 60], [-18, 76], [-47, 82], [-82, 67], [-99, 44]], 9);
  const thumb = oval(-33, 33, 8.4, 6.4, 40);
  pal.holed(edge, thumb, 0, 6, { fill: '#fdf6ea', edge: 30 });
  pal.loop(grow(edge, -2.1), 6.2, '#d6c6a8');
  pal.loop(oval(-33, 33, 10.4, 8.4, 40), 6.2, '#b9a888');
  pal.loop(edge, 3, '#d6c6a8');
  [[[-90, 34], [-70, 22], [-52, 20], [-30, 14]], [[-88, 52], [-66, 44], [-52, 52], [-36, 44]], [[-74, 62], [-56, 60], [-46, 76], [-28, 72]], [[-60, 6], [-44, 16], [-24, 12], [-8, 22]], [[-23, 36], [-14, 32], [-8, 42], [0, 36]], [[-84, 14], [-72, 6], [-60, 14], [-50, 8]]].forEach((w) => {
    pal.path(bez(...w), 6.2, '#e3d6bd');
    pal.path(bez(...w.map((q, i) => [q[0] + 1.4, q[1] + 2 + (i % 2)])), 6.2, '#e3d6bd');
  });
  /* paint being mixed */
  [[-66, 33, 11, 7, '#fdba74'], [-55, 40, 8, 5, '#f9a8d4'], [-62, 47, 7, 4.4, '#c4b5fd']].forEach(([x, y, rx, ry, col], i) => {
    const blot = oval(x, y, rx, ry, 30).map((q, k) => [q[0] + Math.sin(k * 1.3 + i) * 1.1, q[1] + Math.cos(k * 1.9 + i) * 0.9]);
    pal.patch(blot, 6.15 + i * 0.07, col, 0.62);
    for (let j = -2; j <= 2; j++) pal.path(bez([x - rx * 0.7, y + j * 1.7], [x - rx * 0.2, y + j * 1.7 - 2.4], [x + rx * 0.2, y + j * 1.7 + 2.2], [x + rx * 0.7, y + j * 1.5], 14), 6.45 + i * 0.07, '#a8a29e');
  });
  const dabs = S.part();
  [['#f97316', -81, 24, 8], ['#ef4444', -66, 8.6, 7.4], ['#ec4899', -48.5, 3.6, 6.6], ['#8b5cf6', -30.6, 7, 6.6], ['#3b82f6', -14.6, 19, 7.4], ['#22c55e', -83.6, 44, 7.4], ['#facc15', -72, 61, 7.8], ['#334155', -52.6, 69, 6.6]].forEach(([col, x, y, r], i) => {
    const blob = (k, dx = 0, dy = 0) => { const out = []; for (let j = 0; j < 30; j++) { const a = TAU * j / 30, q = r * k * (1 + 0.13 * Math.sin(3 * a + i * 2) + 0.07 * Math.sin(5 * a + i * 5)); out.push([x + dx + Math.cos(a) * q, y + dy + Math.sin(a) * q]); } return out; };
    dabs.loft([at(blob(1), 6), at(blob(0.93), 7.7), at(blob(0.7, -0.4, -0.4), 9.2), at(blob(0.34, -0.9, -0.9), 10.1)], { fill: col, edge: 38 });
    const spiral = [];
    for (let j = 0; j <= 40; j++) { const a = j / 40 * TAU * 1.7 + i, q = r * 0.62 * (1 - j / 52); spiral.push([x - 0.4 + Math.cos(a) * q, y - 0.4 + Math.sin(a) * q, 10.4 - q * 0.14]); }
    dabs.line(spiral, '#4b5563');
    dabs.ribbon(arc(x - 0.6, y - 0.6, r * 0.45, PI * 1.05, PI * 1.55, 10), 10.7, 1.1, WHITE);
  });

  /* a brush resting across the palette */
  brush(S.part(-21), [1, 77, 35], [-73, 33, 35], { type: 'round', handle: '#ea580c', paint: '#f97316' });

  /* ---------- the water jar, with brushes standing in it ---------- */
  const jar = S.part();
  const jx = 52, jy = 53, jr = 18;
  const ringAt = (r, z) => at(oval(jx, jy, r, r, 48), z);
  jar.loft([ringAt(jr - 1.6, 0), ringAt(jr, 1.8), ringAt(jr, 34), ringAt(jr + 1.4, 35.2), ringAt(jr + 1.4, 36.8), ringAt(jr + 0.4, 37.4)]);
  jar.line(ringAt(jr - 1.7, 37.7), INK, true);
  jar.line(ringAt(jr - 2.6, 37.7), GUIDE, true);
  jar.patch(oval(jx, jy, jr - 3.6, jr - 3.6, 40), 37.7, '#dbeafe');
  [[-3, 2, 8], [-3, 2, 4.4], [6, -5, 3.4]].forEach(([dx, dy, r]) => circle(jar, jx + dx, jy + dy, r, 37.95, '#60a5fa'));
  jar.line(ringAt(jr + 0.15, 4.2), GUIDE, true);
  const onJar = (a, z) => [jx + Math.cos(a) * (jr + 0.25), jy + Math.sin(a) * (jr + 0.25), z];
  for (let i = 0; i <= 12; i++) { const z = 8 + i * 2, len = i % 5 === 0 ? 0.3 : 0.15; jar.line([onJar(1.9, z), onJar(1.9 - len / 2, z), onJar(1.9 - len, z)]); }
  [['100', 8], ['200', 18], ['300', 28]].forEach(([label, z]) => jar.text(label, [jx + 0.5, jy + jr + 0.6, z - 1.4], 3, { U: [0, 0, 1], color: SOFT, align: 'center' }));
  for (let a = 0.3; a < 2.9; a += 0.14) jar.line([onJar(a, 30.6), onJar(a + 0.08, 30.6)], '#60a5fa');
  jar.line([onJar(0.66, 8), onJar(0.66, 32)], GUIDE); jar.line([onJar(0.74, 12), onJar(0.74, 27)], GUIDE);
  const standing = S.part();
  brush(standing, [jx - 3, jy + 2, 24], [jx - 31, jy + 7, 98], { type: 'flat', handle: '#2563eb', paint: '#3b82f6' });
  brush(standing, [jx + 3, jy - 3, 24], [jx + 33, jy - 22, 92], { type: 'fan', handle: '#374151', paint: '#ef4444' });
  brush(standing, [jx + 1, jy + 4, 24], [jx + 12, jy + 20, 90], { type: 'round', handle: '#fb923c', paint: '#22c55e' });

  /* ---------- tubes of paint ---------- */
  const tubes = S.part();
  paintTube(tubes, [79, 19, 5], [97.5, 62, 5], 1, ORANGE, 'ORANGE');
  paintTube(tubes, [4, 77, 3.8], [37, 78, 3.8], 0.74, '#3b82f6', 'COBALT');
  const squeeze = bez([38, 78], [45, 79], [43, 69], [50, 76]);
  const side = (d) => squeeze.map((q, i) => { const a = squeeze[Math.max(0, i - 1)], b = squeeze[Math.min(squeeze.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; });
  const worm = side(1.5).concat(side(-1.5).reverse());
  for (let i = 0; i < squeeze.length - 1; i++) tubes.patch([side(1.5)[i], side(1.5)[i + 1], side(-1.5)[i + 1], side(-1.5)[i]], 1.4, '#3b82f6');
  tubes.loop(worm, 1.65);

  /* ---------- a pencil ---------- */
  const pc = S.part();
  const pa = [27, 3, 3.2], pb = [13, 67, 3.2], hex = { segments: 6, turn: PI / 6 };
  pc.tube(pa, pb, [[0, 2.3], [0.012, 2.8], [0.06, 2.8]], { segments: 18, fill: '#fca5a5' });
  const fer = pc.tube(pa, pb, [[0.06, 2.95], [0.13, 2.95]], { segments: 18, fill: '#e5e7eb' });
  [0.072, 0.086, 0.104, 0.118].forEach((s) => { const pts = []; for (let i = 0; i < 20; i++) pts.push(fer.point(s, TAU * i / 20, 3.05)); pc.line(pts, INK, true); });
  pc.tube(pa, pb, [[0.13, 3], [0.8, 3]], Object.assign({ fill: '#fdba74' }, hex));
  const wf = pc.tube(pa, pb, [[0.8, 2.75], [0.93, 1.05]], { segments: 18, fill: '#fef3c7' });
  pc.tube(pa, pb, [[0.93, 1.05], [1, 0.12]], { segments: 18, fill: '#374151' });
  const zig = [];
  for (let i = 0; i <= 12; i++) { const s = i % 2 ? 0.822 : 0.8; zig.push(wf.point(s, PI * i / 12, 2.9 - (s - 0.8) * 13)); }
  pc.line(zig, INK);
  pc.text('HB', [21.4, 31, 6.8], 3, { R: norm(sub(pb, pa)), U: [0.977, 0.214, 0], align: 'center' });

  /* ---------- a palette knife: wooden handle, brass collar, cranked neck and a springy steel blade ---------- */
  const kn = S.part();
  const ka = [-90, -22, 4.6], kb = [-29, -64, 4.6];
  const grip = [[0, 0.9], [0.012, 2.5], [0.05, 3.1], [0.15, 3.55], [0.28, 2.6], [0.37, 2.8], [0.4, 2.8]];
  const kf = kn.tube(ka, kb, grip, { segments: 22, fill: '#f3d3a8' });
  const gripAt = (s) => { for (let i = 1; i < grip.length; i++) if (s <= grip[i][0]) return grip[i - 1][1] + (grip[i][1] - grip[i - 1][1]) * (s - grip[i - 1][0]) / (grip[i][0] - grip[i - 1][0]); return 2.8; };
  [0.2, 0.36, 0.52, 0.68, 0.84].forEach((k, i) => {
    const grain = [];
    for (let j = 0; j <= 12; j++) { const s = 0.06 + 0.31 * j / 12; grain.push(kf.point(s, PI * k + Math.sin(j * 0.9 + i) * 0.05, gripAt(s) * 1.025)); }
    kn.line(grain, '#c79a66');
  });
  const hang = kf.point(0.065, PI / 2, 0, 3.4);
  circle(kn, hang[0], hang[1], 1.5, hang[2] + 0.15);
  circle(kn, hang[0], hang[1], 0.8, hang[2] + 0.2, SOFT);
  kn.tube(ka, kb, [[0.395, 2.95], [0.408, 3.2], [0.47, 2.75], [0.487, 1.5]], { segments: 22, fill: '#fcd34d' });
  [0.416, 0.428, 0.452, 0.464].forEach((s) => { const r = 3.22 - (s - 0.408) * 7.3, hoop = []; for (let i = 0; i < 24; i++) hoop.push(kf.point(s, TAU * i / 24, r)); kn.line(hoop, INK, true); });
  /* the neck steps down, so the blade can lie flat while the hand stays clear */
  const stem = (s, z) => { const q = kf.point(s, 0, 0); return [q[0], q[1], z]; };
  [[stem(0.48, 4.6), stem(0.545, 4.3)], [stem(0.54, 4.35), stem(0.585, 1.8)], [stem(0.58, 1.9), stem(0.655, 1.25)]].forEach(([a, b]) => kn.tube(a, b, [[0, 0.95], [1, 0.95]], { segments: 10, fill: '#d1d5db', edge: 40 }));
  const long = Math.hypot(kb[0] - ka[0], kb[1] - ka[1]);
  const onBlade = (s, v) => { const q = kf.point(s, 0, 0); return [q[0] + kf.across[0] * v, q[1] + kf.across[1] * v]; };
  const leaf = smooth([[0.615, 1.1], [0.675, 4.2], [0.755, 6.7], [0.865, 5.1], [0.958, 2.7], [1, 0], [0.958, -2.7], [0.865, -5.1], [0.755, -6.7], [0.675, -4.2], [0.615, -1.1]].map(([s, v]) => [s * long, v]), 6)
    .map(([u, v]) => onBlade(u / long, v));
  kn.prism(leaf, 0.7, 1.5, { fill: '#eef0f4', edge: 30 });
  kn.loop(grow(leaf, -1.25), 1.7, GUIDE);
  kn.path([onBlade(0.625, 0), onBlade(0.84, 0)], 1.75, SOFT);
  kn.ribbon([onBlade(0.71, 3.4), onBlade(0.76, 4.4), onBlade(0.83, 3.8)], 1.8, 1, WHITE);
  /* a scoop of paint on the tip, and the streak it left */
  kn.patch([onBlade(0.73, -1.2), onBlade(0.8, -3.9), onBlade(0.9, -3.4), onBlade(0.86, -0.6), onBlade(0.78, -0.2)], 1.9, '#fca5a5');
  const heart = onBlade(0.915, -0.4);
  const scoop = (k) => { const out = []; for (let j = 0; j < 26; j++) { const t = TAU * j / 26, r = 4.4 * k * (1 + 0.15 * Math.sin(3 * t + 1) + 0.08 * Math.sin(5 * t)); out.push([heart[0] + Math.cos(t) * r, heart[1] + Math.sin(t) * r]); } return out; };
  kn.loft([at(scoop(1), 1.55), at(scoop(0.88), 2.9), at(scoop(0.58), 4.1), at(scoop(0.24), 4.7)], { fill: '#ef4444', edge: 38 });
  const curl = [];
  for (let j = 0; j <= 36; j++) { const t = j / 36 * TAU * 1.6, r = 2.6 * (1 - j / 48); curl.push([heart[0] + Math.cos(t) * r, heart[1] + Math.sin(t) * r, 5 - r * 0.2]); }
  kn.line(curl, '#7f1d1d');
  kn.ribbon(arc(heart[0] - 0.4, heart[1] - 0.4, 2.1, PI * 1.05, PI * 1.55, 8), 5.2, 0.8, WHITE);

  return S.done();
}

/* =====================================================================================================
   03 Photography: the Nikon Z6III from the Photography page, mount towards the viewer, and a focus frame
   ===================================================================================================== */
function photo() {
  const S = stage();
  const made = buildNikon(), model = made.model, k = 1.16, back = -28;
  const solid = model.children[0].geometry;
  solid.computeBoundingBox();
  const b = solid.boundingBox, midX = (b.min.x + b.max.x) / 2, midZ = (b.min.z + b.max.z) / 2;
  model.scale.set(k, k, k);
  model.position.set(-midX * k, -b.min.y * k, back - midZ * k);   /* standing on the grid, centred */
  S.root.add(model);

  const cx = (made.MX - midX) * k, cz = (made.MY * made.SQ - b.min.y) * k, lens = -2, fy = 92, fw = 56, f0 = 18, f1 = 92;
  const guides = S.part();
  [[-1, f0], [1, f0], [-1, f1], [1, f1]].forEach(([s, h]) => {
    guides.dash([cx + s * 20, lens, cz + (h === f1 ? 20 : -20)], [cx + s * fw, fy, h], GUIDE, 3, 3.5);
    const x = cx + s * fw, dz = h === f0 ? 12 : -12;
    [[0, 0], [0.5, 0], [-0.5, 0]].forEach(([o]) => guides.line([[x - s * 14, fy + o, h + o], [x, fy + o, h + o], [x + o, fy + o, h + dz]], ORANGE));
  });
  guides.line([[cx - 9, fy, cz], [cx + 9, fy, cz]], ORANGE);
  guides.line([[cx, fy, cz - 9], [cx, fy, cz + 9]], ORANGE);
  guides.dash([cx - fw, fy, f0], [cx + fw, fy, f0], GUIDE, 2, 2.6);

  S.move((t) => { made.bandMat.opacity = t; });   /* the red band comes in with the rest of the colour */
  const done = S.done();
  done.uniforms = [made.hullMat.uniforms];     /* the camera keeps its own outline settings */
  return done;
}

/* =====================================================================================================
   04 Research: a paper that comes apart into its pages, a heat map that rises into a bar chart, a network
   of linked ideas, a magnifying glass, a note and a pen
   ===================================================================================================== */
function research() {
  const S = stage();
  const rnd = dice(4242);
  /* a line of words, as seen from a distance */
  const words = (p, x0, x1, y, z, color = '#9aa1b1') => {
    for (let x = x0; x < x1 - 0.8;) { const w = Math.min(x1 - x, 1.4 + rnd() * 4.6); p.line([[x, y, z], [x + w, y, z]], color); x += w + 1.1; }
  };
  const para = (p, x0, x1, y, n, z, gap = 3) => { for (let i = 0; i < n; i++) words(p, x0, i === n - 1 ? x0 + (x1 - x0) * (0.4 + rnd() * 0.35) : x1, y + i * gap, z); };

  /* ---------- the pages ---------- */
  const sheet = (p, dx, dy, z0) => {
    const x0 = -96 + dx, x1 = -23 + dx, y0 = -79 + dy, y1 = 70 + dy;
    p.prism([[x0, y0], [x1 - 11, y0], [x1, y0 + 11], [x1, y1], [x0, y1]], z0, z0 + 1.6);
    const z = z0 + 1.85;
    p.patch([[x1 - 11, y0], [x1 - 11, y0 + 11], [x1, y0 + 11]], z, '#eceef3');
    p.line([[x1 - 11, y0, z + 0.1], [x1 - 11, y0 + 11, z + 0.1], [x1, y0 + 11, z + 0.1]]);
    return z;
  };
  const low = S.part(0), second = S.part(-12.4), top = S.part(-24.8);
  const lz = sheet(low, 6.4, 8, 0);
  para(low, -84, -50, 73, 2, lz); para(low, -46, -21, 73, 2, lz);
  const mz = sheet(second, 3.2, 4, 14);
  para(second, -87, -55, 69, 2, mz); para(second, -51, -23, 69, 2, mz);
  const Z = sheet(top, 0, 0, 28);
  top.text('RESEARCH NOTES', [-91, -72.4, Z], 2.3, { color: SOFT });
  top.line([[-91, -70.4, Z], [-38, -70.4, Z]], GUIDE);
  top.text('DATA AS A', [-91, -62, Z], 5.4, { weight: 0.95 });
  top.text('VISIBLE FORM', [-91, -54.2, Z], 5.4, { weight: 0.95 });
  [[-91, -77], [-73, -62], [-58, -46]].forEach(([a, b]) => { top.ribbon([[a, -49.4], [b - 2, -49.4]], Z, 1.1, SOFT); circle(top, b - 0.4, -50.6, 0.6, Z); });
  top.ribbon([[-91, -45.6], [-76, -45.6]], Z, 1.4, ORANGE);
  top.text('ABSTRACT', [-91, -39.6, Z], 2.7, { weight: 0.45 });
  para(top, -91, -28, -36, 4, Z, 2.9);
  /* left column */
  top.text('1. INTRODUCTION', [-91, -20.6, Z], 2.4, { weight: 0.4 });
  para(top, -91, -61.6, -17, 3, Z);
  top.patch(rect(-91, -7.4, 29.4, 26.4), Z - 0.05, '#f6f7f9');
  top.loop(rect(-91, -7.4, 29.4, 26.4), Z + 0.1, GUIDE);
  top.line([[-87.4, -5, Z + 0.2], [-87.4, 15, Z + 0.2], [-63.4, 15, Z + 0.2]]);
  for (let i = 0; i <= 8; i++) top.line([[-87.4 + i * 3, 15, Z + 0.2], [-87.4 + i * 3, 16.2, Z + 0.2]]);
  for (let i = 1; i <= 5; i++) { top.line([[-88.6, 15 - i * 3.8, Z + 0.2], [-87.4, 15 - i * 3.8, Z + 0.2]]); top.dash([-87.4, 15 - i * 3.8, Z + 0.15], [-63.4, 15 - i * 3.8, Z + 0.15], '#d7dae2', 0.9, 1.1); }
  const s1 = [[-87.4, 12], [-83, 8.6], [-79, 10], [-74.6, 3.6], [-70, 4.8], [-64, -3]];
  top.path(s1, Z + 0.35, ORANGE);
  s1.forEach((q) => { disc(top, q[0], q[1], 0.95, Z + 0.45, WHITE); circle(top, q[0], q[1], 0.95, Z + 0.55, ORANGE); });
  top.path(bez([-87.4, 13.4], [-78, 13], [-74, 7.6], [-64, 7]), Z + 0.35);
  top.patch(rect(-86, -5.6, 11, 6.2), Z + 0.5, WHITE); top.loop(rect(-86, -5.6, 11, 6.2), Z + 0.65, GUIDE);
  [[-3.6, ORANGE], [-1.2, INK]].forEach(([y, col]) => { top.line([[-84.8, y, Z + 0.7], [-81.6, y, Z + 0.7]], col); words(top, -80.4, -76, y, Z + 0.7); });
  top.text('FIG. 1', [-91, 23.4, Z], 2.2, { weight: 0.35 }); words(top, -79, -61.6, 22.6, Z); words(top, -91, -68, 26, Z);
  para(top, -91, -61.6, 31.4, 11, Z);
  /* right column */
  top.text('2. METHOD', [-57, -20.6, Z], 2.4, { weight: 0.4 });
  para(top, -57, -27.6, -17, 5, Z);
  top.text('TABLE 1', [-57, 2.6, Z], 2.2, { weight: 0.35 });
  const tx = -57, ty = 4.6, cw = 7.35, rh = 4.2;
  top.patch(rect(tx, ty, cw * 4, rh), Z - 0.05, '#e5e7eb');
  [[1, 2], [3, 3], [2, 4]].forEach(([c, r]) => top.patch(rect(tx + c * cw, ty + r * rh, cw, rh), Z - 0.04, '#ffedd5'));
  for (let r = 0; r <= 5; r++) top.line([[tx, ty + r * rh, Z + 0.1], [tx + cw * 4, ty + r * rh, Z + 0.1]], r < 2 || r === 5 ? INK : GUIDE);
  for (let c = 0; c <= 4; c++) top.line([[tx + c * cw, ty, Z + 0.1], [tx + c * cw, ty + rh * 5, Z + 0.1]], GUIDE);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) top.ribbon([[tx + c * cw + 1.4, ty + r * rh + 2.1], [tx + c * cw + 3 + rnd() * 2.8, ty + r * rh + 2.1]], Z + 0.15, r ? 0.7 : 1, r ? SOFT : INK);
  para(top, -57, -27.6, 30, 4, Z);
  top.text('REFERENCES', [-57, 47, Z], 2.4, { weight: 0.4 });
  for (let i = 0; i < 5; i++) { top.text('[' + (i + 1) + ']', [-57, 52 + i * 3.5, Z], 2.1); words(top, -50, -28 - rnd() * 6, 51 + i * 3.5, Z); }
  top.text('1', [-59.5, 68, Z], 2.2, { color: SOFT, align: 'center' });
  /* a staple, and a paperclip over the top edge */
  top.ribbon([[-94, -73.6], [-89.6, -77.6]], Z + 0.3, 1.1, '#4b5563');
  const clip = [[-45, -70], [-45, -80.5]].concat(arc(-41.4, -80.5, 3.6, PI, TAU, 12), [[-37.8, -66]], arc(-40.4, -66, 2.6, 0, PI, 10), [[-43, -78]], arc(-41.4, -78, 1.6, PI, TAU, 8), [[-39.8, -69]]);
  top.ribbon(clip, Z + 1.4, 0.95, '#64748b');

  /* ---------- a sticky note ---------- */
  const note = S.part(-17.4);
  note.prism([[-39, 36], [-17, 38], [-18.6, 55], [-24, 59.6], [-40.4, 58]], 42, 43.4, { fill: '#fed7aa' });
  note.patch([[-18.6, 55], [-24, 59.6], [-24.2, 54.4]], 43.65, '#fdba74');
  note.line([[-18.6, 55, 43.8], [-24.2, 54.4, 43.8], [-24, 59.6, 43.8]]);
  note.text('TO CITE', [-36.6, 43.4, 43.7], 3.4, { weight: 0.55 });
  [47.4, 50.8, 54.2].forEach((y, i) => words(note, -37, i === 2 ? -28 : -21, y, 43.7, '#7c5c3b'));
  note.prism(oval(-28, 37.4, 2.4, 2.4, 20), 43.4, 46, { bevel: 0.7, fill: '#ef4444' });

  /* ---------- a magnifying glass ---------- */
  const mag = S.part(-17);
  const mx = -74, my = 53, mzz = 49;
  mag.patch(oval(mx, my, 12.6, 12.6, 48), mzz, '#bfdbfe', 0.34);
  mag.ring([mx, my, mzz], 13.6, 1.9, { fill: '#e5e7eb' });
  mag.line(at(oval(mx, my, 13.6, 13.6, 56), mzz + 2.1), GUIDE, true);
  mag.ribbon(arc(mx, my, 9.4, PI * 1.08, PI * 1.45, 12), mzz + 0.4, 1.3, WHITE);
  mag.path(arc(mx, my, 9.4, PI * 1.52, PI * 1.62, 6), mzz + 0.4, WHITE);
  const hA = [mx + 10.2, my + 10.2, mzz], hB = [mx + 28.6, my + 28.6, mzz];
  mag.tube(hA, hB, [[0, 2.2], [0.14, 2.2], [0.15, 3], [0.22, 3]], { segments: 20, fill: '#e5e7eb' });
  const hf = mag.tube(hA, hB, [[0.22, 3.2], [0.3, 3.6], [0.9, 3.2], [0.96, 3.5], [1, 2.4]], { segments: 22, fill: '#374151' });
  for (let i = 0; i < 9; i++) { const s = 0.38 + i * 0.055, pts = []; for (let j = 0; j <= 14; j++) pts.push(hf.point(s, PI * j / 14, 3.68 - (s - 0.3) * 0.62)); mag.line(pts, '#9ca3af'); }

  /* ---------- a pen ---------- */
  const pen = S.part();
  const pa = [-6, -76, 4], pb = [-8.4, 18, 4];
  pen.tube(pa, pb, [[0, 1.6], [0.012, 2.2], [0.05, 2.2]], { segments: 18, fill: '#e5e7eb' });
  const body = pen.tube(pa, pb, [[0.05, 3.1], [0.06, 3.4], [0.62, 3.4]], { segments: 22 });
  const grip = pen.tube(pa, pb, [[0.62, 3.6], [0.84, 3.4]], { segments: 22, fill: '#374151' });
  pen.tube(pa, pb, [[0.84, 3.2], [0.945, 1.35]], { segments: 22, fill: '#e5e7eb' });
  pen.tube(pa, pb, [[0.945, 0.8], [0.985, 0.7], [1, 0.18]], { segments: 14, fill: '#374151' });
  const hoop = (f, s, r, color = INK) => { const pts = []; for (let i = 0; i < 24; i++) pts.push(f.point(s, TAU * i / 24, r)); pen.line(pts, color, true); };
  for (let i = 0; i < 12; i++) hoop(grip, 0.64 + i * 0.016, 3.72 - i * 0.018, '#9ca3af');
  hoop(body, 0.33, 3.5); hoop(body, 0.35, 3.5);
  pen.prism([[-8, -70], [-5, -70], [-5.8, -42], [-7.4, -40.6], [-8.9, -42]], 8, 9.6, { bevel: 0.5, fill: '#f97316' });
  pen.text('NOTES', [...[-5.2, -28], 7.7], 2.5, { R: [-0.026, 1, 0], U: [1, 0.026, 0], color: SOFT });

  /* ---------- the chart: a heat map from above, bars once lifted ---------- */
  const base = S.part();
  base.prism(rrect(8, 3, 90, 66, 3, 4), 0, 3, { bevel: 0.8 });
  for (let i = 0; i < 5; i++) base.line([[13 + i * 20.6, 6, 3.2], [13 + i * 20.6, 66, 3.2]], '#d7dae2');
  for (let i = 0; i < 4; i++) base.line([[11, 8.4 + i * 19.4, 3.2], [95, 8.4 + i * 19.4, 3.2]], '#d7dae2');
  ['2022', '2023', '2024', '2025'].forEach((label, i) => { const x = 23.3 + i * 20.6; base.text(label, [x, 77, 0.3], 3.2, { color: SOFT, align: 'center' }); base.line([[x, 69.4, 0.3], [x, 71.6, 0.3]], SOFT); });
  const values = [[30, 44, 58, 76], [22, 32, 46, 60], [10, 18, 26, 40]];
  const heat = (v) => ['#fff7ed', '#ffedd5', '#fed7aa', '#fdba74', '#fb923c', '#f97316'][Math.min(5, Math.floor((v - 8) / 12))];
  const tops = [];
  values.forEach((row, r) => row.forEach((v, c) => {
    const x = 16 + c * 20.6, y = 11.6 + r * 19.4, w = 14.6, h = v + 3;
    const bar = S.grower(3, 0.04);
    bar.prism(rrect(x, y, w, w, 2, 4), 3, h, { bevel: 0.8 });
    bar.patch(rrect(x + 1.3, y + 1.3, w - 2.6, w - 2.6, 1.2, 3), h + 0.15, heat(v));
    bar.loop(rrect(x + 1.3, y + 1.3, w - 2.6, w - 2.6, 1.2, 3), h + 0.3);
    bar.text(String(v), [x + w / 2, y + w / 2 + 4.6, h + 0.45], 4.2, { align: 'center', weight: 0.6, color: v > 55 ? WHITE : INK });
    for (let z = 13; z < v - 1; z += 10) bar.line(at(grow(rrect(x, y, w, w, 2, 4), 0.12), z), GUIDE, true);
    if (r === 0) tops.push([x + w / 2, y + 2, h + 12]);     /* towards the back, clear of the numbers from above */
  }));
  const trend = S.grower(3, 0.04);
  for (let i = 1; i < tops.length; i++) trend.tube(tops[i - 1], tops[i], [[0, 0.7], [1, 0.7]], { segments: 8, fill: '#374151', hull: null, edge: null });
  tops.forEach((q) => {
    trend.dash([q[0], q[1], q[2] - 11.4], [q[0], q[1], q[2] - 3], SOFT, 1.4, 1.4);
    trend.ball(q, 2.6);
    trend.line([[q[0], q[1], q[2] + 2.6], [q[0], q[1], q[2] + 8]]); trend.line([[q[0] - 2.2, q[1], q[2] + 8], [q[0] + 2.2, q[1], q[2] + 8]]);
  });
  const axes = S.grower(3, 0.02, 0.06);
  axes.beam([11, 6.4, 3], [11, 6.4, 98], 1.2, { fill: '#e5e7eb' });
  [0, 20, 40, 60, 80].forEach((v) => {
    axes.line([[8.6, 6.4, v + 3], [11, 6.4, v + 3]]);
    axes.text(String(v), [7.4, 6.4, v + 1.5], 3, { U: [0, 0, 1], color: SOFT, align: 'right' });
    if (v) axes.dash([11, 6.4, v + 3], [96, 6.4, v + 3], '#c3c8d4', 2.6, 2.6);
  });
  axes.line([[96, 6.4, 3], [96, 6.4, 83]], GUIDE);

  /* ---------- a network of linked ideas, floating above ---------- */
  const net = S.grower(0, 0.05);
  const N = [[59, -47, 70, 8.4], [31, -63, 52, 5.2], [88, -67, 46, 5], [86, -28, 58, 4.6], [37, -22, 36, 5.6], [14, -45, 62, 4], [66, -76, 28, 3.6], [96, -46, 82, 3], [45, -71, 92, 3.2], [18, -72, 28, 2.8], [66, -20, 90, 2.8]];
  const links = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 8], [1, 5], [1, 4], [1, 8], [2, 3], [2, 6], [3, 7], [3, 10], [4, 5], [6, 9], [1, 9], [7, 2], [10, 4], [6, 0], [8, 7]];
  links.forEach(([i, j]) => {
    const a = N[i].slice(0, 3), b = N[j].slice(0, 3);
    if (i === 0 && j < 6) net.tube(a, b, [[0, 0.55], [1, 0.55]], { segments: 8, fill: '#4b5563', hull: null, edge: null });
    else net.line([a, b], SOFT);
    if ((i + j) % 3 === 0) net.ball(mix(a, b, 0.55), 1.1, { fill: '#374151' });
  });
  N.forEach(([x, y, z, r], i) => {
    net.ball([x, y, z], r, { fill: i === 0 ? ORANGE : i % 4 === 2 ? '#ffedd5' : WHITE });
    const equator = at(oval(x, y, r * 1.02, r * 1.02, 36), z);
    net.line(equator, i === 0 ? WHITE : SOFT, true);
    net.line(oval(x, z, r * 1.02, r * 1.02, 36).map((q) => [q[0], y, q[1]]), i === 0 ? '#fed7aa' : '#c3c8d4', true);
    if (r > 3.5) { net.dash([x, y, 0], [x, y, z - r - 1], GUIDE, 2, 2.8); circle(net, x, y, r * 0.62, 0.3, GUIDE); }
  });
  const orbit = (R, lean, color) => {
    const pts = [];
    for (let i = 0; i <= 72; i++) { const a = TAU * i / 72; pts.push([N[0][0] + Math.cos(a) * R, N[0][1] + Math.sin(a) * R * Math.cos(lean), N[0][2] + Math.sin(a) * R * Math.sin(lean)]); }
    net.line(pts, color);
    return pts;
  };
  const o1 = orbit(14, 0.55, ORANGE); orbit(16.4, -0.9, GUIDE);
  net.ball(o1[11], 1.7, { fill: ORANGE, hull: ORANGE });

  return S.done();
}

export const BUILD = { design, fine, photo, research };
