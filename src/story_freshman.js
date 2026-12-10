// 이야기 퀘스트 1장 '신입생 첫 주' 내용: 인물, 단계, 대사. 엔진은 story.js
//
// 단계 항목
//   title  완료 화면에 나오는 단계 이름          goal   목표 한 줄 ([ ] 안은 강조)
//   cast   이 단계에 인물을 세울 곳 (장소 id, 'college' = 방금 수업 들은 건물)
//   target 목표 빛기둥 ('npc:인물', 'place:장소', 'college', 'prof' = 인사드릴 우리 학과 교수님 연구실 건물)
//   on     끝나는 조건 { talk: 인물 } 또는 { action, place } (game.emit('action') 과 같은 이름)
//   talk   인물에게 말을 걸면 나오는 대사, idle 은 그 밖에 말을 걸 때 한 줄
//   after  조건을 채운 뒤 나오는 대사         learn  완료 화면과 장 끝에 모아 보여 주는 '알게 된 것'
//   phone  단계를 시작할 때 오는 메시지       already 이미 해 둔 일이면 true (예: 수강신청을 먼저 했다)
// 대사 { who, text } 의 who 는 CAST 의 id 또는 'me'(플레이어). text 는 문자열이나 (ctx) => 문자열 (goal, phone·learn 의 text 도).
// { choice: [{ label, lines, set }] } 는 고르기, set 은 이야기 기록(flags)에 남긴다.
//
// 학교 정보 출처 (2026-12-06 조사)
//   1918년 경성공립농업학교: 서울시 미디어허브 archives/170034
//   이루매 = 상징동물 장산곶매의 어린 매: 동대문신문 2026-01 (dhnews 1065575221901593)
//   2012년 반값등록금: 서울시 미디어허브 archives/1103674
//   학생증(우리WON뱅킹 신청, 모바일ID 앱 QR로 출입·전자식권): uos.ac.kr UOS_CampusLife_03_06 (2025년 안내)
//   학생회관 1층 학생식당, 2층 경양식 아느칸 / 천원의 아침밥 2023년 시작: 동대문신문 1065577961825402
//   17학점 원칙, 9~20학점, 직전 평점 3.50 이상 +3학점, 1학년 글쓰기 필수: 2024-2 학부 수강신청 안내문(econ.uos.ac.kr)
//   수업일수 4분의 3 이상 출석: UOS_CampusLife_03_06 (2025년 안내)
//   중앙도서관 3층 노트북열람실·스터디룸: 서울시립대 소식지 vol.85 / '중도'는 학생들이 흔히 쓰는 줄임말
//   하늘못 별명 '배봉탕': 한국경제 생글생글 2012-02 / 하늘못 수양벚나무: 서울시 미디어허브 archives/2017720 (2026-04)

import { ttCredits } from './content.js';
import { PROF_DEPTS } from './professors_data.js';
const SC = 'sc'; // 학생회관

// '학과 교수님께 인사' 단계의 교수님 (사용자 2026-12-10 "웅 그렇게 해줘"): 우리 학과 명단(professors_data.js)에서 학과 건물에 연구실이 있는 첫 분,
//   없으면 연구실이 적힌 첫 분. 길 안내는 연구실이 있는 건물 (연구실에 건물 이름이 없으면 학과 건물, 예: 생명과학과 '2-217호' = 시대융합관).
//   자유전공학부는 전임 교수 명단이 없어 학부 대학혁신전문교수 채민정 교수님 (창공관 221호, libe.uos.ac.kr/about/faculty 2026-12-10).
//   { n: { name, room, dept }, P: 장소, where: 건물 이름까지 붙인 연구실 }. 학과가 같으면 다시 찾지 않는다 (HUD·노란 원이 자주 부른다)
const LIBE_PROF = { name: '채민정', room: '창공관 221호', dept: '자유전공학부' };
export function greetProf(g) {
  const dept = g.deptName();
  if (greetProf.c?.dept === dept) return greetProf.c;
  const D = PROF_DEPTS[dept], key = (t) => t.replace(/\s/g, ''), home = g.placeById[D?.b || 'changgong'];
  const bld = (room) => g.places.find((P) => P.b && key(room).startsWith(key(P.name)));
  const L = D ? D.list.filter((o) => o[2]).map(([name, , room]) => ({ name, room, dept })) : [LIBE_PROF];
  const n = L.find((o) => bld(o.room) === home) || L[0], P = bld(n.room) || home, room = n.room.split(',')[0]; // '배봉관 6302호, 도시형태연구실(…)' 은 앞만
  return (greetProf.c = { dept, n, P, where: key(room).startsWith(key(P.name)) ? room : `${P.name} ${room}` });
}

