// 게임 수치. 값의 근거와 뜻은 docs/design/01-core.md, 02-bungeoppang.md.
// 모두 초안이며, 직접 해 보면서 고친 값은 문서에도 반영한다.

export const DAY = {
  prepSec: 60,
  openSec: 540,
  startHour: 17, // 게임 속 17:00 → 22:00, 1시간 = 108초
  endHour: 22,
  // 손님이 오는 간격(초). 몰림은 보통의 절반.
  spawnEvery: { calm: 27, rush: 9, normal: 18 },
  rushFrom: 18.5,
  rushTo: 20,
  calmUntil: 18.5,
  spawnJitter: 0.3, // 간격 ±30%
  firstCustomerSec: 3,
};

export const CUSTOMER = {
  seats: 2,
  lineMax: 4,
  patienceBase: 45,
  patiencePerItem: 6,
  orderMin: 1,
  orderMax: 5,
  takeoutRate: 0.8, // 붕어빵: 포장 80%
  // 다 받았을 때의 기분 → 만족 점수
  satisfaction: { happy: 100, nervous: 70, angry: 40 },
  wrongContainerPenalty: 10,
};

export const SCORE = {
  weights: { satisfaction: 0.4, profit: 0.3, quality: 0.3 },
  stars: [40, 65, 85], // ★, ★★, ★★★ 하한
  targetProfit: 25000, // 하루 목표 수익(원). 미정: 해 보고 정한다
};

export const BUNGEO = {
  slots: 6,
  // 한 면 굽기 판정: 0~11 덜 익음, 12~20 알맞음, 21~27 조금 탐, 28~ 탐
  side: { goodFrom: 12, slightFrom: 21, burntFrom: 28 },
  oil: { max: 100, perBread: 8, warnAt: 25 },
  rack: { size: 12, coldAfter: 90 },
  noPreheat: { slowFor: 120, timeFactor: 1.5 }, // 예열 안 하면 처음 2분 굽기 시간 +50%
  menu: {
    red: { price: 700, cost: 250 },
    cream: { price: 800, cost: 300 },
    pizza: { price: 1000, cost: 400 },
  },
  startMenu: ['red', 'cream'],
  // 오픈 준비: 통의 최대치와 한 번 누를 때 채워지는 양 (붕어빵 개수 단위)
  stock: {
    batter: { max: 40, perTap: 2 },
    filling: { max: 25, perTap: 5 },
  },
};
