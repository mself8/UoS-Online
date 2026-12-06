// 이야기 퀘스트 1장 '신입생 첫 주' 내용: 인물, 단계, 대사. 엔진은 story.js
//
// 단계 항목
//   title  완료 화면에 나오는 단계 이름          goal   목표 한 줄 ([ ] 안은 강조)
//   cast   이 단계에 인물을 세울 곳 (장소 id, 'college' = 방금 수업 들은 건물)
//   target 목표 빛기둥 ('npc:인물', 'place:장소', 'college')
//   on     끝나는 조건 { talk: 인물 } 또는 { action, place } (game.emit('action') 과 같은 이름)
//   talk   인물에게 말을 걸면 나오는 대사, idle 은 그 밖에 말을 걸 때 한 줄
//   after  조건을 채운 뒤 나오는 대사         learn  완료 화면과 장 끝에 모아 보여 주는 '알게 된 것'
//   phone  단계를 시작할 때 오는 메시지       already 이미 해 둔 일이면 true (예: 수강신청을 먼저 했다)
// 대사 { who, text } 의 who 는 CAST 의 id 또는 'me'(플레이어). text 는 문자열이나 (ctx) => 문자열.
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

const SC = 'sc'; // 학생회관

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
  senior: { name: '송윤 선배', role: '오리엔테이션 도우미', intro: '3학년 · 새내기 도우미', color: '#1d3a6b', tint: '#7cc2ff',
    idle: '모르는 거 있으면 언제든 물어봐!' },
  harin: { name: '명석', role: '같은 과 동기', intro: '새내기 · 같은 과 동기', color: '#c9772f', tint: '#ffb36b', // id 는 옛 저장과 맞추려 그대로 (2026-12 하린 → 명석, 남자)
    look: { shirt: '#3f5f8a', pants: '#2a2f38', hair: '#1d1a19', hairStyle: 0, outer: 1, inner: '#ffffff', bag: '#20262e', skirt: false },
    idle: '같이 다니니까 덜 떨린다. 다음엔 어디 가?' },
  junseo: { name: '준서', role: '같은 수업 수강생', intro: '새내기 · 팀플 조원', color: '#2f8f6b', tint: '#74e0aa',
    look: { shirt: '#2f8f6b', pants: '#2a2f38', hair: '#1f1a17', hairStyle: 1, outer: 2, inner: '#e8e8e4', bag: '#20262e', sling: true },
    idle: '조사한 거 정리해서 단톡방에 올릴게.' },
};

