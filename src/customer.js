// 손님: 주문, 기다림 게이지, 그릇과 붕어빵 받기.
import { CUSTOMER } from './config.js';

// rng: 0 이상 1 미만을 돌려주는 함수. menu: 팔 수 있는 종류 목록.
export function makeOrder(rng, menu) {
  const { orderMin, orderMax, takeoutRate } = CUSTOMER;
  const count = orderMin + Math.floor(rng() * (orderMax - orderMin + 1));
  const items = {};
  for (let i = 0; i < count; i++) {
    const kind = menu[Math.floor(rng() * menu.length)];
    items[kind] = (items[kind] || 0) + 1;
  }
  return { items, count, takeout: rng() < takeoutRate };
}

export class Customer {
  constructor(order) {
    this.order = order;
    this.want = { ...order.items }; // 아직 못 받은 개수
    this.got = []; // 받은 붕어빵 { kind, quality, age }
    this.patience = CUSTOMER.patienceBase + CUSTOMER.patiencePerItem * order.count;
    this.left = this.patience;
    this.container = null; // 'bag' | 'plate'
    this.status = 'waiting'; // 'waiting' | 'done' | 'gone'
    this.doneMood = null;
  }

  // 남은 기다림이 2/3보다 많으면 좋음, 1/3보다 많으면 초조, 그 아래는 화남
  get mood() {
    const r = this.left / this.patience;
    if (r > 2 / 3) return 'happy';
    if (r > 1 / 3) return 'nervous';
    return 'angry';
  }

  tick(dt) {
    if (this.status !== 'waiting') return;
    this.left -= dt;
    if (this.left <= 0) {
      this.left = 0;
      this.status = 'gone';
    }
  }

  setContainer(type) {
    if (this.status !== 'waiting') return false;
    this.container = type;
    return true;
  }

  get rightContainer() {
    return this.container === (this.order.takeout ? 'bag' : 'plate');
  }

  // 돌려줌: 'noContainer' | 'wrong' | 'ok' | 'done'
  give(item) {
    if (this.status !== 'waiting') return 'wrong';
    if (!this.container) return 'noContainer';
    if (!(this.want[item.kind] > 0)) return 'wrong';
    this.want[item.kind]--;
    this.got.push(item);
    if (Object.values(this.want).every((n) => n === 0)) {
      this.status = 'done';
      this.doneMood = this.mood;
      return 'done';
    }
    return 'ok';
  }

  // 0~100. 떠난 손님은 0.
  get satisfaction() {
    if (this.status !== 'done') return 0;
    let s = CUSTOMER.satisfaction[this.doneMood];
    if (!this.rightContainer) s -= CUSTOMER.wrongContainerPenalty;
    return Math.max(0, s);
  }
}
