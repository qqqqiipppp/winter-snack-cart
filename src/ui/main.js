// 붕어빵 가게 화면. 규칙은 모두 src/shop.js에 있고, 여기서는 그리기와 버튼 연결만 한다.
import { BungeoShop } from '../shop.js';
import { EMPTY, BATTER1, FILLED, BATTER2, FRONT, BACK, OPEN, BURNT, judgeSide } from '../mold.js';
import { BUNGEO } from '../config.js';
import * as art from './art.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');

// 1280×720 무대를 화면에 맞춰 확대·축소
function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(${(innerWidth - 1280 * s) / 2}px, ${(innerHeight - 720 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit);
fit();

$('awning-path').setAttribute('d', 'M0 0H1280V58' + 'a40 22 0 0 1 -80 0'.repeat(16) + 'Z');
for (let i = 0; i < 60; i++) {
  const f = document.createElement('div');
  const size = 3 + Math.random() * 4;
  f.className = 'flake';
  Object.assign(f.style, { left: `${Math.random() * 1280}px`, top: `${70 + Math.random() * 650}px`, width: `${size}px`, height: `${size}px`, opacity: 0.35 + Math.random() * 0.5 });
  $('snow').append(f);
}

// 그림이 바뀔 때만 innerHTML을 바꾼다 (누르는 중인 버튼이 사라지지 않게)
function setHTML(el, html) {
  if (el._html !== html) {
    el._html = html;
    el.innerHTML = html;
  }
}

function show(name) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === `screen-${name}`);
}

let shop = null;
let paused = false;
let selected = 0;
let busy = null; // { left, total, text, done }
let toastTimer = 0;
let resultShown = false;
const variantOf = new WeakMap();
let nextVariant = 0;

function variant(c) {
  if (!variantOf.has(c)) variantOf.set(c, nextVariant++);
  return variantOf.get(c);
}

// ── 안내 ──
const MSG = {
  rackFull: '진열대가 꽉 찼어요. 손님에게 먼저 내주세요',
  burnt: '타 버렸어요… 버렸어요',
  torn: '기름이 없어서 틀에 붙어 버렸어요! 기름 솔을 써요',
  noContainer: '먼저 봉투나 접시를 놓아 주세요',
  none: '진열대에 그 붕어빵이 없어요',
  noCustomer: '손님이 없어요',
  wrongGive: '이건 주문한 게 아니래요',
  noBatter: '반죽이 없어요. 반죽 섞기를 눌러요',
  noFilling: '소가 없어요. + 를 눌러 채워요',
};

function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 1600);
}

function wiggle(el) {
  if (!el) return;
  el.classList.remove('wiggle');
  void el.offsetWidth;
  el.classList.add('wiggle');
}

function canAct() {
  return shop && !paused && !busy && shop.phase !== 'closed';
}

// 영업 중 재료 채우기·기름칠은 시간이 걸리고, 그동안 다른 조작을 못 한다
function startBusy(sec, text, done) {
  busy = { left: sec, total: sec, text, done };
}

// ── 조작 ──
function onPour(el) {
  if (!canAct()) return;
  const r = shop.pour();
  if (r === 'empty') toast(MSG.noBatter);
  if (r !== 'ok') wiggle(el);
}

function onFill(kind, el) {
  if (!canAct()) return;
  const r = shop.fill(kind);
  if (r === 'empty') toast(MSG.noFilling);
  if (r !== 'ok') wiggle(el);
}

function onRefill(what) {
  if (!canAct()) return;
  const doIt = () => (what === 'batter' ? shop.mixBatter() : shop.addFilling(what));
  if (shop.phase === 'prep') return doIt();
  const name = what === 'batter' ? '반죽 섞는 중…' : `${art.KIND_NAME[what]} 채우는 중…`;
  startBusy(1.2, name, doIt);
}

function onBrush() {
  if (!canAct()) return;
  startBusy(2, '틀에 기름 바르는 중…', () => shop.brush());
}

