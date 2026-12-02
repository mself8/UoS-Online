// 학교 식당: data/menus.json(학교 식단표를 옮긴 것)에서 오늘, 지금 먹을 수 있는 메뉴를 고른다
// 게임 날 → 요일(0 = 월). 게임 주마다 담아 둔 실제 식단 주를 번갈아 쓴다. 주말은 쉰다.
export const MEALS = ['조식', '중식', '석식'];
const WD = ['월', '화', '수', '목', '금', '토', '일'];

export const fmtH = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

export class Dining {
  constructor(data) {
    this.src = data?._source || {};
    this.list = data?.restaurants || [];
    this.byId = Object.fromEntries(this.list.map((r) => [r.id, r]));
  }
  // 그날 식단 (주말이면 null)
  dayOf(r, day) {
    const wd = day % 7;
    if (wd >= 5 || !r.weeks.length) return null;
    const week = r.weeks[Math.floor(day / 7) % r.weeks.length];
    return week[wd] || null;
  }
  // 지금 열린 코너들, 오늘 남은 다음 시간
  status(r, day, hour) {
    const d = this.dayOf(r, day);
    if (!d) return { day: null, open: [], next: null, weekend: true };
    const open = [], later = [];
    for (const meal of MEALS) {
      for (const c of d.meals[meal] || []) {
        if (!c.t) continue;
        if (hour >= c.t[0] && hour < c.t[1]) open.push({ ...c, meal });
        else if (c.t[0] > hour) later.push({ ...c, meal });
      }
    }
    later.sort((a, b) => a.t[0] - b.t[0]);
    return { day: d, open, next: later[0] || null, weekend: false };
  }
  priceRange(cs) {
    const ps = cs.map((c) => c.p).filter((p) => p >= 2000);
    if (!ps.length) return '';
    const lo = Math.min(...ps), hi = Math.max(...ps);
    const w = (n) => `₩${n.toLocaleString('ko-KR')}`;
    return lo === hi ? w(lo) : `${w(lo)}~${w(hi).slice(1)}`;
  }
  dayLabel(day) { return WD[day % 7]; }
}

// 체력 회복: 열량이 있으면 열량으로, 없으면 값으로 어림
export function mealEnergy(c) {
  if (c.kcal) return Math.max(12, Math.min(60, Math.round(c.kcal / 22)));
  return Math.max(3, Math.min(55, Math.round(c.p / 150)));
}
