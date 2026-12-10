// 학사·생활 심화 (docs/구현계획.md 6단계): 가방의 '📱 학교생활' 한 곳에 모은 화면들과 몇몇 장소 행동
//   졸업사정 · 등록금 고지서 · 국가장학금 · UOStory 마일리지 · 복수전공·부전공·전과 · 공강 맛집 추천 · 후문던전
//   장소 행동: 보건소 · 대학일자리플러스센터(교환학생 포함) · 학생라운지 · 생활관 생활(입사·택배·외박·벌점) · 시험기간 야식사업
// 근거는 조사 파일 /workspace/uos-online-research/info/student_info.md 의 절 번호로 적는다. 학교 자료에 없는 값은 '게임 값'이라고 적었다
import * as THREE from 'three';
import { COLLEGES, deptOf, ITEMS } from './content.js';
import { Router } from './route.js';
import { canvasTex } from './set_hall.js';
import { FOOD_SPOTS } from './food_spots.js';
import { examOf, heldOf } from './exam.js';
import { dateOfDay } from './season.js';
import { openRooms } from './story_room.js';
import { openVacation } from './story_end.js';
import { runClinic, runLounge, runITHelp } from './facility.js';
import { clash, gridHTML } from './timetable.js';
import { slotText } from './sugang.js';
import { MEALS, isMeal } from './dining.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
const TERM = 112;
const eul = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '을' : '를'; };
const week = (day) => Math.floor((day % TERM) / 7) + 1;
export const TUITION = 2156000; // 2026 인문사회계열 한 학기 (12-1). 다른 계열 금액은 못 찾아 같은 값을 쓴다
const KOSAF = 1000000; // 국가장학금: 소득분위마다 다름 → 게임 값
const LIFE = { uostory: 100, uostoryWon: 200000 };

// ------------------------------------------------------------ 허브
export function openLife(g) {
  const s = g.s, w = week(g.day), kos = kosafOpen(g);
  g.modal('📱 학교생활', `<p class="muted small">${esc(g.termText())} ${w}주차 · UOStory 마일리지 ${s.uostory || 0}점${s.dorm?.in ? ` · 생활관 벌점 ${s.dorm.pen || 0}점` : ''}</p>`, [
    { label: '🎓 졸업사정', sub: '졸업 요건을 지금 얼마나 채웠나', type: 'audit', onClick: () => openAudit(g) }, // type: 퀘스트 단추 안내 테 (game.js guideClass)
    { label: '🧾 등록금 고지서', sub: '이번 학기 등록금과 장학금', type: 'bill', onClick: () => openBill(g) },
    { label: '💰 국가장학금 신청 (한국장학재단)', type: 'nscholar', sub: kos ? `신청 기간! ${s.kosaf === g.term + 1 ? '신청했어요' : '다음 학기 등록금에서 빠져요'}` : '신청 기간: 매 학기 11~13주차', disabled: !kos || s.kosaf === g.term + 1, onClick: () => { s.kosaf = g.term + 1; g.toast('💰 국가장학금 신청 완료! 다음 학기 고지서에서 빠져요', 'good'); g.emit('action', { type: 'nscholar' }); g.save(); } }, // 행동하면 창을 닫는다 (사용자 2026-12-09 "오케이": 학교생활 창이 행동 뒤에도 열려 있었다)
    { label: '🎓 복수전공 · 부전공 · 전과', type: 'major', sub: s.major2 ? `${s.major2.type}: ${s.major2.dept}` : '조건과 신청 기간 보기', onClick: () => openMajor(g) },
    ...(g.mainQuest()?.id === 'vacation' && !(s.vac?.done?.length > 0) && g.term > 0 ? [{ label: '🏖️ 지난 방학 돌아보기', type: 'vacation', sub: '주 퀘스트 · 방학에 할 일 하나 (계절학기·여행·알바 등)', disabled: g.cineOpen, onClick: () => openVacation(g, { late: true }) }] : []),
    { label: '🏠 자취방 구하기', sub: s.home ? `지금: ${s.home.area} 원룸` : '망우로8길 15 원룸 · 하자 찾기 · 계약 상식', disabled: g.cineOpen, onClick: () => openRooms(g) },
    { label: '📝 출석인정 신청 (이루넷)', sub: '유고결석·공결 · 증빙 서류를 붙여 종강 전까지', onClick: () => openExcuse(g) },
    { label: '🍽️ 공강 맛집 추천', sub: '다음 수업 전에 갔다 오기 좋은 곳 · 맛집 전체 가성비 표', onClick: () => openFood(g) },
    { label: '🗝️ 후문던전', sub: s.flags.backgate ? '공략 완료! 다시 도전할 수 있어요' : '미니맵 없이 회기역에서 후문 찾아가기', disabled: g.cineOpen, onClick: () => startDungeon(g) },
  ]);
}

// ------------------------------------------------------------ 출석인정 신청 (유고결석·공결)
// 서울시립대학교 출석인정에 관한 지침 (학사내규 제40조): 학부생은 이루넷 → 대학행정으로 종강일 전까지 신청, 기한이 지나면 인정 안 됨.
//   사유별 증빙을 붙인다 (예비군훈련 관련 서류, 가족관계증명서, 진단서는 '격리 필요' 문구가 있어야 함, 행사 참석 확인서 등).
//   기말고사 기간에 생긴 사유는 이루넷으로 못 내고 담당 교원에게 직접. 온라인 강좌는 원칙적으로 빠진다.
// 게임: 증빙 = s.proofs [{ day, kind, name }] — 예비군 훈련(story_army.js)·독감 진단서(보건소 문진표에서 열이 펄펄 나요, lifeAction 'clinic')는 인정, 보건소 진료확인서는 '격리 필요' 문구가 없어 반려
const mdOf = (day) => { const d = dateOfDay(day); return `${d.month}월 ${d.date}일`; };
function openExcuse(g) {
  const s = g.s, m = Math.floor(g.minuteOfDay), t0 = Math.floor(g.day / TERM) * TERM;
  const list = s.tt.list.filter((e) => !e.done);
  const fin = examOf(g.day) === 'fin';
  // 그날 이 과목 수업 (예비군은 훈련 시간 07:40~퇴소 사이 수업만)
  const slots = (e, p) => e.days.filter((x) => x.d === p.day % 7 && (p.day < g.day || x.s + x.dur <= m) && (p.kind !== 'drill' || (x.s >= 7 * 60 && x.s + x.dur <= (p.end || 18) * 60)));
  const rows = [];
  for (const p of (s.proofs || []).filter((q) => q.day >= t0 && q.day <= g.day && !q.used))
    for (const e of list) if (!examOf(p.day) && slots(e, p).length && !(e.exc || []).includes(p.day)) rows.push({ p, e, n: slots(e, p).length });
  const html = `<div class="pt-head"><b>이루넷</b><span>대학행정 · 출석인정 신청</span></div>
    <p class="small">질병·예비군·가족 경조사처럼 피할 수 없는 사정으로 빠진 수업은 <b>증빙 서류</b>를 붙여 출석인정을 신청해요. 담당 교수님이 보고 승인해요.</p>
    <p class="muted small">· 신청은 <b>종강일 전</b>까지. 기한이 지나면 인정되지 않아요.<br>· 기말고사 기간에 생긴 일은 이루넷으로 못 내고 교수님께 직접 내요.<br>· 질병은 '격리가 필요하다'는 문구가 있는 진단서여야 해요. 일반 진료확인서로는 안 돼요.<br>· 온라인 강좌는 원칙적으로 대상이 아니에요.</p>
    ${rows.length ? '' : `<p>${list.length ? '이번 학기에 낼 수 있는 증빙이 없어요.' : '이번 학기 수업이 없어요.'}</p>`}`;
  const btns = rows.map(({ p, e, n }) => ({ label: `${mdOf(p.day)} · ${e.name}`, sub: `${p.name} 첨부 · 수업 ${n}회`, keep: true, disabled: fin,
    onClick: () => {
      const miss = heldOf(e, g.day, m) - e.att;
      const ok = p.kind === 'drill' || p.kind === 'flu'; // 진료확인서는 반려, 예비군 서류·'격리 필요' 진단서는 인정
      if (!ok || miss <= 0) {
        if (!ok) p.used = true;
        return g.modal('📝 반려', !ok ? `<p><b>${esc(e.name)}</b> 출석인정이 반려됐어요.</p><p class="muted small">담당 교수님: "일반 진료확인서로는 출석인정이 어려워요. 격리가 필요하다는 진단서가 있어야 해요."</p>`
          : `<p>${mdOf(p.day)} <b>${esc(e.name)}</b>은 이미 출석으로 처리돼 있어요.</p>`, [{ label: '돌아가기', cls: 'primary', onClick: () => openExcuse(g) }]);
      }
      const k = Math.min(n, miss);
      e.att += k; (e.exc ||= []).push(p.day);
      if (list.every((x) => !slots(x, p).length || (x.exc || []).includes(p.day))) p.used = true;
      g.save();
      g.modal('📝 승인', `<p><b>${esc(e.name)}</b> ${mdOf(p.day)} 결석 ${k}회가 <b>공결</b>로 인정됐어요.</p><p class="muted small">출석 ${e.att} / ${heldOf(e, g.day, m)}</p>`, [{ label: '돌아가기', cls: 'primary', onClick: () => openExcuse(g) }]);
    } }));
  if (fin && rows.length) btns.unshift({ label: '기말고사 기간이에요', sub: '이 기간엔 담당 교수님께 직접 내요', disabled: true });
  btns.push({ label: '닫기' });
  g.modal('📝 출석인정 신청', html, btns, { wide: true });
}

