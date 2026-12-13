/* Line-art 3D model of a Nikon Z6III, shared by the Photography page (camera-3d.js) and the
   Photography drawing on the homepage (work-3d.js).

   Modelled by hand in millimetres to the camera's real size (138.5 x 101.5 x 74 mm, plus the eyecup). Control
   positions are measured from Nikon's front, back, top and side product photos: fx/fy and bx/by below turn a
   position in the front or back photo into model coordinates. The grip, thumb rest, side panels and the sizes of the
   buttons are measured from Harshil's own photos of the camera. It is a drawing of the camera, not a scan of it.

   Three layers make the drawing:
   - an opaque surface the colour of the page, which hides whatever is behind it
   - thin lines for creases and details
   - a slightly heavier outline around every form (a copy of the surface, pushed outwards and turned inside
     out), which is what gives curved shapes such as the grip and dials a clean contour from any angle */
import {
  BackSide, BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, EdgesGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, LatheGeometry, LineBasicMaterial, LineSegments, Matrix3, Matrix4, Euler, Mesh, MeshBasicMaterial, Path,
  Shape, ShapeUtils, ShaderMaterial, SplineCurve, TorusGeometry, Vector2, Vector3
} from '/vendor/three.module.min.js';

export function buildNikon() {
  /* ---------- collecting the drawing ---------- */
  const surface = [], normals = [], lines = [];
  /* Heights and depths below are written in the camera's spec millimetres (101.5 mm tall, 74 mm deep), but widths
     follow the photos, where the body is 130 mm across. Nikon's photos from every side agree the body is 1.36 times
     as wide as it is tall, so heights and depths are scaled by SQ to match the widths. Round parts (the mount, dials,
     buttons and their markings) are placed with rigid(), which moves them without squashing them, so they stay round. */
  const SQ = 0.94;
  let RIG = null;
  function place(v) {
    if (RIG) { v.y = RIG[0] * SQ + (v.y - RIG[0]); v.z = RIG[1] * SQ + (v.z - RIG[1]); }
    else { v.y *= SQ; v.z *= SQ; }
    return v;
  }
  function rigid(y, z, fn) { const prev = RIG; RIG = [y, z]; fn(); RIG = prev; }

  /* add a solid. `angle` is how sharp a crease must be, in degrees, to get a line */
  function solid(geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, angle = 28) {
    const m = new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz)).setPosition(x, y, z);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const pos = flat.attributes.position, v = new Vector3();
    /* average the normals where corners meet, so the outline stays closed around sharp edges */
    const key = (p) => p.x.toFixed(3) + ',' + p.y.toFixed(3) + ',' + p.z.toFixed(3), sum = new Map();
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3(), e = new Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
      n.copy(b).sub(a).cross(e.copy(c).sub(a));
      [a, b, c].forEach((p) => { const k = key(p); if (!sum.has(k)) sum.set(k, new Vector3()); sum.get(k).add(n); });
    }
    const nm = new Matrix3().setFromMatrix4(m);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const out = sum.get(key(v)).clone().applyMatrix3(nm);
      if (!RIG) { out.y /= SQ; out.z /= SQ; }
      out.normalize();
      place(v.applyMatrix4(m));
      surface.push(v.x, v.y, v.z);
      normals.push(out.x, out.y, out.z);
    }
    if (angle === null) return;   /* a sculpted form: only its outline and any lines drawn on it by hand */
    const edges = new EdgesGeometry(geometry, angle).attributes.position;
    for (let i = 0; i < edges.count; i++) {
      place(v.fromBufferAttribute(edges, i).applyMatrix4(m));
      lines.push(v.x, v.y, v.z);
    }
  }

  const _a = new Vector3(), _b = new Vector3();
  function seg(a, b) {
    place(_a.set(a[0], a[1], a[2])); place(_b.set(b[0], b[1], b[2]));
    lines.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z);
  }
  function poly(list, closed = true) {
    for (let i = 0; i < list.length - (closed ? 0 : 1); i++) seg(list[i], list[(i + 1) % list.length]);
  }

  /* ---------- shape helpers ---------- */
  function rrect(x0, y0, x1, y1, r) {
    if (x0 > x1) { const t = x0; x0 = x1; x1 = t; }
    if (y0 > y1) { const t = y0; y0 = y1; y1 = t; }
    const s = new Shape();
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r);
    s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
    s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r);
    s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    return s;
  }
  function slab(shape, z0, z1, chamfer = 0, angle = 28) {
    const geo = new ExtrudeGeometry(shape, {
      depth: z1 - z0 - chamfer * 2, curveSegments: 18, steps: 1, bevelEnabled: chamfer > 0,
      bevelThickness: chamfer, bevelSize: chamfer, bevelOffset: -chamfer, bevelSegments: 1
    });
    solid(geo, 0, 0, z0 + chamfer, 0, 0, 0, angle);
  }
  /* a solid between outlines at different depths. Every outline needs the same number of points */
  function loft(list, angle = 34, upright = false) {
    /* always build front-to-back from low z to high z, with outlines running anticlockwise, so faces point outwards */
    const sections = list.slice().sort((a, b) => a.z - b.z).map((S) => {
      const area = S.pts.reduce((sum, p, i) => { const q = S.pts[(i + 1) % S.pts.length]; return sum + p.x * q.y - q.x * p.y; }, 0);
      return { z: S.z, pts: area < 0 ? S.pts.slice().reverse() : S.pts };
    });
    const pos = [], n = sections[0].pts.length;
    const push = (p, z) => pos.push(p.x, p.y, z);
    for (let s = 0; s < sections.length - 1; s++) {
      const A = sections[s], B = sections[s + 1];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        push(A.pts[i], A.z); push(B.pts[j], B.z); push(B.pts[i], B.z);
        push(A.pts[i], A.z); push(A.pts[j], A.z); push(B.pts[j], B.z);
      }
    }
    [[sections[0], true], [sections[sections.length - 1], false]].forEach(([S, first]) => {
      ShapeUtils.triangulateShape(S.pts, []).forEach(([a, b, c]) => {
        const A = S.pts[a], B = S.pts[b], C = S.pts[c];
        const up = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
        const [P, Q] = up === first ? [C, B] : [B, C];
        push(A, S.z); push(P, S.z); push(Q, S.z);
      });
    });
    if (upright) {
      /* slices were built as (x, plan z, height); stand them up as (x, height, z). That mirrors the solid, so flip each
         triangle to keep it facing outwards */
      for (let i = 0; i < pos.length; i += 3) { const t = pos[i + 1]; pos[i + 1] = pos[i + 2]; pos[i + 2] = t; }
      for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    solid(g, 0, 0, 0, 0, 0, 0, angle);
    return pos;
  }
  /* a line along a curved surface: where the plane nx*x + ny*y + nz*z = d cuts the triangles in `tris` */
  function contour(tris, nx, ny, nz, d, keep = () => true) {
    const at = (i) => nx * tris[i] + ny * tris[i + 1] + nz * tris[i + 2] - d;
    for (let i = 0; i < tris.length; i += 9) {
      const hits = [];
      [[0, 3], [3, 6], [6, 0]].forEach(([u, v]) => {
        const a = at(i + u), b = at(i + v);
        if ((a < 0) === (b < 0)) return;
        const t = a / (a - b);
        hits.push([0, 1, 2].map((k) => tris[i + u + k] + (tris[i + v + k] - tris[i + u + k]) * t));
      });
      if (hits.length !== 2) continue;
      const mid = { x: (hits[0][0] + hits[1][0]) / 2, y: (hits[0][1] + hits[1][1]) / 2, z: (hits[0][2] + hits[1][2]) / 2 };
      if (!keep(mid)) continue;
      const e1 = new Vector3(tris[i + 3] - tris[i], tris[i + 4] - tris[i + 1], tris[i + 5] - tris[i + 2]);
      const e2 = new Vector3(tris[i + 6] - tris[i], tris[i + 7] - tris[i + 1], tris[i + 8] - tris[i + 2]);
      const n = e1.cross(e2).normalize().multiplyScalar(0.06);
      seg(hits[0].map((c, k) => c + n.getComponent(k)), hits[1].map((c, k) => c + n.getComponent(k)));
    }
  }
  /* an outline's points, the same number along each of its segments, so outlines of one form line up */
  function ordered(shape, each = 7) {
    const out = [];
    shape.curves.forEach((curve) => { for (let k = 0; k < each; k++) out.push(curve.getPoint(k / each)); });
    return out;
  }
  /* a round part from a side profile of [radius, height] points, built around y, then laid along an axis */
  function turned(x, y, z, profile, axis = 'y', flip = false, segments = 56) {
    const geo = new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), segments);
    const rx = axis === 'z' ? (flip ? -Math.PI / 2 : Math.PI / 2) : 0, rz = axis === 'x' ? (flip ? Math.PI / 2 : -Math.PI / 2) : 0;
    rigid(y, z, () => solid(geo, x, y, z, rx, 0, rz, 30));
  }
  /* a dial's ridges, as lines on its rim */
  function ridges(x, y, z, r, h, count, axis = 'y', from = 0, to = Math.PI * 2) {
    rigid(y, z, () => { for (let i = 0; i < count; i++) {
      const t = from + (to - from) * i / count, c = Math.cos(t) * (r + 0.02), s = Math.sin(t) * (r + 0.02);
      if (axis === 'y') seg([x + c, y, z + s], [x + c, y + h, z + s]);
      else if (axis === 'x') seg([x, y + c, z + s], [x + h, y + c, z + s]);
      else seg([x + c, y + s, z], [x + c, y + s, z + h]);
    } });
  }
  /* a push button on the back of the camera: a collar, then a domed cap. In axis z, -height is towards the back */
  function backButton(x, y, r, z = ZB, h = 1.6, collar = 0.9) {
    turned(x, y, z, [[0, 0], [r + collar, 0], [r + collar, 0.5], [r, 0.5], [r, h], [r * 0.82, h + 0.35], [0, h + 0.35]], 'z', true);
  }
  /* a small button on a top surface */
  function topButton(x, y, z, r, h = 1.1) {
    turned(x, y, z, [[0, 0], [r, 0], [r, h], [r * 0.8, h + 0.3], [0, h + 0.3]], 'y');
  }
  function circle(x, y, z, r, n = 26) {
    const pts = [];
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r, z]); }
    rigid(y, z, () => poly(pts));
  }
  function circleFlat(x, y, z, r) {
    const pts = [];
    for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; pts.push([x + Math.cos(t) * r, y, z + Math.sin(t) * r]); }
    rigid(y, z, () => poly(pts));
  }
  function circleSide(x, y, z, r) {
    const pts = [];
    for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; pts.push([x, y + Math.cos(t) * r, z + Math.sin(t) * r]); }
    poly(pts);
  }
  function box(x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) { solid(new BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }

  /* ---------- lettering and icons, drawn as thin lines laid onto a surface ----------
     A stroke is a list of [u, v] points. For letters v runs from 0 to 1, the height of a capital. `ink` places
     strokes on a surface (`engrave`): O is a point on it, R the direction the text reads, U the direction up the text, and
     s a size in mm. Every mark sits a fraction of a millimetre above its surface, so it is never buried. */
  const TAU = Math.PI * 2;
  const arc = (cx, cy, rx, ry, a0, a1, n = 18) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
    return pts;
  };
  const GLYPH = {
    A: [[[0, 0], [0.3, 1], [0.6, 0]], [[0.12, 0.35], [0.48, 0.35]]],
    C: [[[0.58, 0.82], [0.45, 0.97], [0.28, 1], [0.1, 0.9], [0.01, 0.65], [0.01, 0.35], [0.1, 0.1], [0.28, 0], [0.45, 0.03], [0.58, 0.18]]],
    D: [[[0, 0], [0, 1], [0.3, 1], [0.5, 0.85], [0.6, 0.5], [0.5, 0.15], [0.3, 0], [0, 0]]],
    E: [[[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.5], [0.4, 0.5]]],
    F: [[[0.55, 1], [0, 1], [0, 0]], [[0, 0.5], [0.4, 0.5]]],
    H: [[[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.5], [0.6, 0.5]]],
    I: [[[0.15, 0], [0.15, 1]]],
    J: [[[0.15, 0], [0.15, 1]], [[0, 1], [0.3, 1]], [[0, 0], [0.3, 0]]],   /* an I with serifs, for the Roman numerals */
    K: [[[0, 0], [0, 1]], [[0.55, 1], [0, 0.4]], [[0.15, 0.55], [0.55, 0]]],
    M: [[[0, 0], [0, 1], [0.3, 0.4], [0.6, 1], [0.6, 0]]],
    N: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]],
    O: [arc(0.3, 0.5, 0.3, 0.5, 0, TAU, 20)],
    P: [[[0, 0], [0, 1], [0.35, 1], [0.55, 0.9], [0.6, 0.72], [0.55, 0.55], [0.35, 0.45], [0, 0.45]]],
    R: [[[0, 0], [0, 1], [0.35, 1], [0.55, 0.9], [0.6, 0.72], [0.55, 0.55], [0.35, 0.45], [0, 0.45]], [[0.32, 0.45], [0.6, 0]]],
    S: [[[0.58, 0.85], [0.45, 0.98], [0.2, 1], [0.03, 0.88], [0.03, 0.68], [0.2, 0.52], [0.4, 0.45], [0.58, 0.32], [0.58, 0.12], [0.4, 0], [0.15, 0.02], [0.02, 0.15]]],
    U: [[[0, 1], [0, 0.25], [0.12, 0.04], [0.3, 0], [0.48, 0.04], [0.6, 0.25], [0.6, 1]]],
    Z: [[[0, 1], [0.6, 1], [0, 0], [0.6, 0]]],
    n: [[[0, 0], [0, 0.6]], [[0, 0.45], [0.15, 0.58], [0.3, 0.6], [0.45, 0.5], [0.45, 0]]],
    i: [[[0.1, 0], [0.1, 0.58]], arc(0.1, 0.82, 0.035, 0.035, 0, TAU, 6)],
    1: [[[0.05, 0.8], [0.25, 1], [0.25, 0]], [[0.05, 0], [0.45, 0]]],
    2: [[[0.02, 0.8], [0.12, 0.95], [0.3, 1], [0.48, 0.95], [0.58, 0.78], [0.5, 0.58], [0, 0], [0.6, 0]]],
    3: [[[0.02, 0.9], [0.2, 1], [0.45, 1], [0.58, 0.85], [0.45, 0.58], [0.25, 0.52], [0.45, 0.48], [0.6, 0.3], [0.5, 0.08], [0.3, 0], [0.08, 0.05], [0, 0.15]]],
    6: [[[0.5, 0.95], [0.3, 1], [0.1, 0.9], [0.02, 0.6], [0.02, 0.3], [0.1, 0.08], [0.3, 0], [0.5, 0.08], [0.58, 0.28], [0.5, 0.48], [0.3, 0.55], [0.1, 0.48], [0.02, 0.35]]],
    '?': [[[0.03, 0.78], [0.12, 0.95], [0.3, 1], [0.5, 0.93], [0.56, 0.75], [0.46, 0.58], [0.3, 0.46], [0.3, 0.28]], arc(0.3, 0.05, 0.05, 0.05, 0, TAU, 6)],
    '-': [[[0.05, 0.5], [0.45, 0.5]]]
  };
  const NARROW = { I: 0.3, J: 0.3, i: 0.2, 1: 0.5, '-': 0.5, n: 0.45 };
  const advance = (c) => (NARROW[c] === undefined ? 0.6 : NARROW[c]) + 0.2;
  function engrave(strokes, O, R, U, s) {
    const at = (p) => [O[0] + (R[0] * p[0] + U[0] * p[1]) * s, O[1] + (R[1] * p[0] + U[1] * p[1]) * s, O[2] + (R[2] * p[0] + U[2] * p[1]) * s];
    strokes.forEach((st) => { for (let i = 0; i < st.length - 1; i++) seg(at(st[i]), at(st[i + 1])); });
  }
  /* a line of text centred on O, capitals h mm tall */
  function word(str, O, R, U, h) {
    let w = -0.2;
    for (const c of str) w += advance(c);
    let x = -w / 2;
    for (const c of str) {
      if (GLYPH[c]) engrave(GLYPH[c], [O[0] + (R[0] * x - U[0] * 0.5) * h, O[1] + (R[1] * x - U[1] * 0.5) * h, O[2] + (R[2] * x - U[2] * 0.5) * h], R, U, h);
      x += advance(c);
    }
  }
  /* icons, each inside a box from -1 to 1 */
  const lens = [arc(-0.15, 0.2, 0.55, 0.55, 0, TAU, 20), [[0.24, -0.2], [0.8, -0.8]]];
  const ICON = {
    trash: [[[-0.65, 0.45], [0.65, 0.45]], [[-0.22, 0.45], [-0.22, 0.7], [0.22, 0.7], [0.22, 0.45]], [[-0.5, 0.4], [-0.38, -0.7], [0.38, -0.7], [0.5, 0.4]], [[-0.15, 0.25], [-0.15, -0.5]], [[0.15, 0.25], [0.15, -0.5]]],
    frames: [[[-0.7, -0.5], [-0.7, 0.45], [0.25, 0.45], [0.25, -0.5], [-0.7, -0.5]], [[-0.3, 0.45], [-0.3, 0.8], [0.65, 0.8], [0.65, -0.15], [0.25, -0.15]]],
    play: [[[-0.85, -0.55], [-0.85, 0.55], [0.85, 0.55], [0.85, -0.55], [-0.85, -0.55]], [[-0.25, -0.3], [0.35, 0], [-0.25, 0.3], [-0.25, -0.3]]],
    zoomIn: lens.concat([[[-0.4, 0.2], [0.1, 0.2]], [[-0.15, -0.05], [-0.15, 0.45]]]),
    /* the zoom-out button also carries the thumbnail sheet */
    zoomOut: lens.map((st) => st.map(([x, y]) => [x * 0.8 - 0.45, y * 0.8])).concat([[[-0.77, 0.16], [-0.37, 0.16]], [[0.2, -0.4], [0.2, 0.4], [1, 0.4], [1, -0.4], [0.2, -0.4]], [[0.6, -0.4], [0.6, 0.4]], [[0.2, 0], [1, 0]]]),
    bulb: [arc(0, 0.08, 0.36, 0.36, -0.9, Math.PI + 0.9, 14), [[-0.2, -0.28], [-0.2, -0.5], [0.2, -0.5], [0.2, -0.28]]].concat([0, 45, 90, 135, 180].map((d) => { const a = d * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); return [[c * 0.6, 0.08 + n * 0.6], [c * 0.88, 0.08 + n * 0.88]]; })),
    monitor: [[[-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]], [[-0.85, -0.5], [-0.85, 0.5]], [[0.85, -0.5], [0.85, 0.5]]],
    phones: [arc(0, 0.05, 0.7, 0.7, 0, Math.PI, 16), [[-0.7, 0.05], [-0.7, -0.6], [-0.35, -0.6], [-0.35, 0], [-0.7, 0]], [[0.7, 0.05], [0.7, -0.6], [0.35, -0.6], [0.35, 0], [0.7, 0]]],
    usb: [[[0, -0.9], [0, 0.6]], [[-0.18, 0.6], [0, 0.95], [0.18, 0.6], [-0.18, 0.6]], [[0, -0.45], [0.45, -0.1], [0.45, 0.3]], [[0.3, 0.3], [0.6, 0.3], [0.6, 0.55], [0.3, 0.55], [0.3, 0.3]], [[0, -0.25], [-0.45, 0.1], [-0.45, 0.35]], arc(-0.45, 0.48, 0.13, 0.13, 0, TAU, 10), arc(0, -1, 0.14, 0.14, 0, TAU, 10)],
    remote: [arc(0.25, 0.3, 0.5, 0.38, 0, TAU, 20), [[-0.25, 0.3], [-0.6, 0.3], [-0.8, 0.05], [-0.8, -0.4], [-0.6, -0.65], [0.3, -0.65]]],
    key: [arc(-0.5, 0, 0.3, 0.3, 0, TAU, 14), [[-0.2, 0], [0.85, 0]], [[0.4, 0], [0.4, -0.35]], [[0.7, 0], [0.7, -0.35]]],
    camera: [[[-0.85, -0.5], [-0.85, 0.4], [-0.35, 0.4], [-0.2, 0.7], [0.2, 0.7], [0.35, 0.4], [0.85, 0.4], [0.85, -0.5], [-0.85, -0.5]], arc(0, -0.05, 0.3, 0.3, 0, TAU, 12)],
    video: [[[-0.85, -0.5], [-0.85, 0.5], [0.3, 0.5], [0.3, -0.5], [-0.85, -0.5]], [[0.3, 0.12], [0.85, 0.5], [0.85, -0.5], [0.3, -0.12]]],
    record: [arc(0, 0, 0.9, 0.9, 0, TAU, 20), arc(0, 0, 0.45, 0.45, 0, TAU, 14)],
    expo: [[[-0.85, -0.85], [-0.85, 0.85], [0.85, 0.85], [0.85, -0.85], [-0.85, -0.85]], [[-0.55, -0.55], [0.55, 0.55]], [[-0.62, 0.3], [-0.28, 0.3]], [[-0.45, 0.13], [-0.45, 0.47]], [[0.28, -0.3], [0.62, -0.3]]]
  };
  /* the Nikon wordmark: bold outlined letters, stretched wide and leaning slightly, as on the real camera */
  function nikonMark(O, R, U, h) {
    const letters = [
      [0, [[0, 0], [0.18, 0], [0.18, 0.6], [0.6, 0], [0.8, 0], [0.8, 1], [0.62, 1], [0.62, 0.4], [0.2, 1], [0, 1], [0, 0]]],
      [0.9, [[0, 0], [0.17, 0], [0.17, 0.7], [0, 0.7], [0, 0]]],
      [0.9, [[0, 0.82], [0.17, 0.82], [0.17, 1], [0, 1], [0, 0.82]]],
      [1.17, [[0, 0], [0.17, 0], [0.17, 1], [0, 1], [0, 0]]],
      [1.17, [[0.17, 0.3], [0.5, 0.7], [0.74, 0.7], [0.4, 0.32], [0.78, 0], [0.54, 0], [0.17, 0.24], [0.17, 0.3]]],
      [2.05, arc(0.38, 0.35, 0.38, 0.37, 0, TAU, 24)],
      [2.05, arc(0.38, 0.35, 0.2, 0.2, 0, TAU, 16)],
      [2.91, [[0, 0], [0.17, 0], [0.17, 0.4], [0.2, 0.5], [0.28, 0.56], [0.38, 0.58], [0.48, 0.54], [0.52, 0.44], [0.52, 0], [0.69, 0], [0.69, 0.46], [0.64, 0.6], [0.54, 0.69], [0.4, 0.72], [0.27, 0.69], [0.17, 0.62], [0.17, 0.7], [0, 0.7], [0, 0]]]
    ];
    const SX = 1.45, LEAN = 0.2, W = 3.6 * SX + LEAN;
    letters.forEach(([x0, pts]) => engrave([pts.map(([x, y]) => [(x0 + x) * SX + LEAN * y - W / 2, y - 0.5])], O, R, U, h));
  }

  /* ---------- where things are ---------- */
  /* from the front photo and the back photo (pixels) to model millimetres */
  const fx = (u) => (u - 405) * 0.2413, fy = (v) => -50.75 + (563 - v) * 0.255;
  const bx = (u) => -(u - 395) * 0.243, by = (v) => -50.75 + (560 - v) * 0.255;
  const tx = (u) => -(u - 400) * 0.30;                    /* from the top photo */
  const ZF = 10, ZB = -31, ZM = -37, ZG = 37, ZE = -52;   /* body front, body back, monitor, grip, eyecup */
  const MX = fx(468), MY = fy(397);                       /* centre of the lens mount */
  const HX = fx(468);                                     /* centre of the viewfinder hump */

  /* ---------- body ---------- */
  /* at the back corner a lower shoulder holds the main dial; in front of it one flat plate carries the top display and
     the model name right across to the grip's side; the grip's raised head then steps up from that plate. The side
     leans in towards the base. Only true edges get lines, so no seams show between the parts */
  const DECK = fy(250), HEAD = 33.1, SHOULDER = 23.5, ZSH = -12;
  const lerpTable = (table, z) => {
    if (z <= table[0][0]) return table[0][1];
    for (let i = 1; i < table.length; i++) {
      if (z <= table[i][0]) { const a = table[i - 1], b = table[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); }
    }
    return table[table.length - 1][1];
  };
  /* the side of the body behind the grip, at each height */
  const SIDE = [[-44, -62.6], [10, -64.4], [22, -64.8]], side = (y) => lerpTable(SIDE, y);
  function outline(top) {
    const s = new Shape();
    s.moveTo(-58.5, fy(563));
    s.lineTo(fx(250), fy(563)); s.lineTo(fx(262), fy(560));
    s.lineTo(fx(652), fy(560)); s.quadraticCurveTo(fx(672), fy(558), fx(672), fy(530));
    s.lineTo(fx(672), fy(280)); s.quadraticCurveTo(fx(672), DECK, fx(642), DECK);
    top(s);
    s.lineTo(side(10), 10); s.lineTo(side(-44), -44); s.quadraticCurveTo(-62.3, fy(563), -58.5, fy(563));
    return s;
  }
  const bodyTop = (s) => { s.lineTo(-60.5, DECK); s.quadraticCurveTo(-64.8, DECK - 0.6, side(22), 22); };
  const shoulderTop = (s) => { s.lineTo(-44, DECK); s.lineTo(-48, SHOULDER); s.lineTo(-58.5, SHOULDER); s.quadraticCurveTo(-64.2, SHOULDER - 0.5, side(14), 14); };
  const bodyOutline = () => outline(bodyTop), rearOutline = () => outline(shoulderTop);
  const outlinePts = (s, z, n = 6) => s.getPoints(n).map((p) => [p.x, p.y, z]);
  slab(rearOutline(), ZB, ZSH, 0, null);
  const frontPlate = bodyOutline();
  slab(bodyOutline(), ZSH, 0, 0, null);
  frontPlate.holes.push(new Path().absellipse(MX, MY, 27.5, 27.5 / SQ, 0, Math.PI * 2, true));   /* round once scaled */
  slab(frontPlate, 0, ZF, 0, null);
  poly(outlinePts(rearOutline(), ZB));
  const frontEdge = new Path();
  frontEdge.moveTo(fx(262), fy(560));
  frontEdge.lineTo(fx(652), fy(560)); frontEdge.quadraticCurveTo(fx(672), fy(558), fx(672), fy(530));
  frontEdge.lineTo(fx(672), fy(280)); frontEdge.quadraticCurveTo(fx(672), DECK, fx(642), DECK);
  frontEdge.lineTo(-24, DECK);
  poly(frontEdge.getPoints(6).map((p) => [p.x, p.y, ZF]), false);
  /* the dial's shoulder: its edges running front to back, and the step up to the plate in front of it */
  const shoulder = new Path();
  shoulder.moveTo(-44, DECK); shoulderTop(shoulder);
  poly(shoulder.getPoints(6).map((p) => [p.x, p.y, ZSH]), false);
  const plateEdge = new Path();
  plateEdge.moveTo(-44, DECK); bodyTop(plateEdge);
  poly(plateEdge.getPoints(6).map((p) => [p.x, p.y, ZSH]), false);
  seg([-44, DECK, ZB], [-44, DECK, ZSH]); seg([-48, SHOULDER, ZB], [-48, SHOULDER, ZSH]); seg([-58.5, SHOULDER, ZB], [-58.5, SHOULDER, ZSH]);

  /* the grip, built as horizontal slices stacked from the base to the top. Each slice blends two outlines seen from
     above: HAND, the leather-covered part the fingers hold, which runs out of the body in a soft hollow and comes round
     in a full curve; and TOP, the wider metal head with the dial and shutter, which overhangs the fingers on the side
     facing the lens. Each row is [z, x of the side facing the lens, x of the outer side] */
  const HAND = [[0, -28, -64.6], [6, -28, -65.2], [10, -29.5, -65.4], [14, -33, -65.2], [18, -35.2, -64.7], [22, -36.6, -63.8],
    [26, -38.6, -62.2], [29, -41, -60.2], [31.5, -43.6, -57.8], [33.5, -46, -55.2], [35, -48.6, -52.4]];
  const TOP = [[0, -24, -65], [6, -23.8, -65.4], [10, -23.8, -65.4], [14, -24.1, -65.1], [18, -24.8, -64.4], [22, -26.2, -63.1],
    [26, -28.6, -61], [29, -31.3, -58.6], [31.5, -34.6, -55.6], [33.5, -38, -52.2], [35, -41.8, -48.6]];
  const TIP = 35.4, HAND_TIP = -50.5, TOP_TIP = -45.2;
  /* how far forward the grip reaches at each height: a full belly low down, a notch for the middle finger just under the
     head, and a dome on top that falls away to the front */
  const REACH = [[-50.75, 29.5], [-50.2, 31.4], [-49, 32.8], [-47, 33.9], [-44, 34.7], [-36, 35.3], [-24, 35.6], [-12, 35.3], [-3, 34.3], [4, 33],
    [8, 32.1], [10.5, 32], [12, 32.8], [13.2, 34.6], [14.4, 35.3], [21, 35.2], [24, 34.4], [26.6, 33], [28.5, 31], [30, 28], [31, 24.5], [32, 19], [33.1, 12]];
  /* how far in from the outlines each side is at each height: leaning in towards the base, rounded over the dome */
  const IN_OUTER = [[-50.75, 4.2], [-50.2, 3.1], [-49, 2.5], [-44, 1.9], [-30, 1.2], [-10, 0.5], [6, 0], [21, 0], [26, 1.1], [29, 3], [31, 5.4], [32.3, 8.4], [33.1, 12]];
  const IN_LENS = [[-50.75, 2], [-50.2, 1], [-49, 0.4], [-47, 0], [30, 0], [31.5, 0.9], [32.5, 2.2], [33.1, 4.2]];
  /* the head's back edge slopes up from the top plate */
  const BACK = [[DECK - 0.3, 0], [DECK, 3.5], [HEAD, 7.5]];
  /* height of the grip's top at a point on its centre line, for seating the shutter and buttons */
  const gripTop = (z) => lerpTable(REACH.slice(14).map(([y, r]) => [r, y]).reverse(), z);
  function gripSlice(y) {
    const reach = lerpTable(REACH, y), back = lerpTable(BACK, y), io = lerpTable(IN_OUTER, y), il = lerpTable(IN_LENS, y);
    const t = Math.min(1, Math.max(0, (y - 2) / 11.2)), w = t * t * (3 - 2 * t);   /* 0 hand, 1 head */
    const Z = (z) => back + z / TIP * (reach - back);
    const rows = HAND.map(([z, xl, xo], i) => {
      let a = xo + (TOP[i][2] - xo) * w + io, b = xl + (TOP[i][1] - xl) * w - il;
      if (b - a < 0.8) { const m = (a + b) / 2; a = m - 0.4; b = m + 0.4; }   /* the two sides never cross */
      return [Z(z), a, b];
    });
    const last = rows[rows.length - 1], tipX = Math.min(Math.max(HAND_TIP + (TOP_TIP - HAND_TIP) * w + (io - il) * 0.15, last[1] + 0.2), last[2] - 0.2);
    /* the outer side from the back to the tip, then the side facing the lens from the tip back */
    const pts = rows.map(([z, a]) => new Vector2(a, z));
    pts.push(new Vector2(tipX, Z(TIP)));
    for (let i = rows.length - 1; i >= 0; i--) pts.push(new Vector2(rows[i][2], rows[i][0]));
    return { z: y, pts };
  }
  const GRIP_Y = [-50.75, -50.2, -49.4, -48.4, -47, -45, -40, -34, -28, -22, -16, -10, -5, 0, 3, 6, 8, 9.5, 10.5, 11.4, 12.2, 13, 13.8, 14.6, 16, 18, 21, 24, 25.5,
    27, 28.4, DECK - 0.3, DECK, 30, 30.9, 31.6, 32.2, 32.7, 33.1];
  const gripTris = loft(GRIP_Y.map(gripSlice), null, true);
  /* the edge of the leather against the metal head: along the side, down behind the front corner, then straight across
     under the dial; the dial's slot; the foot of the head on the top plate; and the leather's back edge on the side */
  contour(gripTris, 0, 1, -0.07, 19.6, (p) => p.x < -57 && p.z < 21.8);
  contour(gripTris, 0, 1, 0.642, 35.05, (p) => p.x < -52 && p.z > 21.8 && p.y > 13.6);
  contour(gripTris, 0, 1, 0, 13.6, (p) => p.z > 10.4 && (p.x > -53 || p.z > 33.4));
  contour(gripTris, 0, 1, 0, 21.4, (p) => p.z > 28 && Math.abs(p.x + 45.2) < 10.5);
  contour(gripTris, 0, 1, 0, 14.6, (p) => p.z > 28 && Math.abs(p.x + 45.2) < 10.5);
  contour(gripTris, 0, 1, 0, DECK + 0.15, (p) => p.z < 5 || (p.x > -28 && p.z < 11));
  contour(gripTris, 0, 0, 1, 10.25, (p) => p.x > -45 && p.y < 31);
  poly(GRIP_Y.filter((y) => y > -50 && y < 19.6).map((y) => [gripSlice(y).pts[0].x - 0.05, y, 0]), false);

  /* the red band on the grip's side: it leaves the metal edge at the back, swoops down, and thins out towards the dial.
     It is laid on the grip's surface, a hair above it, and is the one coloured part of the drawing */
  function gripSide(y, z) {   /* the outermost point of the grip at this height and depth */
    let best = 0;
    for (let i = 0; i < gripTris.length; i += 9) {
      const [ax, ay, az, bx_, by_, bz, cx, cy, cz] = gripTris.slice(i, i + 9), d = (by_ - ay) * (cz - az) - (cy - ay) * (bz - az);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((y - ay) * (cz - az) - (cy - ay) * (z - az)) / d, v = ((by_ - ay) * (z - az) - (y - ay) * (bz - az)) / d;
      if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) best = Math.min(best, ax + (bx_ - ax) * u + (cx - ax) * v);
    }
    return best;
  }
  const curve = (pts) => new SplineCurve(pts.map(([z, y]) => new Vector2(z, y))).getPoints(40);
  const bandTop = curve([[6, 19.8], [9.3, 17.1], [14.5, 15.6], [21.7, 16], [29.8, 16.9]]), bandLow = curve([[0.3, 19.5], [5.5, 15.5], [10.9, 13.1], [16.3, 13.6], [23.5, 14.8], [29.9, 16]]);
  const bandRows = [0, 0.25, 0.5, 0.75, 1].map((k) => bandTop.map((a, i) => {
    const b = bandLow[i], z = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
    return [gripSide(y, z) - 0.1, y, z + 0.04];
  }));
  const band = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 40; i++) {
    const A = bandRows[r], B = bandRows[r + 1];
    [A[i], B[i], B[i + 1], A[i], B[i + 1], A[i + 1]].forEach((q) => { const v = place(new Vector3(...q)); band.push(v.x, v.y, v.z); });
  }
  poly(bandRows[0].concat(bandRows[4].slice().reverse()).map(([x, y, z]) => [x - 0.05, y, z]));

  /* ---------- viewfinder hump ---------- */
  /* from the front it tapers to the top; from above it widens towards the back. Its lower edge sweeps around the mount */
  const HUMP_TOP = 47.6;
  function humpSection(z, topY, halfBase, halfTop) {
    const s = new Shape(), r = 3.5, R = 36 / SQ, yb = MY + Math.sqrt(R * R - halfBase * halfBase), mid = MY + R;
    s.moveTo(HX - halfBase, yb); s.quadraticCurveTo(HX, 2 * mid - yb, HX + halfBase, yb);
    s.lineTo(HX + halfTop + 1, topY - r); s.quadraticCurveTo(HX + halfTop, topY, HX + halfTop - r, topY);
    s.lineTo(HX - halfTop + r, topY); s.quadraticCurveTo(HX - halfTop, topY, HX - halfTop - 1, topY - r);
    s.lineTo(HX - halfBase, yb);
    return { z, pts: ordered(s, 8) };
  }
  loft([
    humpSection(ZF + 3.6, 34, 26, 23.5),
    humpSection(ZF, 38.1, 25.8, 20.5),
    humpSection(7, 41.6, 25.5, 18),
    humpSection(1.7, HUMP_TOP, 25, 13.5),
    humpSection(-8, HUMP_TOP, 24.5, 14.5),
    humpSection(-20, HUMP_TOP, 24, 16.5),
    humpSection(ZB + 0.3, HUMP_TOP - 0.5, 23.5, 17)
  ], 30);

  /* accessory shoe, on top of the hump */
  const SHOE_Z = -17, SHOE_Y = HUMP_TOP;
  box(HX, SHOE_Y + 0.35, SHOE_Z, 21, 0.7, 20);
  box(HX - 8.9, SHOE_Y + 1.9, SHOE_Z, 3.2, 2.4, 18.5);    /* rails */
  box(HX + 8.9, SHOE_Y + 1.9, SHOE_Z, 3.2, 2.4, 18.5);
  box(HX - 9.6, SHOE_Y + 3.3, SHOE_Z, 4.6, 0.5, 18.5);
  box(HX + 9.6, SHOE_Y + 3.3, SHOE_Z, 4.6, 0.5, 18.5);
  [[-2.6, 3], [2.6, 3], [0, -2.6], [-3.4, -4], [3.4, -4]].forEach(([dx, dz]) => circleFlat(HX + dx, SHOE_Y + 0.72, SHOE_Z + dz, 0.9));

  /* diopter wheel on one side of the hump, monitor-mode button on the other */
  turned(HX - 20.5, 32, -27, [[0, 0], [4.6, 0], [4.6, 4.2], [3.8, 4.8], [0, 4.8]], 'x', true);
  ridges(HX - 20.5 - 4.2, 32, -27, 4.6, 4.2, 26, 'x');
  turned(HX + 18.2, 41, -22, [[0, 0], [3, 0], [3, 1], [2.4, 1.4], [0, 1.4]], 'x', false);
  rigid(41, -22, () => engrave(ICON.monitor, [HX + 19.66, 41, -22], [0, 0, -1], [0, 1, 0], 1.7));

  /* ---------- lens mount ---------- */
  const atMount = (fn) => rigid(MY, ZF, fn);
  function ring(r0, r1, z0, z1) {
    const s = new Shape();
    s.absarc(MX, MY, r1, 0, Math.PI * 2, false);
    s.holes.push(new Path().absarc(MX, MY, r0, 0, Math.PI * 2, true));
    atMount(() => slab(s, z0, z1));
  }
  ring(32.2, 35, ZF, ZF + 2.2);          /* black collar */
  ring(27.5, 32.2, ZF, ZF + 3.6);        /* polished bayonet ring */
  /* its four screws, with slots */
  atMount(() => [45, 135, 225, 315].forEach((deg) => {
    const a = deg * Math.PI / 180, x = MX + Math.cos(a) * 29.9, y = MY + Math.sin(a) * 29.9, z = ZF + 3.62;
    circle(x, y, z, 1.5, 16);
    seg([x - Math.cos(a + 0.8) * 1.1, y - Math.sin(a + 0.8) * 1.1, z], [x + Math.cos(a + 0.8) * 1.1, y + Math.sin(a + 0.8) * 1.1, z]);
  }));
  /* bayonet tabs inside the throat */
  [[0.25, 1.15], [2.0, 2.95], [3.75, 5.35]].forEach(([a, b]) => {
    const tab = new Shape();
    tab.absarc(MX, MY, 27.5, a, b, false);
    tab.absarc(MX, MY, 25.2, b, a, true);
    atMount(() => slab(tab, ZF - 3.4, ZF - 1.6));
  });
  /* the 11 electrical contacts, along the top of the throat */
  const contacts = new Shape();
  contacts.absarc(MX, MY, 25.2, Math.PI / 2 - 0.68, Math.PI / 2 + 0.68, false);
  contacts.absarc(MX, MY, 22.2, Math.PI / 2 + 0.68, Math.PI / 2 - 0.68, true);
  atMount(() => {
    slab(contacts, ZF - 7, ZF - 6.5);
    for (let i = 0; i < 11; i++) {
      const a = Math.PI / 2 + (i - 5) * 0.105;
      circle(MX + Math.cos(a) * 23.7, MY + Math.sin(a) * 23.7, ZF - 6.48, 0.65, 10);
    }
  });
  /* the sensor, with its housing behind the throat */
  box(MX, MY, 0.05, 47, 34, 0.5);
  box(MX, MY, 0.4, 40.5, 28.5, 0.4);
  box(MX, MY, 0.75, 35.9, 23.9, 0.3);
  /* the pin that locks the lens, beside the release */
  atMount(() => { circle(MX + 29.8, MY, ZF + 3.63, 1.1, 14); circle(MX + 29.8, MY, ZF + 3.64, 0.6, 10); });
  /* index mark on the collar */
  atMount(() => circle(fx(559), fy(284), ZF + 2.23, 0.9, 12));

  /* ---------- front of the body ---------- */
  /* the raised strip that carries the two function buttons, hugging the mount */
  const strip = new Shape();
  strip.absarc(MX, MY, 40.6, Math.PI * 0.93, Math.PI * 1.25, false);
  strip.absarc(MX + Math.cos(Math.PI * 1.25) * 37.8, MY + Math.sin(Math.PI * 1.25) * 37.8, 2.8, Math.PI * 1.25, Math.PI * 2.25, false);
  strip.absarc(MX, MY, 35, Math.PI * 1.25, Math.PI * 0.93, true);
  strip.absarc(MX + Math.cos(Math.PI * 0.93) * 37.8, MY + Math.sin(Math.PI * 0.93) * 37.8, 2.8, Math.PI * 1.93, Math.PI * 2.93, false);
  atMount(() => slab(strip, ZF, ZF + 1.2));
  /* Fn1 and Fn2: tall rounded keys, following the curve of the mount */
  function fnKey(u, v, deg, w = 5.4, h = 10.4) {
    const k = rrect(-w / 2, -h / 2, w / 2, h / 2, 2.4);
    const geo = new ExtrudeGeometry(k, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelOffset: -0.5, bevelSegments: 1, curveSegments: 10 });
    const inner = rrect(-w / 2 + 1.1, -h / 2 + 1.1, w / 2 - 1.1, h / 2 - 1.1, 1.5).getSpacedPoints(30).slice(0, 30);
    const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    atMount(() => {
      solid(geo, fx(u), fy(v), ZF + 1.1, 0, 0, deg * Math.PI / 180);
      poly(inner.map((p) => [fx(u) + p.x * ca - p.y * sa, fy(v) + p.x * sa + p.y * ca, ZF + 3.22]));
    });
  }
  fnKey(311, 386, 0);
  fnKey(331, 472, 28);
  /* lens release */
  fnKey(620, 397, 0, 5.6, 13);
  /* Z badge, moulded into the right shoulder */
  const zx = fx(632), zy = fy(316), zw = 3.2, zh = 2.4, zf = ZF + 0.03;
  poly([[zx - zw, zy + zh, zf], [zx + zw, zy + zh, zf], [zx - zw + 1.5, zy - zh + 0.8, zf], [zx + zw - 0.2, zy - zh + 0.8, zf], [zx + zw - 0.8, zy - zh, zf], [zx - zw - 0.8, zy - zh, zf], [zx + zw - 2.2, zy + zh - 0.9, zf], [zx - zw + 0.6, zy + zh - 0.9, zf]]);
  /* the Nikon wordmark, on the sloped front of the viewfinder hump. The slope climbs 0.755 mm for every mm along it
     and falls back 0.657 mm, so the lettering lies in that plane, a hair above the surface */
  const SLOPE_UP = [0, 0.755, -0.657], SLOPE_OUT = [0, 0.657, 0.755];
  nikonMark([HX + SLOPE_OUT[0] * 0.14, 38.1 + 0.755 * 4 + SLOPE_OUT[1] * 0.14, 10 - 0.657 * 4 + SLOPE_OUT[2] * 0.14], [1, 0, 0], SLOPE_UP, 4.6);
  /* Fn1 and Fn2, printed on the body beside their keys */
  atMount(() => {
    word('Fn1', [fx(312), fy(413), ZF + 1.24], [1, 0, 0], [0, 1, 0], 1.7);
    word('Fn2', [fx(321), fy(441), ZF + 1.24], [1, 0, 0], [0, 1, 0], 1.7);
  });
  /* round cover on the right shoulder */
  turned(fx(634), fy(277), ZF, [[0, 0], [3.2, 0], [3.2, 0.5], [2.6, 0.7], [0, 0.7]], 'z');
  /* panel seams, where the body's covering meets the metal top and base */
  poly([[fx(297), fy(296), ZF + 0.03], [fx(345), fy(296), ZF + 0.03]], false);
  poly([[fx(590), fy(296), ZF + 0.03], [fx(672), fy(296), ZF + 0.03]], false);
  poly([[fx(262), fy(548), ZF + 0.03], [fx(672), fy(548), ZF + 0.03]], false);

  /* ---------- top of the grip ---------- */
  /* shutter release in its power-switch collar, near the front of the grip and tilted to follow its slope */
  const SX_ = -43.6, SZ_ = 26, SY_ = gripTop(SZ_) - 1.2, TILT = 0.3, LEVER = 0.59;
  rigid(SY_, SZ_, () => {
    solid(new LatheGeometry([[0, -3], [7.4, -3], [8.6, 0], [8.6, 1.8], [7.8, 2.4], [5, 2.4], [0, 2.4]].map(([r, h]) => new Vector2(r, h)), 56), SX_, SY_, SZ_, TILT, 0, 0, 30);
    solid(new LatheGeometry([[0, 0], [4.8, 0], [4.8, 1.2], [4.1, 2.5], [2.2, 2.8], [0, 2.8]].map(([r, h]) => new Vector2(r, h)), 40), SX_, SY_ + 0.9, SZ_ + 0.24, TILT, 0, 0, 30);
    /* the power switch lever, on the rim towards the lens */
    const dz = Math.cos(LEVER) * 8.3;
    box(SX_ + Math.sin(LEVER) * 8.3, SY_ + 1.6 - Math.tan(TILT) * dz, SZ_ + dz, 3.6, 2, 3, TILT, LEVER, 0);
  });
  /* the sub-command dial, set into the front of the grip: a wide drum that only just breaks the surface */
  const drum = new CylinderGeometry(9.6, 9.6, 5.6, 64);
  drum.scale(1, 1, 0.47);
  rigid(18, 32, () => {
    solid(drum, -45.2, 18, 32, 0, 0, 0, 40);
    for (let i = 0; i <= 46; i++) {
      const t = -0.15 + (Math.PI + 0.3) * i / 46, x = -45.2 + Math.cos(t) * 9.63, z = 32 + Math.sin(t) * 4.53;
      seg([x, 15.2, z], [x, 20.8, z]);
    }
  });
  /* record, ISO and exposure buttons, in an arc behind the shutter. Each label is placed with its button */
  [[-33.2, 16, 2.8], [-43.6, 12.2, 2.7], [-54.4, 11.6, 2.7]].forEach(([x, z, r], i) => {
    const y = gripTop(z) - 0.5, O = [x, y + 1.45, z], R = [-1, 0, 0], U = [0, 0, 1];
    rigid(y, z, () => {
      topButton(x, y, z, r);
      if (i === 1) word('ISO', O, R, U, 1.15); else engrave(i ? ICON.expo : ICON.record, O, R, U, i ? 1.35 : 1.5);
    });
  });
  /* the small lamp between the exposure button and the shutter */
  const lampY = gripTop(17.5) + 0.25;
  poly(rrect(-52.4, 16.8, -49.4, 18.2, 0.65).getPoints(4).map((p) => [p.x, lampY, p.y]));
  /* OFF and ON, printed round the power-switch collar on the side away from the lens, their tops towards the button */
  rigid(SY_, SZ_, () => [['OFF', 222], ['ON', 180]].forEach(([t, deg]) => {
    const a = deg * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), k = Math.tan(TILT), dz = n * 6.5;
    word(t, [SX_ + c * 6.5, SY_ + 2.4 - k * dz + 0.18, SZ_ + dz], [n, -k * -c, -c], [-c, k * n, -n], 1.25);
  }));
  /* the model name, on the grip's top surface behind the exposure button */
  word('Z6JJJ', [-53, DECK + 0.12, -4], [-1, 0, 0], [0, 0, 1], 2.6);
  /* the top display's light button, the speaker's holes, and the mark of the focal plane */
  rigid(DECK, -15.8, () => { topButton(-39.6, DECK, -15.8, 2.7); engrave(ICON.bulb, [-39.6, DECK + 1.44, -15.8], [-1, 0, 0], [0, 0, 1], 1.7); });
  [[0, 0]].concat([0, 60, 120, 180, 240, 300].map((d) => [Math.cos(d * Math.PI / 180) * 1.75, Math.sin(d * Math.PI / 180) * 1.75])).forEach(([dx, dz]) => circleFlat(-41.2 + dx, DECK + 0.12, -3.6 + dz, 0.45));
  circleFlat(-35.8, DECK + 0.12, -3, 0.9); seg([-37.4, DECK + 0.12, -3], [-34.2, DECK + 0.12, -3]);
  /* top display, on the deck between the hump and the grip */
  const LX0 = -32.6, LX1 = -10.6, LZ0 = 1, LZ1 = -21.4;
  box((LX0 + LX1) / 2, DECK + 0.25, (LZ0 + LZ1) / 2, LX1 - LX0 + 1.2, 0.5, LZ0 - LZ1 + 1.2);
  box((LX0 + LX1) / 2, DECK + 0.55, (LZ0 + LZ1) / 2, LX1 - LX0 - 1, 0.3, LZ0 - LZ1 - 1);
  /* rear main command dial, standing on the shoulder above the thumb */
  turned(bx(620), SHOULDER - 0.5, -22, [[0, 0], [9.9, 0], [9.9, 6], [9.2, 6.5], [0, 6.5]], 'y');
  ridges(bx(620), SHOULDER - 0.5, -22, 9.9, 6, 58, 'y');

  /* ---------- top of the right shoulder: mode dial ---------- */
  const DX = 46.4, DY = DECK, DZ = -9;
  turned(DX, DY, DZ, [[0, 0], [11.9, 0], [11.9, 0.8], [11, 0.8], [11, 6.4], [10.3, 7], [3.4, 7], [3.4, 7.2], [2.5, 7.2], [2.5, 8], [0, 8]], 'y', false, 72);
  ridges(DX, DY + 0.8, DZ, 11, 5.6, 72, 'y');
  /* the modes, printed around the dial's top with each label's top pointing outwards */
  /* angles in degrees around the dial, set as in the photos: AUTO against the index mark beside the hump, then P, S, A round the front */
  rigid(DY, DZ, () => [['P', 135], ['S', 90], ['A', 45], ['M', 0], ['U3', -45], ['U2', -90], ['U1', -135]].forEach(([t, deg]) => {
    const a = deg * Math.PI / 180, dx = Math.cos(a), dz = Math.sin(a);
    word(t, [DX + dx * 7.6, DY + 7.04, DZ + dz * 7.6], [-dz, 0, dx], [dx, 0, dz], 1.8);
  }));
  rigid(DY, DZ, () => engrave(ICON.camera, [DX - 7.6, DY + 7.04, DZ], [0, 0, -1], [-1, 0, 0], 1.2));   /* the green AUTO mark */
  circleFlat(DX - 12.9, DECK + 0.1, DZ, 0.5);

  /* ---------- back: viewfinder and eyecup ---------- */
  /* the eyecup's outline, as seen from behind: narrow at the top, widest low down */
  function cupOutline(g) {
    const pts = [[268, 178], [398, 178], [404, 200], [420, 245], [420, 285], [398, 308], [268, 308], [245, 285], [245, 245], [262, 200]];
    const s = new Shape();
    const P = (i) => { const p = pts[i % pts.length], cu = 332, cv = 240; return new Vector2(bx(cu + (p[0] - cu) * (1.12 + g)), by(p[1] + (p[1] - cv) * g)); };
    const mid = (a, b) => new Vector2((a.x + b.x) / 2, (a.y + b.y) / 2);
    const start = mid(P(pts.length - 1), P(0));
    s.moveTo(start.x, start.y);
    for (let i = 0; i < pts.length; i++) { const c = P(i), e = mid(c, P(i + 1)); s.quadraticCurveTo(c.x, c.y, e.x, e.y); }
    return s;
  }
  const cup = (z, g) => ({ z, pts: ordered(cupOutline(g)) });
  loft([cup(ZB, -0.2), cup(-37, -0.14), cup(-44, -0.02), cup(ZE + 2.2, 0)], null);
  /* the eyecup's opening */
  const lip = cupOutline(0);
  lip.holes.push(new Path(rrect(bx(372), by(282), bx(296), by(222), 3.2).getPoints(10).reverse()));
  slab(lip, ZE, ZE + 2.2);
  /* the eyepiece, set back inside */
  const eye = rrect(bx(372), by(282), bx(296), by(222), 3.2);
  eye.holes.push(new Path(rrect(bx(362), by(274), bx(306), by(230), 2).getPoints(10).reverse()));
  slab(eye, ZE + 6, ZE + 7);
  slab(rrect(bx(362), by(274), bx(306), by(230), 2), ZE + 8.5, ZE + 9);
  /* eye sensors, above the opening */
  poly([[bx(346), by(214), ZE - 0.02], [bx(318), by(214), ZE - 0.02], [bx(318), by(205), ZE - 0.02], [bx(346), by(205), ZE - 0.02]]);

  /* ---------- back: vari-angle monitor ---------- */
  slab(rrect(bx(498), by(547), bx(160), by(318), 3.2), ZM, ZB, 1);
  poly([[bx(175), by(345), ZM - 0.02], [bx(478), by(345), ZM - 0.02], [bx(478), by(523), ZM - 0.02], [bx(175), by(523), ZM - 0.02]]);
  /* the site's logo in the middle of the blank screen: the outlines of images/mine/hb-filled.svg, in its own units */
  [[[84.5,131.0],[31.9,131.0],[31.9,106.1],[32.4,100.8],[34.0,95.9],[36.4,91.4],[39.6,87.5],[43.5,84.3],[48.0,81.9],[52.9,80.3],[58.2,79.8],[64.5,79.8],[68.5,80.2],[72.3,81.4],[75.7,83.2],[78.6,85.7],[81.1,88.6],[82.9,92.0],[84.1,95.8],[84.5,99.8],[84.5,131.0]],[[37.9,125.0],[78.5,125.0],[78.5,99.8],[78.2,97.0],[77.4,94.3],[76.1,92.0],[74.4,89.9],[72.3,88.2],[69.9,86.9],[67.3,86.1],[64.5,85.8],[58.2,85.8],[54.1,86.2],[50.3,87.4],[46.9,89.3],[43.8,91.8],[41.4,94.8],[39.5,98.2],[38.3,102.0],[37.9,106.1],[37.9,125.0]],[[31.9,83.9],[31.9,20.6],[54.6,20.6],[54.6,73.3],[51.8,73.5],[49.6,73.7],[47.4,74.1],[45.3,74.6],[43.3,75.3],[41.5,76.1],[39.8,77.0],[38.3,78.0],[37.0,79.1],[31.9,83.9]],[[37.9,41.8],[37.9,71.2],[39.1,70.6],[40.3,70.0],[41.6,69.5],[42.9,69.1],[44.3,68.7],[45.7,68.3],[47.1,68.0],[48.6,67.8],[48.6,26.6],[37.9,26.6],[37.9,41.8]],[[89.5,71.8],[84.2,71.3],[79.3,69.8],[74.8,67.3],[70.9,64.1],[67.7,60.2],[65.3,55.8],[63.7,50.8],[63.2,45.5],[63.2,42.9],[63.7,38.4],[65.0,34.2],[67.0,30.5],[69.7,27.2],[73.0,24.5],[76.8,22.4],[81.0,21.1],[85.4,20.6],[115.8,20.6],[115.8,45.5],[115.2,50.8],[113.7,55.8],[111.3,60.2],[108.1,64.1],[104.2,67.3],[99.7,69.8],[94.8,71.3],[89.5,71.8]],[[85.4,26.6],[82.2,27.0],[79.1,27.9],[76.4,29.4],[74.0,31.4],[72.0,33.8],[70.5,36.6],[69.5,39.6],[69.2,42.9],[69.2,45.5],[69.6,49.6],[70.8,53.4],[72.7,56.9],[75.2,59.9],[78.2,62.4],[81.6,64.2],[85.4,65.4],[89.5,65.8],[93.6,65.4],[97.4,64.2],[100.8,62.4],[103.8,59.9],[106.3,56.9],[108.2,53.4],[109.4,49.6],[109.8,45.5],[109.8,26.6],[85.4,26.6]],[[115.8,131.0],[93.1,131.0],[93.1,78.4],[93.2,78.4],[93.5,78.3],[94.0,78.3],[94.5,78.3],[95.0,78.2],[95.4,78.2],[95.7,78.2],[95.8,78.2],[98.1,77.9],[100.3,77.5],[102.4,77.0],[104.4,76.3],[106.2,75.6],[107.9,74.7],[109.4,73.7],[110.7,72.6],[115.8,67.8],[115.8,131.0]],[[99.1,125.0],[109.8,125.0],[109.8,80.5],[108.6,81.1],[107.4,81.6],[106.1,82.1],[104.7,82.6],[103.4,83.0],[102.0,83.3],[100.5,83.6],[99.1,83.8],[99.1,125.0]]]
    .forEach((loop) => poly(loop.map(([x, y]) => [bx(326.5 + (x - 73.84) * 0.68), by(434 + (y - 75.8) * 0.68), ZM - 0.02])));
  /* the tab for pulling the screen out */
  slab(rrect(bx(520), by(465), bx(494), by(395), 2.4), -35.5, ZB, 0.6);
  /* the hinge block beside the screen */
  slab(rrect(bx(160), by(547), 64.3, by(320), 2.2), -35.5, ZB, 1.2);
  [-39, 0.7].forEach((y) => seg([bx(160), y, -35.53], [63.1, y, -35.53]));   /* its joints */

  /* ---------- back: controls ---------- */
  /* playback lock and delete, grouped in a shallow pill */
  slab(rrect(bx(232), by(297), bx(158), by(269), 3.4), ZB - 0.5, ZB, 0.15);
  backButton(bx(172), by(283), 2.9, ZB - 0.5, 1.2, 0.2);
  backButton(bx(215), by(283), 2.9, ZB - 0.5, 1.2, 0.2);
  /* DISP, with the photo/video selector around it */
  turned(bx(475), by(280), ZB, [[0, 0], [5.5, 0], [5.5, 1.6], [4.8, 2], [0, 2]], 'z', true);
  backButton(bx(475), by(280), 3.1, ZB - 2, 1, 0.2);
  box(bx(475) - 6.6, by(282), ZB - 1, 4.6, 3, 2);
  /* AF-ON */
  backButton(bx(555), by(280), 3.1, ZB, 1.8, 1.2);
  /* sub-selector joystick */
  turned(bx(556), by(333), ZB, [[0, 0], [5.2, 0], [5.2, 0.6], [3.5, 0.6], [3.3, 2.4], [2.9, 3.2], [0, 3.4]], 'z', true);
  const JX = bx(556), JY = by(333), JZ = ZB - 3.42;
  rigid(JY, ZB, () => {
    /* the cap's crosshatch, and four marks on the ring */
    [-1.7, 0, 1.7].forEach((o) => { const l = Math.sqrt(2.8 * 2.8 - o * o), k = Math.SQRT1_2; [1, -1].forEach((d) => seg([JX + (o - l) * k, JY + (o + l) * k * d, JZ], [JX + (o + l) * k, JY + (o - l) * k * d, JZ])); });
    [0, 1, 2, 3].forEach((i) => { const c = Math.cos(i * Math.PI / 2), n = Math.sin(i * Math.PI / 2); seg([JX + c * 3.9, JY + n * 3.9, ZB - 0.63], [JX + c * 4.9, JY + n * 4.9, ZB - 0.63]); });
  });
  /* info button */
  backButton(bx(550), by(380), 2.9, ZB, 1.5, 0.5);
  /* multi selector, OK in the centre */
  turned(bx(568), by(436), ZB, [[0, 0], [7.8, 0], [7.8, 0.6], [6.9, 0.6], [6.9, 1.6], [6.4, 2], [3.3, 1.5], [3.3, 0.9], [0, 0.9]], 'z', true, 72);
  backButton(bx(568), by(436), 2.6, ZB - 0.9, 1.4, 0);
  rigid(by(436), ZB, () => { for (let i = 0; i < 8; i++) {
    const c = Math.cos(i * Math.PI / 4), n = Math.sin(i * Math.PI / 4), x = bx(568), y = by(436), z = ZB - 2.03;
    seg([x + c * 5.2, y + n * 5.2, z], [x + c * 6.4, y + n * 6.4, z]);
  } });
  /* zoom, menu and playback */
  backButton(bx(548), by(492), 2.9, ZB, 1.4, 0.5);
  backButton(bx(590), by(492), 3, ZB, 1.4, 0.5);
  backButton(bx(546), by(528), 2.9, ZB, 1.4, 0.5);
  backButton(bx(591), by(528), 3, ZB, 1.4, 0.5);
  /* the recess the two zoom buttons share */
  poly(outlinePts(rrect(bx(531), by(546), bx(564), by(475), 3.8), ZB - 0.03));
  /* card access light */
  circle(bx(575), by(382), ZB - 0.01, 0.8, 12);

  /* the thumb rest: leather that swells out of the back below the main dial, wraps round the corner and runs on along the
     side to the card door, dying away towards the base; and the small pad below it. Built as slices, each
     [height, x of its inner edge, x of its outer side, how far back it swells] */
  function thumbRest(rows) {
    const slices = rows.map(([y, xi, xSide, d]) => {
      const xo = Math.min(xSide, side(y) - 0.4);   /* always just proud of the body */
      const pts = [new Vector2(xi, -30.6)], xr = xo + 4.6;
      for (let i = 1; i <= 9; i++) { const t = i / 9; pts.push(new Vector2(xi + (xr - xi) * t, -31.2 - (d - 31.2) * Math.sin(t * Math.PI / 2))); }
      for (let i = 1; i <= 6; i++) { const t = i / 6; pts.push(new Vector2(xr + (xo - xr) * (2 * t - t * t), -d + 6 * t * t)); }
      const n = pts.length;
      pts.push(new Vector2((xo + side(y)) / 2 - 0.1, (-d + 6 - 17) / 2), new Vector2(side(y) - 0.12, -17));
      pts.push(new Vector2(side(y) + 5, -17), new Vector2(xi, -24));
      return { z: y, pts, n: n + 2 };
    });
    loft(slices, null, true);
    const edge = (S, i, dy = 0) => [S.pts[i].x - 0.04, S.z + dy, S.pts[i].y - 0.06], first = slices[0], last = slices[slices.length - 1];
    [[first, -0.05], [last, 0.05]].forEach(([S, dy]) => poly(S.pts.slice(0, S.n).map((p, i) => edge(S, i, dy)), false));
    poly(slices.map((S) => edge(S, 1)), false);
    poly(slices.map((S) => edge(S, S.n - 1)), false);
  }
  thumbRest([[-34, -52.2, -62.8, 32.4], [-28, -52.2, -62.9, 32.4], [-22, -52.1, -63.1, 32.6], [-17, -52, -63.4, 33], [-14, -51.5, -63.6, 33.4], [-10.5, -49.4, -64, 34.2], [-7, -47.2, -64.6, 35.4],
    [-4, -46.2, -65.3, 36.6], [-1, -46, -65.8, 37.6], [2.5, -46, -66, 38.1], [6, -46, -65.8, 37.8], [9, -46, -65.3, 36.7], [12, -46.1, -64.8, 35], [14.5, -46.6, -64.5, 33.2]]);
  thumbRest([[-45, -53.6, -61.6, 31.8], [-44, -52.5, -62.5, 32.2], [-42, -52.2, -62.8, 32.5], [-36.8, -52.2, -62.9, 32.5], [-35.4, -52.4, -62.8, 32.2]]);

  /* ---------- back: the icons and names printed on the buttons, as on Nikon's photo ----------
     Seen from behind, text reads towards -x. Each mark sits just behind its button's cap. */
  const BR = [-1, 0, 0], BU = [0, 1, 0], mark = (z) => z - 0.05;
  const engraveB = (icon, O, s) => rigid(O[1], ZB, () => engrave(icon, O, BR, BU, s));
  const wordB = (t, O, h) => rigid(O[1], ZB, () => word(t, O, BR, BU, h));
  engraveB(ICON.frames, [bx(172), by(283), mark(ZB - 2.05)], 1.6);          /* release mode */
  engraveB(ICON.trash, [bx(215), by(283), mark(ZB - 2.05)], 1.6);           /* delete */
  engraveB(ICON.key, [bx(172), by(306), mark(ZB - 0.5)], 1.3);              /* protect, printed below the pair */
  engraveB(ICON.camera, [bx(444), by(279), mark(ZB)], 1.1);                 /* still / video, either side of DISP's lever */
  engraveB(ICON.video, [bx(444), by(298), mark(ZB)], 1.1);
  wordB('DISP', [bx(475), by(280), mark(ZB - 3.35)], 1.5);
  wordB('AF-ON', [bx(555), by(280), mark(ZB - 2.15)], 1.25);
  wordB('i', [bx(550), by(380), mark(ZB - 1.85)], 2.8);
  wordB('OK', [bx(568), by(436), mark(ZB - 2.65)], 1.6);
  engraveB(ICON.zoomIn, [bx(548), by(492), mark(ZB - 1.75)], 1.6);
  wordB('MENU', [bx(590), by(492), mark(ZB - 1.75)], 1.05);
  engraveB(ICON.zoomOut, [bx(546), by(528), mark(ZB - 1.75)], 1.6);
  wordB('?', [bx(530), by(547), mark(ZB)], 1.8);
  engraveB(ICON.play, [bx(591), by(528), mark(ZB - 1.75)], 1.5);

  /* ---------- sides ---------- */
  /* strap lugs: a round post with a ring */
  [[fx(672), 23.5, -2.9, 1], [side(23), 23, -10.7, -1]].forEach(([x, y, z, dir]) => rigid(y, z, () => {
    turned(x - dir * 0.6, y, z, [[0, 0], [2.9, 0], [2.9, 0.9], [1.6, 1.3], [1.6, 2.6], [2.2, 3.2], [2, 4.2], [0, 4.6]], 'x', dir < 0, 28);
    solid(new TorusGeometry(3.4, 0.55, 8, 26), x + dir * 2, y - 1.8, z, 0, Math.PI / 2, 0, 48);
  }));
  /* a screw head on a side */
  const screw = (x, y, z) => { circleSide(x, y, z, 1.15); seg([x, y - 0.6, z - 0.6], [x, y + 0.6, z + 0.6]); seg([x, y + 0.6, z - 0.6], [x, y - 0.6, z + 0.6]); };
  /* the port covers below the mode dial: microphone over headphones, then USB and HDMI over the accessory socket */
  const PX = fx(672) + 0.06, across = [0, 0, -1], UP = [0, 1, 0];
  const onPorts = (pts, closed = true) => poly(pts.map(([z, y]) => [PX, y, z]), closed);
  const cover = (z0, y0, z1, y1) => onPorts(rrect(z0, y0, z1, y1, 2.2).getPoints(4).map((p) => [p.x, p.y]));
  cover(-7.2, -21.8, 7.4, 13.4); onPorts([[-7.2, -4.4], [7.4, -4.4]], false);
  onPorts([[-8.4, 15.4], [-18.6, 15.4], [-23, 10], [-23.4, 8], [-23.4, -39.8], [-22.6, -41.4], [-21.2, -41.8], [-10.4, -41.8], [-9, -41.2], [-8.4, -39.8]]);
  onPorts([[-8.4, -26.7], [-23.4, -26.7]], false);
  onPorts([[-4.4, -21.8], [-3.8, -23], [2.6, -23], [3.2, -21.8]], false); onPorts([[-20.6, -41.8], [-20, -43], [-13, -43], [-12.4, -41.8]], false);   /* finger tabs */
  word('MIC', [PX + 0.02, 4.6, 0.2], across, UP, 3);
  engrave(ICON.phones, [PX + 0.02, -12.6, 0], across, UP, 2.3);
  engrave(ICON.usb, [PX + 0.02, 4.2, -15.9], [0, 1, 0], [0, 0, -1], 3.2);
  word('HDMI', [PX + 0.02, -12.4, -15.9], [0, 1, 0], [0, 0, 1], 2.9);
  engrave(ICON.remote, [PX + 0.02, -34, -15.9], across, UP, 2.8);
  screw(PX, 22.2, -13.8);
  /* the memory card door beside the thumb rest: its lettered plate, the ridge the thumb pushes, and the channel it
     slides along; then the screws, and the seams of the metal above and below */
  const onGrip = (pts, closed = true, out = 0.08) => poly(pts.map(([z, y]) => [side(y) - out, y, z]), closed);
  onGrip([[-11.2, 14.6], [-9.2, 14.6], [-9, 6], [-7.6, 2.4], [-6.8, -22], [-5.9, -25.6], [-5.6, -36], [-6.8, -36], [-9, -24.6], [-11.4, -18.8], [-11.6, 2.8], [-10.9, 6]]);
  onGrip([[-10.3, -2.6], [-10.3, -18.4]], false); onGrip([[-9.1, -2.6], [-9.1, -18.4]], false);
  onGrip([[-17, 15], [-17, -36.4], [-1.4, -36.4], [-1.4, 15]]);
  onGrip([[-31, 17], [-1, 17]], false); onGrip([[-17, -36.4], [-17, -45.5]], false);
  word('CARD', [side(-12) - 0.1, -12, -14.2], [0, 1, 0], [0, 0, -1], 2.1);
  screw(side(13) - 0.1, 12.6, -4.2); screw(side(-40) - 0.1, -40.2, -3.4); screw(side(21) - 0.1, 21.6, -3.4);
  /* base: battery door, tripod socket, seams */
  const BY = fy(560) - 0.06, BG = fy(563) - 0.06;
  circleFlat(MX, BY, -4, 5.6);
  circleFlat(MX, BY, -4, 3.2);
  poly([[-57, BG, 16], [-38, BG, 16], [-38, BG, -20], [-57, BG, -20]]);
  circleFlat(-54, BG, -17, 1.6);
  poly([[fx(420), BY, 7], [fx(560), BY, 7]], false);
  poly([[fx(420), BY, -24], [fx(560), BY, -24]], false);

  /* ---------- turning it into one drawing ---------- */
  const model = new Group();
  /* centre the camera on its real middle, including the eyecup */
  const offsetZ = (ZG + ZE) * SQ / -2;
  function shifted(list) {
    const out = new Float32Array(list.length);
    for (let i = 0; i < list.length; i += 3) { out[i] = list[i]; out[i + 1] = list[i + 1]; out[i + 2] = list[i + 2] + offsetZ; }
    return new Float32BufferAttribute(out, 3);
  }

  const solidGeo = new BufferGeometry();
  solidGeo.setAttribute('position', shifted(surface));
  solidGeo.setAttribute('hullN', new Float32BufferAttribute(normals, 3));
  const fill = new Mesh(solidGeo, new MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }));
  fill.frustumCulled = false;

  const hullMat = new ShaderMaterial({
    side: BackSide,
    uniforms: { res: { value: new Vector2(1, 1) }, width: { value: 0 }, ink: { value: new Vector3(0x11 / 255, 0x18 / 255, 0x27 / 255) } },
    vertexShader: 'attribute vec3 hullN; uniform vec2 res; uniform float width;'
      + 'void main(){ vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.0);'
      + 'vec3 n=normalize(normalMatrix*hullN); vec2 d=(projectionMatrix*vec4(n,0.0)).xy;'
      + 'float l=length(d); if(l>0.00001) d/=l; c.xy+=d*width*2.0*c.w/res; c.z+=0.00002*c.w; gl_Position=c; }',
    fragmentShader: 'uniform vec3 ink; void main(){ gl_FragColor=vec4(ink,1.0); }'
  });
  const hull = new Mesh(solidGeo, hullMat);
  hull.frustumCulled = false;

  const lineGeo = new BufferGeometry();
  lineGeo.setAttribute('position', shifted(lines));
  const ink = new LineSegments(lineGeo, new LineBasicMaterial({ color: 0x111827 }));
  ink.frustumCulled = false;
  const totalLines = lines.length / 3;

  const bandGeo = new BufferGeometry();
  bandGeo.setAttribute('position', shifted(band));
  const bandMat = new MeshBasicMaterial({ color: 0xe3211b, side: DoubleSide, transparent: true });
  const bandMesh = new Mesh(bandGeo, bandMat);
  bandMesh.frustumCulled = false;

  model.add(hull, fill, bandMesh, ink);

  return { model, bandMat, ink, lineGeo, totalLines, hullMat, offsetZ, SQ, ZM, BY, bx, by, MX, MY };
}