// 앞쪽 틀 누르기: 닫기 → 뒤집기 → 열기 → 꺼내기
function onMold() {
  if (!canAct()) return;
  const s = shop.mold.current;
  if (s.state === OPEN || s.state === BURNT) return onHook();
  if (s.state === EMPTY) return toast('먼저 반죽을 부어요');
  if (s.state === BATTER1) return toast('팥이나 슈크림을 넣어요');
  shop.press();
}

function onHook() {
  if (!canAct()) return;
  const r = shop.hook();
  if (MSG[r]) toast(MSG[r]);
  if (r === 'wrong') wiggle($('t-hook'));
}

function onRotate(dir) {
  if (!canAct()) return;
  shop.rotate(dir);
}

function selectSeat(i) {
  if (shop && shop.seats[i]) selected = i;
}

function onContainer(type) {
  if (!canAct()) return;
  if (!shop.seats[selected]) return toast('손님을 먼저 골라 주세요');
  shop.setContainer(selected, type);
}

function onGive(kind) {
  if (!canAct()) return;
  const r = shop.give(selected, kind);
  if (r === 'done') {
    toast('감사합니다!');
    const other = 1 - selected;
    if (shop.seats[other]) selected = other;
  } else if (r === 'wrong') toast(MSG.wrongGive);
  else if (MSG[r]) toast(MSG[r]);
}

// ── 버튼 연결 ──
$('t-mix').querySelector('.ico').innerHTML = art.icon('tub');
$('t-pour').querySelector('.ico').innerHTML = art.icon('kettle');
$('t-red').querySelector('.ico').innerHTML = art.icon('red');
$('t-cream').querySelector('.ico').innerHTML = art.icon('cream');
$('t-brush').querySelector('.ico').innerHTML = art.icon('brush');
$('t-hook').querySelector('.ico').innerHTML = art.icon('hook');
$('t-gas').querySelector('.ico').innerHTML = art.icon('gas');
$('c-bag').querySelector('.ico').innerHTML = art.bag(34);
$('c-plate').querySelector('.ico').innerHTML = art.plate(44);
$('card-art-bungeo').innerHTML = art.fish(art.BAKED.red, { w: 120, h: 75 }) + art.fish(art.BAKED.cream, { w: 100, h: 62 });

const on = (id, fn) => $(id).addEventListener('click', fn);
on('t-mix', () => onRefill('batter'));
on('t-pour', (e) => onPour(e.currentTarget));
on('t-red', (e) => onFill('red', e.currentTarget));
on('t-cream', (e) => onFill('cream', e.currentTarget));
on('r-red', () => onRefill('red'));
on('r-cream', () => onRefill('cream'));
on('t-brush', onBrush);
on('t-hook', onHook);
on('t-gas', () => canAct() && shop.preheat());
on('c-bag', () => onContainer('bag'));
on('c-plate', () => onContainer('plate'));
// ▶ 는 틀이 오른쪽으로 돌아 왼쪽 칸이 앞으로 온다
on('rot-left', () => onRotate(1));
on('rot-right', () => onRotate(-1));
for (const i of [0, 1]) {
  on(`seat-${i}`, () => selectSeat(i));
  on(`spot-${i}`, () => selectSeat(i));
}
on('btn-open', () => shop && shop.openNow());
on('btn-pause', () => {
  if (shop && shop.phase !== 'closed') {
    paused = true;
    $('pause-panel').classList.add('on');
  }
});
on('btn-resume', () => {
  paused = false;
  $('pause-panel').classList.remove('on');
});
on('btn-quit', goHome);
on('btn-again', startDay);
on('btn-home', goHome);
on('pick-bungeo', startDay);