// ------------------------------------------------------------ 졸업사정 (11-1 · 11-2 · 11-3 · 2-11) + 우주공강 + 조교 한마디
// 졸업사정 퍼즐 (아이디어 '시간표 짜기 & 졸업사정 퍼즐', 사용자 2026-12-10 "다 채워줘"): 요건마다 얼마나 채웠는지 보여 주고,
//   다음 학기 시간표를 짜서 조교에게 확인받는다 (openPlan)
// 2026학년도 입학생 졸업최저이수학점: 2026 대학요람 「7. 교과과정」 2~3쪽 졸업최저이수학점 기준표, 6쪽 대학별 교양과목 이수 학점표
//   (https://www.uos.ac.kr/kor/html/auos/prospectus/2026.do 의 대학요람 PDF). 졸업요건: https://www.uos.ac.kr/kor/html/uaInfo/graduate/terms/terms.do
//   교양필수는 모든 학과가 의사소통 4 · 영어 4 · 진로개발 2 · AI·SW 6에 학과에 따라 수학 3 또는 6. 자유전공학부만 진로개발 1 · AI·SW 6
//   [교양 최저, 교양필수 수학, 전공필수, 전공선택(심화전공), 교양선택 영역 [[이름, 영역(courses.json 교양 영역), 학점]…]]
//   학과 안에서 전공이 갈리는 곳은 하나를 골랐다: 음악학과 성악·피아노·관현악, 디자인학과 시각디자인, 첨단융합학부 첨단인공지능 (GRAD_NOTE)
const CSO = ['창의·소통', ['창의', '소통'], 3], HSS = ['인문사회', ['인문사회'], 3], NSE = ['자연공학', ['자연공학'], 3];
const BASE = (n) => ['학문기초', ['학문기초'], n], ENGR = (n) => ['공학소양', ['공학소양'], n];
const HUM = [CSO, NSE], NAT = [CSO, HSS], ENG = [ENGR(8), BASE(12)], AIS = [HSS, NSE, ENGR(2), BASE(8)], ART = [CSO, ['인문사회 또는 자연공학', ['인문사회', '자연공학'], 3]];
const GRAD26 = {
  행정학과: [35, 0, 0, 60, HUM], 국제관계학과: [35, 0, 12, 48, HUM], 경제학부: [35, 0, 12, 48, HUM], 사회복지학과: [35, 0, 0, 60, HUM], 세무학과: [35, 0, 12, 48, HUM],
  경영학부: [35, 0, 30, 30, HUM],
  전자전기컴퓨터공학부: [38, 6, 21, 51, AIS], 화학공학과: [42, 6, 18, 54, ENG], 기계정보공학과: [42, 6, 18, 54, ENG], 신소재공학과: [42, 6, 15, 57, ENG], 토목공학과: [42, 6, 18, 54, ENG],
  영어영문학과: [35, 0, 6, 54, HUM], 국어국문학과: [35, 0, 6, 54, [...HUM, BASE(2)]], 국사학과: [35, 0, 12, 48, [...HUM, BASE(2)]], 철학과: [35, 0, 15, 45, [...HUM, BASE(2)]], 중국어문화학과: [35, 0, 0, 60, HUM],
  수학과: [35, 6, 15, 51, [...NAT, BASE(4)]], 통계학과: [35, 6, 15, 51, [...NAT, BASE(4)]], 물리학과: [40, 6, 26, 40, [...NAT, BASE(12)]],
  생명과학과: [41, 3, 11, 55, [...NAT, BASE(16)]], 환경원예학과: [38, 0, 9, 57, [...NAT, BASE(16)]], 융합응용화학과: [44, 6, 24, 42, [...NAT, BASE(16)]],
  '건축학부(건축공학)': [42, 6, 24, 48, ENG], '건축학부(건축학)': [35, 3, 89, 0, [HSS]], 도시공학과: [35, 6, 15, 57, [['창의·소통 또는 인문사회', ['창의', '소통', '인문사회'], 3]]],
  교통공학과: [41, 6, 24, 48, [...NAT, ['자연공학·공학소양', ['자연공학', '공학소양'], 5], BASE(8)]], 조경학과: [35, 3, 16, 50, [...NAT, BASE(3)]],
  도시행정학과: [35, 0, 9, 51, HUM], 도시사회학과: [35, 0, 12, 48, HUM], 공간정보공학과: [35, 3, 27, 45, [...NAT, NSE]], 환경공학부: [42, 6, 15, 57, ENG],
  음악학과: [35, 0, 52, 8, ART], 디자인학과: [35, 0, 28, 32, ART], 조각학과: [35, 0, 37, 23, ART], 스포츠과학과: [35, 0, 24, 36, ART],
  자유전공학부: [7, 0, 3, 0, []],
  컴퓨터과학부: [38, 6, 21, 51, [ENGR(8), BASE(8)]], 인공지능학과: [38, 6, 15, 57, AIS], 첨단융합학부: [38, 6, 16, 56, AIS],
};
const GRAD_NOTE = {
  음악학과: '성악·피아노·관현악 기준이에요. 작곡은 전공필수 56 · 전공선택 4학점이에요.',
  디자인학과: '시각디자인 기준이에요. 산업디자인은 전공필수 44 · 전공선택 28학점이에요.',
  첨단융합학부: '첨단인공지능 기준이에요. 융합바이오헬스(전공필수 13)와 지능형반도체(28)는 달라요.',
  자유전공학부: '2학년부터는 진학할 학과의 기준을 따라요. 게임에선 자유전공학부 기준만 봐요.',
};
// 2026 공학교육인증 학부·과 (요람 「7. 교과과정」 7쪽): 공학인증 요건과 일반 졸업요건을 모두 채워야 한다 (졸업요건 안내)
const ABEEK = /화학공학|기계정보|신소재|토목|건축공학|환경공학|컴퓨터과학/;

// 졸업 요건 진행. now: 이번 학기 듣는 과목도 다 이수한다고 치고 센다 (다음 학기 시간표 짜기)
//   교양은 과목번호로 courses.json 교양 영역을 찾고, 전공은 내 학과 교과과정에 있는 과목만 센다 (타과 전공은 일반선택이라 빠진다)
//   게임 과목 자료에 전공필수가 요람 기준보다 적게 담긴 학과(인공지능 12/15, 융합응용화학 21/24, 조경 12/16)는 다 들어도 못 채우니
//   전공필수 기준을 자료에 있는 만큼으로 낮추고 모자란 만큼을 전공선택 기준에 더한다 (전공 합계 기준은 그대로)
function gradReq(g, now = false) {
  const s = g.s, C = g.catalog, [D, math, cp, dp, sel] = GRAD26[s.dept] || [35, 0, 0, 60, HUM];
  const courses = C.dept(s.dept)?.courses || [], mine = new Map(courses.map((c) => [c[0], c[5]]));
  const area = new Map((C.data.general || []).map((r) => [r[0], r[3]]));
  const a = {};
  let gen = 0, jp = 0, js = 0;
  for (const h of [...s.tt.hist.filter((x) => !x.re && x.grade !== 'F'), ...(now ? s.tt.list.filter((e) => !e.done && !e.re) : [])]) {
    const ar = area.get(h.code), k = mine.get(h.code);
    if (ar) { gen += h.cr; a[ar] = (a[ar] || 0) + h.cr; } else if (k === '전필') jp += h.cr; else if (k === '전선') js += h.cr;
  }
  const have = (areas) => areas.reduce((t, x) => t + (a[x] || 0), 0);
  const req = (s.dept === '자유전공학부' ? [['진로개발', 1], ['AI·SW', 6]] : [['의사소통', 4], ['영어', 4], ['진로개발', 2], ['AI·SW', 6], ...(math ? [['수학', math]] : [])])
    .map(([name, n]) => ({ name, areas: [name], need: n, have: have([name]) }));
  const opt = sel.map(([name, areas, n]) => ({ name, areas, need: n, have: have(areas) }));
  const jpNeed = Math.min(cp, courses.filter((c) => c[5] === '전필').reduce((t, c) => t + c[2], 0));
  return { D, gen, req, opt, jp, jpNeed, js: js + Math.max(0, jp - jpNeed), jsNeed: cp + dp - jpNeed }; // 전공필수를 기준보다 더 들으면 남는 학점은 전공선택으로 (심화전공 = 필수 + 선택)
}
const lack = (p) => Math.max(0, p.need - p.have);
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
// 우주공강: 같은 날 수업 사이 3시간 넘게 빈 곳
function spaceGaps(list) {
  const gaps = [];
  for (let d = 0; d < 5; d++) {
    const xs = list.flatMap((e) => e.days.filter((x) => x.d === d).map((x) => [x.s, x.s + x.dur])).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < xs.length; i++) if (xs[i][0] - xs[i - 1][1] >= 180) gaps.push(`${'월화수목금'[d]} ${Math.floor(xs[i - 1][1] / 60)}시~${Math.floor(xs[i][0] / 60)}시`);
  }
  return gaps;
}

