// 심장 모양을 '거리 함수(SDF)'로 정의하고, 격자에 찍은 뒤 표면을 뽑아낸다.
// 화면 왼쪽(-x)이 몸의 오른쪽, +y가 머리, +z가 가슴 앞쪽이다.
import * as THREE from 'three';
import { PART_ID as ID } from './parts.js';

const V = (a) => new THREE.Vector3(...a);

// 방: 구간 [시작, 끝, 시작 반지름, 끝 반지름] 또는 타원체
const CHAMBERS = [
  { id: ID.ra, side: 0, wall: 0.1, ell: [[-1.22, 0.64, -0.02], [0.62, 0.7, 0.56]] },
  { id: ID.rv, side: 0, wall: 0.14, segs: [
    [[-0.72, -0.62, 0.42], [0.5, -1.72, 0.6], 0.48, 0.25],
    [[-0.4, -0.85, 0.52], [0.08, -1.0, 0.6], 0.44, 0.3],
    [[-0.5, -0.65, 0.5], [-0.05, 0.1, 0.78], 0.42, 0.3],
    [[-0.05, 0.1, 0.78], [0.08, 0.36, 0.82], 0.3, 0.27],
  ] },
  { id: ID.la, side: 1, wall: 0.1, ell: [[0.88, 0.74, -0.6], [0.66, 0.52, 0.48]] },
  { id: ID.lv, side: 1, wall: 0.32, segs: [
    [[0.76, -0.55, 0], [1.26, -1.72, 0.2], 0.52, 0.25],
    [[0.55, -0.35, 0.02], [0.17, 0.28, 0.06], 0.32, 0.25],
  ] },
];
// 방실 통로(판막 자리)
const CHANNELS = [
  { side: 0, a: [-1.1, 0.3, 0.1], b: [-0.78, -0.5, 0.4], r: 0.35 },
  { side: 1, a: [0.86, 0.5, -0.5], b: [0.72, -0.4, -0.08], r: 0.32 },
];

export const VESSELS = {
  svc: { id: ID.vc, side: 0, r: 0.24, pts: [[-1.3, 3.3, -0.12], [-1.3, 2.3, -0.12], [-1.28, 1.6, -0.1], [-1.24, 1.05, -0.05]] },
  ivc: { id: ID.vc, side: 0, r: 0.26, pts: [[-1.2, -3.05, -0.5], [-1.24, -1.8, -0.48], [-1.28, -0.7, -0.4], [-1.24, 0.2, -0.18]] },
  lpa: { id: ID.pa, side: 0, r: 0.23, r0: 0.28, pts: [[0.08, 0.36, 0.82], [0.24, 0.85, 0.74], [0.42, 1.4, 0.42], [0.72, 1.76, 0.02], [1.35, 1.92, -0.22], [2.8, 2.02, -0.36]] },
  rpa: { id: ID.pa, side: 0, r: 0.2, r0: 0.24, pts: [[0.42, 1.4, 0.42], [0.42, 1.74, -0.05], [0.12, 1.8, -0.5], [-0.5, 1.8, -0.68], [-1.3, 1.78, -0.74], [-2.8, 1.72, -0.66]] },
  pv1: { id: ID.pv, side: 1, r: 0.15, pts: [[2.8, 1.12, -0.7], [2, 1.0, -0.72], [1.3, 0.88, -0.66]] },
  pv2: { id: ID.pv, side: 1, r: 0.15, pts: [[2.8, 0.36, -0.82], [2, 0.45, -0.78], [1.3, 0.6, -0.68]] },
  pv3: { id: ID.pv, side: 1, r: 0.15, pts: [[-2.8, 1.12, -0.95], [-1.5, 1.05, -1.0], [-0.3, 0.98, -0.94], [0.45, 0.88, -0.74]] },
  pv4: { id: ID.pv, side: 1, r: 0.15, pts: [[-2.8, 0.36, -1.0], [-1.5, 0.45, -1.04], [-0.3, 0.55, -0.96], [0.45, 0.65, -0.74]] },
  aorta: { id: ID.ao, side: 1, r: 0.25, r0: 0.27, pts: [[0.17, 0.28, 0.06], [0.0, 0.8, 0.1], [-0.12, 1.5, 0.1], [-0.06, 2.2, 0.0], [0.24, 2.62, -0.38], [0.64, 2.56, -0.98], [0.86, 2.0, -1.4], [0.86, 0.8, -1.52], [0.72, -1, -1.52], [0.6, -3.05, -1.46]] },
  br1: { id: ID.ao, side: 1, r: 0.11, pts: [[0.0, 2.4, -0.12], [-0.22, 2.9, -0.12], [-0.42, 3.7, -0.1]] },
  br2: { id: ID.ao, side: 1, r: 0.1, pts: [[0.24, 2.6, -0.4], [0.22, 3.0, -0.44], [0.16, 3.7, -0.46]] },
  br3: { id: ID.ao, side: 1, r: 0.1, pts: [[0.5, 2.58, -0.75], [0.62, 3.0, -0.82], [0.74, 3.7, -0.86]] },
};
// 혈관 끝을 자르는 상자
const END = { x: 2.45, yTop: 3.3, yTopSvc: 2.95, yBottom: -2.7 };