// 틀: 누르기, 옆으로 밀어 돌리기
let swipeX = null;
let swiped = false;
const moldPanel = $('mold-panel');
moldPanel.addEventListener('pointerdown', (e) => {
  swipeX = e.clientX;
  swiped = false;
});
moldPanel.addEventListener('pointerup', (e) => {
  if (swipeX === null) return;
  const scale = stage.getBoundingClientRect().width / 1280;
  const dx = (e.clientX - swipeX) / scale;
  swipeX = null;
  if (Math.abs(dx) > 50) {
    swiped = true;
    onRotate(dx > 0 ? -1 : 1);
  }
});
on('mold-hit', () => {
  if (!swiped) onMold();
});

// PC: 화살표로 돌리기, 스페이스로 틀 누르기
addEventListener('keydown', (e) => {
  if (!shop || $('screen-game').classList.contains('on') === false) return;
  if (e.key === 'ArrowLeft') onRotate(1);
  else if (e.key === 'ArrowRight') onRotate(-1);
  else if (e.key === ' ') {
    e.preventDefault();
    onMold();
  } else return;
});

// 진열대 칸 12개와 틀 칸 6개는 처음에 만들어 두고 내용만 바꾼다
const cells = [];
for (let i = 0; i < BUNGEO.rack.size; i++) {
  const b = document.createElement('button');
  b.className = 'cell';
  b.addEventListener('click', () => {
    const it = shop && shop.rack.items[i];
    if (it) onGive(it.kind);
  });
  $('rack-grid').append(b);
  cells.push(b);
}

const slots = [];
for (let i = 0; i < BUNGEO.slots; i++) {
  const d = document.createElement('div');
  d.className = 'slot';
  d.innerHTML = '<div class="iron"><span class="fish"></span><span class="side"></span></div><div class="timer"><span class="mark"></span></div>';
  $('carousel').append(d);
  slots.push(d);
}

function startDay() {
  shop = new BungeoShop({ seed: Date.now() % 100000 });
  paused = false;
  busy = null;
  selected = 0;
  resultShown = false;
  $('pause-panel').classList.remove('on');
  $('result-panel').classList.remove('on');
  show('game');
}

function goHome() {
  shop = null;
  paused = false;
  $('pause-panel').classList.remove('on');
  $('result-panel').classList.remove('on');
  show('select');
}

// ── 그리기 ──
function openColor(s) {
  const a = judgeSide(s.front);
  const b = judgeSide(s.back);
  if (a === 'slight' || b === 'slight') return '#B5651D';
  if (a === 'under' || b === 'under') return '#F3D9A0';
  return art.BAKED[s.kind];
}

function slotFish(s) {
  switch (s.state) {
    case EMPTY: return art.fish('#2A2626', { w: 84, h: 52 });
    case BATTER1:
    case BATTER2: return art.fish('#FFF2CC', { w: 84, h: 52 });
    case FILLED: return art.fish('#FFF2CC', { w: 84, h: 52, filling: art.FILLING_COLOR[s.kind] });
    case OPEN: return art.fish(openColor(s), { w: 84, h: 52 });
    case BURNT: return art.fish('#3A2A1E', { w: 84, h: 52, smoke: true });
    default: return ''; // 닫힌 틀
  }
}

const HINT = {
  [EMPTY]: '빈 틀 — <b>반죽 붓기</b>',
  [BATTER1]: '<b>팥 넣기</b> 또는 <b>슈크림 넣기</b>',
  [FILLED]: '<b>반죽 붓기</b>로 덮고, 틀을 눌러 닫아요',
  [BATTER2]: '틀을 눌러 <b>닫기</b>',
  [FRONT]: '앞면 굽는 중 · 초록일 때 틀을 눌러 <b>뒤집기</b>',
  [BACK]: '뒷면 굽는 중 · 초록일 때 틀을 눌러 <b>열기</b>',
  [OPEN]: '다 구웠어요 · 틀을 눌러 <b>꺼내기</b>',
  [BURNT]: '타 버렸어요 · 틀을 눌러 <b>버리기</b>',
};

