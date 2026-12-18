// 하루 정산: 만족도·수익·품질을 100점 만점으로 매기고 별점을 낸다.
import { SCORE } from './config.js';

// satisfactions: 손님별 만족 점수(떠난 손님 0 포함)
// profit: 판매액 − 재료비
// sold: 판 붕어빵마다 true(알맞고 따끈함) / false
export function settle({ satisfactions, profit, sold, targetProfit = SCORE.targetProfit }) {
  const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const parts = {
    satisfaction: avg(satisfactions),
    profit: Math.max(0, Math.min(100, (profit / targetProfit) * 100)),
    quality: avg(sold.map((good) => (good ? 100 : 0))),
  };
  const w = SCORE.weights;
  const total = parts.satisfaction * w.satisfaction + parts.profit * w.profit + parts.quality * w.quality;
  const stars = SCORE.stars.filter((min) => total >= min).length;
  return { ...parts, total, stars };
}