// 학생식당이 지금 열었는지, 아니면 언제 여는지 (식단표 자료)
function mealHint({ g }) {
  const r = g.dining?.byId?.sc1;
  if (!r) return '학생회관 1층 학생식당으로 가자.';
  const st = g.dining.status(r, g.day, g.hour);
  if (st.weekend) return '아, 주말엔 학식이 쉬네. 평일에 다시 오자.';
  if (st.open.length) return `지금 ${st.open[0].meal} 하는 중이래. 들어가서 메뉴 골라 보자.`;
  if (st.next) return `${st.next.meal}은 ${fmt(st.next.t[0])}부터래. 조금만 기다렸다 먹자.`;
  return '오늘 학식은 끝났대. 내일 꼭 같이 먹자.';
}
const fmt = (h) => `${Math.floor(h)}시${h % 1 ? ` ${Math.round((h % 1) * 60)}분` : ''}`;

export const CAST = {
  senior: { name: '정송윤 선배', role: '오리엔테이션 도우미', intro: '3학년 · 새내기 도우미', color: '#1d3a6b', tint: '#7cc2ff',
    idle: '모르는 거 있으면 언제든 물어봐!' },
  harin: { name: '채명석', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#c9772f', tint: '#ffb36b', // id 는 옛 저장과 맞추려 그대로 (2026-12 하린 → 채명석, 남자)
    look: { shirt: '#3f5f8a', pants: '#2a2f38', hair: '#1d1a19', hairStyle: 0, outer: 1, inner: '#ffffff', bag: '#20262e', skirt: false },
    idle: '같이 다니니까 덜 떨린다. 다음엔 어디 가?' },
  junseo: { name: '안준호', role: '같은 수업 수강생', intro: '새내기 · 팀플 조원', color: '#2f8f6b', tint: '#74e0aa', // id 는 옛 저장과 맞추려 그대로 (2026-12 준서 → 안준호)
    look: { shirt: '#2f8f6b', pants: '#2a2f38', hair: '#1f1a17', hairStyle: 1, outer: 2, inner: '#e8e8e4', bag: '#20262e', sling: true },
    idle: '조사한 거 정리해서 단톡방에 올릴게.' },
  // 입학식(story_ceremony.js) 옆자리에서 만나는 같은 과 동기 (사용자 2026-12 이름 목록)
  jungin: { name: '정인', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#7a4fb5', tint: '#c9a6ff',
    look: { shirt: '#efe6d6', pants: '#3b4a6b', hair: '#2e2420', hairStyle: 3, outer: 2, inner: '#7a4fb5', bag: '#6b3b2b', sling: true, skirt: false },
    idle: '오늘 무슨 수업 있어? 같이 가자!' },
  dakyung: { name: '윤다경', role: '같은 과 동기', intro: '새내기 · 우리 과 단톡방 방장', color: '#c24f6d', tint: '#ff9db5',
    look: { shirt: '#c24f6d', pants: '#2a2f38', hair: '#1d1a19', hairStyle: 2, outer: 1, inner: '#f2f2f0', bag: '#20262e', skirt: false },
    idle: '단톡방 공지 꼭 봐! 중요한 거 거기 다 올라와.' },
  // 같은 과 동기 무리 (docs/구현계획.md 등장인물 12명): 단톡방(chat.js)과 번개 모임(meetup.js)에 나온다. 생김새는 사람마다 고정
  seyeon: { name: '박세연', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#3d8fb0', tint: '#8fd3ef',
    look: { shirt: '#e9e2d4', pants: '#3b4a6b', hair: '#3a2a20', hairStyle: 1, outer: 1, inner: '#3d8fb0', bag: '#e3dccf', skirt: true, tights: '#1b1b1b' } },
  seohyun: { name: '장서현', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#b0576f', tint: '#ffa8c0', // 아이디어 '아워에라 인생네컷' 명단 (2026-12)
    look: { shirt: '#f3d5dc', pants: '#c9b99a', hair: '#2b1d16', hairStyle: 1, outer: 0, inner: '#b0576f', bag: '#efe7dd', skirt: true, tights: '#3a3236' } }, // 여학생: 긴 머리·치마
  kjunho: { name: '김준호', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#5b6b3a', tint: '#b5d27a',
    look: { shirt: '#5b6b3a', pants: '#1f1f22', hair: '#141210', hairStyle: 0, outer: 2, inner: '#f2f2f0', bag: '#20262e' } },
  junsang: { name: '유준상', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#8a5a3c', tint: '#e0a77a',
    look: { shirt: '#c9b48f', pants: '#2d3a5c', hair: '#2e2420', hairStyle: 4, outer: 0, inner: '#f2f2f0', bag: '#2c4a6e', tee: false } },
  yeojun: { name: '윤여준', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#3b5a9a', tint: '#8fb0f0',
    look: { shirt: '#1f2a44', pants: '#4a6a9a', hair: '#1d1a19', hairStyle: 5, outer: 1, inner: '#d9d9d9', bag: '#20262e' } },
  taehun: { name: '이태훈', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#a33a3a', tint: '#ff9a8a',
    look: { shirt: '#7a2e3a', pants: '#1f1f22', hair: '#141210', hairStyle: 0, outer: 2, inner: '#2b2f36', bag: '#a33a3a', sling: true } },
  jeongbeom: { name: '서정범', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#4a4f58', tint: '#c3c9d4',
    look: { shirt: '#8a8f98', pants: '#2d3a5c', hair: '#1d1a19', hairStyle: 4, outer: 0, inner: '#f2f2f0', bag: '#3b5a3b', tee: true } },
  jiwoo: { name: '류지우', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#2f8f8f', tint: '#7fe0d8',
    look: { shirt: '#5ec4c9', pants: '#e8e4da', hair: '#4a3426', hairStyle: 0, outer: 1, inner: '#f2f2f0', bag: '#7d8794' } },
  seongju: { name: '박성주', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#b07a2a', tint: '#f2c14e',
    look: { shirt: '#f2c14e', pants: '#3b3530', hair: '#2e2420', hairStyle: 5, outer: 2, inner: '#1f2a44', bag: '#20262e' } },
  janghyun: { name: '조장현', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#6f5a9a', tint: '#c3b0f0',
    look: { shirt: '#2b2f36', pants: '#5a5f66', hair: '#141210', hairStyle: 4, outer: 1, inner: '#ececec', bag: '#20262e', sling: true } },
};

