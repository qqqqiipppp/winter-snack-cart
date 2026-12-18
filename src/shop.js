// 붕어빵 가게 하루: 오픈 준비 → 영업 → 정산.
// 화면은 매 프레임 tick(dt)를 부르고, 버튼마다 아래 조작 함수를 부른다.
// 조작 함수는 'ok' 또는 안 되는 까닭('wrong', 'empty', 'rackFull' 등)을 돌려준다.
import { DAY, CUSTOMER, BUNGEO } from './config.js';
import { Mold, OPEN, BURNT } from './mold.js';
import { Rack } from './rack.js';
import { Customer, makeOrder } from './customer.js';
import { settle } from './score.js';

// 같은 seed면 같은 손님이 같은 순서로 온다 (테스트·재현용)
export function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 게임 속 시각(시)에 따른 손님 간격(초)
export function spawnInterval(hour) {
  if (hour >= DAY.rushFrom && hour < DAY.rushTo) return DAY.spawnEvery.rush;
  if (hour < DAY.calmUntil) return DAY.spawnEvery.calm;
  return DAY.spawnEvery.normal;
}

const SEC_PER_HOUR = DAY.openSec / (DAY.endHour - DAY.startHour);

export class BungeoShop {
  constructor({ seed = 1, menu = BUNGEO.startMenu } = {}) {
    this.rng = seededRng(seed);
    this.menu = menu;
    this.phase = 'prep'; // 'prep' | 'open' | 'closed'
    this.elapsed = 0; // 지금 단계에서 지난 초
    this.mold = new Mold();
    this.mold.oil = 0; // 기름칠은 오픈 준비에서 한다
    this.rack = new Rack();
    this.stock = { batter: 0, red: 0, cream: 0, pizza: 0 };
    this.preheated = false;
    this.seats = Array(CUSTOMER.seats).fill(null);
    this.line = [];
    this.spawnIn = DAY.firstCustomerSec;
    this.stats = { sales: 0, cost: 0, sold: [], satisfactions: [], burnt: 0, torn: 0, passedBy: 0 };
  }

  // 게임 속 시각(시). 준비 중에는 17시.
  get hour() {
    return this.phase === 'open' ? DAY.startHour + this.elapsed / SEC_PER_HOUR : this.phase === 'prep' ? DAY.startHour : DAY.endHour;
  }

  get timeLeft() {
    if (this.phase === 'prep') return DAY.prepSec - this.elapsed;
    if (this.phase === 'open') return DAY.openSec - this.elapsed;
    return 0;
  }

  // 굽는 빠르기: 예열 안 했으면 준비 중과 영업 처음 2분은 느림
  get bakeSpeed() {
    const slow = !this.preheated && (this.phase === 'prep' || this.elapsed < BUNGEO.noPreheat.slowFor);
    return slow ? 1 / BUNGEO.noPreheat.timeFactor : 1;
  }

  tick(dt) {
    if (this.phase === 'closed') return;
    this.mold.tick(dt, this.bakeSpeed);
    this.rack.tick(dt);
    this.elapsed += dt;
    if (this.phase === 'prep') {
      if (this.elapsed >= DAY.prepSec) {
        this.phase = 'open';
        this.elapsed -= DAY.prepSec;
      }
      return;
    }
    for (let i = 0; i < this.seats.length; i++) {
      const c = this.seats[i];
      if (!c) continue;
      c.tick(dt);
      if (c.status === 'gone') {
        this.stats.satisfactions.push(0);
        this.seats[i] = null;
      }
    }
    this.spawnIn -= dt;
    while (this.spawnIn <= 0) {
      this.spawn();
      const base = spawnInterval(this.hour);
      this.spawnIn += base * (1 + DAY.spawnJitter * (2 * this.rng() - 1));
    }
    this.fillSeats();
    if (this.elapsed >= DAY.openSec) this.phase = 'closed';
  }

  // 준비를 일찍 마치면 남은 준비 시간을 건너뛰고 문을 연다
  openNow() {
    if (this.phase !== 'prep') return 'wrong';
    this.phase = 'open';
    this.elapsed = 0;
    return 'ok';
  }