export function openAudit(g) {
  g.emit('action', { type: 'audit' }); // 주 퀘스트 '2학기 준비'
  const s = g.s, C = g.catalog, R = gradReq(g);
  const total = s.credits, need = C.gradCredits(s);
  const genCap = ['biz', 'hum'].includes(s.college) ? 51 : 48;
  const gpa = s.gc ? s.gp / s.gc : 0;
  const terms = new Set(s.tt.hist.filter((h) => !h.season).map((h) => h.term)).size + (s.tt.list.length && !s.tt.list.every((e) => e.done) ? 1 : 0);
  const eng = s.cert?.eng, vol = s.cert?.vol || 0;
  // 졸업자격(외국어) 인증기준표 2026 (https://www.uos.ac.kr/files/kor/graduation/졸업자격(외국어) 인증기준표 2026.pdf)
  //   [표1] TOEIC: 영어영문학과 800 · 사회계열 750 (행정·국제관계·경영·경제·도시행정·사회복지·도시사회·세무) · 인문계열 700 · 자연·공학계열 650
  //   [표2] 인문대학 2010학년도 이후 신입생: 영어영문 800, 인문계열 750에 추가 인증(영어 말하기·쓰기 또는 제2외국어) 하나 더.
  //         추가 인증 없이 영어 시험 하나로만 하려면 영어영문 TOEIC 900, 인문계열 850. 게임엔 TOEIC만 있어 이 값을 쓴다
  //   예체능계열은 외국어 인증 면제 (졸업요건 안내). 컴퓨터과학부·인공지능학과는 표에 없어 자연·공학(650), 자유전공학부는 게임 값 700
  const dn = deptOf(s).name, hum = s.college === 'hum', base = /영어영문/.test(dn) ? 800 : 750;
  const engNeed = s.college === 'art' ? 0 : hum ? base + 100 : s.college === 'urb' ? (/행정|사회/.test(dn) ? 750 : 650) : { nat: 650, eng: 650, ai: 650, soc: 750, biz: 750 }[s.college] || 700;
  const engTxt = !engNeed ? '예체능계열은 면제' : hum ? `TOEIC ${base} + 추가 인증, 또는 TOEIC만 ${engNeed}` : `TOEIC ${engNeed} (계열 기준)`;
  const row = (k, have, needTxt, ok) => `<tr><th>${k}</th><td>${have}</td><td class="muted small">${needTxt}</td><td>${ok == null ? '·' : ok ? '✅' : '⬜'}</td></tr>`;
  const part = (ps) => ps.map((p) => `${p.name} ${Math.min(p.have, p.need)}/${p.need}`).join(' · ');
  const sum = (ps) => ps.reduce((t, p) => t + p.need, 0), full = (ps) => ps.every((p) => p.have >= p.need);
  const rows = [
    row('졸업 학점', `${total}학점`, `${need}학점`, total >= need),
    row('교양', `${R.gen}학점${R.gen > genCap ? ` (${genCap}까지만 인정)` : ''}`, `${R.D}학점 이상 (${genCap}학점까지 인정)`, R.gen >= R.D),
    row('교양필수', part(R.req), `${sum(R.req)}학점`, full(R.req)),
    R.opt.length ? row('교양선택 영역', part(R.opt), `${sum(R.opt)}학점`, full(R.opt)) : '',
    R.jpNeed ? row('전공필수', `${R.jp}학점`, `${R.jpNeed}학점`, R.jp >= R.jpNeed) : '',
    R.jsNeed ? row('전공선택', `${R.js}학점`, `${R.jsNeed}학점`, R.js >= R.jsNeed) : '',
    row('전체 평점', gpa.toFixed(2), '2.00 이상', gpa >= 2),
    row('등록 학기', `${terms}학기`, '8학기 이상', terms >= 8),
    row('외국어 인증', !engNeed ? '면제' : eng ? `TOEIC ${eng}` : '아직', engTxt, !engNeed || eng >= engNeed),
    row('사회봉사', `${vol}시간`, '30시간', vol >= 30),
  ];
  if (s.major2?.type === '복수전공') rows.push(row('복수전공', s.major2.dept, '두 학과 졸업요건·인증 모두', null));
  if (s.major2?.type === '부전공') rows.push(row('부전공', s.major2.dept, '그 학과 전공 21학점', null));
  const gaps = spaceGaps(s.tt.list.filter((e) => !e.done));
  const now = s.tt.list.filter((e) => !e.done).reduce((t, e) => t + e.cr, 0);
  const missReq = R.req.filter(lack), missOpt = R.opt.filter(lack);
  const tip = missReq.length && terms <= 2 ? `1학년 땐 교양필수부터 챙기세요. ${missReq.map((p) => p.name).join(', ')} 영역이 남았어요.`
    : R.jp < R.jpNeed ? `전공필수가 ${R.jpNeed - R.jp}학점 남았어요. 전필은 열리는 학기가 정해져 있으니 놓치지 마세요.`
    : missReq.length ? `교양필수 ${missReq.map((p) => p.name).join(', ')} 영역이 남았어요. 졸업 전에 꼭 들어야 해요.`
    : missOpt.length ? `교양선택 ${missOpt[0].name} 영역이 ${lack(missOpt[0])}학점 비어 있어요.`
    : engNeed && !(eng >= engNeed) ? '영어 인증은 2년 안의 정기시험 성적만 돼요. 영어로 하는 강의 9학점(과목마다 B0 이상)으로 대신할 수도 있어요.'
    : vol < 30 ? '사회봉사 30시간도 졸업 요건이에요. 방학에 몰아서 채우는 사람이 많아요.'
    : R.gen > genCap ? `교양은 ${genCap}학점 넘게 들으면 졸업학점에 안 들어가요. 이제 전공 위주로!` : '좋아요. 이대로 쭉 가면 돼요.';
  g.modal('🎓 졸업사정', `<table class="pt-tab"><tr><th>요건</th><th>지금</th><th>기준</th><th></th></tr>${rows.join('')}</table>
    ${now ? `<p class="muted small">지금 듣는 ${now}학점은 성적이 나오면 더해져요.</p>` : ''}
    ${gaps.length ? `<p>🌌 우주공강: ${gaps.map(esc).join(', ')}</p>` : ''}
    <p class="small"><b>학과 조교</b> ${esc(tip)}</p>
    <p class="muted small">기준: 2026학년도 입학생 대학요람의 ${esc(s.dept)} 졸업최저이수학점. ${esc(GRAD_NOTE[s.dept] || '')}${ABEEK.test(s.dept) ? ' 공학교육인증 학과라 공학인증 요건도 함께 채워야 해요.' : ''}<br>졸업 = 8학기 등록 · 교양·전공 최저학점 · 평점 2.00 · 졸업자격인증(외국어 + 사회봉사 30시간).</p>`, [
    { label: '🧩 다음 학기 시간표 짜기', sub: '모자란 요건 채우기 · 조교 확인', disabled: !C.ok, onClick: () => openPlan(g) },
    { label: '📝 TOEIC 보기 (응시료 52,500원)', sub: !engNeed ? '예체능계열은 외국어 인증 면제' : eng ? `지금 ${eng}점 · 다시 보기` : '외국어 인증용', disabled: s.money < 52500, onClick: () => { s.money -= 52500; s.cert = { ...(s.cert || {}), eng: Math.max(eng || 0, 600 + Math.round(Math.random() * 8) * 25 + Math.min(100, (s.xp || 0) / 50)) }; g.toast(`📝 TOEIC ${s.cert.eng}점`, 'good'); g.save(); } },
    { label: '🤝 사회봉사 하루 (5시간)', sub: `지금 ${vol}시간`, disabled: g.cineOpen, onClick: () => { g.advance(5 * 60); s.cert = { ...(s.cert || {}), vol: vol + 5 }; s.uostory = (s.uostory || 0) + 5; g.toast('🤝 사회봉사 5시간 · UOStory +5', 'good'); g.save(); } },
    { label: '닫기', cls: 'primary next' },
  ], { wide: true });
}

// ------------------------------------------------------------ 졸업사정 퍼즐: 다음 학기 시간표 짜기
// 모자란 요건을 채우는 과목(교양필수 둘 · 교양선택 영역 하나 · 전공필수 · 전공선택, 학점 한도 안에서 서로 안 겹치게)에 같은 과목 다른 분반,
//   타과 전공(일반선택), 요건 밖 교양을 섞어 후보로 내고, 고른 시간표를 조교가 본다: 학점 초과 → 같은 과목 두 분반 → 시간 겹침 → 빈 요건 → 우주공강.
//   과목·요일·시각은 수강신청과 같은 자료(g.catalog.offer)이고, 시간 표기는 수강신청 화면(sugang.js slotText)과 같다. 진짜 수강신청은 아니다 (PC방에서)
function makePlan(g) {
  const s = g.s, C = g.catalog, R = gradReq(g, true), year = C.yearOf(s);
  const T = s.tt.list.length ? g.term + 1 : g.term, off = C.offer(s, T), max = C.limit(s).max;
  const taken = new Set([...g.passedCodes(), ...s.tt.list.map((e) => e.code)]);
  const pool = [...off.general, ...off.major.filter((c) => c.yr <= year + 1)].filter((c) => !taken.has(c.code));
  // 교양필수 과목 고르기: 의사소통은 외국인 학생용 글쓰기 빼고, AI·SW는 계열에 맞는 쪽 (game.js autoFill 과 같은 나눔), 수학은 학과 전용 과목 먼저
  const humT = ['soc', 'biz', 'hum', 'art', 'lib'].includes(s.college) || /도시행정|도시사회/.test(s.dept);
  const mathRe = { '건축학부(건축학)': /건축학/, 생명과학과: /생명과학/, 조경학과: /조경/ }[s.dept] || /대학수학/;
  const prefer = { 의사소통: (c) => !/외국인/.test(c.name), 'AI·SW': (c) => c.name.startsWith(humT ? '인문사회' : '자연공학'), 수학: (c) => mathRe.test(c.name) };
  const units = [
    ...R.req.filter(lack).slice(0, 2).map((p) => ({ name: `교양필수 ${p.name}`, n: lack(p), ok: (c) => c.cat === 'general' && c.area === p.name && (prefer[p.name]?.(c) ?? true) })),
    ...R.opt.filter(lack).slice(0, 1).map((p) => ({ name: `교양선택 ${p.name}`, n: lack(p), ok: (c) => c.cat === 'general' && p.areas.includes(c.area) })),
    ...(R.jp < R.jpNeed ? [{ name: '전공필수', n: R.jpNeed - R.jp, ok: (c) => c.cat === 'major' && c.kind === '전필' }] : []),
    ...(R.js < R.jsNeed ? [{ name: '전공선택', n: R.jsNeed - R.js, ok: (c) => c.cat === 'major' && c.kind === '전선' }] : []),
  ];
  const cands = [], cr = () => cands.reduce((t, c) => t + c.cr, 0);
  const fits = (x) => cr() + x.cr <= max && !cands.some((y) => y.code === x.code || clash(x, y));
  const got = units.filter((u) => { const c = pool.find((x) => u.ok(x) && fits(x)); if (c) cands.push(c); return !!c; });
  const need = [...cands], reqAreas = new Set([...R.req, ...R.opt].flatMap((p) => p.areas));
  const tempt = (list) => list.find((x) => need.some((c) => clash(c, x))) || list[0]; // 되도록 채울 과목과 시간이 겹치는 것
  const more = [
    pool.find((x) => need.some((c) => c.code === x.code && c.key !== x.key)), // 같은 과목 다른 분반 (교양필수는 분반이 둘)
    tempt(off.other.filter((x) => !taken.has(x.code))),
    tempt(pool.filter((x) => x.cat === 'general' && x.kind !== '교필' && !reqAreas.has(x.area) && !need.some((c) => c.code === x.code))), // 다른 학과용 교양필수(건축학을위한수학 등)는 빼고
  ];
  for (const x of more) if (x) cands.push(x);
  for (const x of pool) if (cands.length < 6 && x.cat === 'major' && !cands.some((y) => y.code === x.code)) cands.push(x); // 후보가 적으면 전공 과목으로 채운다
  const ord = (c) => (c.cat === 'general' ? (c.kind === '교필' ? 0 : 1) : c.cat === 'major' ? (c.kind === '전필' ? 2 : 3) : 4);
  cands.sort((a, b) => ord(a) - ord(b) || a.name.localeCompare(b.name) || a.sec - b.sec);
  return { T, max, units: got, cands, pick: new Set(), line: got.length ? '모자란 요건부터 채워 봐요. 다 고르면 저한테 보여 주세요.' : units.length ? '이번 학기엔 모자란 요건을 채울 과목이 안 열려요. 듣고 싶은 과목으로 골라 봐요.' : '남은 요건은 없어요. 듣고 싶은 과목으로 학점만 채우면 돼요.' };
}
function openPlan(g, P = makePlan(g)) {
  const s = g.s, list = P.cands.filter((c) => P.pick.has(c.key)), sum = list.reduce((t, c) => t + c.cr, 0);
  const tag = (c) => (c.cat === 'general' ? `${c.kind} ${c.area}` : c.cat === 'major' ? `${c.kind} ${c.yr}학년` : `타과 ${c.dept} ${c.kind}`);
  const two = (c) => P.cands.some((x) => x.code === c.code && x !== c);
  const redraw = (fn) => () => { const box = document.querySelector('#modal .modal-box'), top = box?.scrollTop || 0; fn(); openPlan(g, P); if (box) box.scrollTop = top; };
  const check = () => {
    const dup = list.find((c, i) => list.findIndex((x) => x.code === c.code) !== i);
    const pair = list.flatMap((a, i) => list.slice(i + 1).filter((b) => clash(a, b)).map((b) => [a, b]))[0];
    const miss = P.units.filter((u) => !list.some(u.ok)), gaps = spaceGaps(list), other = list.find((c) => c.cat === 'other');
    const ok = list.length && sum <= P.max && !dup && !pair && !miss.length;
    P.line = !list.length ? '아직 아무것도 안 골랐어요. 위에 적힌 채울 요건부터 골라 봐요.'
      : sum > P.max ? `${sum}학점이에요. 한 학기에 ${P.max}학점까지만 들을 수 있어요. 급하지 않은 과목을 빼 봐요.`
      : dup ? `${dup.name}${eul(dup.name)} 두 분반 다 골랐어요. 분반은 하나만 들어요.`
      : pair ? `${josa(pair[0].name, '과', '와')} ${pair[1].name} 시간이 겹쳐요. 둘 중 하나는 빼야 해요.`
      : miss.length ? `${josa(miss[0].name, '이', '가')} 아직 비어요. 후보 중에 채울 과목이 있어요.`
      : (gaps.length ? `요건은 다 채웠어요. 다만 ${gaps[0]}에 우주공강이 생겨요. 피할 수 있으면 피하는 게 좋아요.` : '완벽해요! 요건도 채우고 우주공강도 없어요. 이대로 수강신청하면 돼요.')
        + (other ? ` 참고로 ${josa(other.name, '은', '는')} 타과 전공이라 일반선택으로 들어가요.` : '');
    if (ok && s.flags.plan !== P.T) { // 다음 학기마다 한 번 (우주공강이 없으면 더)
      const xp = gaps.length ? 10 : 20;
      s.flags.plan = P.T; g.gainXP(xp); g.toast(`🧩 조교 확인 완료! 경험치 +${xp}`, 'good'); g.save();
    }
  };
  g.modal(`🧩 ${g.termText(P.T)} 시간표 짜기`, `<p class="muted small">연습이에요. 진짜 수강신청은 PC방에서 해요. 과목과 시간은 수강신청 자료 그대로예요.</p>
    <p class="small">${P.units.length ? `채울 요건: ${P.units.map((u) => `<b>${esc(u.name)}</b> ${u.n}학점`).join(' · ')}` : '채울 요건: 없음'}</p>
    <div class="tt-top"><div><b class="${sum > P.max ? 'bad' : ''}">${sum}</b> / ${P.max}학점</div><div class="muted small">${esc(g.catalog.limit(s).why)}</div></div>
    ${list.length ? `<div class="plan-grid">${gridHTML(list)}</div>` : ''}
    <p class="small"><b>학과 조교</b> ${esc(P.line)}</p>`, [
    ...P.cands.map((c) => ({ label: `${P.pick.has(c.key) ? '✅' : '⬜'} ${c.name}${two(c) ? ` (${c.sec}분반)` : ''}`, sub: `${c.cr}학점 · ${tag(c)} · ${slotText(c)}`, keep: true,
      onClick: redraw(() => { if (!P.pick.delete(c.key)) P.pick.add(c.key); }) })),
    { label: '🙋 조교에게 보여 주기', cls: 'primary next', keep: true, onClick: redraw(check) },
    { label: '돌아가기', sub: '졸업사정', onClick: () => openAudit(g) },
  ], { wide: true });
}

