// 혈액 입자: 정해진 경로를 따라가되, 판막이 열렸을 때만 다음 방으로 넘어간다.
import * as THREE from 'three';
import { sample, beat, VESSELS } from './anatomy.js';
import { PART_ID as ID } from './parts.js';

const STEPS = 240, ANGLES = 12;
const P = VESSELS;
const RIGHT = [[-1.18, 0.62, 0.02], [-0.95, -0.08, 0.24], [-0.68, -0.68, 0.42], [-0.22, -1.12, 0.52], [-0.18, -0.6, 0.6], [-0.06, 0.05, 0.76]];
const LEFT = [[0.88, 0.7, -0.58], [0.79, 0.08, -0.3], [0.8, -0.62, 0.0], [1.02, -1.3, 0.14], [0.68, -0.7, 0.08], [0.4, -0.12, 0.04]];
const RPA = [...P.lpa.pts.slice(0, 3), ...P.rpa.pts.slice(1)];

const ROUTES = [
  // [심장으로 들어오는 혈관, 방, 나가는 혈관, 비중]
  [P.svc, RIGHT, P.lpa.pts, 1.25], [P.svc, RIGHT, RPA, 1.25], [P.ivc, RIGHT, P.lpa.pts, 1.5], [P.ivc, RIGHT, RPA, 1.5],
  [P.pv1, LEFT, P.aorta.pts, 1.1], [P.pv2, LEFT, P.aorta.pts, 1.1], [P.pv3, LEFT, P.aorta.pts, 1.1], [P.pv4, LEFT, P.aorta.pts, 1.1],
  [P.pv1, LEFT, [...P.aorta.pts.slice(0, 4), ...P.br1.pts.slice(1)], 0.35],
  [P.pv2, LEFT, [...P.aorta.pts.slice(0, 5), ...P.br2.pts.slice(1)], 0.3],
  [P.pv3, LEFT, [...P.aorta.pts.slice(0, 5), P.br3.pts[0], ...P.br3.pts.slice(1)], 0.3],
];

function buildRoute([vein, chambers, artery], fields) {
  const right = chambers === RIGHT;
  const nIn = vein.pts.length;
  const curve = new THREE.CatmullRomCurve3(
    [...vein.pts, ...chambers, ...artery].map((a) => new THREE.Vector3(...a)), false, 'centripetal');
  curve.arcLengthDivisions = 600;
  const total = curve.getLength();
  const lengths = curve.getLengths();
  const nPts = nIn + chambers.length + artery.length;
  const at = (i) => lengths[Math.round((i / (nPts - 1)) * 600)];

  const center = [], n1 = [], n2 = [], radius = new Float32Array((STEPS + 1) * ANGLES);
  let N = null;
  const q = new THREE.Vector3();
  for (let s = 0; s <= STEPS; s++) {
    const u = s / STEPS;
    const c = curve.getPointAt(u), t = curve.getTangentAt(u);
    N ??= new THREE.Vector3(0, 0, 1);
    N = N.clone().addScaledVector(t, -N.dot(t)).normalize();
    const B = new THREE.Vector3().crossVectors(t, N);
    center.push(c); n1.push(N); n2.push(B);
    for (let a = 0; a < ANGLES; a++) {
      const th = (a / ANGLES) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
      let r = 0;
      while (r < 0.5) {
        q.copy(c).addScaledVector(N, cs * (r + 0.03)).addScaledVector(B, sn * (r + 0.03));
        if (sample(fields.lumen, q.x, q.y, q.z) > -0.055) break;
        r += 0.03;
      }
      radius[s * ANGLES + a] = r;
    }
  }
  // 경로를 따라 폭이 갑자기 변하지 않게 고르되, 벽을 넘지 않도록 작은 쪽을 택한다.
  for (let pass = 0; pass < 6; pass++) {
    const old = radius.slice();
    for (let s = 1; s < STEPS; s++)
      for (let a = 0; a < ANGLES; a++) {
        const o = s * ANGLES + a;
        radius[o] = Math.min(old[o], (old[o - ANGLES] + old[o] + old[o + ANGLES]) / 3 + 0.004);
      }
  }
  return {
    right, total, center, n1, n2, radius,
    enter: at(nIn) - 0.45, av: at(nIn + 1), mid: at(nIn + 3), sl: at(nIn + 6),
    parts: right ? [ID.vc, ID.ra, ID.rv, ID.pa] : [ID.pv, ID.la, ID.lv, ID.ao],
  };
}