  spawn() {
    const c = new Customer(makeOrder(this.rng, this.menu));
    if (this.line.length < CUSTOMER.lineMax) this.line.push(c);
    else this.stats.passedBy++;
    this.fillSeats();
  }

  // 줄 선 손님은 기다림 게이지가 줄지 않는다. 카운터에 와야 시작.
  fillSeats() {
    for (let i = 0; i < this.seats.length && this.line.length; i++) {
      if (!this.seats[i]) this.seats[i] = this.line.shift();
    }
  }

  // ── 오픈 준비 (영업 중에도 할 수 있다) ──
  mixBatter() {
    const b = BUNGEO.stock.batter;
    this.stock.batter = Math.min(b.max, this.stock.batter + b.perTap);
    return 'ok';
  }

  addFilling(kind) {
    if (!this.menu.includes(kind)) return 'locked';
    const f = BUNGEO.stock.filling;
    this.stock[kind] = Math.min(f.max, this.stock[kind] + f.perTap);
    return 'ok';
  }

  preheat() {
    this.preheated = true;
    return 'ok';
  }

  // ── 틀 ──
  rotate(dir) {
    this.mold.rotate(dir);
    return 'ok';
  }

  brush() {
    this.mold.brush();
    return 'ok';
  }

  // 반죽 한 번 = 붕어빵 반 개 분량 (바닥 + 덮개 = 1개)
  pour() {
    if (this.stock.batter < 0.5) return 'empty';
    if (!this.mold.pour()) return 'wrong';
    this.stock.batter -= 0.5;
    return 'ok';
  }

  // 재료비는 소를 넣을 때 낸다
  fill(kind) {
    if (!this.menu.includes(kind)) return 'locked';
    if (this.stock[kind] < 1) return 'empty';
    if (!this.mold.fill(kind)) return 'wrong';
    this.stock[kind] -= 1;
    this.stats.cost += BUNGEO.menu[kind].cost;
    return 'ok';
  }

  press() {
    return this.mold.press() ? 'ok' : 'wrong';
  }

  // 갈고리: 잘 구운 건 진열대로, 탄 것·찢어진 것은 버림
  hook() {
    const s = this.mold.current;
    const toRack = s.state === OPEN && !s.stuck;
    if (s.state !== OPEN && s.state !== BURNT) return 'wrong';
    if (toRack && this.rack.full) return 'rackFull';
    const out = this.mold.hook();
    if (out.discard) {
      this.stats[out.discard]++;
      return out.discard;
    }
    this.rack.add(out);
    return 'ok';
  }

  // ── 내주기 ──
  setContainer(seat, type) {
    const c = this.seats[seat];
    if (!c) return 'noCustomer';
    return c.setContainer(type) ? 'ok' : 'wrong';
  }

  // 진열대에서 그 종류 가장 오래된 것을 손님 그릇에 넣는다
  give(seat, kind) {
    const c = this.seats[seat];
    if (!c) return 'noCustomer';
    const item = this.rack.take(kind);
    if (!item) return 'none';
    const res = c.give(item);
    if (res === 'wrong' || res === 'noContainer') {
      this.rack.putBack(item);
      return res;
    }
    if (res === 'done') {
      for (const it of c.got) {
        this.stats.sales += BUNGEO.menu[it.kind].price;
        this.stats.sold.push(it.quality === 'good' && !this.rack.isCold(it));
      }
      this.stats.satisfactions.push(c.satisfaction);
      this.seats[seat] = null;
      this.fillSeats();
    }
    return res === 'done' ? 'done' : 'ok';
  }

  // 정산. 영업이 끝날 때 카운터·줄에 남은 손님은 세지 않는다.
  result() {
    const { sales, cost, sold, satisfactions } = this.stats;
    return {
      ...settle({ satisfactions, profit: sales - cost, sold }),
      sales,
      cost,
      served: satisfactions.filter((s) => s > 0).length,
      left: satisfactions.filter((s) => s === 0).length,
      burnt: this.stats.burnt,
      torn: this.stats.torn,
      passedBy: this.stats.passedBy,
    };
  }
}