export const CHAPTER = {
  id: 'freshman',
  kicker: '1장',
  title: '신입생 첫 주',
  sub: '서울시립대에서 보내는 첫 일주일',
  reward: { money: 10000 },
  steps: [
    {
      id: 'gate', title: '정문에서 만난 선배',
      goal: '정문 앞 [송윤 선배]에게 말을 걸어 보세요',
      target: 'npc:senior', on: { talk: 'senior' }, reward: { xp: 20 },
      talk: { senior: [
        { who: 'senior', text: ({ name }) => `어서 와! ${name} 맞지? 나는 새내기 도우미 송윤이야.` },
        { who: 'senior', text: '시립대는 1918년에 경성공립농업학교로 시작했어. 백 년이 넘은 학교지.' },
        { choice: [
          { label: '백 년이요? 생각보다 오래됐네요', lines: [{ who: 'senior', text: '그치? 캠퍼스에 그때 지은 건물도 아직 남아 있어. 나중에 찾아봐.' }] },
          { label: '농업학교였다니 신기해요', lines: [{ who: 'senior', text: '응, 그래서 오래된 건물 이름에 농(農) 자가 들어간 게 있어. 경농관처럼.' }] },
        ] },
        { who: 'senior', text: '학교 마스코트는 이루매야. 상징동물인 장산곶매의 어린 매래. 캠퍼스 어딘가에 숨어 있을지도?' },
        { who: 'senior', text: '움직이는 건 WASD, 건물 앞에서 E를 누르면 들어갈 수 있어. M을 누르면 지도가 나오고.' },
        { who: 'senior', text: '먼저 대학본부에 가서 학생증부터 받아 와. 같은 과 동기도 만날 수 있을 거야!' },
      ] },
      learn: { text: '서울시립대는 1918년 경성공립농업학교로 시작했어요.' },
    },
    {
      id: 'idcard', title: '학생증과 첫 동기',
      goal: '[대학본부]에서 학생증을 받으세요',
      cast: { harin: 'hq' }, target: 'place:hq', on: { action: 'idcard' }, reward: { xp: 30, money: 10000 },
      already: ({ s }) => !!s.inv.idcard,
      idle: { harin: '너도 학생증 받으러 왔어? 대학본부 안에서 받으면 돼.' },
      after: [
        { who: 'harin', text: '어? 너도 방금 학생증 받았구나!' },
        { who: 'harin', text: ({ dept }) => `나는 명석이야. ${dept} 새내기! 혹시 너도?` },
        { choice: [
          { label: '응, 나도 같은 과야. 반가워!', set: { harinFriend: 2 }, lines: [{ who: 'harin', text: '진짜? 다행이다, 아는 사람이 하나도 없어서 떨렸거든.' }] },
          { label: '(어색하게) 아… 응, 안녕', set: { harinFriend: 1 }, lines: [{ who: 'harin', text: '하하, 나도 엄청 떨려. 앞으로 같이 다니자!' }] },
        ] },
        { who: 'harin', text: '참, 진짜 학생증은 우리WON뱅킹 앱으로 신청하고, 모바일ID 앱에 QR로 등록한대.' },
        { who: 'harin', text: '그 QR로 건물에도 들어가고 식권도 쓴대. 점심 먹으러 학생회관 갈래?' },
      ],
      learn: { text: '실제 학생증은 우리WON뱅킹 앱으로 신청하고, 모바일ID 앱의 QR로 건물 출입과 식권에 써요 (2025년 학교 안내).' },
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
      goal: '[T]를 눌러 시간표에서 수강신청을 해 보세요',
      on: { action: 'enroll' }, reward: { xp: 10 },
      already: ({ s }) => s.tt.list.length > 0,
      phone: { from: 'senior', text: '수강신청 했어? T 누르면 시간표 나와. 한 학기 17학점이 기본이고 9~20학점까지 담을 수 있어. 1학년은 글쓰기 과목이 필수니까 꼭 넣고! 모르겠으면 "추천 시간표" 눌러.', ms: 14000 },
      learn: { text: '한 학기 17학점이 기본이고 9~20학점까지 신청할 수 있어요. 직전 학기 평점이 3.50 이상이면 3학점을 더 담을 수 있고, 1학년은 글쓰기 과목이 필수예요.' },
    },
    {
      id: 'class', title: '첫 수업',
      goal: '시간표에 맞춰 [강의 건물]에서 첫 수업에 출석하세요',
      target: 'college', on: { action: 'class' }, reward: { xp: 40 },
      learn: { text: '수업일수의 4분의 3 이상 출석해야 성적을 받을 수 있어요 (2025년 학교 안내).' },
    },
    {
      id: 'team', title: '팀플 조원 구하기',
      goal: '강의실 앞에서 같은 수업을 듣는 [준서]에게 말을 걸어 보세요',
      cast: { junseo: 'college' }, target: 'npc:junseo', on: { talk: 'junseo' }, reward: { xp: 10 },
      phone: { from: 'harin', text: '수업 어땠어? 교수님이 팀플 조 짜 오래! 강의실 앞에 있는 준서도 같은 수업이래. 말 걸어 봐!' },
      talk: { junseo: [
        { who: 'junseo', text: '어, 같은 수업 듣지? 나 준서야. 혹시 팀플 조 정했어?' },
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
      goal: '[중앙도서관]에서 명석, 준서와 팀플을 준비하세요 (공부하기)',
      cast: { harin: 'lib', junseo: 'lib' }, target: 'place:lib', on: { action: 'study', place: 'lib' }, reward: { xp: 40 },
      idle: {
        harin: '왔어? 안에 들어가서 같이 공부하자.',
        junseo: '3층에 노트북열람실이랑 스터디룸이 있대. 팀플할 땐 스터디룸이 딱이야.',
      },
      after: [
        { who: 'junseo', text: ({ flags }) => `오늘 꽤 많이 했다. ${flags.teamRole ? `${flags.teamRole} 맡아 줘서 고마워!` : '고생했어!'}` },
        { who: 'harin', text: '3층에 노트북열람실이랑 스터디룸이 있어서 팀플하기 좋더라.' },
        { who: 'harin', text: '아, 송윤 선배가 하늘못에서 보자고 연락 왔어. 같이 가자!' },
      ],
      learn: { text: '중앙도서관은 줄여서 "중도"라고 불러요. 3층에 노트북열람실과 스터디룸이 있어요.' },
    },
    {
      id: 'pond', title: '하늘못에서 돌아보는 첫 주',
      goal: '[하늘못]에서 송윤 선배와 명석을 만나세요',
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
        { who: 'senior', text: '봄엔 저 수양벚나무가 진짜 예뻐. 그때 꼭 다시 와 봐.' },
        { who: 'senior', text: ({ name }) => `${name}, 이제 진짜 시립대생이네. 앞으로 남은 학기도 파이팅!` },
      ] },
      learn: { text: '하늘못은 학생들 사이에서 "배봉탕"이라는 별명으로도 불려요. 봄에는 수양벚나무가 유명해요.' },
    },
  ],
};
