import assert from 'node:assert';
import test from 'node:test';
import { Quiz, LEVELS, QUIZ_SIZE } from '../src/quiz.js';
import { PART_ID } from '../src/parts.js';

test('문제마다 정답 부위가 실제로 있고, 5문제를 낼 만큼 충분하다', () => {
  for (const l of Object.values(LEVELS)) {
    assert.ok(l.items.length >= QUIZ_SIZE);
    for (const it of l.items) assert.ok(it.answer in PART_ID, it.q);
  }
});

test('한 번에 맞힌 문제만 점수가 되고, 세 번 틀리면 정답을 알려 준다', () => {
  const z = new Quiz('easy');
  assert.equal(new Set(z.items).size, QUIZ_SIZE);
  z.answer(z.item.answer);
  z.answer(z.item.answer);
  assert.equal(z.score, 1);
  z.next();
  z.answer('tv');
  assert.equal(z.status, 'asking');
  z.answer(z.item.answer);
  assert.deepEqual([z.status, z.score], ['correct', 1]);
  z.next();
  for (let i = 0; i < 3; i++) z.answer('tv');
  assert.equal(z.status, 'revealed');
  z.next(); z.next();
  z.answer(z.item.answer);
  z.next();
  assert.deepEqual([z.status, z.score], ['done', 2]);
});
