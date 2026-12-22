/* Drawing tools for the line-art models on the homepage (figure-models.js), in the same style as the camera:
   an opaque surface that hides what is behind it, thin lines for creases and details, and a slightly heavier
   outline around every form (the surface again, pushed outwards and turned inside out).

   Everything is written in "plan" units: x to the right, y towards the viewer in the top view, z up.
   A Part is one piece that moves on its own as the drawing lifts. */
import {
  BackSide, BufferGeometry, Color, DoubleSide, EdgesGeometry, Float32BufferAttribute, Group, LineBasicMaterial,
  LineSegments, Mesh, MeshBasicMaterial, ShaderMaterial, ShapeUtils, SphereGeometry, TorusGeometry, Vector2, Vector3
} from '/vendor/three.module.min.js';

export const INK = '#111827', ORANGE = '#f97316', GUIDE = '#a5acbd', SOFT = '#6b7280', WHITE = '#ffffff';
export const PI = Math.PI, TAU = Math.PI * 2;

/* every outline shares its size and thickness, set by the viewer before each frame */
export const outline = { res: { value: new Vector2(1, 1) }, width: { value: 1 } };
const hulls = {};
function hullMaterial(color) {
  if (!hulls[color]) {
    const n = parseInt(color.slice(1), 16);
    hulls[color] = new ShaderMaterial({
      side: BackSide,
      uniforms: { res: outline.res, width: outline.width, ink: { value: new Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255) } },
      vertexShader: 'attribute vec3 hullN; uniform vec2 res; uniform float width;'
        + 'void main(){ vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.0);'
        + 'vec3 n=normalize(normalMatrix*hullN); vec2 d=(projectionMatrix*vec4(n,0.0)).xy;'
        + 'float l=length(d); if(l>0.00001) d/=l; c.xy+=d*width*2.0*c.w/res; c.z+=0.00002*c.w; gl_Position=c; }',
      fragmentShader: 'uniform vec3 ink; void main(){ gl_FragColor=vec4(ink,1.0); }'
    });
  }
  return hulls[color];
}

/* ---------- colour ----------
   At rest a drawing is pure black and white: surfaces are white and every line is black. As it lifts, k goes
   from 0 to 1 and the colours come in. Outlines are shared between drawings, so each sets them before it is drawn */
export function colourOutlines(k) {
  const ink = parseInt(INK.slice(1), 16);
  Object.keys(hulls).forEach((color) => {
    const full = parseInt(color.slice(1), 16);
    const at = (shift) => { const a = (ink >> shift) & 255, b = (full >> shift) & 255; return (a + (b - a) * k) / 255; };
    hulls[color].uniforms.ink.value.set(at(16), at(8), at(0));
  });
}
/* very dark flat marks (a phone's camera island, signal bars, an eye) stay solid black at rest */
const isDark = (color) => { const n = parseInt(color.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 62; };

/* ---------- outlines in the plan ---------- */
export function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
export function rrect(x, y, w, h, r, n = 6) {
  const out = [];
  [[x + w - r, y + r, -PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, PI / 2], [x + r, y + r, PI]].forEach(([cx, cy, a0]) => {
    for (let i = 0; i <= n; i++) { const a = a0 + (PI / 2) * i / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  });
  return out;
}
export function oval(x, y, rx, ry = rx, n = 36) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = TAU * i / n; out.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
  return out;
}
export function arc(x, y, r, a0, a1, n = 18, ry = r) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([x + Math.cos(a) * r, y + Math.sin(a) * ry]); }
  return out;
}
/* smooth closed curve through points (Catmull-Rom) */
export function smooth(p, n = 8) {
  const out = [], L = p.length;
  for (let i = 0; i < L; i++) {
    const a = p[(i - 1 + L) % L], b = p[i], c = p[(i + 1) % L], d = p[(i + 2) % L];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  return out;
}
export function bez(p0, p1, p2, p3, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]));
  }
  return out;
}
export const at = (list, z) => list.map((p) => [p[0], p[1], z]);

const area2 = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/* the outline moved outwards by d (inwards when d is negative) */
export function grow(list, d) {
  const sign = area2(list) < 0 ? -1 : 1, n = list.length;
  return list.map((p, i) => {
    const a = list[(i - 1 + n) % n], b = list[(i + 1) % n];
    const e = (u, v) => { const dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
    const n1 = e(a, p), n2 = e(p, b), mx = n1[0] + n2[0], my = n1[1] + n2[1], k = Math.max(0.5, (mx * mx + my * my) / 2);
    return [p[0] + sign * d * mx / 2 / k, p[1] + sign * d * my / 2 / k];
  });
}

/* ---------- small vector helpers ---------- */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mix = (a, b, t) => add(a, mul(sub(b, a), t));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return mul(a, 1 / l); };