export class Flow {
  constructor(fields, colors, count = 1100) {
    this.routes = ROUTES.map((r) => buildRoute(r, fields));
    const weight = ROUTES.map((r, i) => r[3] * this.routes[i].total);
    const sum = weight.reduce((a, b) => a + b);
    this.cells = [];
    weight.forEach((w, i) => {
      const n = Math.round((w / sum) * count);
      for (let j = 0; j < n; j++) this.cells.push(this.makeCell(this.routes[i], Math.random()));
    });

    // 적혈구처럼 가운데가 오목한 원반
    const profile = [[0, 0.3], [0.35, 0.34], [0.7, 0.55], [0.95, 0.38], [1, 0], [0.95, -0.38], [0.7, -0.55], [0.35, -0.34], [0, -0.3]]
      .map(([x, y]) => new THREE.Vector2(x, y)).reverse();
    this.mesh = new THREE.InstancedMesh(
      new THREE.LatheGeometry(profile, 12),
      new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 }),
      this.cells.length);
    this.mesh.frustumCulled = false;
    this.colors = colors;
    this.dim = this.cells.map(() => 1);
    this.tmp = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), m: new THREE.Matrix4(), c: new THREE.Color() };
  }

  makeCell(route, u) {
    return {
      route, s: u * route.total,
      rho: Math.sqrt(Math.random()) * 0.96, th: Math.random() * Math.PI * 2, swirl: (Math.random() - 0.5) * 0.9,
      hold: 0.06 + Math.random() * 0.5, turn: (Math.random() - 0.5) * 0.7,
      speed: 0.85 + Math.random() * 0.3, size: 0.044 + Math.random() * 0.01,
      axis: new THREE.Vector3().randomDirection(), spin: Math.random() * 6.28,
    };
  }

  zone(cell) {
    const { route, s } = cell;
    return s < route.enter ? 0 : s < route.av ? 1 : s < route.sl ? 2 : 3;
  }

  // beats: 이번 프레임에 지난 박동 수, fill/eject: 이번 프레임의 심실 채움/방출 비율(한 박동 합계 1)
  advance(beats, fill, eject, avOpen, slOpen) {
    for (const c of this.cells) {
      const r = c.route;
      const z = this.zone(c);
      let d;
      if (z === 0) d = 0.55 * beats + 0.5 * fill;
      else if (z === 1) d = 0.12 * beats + 1.15 * fill;
      else if (z === 2) d = c.s < r.mid + c.turn ? 1.5 * fill + 1.2 * eject : 2.1 * eject;
      else d = 0.35 * beats + 1.15 * eject;
      let next = c.s + d * c.speed;
      if (!avOpen && c.s < r.av && next > r.av - c.hold) next = Math.max(c.s, r.av - c.hold);
      if (!slOpen && c.s < r.sl && next > r.sl - c.hold) next = Math.max(c.s, r.sl - c.hold);
      if (next >= r.total) { next -= r.total; c.th = Math.random() * Math.PI * 2; }
      c.s = next;
      c.th += c.swirl * d;
      c.spin += d * 2.4;
    }
  }

  update(a, v, highlight, ease, hidden) {
    const { p, q, s, m, c: col } = this.tmp;
    this.cells.forEach((c, i) => {
      const r = c.route;
      const f = (c.s / r.total) * STEPS, k = Math.min(STEPS - 1, f | 0), t = f - k;
      let g = ((c.th / (Math.PI * 2)) % 1) * ANGLES;
      if (g < 0) g += ANGLES;
      const g0 = (g | 0) % ANGLES, g1 = (g0 + 1) % ANGLES, h = g - (g | 0);
      const R = (o) => r.radius[o * ANGLES + g0] * (1 - h) + r.radius[o * ANGLES + g1] * h;
      const rho = c.rho * (R(k) * (1 - t) + R(k + 1) * t);
      p.lerpVectors(r.center[k], r.center[k + 1], t);
      const cs = Math.cos(c.th) * rho, sn = Math.sin(c.th) * rho;
      p.addScaledVector(r.n1[k], cs * (1 - t)).addScaledVector(r.n1[k + 1], cs * t);
      p.addScaledVector(r.n2[k], sn * (1 - t)).addScaledVector(r.n2[k + 1], sn * t);
      const edge = Math.min(2.45 - Math.abs(p.x), (r.right ? 2.95 : 3.3) - p.y, p.y + 2.7);
      const fade = hidden?.(r.parts[this.zone(c)], p.y) ? 0 : Math.min(1, Math.max(0, edge / 0.25));
      beat(p, a, v);
      const on = !highlight || highlight.has(r.parts[this.zone(c)]) ? 1 : 0;
      this.dim[i] += (on - this.dim[i]) * ease;
      q.setFromAxisAngle(c.axis, c.spin);
      s.setScalar(c.size * fade * (0.6 + 0.4 * this.dim[i]) + 1e-5);
      this.mesh.setMatrixAt(i, m.compose(p, q, s));
      col.copy(this.colors.dim).lerp(r.right ? this.colors.venous : this.colors.arterial, 0.12 + 0.88 * this.dim[i]);
      this.mesh.setColorAt(i, col);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}
