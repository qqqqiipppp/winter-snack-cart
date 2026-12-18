import test from 'node:test';
import assert from 'node:assert/strict';
import { Mold, judgeSide, EMPTY, FRONT, BACK, OPEN, BURNT } from '../src/mold.js';

function bakeOne(mold, kind = 'red', front = 15, back = 15) {
  mold.pour();
  mold.fill(kind);
  mold.pour();
  mold.press(); // 닫기
  mold.tick(front);
  mold.press(); // 뒤집기
  mold.tick(back);
  mold.press(); // 열기
  return mold.hook();
}

test('한 면 판정: 문서의 경계값', () => {
  assert.equal(judgeSide(11.9), 'under');
  assert.equal(judgeSide(12), 'good');
  assert.equal(judgeSide(20.9), 'good');
  assert.equal(judgeSide(21), 'slight');
  assert.equal(judgeSide(27.9), 'slight');
  assert.equal(judgeSide(28), 'burnt');
});

test('반죽 → 소 → 반죽 → 닫기 → 뒤집기 → 열기 → 꺼내기: 알맞음', () => {
  const m = new Mold();
  assert.deepEqual(bakeOne(m, 'cream'), { kind: 'cream', quality: 'good' });
  assert.equal(m.current.state, EMPTY);
});

test('순서가 틀린 조작은 거부된다', () => {
  const m = new Mold();
  assert.equal(m.fill('red'), false); // 빈 틀에 소
  assert.equal(m.press(), false); // 빈 틀 닫기
  assert.equal(m.hook(), null);
  m.pour();
  assert.equal(m.pour(), false); // 바닥 반죽 위에 또 반죽
  assert.equal(m.press(), false); // 소 없이 닫기
});

test('덮는 반죽 없이 닫으면 아쉬움', () => {
  const m = new Mold();
  m.pour();
  m.fill('red');
  m.press();
  m.tick(15);
  m.press();
  m.tick(15);
  m.press();
  assert.deepEqual(m.hook(), { kind: 'red', quality: 'meh' });
});

test('덜 익음·조금 탐은 아쉬움', () => {
  assert.equal(bakeOne(new Mold(), 'red', 8, 15).quality, 'meh');
  assert.equal(bakeOne(new Mold(), 'red', 15, 24).quality, 'meh');
});

test('앞면이든 뒷면이든 28초가 되면 탄다', () => {
  const m = new Mold();
  m.pour(); m.fill('red'); m.pour(); m.press();
  m.tick(27.9);
  assert.equal(m.current.state, FRONT);
  m.tick(0.1);
  assert.equal(m.current.state, BURNT);
  assert.equal(m.press(), false); // 탄 건 뒤집을 수 없다
  assert.deepEqual(m.hook(), { kind: 'red', discard: 'burnt' });

  const b = new Mold();
  b.pour(); b.fill('red'); b.pour(); b.press(); b.tick(15); b.press();
  b.tick(28);
  assert.equal(b.current.state, BURNT);
});

test('뒤집으면 앞면 시간은 멈추고, 연 틀은 더 익지 않는다', () => {
  const m = new Mold();
  m.pour(); m.fill('red'); m.pour(); m.press();
  m.tick(15);
  m.press();
  m.tick(10);
  assert.equal(m.current.front, 15);
  assert.equal(m.current.state, BACK);
  m.tick(5);
  m.press();
  m.tick(100);
  assert.equal(m.current.state, OPEN);
  assert.equal(m.hook().quality, 'good');
});

test('예열 안 함(speed 2/3): 같은 시간에 덜 익는다', () => {
  const m = new Mold();
  m.pour(); m.fill('red'); m.pour(); m.press();
  m.tick(15, 1 / 1.5);
  assert.equal(m.current.front, 10);
});

test('돌려도 다른 칸은 계속 익고, 조작은 앞 칸에만', () => {
  const m = new Mold(6);
  m.pour(); m.fill('red'); m.pour(); m.press(); // 0번 칸 굽기 시작
  m.rotate(1);
  assert.equal(m.frontIndex, 1);
  assert.equal(m.current.state, EMPTY);
  m.tick(10);
  assert.equal(m.slots[0].front, 10);
  m.rotate(-1);
  m.rotate(-1);
  assert.equal(m.frontIndex, 5); // 0에서 거꾸로 돌면 5
});

test('기름: 1개 꺼낼 때마다 −8, 0이면 들러붙어 찢어진다', () => {
  const m = new Mold();
  bakeOne(m);
  assert.equal(m.oil, 92);
  m.oil = 0;
  const torn = bakeOne(m);
  assert.deepEqual(torn, { kind: 'red', discard: 'torn' });
  m.brush();
  assert.equal(m.oil, 100);
  assert.equal(bakeOne(m).quality, 'good');
});

test('기름 경고는 25 이하', () => {
  const m = new Mold();
  m.oil = 26;
  assert.equal(m.oilLow, false);
  m.oil = 25;
  assert.equal(m.oilLow, true);
});

test('탄 것도 꺼내면 기름이 줄어든다', () => {
  const m = new Mold();
  m.pour(); m.fill('red'); m.pour(); m.press(); m.tick(30);
  m.hook();
  assert.equal(m.oil, 92);
});
