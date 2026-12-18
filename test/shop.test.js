import test from 'node:test';
import assert from 'node:assert/strict';
import { BungeoShop, spawnInterval } from '../src/shop.js';
import { EMPTY, FRONT, BACK, OPEN, BURNT } from '../src/mold.js';
import { Customer } from '../src/customer.js';

function run(shop, sec, step = 0.25, each = () => {}) {
  for (let t = 0; t < sec; t += step) {
    each(shop);
    shop.tick(step);
  }
}

function prepare(shop) {
  for (let i = 0; i < 20; i++) shop.mixBatter();
  for (let i = 0; i < 5; i++) shop.addFilling('red');
  for (let i = 0; i < 5; i++) shop.addFilling('cream');
  shop.preheat();
  shop.brush();
}

// 사람처럼 노는 간단한 봇: 수치 균형 확인용
function bot(shop) {
  if (shop.mold.oilLow) shop.brush();
  if (shop.stock.batter < 4) shop.mixBatter();
  for (const k of shop.menu) if (shop.stock[k] < 3) shop.addFilling(k);

  shop.seats.forEach((c, i) => {
    if (!c) return;
    if (!c.container) shop.setContainer(i, c.order.takeout ? 'bag' : 'plate');
    for (const k of Object.keys(c.want)) {
      while (c.want[k] > 0 && shop.rack.count(k) > 0 && shop.seats[i] === c) shop.give(i, k);
    }
  });

  const s = shop.mold.current;
  if (s.state === EMPTY) {
    shop.pour();
    shop.fill(neededKind(shop));
    shop.pour();
    shop.press();
  } else if (s.state === FRONT && s.front >= 14) shop.press();
  else if (s.state === BACK && s.back >= 14) shop.press();
  else if (s.state === OPEN || s.state === BURNT) {
    if (shop.hook() === 'rackFull') shop.rotate(1);
  } else shop.rotate(1);
}

function neededKind(shop) {
  const want = {};
  for (const c of [...shop.seats, ...shop.line]) {
    if (!c) continue;
    for (const [k, n] of Object.entries(c.want)) want[k] = (want[k] || 0) + n;
  }
  let best = shop.menu[0];
  let bestGap = -Infinity;
  for (const k of shop.menu) {
    const gap = (want[k] || 0) - shop.rack.count(k);
    if (gap > bestGap) [best, bestGap] = [k, gap];
  }
  return best;
}

test('하루: 준비 60초 → 영업 540초(17시~22시) → 정산', () => {
  const shop = new BungeoShop();
  assert.equal(shop.phase, 'prep');
  run(shop, 60);
  assert.equal(shop.phase, 'open');
  assert.equal(shop.hour, 17);
  run(shop, 108);
  assert.ok(Math.abs(shop.hour - 18) < 1e-9);
  run(shop, 432);
  assert.equal(shop.phase, 'closed');
  shop.tick(10);
  assert.equal(shop.phase, 'closed');
});

test('준비를 일찍 마치면 바로 문을 열 수 있다 (영업 시간은 그대로 540초)', () => {
  const shop = new BungeoShop();
  run(shop, 20);
  assert.equal(shop.openNow(), 'ok');
  assert.equal(shop.phase, 'open');
  assert.equal(shop.timeLeft, 540);
  assert.equal(shop.openNow(), 'wrong');
});

test('손님 간격: 몰림(18:30~20:00)은 보통의 절반', () => {
  assert.equal(spawnInterval(17.5), 27);
  assert.equal(spawnInterval(18.5), 9);
  assert.equal(spawnInterval(19.9), 9);
  assert.equal(spawnInterval(20), 18);
  assert.equal(spawnInterval(18), 27);
});

test('준비 중에는 손님이 오지 않고, 영업 3초 뒤 첫 손님', () => {
  const shop = new BungeoShop();
  run(shop, 60);
  assert.deepEqual(shop.seats, [null, null]);
  run(shop, 3.25);
  assert.ok(shop.seats[0]);
});

test('카운터 2명 + 줄 4명, 넘치면 지나간다. 줄에서는 기다림이 줄지 않는다', () => {
  const shop = new BungeoShop();
  run(shop, 60);
  for (let i = 0; i < 8; i++) shop.spawn();
  assert.equal(shop.seats.filter(Boolean).length, 2);
  assert.equal(shop.line.length, 4);
  assert.equal(shop.stats.passedBy, 2);
  const waiting = shop.line[0];
  shop.tick(5);
  assert.equal(waiting.left, waiting.patience);
});

test('손님이 떠나면 만족 0이 기록되고 줄의 다음 손님이 앞으로 온다', () => {
  const shop = new BungeoShop();
  run(shop, 60);
  shop.spawn(); shop.spawn(); shop.spawn();
  const third = shop.line[0];
  run(shop, 80); // 최대 기다림 45+30=75초
  assert.ok(shop.stats.satisfactions.filter((s) => s === 0).length >= 2);
  assert.ok(shop.seats.includes(third));
});

