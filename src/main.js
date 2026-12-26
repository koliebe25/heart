import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PARTS, PART_ID as ID, MODES } from './parts.js';
import { buildAnatomy, beat, BEAT_GLSL } from './anatomy.js';
import { Flow } from './flow.js';
import { buildValves } from './valves.js';
import { Quiz, LEVELS, QUIZ_SIZE } from './quiz.js';

const $ = (id) => document.getElementById(id);
const C = (hex) => new THREE.Color(hex);
const BLOOD = {
  venous: { css: 'var(--venous)', text: '정맥혈 (산소가 적어요)' },
  arterial: { css: 'var(--arterial)', text: '동맥혈 (산소가 많아요)' },
};

const state = { mode: 'all', part: null, cut: false, bpm: 72, phase: 0.3,
  playing: !matchMedia('(prefers-reduced-motion: reduce)').matches };

/* ---------- 심장 주기 ---------- */
// 빨리 뛸수록 수축보다 이완(쉬는 시간)이 더 많이 줄어든다.
function cycle(bpm) {
  const T = 60 / bpm, k = Math.sqrt(T / 0.8);
  const atrial = (0.1 * k) / T, ventricular = (0.3 * k) / T;
  return { T, atrial, sysEnd: atrial + ventricular };
}
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const integral = (x) => { x = Math.min(1, Math.max(0, x)); return x - Math.sin(2 * Math.PI * x) / (2 * Math.PI); };

function heart(phase, c) {
  const dia = 1 - c.sysEnd;
  const a = phase < c.atrial ? ease(phase / c.atrial) : 1 - ease((phase - c.atrial) / (c.sysEnd - c.atrial) * 1.4);
  const v = phase < c.atrial ? 0 : phase < c.sysEnd
    ? ease((phase - c.atrial) / (c.sysEnd - c.atrial) * 1.1) : 1 - ease((phase - c.sysEnd) / (dia * 0.65));
  // 누적 이동량: 채움은 이완기 80% + 심방 수축 20%, 방출은 심실 수축기에 전부
  const fill = 0.2 * integral(phase / c.atrial) + 0.8 * integral((phase - c.sysEnd) / dia);
  const eject = integral((phase - c.atrial) / (c.sysEnd - c.atrial));
  const sys = phase >= c.atrial && phase < c.sysEnd;
  return { a, v, fill, eject, sys, name: phase < c.atrial ? 'A' : sys ? 'V' : 'D' };
}

/* ---------- 장면 ---------- */
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.target.set(0, 0.28, -0.15);
scene.add(new THREE.HemisphereLight(0xffffff, 0x35554f, 2.2));
const key = new THREE.DirectionalLight(0xffffff, 2.4);
key.position.set(-3, 5, 7);
scene.add(key);

const byPart = (o) => PARTS.map((p) => C(o[p.key] ?? '#ffffff'));
const colors = {
  outer: byPart({ ra: '#c98a86', rv: '#cf8279', la: '#d28d84', lv: '#d47a6e', vc: '#5585c9', pa: '#5a90da', pv: '#e0685c', ao: '#e2574c' }),
  lumen: byPart({ ra: '#3f73c0', rv: '#3f73c0', la: '#c9453d', lv: '#c9453d', vc: '#3f73c0', pa: '#3f73c0', pv: '#c9453d', ao: '#c9453d' }),
  cap: byPart({ ra: '#eab0a4', rv: '#eab0a4', la: '#eab0a4', lv: '#eab0a4', vc: '#a9c6ee', pa: '#a9c6ee', pv: '#f4b0a6', ao: '#f4b0a6' }),
  blood: { venous: C('#4a94ff'), arterial: C('#ff3f35'), dim: C('#2c4f49') },
};