export const VALVES = [
  { id: ID.tv, type: 'av', leaflets: 3, r: 0.41, pos: V([-0.95, -0.08, 0.24]), dir: V([0.32, -0.8, 0.3]).normalize() },
  { id: ID.mv, type: 'av', leaflets: 2, r: 0.38, pos: V([0.79, 0.08, -0.3]), dir: V([-0.14, -0.9, 0.42]).normalize() },
  { id: ID.pvv, type: 'sl', leaflets: 3, r: 0.29, pos: V([0.09, 0.4, 0.82]), dir: V([0.28, 0.92, -0.1]).normalize() },
  { id: ID.aov, type: 'sl', leaflets: 3, r: 0.28, pos: V([0.14, 0.36, 0.07]), dir: V([-0.35, 0.93, 0.08]).normalize() },
];

// 박동 변형: 각 방의 중심 쪽으로 당긴다. 셰이더와 CPU가 같은 식을 쓴다.
const BEAT = {
  A: [V([-1.22, 0.64, -0.02]), V([0.88, 0.74, -0.6])],
  V: [V([-0.15, -0.9, 0.52]), V([0.88, -0.95, 0.08])],
  sA: 0.78, sV: 1.0, kA: 0.24, kV: 0.4,
};
const v3 = (v) => `vec3(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)})`;
const term = (c, s, k, u) =>
  `{ vec3 d = ${v3(c)} - p; o += d * ${u} * ${k.toFixed(3)} * exp(-dot(d,d) / ${(s * s).toFixed(4)}); }`;
export const BEAT_GLSL = `
uniform float uA, uV;
vec3 beat(vec3 p, float depth) {
  vec3 o = vec3(0.0);
  ${BEAT.A.map((c) => term(c, BEAT.sA, BEAT.kA, 'uA')).join('\n')}
  ${BEAT.V.map((c) => term(c, BEAT.sV, BEAT.kV, 'uV')).join('\n')}
  return p + o * mix(0.4, 1.0, depth);
}`;
export function beat(p, a, v, depth = 1) {
  const { x, y, z } = p;
  const f = 0.4 + 0.6 * depth;
  const pull = (c, s, k) => {
    const dx = c.x - x, dy = c.y - y, dz = c.z - z;
    const w = f * k * Math.exp(-(dx * dx + dy * dy + dz * dz) / (s * s));
    p.x += dx * w; p.y += dy * w; p.z += dz * w;
  };
  for (const c of BEAT.A) pull(c, BEAT.sA, BEAT.kA * a);
  for (const c of BEAT.V) pull(c, BEAT.sV, BEAT.kV * v);
  return p;
}

/* ---------- 격자 ---------- */
const H = 0.05;
const MIN = [-2.65, -2.9, -1.95];
const N = [107, 129, 68];
const COUNT = N[0] * N[1] * N[2];
const SX = N[0], SXY = N[0] * N[1];
const FAR = 1;

const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const grid = (fill = FAR) => new Float32Array(COUNT).fill(fill);

export function sample(f, x, y, z) {
  const gx = Math.min(Math.max((x - MIN[0]) / H, 0), N[0] - 1.001);
  const gy = Math.min(Math.max((y - MIN[1]) / H, 0), N[1] - 1.001);
  const gz = Math.min(Math.max((z - MIN[2]) / H, 0), N[2] - 1.001);
  const i = gx | 0, j = gy | 0, k = gz | 0;
  const u = gx - i, v = gy - j, w = gz - k;
  const o = i + j * SX + k * SXY;
  const a = f[o] * (1 - u) + f[o + 1] * u;
  const b = f[o + SX] * (1 - u) + f[o + SX + 1] * u;
  const c = f[o + SXY] * (1 - u) + f[o + SXY + 1] * u;
  const d = f[o + SXY + SX] * (1 - u) + f[o + SXY + SX + 1] * u;
  return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w;
}
const nearest = (f, x, y, z) =>
  f[Math.round((x - MIN[0]) / H) + Math.round((y - MIN[1]) / H) * SX + Math.round((z - MIN[2]) / H) * SXY];