// ------------------------------------------------------------ 등록금 고지서 (12-1 · 12-5 · 12-6) + UOStory 마일리지 (15-3)
export function scholarOf(g) {
  const s = g.s, prev = s.tt.prev;
  // 교내장학은 한 학기에 하나 (12-5). 성적장학 금액은 장학규정 [별표 2]: Ⅰ종 수업료 전액, Ⅱ종 반액 (http://rule.uos.ac.kr/lmxsrv/law/lawFullContent.srv?SEQ=55).
  //   선발은 직전 학기 평점 3.5 이상 가운데 성적순이라, 4.0↑ Ⅰ종·3.5↑ Ⅱ종으로 가르는 경계만 게임 값
  const warn = prev && (prev.gpa < 1.75 || prev.f >= 3);
  const list = [];
  if (prev && !warn && prev.cr >= 12) { if (prev.gpa >= 4.0) list.push(['학업우수장학 Ⅰ종 (수업료 전액)', TUITION]); else if (prev.gpa >= 3.5) list.push(['학업우수장학 Ⅱ종 (수업료 반액)', TUITION / 2]); }
  if (!warn && (s.uostory || 0) >= LIFE.uostory) list.push(['UOStory 비교과 장학 (게임 값)', LIFE.uostoryWon]);
  const inner = list.sort((a, b) => b[1] - a[1])[0];
  const out = inner ? [inner] : [];
  if (s.kosaf === g.term) out.push(['국가장학금 (한국장학재단, 게임 값)', KOSAF]);
  return { out, warn };
}
// 학업장려금 = 서울장학Ⅰ (아이디어 '성적 우수 장학금·학업장려금 조건 맞춰 실질 등록금 0원', 사용자 2026-12-10 "다 채워줘")
//   서울특별시 장학금 지급조례 제3조②·제5조 (2026 대학요람 「5. 학생생활」 7쪽), 서울시립대학교 장학규정 [별표 1] 학부신입생 장학금
//   (http://rule.uos.ac.kr/lmxsrv/law/lawFullContent.srv?SEQ=55): 신입생 중 서울 소재 고등학교 졸업자(서울 주소 검정고시 합격자 포함)로
//   국가장학금 지원구간 기준 중위소득 150% 이하. 수업료 감면이 아니라 '수업료를 제외한 학업 수행 비용의 일정 부분'을 일정액으로 준다.
//   금액은 시장이 예산 범위에서 정하고(조례 제5조③) 규정·공고엔 금액이 없다. 신청 없이 뽑되 소득구간 판정에 국가장학금 신청이 필수
//   (2026학년도 2학기 학부 교내장학 신청 공고 제2026-259호). 주인공은 평택에서 고등학교를 나와(story_home.js 모교) 대상이 아니라
//   고지서에서 빼지 않고 조건만 보여 준다
const STUDY_AID = `<p class="small"><b>🎒 학업장려금 (서울장학Ⅰ)</b> 서울시가 신입생에게 주는 장학금이에요. 등록금을 깎아 주지 않고, 수업료 말고 공부하는 데 드는 비용 일부를 따로 줘요.</p>
    <p class="muted small">· 대상: 서울에 있는 고등학교를 나온 신입생 가운데 소득이 중위소득 150% 이하(국가장학금 소득구간)인 학생<br>· 따로 신청하지 않고 학교가 뽑아요. 소득구간을 봐야 해서 국가장학금은 꼭 신청해요.<br>· 금액은 서울시가 예산 안에서 정해요. 학교 규정엔 금액이 안 나와요.<br>· 나는 평택에서 고등학교를 나와 대상이 아니에요.</p>`;
export function openBill(g) {
  g.emit('action', { type: 'bill' }); // 주 퀘스트 '장학금·등록금 챙기기'
  const s = g.s, { out, warn } = scholarOf(g);
  const sum = out.reduce((a, [, v]) => a + v, 0), pay = Math.max(0, TUITION - sum);
  if (pay === 0 && !s.flags.tuition0) { s.flags.tuition0 = true; g.toast('🏆 실질 등록금 0원!', 'gold'); }
  g.modal('🧾 등록금 고지서', `<div class="pt-head"><b>UOS 포털</b><span>등록 · 등록금 고지서</span></div>
    <p class="muted small">${esc(g.termText())} · ${esc(s.dept)} · ${esc(s.name)}</p>
    <table class="pt-tab"><tr><th>등록금 (인문사회계열 기준)</th><td>${won(TUITION)}</td></tr>
    ${out.map(([k, v]) => `<tr><th>− ${esc(k)}</th><td>${won(v)}</td></tr>`).join('')}
    <tr><th><b>실제 낼 돈</b></th><td><b>${won(pay)}</b></td></tr></table>
    ${warn ? '<p class="pt-warn">지난 학기 학사경고라 교내장학을 받을 수 없어요.</p>' : ''}
    ${STUDY_AID}
    <p class="small">💡 우리 학교는 2012년부터 서울시 지원으로 <b>반값등록금</b>이에요. 그래서 고지서 금액부터 다른 대학의 절반쯤이에요.</p>
    <p class="muted small">· 교내장학은 한 학기에 하나만, 고지서에서 미리 빠져요. 성적장학은 신청 없이 뽑혀요.<br>· 국가장학금은 한국장학재단에 따로 신청해야 해요. 안 하면 교내 경제지원장학에서도 빠져요.<br>· 납부는 우리은행 가상계좌나 카드 (신입생은 카드 안 됨). 재학생은 4번 나눠 낼 수 있어요.<br>· 게임에선 등록금이 가진 돈에서 빠지지 않아요.</p>`, [{ label: '확인', cls: 'primary next' }], { wide: true });
}
// 주 퀘스트 '장학금·등록금 챙기기' 차례면 기간과 상관없이 신청 연습을 할 수 있다 (주 퀘스트는 놓침 없이)
const kosafOpen = (g) => { const w = week(g.day); return (w >= 11 && w <= 13) || g.mainQuest()?.id === 'money'; };

