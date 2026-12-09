// 학교 식당: data/menus.json(학교 식단표를 옮긴 것)에서 오늘, 지금 먹을 수 있는 메뉴를 고른다
// 게임 날 → 요일(0 = 월). 게임 주마다 담아 둔 실제 식단 주를 번갈아 쓴다. 주말은 쉰다.
export const MEALS = ['조식', '중식', '석식'];
const WD = ['월', '화', '수', '목', '금', '토', '일'];

// 한 끼 식사인가: 2천 원 이상, 또는 반찬이 딸린 정식 (천원의 아침밥 B코너 ₩1,000 정식은 반찬 5~6개). 삶은 계란·탄산음료 같은 낱개는 간식
export const isMeal = (c) => c.p >= 2000 || c.menu.length > 1;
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
    const ps = cs.filter(isMeal).map((c) => c.p);
    if (!ps.length) return '';
    const lo = Math.min(...ps), hi = Math.max(...ps);
    const w = (n) => `₩${n.toLocaleString('ko-KR')}`;
    return lo === hi ? w(lo) : `${w(lo)}~${w(hi).slice(1)}`;
  }
  dayLabel(day) { return WD[day % 7]; }
}