/* split a flat ring of 3D points into triangles that run the same way round as the ring */
function triangulate(rings) {
  const first = rings[0];
  let nx = 0, ny = 0, nz = 0;
  first.forEach((a, i) => {
    const b = first[(i + 1) % first.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
  });
  const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
  const flat = (p) => (az >= ax && az >= ay ? new Vector2(p[0], p[1]) : ay >= ax ? new Vector2(p[2], p[0]) : new Vector2(p[1], p[2]));
  const two = rings.map((r) => r.map(flat)), all = [].concat(...rings), all2 = [].concat(...two);
  const way = Math.sign(area2(two[0].map((v) => [v.x, v.y]))) || 1;
  return ShapeUtils.triangulateShape(two[0].slice(), two.slice(1).map((r) => r.slice())).map(([i, j, k]) => {
    const a = all2[i], b = all2[j], c = all2[k];
    const same = Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) === way;
    return same ? [all[i], all[j], all[k]] : [all[i], all[k], all[j]];
  });
}

/* ---------- lettering: single strokes on a grid 4 wide and 6 tall (digits are x then y) ---------- */
const FONT = {
  A: '00 04 26 44 40;03 43', B: '00 06 36 45 44 33 03;33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00',
  E: '46 06 00 40;03 33', F: '46 06 00;03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06;40 46;03 43', I: '10 30;20 26;16 36',
  J: '46 41 30 10 01', K: '00 06;46 02;13 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '10 01 05 16 36 45 41 30 10',
  P: '00 06 36 45 44 33 03', Q: '10 01 05 16 36 45 41 30 10;22 40', R: '00 06 36 45 44 33 03;23 40',
  S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46;26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46',
  X: '00 46;06 40', Y: '06 23 46;23 20', Z: '06 46 00 40',
  0: '10 01 05 16 36 45 41 30 10;12 34', 1: '15 26 20;10 30', 2: '05 16 36 45 44 00 40', 3: '05 16 36 45 44 33 23;33 42 41 30 10 01',
  4: '30 36 02 42', 5: '46 06 03 33 42 41 30 10 01', 6: '36 16 05 01 10 30 41 42 33 03', 7: '06 46 20',
  8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33', 9: '10 30 41 45 36 16 05 04 13 43',
  '.': '20 21', ':': '21 22;24 25', '-': '13 33', '+': '13 33;22 24', '/': '00 46', '%': '00 46;05 15 16 06 05;30 40 41 31 30',
  '[': '30 10 16 36', ']': '10 30 36 16', ',': '21 10'
};
const NARROW = { I: 4, 1: 5, '.': 3, ':': 3, ',': 3, ' ': 4, '[': 5, ']': 5 };
const advance = (c) => NARROW[c] || 6;
export function textWidth(str, h) { let w = -2; for (const c of str) w += advance(c); return w * h / 6; }

export class Part {
  constructor(parent) {
    this.group = new Group();
    parent.add(this.group);
    this.solids = new Map(); this.flats = new Map(); this.strokes = new Map();
    this.materials = [];
  }
  bucket(map, key, make) { let b = map.get(key); if (!b) { b = make(); map.set(key, b); } return b; }