// ------------------------------------------------------------ 복수전공·부전공·전과 (8-1 · 8-2 · 8-3)
function openMajor(g) {
  g.emit('action', { type: 'major' }); // 주 퀘스트 '2학기 준비'
  const s = g.s, gpa = s.gc ? s.gp / s.gc : 0, terms = new Set(s.tt.hist.filter((h) => !h.season).map((h) => h.term)).size;
  const w = week(g.day), fall = g.term % 2 === 1;
  const win = { 복수전공: w >= 10 && w <= 11, 부전공: (fall ? w >= 12 && w <= 13 : w >= 13 && w <= 14), 전과: fall && w >= 11 && w <= 12 };
  const C = g.catalog, need = C.gradCredits(s), yr = Math.max(1, Math.min(4, terms / 2 + 1));
  const why = {
    복수전공: terms < 1 ? '1학기 이상 다녀야 해요' : !win.복수전공 ? '신청 기간: 매 학기 10~11주차 (5월 중순 · 11월 초)' : s.major2 ? '이미 신청했어요' : '',
    부전공: terms < 1 ? '1학기 이상 다녀야 해요' : !win.부전공 ? '신청 기간: 복수전공보다 조금 늦게 (6월 초 · 11월 말)' : s.major2 ? '이미 신청했어요' : '',
    전과: !win.전과 ? '신청 기간: 2학기 11~12주차 (11월 중순)' : terms < 1 ? '1학년 2학기 말부터' : gpa < 2.5 ? `평점 2.50 이상 (지금 ${gpa.toFixed(2)})` : s.credits < need * ((yr - 1) / 4) ? '졸업학점 × 학년/4 이상' : s.major2?.type === '전과' ? '이미 신청했어요' : '',
  };
  g.modal('🎓 복수전공 · 부전공 · 전과', `<table class="pt-tab">
    <tr><th>복수전공</th><td class="small">2학년부터 하나만. 두 학과 졸업요건·졸업자격인증을 모두 채워야 해요. 건축학(5년제)·음악·조각·디자인은 안 받아요.</td></tr>
    <tr><th>부전공</th><td class="small">그 학과 전공 21학점. 복수전공과 같이는 안 돼요. 포기하면 일반선택으로 인정될 수 있어요.</td></tr>
    <tr><th>전과</th><td class="small">1학년 2학기 말~2학년 말. 교양필수·전공필수 이수, 졸업학점 × 학년/4, 평점 2.50 이상. 입학정원 20% 안에서 뽑아요.</td></tr>
    <tr><th>모듈형</th><td class="small">가볍게: 마이크로디그리 12학점, 나노디그리 6학점.</td></tr></table>
    <p class="muted small">지금 평점 ${gpa.toFixed(2)} · ${s.credits}학점 · ${terms}학기 이수</p>`,
  ['복수전공', '부전공', '전과'].map((t) => ({ label: `${t} 신청`, sub: why[t] || '학업계획서를 써요', disabled: !!why[t], onClick: () => pickDept(g, t) })).concat([{ label: '닫기' }]), { wide: true });
}
function pickDept(g, type) {
  const s = g.s, mine = deptOf(s).name, no = /건축학|음악|조각|디자인/;
  const all = COLLEGES.flatMap((c) => c.depts.map((d) => d.name)).filter((n) => n !== mine && !(type === '복수전공' && no.test(n)));
  const show = all.sort(() => Math.random() - 0.5).slice(0, 6);
  g.modal(`🎓 ${type}: 어느 학과?`, '<p class="muted small">관심 있는 학과를 골라요</p>', show.map((d) => ({ label: d, onClick: () => writePlan(g, type, d) })).concat([{ label: '돌아가기', onClick: () => openMajor(g) }]));
}
function writePlan(g, type, dept) {
  const s = g.s, gpa = s.gc ? s.gp / s.gc : 0;
  const Q = [
    ['지원 동기', [[`${dept} 수업을 교양으로 들어 보고, 내 전공과 이어서 더 깊게 공부하고 싶어졌습니다.`, 1], ['그냥 취업이 잘 될 것 같아서요.', 0]]],
    ['학업 계획', [['2학년엔 전공기초, 3학년엔 전공심화를 듣고 졸업 프로젝트로 두 전공을 잇겠습니다.', 1], ['들을 수 있는 대로 들어 보겠습니다.', 0]]],
    ['마무리', [['계획대로 학점과 졸업요건을 모두 채우겠습니다.', 1], ['잘 부탁드립니다!', 0]]],
  ];
  const got = [];
  const step = () => {
    if (got.length === Q.length) return done();
    const [head, opts] = Q[got.length];
    g.modal(`📝 학업계획서 · ${head} (${got.length + 1}/3)`, `<div class="mail"><div class="mail-to">${type} 신청 · ${esc(dept)}</div>${got.map((x) => `<p>${esc(x[0])}</p>`).join('') || '<p class="muted small">문장을 골라 계획서를 써요</p>'}</div>`,
      [...opts].sort(() => Math.random() - 0.5).map((o) => ({ label: o[0], keep: true, onClick: () => { got.push(o); step(); } })), { noClose: true });
  };
  const done = () => {
    const good = got.reduce((a, x) => a + x[1], 0);
    // 선발: 학교 자료엔 학과·단과대 전형으로만 나와 기준 점수는 게임 값 (복수전공 평점 3.0, 전과 2.5 + 계획서)
    const pass = type === '부전공' ? true : type === '전과' ? gpa >= 2.5 && good >= 2 : gpa >= 3.0 && good >= 2;
    if (pass) s.major2 = { type, dept, term: g.term };
    g.modal(pass ? '🎉 합격' : '😢 이번엔 아쉽게', `<p>${esc(dept)} ${type} ${pass ? '신청이 받아들여졌어요.' : '선발되지 못했어요.'}</p>${pass ? `<p class="muted small">${type === '전과' ? '다음 학기부터 새 학과 소속이에요 (게임에선 졸업사정에만 적어 둬요).' : '졸업사정 표에 요건이 더해졌어요.'}</p>` : `<p class="muted small">${gpa < (type === '전과' ? 2.5 : 3.0) ? '평점을 올려 다음 기간에 다시 도전해요.' : '학업계획서를 더 구체적으로 써 봐요.'}</p>`}`, [{ label: '확인', cls: 'primary next' }]);
    g.gainXP(20); g.save();
  };
  step();
}

// ------------------------------------------------------------ 공강 맛집 추천 (가성비: 값 · 포만감 · 가는 시간)
const FULL = [[/국밥|순대|백반|한식|고기|육류|돈가스|짜장|중식|부대|찌개|분식|김밥|라면|면|맘스터치|버거|치킨/, 3], [/카페|디저트|베이커리|빵|커피/, 1]];
const fullOf = (k) => (FULL.find(([re]) => re.test(k || '')) || [0, 2])[1];
// 가게 자리: 자료의 p, 없으면 지도 POI 로 잡힌 장소 자리 (content.js 'food_<id>')
const posOf = (g, f) => f.p || g.placeById[`food_${f.id}`]?.spot || g.placeById[`food_${f.id}`]?.point || null;
// 학교 식당 4곳 (아이디어 '학생회관·자과관 학식, 아느칸 … 가격·이동 시간·포만감', 사용자 2026-12-10 "다 채워줘"): 학생식당 sc1 · 아느칸 sc2 · 자연과학관 식당 nat · 이룸라운지 irum.
//   값은 data/menus.json(학교 식단표)의 끼니(dining.js isMeal) 가운데 가장 싼 값. open 이면 지금 열린 코너만 (공강 추천). 포만감은 다른 가게처럼
//   음식 종류로 어림 (반찬이 딸린 정식은 백반). 학생식당 조식(천원의 아침밥)과 자연과학관 식당 값은 식단표에 없어 menus.json 이 어림한 값이라 어림값 표시
function campusFood(g, open = false) {
  return (g.dining?.list || []).map((r) => {
    const cs = open ? g.dining.status(r, g.day, g.hour).open : r.weeks.flat().filter(Boolean).flatMap((d) => MEALS.flatMap((m) => (d.meals[m] || []).map((c) => ({ ...c, meal: m }))));
    const c = cs.filter(isMeal).sort((a, b) => a.p - b.p)[0], P = g.placeById[r.place];
    if (!c || !P) return null;
    const dish = c.menu.length > 1 ? '백반' : c.menu[0];
    return { id: r.id, type: 'food', icon: '🏫', name: r.name, kind: `학식 ${dish}`, area: `${r.b} ${r.floor} · ${c.meal}`, p: P.spot || P.point,
      menu: [{ name: dish, price: c.p, est: r.id === 'nat' || (r.id === 'sc1' && c.meal === '조식') }] };
  }).filter(Boolean);
}
function openFood(g) {
  const s = g.s, P = g.player.pos, m = Math.floor(g.minuteOfDay), wd = g.weekday;
  const next = s.tt.list.filter((e) => !e.done).flatMap((e) => e.days.filter((x) => x.d === wd && x.s > m).map((x) => [x.s, e.name])).sort((a, b) => a[0] - b[0])[0];
  const free = next ? next[0] - m : 180;
  const spots = [...FOOD_SPOTS, ...campusFood(g, true)].filter((f) => posOf(g, f) && f.menu?.length && f.type !== 'bar').map((f) => {
    const q = posOf(g, f), walk = Math.max(1, Math.round(Math.hypot(q[0] - P.x, q[1] - P.z) / 75)); // 한 사람 걸음 분당 약 75m
    const price = Math.min(...f.menu.map((x) => x.price)), full = fullOf(f.kind), eat = f.type === 'cafe' ? 20 : 30;
    return { f, walk, price, full, need: walk * 2 + eat, score: full * 10000 / price - walk * 0.4 };
  }).filter((x) => x.need <= free).sort((a, b) => b.score - a.score).slice(0, 6);
  const star = (n) => '🍚'.repeat(n) + '·'.repeat(3 - n);
  g.modal('🍽️ 공강 맛집 추천', `<p>${next ? `다음 수업 <b>${esc(next[1])}</b>까지 ${free}분` : '오늘 남은 수업이 없어요 (세 시간 안에 갔다 오기)'}</p>
    ${spots.length ? `<table class="pt-tab"><tr><th>가게</th><th>값</th><th>포만감</th><th>걸어서</th></tr>${spots.map((x) => `<tr><td>${x.f.icon} ${esc(x.f.name)}<br><small class="muted">${esc(x.f.kind)} · ${esc(x.f.area || '')}</small></td><td>${won(x.price)}${x.f.menu[0].est ? '<small class="muted">쯤</small>' : ''}</td><td>${star(x.full)}</td><td>${x.walk}분</td></tr>`).join('')}</table>` : '<p class="muted">갔다 오기엔 시간이 빠듯해요. 학생식당(C코너 3,800원)이나 편의점은 어때요?</p>'}
    <p class="muted small">값은 가게 메뉴의 가장 싼 값 (일부는 어림). 걸어서 = 지금 자리에서 곧장 갈 때 어림 시간. 먹는 시간 30분(카페 20분)을 더해 맞췄어요.</p>`, [{ label: '📋 맛집 전체 가성비 표', sub: `${[...FOOD_SPOTS, ...campusFood(g)].filter((f) => posOf(g, f) && f.menu?.length).length}곳 · 학식 포함 · 값 · 포만감 · 걸어서`, onClick: () => openFoodAll(g) }, { label: '닫기', cls: 'primary next' }], { wide: true });
}
// 맛집 전체 표 (2-B '식당 가성비 스탯': 맛집마다 값·포만감·가는 시간). 정렬: 가성비 · 가까운 · 싼
function openFoodAll(g, by = 'value') {
  const P = g.player.pos;
  const rows = [...FOOD_SPOTS, ...campusFood(g)].filter((f) => posOf(g, f) && f.menu?.length).map((f) => {
    const q = posOf(g, f), walk = Math.max(1, Math.round(Math.hypot(q[0] - P.x, q[1] - P.z) / 75));
    const price = Math.min(...f.menu.map((x) => x.price)), full = fullOf(f.kind);
    return { f, walk, price, full, est: f.menu.some((x) => x.est), value: full * 10000 / price - walk * 0.4 };
  }).sort(by === 'near' ? (a, b) => a.walk - b.walk : by === 'cheap' ? (a, b) => a.price - b.price : (a, b) => b.value - a.value);
  const star = (n) => '🍚'.repeat(n) + '·'.repeat(3 - n);
  const tab = (k, t) => ({ label: `${by === k ? '✅ ' : ''}${t}`, keep: true, onClick: () => openFoodAll(g, k) });
  g.modal('📋 맛집 가성비 표', `<p class="muted small">값 = 메뉴 중 가장 싼 값 (* 는 어림값) · 포만감 = 음식 종류로 어림 · 걸어서 = 지금 자리에서 곧장 갈 때 · 🏫 학교 식당은 학교 식단표 값</p>
    <div style="max-height:52vh;overflow:auto"><table class="pt-tab"><tr><th>가게</th><th>값</th><th>포만감</th><th>걸어서</th></tr>${rows.map((x) => `<tr><td>${x.f.icon} ${esc(x.f.name)}<br><small class="muted">${esc(x.f.kind)} · ${esc(x.f.area || '')}</small></td><td>${won(x.price)}${x.est ? '*' : ''}</td><td>${star(x.full)}</td><td>${x.walk}분</td></tr>`).join('')}</table></div>`,
    [tab('value', '가성비 순'), tab('near', '가까운 순'), tab('cheap', '싼 순'), { label: '닫기', cls: 'primary next' }], { wide: true });
}