function drawMold() {
  const m = shop.mold;
  const n = m.slots.length;
  const cx = 340;
  const cy = 98;
  m.slots.forEach((s, i) => {
    const off = (((i - m.frontIndex) % n) + n) % n;
    const ang = (off * 2 * Math.PI) / n;
    const depth = (1 + Math.cos(ang)) / 2; // 앞 1, 뒤 0
    const el = slots[i];
    el.style.left = `${cx + 200 * Math.sin(ang)}px`;
    el.style.top = `${cy + 52 * Math.cos(ang)}px`;
    el.style.transform = `scale(${0.62 + 0.5 * depth})`;
    el.style.zIndex = Math.round(depth * 10);
    const closed = s.state === FRONT || s.state === BACK;
    el.className = `slot${closed ? ' closed' : ''}${off === 0 ? ' front' : ''}${s.state === BURNT ? ' burnt' : ''}`;
    setHTML(el.querySelector('.fish'), slotFish(s));
    el.querySelector('.side').textContent = s.state === FRONT ? '앞면' : s.state === BACK ? '뒷면' : '';
    if (closed) {
      const t = s.state === FRONT ? s.front : s.back;
      el.querySelector('.mark').style.left = `${Math.min(1, t / BUNGEO.side.burntFrom) * 100}%`;
    }
  });
  setHTML($('hint'), HINT[m.current.state]);
}

function drawRack() {
  cells.forEach((b, i) => {
    const it = shop.rack.items[i];
    if (!it) {
      setHTML(b, '');
      b.className = 'cell';
      return;
    }
    const cold = shop.rack.isCold(it);
    b.className = `cell${cold ? ' cold' : ''}`;
    setHTML(b, art.fish(it.quality === 'good' ? art.BAKED[it.kind] : '#D9B77A', { w: 58, h: 36 }) + `<span class="kind">${art.KIND_NAME[it.kind]}</span>`);
  });
}

const MOOD_COLOR = { happy: '#5CC45A', nervous: '#F0A020', angry: '#E0533F' };

function drawCustomers() {
  if (!shop.seats[selected] && shop.seats[1 - selected]) selected = 1 - selected;
  shop.seats.forEach((c, i) => {
    const seat = $(`seat-${i}`);
    const spot = $(`spot-${i}`);
    seat.classList.toggle('empty', !c);
    seat.classList.toggle('sel', !!c && i === selected);
    spot.classList.toggle('sel', !!c && i === selected);
    if (!c) {
      setHTML(seat.querySelector('.bubble'), '');
      setHTML(spot, '');
      spot.classList.remove('has');
      return;
    }
    setHTML(seat.querySelector('.cust'), art.customer(variant(c), c.mood));
    const g = seat.querySelector('.gauge-fill');
    g.style.height = `${(c.left / c.patience) * 100}%`;
    g.style.background = MOOD_COLOR[c.mood];
    const rows = Object.entries(c.want)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `<div class="row">${art.fish(art.BAKED[k], { w: 44, h: 28 })}${art.KIND_NAME[k]} × ${n}</div>`);
    const where = c.order.takeout ? `<div class="row">${art.bag(24)}포장</div>` : `<div class="row">${art.plate(36)}여기서</div>`;
    setHTML(seat.querySelector('.bubble'), rows.join('') + where);
    spot.classList.toggle('has', !!c.container);
    const box = c.container === 'bag' ? art.bag(26) : c.container === 'plate' ? art.plate(38) : '그릇을 놓아요';
    setHTML(spot, box + c.got.map((it) => art.fish(art.BAKED[it.kind], { w: 32, h: 20 })).join(''));
  });
  setHTML($('line-heads'), shop.line.map((c) => art.smallHead(variant(c))).join(''));
  $('line').style.visibility = shop.line.length ? 'visible' : 'hidden';
}

