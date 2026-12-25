// 판막: 고리 하나와 여닫히는 잎 2~3장
import * as THREE from 'three';
import { VALVES, beat } from './anatomy.js';

const NU = 10, NQ = 7;

export function buildValves(color) {
  return VALVES.map((v) => {
    const group = new THREE.Group();
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.dir);
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: THREE.DoubleSide });
    group.add(new THREE.Mesh(new THREE.TorusGeometry(v.r, 0.032, 10, 40).rotateX(Math.PI / 2), material));

    const pos = new Float32Array(v.leaflets * NU * NQ * 3), idx = [];
    for (let l = 0; l < v.leaflets; l++)
      for (let i = 0; i < NU - 1; i++)
        for (let j = 0; j < NQ - 1; j++) {
          const o = (l * NU + i) * NQ + j;
          idx.push(o, o + 1, o + NQ, o + 1, o + NQ + 1, o + NQ);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    const leaves = new THREE.Mesh(g, material);
    leaves.frustumCulled = false;
    group.add(leaves);

    let last = -1;
    const setOpen = (open) => {
      if (Math.abs(open - last) < 0.002) return;
      last = open;
      let o = 0;
      for (let l = 0; l < v.leaflets; l++) {
        const a0 = (l / v.leaflets) * Math.PI * 2, span = (Math.PI * 2) / v.leaflets;
        for (let i = 0; i < NU; i++) {
          const e = i / (NU - 1), u = e - 0.5;
          for (let j = 0; j < NQ; j++) {
            const t = j / (NQ - 1);
            // 닫힘: 가운데로 모여 얕은 그릇 모양 / 열림: 흐름 방향으로 젖혀져 벽에 붙음
            const thC = a0 + (0.5 + u * 0.97) * span, rC = v.r * (1 - t);
            const thO = a0 + (0.5 + u * 0.97 * (1 - 0.45 * t * t)) * span, rO = v.r * (1 - 0.24 * t);
            const drop = v.r * 0.95 * t * (1 - 0.5 * (2 * u) ** 2 * t);
            const x = rC * Math.cos(thC) * (1 - open) + rO * Math.cos(thO) * open;
            const z = rC * Math.sin(thC) * (1 - open) + rO * Math.sin(thO) * open;
            pos[o++] = x;
            pos[o++] = v.r * 0.32 * Math.sin(t * Math.PI * 0.6) * (1 - open) + drop * open;
            pos[o++] = z;
          }
        }
      }
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
    };
    group.traverse((m) => { m.userData.part = v.id; });
    return {
      ...v, group, material, setOpen, level: 1,
      place(a, b) { beat(group.position.copy(v.pos), a, b, 0.8); },
    };
  });
}