// ------------------------------------------------------------ 후문던전: 미니맵·지도 없이 회기역에서 후문 찾아가기
// (사용자 2026-12-07: '후문던전'은 회기역에서 후문까지 가는 길이 어려워서 나온 말. 예전엔 후문에서 강의실 찾기였다)
// 진짜 후문 바로 안 (사용자 2026-12-07 "따릉이 정류장보다 진짜 후문 바로 앞, 전주식당에서 조금 더 학교 쪽"):
// 망우로18다길 끝 = 캠퍼스 경계 (129.1, -244.2), 전주식당 (121.9, -249.1) 북동쪽. 그 보행로를 따라 학교 쪽으로 4m
const BACKGATE = [128.4, -240.0];
// 표지판: 회기역→후문 길찾기 경로가 꺾이는 갈림길마다 화살표 판, 경로 둘레의 막다른 길 끝에 빨간 판. 던전이 끝나면 치운다
function signBoard(text, color, arrow) {
  return canvasTex(512, 128, (x, w, h) => {
    x.fillStyle = color; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = '#fff'; x.font = '800 52px "Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif'; x.textBaseline = 'middle';
    if (arrow === 'r') { x.textAlign = 'left'; x.fillText(text, 30, h / 2 + 3); x.beginPath(); x.moveTo(w - 30, h / 2); x.lineTo(w - 90, h / 2 - 36); x.lineTo(w - 90, h / 2 + 36); x.fill(); }
    else if (arrow === 'l') { x.textAlign = 'right'; x.fillText(text, w - 30, h / 2 + 3); x.beginPath(); x.moveTo(30, h / 2); x.lineTo(90, h / 2 - 36); x.lineTo(90, h / 2 + 36); x.fill(); }
    else { x.textAlign = 'center'; x.fillText(text, w / 2, h / 2 + 3); }
  });
}
function buildSigns(g, from) {
  const grp = new THREE.Group(); grp.name = '후문던전 표지판';
  const r = (g.router ||= new Router(g.data, g.world)).route(from[0], from[1], [BACKGATE]);
  if (!r) return grp;
  const pts = r.pts, postM = new THREE.MeshLambertMaterial({ color: '#5b6068' }), y0 = (x, z) => g.world.groundAt(x, z);
  const posts = [], near = (x, z, d = 12) => posts.some(([px, pz]) => Math.hypot(px - x, pz - z) < d);
  const post = (x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), postM); m.position.set(x, y0(x, z) + 1.3, z); grp.add(m); posts.push([x, z]); };
  // 판 두 장을 등지게: 앞면은 화살표가 오른쪽, 뒷면은 왼쪽에 그려서 어느 쪽에서 봐도 (dx, dz) 쪽을 가리키고 글자도 바로 읽힌다
  const board = (x, z, dx, dz, text, color) => {
    const yaw = Math.atan2(-dz, dx); // 판의 +x 가 (dx, dz)
    for (const side of [0, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: signBoard(text, color, dx || dz ? (side ? 'l' : 'r') : null), toneMapped: false }));
      m.position.set(x + dx * 0.75, y0(x, z) + 2.25, z + dz * 0.75); m.rotation.y = yaw + side * Math.PI;
      grp.add(m);
    }
  };
  let last = null, n = 0;
  const name = '후문';
  for (let i = 1; i < pts.length - 1 && n < 8; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], [cx, cz] = pts[i + 1];
    const a1 = Math.atan2(bz - az, bx - ax), a2 = Math.atan2(cz - bz, cx - bx), turn = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)));
    if (turn < 0.5 || (last && Math.hypot(bx - last[0], bz - last[1]) < 30) || Math.hypot(bx - from[0], bz - from[1]) < 10) continue;
    const l = Math.hypot(cx - bx, cz - bz) || 1, dx = (cx - bx) / l, dz = (cz - bz) / l;
    const sx = bx - dz * 2.2, sz = bz + dx * 2.2; // 길 옆으로 비켜 세운다
    if (g.world.isBlocked(sx, sz, 0.3)) continue;
    post(sx, sz); board(sx, sz, dx, dz, name, '#1f5fa8'); last = [bx, bz]; n++;
  }
  // 막다른 길: 길 끝점 가운데 다른 길과 안 닿는 점, 경로에서 10~60m
  const key = (p) => `${Math.round(p[0])},${Math.round(p[1])}`, deg = new Map();
  for (const rd of g.data.roads) if (!rd.area && rd.pts.length > 1) for (const p of rd.pts) deg.set(key(p), (deg.get(key(p)) || 0) + 1);
  const dPath = (x, z) => Math.min(...pts.map(([px, pz]) => Math.hypot(px - x, pz - z)));
  let m = 0;
  for (const rd of g.data.roads) {
    if (m >= 5 || rd.area || rd.pts.length < 2 || !['footway', 'path', 'service', 'pedestrian', 'steps'].includes(rd.t)) continue;
    for (const p of [rd.pts[0], rd.pts.at(-1)]) {
      if (m >= 5 || deg.get(key(p)) !== 1) continue;
      const d = dPath(p[0], p[1]);
      if (d < 10 || d > 60 || near(p[0], p[1]) || g.world.isBlocked(p[0], p[1], 0.3)) continue;
      post(p[0], p[1]); board(p[0], p[1], 0, 0, '막다른 길', '#c0392b'); m++;
    }
  }
  return grp;
}
export async function startDungeon(g) {
  const s = g.s, st = g.placeById.hoegi?.spot, LIMIT = 240, D = g.cine; // 회기역 → 후문 길은 약 790m (달리면 1분 40초, 걸으면 3분)
  if (!st || D.playing || g.dgGoal) return; // 하는 중이면 다시 시작하지 않는다 (회기역 원 안이라 도착 규칙 sideTick 이 또 부를 수 있다)
  // 도착 자리: 후문의 파란 원 (사용자 2026-12-07 "파란색 원(노란색 원처럼)이 후문에 있으면"). 기둥 빛은 80m 안에서만 (game.update)
  g.dgGoal = BACKGATE;
  g.closeModal?.(); g.forceCloseModal?.();
  g.clearDest?.();
  g.player.setRiding(false);
  // 던전 입구처럼: 화면을 덮고 회기역으로 옮긴 뒤 가운데 큰 글로 이름을 보인다 (바로 옮기면 카메라가 먼 데서 날아오며 길을 보여 준다).
  //   남은 시간은 화면이 걷힌 뒤부터 잰다
  D.begin({ bars: false });
  await D.fade(true, { ms: 500 });
  g.player.place(st[0], st[1], Math.random() * Math.PI * 2); // 방향 힌트는 주지 않는다
  D.end(); // 카메라를 바로 내 등 뒤로
  const mm = document.getElementById('minimap-wrap'); if (mm) mm.style.visibility = 'hidden';
  const signs = buildSigns(g, st); g.scene.add(signs);
  await D.fade(false, { ms: 700 });
  D.caption('후문던전', { sub: '회기역 → 시립대 후문', ms: 1800 });
  // 위 가운데 남은 시간 + 포기 단추 (사용자 2026-12-07 "후문 던전도 포기 버튼이 있어야 할 듯")
  const hud = document.createElement('div'); hud.id = 'dg-hud'; hud.className = 'dg-hud'; hud.innerHTML = '<span></span><button type="button">포기</button>'; document.body.appendChild(hud);
  const txt = hud.firstChild;
  hud.lastChild.onclick = () => end(false, true);
  const t0 = performance.now();
  const end = (ok, quit = false) => {
    clearInterval(iv); hud.remove(); if (mm) mm.style.visibility = ''; g.dgGoal = null;
    g.scene.remove(signs); signs.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    if (ok) { s.flags.backgate = (s.flags.backgate || 0) + 1; g.gainXP(g.boost ? g.boost(40) : 40); g.toast(`🗝️ 후문던전 공략! 회기역에서 후문까지 ${Math.round((performance.now() - t0) / 1000)}초`, 'gold'); }
    else g.toast(quit ? '🏳️ 후문던전을 그만뒀어요. 다음에 다시 도전!' : '⌛ 시간 초과… 후문 가는 길은 다음에 다시!', '');
    g.save();
  };
  const iv = setInterval(() => {
    if (g.mapOpen) { g.closeMap?.(); g.toast('🗝️ 던전에선 지도를 볼 수 없어요'); }
    const left = LIMIT - (performance.now() - t0) / 1000, p = g.player.pos;
    txt.innerHTML = `🗝️ 후문던전 · 회기역 → <b>후문 파란 원</b> · ${Math.max(0, Math.ceil(left))}초`;
    if (Math.hypot(p.x - BACKGATE[0], p.z - BACKGATE[1]) < 3) return end(true); // 파란 원 안
    if (left <= 0) end(false);
  }, 400);
  g.toast(`🗝️ 회기역에서 출발! 미니맵 없이 ${LIMIT / 60}분 안에 시립대 후문의 파란 원까지 찾아가요`, 'gold');
}

