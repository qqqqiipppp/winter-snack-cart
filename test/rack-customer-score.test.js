import test from 'node:test';
import assert from 'node:assert/strict';
import { Rack } from '../src/rack.js';
import { Customer, makeOrder } from '../src/customer.js';
import { settle } from '../src/score.js';

const red = { kind: 'red', quality: 'good' };
const cream = { kind: 'cream', quality: 'good' };

test('진열대: 12개까지, 90초가 지나면 식음, 오래된 것부터 꺼냄', () => {
  const r = new Rack();
  for (let i = 0; i < 12; i++) assert.equal(r.add(red), true);
  assert.equal(r.add(red), false);
  const r2 = new Rack();
  r2.add(red);
  r2.tick(50);
  r2.add(red);
  r2.tick(40);
  assert.equal(r2.isCold(r2.items[0]), true); // 90초
  assert.equal(r2.isCold(r2.items[1]), false); // 40초
  assert.equal(r2.take('red').age, 90);
  assert.equal(r2.take('cream'), null);
});

test('진열대: 돌려받은 것은 나이를 유지하고 오래된 순서로 들어간다', () => {
  const r = new Rack();
  r.add(red);
  r.tick(10);
  r.putBack({ kind: 'red', quality: 'good', age: 70 });
  assert.equal(r.take('red').age, 70);
});

test('주문: 1~5개, 포장 비율 약 80%', () => {
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let takeout = 0;
  for (let i = 0; i < 2000; i++) {
    const o = makeOrder(rng, ['red', 'cream']);
    assert.ok(o.count >= 1 && o.count <= 5);
    assert.equal(Object.values(o.items).reduce((a, b) => a + b, 0), o.count);
    if (o.takeout) takeout++;
  }
  assert.ok(takeout > 1500 && takeout < 1700, `포장 ${takeout}/2000`);
});

test('기다림: 45초 + 개수×6초, 2/3·1/3 지점에서 기분이 바뀌고 0이면 떠난다', () => {
  const c = new Customer({ items: { red: 2 }, count: 2, takeout: true });
  assert.equal(c.patience, 57);
  assert.equal(c.mood, 'happy');
  c.tick(57 / 3 + 0.01);
  assert.equal(c.mood, 'nervous');
  c.tick(57 / 3);
  assert.equal(c.mood, 'angry');
  c.tick(100);
  assert.equal(c.status, 'gone');
  assert.equal(c.satisfaction, 0);
});

test('내주기: 그릇이 먼저, 틀린 종류는 거부, 다 받으면 끝', () => {
  const c = new Customer({ items: { red: 1, cream: 1 }, count: 2, takeout: true });
  assert.equal(c.give(red), 'noContainer');
  c.setContainer('bag');
  assert.equal(c.give(red), 'ok');
  assert.equal(c.give(red), 'wrong'); // 팥은 이미 다 받음
  assert.equal(c.give(cream), 'done');
  assert.equal(c.satisfaction, 100);
});

test('만족 점수: 받을 때 기분과 그릇', () => {
  const late = new Customer({ items: { red: 1 }, count: 1, takeout: false });
  late.tick(30); // 51초 중 30초 → 초조
  late.setContainer('bag'); // 먹고 가는 손님에게 봉투
  late.give(red);
  assert.equal(late.satisfaction, 70 - 10);
});

test('별점: 가중 평균과 경계', () => {
  const perfect = settle({ satisfactions: [100], profit: 25000, sold: [true] });
  assert.equal(perfect.total, 100);
  assert.equal(perfect.stars, 3);

  const r = settle({ satisfactions: [100, 0], profit: 12500, sold: [true, false] });
  assert.equal(r.satisfaction, 50);
  assert.equal(r.profit, 50);
  assert.equal(r.quality, 50);
  assert.equal(r.total, 50);
  assert.equal(r.stars, 1);

  assert.equal(settle({ satisfactions: [], profit: -500, sold: [] }).stars, 0);
  assert.equal(settle({ satisfactions: [100], profit: 99999, sold: [true] }).profit, 100);
});