export const CHAPTER = {
  id: 'freshman',
  kicker: '1장',
  title: '신입생 첫 주',
  sub: '서울시립대에서 보내는 첫 일주일',
  reward: { xp: 50 }, // 퀘스트 보상은 경험치만 (사용자 2026-12-09, 예전엔 10,000원)
  // 첫 단계였던 '정문에서 만난 선배'(학교 역사, 이루매, 조작법)는 2026-12-06 프롤로그 입학식(story_ceremony.js) 부스로 옮겼다
  steps: [
    {
      id: 'idcard', title: '학생증 받기',
      goal: '[대학본부]에서 학생증을 받으세요',
      cast: { harin: 'hq' }, target: 'place:hq', on: { action: 'idcard' }, reward: { xp: 30 },
      already: ({ s }) => !!s.inv.idcard,
      idle: { harin: '너도 학생증 받으러 왔어? 대학본부 안에서 받으면 돼.' },
      after: [
        { who: 'harin', text: '너도 학생증 받았구나! 입학식 사진은 단톡방에 올려 뒀어.' },
        { who: 'harin', text: '참, 진짜 학생증은 우리WON뱅킹 앱으로 신청하고, 모바일ID 앱에 QR로 등록한대.' },
        { who: 'harin', text: '그 QR로 도서관에도 들어가고 식권도 쓴대. 점심 먹으러 학생회관 갈래?' }, // 건물 출입은 QR 말고 실물 카드 등록 (학생과 2026 하반기 학생증 발급 안내)
      ],
      learn: { text: '실제 학생증은 우리WON뱅킹 앱으로 신청해요. 모바일ID 앱의 QR은 도서관 출입에 쓰고, 건물 출입은 실물 카드를 대학본부 지하 1층 경비종합상황실에 따로 등록해야 해요 (2026년 학교 안내).' },
    },
    {
      id: 'meal', title: '명석과 첫 학식',
      goal: '[학생회관] 학생식당에서 명석과 첫 학식을 먹어 보세요',
      cast: { harin: SC }, target: 'place:sc', on: { action: 'eat', place: SC }, reward: { xp: 30 },
      talk: { harin: [
        { who: 'harin', text: '여기가 학생회관이야. 1층은 학생식당, 2층은 경양식 아느칸이래.' },
        { who: 'harin', text: mealHint },
        { who: 'harin', text: '아침엔 천원의 아침밥도 한대. 2023년부터 했다더라.' },
      ] },
      idle: { harin: mealHint },
      after: [
        { who: 'harin', text: '와, 생각보다 맛있다! 앞으로 여기 자주 오겠다.' },
        { who: 'harin', text: '근데 너 수강신청 했어? 나 아직 하나도 안 담았어…' },
      ],
      learn: { text: '학생회관 1층은 학생식당, 2층은 경양식 아느칸이에요. 2023년부터 천원의 아침밥도 열었어요.' },
    },
    {
      id: 'enroll', title: '첫 수강신청',
      goal: '정문 앞 [레드포스 PC방]에서 수강신청을 해 보세요 (9학점 이상)',
      // 최소신청가능학점 9 (학칙 제57조, 사용자 2026-12-09 "최소 학점은 채우도록 하자"): 9학점이 안 되면 PC방 수강신청에 다시 들어가 더 신청하거나 '시간표 고치기'로 채워야 끝난다
      target: 'place:pcbang', on: { action: 'enroll', ok: (g) => ttCredits(g.s) >= g.catalog.rule.min }, reward: { xp: 10 },
      already: ({ g, s }) => ttCredits(s) >= g.catalog.rule.min,
      phone: { from: 'senior', text: '수강신청 했어? 정문 앞 레드포스 PC방에서 해. 한 학기 17학점이 기본이고 9~20학점까지 담을 수 있어. 1학년은 글쓰기 과목이 필수니까 꼭 넣고! 장바구니에 담아 두고 정각에 광클, 모르겠으면 "추천 시간표" 눌러. 시간표는 T 누르면 볼 수 있어', ms: 15000 },
      learn: { text: '한 학기 17학점이 기본이고 9~20학점까지 신청할 수 있어요. 직전 학기 평점이 3.50 이상이면 3학점을 더 담을 수 있고, 1학년은 글쓰기 과목이 필수예요.' },
    },
    {
      // 학과 교수님께 인사 (사용자 2026-12-10 "웅 그렇게 해줘"): 수강신청 뒤 첫 수업 전에 우리 학과 교수님 연구실에 찾아간다 (greetProf).
      //   그 건물 F 창 '👋 교수님께 인사드리기' 단추 → 연구실 장면 (story_greet.js). 먼저 인사했으면 바로 넘어간다.
      //   이 단계를 끼우면서 옛 저장의 뒤 단계 번호를 한 칸 민다 (game.js migrate qv 7)
      id: 'prof', title: '학과 교수님께 인사',
      goal: ({ g }) => { const { n, where } = greetProf(g); return `[${where}] 연구실에서 [${n.name} 교수님]께 인사드리세요`; },
      target: 'prof', on: { action: 'greetprof' }, reward: { xp: 20 },
      already: ({ s }) => s.did?.greetprof != null,
      phone: { from: 'senior', ms: 12000, text: ({ g, dept }) => { const { n, where } = greetProf(g); return `수강신청 끝났지? 첫 수업 전에 ${dept} 교수님께 인사드려 봐. ${n.name} 교수님 연구실이 ${where}래. 그 건물 앞에서 F 누르면 돼`; } },
      learn: { text: ({ dept }) => (dept === '자유전공학부'
        ? '자유전공학부는 전공필수 과목인 전공탐색및설계에서 여러 학과 교수님과 함께 전공을 탐색해요.'
        : '1학년은 1학기와 2학기에 한 번씩 학과 교수님께 학업설계상담을 받아요. 패스·논패스예요.') },
    },
    {
      id: 'class', title: '첫 수업',
      goal: '시간표에 맞춰 [강의 건물]에서 첫 수업에 출석하세요',
      target: 'college', on: { action: 'class' }, reward: { xp: 40 },
      learn: { text: '수업일수의 4분의 3 이상 출석해야 성적을 받을 수 있어요 (2025년 학교 안내).' },
    },
    {
      id: 'team', title: '팀플 조원 구하기',
      goal: '강의실 앞에서 같은 수업을 듣는 [안준호]에게 말을 걸어 보세요',
      cast: { junseo: 'college' }, target: 'npc:junseo', on: { talk: 'junseo' }, reward: { xp: 10 },
      phone: { from: 'harin', text: '수업 어땠어? 교수님이 팀플 조 짜 오래! 강의실 앞에 있는 준호도 같은 수업이래. 말 걸어 봐!' },
      talk: { junseo: [
        { who: 'junseo', text: '어, 같은 수업 듣지? 나 안준호야. 준호라고 불러. 혹시 팀플 조 정했어?' },
        { who: 'me', text: '아직! 명석이랑 둘이야. 같이 할래?' },
        { who: 'junseo', text: '좋아! 그럼 역할부터 나눠 볼까? 너는 뭐 맡을래?' },
        { choice: [
          { label: '자료 조사할게', set: { teamRole: '자료 조사' }, lines: [{ who: 'junseo', text: '오, 든든하다. 그럼 나는 발표 자료 만들게.' }] },
          { label: '발표는 내가 할게', set: { teamRole: '발표' }, lines: [{ who: 'junseo', text: '와, 발표 맡아 주는 사람 진짜 귀한데! 고마워.' }] },
          { label: '발표 자료 만들게', set: { teamRole: '발표 자료' }, lines: [{ who: 'junseo', text: '좋아, 그럼 나는 자료 조사할게.' }] },
        ] },
        { who: 'junseo', text: '명석이도 불러서 중앙도서관에서 모이자. 다들 그냥 "중도"라고 부르더라.' },
      ] },
    },
    {
      id: 'library', title: '중도에서 팀플 준비',
      goal: '[중앙도서관]에서 명석, 준호와 팀플을 준비하세요 (공부하기)',
      cast: { harin: 'lib', junseo: 'lib' }, target: 'place:lib', on: { action: 'study', place: 'lib' }, reward: { xp: 40 },
      idle: {
        harin: '왔어? 안에 들어가서 같이 공부하자.',
        junseo: '3층에 노트북열람실이랑 스터디룸이 있대. 팀플할 땐 스터디룸이 딱이야.',
      },
      after: [
        { who: 'junseo', text: ({ flags }) => `오늘 꽤 많이 했다. ${flags.teamRole ? `${flags.teamRole} 맡아 줘서 고마워!` : '고생했어!'}` },
        { who: 'harin', text: '3층에 노트북열람실이랑 스터디룸이 있어서 팀플하기 좋더라.' },
        { who: 'harin', text: '아, 정송윤 선배가 하늘못에서 보자고 연락 왔어. 같이 가자!' },
      ],
      learn: { text: '중앙도서관은 줄여서 "중도"라고 불러요. 3층에 노트북열람실과 스터디룸이 있어요.' },
    },
    {
      id: 'pond', title: '하늘못에서 돌아보는 첫 주',
      goal: '[하늘못]에서 정송윤 선배와 명석을 만나세요',
      cast: { senior: 'pond', harin: 'pond' }, target: 'npc:senior', on: { talk: 'senior' }, reward: { xp: 20 },
      idle: { harin: '선배한테 먼저 인사하자!' },
      talk: { senior: [
        { who: 'senior', text: '왔구나! 첫 주 어땠어?' },
        { choice: [
          { label: '정신없었는데 재밌었어요', lines: [{ who: 'senior', text: '다들 그래. 그래도 벌써 동기도 생기고 팀플 조도 짰잖아.' }] },
          { label: '수강신청이 제일 어려웠어요', lines: [{ who: 'senior', text: '하하, 그건 졸업할 때까지 어려워. 그래도 첫 학기 잘 짰더라.' }] },
        ] },
        { who: 'harin', text: '선배, 여기 이름이 하늘못 맞죠? 단톡방에서 다들 다른 이름으로 부르던데…' },
        { who: 'senior', text: '아, "배봉탕"? 학생들끼리 부르는 별명이야. 옆에 배봉산이 있거든.' },
        // 이름 유래의 다른 이야기 (나무위키 하늘못 문단의 소문, 사용자 2026-12-09 승인: 재미있어서 넣기로).
        //   술 취한 학생 이야기는 웃기게 (사용자 2026-12-10 "술취한 학생 넣어도 될 듯 (걍 웃기게 -> 너네는 그렇게 먹지마 등등)")
        { who: 'senior', text: '옛날에 술 취한 학생이 여기 들어가서 목욕을 했다는 소문도 있어. 그래서 "탕"이래 ㅋㅋ' },
        { who: 'senior', text: '너네는 그렇게 마시지 마라. 오리들 놀란다!' },
        { who: 'senior', text: '봄엔 저 수양벚나무가 진짜 예뻐. 그때 꼭 다시 와 봐.' },
        { who: 'senior', text: ({ name }) => `${name}, 이제 진짜 시립대생이네. 앞으로 남은 학기도 파이팅!` },
      ] },
      learn: { text: '하늘못은 학생들 사이에서 "배봉탕"이라는 별명으로도 불려요. 봄에는 수양벚나무가 유명해요.' },
    },
  ],
};