// 상자 범위의 격자점마다 fn(번호, x, y, z)
function stamp(lo, hi, fn) {
  const a = [0, 1, 2].map((i) => Math.max(0, Math.floor((lo[i] - MIN[i]) / H)));
  const b = [0, 1, 2].map((i) => Math.min(N[i] - 1, Math.ceil((hi[i] - MIN[i]) / H)));
  for (let k = a[2]; k <= b[2]; k++)
    for (let j = a[1]; j <= b[1]; j++)
      for (let i = a[0]; i <= b[0]; i++)
        fn(i + j * SX + k * SXY, MIN[0] + i * H, MIN[1] + j * H, MIN[2] + k * H);
}
// 반지름이 변하는 원통. zc에는 중심선의 z를 남겨 단면 위치로 쓴다.
function stampSegment(a, b, ra, rb, d, zc, reach, onHit) {
  const R = Math.max(ra, rb) + reach;
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  stamp(a.map((v, i) => Math.min(v, b[i]) - R), a.map((v, i) => Math.max(v, b[i]) + R), (o, x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = Math.min(1, Math.max(0, (px * ab[0] + py * ab[1] + pz * ab[2]) / len2));
    const q = Math.hypot(px - ab[0] * t, py - ab[1] * t, pz - ab[2] * t) - (ra + (rb - ra) * t);
    if (q < d[o]) {
      d[o] = q;
      if (zc) zc[o] = a[2] + ab[2] * t;
      onHit?.(o);
    }
  });
}

function buildFields() {
  const chamber = CHAMBERS.map((c) => {
    const d = grid(), zc = grid(0);
    if (c.ell) {
      const [p, r] = c.ell;
      zc.fill(p[2]);
      stamp(p.map((v, i) => v - r[i] - 0.7), p.map((v, i) => v + r[i] + 0.7), (o, x, y, z) => {
        const a = (x - p[0]) / r[0], b = (y - p[1]) / r[1], e = (z - p[2]) / r[2];
        const k0 = Math.hypot(a, b, e), k1 = Math.hypot(a / r[0], b / r[1], e / r[2]);
        d[o] = Math.min(FAR, k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1);
      });
    } else {
      const parts = c.segs.map(([a, b, ra, rb]) => {
        const t = grid();
        stampSegment(a, b, ra, rb, t, null, 0.7);
        stampSegment(a, b, ra, rb, d, zc, 0.7);
        return t;
      });
      for (let o = 0; o < COUNT; o++) if (d[o] < 0.9) d[o] = parts.reduce((m, t) => smin(m, t[o], 0.16), FAR);
    }
    return { ...c, d, zc };
  });

  const vd = [grid(), grid()], vz = [grid(0), grid(0)], vid = [grid(-1), grid(-1)];
  for (const v of Object.values(VESSELS)) {
    const pts = new THREE.CatmullRomCurve3(v.pts.map(V), false, 'centripetal').getPoints(v.pts.length * 7);
    v.r0 ??= v.r;
    for (let i = 0; i < pts.length - 1; i++) {
      const rad = (t) => v.r0 + (v.r - v.r0) * Math.min(1, (t / pts.length) * 2.5);
      stampSegment(pts[i].toArray(), pts[i + 1].toArray(), rad(i), rad(i + 1), vd[v.side], vz[v.side], 0.3,
        (o) => { vid[v.side][o] = v.id; });
    }
  }
  const channel = CHANNELS.map((c) => {
    const d = grid();
    stampSegment(c.a, c.b, c.r, c.r, d, null, 0.4);
    return d;
  });

  // lumen: 피가 흐르는 안쪽, outer: 심장 바깥 표면, cut: 단면(0보다 크면 잘라 낼 앞쪽)
  const lumen = grid(), outer = grid(), cut = grid(), id = new Int8Array(COUNT);
  for (let k = 0, o = 0; k < N[2]; k++)
    for (let j = 0; j < N[1]; j++)
      for (let i = 0; i < N[0]; i++, o++) {
        let muscle = FAR, best = FAR, sumW = 0, sumZ = 0, lum = FAR, tube = FAR;
        for (let s = 0; s < 2; s++) {
          const a = chamber[s * 2], b = chamber[s * 2 + 1], v = vd[s][o];
          lum = Math.min(lum, smin(smin(Math.min(a.d[o], b.d[o]), channel[s][o], 0.1), v, 0.08));
          tube = Math.min(tube, v);
          if (v < best) { best = v; id[o] = vid[s][o]; }
          if (v < FAR) { const w = Math.exp(-v / 0.07); sumW += w; sumZ += w * vz[s][o]; }
        }
        for (const c of chamber) {
          const d = c.d[o];
          muscle = smin(muscle, d - c.wall, 0.22);
          if (d < best) { best = d; id[o] = c.id; }
          if (d < FAR) { const w = Math.exp(-d / 0.07); sumW += w; sumZ += w * c.zc[o]; }
        }
        lumen[o] = lum;
        outer[o] = Math.min(smin(muscle, tube - 0.055, 0.1), lum - 0.045);
        cut[o] = MIN[2] + k * H - (sumW > 1e-12 ? sumZ / sumW : 0);
      }
  return { lumen, outer, cut, id };
}