function fmtHour(h) {
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${hh}:${String(mm).padStart(2, '0')}`;
}

function drawHud() {
  const st = shop.stats;
  $('hud-money').textContent = st.sales.toLocaleString('ko-KR');
  $('hud-served').textContent = st.satisfactions.filter((s) => s > 0).length;
  $('hud-sat').textContent = st.satisfactions.length ? `${Math.round(st.satisfactions.reduce((a, b) => a + b, 0) / st.satisfactions.length)}%` : '-';
  $('hud-clock').textContent = shop.phase === 'prep' ? '준비 중' : fmtHour(shop.hour);
}

function drawTools() {
  const k = shop.stock;
  const q = (id, v, low) => {
    const el = $(id);
    el.textContent = Math.floor(v);
    el.classList.toggle('low', v < low);
  };
  q('q-batter', k.batter, 3);
  q('q-red', k.red, 2);
  q('q-cream', k.cream, 2);
  $('oil-fill').style.width = `${shop.mold.oil}%`;
  $('t-brush').classList.toggle('warn', shop.mold.oilLow);
  $('t-gas').disabled = shop.preheated;
  $('gas-lbl').textContent = shop.preheated ? '불 켜짐' : '가스 켜기';
}

function drawPrep() {
  const prep = shop.phase === 'prep';
  $('prep-panel').classList.toggle('on', prep);
  if (!prep) return;
  $('prep-time').textContent = Math.ceil(shop.timeLeft);
  const k = shop.stock;
  $('chk-batter').classList.toggle('done', k.batter >= 10);
  $('chk-red').classList.toggle('done', k.red >= 10);
  $('chk-cream').classList.toggle('done', k.cream >= 10);
  $('chk-gas').classList.toggle('done', shop.preheated);
  $('chk-oil').classList.toggle('done', shop.mold.oil > 0);
}

function drawBusy() {
  $('busy').classList.toggle('on', !!busy);
  if (!busy) return;
  $('busy-text').textContent = busy.text;
  $('busy-fill').style.width = `${(1 - busy.left / busy.total) * 100}%`;
}

function drawResult() {
  const r = shop.result();
  setHTML($('stars'), [1, 2, 3].map((n) => `<span class="${r.stars >= n ? '' : 'off'}">★</span>`).join(''));
  const bar = (name, v) => `<div class="rbar"><span>${name}</span><div class="track"><div class="fill" style="width:${v}%"></div></div><span>${Math.round(v)}</span></div>`;
  setHTML($('result-bars'), bar('만족도', r.satisfaction) + bar('수익', r.profit) + bar('품질', r.quality));
  setHTML(
    $('result-nums'),
    `판매 ${r.sales.toLocaleString('ko-KR')}원 · 재료비 ${r.cost.toLocaleString('ko-KR')}원<br>` +
      `받은 손님 ${r.served}명 · 그냥 간 손님 ${r.left}명<br>` +
      `탄 붕어빵 ${r.burnt}개 · 붙어서 찢어진 붕어빵 ${r.torn}개`,
  );
  $('result-panel').classList.add('on');
}

// ── 게임 루프 ──
let last = 0;
function frame(t) {
  const dt = Math.min(0.1, (t - last) / 1000 || 0);
  last = t;
  if (shop && !paused && shop.phase !== 'closed') {
    shop.tick(dt);
    if (busy) {
      busy.left -= dt;
      if (busy.left <= 0) {
        busy.done();
        busy = null;
      }
    }
  }
  if (shop) {
    drawHud();
    drawPrep();
    drawCustomers();
    drawMold();
    drawRack();
    drawTools();
    drawBusy();
    if (shop.phase === 'closed' && !resultShown) {
      resultShown = true;
      busy = null;
      drawResult();
    }
  }
  requestAnimationFrame(frame);
}

show('select');
requestAnimationFrame(frame);

// 확인용: 브라우저 콘솔에서 상태를 볼 수 있게
window.__game = () => shop;
