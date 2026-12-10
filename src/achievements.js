// 업적: 저장된 기록(걸은 거리, 도장, 고양이, 이루매 스티커, 분실물, 수업, 학식, 행사 기념품 …)이 기준을 넘으면 열린다.
// 열린 업적마다 경험치 +30. 칭호는 업적이 아니라 레벨로 정한다 (LEVEL_TITLES: HUD 이름 옆과 가방에 보인다)
const met = (s) => Object.values(s.cats || {}).filter((c) => c.met).length;
const stickers = (s) => Object.keys(s.fun?.stickers || {}).length;
export const ACHIEVEMENTS = [
  { id: 'walk1', icon: '👟', name: '캠퍼스 산책러', desc: '캠퍼스를 1km 걷기', ok: (s) => s.stats.walk >= 1000 },
  { id: 'walk42', icon: '🏃', name: '캠퍼스 마라토너', desc: '모두 42.195km 걷기', ok: (s) => s.stats.walk >= 42195 },
  { id: 'bike5', icon: '🚲', name: '따릉이 통학러', desc: '따릉이로 5km 달리기', ok: (s) => s.stats.bike >= 5000 },
  { id: 'stamp6', icon: '🗺️', name: '캠퍼스 탐험가', desc: '명소 도장 6개 모으기', ok: (s) => Object.keys(s.stamps).length >= 6 },
  { id: 'stampAll', icon: '🏅', name: '도장판 완성', desc: '명소 도장 모두 모으기', ok: (s, g) => g.places.filter((p) => p.stamp).every((p) => s.stamps[p.id]) },
  { id: 'peak', icon: '⛰️', name: '배봉산 정복', desc: '배봉산 정상 도장 받기', ok: (s) => !!s.stamps.peak },
  { id: 'cat3', icon: '🐱', name: '고양이 친구', desc: '캠퍼스 고양이 세 마리와 인사하기', ok: (s) => met(s) >= 3 },
  { id: 'catAll', icon: '😻', name: '고양이 박사', desc: '캠퍼스 고양이 모두와 인사하기', ok: (s, g) => met(s) >= g.catCount },
  { id: 'irumae6', icon: '🦅', name: '이루매 단짝', desc: '이루매 스티커 6장 모으기', ok: (s) => stickers(s) >= 6 },
  { id: 'irumae12', icon: '🌟', name: '이루매 도감 완성', desc: '이루매 스티커 12장 모두 모으기', ok: (s) => stickers(s) >= 12 },
  { id: 'kind', icon: '🙏', name: '착한 시립대생', desc: '분실물 10개 돌려주기', ok: (s) => (s.fun?.returned || 0) >= 10 },
  { id: 'class30', icon: '📚', name: '개근상', desc: '수업 30번 듣기', ok: (s) => s.stats.lectures >= 30 },
  { id: 'meal30', icon: '🍚', name: '학식 마니아', desc: '학식 30번 먹기', ok: (s) => s.stats.meals >= 30 },
  { id: 'food5', icon: '🍽️', name: '맛집 탐방러', desc: '동네 맛집 5곳에서 먹어 보기', ok: (s) => Object.keys(s.food || {}).length >= 5 },
  { id: 'foodAll', icon: '📒', name: '시립대 미식가', desc: '맛집 수첩 모두 채우기', ok: (s, g) => Object.keys(s.food || {}).length >= g.places.filter((p) => p.food).length },
  { id: 'lv10', icon: '🎖️', name: '고학번', desc: '레벨 10 되기', ok: (s) => s.lv >= 10 },
  { id: 'scholar', icon: '💰', name: '장학생', desc: '성적 장학금 받기', ok: (s) => s.flags.scholarWeek != null },
  { id: 'club', icon: '🎪', name: '동아리 회원', desc: '동아리 박람회에서 동아리 들기', ok: (s) => !!s.fun?.club },
  { id: 'fest', icon: '🎆', name: '대동제 즐긴 사람', desc: '대동제 손목밴드 받기', ok: (s) => !!s.inv.fest },
  { id: 'blossom', icon: '🌸', name: '벚꽃 엔딩', desc: '벚꽃 주말에 사진 찍기', ok: (s) => !!s.inv.blossom_photo },
  { id: 'grad', icon: '🎓', name: '졸업생', desc: '졸업 학점 다 채우기', ok: (s) => !!s.graduated },
  { id: 'tuition0', icon: '🧾', name: '실질 등록금 0원', desc: '장학금으로 등록금 고지서를 0원으로 (uoslife.js)', ok: (s) => !!s.flags?.tuition0 },
  { id: 'army', icon: '🎖️', name: '돌아온 예비역', desc: '전역하고 복학 신청하기 (story_army.js)', ok: (s) => !!s.army?.applied },
  { id: 'backgate', icon: '🗝️', name: '후문던전 공략자', desc: '미니맵 없이 회기역에서 후문 찾아가기 (uoslife.js)', ok: (s) => !!s.flags?.backgate },
  { id: 'hidden3', icon: '🌲', name: '배봉산 탐험가', desc: '배봉산 숨은 퀘스트 세 곳 찾기', ok: (s) => Object.keys(s.hidden || {}).length >= 3 }, // baebong_hidden.js (사용자 2026-12-10 "산에 퀘스트 숨겨놓기")
];
const XP = 30;