  /* triangles given as three.js positions. They must all run the same way round; inside-out meshes are turned over */
  raw(pos, { fill = WHITE, hull = INK, edge = 28, line, alpha = 1 } = {}) {
    let vol = 0;
    for (let i = 0; i < pos.length; i += 9) {
      vol += pos[i] * (pos[i + 4] * pos[i + 8] - pos[i + 5] * pos[i + 7])
        - pos[i + 1] * (pos[i + 3] * pos[i + 8] - pos[i + 5] * pos[i + 6])
        + pos[i + 2] * (pos[i + 3] * pos[i + 7] - pos[i + 4] * pos[i + 6]);
    }
    if (vol < 0) for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
    const key = (i) => pos[i].toFixed(2) + ',' + pos[i + 1].toFixed(2) + ',' + pos[i + 2].toFixed(2), sum = new Map();
    for (let i = 0; i < pos.length; i += 9) {
      const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2];
      const vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (let k = 0; k < 9; k += 3) { const id = key(i + k); const s = sum.get(id) || [0, 0, 0]; s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; sum.set(id, s); }
    }
    const b = this.bucket(this.solids, fill + hull + alpha, () => ({ fill, hull, alpha, pos: [], n: [] }));
    for (let i = 0; i < pos.length; i += 3) {
      const n = norm(sum.get(key(i)));
      b.pos.push(pos[i], pos[i + 1], pos[i + 2]); b.n.push(n[0], n[1], n[2]);
    }
    if (edge !== null) {
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(pos, 3));
      const e = new EdgesGeometry(g, edge).attributes.position.array;
      const s = this.bucket(this.strokes, line || hull || INK, () => []);
      for (let i = 0; i < e.length; i++) s.push(e[i]);
    }
  }
  mesh(tris, opts) {
    const pos = [];
    tris.forEach((t) => t.forEach((p) => pos.push(p[0], p[2], p[1])));
    this.raw(pos, opts);
  }
  /* a solid through a run of rings, each with the same number of points */
  loft(rings, opts = {}) {
    const tris = [], n = rings[0].length;
    for (let s = 0; s < rings.length - 1; s++) {
      const A = rings[s], B = rings[s + 1];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; tris.push([A[i], A[j], B[j]], [A[i], B[j], B[i]]); }
    }
    if (opts.caps !== false) {
      triangulate([rings[rings.length - 1]]).forEach((t) => tris.push(t));
      triangulate([rings[0]]).forEach((t) => tris.push([t[0], t[2], t[1]]));
    }
    this.mesh(tris, opts);
  }
  /* an outline pulled up from z0 to z1, with an optional chamfer */
  prism(list, z0, z1, opts = {}) {
    const b = opts.bevel || 0;
    const rings = b ? [at(grow(list, -b), z0), at(list, z0 + b), at(list, z1 - b), at(grow(list, -b), z1)] : [at(list, z0), at(list, z1)];
    this.loft(rings, opts);
  }
  /* the same with a hole right through */
  holed(list, hole, z0, z1, opts = {}) {
    const outer = area2(list) < 0 ? list.slice().reverse() : list, inner = area2(hole) > 0 ? hole.slice().reverse() : hole;
    const tris = [];
    [outer, inner].forEach((r) => {
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length];
        tris.push([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]], [[a[0], a[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]]);
      }
    });
    triangulate([at(outer, z1), at(inner, z1)]).forEach((t) => tris.push(t));
    triangulate([at(outer, z0), at(inner, z0)]).forEach((t) => tris.push([t[0], t[2], t[1]]));
    this.mesh(tris, opts);
  }
  /* a turned form along the line a to b. profile rows are [how far along 0..1, radius across, radius up] */
  tube(a, b, profile, opts = {}) {
    const f = frame(a, b), seg = opts.segments || 20, turn = opts.turn || 0;
    this.loft(profile.map(([s, r, r2 = r]) => {
      const ring = [];
      for (let i = 0; i < seg; i++) { const ang = turn + TAU * i / seg; ring.push(f.point(s, ang, r, r2)); }
      return ring;
    }), opts);
    return f;
  }
  /* a square timber */
  beam(a, b, w, opts = {}) {
    const r = w / Math.SQRT2;
    return this.tube(a, b, [[0, r], [1, r]], Object.assign({ segments: 4, turn: PI / 4 }, opts));
  }
  ball(c, r, opts = {}) {
    const g = new SphereGeometry(r, 24, 16).toNonIndexed(), p = g.attributes.position.array, pos = [];
    for (let i = 0; i < p.length; i += 3) pos.push(p[i] + c[0], p[i + 1] + c[2], p[i + 2] + c[1]);
    this.raw(pos, Object.assign({ edge: null }, opts));
  }
  ring(c, R, r, opts = {}) {     /* a ring lying flat */
    const g = new TorusGeometry(R, r, 12, 56).toNonIndexed();
    g.rotateX(PI / 2);
    const p = g.attributes.position.array, pos = [];
    for (let i = 0; i < p.length; i += 3) pos.push(p[i] + c[0], p[i + 1] + c[2], p[i + 2] + c[1]);
    this.raw(pos, Object.assign({ edge: null }, opts));
  }

  /* ---------- lines, flat colour and lettering ---------- */
  line(pts, color = INK, close = false) {
    const s = this.bucket(this.strokes, color, () => []);
    for (let i = 0; i < pts.length - (close ? 0 : 1); i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      s.push(a[0], a[2], a[1], b[0], b[2], b[1]);
    }
  }
  loop(list, z, color = INK) { this.line(at(list, z), color, true); }
  path(list, z, color = INK) { this.line(at(list, z), color, false); }
  dash(a, b, color = GUIDE, on = 2.2, off = 2.2) {
    const d = sub(b, a), len = Math.hypot(d[0], d[1], d[2]);
    for (let s = 0; s < len; s += on + off) this.line([mix(a, b, s / len), mix(a, b, Math.min(1, (s + on) / len))], color);
  }
  flat(pts, color, alpha = 1, stroke = false) {
    const b = this.bucket(this.flats, color + alpha + stroke, () => ({ color, alpha, stroke, pos: [] }));
    triangulate([pts]).forEach((t) => t.forEach((p) => b.pos.push(p[0], p[2], p[1])));
  }
  patch(list, z, color, alpha = 1, stroke = false) { this.flat(at(list, z), color, alpha, stroke); }
  /* a stroke with real width, for bold type and thick marks. Lies level */
  ribbon(list, z, w, color = INK) {
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i], b = list[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      if (!l) continue;
      const ex = dx / l * w * 0.35, ey = dy / l * w * 0.35, nx = -dy / l * w / 2, ny = dx / l * w / 2;
      this.patch([[a[0] - ex + nx, a[1] - ey + ny], [b[0] + ex + nx, b[1] + ey + ny], [b[0] + ex - nx, b[1] + ey - ny], [a[0] - ex - nx, a[1] - ey - ny]], z, color, 1, true);
    }
  }
  /* text from `o`: R is the way it reads, U the way the letters stand, h the height of a capital */
  text(str, o, h, { R = [1, 0, 0], U = [0, -1, 0], color = INK, align = 'left', weight = 0 } = {}) {
    const s = h / 6, w = textWidth(str, h);
    let x = align === 'center' ? -w / 2 : align === 'right' ? -w : 0;
    const put = (u, v) => add(o, add(mul(R, u), mul(U, v)));
    for (const c of str) {
      if (FONT[c]) {
        FONT[c].split(';').forEach((stroke) => {
          const pts = stroke.split(' ').map((d) => put(x + (+d[0] - (NARROW[c] ? (6 - NARROW[c]) / 2 : 0)) * s, (+d[1]) * s));
          if (weight) this.ribbon(pts, pts[0][2], weight, color); else this.line(pts, color);
        });
      }
      x += advance(c) * s;
    }
  }

  /* turn everything collected into meshes, each remembering its black-and-white look and its colour */
  build() {
    const g = this.group;
    /* see-through washes disappear at rest, so they never show as grey */
    const keep = (m, rest, full, alpha = 1) => this.materials.push({ m, rest: new Color(rest), full: new Color(full), alpha });
    this.solids.forEach((b) => {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(b.pos, 3));
      geo.setAttribute('hullN', new Float32BufferAttribute(b.n, 3));
      const m = new MeshBasicMaterial({ color: b.fill, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, transparent: b.alpha < 1, opacity: b.alpha, depthWrite: b.alpha === 1 });
      keep(m, WHITE, b.fill, b.alpha);
      const mesh = new Mesh(geo, m);
      mesh.frustumCulled = false;
      g.add(mesh);
      if (b.hull && b.alpha === 1) { const h = new Mesh(geo, hullMaterial(b.hull)); h.frustumCulled = false; g.add(h); }
    });
    this.flats.forEach((b) => {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(b.pos, 3));
      const m = new MeshBasicMaterial({ color: b.color, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 0.4, polygonOffsetUnits: 1, transparent: b.alpha < 1, opacity: b.alpha, depthWrite: b.alpha === 1 });
      keep(m, b.stroke || (isDark(b.color) && b.alpha === 1) ? INK : WHITE, b.color, b.alpha);
      const mesh = new Mesh(geo, m);
      mesh.frustumCulled = false;
      g.add(mesh);
    });
    this.strokes.forEach((pos, color) => {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
      const m = new LineBasicMaterial({ color });
      keep(m, INK, color);
      const seg = new LineSegments(geo, m);
      seg.frustumCulled = false;
      g.add(seg);
    });
    return this;
  }
  /* k: 0 is black and white, 1 is full colour */
  colour(k) {
    this.materials.forEach((x) => {
      x.m.color.copy(x.rest).lerp(x.full, k);
      if (x.alpha < 1) { x.m.opacity = x.alpha * k; x.m.visible = k > 0.01; }
    });
  }
  /* move the part: plan offsets */
  place(x, y, z) { this.group.position.set(x, z, y); }
}

/* a local frame for turned forms: across (level, at right angles to the axis) and up */
export function frame(a, b) {
  const axis = sub(b, a), u = norm(axis);
  let across = cross(u, [0, 0, 1]);
  if (Math.hypot(...across) < 0.001) across = [1, 0, 0];
  across = norm(across);
  const up = norm(cross(across, u));
  return {
    a, b, axis, across, up,
    point(s, ang, r, r2 = r) { return add(add(a, mul(axis, s)), add(mul(across, Math.cos(ang) * r), mul(up, Math.sin(ang) * r2))); }
  };
}