const shared = { uA: { value: 0 }, uV: { value: 0 }, uCut: { value: 0 }, uFocus: { value: 0 }, uBack: { value: C('#17352f') } };
function tissue(kind, extra) {
  return new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra,
    vertexShader: `
      attribute vec4 aInfo; attribute vec3 aColor; attribute float aHl;
      varying vec4 vInfo; varying vec3 vColor, vN, vP; varying float vHl;
      ${BEAT_GLSL}
      void main() {
        vInfo = aInfo; vColor = aColor; vHl = aHl;
        vec4 mv = modelViewMatrix * vec4(beat(position, aInfo.z), 1.0);
        vN = normalMatrix * normal; vP = mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uCut, uFocus; uniform vec3 uBack;
      varying vec4 vInfo; varying vec3 vColor, vN, vP; varying float vHl;
      void main() {
        if (vInfo.y > 0.0 || vHl < -0.01) discard;
        ${kind === 'cap'
          ? 'if (vInfo.x > 0.0 || vInfo.w < 0.0) discard;'
          : 'if (uCut > 0.5 && vInfo.x > 0.0) discard;'}
        vec3 e = normalize(-vP), n = normalize(vN);
        if (dot(n, e) < 0.0) n = -n;
        float facing = dot(n, e);
        float light = 0.42 + 0.62 * max(dot(n, normalize(vec3(-0.35, 0.6, 0.75))), 0.0);
        float hl = smoothstep(0.0, 1.0, vHl);
        float on = mix(1.0, hl, uFocus);
        vec3 col; float a = 1.0;
        if (uCut > 0.5) {
          ${kind === 'cap' ? 'col = vColor * 0.92;'
            : kind === 'lumen' ? 'col = vColor * light * 0.5;'
            : 'col = vColor * light * 0.9;'}
          col = mix(mix(uBack, col, 0.28), col, on);
        } else {
          float rim = pow(1.0 - facing, 2.0);
          col = vColor * (0.75 + 0.5 * light) + rim * 0.12;
          a = ${kind === 'lumen' ? '0.10 + 0.34 * rim' : '0.13 * light + 0.50 * rim'};
          a *= mix(0.24, 1.0 + 0.45 * uFocus, on);
        }
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
  });
}

let anatomy, flow, valves, meshes;
function build() {
  anatomy = buildAnatomy(colors);
  meshes = {
    outer: new THREE.Mesh(anatomy.outer, tissue('outer')),
    lumen: new THREE.Mesh(anatomy.lumen, tissue('lumen')),
    cap: new THREE.Mesh(anatomy.cap, tissue('cap')),
  };
  meshes.lumen.renderOrder = 1;
  meshes.outer.renderOrder = 2;
  for (const m of Object.values(meshes)) { m.frustumCulled = false; scene.add(m); }
  flow = new Flow(anatomy.fields, colors.blood);
  scene.add(flow.mesh);
  valves = buildValves(C('#f0dcae'));
  valves.forEach((v) => scene.add(v.group));
  setCut(false);
}

/* ---------- 강조 ---------- */
const focusSet = () => state.part !== null ? new Set([state.part])
  : MODES[state.mode].parts && new Set(MODES[state.mode].parts.map((k) => ID[k]));
// 판막을 고르면 피는 앞뒤 방까지 함께 보여 준다.
const NEIGHBOR = { [ID.tv]: [ID.ra, ID.rv], [ID.pvv]: [ID.rv, ID.pa], [ID.mv]: [ID.la, ID.lv], [ID.aov]: [ID.lv, ID.ao] };
let highlight = null, bloodSet = null;
// 단면에서는 폐동맥이 대동맥판을 가린다. 대동맥판을 고른 동안만 치워 둔다.
const uncovering = () => state.cut && state.part === ID.aov;
const hidden = (part, y) => part === ID.pa || (part === ID.rv && y > -0.3);

// 강조 경계가 톱니처럼 보이지 않게 이웃 꼭짓점끼리 값을 섞는다.
function soften(values, index, passes = 4) {
  const sum = new Float32Array(values.length), n = new Float32Array(values.length);
  for (let k = 0; k < passes; k++) {
    sum.fill(0); n.fill(0);
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2], t = values[a] + values[b] + values[c];
      sum[a] += t; sum[b] += t; sum[c] += t;
      n[a] += 3; n[b] += 3; n[c] += 3;
    }
    for (let i = 0; i < values.length; i++) if (n[i]) values[i] = sum[i] / n[i];
  }
}

function applyFocus() {
  highlight = focusSet();
  bloodSet = highlight && new Set([...highlight].flatMap((p) => [p, ...(state.part !== null && NEIGHBOR[p] || [])]));
  shared.uFocus.value = highlight ? 1 : 0;
  for (const m of Object.values(meshes)) {
    const { part } = m.geometry.userData, hl = m.geometry.attributes.aHl;
    for (let i = 0; i < part.length; i++) hl.array[i] = !highlight || highlight.has(part[i]) ? 1 : 0;
    if (highlight) soften(hl.array, m.geometry.index.array);
    if (uncovering()) {
      const y = m.geometry.attributes.position;
      for (let i = 0; i < part.length; i++) if (hidden(part[i], y.getY(i))) hl.array[i] = -9;
    }
    hl.needsUpdate = true;
  }
}

/* ---------- 설명 카드와 버튼 ---------- */
function renderCard() {
  const m = MODES[state.mode], p = state.part === null ? null : PARTS[state.part];
  $('name').textContent = (p ?? m).name;
  $('role').textContent = (p ?? m).role;
  $('note').textContent = (p ?? m).note;
  const b = $('blood');
  b.className = 'blood';
  b.replaceChildren();
  if (p) {
    b.classList.add(p.blood);
    const dot = document.createElement('i');
    dot.className = `cell ${p.blood}`;
    b.append(dot, BLOOD[p.blood].text);
  }
  $('route').replaceChildren(...(p ? [] : m.route.map((name, i) => {
    const li = document.createElement('li');
    li.textContent = name;
    if (name === '폐' || name === '온몸') li.className = 'body';
    const arterial = m.flip ? i < m.flip : i >= m.split;
    li.style.setProperty('--c', arterial ? 'var(--arterial)' : 'var(--venous)');
    return li;
  })));
  document.querySelectorAll('[data-part]').forEach((el) => el.setAttribute('aria-pressed', String(+el.dataset.part === state.part)));
  document.querySelectorAll('[data-mode]').forEach((el) => el.setAttribute('aria-pressed', String(!p && el.dataset.mode === state.mode)));
}
function select(part) {
  state.part = part;
  if (part !== null) state.mode = 'all';
  applyFocus();
  renderCard();
}
function setMode(mode) {
  state.mode = mode;
  select(null);
}
function setCut(on) {
  state.cut = on;
  shared.uCut.value = on ? 1 : 0;
  for (const m of Object.values(meshes)) {
    m.material.transparent = !on;
    m.material.depthWrite = on;
    m.material.needsUpdate = true;
  }
  meshes.cap.visible = on;
  $('cut').setAttribute('aria-checked', String(on));
}
function setPlaying(on) {
  state.playing = on;
  $('play').textContent = on ? '일시정지' : '재생';
}
function setBpm(v) {
  state.bpm = v;
  $('bpmOut').textContent = `1분에 ${v}번 (${v} BPM)`;
  const c = cycle(v), pct = (x) => `${(x * 100).toFixed(2)}%`;
  $('segA').style.width = pct(c.atrial);
  $('segV').style.width = pct(c.sysEnd - c.atrial);
  $('segD').style.width = pct(1 - c.sysEnd);
  $('beatLen').textContent = `한 번 뛰는 데 ${c.T.toFixed(2)}초, 그중 펴지는 시간 ${((1 - c.sysEnd) * c.T).toFixed(2)}초`;
}

for (const group of ['방', '혈관', '판막']) {
  const h = document.createElement('h2'), ul = document.createElement('ul');
  h.textContent = group;
  PARTS.forEach((p, i) => {
    if (p.group !== group) return;
    const li = document.createElement('li'), btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.part = i;
    btn.textContent = p.name;
    btn.style.setProperty('--c', BLOOD[p.blood].css);
    btn.onclick = () => pick(state.part === i ? null : i);
    li.append(btn);
    ul.append(li);
  });
  $('parts').append(h, ul);
}
document.querySelectorAll('[data-mode]').forEach((el) => { el.onclick = () => setMode(el.dataset.mode); });
$('play').onclick = () => setPlaying(!state.playing);
$('bpm').oninput = (e) => setBpm(+e.target.value);
$('cut').onclick = () => {
  setCut(!state.cut);
  applyFocus();
  if (state.cut) goHome(); // 단면은 앞쪽을 잘라 낸 모습이라 정면에서 봐야 잘 보인다.
};
$('reset').onclick = () => goHome();

/* ---------- 퀴즈 ---------- */
let quizOn = false, quiz = null; // quizOn 인데 quiz 가 없으면 난이도를 고르는 중

const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
function choice(text, onclick, { small, quiet } = {}) {
  const b = el('button', text, quiet && 'quiet');
  b.type = 'button';
  if (small) b.append(el('small', small));
  b.onclick = onclick;
  return b;
}
function say(title, ...lines) {
  const d = el('div', '', 'say');
  d.append(el('b', title), ...lines.map((t) => el('p', t)));
  return d;
}
// 받침이 있으면 '이에요', 없으면 '예요'
const isIt = (w) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이에요' : '예요');
function renderQuiz() {
  const box = $('quiz'), choices = el('div', '', 'choices'), out = [];
  const title = (text) => { const h = el('h2', text); h.tabIndex = -1; return h; };
  if (!quiz) {
    out.push(title('어떤 퀴즈를 풀어 볼까요?'), el('p', `${QUIZ_SIZE}문제가 나와요. 심장에서 답이 되는 곳을 직접 눌러 보세요.`));
    for (const [key, l] of Object.entries(LEVELS)) choices.append(choice(l.name, () => startQuiz(key), { small: l.who }));
  } else if (quiz.status === 'done') {
    const { score } = quiz;
    out.push(title(`${QUIZ_SIZE}문제 중 ${score}문제를 한 번에 맞혔어요`),
      el('p', score === QUIZ_SIZE ? '완벽해요! 심장 박사님이네요.' : score >= 3 ? '잘했어요! 헷갈린 곳만 다시 살펴보면 돼요.' : '괜찮아요. 전체 보기에서 피의 길을 따라가 본 뒤 다시 풀어 보세요.'));
    const other = quiz.level === 'easy' ? 'hard' : 'easy';
    choices.append(choice('다시 풀기', () => startQuiz(quiz.level), { small: '문제가 새로 섞여요' }),
      choice(`${LEVELS[other].name} 문제 풀기`, () => startQuiz(other), { quiet: true }));
  } else {
    const { item, status } = quiz;
    const answer = PARTS[ID[item.answer]].name;
    out.push(el('p', `${LEVELS[quiz.level].name} ${QUIZ_SIZE}문제 중 ${quiz.index + 1}번째`, 'count'), title(item.q));
    if (status === 'correct') out.push(say(`정답이에요! ${answer}`, item.why));
    else if (status === 'revealed') out.push(say(`정답은 ${isIt(answer)}`, item.why));
    else if (quiz.misses) out.push(say(`거기는 ${isIt(PARTS[ID[quiz.lastWrong]].name)}`, `힌트: ${item.hint}`));
    else out.push(el('p', '심장이나 부위 목록에서 답을 눌러 보세요.'));
    if (status !== 'asking') choices.append(choice(quiz.index === QUIZ_SIZE - 1 ? '결과 보기' : '다음 문제', () => { quiz.next(); refreshQuiz(); }));
  }
  if (choices.children.length) out.push(choices);
  box.replaceChildren(...out);
}
// 새 문제로 넘어가면 강조를 지우고 제목으로 초점을 옮긴다.
function refreshQuiz() {
  setMode('all');
  renderQuiz();
  $('quiz').querySelector('h2').focus({ preventScroll: true });
}
function startQuiz(level) {
  quiz = new Quiz(level);
  refreshQuiz();
}
function toggleQuiz() {
  quizOn = !quizOn;
  quiz = null;
  $('app').classList.toggle('quizzing', quizOn);
  $('quiz').hidden = !quizOn;
  $('info').hidden = quizOn;
  $('quizToggle').textContent = quizOn ? '퀴즈 그만하기' : '퀴즈 풀기';
  if (quizOn) refreshQuiz(); else setMode('all');
}
$('quizToggle').onclick = toggleQuiz;

// 부위를 눌렀을 때: 평소에는 설명을 보여 주고, 퀴즈 중에는 답으로 받는다.
function pick(part) {
  if (!quizOn) { select(part); return; }
  if (part === null || quiz?.status !== 'asking') return;
  quiz.answer(PARTS[part].key);
  if (quiz.status !== 'asking') select(ID[quiz.item.answer]);
  renderQuiz();
}

/* ---------- 카메라 ---------- */
let homeDistance = 14, flight = null;
const HOME = new THREE.Vector3(-0.1, 0.05, 1).normalize();
function goHome() {
  const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  const to = new THREE.Spherical().setFromVector3(HOME.clone().multiplyScalar(homeDistance));
  to.theta = from.theta + Math.atan2(Math.sin(to.theta - from.theta), Math.cos(to.theta - from.theta));
  flight = { from, to, t: 0 };
}
canvas.addEventListener('pointerdown', () => { flight = null; });
canvas.addEventListener('wheel', () => { flight = null; }, { passive: true });

function resize() {
  const { clientWidth: w, clientHeight: h } = $('stage');
  if (!w || !h) return;
  const before = homeDistance;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  homeDistance = Math.max(3.35 / tan, 2.75 / (tan * camera.aspect)) + 0.6;
  controls.minDistance = homeDistance * 0.3;
  controls.maxDistance = homeDistance * 1.6;
  const offset = camera.position.clone().sub(controls.target);
  if (offset.length() < 0.5 || !resize.ready) offset.copy(HOME).multiplyScalar(homeDistance);
  else offset.multiplyScalar(homeDistance / before);
  resize.ready = true;
  camera.position.copy(controls.target).add(offset);
  camera.lookAt(controls.target);
  renderer.render(scene, camera); // 크기를 바꾸면 화면이 지워지므로 바로 다시 그린다.
}

/* ---------- 클릭으로 부위 고르기 ---------- */
const ray = new THREE.Raycaster();
function partAt(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
  const valveHit = ray.intersectObjects(valves.filter((v) => v.group.visible).map((v) => v.group), true)[0];
  const targets = state.cut ? [meshes.outer, meshes.lumen, meshes.cap] : [meshes.outer];
  const hit = ray.intersectObjects(targets, false).find(({ object, face }) => {
    const info = object.geometry.attributes.aInfo;
    if (info.getY(face.a) > 0 || object.geometry.attributes.aHl.getX(face.a) < 0) return false;
    if (object === meshes.cap) return info.getX(face.a) < 0 && info.getW(face.a) > 0;
    return !state.cut || info.getX(face.a) <= 0;
  });
  // 판막은 작아서, 반투명 벽 너머로 비쳐 보일 때도 고를 수 있게 우선한다.
  if (valveHit && (!state.cut || !hit || valveHit.distance < hit.distance + 0.1)) return valveHit.object.userData.part;
  return hit ? hit.object.geometry.userData.part[hit.face.a] : null;
}
let down = null, hover = null;
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) pick(partAt(e));
  down = null;
});
canvas.addEventListener('pointermove', (e) => { if (!e.buttons && e.pointerType === 'mouse') hover = e; });

/* ---------- 카드와 부위를 잇는 선 ---------- */
const ANCHOR = {
  ra: [-1.3, 0.62, 0.3], rv: [-0.2, -1.0, 0.7], la: [0.95, 0.75, -0.4], lv: [1.0, -1.05, 0.2],
  vc: [-1.3, 2.3, -0.1], pa: [0.95, 1.85, -0.1], pv: [2.05, 0.98, -0.7], ao: [0.1, 2.5, -0.2],
};
const leader = $('leader');
const tmp = new THREE.Vector3();
function drawLeader(h) {
  leader.classList.toggle('off', state.part === null);
  if (state.part === null) return;
  const valve = valves.find((v) => v.id === state.part);
  if (valve) tmp.copy(valve.group.position);
  else beat(tmp.set(...ANCHOR[PARTS[state.part].key]), h.a, h.v);
  tmp.project(camera);
  const s = canvas.getBoundingClientRect(), t = (quizOn ? $('quiz').querySelector('h2') : $('name')).getBoundingClientRect();
  const x = s.left + ((tmp.x + 1) / 2) * s.width, y = s.top + ((1 - tmp.y) / 2) * s.height;
  const inside = x > s.left && x < s.right && y > s.top && y < s.bottom;
  leader.classList.toggle('off', !inside);
  const x1 = t.left - 10, y1 = t.top + Math.min(t.height / 2, 18), bend = s.right - 26;
  const dx = bend - x, dy = y1 - y, len = Math.hypot(dx, dy) || 1;
  leader.firstElementChild.setAttribute('d', `M${x1} ${y1}H${bend}L${x + (dx / len) * 6} ${y + (dy / len) * 6}`);
  leader.lastElementChild.setAttribute('cx', x);
  leader.lastElementChild.setAttribute('cy', y);
}

/* ---------- 매 프레임 ---------- */
const PHASE_TEXT = {
  A: '심방이 꾹! 남은 피를 심실로 보내요 (심방 수축)',
  V: '심실이 꽉! 피를 폐와 온몸으로 뿜어요 (심실 수축)',
  D: '심장이 펴지며 피를 채워요 (이완)',
};
function partNow(h) {
  if (state.part === null) return '';
  const p = PARTS[state.part];
  if (p.valve) return `지금 문이 ${(p.valve === 'sl') === h.sys ? '열려' : '닫혀'} 있어요`;
  if (p.key === 'ra' || p.key === 'la') return h.name === 'A' ? '지금 꽉 오므라들고 있어요' : '지금 피가 들어오고 있어요';
  if (p.key === 'rv' || p.key === 'lv') return h.sys ? '지금 꽉 오므라들고 있어요' : '지금 피를 채우고 있어요';
  return '';
}
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

let open = { av: 1, sl: 0 };
function step(dt) {
  const c = cycle(state.bpm);
  if (state.playing) {
    const h0 = heart(state.phase, c), beats = dt / c.T;
    let next = state.phase + beats, wrap = 0;
    if (next >= 1) { next %= 1; wrap = 1; }
    const h1 = heart(next, c);
    flow.advance(beats, h1.fill - h0.fill + wrap, h1.eject - h0.eject + wrap, !h1.sys, h1.sys);
    state.phase = next;
    const k = 1 - Math.exp(-dt / 0.028);
    open.av += ((h1.sys ? 0 : 1) - open.av) * k;
    open.sl += ((h1.sys ? 1 : 0) - open.sl) * k;
  }
  return heart(state.phase, c);
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  const h = step(dt);
  shared.uA.value = h.a;
  shared.uV.value = h.v;
  const fade = 1 - Math.exp(-dt / 0.12);
  flow.update(h.a, h.v, bloodSet, fade, uncovering() ? hidden : null);
  for (const v of valves) {
    v.place(h.a, h.v);
    v.setOpen(open[v.type]);
    v.group.visible = !(uncovering() && v.id === ID.pvv);
    const on = !highlight || highlight.has(v.id) ? 1 : 0;
    v.level += (on - v.level) * fade;
    v.material.color.copy(colors.blood.dim).lerp(tmpColor, 0.15 + 0.85 * v.level);
  }
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / 0.7);
    const k = ease(flight.t), { from, to } = flight;
    camera.position.setFromSphericalCoords(
      from.radius + (to.radius - from.radius) * k, from.phi + (to.phi - from.phi) * k, from.theta + (to.theta - from.theta) * k,
    ).add(controls.target);
    if (flight.t === 1) flight = null;
  }
  controls.update();
  if (hover) { canvas.style.cursor = partAt(hover) === null ? '' : 'pointer'; hover = null; }
  renderer.render(scene, camera);
  drawLeader(h);
  $('head').style.left = `${state.phase * 100}%`;
  for (const [id, n] of [['segA', 'A'], ['segV', 'V'], ['segD', 'D']]) $(id).classList.toggle('on', h.name === n);
  setText($('phase'), PHASE_TEXT[h.name]);
  setText($('now'), quizOn ? '' : partNow(h));
}
const tmpColor = C('#f0dcae');

setBpm(state.bpm);
setPlaying(state.playing);
renderCard();
// '만드는 중' 문구가 먼저 그려지도록 한 박자 뒤에 모형을 만든다.
setTimeout(() => {
  build();
  applyFocus();
  // 입자가 자연스럽게 퍼지도록 몇 박동을 미리 돌려 둔다.
  const wasPlaying = state.playing;
  state.playing = true;
  for (let i = 0; i < 400; i++) step(1 / 60);
  state.playing = wasPlaying;
  $('loading').remove();
  new ResizeObserver(resize).observe($('stage'));
  resize();
  requestAnimationFrame(frame);
}, 30);