// ------------------------------------------------------------ 장소 행동
export function lifeAction(g, P, a) {
  const s = g.s, h = g.hour, wd = g.weekday, weekday = wd < 5, F = s.flags;
  switch (a.type) {
    case 'clinic': { // 보건소: 학생회관 2층, 평일 9~18 (점심 12~13), 진료 무료 (14-1)
      const open = g.mainTurn('clinic') || (weekday && h >= 9 && h < 18 && !(h >= 12 && h < 13)); // 주 퀘스트 차례면 언제든
      return { label: a.label, sub: !open ? '평일 09~18시 (점심 12~13시 쉼)' : F.clinic === g.day ? '오늘은 이미 진료받았어요' : '학생증만 있으면 무료 · 30분', disabled: !open || F.clinic === g.day,
        onClick: async () => {
          const r = await runClinic(g, P); // 보건소 안 (facility.js): 학생증 → 문진표 → 약 → 침대
          if (!r) return;
          const flu = r.flu; // 문진표에서 '열이 펄펄 나요' → 독감 → 동네 병원 진단서('격리 필요')는 출석인정이 된다 (openExcuse)
          F.clinic = g.day; g.advance(30);
          g.emit('action', { type: 'clinic', place: P.id }); // 주 퀘스트 '새내기 행정 투어'
          if (!F.healthCert) F.healthCert = true;
          (s.proofs ||= []).push(flu ? { day: g.day, kind: 'flu', name: '병원 진단서 (독감 · 격리 필요)' } : { day: g.day, kind: 'clinic', name: '보건소 진료확인서' });
          g.modal('🏥 보건소', `<p>진료를 받고 ${r.med}${eul(r.med)} 받았어요 (무료).</p>${flu ? '<p><b>독감 같대요.</b> 근처 병원에서 "격리 필요" 진단서를 뗐어요. 📱학교생활 → 출석인정 신청에 붙이면 빠진 수업이 공결이 돼요.</p>' : ''}<p class="muted small">건강진단서도 같이 뗐어요 (생활관 입사 서류).<br>매주 목요일 14~16시엔 서울시동부병원 가정의학과 의사 선생님이 와요. 금연클리닉·재학생 건강검진도 해요.<br>마음이 힘들면 학생심리상담팀(법학관 322호)도 있어요.</p>`, [{ label: '확인', cls: 'primary next' }]);
        } };
    }
    case 'career': { // 대학일자리플러스센터: 학생회관 2층 205호 (15-1), 교환학생 (15-4)
      const open = g.mainTurn('career') || (weekday && h >= 9 && h < 18);
      return { label: a.label, sub: open ? '자소서 · 면접 연습, 교환학생 안내 · UOStory 마일리지' : '평일 09~18시', disabled: !open, onClick: () => { g.emit('action', { type: 'career', place: P.id }); careerMenu(g); } }; // 주 퀘스트 '2학기 준비'
    }
    case 'ithelp': { // IT Help Center: 학생회관 2층, 평일 9~18 (점심 12~13), 노트북·태블릿 30일 대여 (16-1). 서브 퀘스트 '노트북이 고장 났어요' 중이면 언제든
      const L = F.itLoan, open = s.sideOn === 'laptop' || (weekday && h >= 9 && h < 18 && !(h >= 12 && h < 13));
      if (L) return { label: `💻 IT Help Center · 빌린 ${L.name} 반납하기`, sub: open ? `반납일 ${mdOf(L.due)}` : '평일 09~18시 (점심 12~13시 쉼)', disabled: !open,
        onClick: () => { delete s.inv[L.kind]; F.itLoan = null; g.advance(5); g.toast(`💻 ${L.name}${eul(L.name)} 반납했어요`, 'good'); g.refreshHUD(); g.save(); } };
      return { label: a.label, sub: open ? '포털 신청 → 학생증 → 30일 대여 · 무료' : '평일 09~18시 (점심 12~13시 쉼)', disabled: !open,
        onClick: async () => {
          const r = await runITHelp(g, P, g.day + 30, mdOf(g.day + 30)); // 센터 안 (facility.js): 기기 고르기 → 포털 신청 → 학생증 → 받기
          if (!r) return;
          s.inv[r.kind] = 1; F.itLoan = { kind: r.kind, name: r.name, due: g.day + 30 }; g.advance(15);
          g.emit('action', { type: 'ithelp', place: P.id }); // 서브 퀘스트 '노트북이 고장 났어요'
          g.toast(`${r.icon} ${r.name}${eul(r.name)} 빌렸어요 · 반납일 ${mdOf(F.itLoan.due)} · 가방(Tab)에 있어요`, 'good'); g.refreshHUD(); g.save();
        } };
    }
    case 'lounge': // 학생라운지 (21세기관 101호, 16-8): 쉬기
      return { label: a.label, sub: '30분 · 무료', onClick: async () => {
        const r = await runLounge(g, P); // 라운지 안 (facility.js): 자리 고르기 → 30분
        if (!r) return;
        g.advance(30); g.emit('action', { type: 'lounge', place: P.id }); g.toast(`🛋️ ${r.line}`, 'good'); g.refreshHUD(); g.save();
      } };
    case 'dormlife': return { label: a.label, sub: s.dorm?.in ? `벌점 ${s.dorm.pen || 0} / 10점` : s.dorm?.out ? '퇴거됐어요 (다음 학기에 다시 신청)' : '입사 신청 (건강진단서 필요)', onClick: () => dormMenu(g) };
    case 'snackline': { // 시험기간 학생회 야식사업: 중간·기말 주 저녁 8~10시. 줄 서기 → 학생증 확인 → 간식 (해마다 학생회 공지라 시간은 게임 값, 20장 10번)
      const ex = examOf(g.day), open = ex && h >= 20 && h < 22;
      return { label: a.label, sub: !ex ? '중간·기말고사 주 저녁 8~10시' : !open ? '저녁 8~10시' : F.snackline === g.day ? '오늘은 받았어요' : '줄 서기 → 학생증 확인 → 간식', disabled: !open || F.snackline === g.day,
        onClick: () => {
          if (!s.inv.idcard) { g.toast('🪪 학생증이 없으면 못 받아요. 학생서비스센터에서 학생증부터!'); return; }
          F.snackline = g.day; g.advance(20);
          const id = Math.random() < 0.5 ? 'kimbap' : 'banana'; s.inv[id] = (s.inv[id] || 0) + 1;
          g.modal('🍙 학생회 야식사업', `<p>20분 줄 서서 학생증 확인을 받고 ${ITEMS[id].icon} ${ITEMS[id].name}${eul(ITEMS[id].name)} 받았어요.</p><p class="muted small">"시험 잘 봐요! 화이팅!" 학생회 사람들이 응원해 줬어요.</p>`, [{ label: '확인', cls: 'primary next' }]);
        } };
    }
  }
  return null;
}
function careerMenu(g) {
  const s = g.s;
  g.modal('💼 대학일자리플러스센터', '<p>1:1 진로·취업 상담, 멘토링, 채용설명회를 해요. 연습할 때마다 UOStory 마일리지가 쌓여요.</p>', [
    { label: '✍️ 자소서 문장 고르기', sub: '더 좋은 문장을 골라요 · 3문제', onClick: () => practice(g, 'cv') },
    { label: '🎤 모의 면접', sub: '면접 질문에 답 고르기 · 3문제', onClick: () => practice(g, 'iv') },
    { label: '🌏 교환학생 안내', sub: '75개국 654개교 · 등록금은 우리 학교에만', onClick: () => exchange(g) },
    { label: '🏭 현장실습 지원', sub: s.intern ? (s.intern.done ? '다녀왔어요' : '합격! 이번 방학에 가요') : '방학 4주 · 학점 인정 · 실습지원비', onClick: () => internship(g) },
    { label: '닫기' },
  ]);
}
const PRACTICE = {
  cv: [['어떤 경험을 쓸까요?', ['팀플에서 일정이 밀렸을 때 할 일을 다시 나눠 발표를 제때 끝냈습니다.', 1], ['저는 책임감이 강하고 성실한 사람입니다.', 0]],
    ['지원 동기는?', ['이 회사의 데이터 분석 서비스를 써 보며, 사용자 기록을 정리하는 일에 관심이 생겼습니다.', 1], ['어릴 때부터 이 회사가 꿈이었습니다.', 0]],
    ['끝맺음은?', ['입사 후 첫해에는 업무 도구를 익혀 팀 보고서를 혼자 만들 수 있게 하겠습니다.', 1], ['뽑아만 주신다면 뭐든 열심히 하겠습니다!', 0]]],
  iv: [['"1분 자기소개 해 보세요."', ['전공에서 배운 것 하나와 그걸 쓴 경험 하나로 짧게 말한다', 1], ['태어난 곳부터 차례대로 말한다', 0]],
    ['"우리 회사 단점이 뭐라고 생각해요?"', ['찾아본 사실을 하나 들고, 내가 도울 수 있는 점과 함께 말한다', 1], ['"단점은 없습니다!"', 0]],
    ['"마지막으로 질문 있나요?"', ['"신입이 첫 석 달 동안 주로 맡는 일이 궁금합니다."', 1], ['"없습니다."', 0]]],
};
function practice(g, kind) {
  const s = g.s, Q = PRACTICE[kind];
  let i = 0, right = 0;
  const ask = () => {
    if (i === Q.length) {
      s.uostory = (s.uostory || 0) + 10 + right * 5; g.gainXP(10 + right * 5); g.advance(30); s.flags[kind] = (s.flags[kind] || 0) + 1;
      return g.modal('💼 연습 끝', `<p>${right} / ${Q.length} 좋은 답! UOStory 마일리지 +${10 + right * 5}점 (지금 ${s.uostory}점)</p><p class="muted small">마일리지가 ${LIFE.uostory}점을 넘으면 다음 등록금 고지서에서 비교과 장학(게임 값)을 받아요.</p>`, [{ label: '확인', cls: 'primary next' }]);
    }
    const [q, ...opts] = Q[i];
    g.modal(`💼 ${kind === 'cv' ? '자소서' : '모의 면접'} ${i + 1}/${Q.length}`, `<p><b>${esc(q)}</b></p>`, [...opts].sort(() => Math.random() - 0.5).map(([t, ok]) => ({ label: t, keep: true, onClick: () => { if (ok) right++; g.toast(ok ? '👍 상담 선생님: 좋아요, 구체적이에요!' : '🤔 상담 선생님: 조금 더 구체적으로 써 볼까요?', ok ? 'good' : ''); i++; ask(); } })), { noClose: true });
  };
  ask();
}
function exchange(g) {
  const s = g.s, gpa = s.gc ? s.gp / s.gc : 0, eng = s.cert?.eng || 0;
  g.modal('🌏 교환학생', `<p>협정 대학 75개국 654개교 (2026). 교환학생은 <b>등록금을 우리 학교에만</b> 내고, 상대 대학에선 기숙사비 등만 내요. 다녀와서 학과에 학점 인정을 신청해요.</p>
    <p class="muted small">신청: 이루넷 → 대학행정 → 국제교류 → 파견교환학생. 국제학생증(ISIC)은 19,000원, 학생서비스센터에서 당일 발급.<br>학교마다 어학 점수 기준이 달라요. 게임에선 평점 3.0 · TOEIC 750 이상이면 선발돼요 (게임 값).</p>
    <p>지금 평점 ${gpa.toFixed(2)} · TOEIC ${eng || '없음'}</p>`, [
    { label: '지원하기', sub: s.flags.exchange ? '이미 선발됐어요' : '', disabled: !!s.flags.exchange, onClick: () => {
      const ok = gpa >= 3.0 && eng >= 750;
      if (ok) { s.flags.exchange = g.term; s.uostory = (s.uostory || 0) + 20; }
      g.modal(ok ? '🌏 선발!' : '😢 이번엔 아쉽게', ok ? '<p>교환학생으로 뽑혔어요! UOStory +20점. (파견 학기는 이야기에서 이어져요)</p>' : `<p>${gpa < 3 ? '평점' : '어학 점수'}이 기준에 못 미쳤어요.</p>`, [{ label: '확인', cls: 'primary next' }]);
    } },
    { label: '닫기' },
  ]);
}
// 현장실습 (15-4 '교환학생·현장실습에 지원'): 학교 누리집엔 '현장실습 온라인시스템' 메뉴만 확인, 학점·기간·지원비 규정은 못 찾음.
//   게임 값: 2학년부터(30학점 이상), 자소서·면접 연습을 한 번씩 하면 합격, 방학 4주 계절제 · 3학점(P) · 실습지원비 80만 원
export const INTERN = { minCr: 30, weeks: 4, cr: 3, pay: 800000 };
function internship(g) {
  const s = g.s, I = s.intern, ready = (s.flags.cv || 0) > 0 && (s.flags.iv || 0) > 0;
  g.modal('🏭 현장실습', `<p>방학 동안 기업·기관에서 일해 보고 <b>학점</b>을 인정받는 제도예요. 신청은 학교 현장실습 온라인시스템에서 해요.</p>
    <p class="muted small">게임에선 2학년(${INTERN.minCr}학점)부터, 방학 ${INTERN.weeks}주 · ${INTERN.cr}학점(P) · 실습지원비 ${won(INTERN.pay)}이에요. 자소서·면접 연습을 한 번씩 하고 가면 붙어요.</p>
    <p>지금 ${s.credits}학점 · 자소서 연습 ${s.flags.cv || 0}번 · 모의 면접 ${s.flags.iv || 0}번</p>`, [
    { label: '지원하기', sub: I ? (I.done ? '다녀왔어요' : '이미 합격했어요') : s.credits < INTERN.minCr ? `${INTERN.minCr}학점부터 지원할 수 있어요` : '', disabled: !!I || s.credits < INTERN.minCr, onClick: () => {
      if (ready) { s.intern = { term: g.term, done: false }; s.uostory = (s.uostory || 0) + 10; g.save(); }
      g.modal(ready ? '🏭 합격!' : '😢 서류 탈락', ready ? '<p>현장실습에 합격했어요! 이번 학기가 끝나면 방학 메뉴에서 실습을 갈 수 있어요. UOStory +10점</p>'
        : '<p>자기소개서가 조금 아쉬웠대요. 일자리센터에서 자소서·면접 연습을 한 번씩 해 보고 다시 지원해요.</p>', [{ label: '확인', cls: 'primary' }]);
    } },
    { label: '닫기' },
  ]);
}
// 방학 메뉴(story_end.js)에 넣는 단추
export function internButtons(g, run, done) {
  const I = g.s.intern;
  if (!I || I.done || I.term !== g.term) return [];
  return [{ label: `🏭 현장실습 ${INTERN.weeks}주`, sub: done ? '다녀왔어요' : `합격한 곳 · ${INTERN.cr}학점(P) · 실습지원비 ${won(INTERN.pay)}`, disabled: done, onClick: run }];
}
const TASKS = [['첫 주: 팀장님이 엑셀 자료 정리를 맡겼어요', ['빈 칸·중복부터 찾아 표시하고, 고친 내용을 따로 적어 둔다', 1], ['보기 좋게 색부터 칠한다', 0]],
  ['둘째 주: 회의록을 써 달래요', ['정해진 것·할 일·담당자·기한 순서로 짧게 쓴다', 1], ['들은 말을 순서대로 다 받아 적는다', 0]],
  ['셋째 주: 모르는 일이 생겼어요', ['찾아본 것과 막힌 곳을 정리해서 사수님께 묻는다', 1], ['혼자 끝까지 붙잡고 있는다', 0]]];