/* ---------- 표면 추출(naive surface nets) ---------- */
function surface(f, keep) {
  const vert = new Int32Array(COUNT).fill(-1);
  const pos = [], idx = [];
  const corner = [0, 1, SX, SX + 1, SXY, SXY + 1, SXY + SX, SXY + SX + 1];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < N[2] - 1; k++)
    for (let j = 0; j < N[1] - 1; j++)
      for (let i = 0; i < N[0] - 1; i++) {
        const o = i + j * SX + k * SXY;
        let mask = 0;
        for (let c = 0; c < 8; c++) if (f[o + corner[c]] < 0) mask |= 1 << c;
        if (mask === 0 || mask === 255 || (keep && !keep(o))) continue;
        let x = 0, y = 0, z = 0, n = 0;
        for (const [a, b] of edges) {
          if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
          const fa = f[o + corner[a]], t = fa / (fa - f[o + corner[b]]);
          x += (a & 1) + ((b & 1) - (a & 1)) * t;
          y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          n++;
        }
        vert[o] = pos.length / 3;
        pos.push(MIN[0] + (i + x / n) * H, MIN[1] + (j + y / n) * H, MIN[2] + (k + z / n) * H);
      }
  const steps = [[1, SX, SXY], [SX, SXY, 1], [SXY, 1, SX]];
  for (let o = 0; o < COUNT; o++) {
    if (vert[o] < 0) continue;
    for (const [e, u, w] of steps) {
      if (o - u - w < 0 || (f[o] < 0) === (f[o + e] < 0)) continue;
      const a = vert[o], b = vert[o - u], c = vert[o - u - w], d = vert[o - w];
      if (b < 0 || c < 0 || d < 0) continue;
      if (f[o] < 0) idx.push(a, b, c, a, c, d);
      else idx.push(a, c, b, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const endDistance = (x, y, z, part) => {
  const top = part === ID.vc ? END.yTopSvc : END.yTop;
  return Math.max(Math.abs(x) - END.x, y - top, END.yBottom - y);
};

// info.x: 껍질에는 단면 위치, 단면 자체에는 바깥 표면까지의 거리
function decorate(g, F, colorOf, first = F.cut) {
  const p = g.attributes.position.array, n = p.length / 3;
  const info = new Float32Array(n * 4); // x, 끝, 벽 속 깊이, 안쪽까지의 거리
  const color = new Float32Array(n * 3);
  const part = new Int8Array(n);
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
    const out = sample(F.outer, x, y, z), lum = sample(F.lumen, x, y, z);
    part[i] = nearest(F.id, x, y, z);
    info[i * 4] = sample(first, x, y, z);
    info[i * 4 + 1] = endDistance(x, y, z, part[i]);
    info[i * 4 + 2] = Math.min(1, Math.max(0, -out / Math.max(lum - out, 1e-4)));
    info[i * 4 + 3] = lum;
    colorOf(part[i]).toArray(color, i * 3);
  }
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  g.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  g.setAttribute('aHl', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  g.userData.part = part;
  return g;
}

export function buildAnatomy(colors) {
  const F = buildFields();
  const pick = (map) => (part) => map[part];
  return {
    fields: F,
    outer: decorate(surface(F.outer), F, pick(colors.outer)),
    lumen: decorate(surface(F.lumen), F, pick(colors.lumen)),
    cap: decorate(surface(F.cut, (o) => F.outer[o] < 0.12 && F.lumen[o] > -0.12), F, pick(colors.cap), F.outer),
  };
}
