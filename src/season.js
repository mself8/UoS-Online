// 계절. 게임 달력(한 학기 112일, 1학기는 3월 2일, 2학기는 9월 1일에 시작)을 실제 날짜로 바꿔 계절을 정한다.
// 서울 기준: 3월 초봄(맨가지, 개나리), 4월 초 벚꽃, 4월 말~5월 봄(철쭉), 6~9월 여름, 9월 말 초가을, 10월 말~11월 초 단풍,
// 11월 말 늦가을(잎이 진다), 12월 겨울(눈 오는 날도 있다).
export const SEASONS = ['early', 'blossom', 'spring', 'summer', 'autumn', 'foliage', 'late', 'winter'];
export const SEASON_LABEL = {
  early: '초봄', blossom: '벚꽃', spring: '봄', summer: '여름', autumn: '초가을', foliage: '단풍', late: '늦가을', winter: '겨울',
};

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// 게임 날(0부터) → { year, month(1~12), date }
export function dateOfDay(day) {
  const sem = Math.floor(day / 112);
  let month = sem % 2 === 0 ? 3 : 9, date = sem % 2 === 0 ? 2 : 1, left = day % 112;
  while (left > 0) {
    const room = MONTH_DAYS[month - 1] - date;
    if (left <= room) { date += left; left = 0; } else { left -= room + 1; date = 1; month = month % 12 + 1; }
  }
  return { year: 2026 + Math.floor(sem / 2), month, date };
}

export function seasonOf(month, date) {
  const md = month * 100 + date;
  if (md >= 301 && md < 401) return 'early';
  if (md >= 401 && md < 419) return 'blossom';
  if (md >= 419 && md < 601) return 'spring';
  if (md >= 601 && md < 921) return 'summer';
  if (md >= 921 && md < 1019) return 'autumn';
  if (md >= 1019 && md < 1116) return 'foliage';
  if (md >= 1116 && md < 1201) return 'late';
  return 'winter';
}

function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
// 겨울 날 중 열에 넷은 눈이 온다
export function snowDay(day) {
  const d = dateOfDay(day);
  return seasonOf(d.month, d.date) === 'winter' && hash(day) < 0.4;
}

// 비 오는 날 (몰입감, 사용자 2026-12-09): 겨울이 아닌 날 가운데 여름(장마)은 넷에 하나, 나머지는 여덟에 하나.
// 대동제(5월 18~20일)와 게임 첫날(입학식)은 맑게
export function rainDay(day) {
  if (day <= 0) return false;
  const d = dateOfDay(day), s = seasonOf(d.month, d.date);
  if (s === 'winter' || (d.month === 5 && d.date >= 18 && d.date <= 20)) return false;
  return hash(day + 0.37) < (s === 'summer' ? 0.25 : 0.125);
}

// 잔디 색 (여름을 1로 둔 배율, 선형 색 공간): 겨울 잔디(들잔디)는 누렇게 마른다
const GRASS = {
  early: '#8f8a5a', blossom: '#809a52', spring: '#72984d', summer: '#6e8f4e',
  autumn: '#7a8f4e', foliage: '#8c8c52', late: '#958859', winter: '#9a8b63',
};
const toLin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const rgb = (hex) => [1, 3, 5].map((i) => toLin(parseInt(hex.slice(i, i + 2), 16)));
export function grassTint(season) {
  const a = rgb(GRASS[season]), b = rgb(GRASS.summer);
  return a.map((v, i) => v / b[i]);
}

// 한낮 해 높이 배율 (봄가을 = 1): 서울의 한낮 고도는 여름 76도, 봄가을 52도, 겨울 29도쯤
export const SUN_HEIGHT = { early: 0.85, blossom: 1, spring: 1.12, summer: 1.25, autumn: 1, foliage: 0.88, late: 0.78, winter: 0.62 };

// 떨어지는 것: 벚꽃잎, 낙엽, 눈, 비
export function fallingOf(season, snowing, raining) {
  if (raining) return 'rain';
  if (snowing) return 'snow';
  if (season === 'blossom') return 'petal';
  if (season === 'foliage' || season === 'late') return 'leaf';
  return null;
}

// 설정에서 고른 계절 (localStorage). 'auto' 면 게임 달력을 따른다. 'snow' 는 눈 오는 겨울날, 'rain' 은 오늘 계절에 비
export const SEASON_KEY = 'uos-online-season';
let cached = null;
export function seasonSetting() {
  if (cached) return cached;
  const q = new URLSearchParams(location.search).get('season');
  if (q && (SEASONS.includes(q) || q === 'snow' || q === 'rain')) return (cached = q);
  try { cached = localStorage.getItem(SEASON_KEY) || 'auto'; } catch { cached = 'auto'; }
  return cached;
}
export function setSeasonSetting(v) {
  cached = v;
  try { localStorage.setItem(SEASON_KEY, v); } catch { /* 저장 못 하면 이번만 */ }
}
export const SETTING_LABEL = (v) => (v === 'auto' ? '자동 (학사 일정)' : v === 'snow' ? '눈 오는 겨울날' : v === 'rain' ? '비 오는 날' : SEASON_LABEL[v]);

// 지금 보여 줄 계절: { season, snowing(눈이 내리는 중), raining(비가 오는 중), cover(쌓인 눈 0~1) }
export function seasonState(day) {
  const set = seasonSetting();
  if (set === 'snow') return { season: 'winter', snowing: true, raining: false, cover: 1 };
  const d = dateOfDay(day);
  if (set === 'rain') return { season: seasonOf(d.month, d.date), snowing: false, raining: true, cover: 0 };
  if (set !== 'auto') return { season: set, snowing: false, raining: false, cover: 0 };
  // 실제 날짜가 겨울(12~2월)인 동안은 게임 속 비 오는 날에 비 대신 눈이 온다 (사용자 2026-12-11 "눈 오게 해줘 겨울이니까.. 지금 비를 눈으로 대체")
  const now = new Date(), realWinter = seasonOf(now.getMonth() + 1, now.getDate()) === 'winter';
  const snowAt = (k) => snowDay(k) || (realWinter && rainDay(k));
  const snowing = snowAt(day);
  return { season: seasonOf(d.month, d.date), snowing, raining: !realWinter && rainDay(day), cover: snowing ? 1 : snowAt(day - 1) ? 0.55 : 0 };
}