export function runIntern(g) {
  const s = g.s;
  return new Promise((res) => {
    let i = 0, right = 0;
    const ask = () => {
      if (i === TASKS.length) {
        s.intern.done = true; s.money += INTERN.pay; s.credits += INTERN.cr; s.uostory = (s.uostory || 0) + 20;
        s.tt.hist.push({ term: s.tt.term, code: 'INTERN', name: '현장실습 (계절제)', cr: INTERN.cr, grade: 'P', season: true, kind: '일선' });
        g.gainXP(g.boost ? g.boost(40 + right * 10) : 40 + right * 10); g.save();
        return g.modal('🏭 현장실습 끝', `<p>${INTERN.weeks}주 실습을 마쳤어요. 일 ${right} / ${TASKS.length} 잘 해냈어요!</p><p>${INTERN.cr}학점(P) 인정 · 실습지원비 ${won(INTERN.pay)} · UOStory +20점</p>`, [{ label: '확인', cls: 'primary', onClick: () => { g.forceCloseModal(); res(); } }], { noClose: true });
      }
      const [q, ...opts] = TASKS[i];
      g.modal(`🏭 현장실습 ${i + 1}/${TASKS.length}`, `<p><b>${esc(q)}</b></p>`, [...opts].sort(() => Math.random() - 0.5).map(([t, ok]) => ({ label: t, keep: true, onClick: () => { if (ok) right++; g.toast(ok ? '👍 사수님: 잘했어요!' : '🤔 사수님: 다음엔 이렇게 해 봐요', ok ? 'good' : ''); i++; ask(); } })), { noClose: true });
    };
    ask();
  });
}
// 생활관 (13장): 입사(추첨, 건강진단서) · 택배 · 외박 신청 · 저녁 자유시간 사건(벌점) · 벌점 10점 퇴거
function dormMenu(g) {
  const s = g.s, D = s.dorm || {}, F = s.flags;
  if (!D.in) {
    g.modal('🏠 생활관 입사', `<p>신청은 생활관 누리집에서, 신청자 중 <b>추첨</b>으로 뽑아요 (2026 약 1,190명).</p><p class="muted small">관리비 (학기당, 밥값 별도): 생활관 2·3인실 764,000원 · 국제학사 1,120,000원. 게임에선 가진 돈에서 빠지지 않아요.<br>서류: 건강진단서 (보건소에서 무료로).</p>`, [
      { label: '입사 신청', sub: D.out === g.term ? '이번 학기엔 퇴거돼서 못 해요' : !F.healthCert ? '먼저 보건소에서 건강진단서를 떼요' : '추첨 결과는 바로', disabled: !F.healthCert || D.out === g.term, onClick: () => {
        const ok = Math.random() < 0.7; // 추첨 당첨률은 못 찾아 게임 값
        if (ok) s.dorm = { in: true, pen: 0, term: g.term };
        g.modal(ok ? '🎉 당첨!' : '😢 낙첨', ok ? '<p>생활관에 들어왔어요. 벌점 10점이 쌓이면 퇴거예요. 방에서 요리 8점, 배달 음식 5점, 소음 5점…</p>' : '<p>이번 추첨엔 떨어졌어요. 다음에 다시!</p>', [{ label: '확인', cls: 'primary next' }]);
        g.save();
      } },
      { label: '닫기' },
    ]);
    return;
  }
  const pen = D.pen || 0;
  g.modal('🏠 생활관', `${pen >= 7 ? '<p class="pt-warn">⚠️ 퇴사 경고: 벌점이 10점이 되면 생활관에서 나가야 해요.</p>' : ''}<div class="dm-pen"><i style="width:${Math.min(100, pen * 10)}%"></i><span>벌점 ${pen} / 10</span></div>
    <p class="muted small">2일 이상 외박은 하루 전에 외박신청서. 세탁실·체력단련실 06~01시. 이성 숙소 무단출입·부탄가스 반입은 바로 퇴실.</p>`, [
    { label: '📦 택배실에서 택배 찾기', sub: F.parcel === g.day ? '오늘은 찾았어요' : '1층 택배실', disabled: F.parcel === g.day, onClick: () => { F.parcel = g.day; g.advance(10); const id = ['banana', 'kimbap'][Math.floor(Math.random() * 2)]; s.inv[id] = (s.inv[id] || 0) + 1; g.toast(`📦 집에서 온 택배! ${ITEMS[id].icon} ${ITEMS[id].name}`, 'good'); dormMenu(g); } },
    { label: '📝 외박 신청서 내기', sub: F.overnight === g.day ? '냈어요' : '집에 자고 올 땐 미리', disabled: F.overnight === g.day, onClick: () => { F.overnight = g.day; g.toast('📝 외박 신청 완료'); dormMenu(g); } },
    { label: '🏠 본가에서 자고 오기', sub: F.overnight === g.day ? '외박 신청했어요' : '외박 신청 안 하면 벌점!', disabled: g.hour < 17, onClick: () => goHome(g) },
    { label: '🌙 저녁 자유시간', sub: F.dormEve === g.day ? '오늘은 끝' : '방에서 무엇을 할까?', disabled: F.dormEve === g.day || g.hour < 18, onClick: () => dormEvening(g) },
    { label: '닫기' },
  ]);
}
// 외박: 신청서를 냈으면 그냥 다녀오고, 안 냈으면 무단 외박 벌점 (게임 값 5점)
async function goHome(g) {
  const s = g.s, D = s.dorm, ok = s.flags.overnight === g.day, at = (g.day + 1) * 1440 + 8 * 60;
  if (g.cine.playing) return;
  await g.cine.overnight(() => g.advance(at - s.t)); // 자고 오는 화면 넘김 (cine.js)
  if (!ok) D.pen = (D.pen || 0) + 5;
  const out = D.pen >= 10;
  if (out) s.dorm = { in: false, out: g.term, pen: D.pen };
  g.modal(ok ? '🏠 집밥 먹고 왔다' : '⚠️ 무단 외박', ok ? '<p>엄마 밥 먹고 푹 잤다.</p>' : `<p>외박 신청서를 안 내서 무단 외박 벌점 5점. 누적 ${D.pen}점</p>${out ? '<p class="pt-warn">벌점 10점이라 생활관에서 나가야 해요.</p>' : ''}`, [{ label: '확인', cls: 'primary next' }]);
  g.refreshHUD(); g.save();
}
function dormEvening(g) {
  const s = g.s, D = s.dorm;
  s.flags.dormEve = g.day;
  const opts = [['🍜 방에서 몰래 라면 끓이기', 8, '사감 선생님께 들켰다! 방 안 취사 벌점 8점'], ['🛵 배달 음식 방으로 시키기', 5, '배달은 1층에서 받아야 해요. 벌점 5점'], ['🎮 친구들 불러 밤새 게임', 5, '옆방 민원… 소음 벌점 5점'], ['📚 조용히 과제하고 자기', 0, '평화로운 밤.']];
  g.modal('🌙 생활관 저녁', '<p>룸메이트: "배고프다… 뭐 할래?"</p>', opts.map(([t, p, msg]) => ({ label: t, onClick: () => {
    if (p) D.pen = (D.pen || 0) + p;
    const out = D.pen >= 10;
    if (out) { s.dorm = { in: false, out: g.term, pen: D.pen }; }
    g.modal(out ? '🚪 퇴거 통보' : p ? '⚠️ 벌점' : '🌙 굿나잇', `<p>${msg}</p>${out ? '<p class="pt-warn">누적 벌점 10점 이상이라 생활관에서 나가야 해요.</p>' : p ? `<p>누적 벌점 ${D.pen}점 (10점이면 퇴거)</p>` : ''}`, [{ label: '확인', cls: 'primary next' }]);
    g.save();
  } })));
}
