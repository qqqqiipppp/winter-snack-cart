// 따끈 진열대: 꺼낸 붕어빵을 놓아 두는 곳. 오래 두면 식는다.
import { BUNGEO } from './config.js';

export class Rack {
  constructor(size = BUNGEO.rack.size) {
    this.size = size;
    this.items = []; // { kind, quality, age } 오래된 것부터
  }

  get full() {
    return this.items.length >= this.size;
  }

  add(bread) {
    if (this.full) return false;
    this.items.push({ kind: bread.kind, quality: bread.quality, age: 0 });
    return true;
  }

  // 손님에게 줬다가 돌려받은 붕어빵: 나이를 그대로 둔다
  putBack(item) {
    if (this.full) return false;
    this.items.push(item);
    this.items.sort((a, b) => b.age - a.age);
    return true;
  }

  tick(dt) {
    for (const it of this.items) it.age += dt;
  }

  isCold(item) {
    return item.age >= BUNGEO.rack.coldAfter;
  }

  count(kind) {
    return this.items.filter((it) => it.kind === kind).length;
  }

  // 그 종류 중 가장 오래된 것을 꺼낸다. 없으면 null.
  take(kind) {
    const i = this.items.findIndex((it) => it.kind === kind);
    if (i < 0) return null;
    return this.items.splice(i, 1)[0];
  }
}