// 새로 열린 업적을 찾아 기록하고 알린다 (game.update 가 2초마다, 행동 뒤에도 부른다)
export function checkAchievements(g) {
  const s = g.s;
  if (!s) return [];
  s.ach ||= {};
  const fresh = ACHIEVEMENTS.filter((a) => !s.ach[a.id] && a.ok(s, g));
  fresh.forEach((a, i) => {
    s.ach[a.id] = g.day + 1;
    setTimeout(() => { g.toast(`🏆 업적: ${a.icon} ${a.name} · 경험치 +${XP}`, 'gold'); g.gainXP(XP); g.refreshHUD(); }, 600 + i * 1500);
  });
  if (fresh.length) g.save();
  return fresh;
}
// 레벨 칭호: 1레벨 초짜부터 5레벨마다 바뀐다 (사용자 2026-12-09 "1레벨에 어울리는 초짜 칭호 … 5레벨 단위로 칭호 바뀌게")
export const LEVEL_TITLES = [[1, '초짜 새내기'], [5, '길치 탈출 새내기'], [10, '학식 단골'], [15, '시립대 적응 완료'], [20, '과방 터줏대감'], [25, '캠퍼스 인싸'],
  [30, '믿음직한 선배'], [35, '전설의 고학번'], [40, '배봉산 신선'], [45, '시립대의 자랑'], [50, '살아 있는 시립대 역사']];
export function currentTitle(s) {
  const lv = s.lv || 1, i = LEVEL_TITLES.reduce((k, [l], j) => (lv >= l ? j : k), 0), next = LEVEL_TITLES[i + 1];
  return { name: LEVEL_TITLES[i][1], desc: `Lv.${LEVEL_TITLES[i][0]} 칭호${next ? ` · Lv.${next[0]}에 「${next[1]}」` : ''}` };
}
// 도장판 아래 업적 모음
export function achievementsHTML(s, esc) {
  const n = ACHIEVEMENTS.filter((a) => s.ach?.[a.id]).length;
  const cells = ACHIEVEMENTS.map((a) => {
    const got = s.ach?.[a.id];
    return got ? `<div class="stamp got ach" title="${esc(a.desc)}"><div class="ico">${a.icon}</div>${esc(a.name)}</div>`
      : `<div class="stamp" title="${esc(a.desc)}"><div class="ico">🔒</div><span class="muted">${esc(a.desc)}</span></div>`;
  }).join('');
  return `<p style="margin-top:16px"><b>업적</b> <span class="muted small">${n}/${ACHIEVEMENTS.length}</span></p><div class="grid">${cells}</div>`;
}
