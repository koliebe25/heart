// 피가 벽을 뚫거나 닫힌 판막을 지나가지 않는지, 양쪽 심장이 내보내는 양이 비슷한지 확인한다.
import assert from 'node:assert';
import test from 'node:test';
import * as THREE from 'three';
import { buildAnatomy, sample } from '../src/anatomy.js';
import { Flow } from '../src/flow.js';
import { PARTS } from '../src/parts.js';

const c = PARTS.map(() => new THREE.Color());
const { fields } = buildAnatomy({ outer: c, lumen: c, cap: c });
const blood = { venous: c[0], arterial: c[0], dim: c[0] };
const flow = new Flow(fields, blood);

test('입자는 피가 흐르는 공간 안에 있다', () => {
  let out = 0, n = 0;
  const p = new THREE.Vector3();
  for (let k = 0; k < 40; k++) {
    flow.advance(0.05, 0.05, 0.05, true, true);
    flow.update(0, 0, null, 1);
    for (let i = 0; i < flow.cells.length; i++) {
      p.setFromMatrixPosition({ elements: flow.mesh.instanceMatrix.array.subarray(i * 16, i * 16 + 16) });
      if (Math.abs(p.x) > 2.45 || p.y > 2.95 || p.y < -2.7) continue;
      n++;
      if (sample(fields.lumen, p.x, p.y, p.z) > 0) out++;
    }
  }
  assert.ok(out / n < 0.001, `벽 밖 입자 ${out}/${n}`);
});

test('닫힌 판막은 지나가지 못하고, 좌우 박출량이 비슷하다', () => {
  const ejected = { true: 0, false: 0 };
  for (let beat = 0; beat < 40; beat++)
    for (let i = 0; i < 60; i++) {
      const sys = i < 22;
      const before = flow.cells.map((x) => x.s);
      flow.advance(1 / 60, sys ? 0 : 1 / 38, sys ? 1 / 22 : 0, !sys, sys);
      flow.cells.forEach((x, j) => {
        const r = x.route;
        if (sys) assert.ok(!(before[j] < r.av && x.s >= r.av));
        else assert.ok(!(before[j] < r.sl && x.s >= r.sl));
        if (beat >= 20 && before[j] < r.sl && x.s >= r.sl) ejected[r.right]++;
      });
    }
  const count = { true: 0, false: 0 }, zones = { true: [0, 0, 0, 0], false: [0, 0, 0, 0] };
  flow.cells.forEach((x) => { count[x.route.right]++; zones[x.route.right][flow.zone(x)]++; });
  console.log('박동당 방출', ejected.true / 20, ejected.false / 20, '입자', count, zones);
  const ratio = ejected.true / ejected.false;
  assert.ok(ratio > 0.8 && ratio < 1.25, `좌우 비율 ${ratio}`);
});
