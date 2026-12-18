// 붕어빵 원형 회전 틀. 조작은 앞쪽(사장 쪽) 한 칸에만 한다.
// 상태 흐름: docs/design/02-bungeoppang.md "틀 한 칸의 상태"
import { BUNGEO } from './config.js';

export const EMPTY = 'empty';
export const BATTER1 = 'batter1'; // 바닥 반죽
export const FILLED = 'filled'; // 소 올림
export const BATTER2 = 'batter2'; // 덮는 반죽
export const FRONT = 'front'; // 닫고 앞면 굽는 중
export const BACK = 'back'; // 뒤집고 뒷면 굽는 중
export const OPEN = 'open'; // 열어서 꺼낼 수 있음
export const BURNT = 'burnt'; // 탐

export function judgeSide(sec) {
  const s = BUNGEO.side;
  if (sec < s.goodFrom) return 'under';
  if (sec < s.slightFrom) return 'good';
  if (sec < s.burntFrom) return 'slight';
  return 'burnt';
}

function emptySlot() {
  return { state: EMPTY, kind: null, front: 0, back: 0, topBatter: false, stuck: false };
}

export class Mold {
  constructor(slots = BUNGEO.slots) {
    this.slots = Array.from({ length: slots }, emptySlot);
    this.frontIndex = 0;
    this.oil = BUNGEO.oil.max;
  }

  get current() {
    return this.slots[this.frontIndex];
  }

  get oilLow() {
    return this.oil <= BUNGEO.oil.warnAt;
  }

  // dir: +1 또는 -1
  rotate(dir) {
    const n = this.slots.length;
    this.frontIndex = (this.frontIndex + dir + n) % n;
  }

  // speed < 1이면 천천히 익음 (예열 안 함)
  tick(dt, speed = 1) {
    const burnAt = BUNGEO.side.burntFrom;
    for (const s of this.slots) {
      if (s.state === FRONT) {
        s.front += dt * speed;
        if (s.front >= burnAt) s.state = BURNT;
      } else if (s.state === BACK) {
        s.back += dt * speed;
        if (s.back >= burnAt) s.state = BURNT;
      }
    }
  }

  // 반죽 붓기: 빈 틀 → 바닥 반죽, 소 → 덮는 반죽. 순서가 틀리면 false.
  pour() {
    const s = this.current;
    if (s.state === EMPTY) {
      s.state = BATTER1;
      s.stuck = this.oil <= 0; // 기름이 없으면 들러붙음
      return true;
    }
    if (s.state === FILLED) {
      s.state = BATTER2;
      s.topBatter = true;
      return true;
    }
    return false;
  }

  fill(kind) {
    const s = this.current;
    if (s.state !== BATTER1) return false;
    s.state = FILLED;
    s.kind = kind;
    return true;
  }

  // 틀 누르기: 닫기 → 뒤집기 → 열기. 덮는 반죽 없이 닫는 것도 된다.
  press() {
    const s = this.current;
    if (s.state === FILLED || s.state === BATTER2) s.state = FRONT;
    else if (s.state === FRONT) s.state = BACK;
    else if (s.state === BACK) s.state = OPEN;
    else return false;
    return true;
  }

  // 갈고리로 꺼내기. 꺼낼 게 없으면 null.
  // 돌려줌: { kind, quality: 'good'|'meh' } 또는 { kind, discard: 'burnt'|'torn' }
  hook() {
    const s = this.current;
    let out;
    if (s.state === BURNT) out = { kind: s.kind, discard: 'burnt' };
    else if (s.state === OPEN && s.stuck) out = { kind: s.kind, discard: 'torn' };
    else if (s.state === OPEN) {
      const perfect = s.topBatter && judgeSide(s.front) === 'good' && judgeSide(s.back) === 'good';
      out = { kind: s.kind, quality: perfect ? 'good' : 'meh' };
    } else return null;
    this.slots[this.frontIndex] = emptySlot();
    this.oil = Math.max(0, this.oil - BUNGEO.oil.perBread);
    return out;
  }

  brush() {
    this.oil = BUNGEO.oil.max;
  }
}