test('재고: 반죽 한 번 0.5개, 소 1개. 없으면 empty. 통은 최대치까지만', () => {
  const shop = new BungeoShop();
  assert.equal(shop.pour(), 'empty');
  shop.mixBatter(); // 2개 분량
  assert.equal(shop.pour(), 'ok');
  assert.equal(shop.fill('red'), 'empty');
  assert.equal(shop.fill('pizza'), 'locked'); // 처음 메뉴에 없음
  shop.addFilling('red');
  assert.equal(shop.fill('red'), 'ok');
  assert.equal(shop.stock.red, 4);
  assert.equal(shop.stats.cost, 250);
  assert.equal(shop.stock.batter, 1.5);
  for (let i = 0; i < 50; i++) shop.mixBatter();
  assert.equal(shop.stock.batter, 40);
});

test('예열 안 하면 영업 처음 2분 동안 느리게 익고, 그 뒤엔 정상', () => {
  const shop = new BungeoShop();
  shop.mixBatter(); shop.addFilling('red');
  run(shop, 60);
  shop.pour(); shop.fill('red'); shop.pour(); shop.press();
  run(shop, 15);
  assert.ok(Math.abs(shop.mold.current.front - 10) < 1e-9);
  run(shop, 110);
  assert.equal(shop.bakeSpeed, 1);
});

test('진열대가 꽉 차면 갈고리로 꺼낼 수 없다. 탄 건 버릴 수 있다', () => {
  const shop = new BungeoShop();
  prepare(shop);
  for (let i = 0; i < 12; i++) shop.rack.add({ kind: 'red', quality: 'good' });
  shop.pour(); shop.fill('red'); shop.pour(); shop.press();
  shop.tick(15); shop.press(); shop.tick(15); shop.press();
  assert.equal(shop.hook(), 'rackFull');
  shop.rotate(1);
  shop.pour(); shop.fill('red'); shop.pour(); shop.press();
  shop.tick(30);
  assert.equal(shop.hook(), 'burnt');
  assert.equal(shop.stats.burnt, 1);
});

test('내주기 한 사이클: 그릇 → 붕어빵 → 판매액·만족·품질 기록', () => {
  const shop = new BungeoShop({ seed: 7 });
  prepare(shop);
  run(shop, 60);
  run(shop, 3.25);
  const c = shop.seats[0];
  for (const [k, n] of Object.entries(c.order.items)) {
    for (let i = 0; i < n; i++) shop.rack.add({ kind: k, quality: 'good' });
  }
  const kind = Object.keys(c.order.items)[0];
  assert.equal(shop.give(0, kind), 'noContainer');
  assert.equal(shop.rack.count(kind), c.order.items[kind]); // 돌려받음
  shop.setContainer(0, c.order.takeout ? 'bag' : 'plate');
  let res;
  for (const [k, n] of Object.entries(c.order.items)) for (let i = 0; i < n; i++) res = shop.give(0, k);
  assert.equal(res, 'done');
  const price = { red: 700, cream: 800 };
  const expected = Object.entries(c.order.items).reduce((a, [k, n]) => a + price[k] * n, 0);
  assert.equal(shop.stats.sales, expected);
  assert.deepEqual(shop.stats.satisfactions, [100]);
  assert.ok(shop.stats.sold.every(Boolean));
});

test('틀린 종류를 주면 진열대로 돌아온다', () => {
  const shop = new BungeoShop();
  run(shop, 60);
  shop.seats[0] = new Customer({ items: { red: 2 }, count: 2, takeout: true });
  shop.setContainer(0, 'bag');
  shop.rack.add({ kind: 'cream', quality: 'good' });
  assert.equal(shop.give(0, 'cream'), 'wrong');
  assert.equal(shop.rack.count('cream'), 1);
  assert.equal(shop.seats[0].got.length, 0);
});

test('식은 붕어빵(90초)은 품질 점수에서 빠진다', () => {
  const shop = new BungeoShop({ seed: 7 });
  run(shop, 63.25);
  const c = shop.seats[0];
  for (const [k, n] of Object.entries(c.order.items)) {
    for (let i = 0; i < n; i++) shop.rack.add({ kind: k, quality: 'good' });
  }
  shop.rack.tick(90);
  shop.setContainer(0, c.order.takeout ? 'bag' : 'plate');
  for (const [k, n] of Object.entries(c.order.items)) for (let i = 0; i < n; i++) shop.give(0, k);
  assert.ok(shop.stats.sold.every((g) => g === false));
});

test('아무것도 안 하면 별 0개', () => {
  const shop = new BungeoShop();
  run(shop, 600);
  const r = shop.result();
  assert.equal(r.stars, 0);
  assert.equal(r.served, 0);
  assert.ok(r.left > 0);
});

test('잘 노는 봇은 여러 seed에서 별 2개 이상 (수치 균형 확인)', () => {
  const rows = [];
  for (const seed of [1, 2, 3, 4, 5]) {
    const shop = new BungeoShop({ seed });
    prepare(shop);
    run(shop, 600, 0.25, bot);
    const r = shop.result();
    rows.push({ seed, stars: r.stars, total: Math.round(r.total), sat: Math.round(r.satisfaction), profit: r.sales - r.cost, quality: Math.round(r.quality), served: r.served, left: r.left, passedBy: r.passedBy, burnt: r.burnt });
    assert.ok(r.stars >= 2, `seed ${seed}: ${JSON.stringify(rows.at(-1))}`);
  }
  console.log('봇 결과', JSON.stringify(rows));
});
