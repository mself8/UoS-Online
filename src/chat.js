// 우리 과 단톡방 (docs/구현계획.md 1-5 '동기 관계와 단톡방': 휴대폰 채팅 모양, 특정 앱 모양은 아님).
// 입학식이 끝나면 방장 윤다경이 초대한다 (story_ceremony.js). 💬 단추나 P 키로 열면 휴대폰 화면으로 빨려 들어가듯 커진다.
//   - 동기들이 하루 몇 번 말을 올린다. 방장은 학사달력 날짜에 맞춰 공지를 올린다 (날짜는 2026학년도 학사달력, 조사 파일 student_info.md 1장)
//   - 번개: 이틀에 한 번쯤 오후에 "오늘 19 콜?" 같은 초대가 온다. '콜!' 하면 그 가게로 길 안내, 모이는 시각 앞뒤로 가게 앞에서 E → 모임 자리 (meetup.js)
//   - 개인 메시지: 이야기 퀘스트의 휴대폰 메시지(story.phone)도 여기에 남는다
// 기록은 저장 파일(s.chat)에: log(단톡방), dm(개인), q(올릴 차례를 기다리는 말), inv(지금 번개가 log 의 몇 번째인지)
import { CAST } from './story_freshman.js';
import { MEETS, placeOf, runMeetup } from './meetup.js';
import { dateOfDay } from './season.js';
import { placeCard } from './placeinfo.js';
import { hangangDay, runHangang } from './story_hangang.js';
import { runBirthday } from './story_bday.js';
import { nightName } from './story_night.js';
import { drillNotices, syncDrillAction } from './story_army.js';
import { eventOf, examWeek } from './events.js';
import { ttCredits, bookCourse } from './content.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GROUP = ['harin', 'jungin', 'dakyung', 'junseo', 'seyeon', 'kjunho', 'junsang', 'yeojun', 'taehun', 'jeongbeom', 'jiwoo', 'seongju', 'janghyun', 'seohyun'];
const DAYS = '월화수목금토일';
const wa = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '과' : '와'; }; // 받침 있으면 '과'
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const TERM = 112; // 한 학기 = 게임 112일 (season.js)
// 내 생일을 챙기는 날인가: 'day' 생일 당일, 'late' 생일이 방학(게임 달력에 없는 날)이었으면 다음 학기 개강 날 (사용자 2026-12-08 "생일 버그 고쳐줘").
//   첫 학기 개강 날(입학식, d = 0)은 아직 서로 모르는 사이라 늦은 생일을 챙기지 않는다. 날짜는 월*100+일로 견줘서 2월 29일도 방학 쪽에 들어간다
export function bdayIs(bd, d) {
  if (!bd) return null;
  const k = (x) => x.month * 100 + x.date, b = bd.m * 100 + bd.d, t = k(dateOfDay(d));
  if (b === t) return 'day';
  if (d === 0 || d % 112) return null;
  const p = k(dateOfDay(d - 1)); // 지난 학기 마지막 날
  return (p < t ? p < b && b < t : b > p || b < t) ? 'late' : null;
}
const hm = (t) => { const m = Math.floor(t % 1440), h = Math.floor(m / 60); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(m % 60).padStart(2, '0')}`; };
const hhmm = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

// 방장 공지 (월-일 → 말). 2026학년도 학사달력 (student_info.md 1-1, 1-2)
const NOTICES = {
  '3-3': ['📢 공지: 오늘부터 3/9까지 수강신청 확인·변경 기간! 시간표 한 번 더 확인하기'],
  '3-5': ['📢 아프면 학생회관 2층 보건소! 학생증 있으면 진료랑 상담이 무료래'],
  '3-6': ['📢 우리 과 학생회 집행부 모집 중! 관심 있으면 학생회관 과방으로 면접 보러 오래 (서브 퀘스트 · 학생회 면접)'], // story_club.js (사용자 2026-12-09)
  '3-18': ['📢 공지: 수강신청 취소는 3/18~3/20! 취소 안 하고 그냥 안 나가면 F래 😱'],
  '4-13': ['📢 다음 주(4/20~)는 중간고사 주간! 시험은 시간표 수업 시간에 그 강의실에서 봐. 전날 도서관 밤샘 각 📚'],
  '4-27': ['📢 오늘이 수업일수 2/4! 중간고사 다들 고생했어 🎉'],
  '5-1': ['📢 오늘 5월 1일 개교기념일 🎂'],
  '5-19': ['📢 공지: 5/19~5/25 보강주간! 휴일로 빠진 수업 보강이 있을 수 있어'],
  '6-8': ['📢 공지: 다음 학기 교내장학 1차 신청 6/8~6/12, 이루넷 → 장학 → 장학금신청', '📢 다음 주(6/15~)는 기말고사! 기말 끝나야 성적 나와. 출석 3/4 안 되면 F니까 조심 😱'],
  '6-15': ['📢 이번 주 기말고사! 시간표 수업 시간에 그 강의실에서 봐. 다들 화이팅 📚'],
  '9-1': ['📢 2학기 개강! 9/7까지 수강신청 확인·변경 기간이야'],
  '9-17': ['📢 공지: 수강신청 취소 9/17~9/21! 안 나가면 F 되는 거 잊지 말기'],
  '10-13': ['📢 다음 주(10/20~)는 중간고사 주간! 시험은 시간표 수업 시간에 그 강의실에서 봐 📚'],
  '10-26': ['📢 수업일수 2/4! 중간고사 끝… 다들 살아 있지?'],
  '11-17': ['📢 공지: 11/17~11/23 보강주간'],
  '12-7': ['📢 공지: 다음 학기 교내장학 1차 신청 12/7~12/11', '📢 다음 주(12/15~)는 기말고사! 기말 끝나야 성적 나와 📚'],
  '12-15': ['📢 기말고사 12/15~12/21 마지막까지 화이팅 📚'],
};
// 하루 수다 (아무 동기나). [시각(시), 말, 답하는 말]
const CHATTER = [
  [8.7, '1교시 지각할 것 같아 ㅠㅠ 뛰는 중', 'ㅋㅋㅋ 언덕 조심해'],
  [11.6, '오늘 학식 뭐 나와?', '식단표 보니까 맛있어 보이던데!'],
  [13.2, '점심 먹고 나니까 너무 졸리다…', '나도 ㅠ 커피 수혈하러 간다'],
  [15.5, '중도 3층 자리 많아?', '창가 쪽 비어 있어!'],
  [17.4, '팀플 조 다들 정해졌어?', '난 아직… 같이 할 사람?'],
  [22.5, '과제 몇 시까지야??', '자정까지! 서둘러'],
  [10.2, '하늘못 오리 봤어? 귀여움 주의', '사진 찍었다 ㅋㅋ'],
  [16.4, '배봉산 올라가 본 사람? 야경 좋대', '주말에 같이 가자!'],
  // 나무위키 '서울시립대학교' 캠퍼스·이야기·주변 상권 문단에서 (2026-12-09)
  [10.6, '하늘못 오리 이름 봉덕이래 ㅋㅋ', '주말엔 안 보여서 공무원 오리라던데'],
  [14.8, '건공이 팬 단톡방 들어갔는데 400명쯤 있어', '우리 과 단톡방보다 크네 ㅋㅋ'],
  [12.1, '정문 앞 기사식당 솥밥 먹어 본 사람?', '오 오늘 점심 거기 가자'],
  [18.2, '후문 럭키식당 부대찌개 아는 사람', '오래된 집이래! 다음에 같이 가자'],
];
const REPLIES = ['나도 콜', '콜콜', '나 갈래!', '나도 끼워 줘', '오 좋아'];
// 내가 친 말에 동기들이 다는 답 (단톡방·개인 톡방). 물음이면 ASK 에서
// 답장: 보낸 말에 든 낱말로 주제를 골라 답한다. 맞는 주제가 없으면 무슨 말에도 어색하지 않은 답만
// (사용자 2026-12-07 "친구들에게 메시지 보내면 좀 이상한 딴소리": 전엔 말과 상관없이 '고마워 😊', '헐 진짜?' 등을 골랐다)
const ROOM_RE = ['ㅋㅋㅋㅋ', 'ㅎㅎ', '👍', 'ㅇㅇ', '오오'];
const DM_RE = ['응응', 'ㅋㅋ 그렇구나', '아하 ㅎㅎ', '나중에 학교에서 얘기하자!'];
const ASK = ['음… 잘 모르겠어 ㅋㅋ', '글쎄? 나도 잘 모르겠다', '내일 학교에서 얘기하자'];
const TOPICS = [
  [/뭐\s*해|머\s*해|뭐\s*하/, ['나 지금 도서관이야', '그냥 누워 있어 ㅋㅋ', '과제하는 중 ㅠ']],
  [/어디/, ['나 학교!', '집이야 ㅋㅋ', '회기역 쪽이야']],
  [/언제/, ['음 이번 주 중에?', '시간표 보고 말해 줄게!']],
  [/안녕|하이|ㅎㅇ|반가/, ['안녕 ㅎㅎ', 'ㅎㅇㅎㅇ', '오 안녕!']],
  [/고마|땡큐|ㄱㅅ|감사/, ['ㅎㅎ 뭘', '별말씀을 ㅋㅋ', '응응 언제든!']],
  [/미안|ㅈㅅ|죄송/, ['괜찮아 ㅎㅎ', '에이 신경 쓰지 마']],
  [/밥|배고|점심|저녁|먹자|먹을|학식|치킨|맛집|카페|커피/, ['나도 배고파 ㅠ', '학식 가자!', '뭐 먹지? 회기 쪽 갈까', '좋아 같이 먹자']],
  [/과제|레포트|리포트|숙제|팀플/, ['과제 진짜 많다 ㅠ', '나도 아직 시작도 못 했어', '같이 도서관 갈래?']],
  [/시험|중간|기말|공부|학점/, ['시험 망할 것 같아 ㅠ', '도서관 가서 같이 공부하자', '화이팅 💪']],
  [/수업|강의|출석|교수|휴강/, ['수업 너무 졸려 ㅠ', '출석은 꼭 챙기자', '그 수업 어렵더라']],
  [/졸려|피곤|힘들|지쳐|지친/, ['ㅠㅠ 오늘은 일찍 자', '고생했어 😢', '나도 체력 바닥이야']],
  [/잘\s*자|굿나잇|ㅂㅂ|바이|내일\s*봐/, ['잘 자~', '응 내일 봐!', '굿나잇 🌙']],
  [/놀자|놀러|술|한잔|노래방|피시방|pc방|게임/i, ['좋아 언제?', '콜!', '이번 주는 좀 바빠 ㅠ 다음에!']],
  [/사랑|좋아해|보고\s*싶/, ['ㅋㅋㅋ 갑자기?', '부끄럽게 왜 그래 ㅋㅋ']],
  [/ㅠ|ㅜ|슬퍼|우울|속상/, ['무슨 일 있어? ㅠ', '힘내!! 💪']],
  [/ㅋㅋ|ㅎㅎ|웃기/, ['ㅋㅋㅋㅋ', 'ㅋㅋㅋ 웃기다', 'ㅎㅎ']],
];
const replyTo = (text, fallback) => { const T = TOPICS.find(([re]) => re.test(text)); return pick(T ? T[1] : fallback); };

export class Chat {
  constructor(game) {
    this.g = game;
    this.on = false;
    this.tab = 'list'; // list: 대화방 목록, room: 단톡방, dm:<id>: 그 사람과 개인 톡방 (카톡처럼, 사용자 2026-12-07)
    this.acc = 0;
    $('story').insertAdjacentHTML('beforeend', `
      <div id="chat" class="hidden"><div class="ph">
        <div class="ph-top"><span id="ph-clock"></span><span>📶 🔋</span></div>
        <div class="ph-head"><button class="ph-x" type="button" aria-label="닫기">‹</button><b id="ph-title"></b><small id="ph-count"></small></div>
        <div id="ph-log"></div>
        <div class="ph-in" id="ph-in"><input id="ph-text" maxlength="200" placeholder="메시지 입력" autocomplete="off"><button type="button" id="ph-send">전송</button></div>
        <div class="ph-foot" id="ph-foot"></div>
      </div></div>`);
    $('chat').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (e.target.id === 'chat') return this.close();
      if (b?.classList.contains('ph-x')) return this.tab === 'list' ? this.close() : this.go('list');
      if (b?.dataset.room) return this.go(b.dataset.room);
      if (b?.id === 'ph-send') return this.send();
      if (b?.dataset.go) this.answer(true);
      if (b?.dataset.no) this.answer(false);
    });
  }
  get c() { return this.g.s.chat; }
  // 내가 말 넣기 (사용자 2026-12-07 "단톡방에서 내가 대화할 수 있으면 좋겠어"): 입력 칸 Enter (한글 조합 중엔 기다림)
  bindInput() {
    if (this.inBound) return;
    this.inBound = true;
    $('ph-text').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); this.send(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); this.go('list'); }
      // P 로 닫기 (사용자 2026-12-10 "M 처럼 Q·P 도 다시 누르면 닫게"): 대화방에선 글 칸에 커서가 있어 P 가 글자로 들어간다. 칸이 비었을 때만 닫는다 (한글 입력 중 남은 'ㅔ' 는 지운다)
      else if (e.code === 'KeyP' && !e.target.value && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); this.close(); setTimeout(() => { e.target.value = ''; }, 0); }
    });
  }
  go(tab) { this.tab = tab; this.render(); if (tab !== 'list' && !this.g.input.isTouch) setTimeout(() => $('ph-text')?.focus(), 30); }
  send() {
    const el = $('ph-text'), text = el.value.trim(), c = this.c, s = this.g.s;
    if (!text || !c || this.tab === 'list') return;
    el.value = '';
    const ask = /[?？]$/.test(text);
    if (this.tab === 'room') {
      this.post('me', text);
      const A = pick(GROUP), B = pick(GROUP.filter((o) => o !== A));
      setTimeout(() => { if (this.c) this.post(A, replyTo(text, ask ? ASK : ROOM_RE)); }, 1200 + Math.random() * 1500);
      if (Math.random() < 0.4) setTimeout(() => { if (this.c) this.post(B, pick(ROOM_RE)); }, 3200 + Math.random() * 2000);
    } else {
      const id = this.tab.slice(3);
      c.dm.push({ f: 'me', to: id, x: text, t: s.t });
      this.render();
      if (CAST[id]) setTimeout(() => { if (this.c) this.dm(id, replyTo(text, ask ? ASK : DM_RE)); }, 1500 + Math.random() * 2000);
    }
  }
  // 개인 톡방 목록: 말을 주고받은 사람마다 (마지막 말 순)
  dmRooms() {
    const c = this.c, last = new Map();
    for (const e of c.dm) { const id = e.f === 'me' ? e.to : e.f; if (id) last.set(id, e); }
    return [...last.entries()].sort((a, b) => b[1].t - a[1].t);
  }
  dmUnread(id) { const c = this.c; return Math.max(0, c.dm.filter((e) => e.f === id).length - ((c.dmRead ||= {})[id] || 0)); }
  roomUnread() { const c = this.c; return c.log.slice(c.read).filter((e) => e.f !== 'me' && e.f !== 'sys').length; }

  // ---------------------------------------------------------- 들어가기·올리기
  // 입학식이 끝나면 방장이 초대한다 (예전 저장으로 입학식을 이미 지났으면 조용히 들어간다)
  join(quiet = false) {
    const g = this.g, s = g.s;
    if (s.chat) return;
    s.chat = { log: [], dm: [], q: [], read: 0, inv: null, last: g.day, n: 0 };
    this.sys(`${CAST.dakyung.name}님이 ${s.name}님을 초대했어요.`);
    const t = s.t;
    const hi = [
      ['dakyung', '다들 입학 축하해 🎉 여기가 우리 과 단톡방이야!'],
      ['harin', `${s.name} 들어왔다! 아까 입학식 옆자리 ㅎㅎ`],
      ['jungin', '반가워!! 응원단 공연 최고였다'],
      ['seyeon', '안녕하세요 26학번 박세연입니다 😊'],
      ['taehun', '벌써 내일 개강이라니…'],
      ['dakyung', '📢 공지: 학생증은 대학본부에서! 시간표는 미리 꼭 확인하기'],
    ];
    hi.forEach(([f, x], i) => this.queue(t + 1 + i * 1.5, f, x));
    if (!quiet) g.toast(`💬 ${this.title()}에 들어왔어요 (${g.input.isTouch ? '메뉴의 단톡방' : 'P'})`, 'gold');
    this.badge();
  }
  title() { return `26학번 ${this.g.deptName()} 단톡방`; }
  sys(x) { this.c.log.push({ f: 'sys', x, t: this.g.s.t }); }
  queue(at, f, x, extra) { this.c.q.push({ at, f, x, ...extra }); this.c.q.sort((a, b) => a.at - b.at); }
  post(f, x, extra = {}) {
    const c = this.c, e = { f, x, t: this.g.s.t, ...extra };
    if (!c) return; // 아직 단톡방에 안 들어갔으면 (예: 1장 전에 시대네컷) 글을 남기지 않는다
    c.log.push(e);
    if (c.log.length > 160) { const cut = c.log.length - 160; c.log.splice(0, cut); c.read = Math.max(0, c.read - cut); if (c.inv != null) c.inv -= cut; if (c.inv < 0) c.inv = null; }
    if (this.on) { if (this.tab === 'room' || this.tab === 'list') this.render(); }
    else if (f !== 'me' && f !== 'sys') this.g.story.phone({ from: f, text: x, head: this.title(), chat: true, ms: 5000 });
    this.badge();
    return c.log.length - 1;
  }
  // 이야기 퀘스트 휴대폰 메시지를 개인 메시지 칸에 남긴다
  dm(from, text, extra) {
    const c = this.c;
    if (!c) return;
    c.dm.push({ f: from, x: text, t: this.g.s.t, ...extra }); // extra.place = 장소 카드 (placeinfo.js)
    if (c.dm.length > 300) { const o = c.dm.shift(); if (c.dmRead?.[o.f]) c.dmRead[o.f]--; }
    if (this.on && (this.tab === `dm:${from}` || this.tab === 'list')) this.render();
    this.badge();
  }

  // ---------------------------------------------------------- 하루 일정
  // 새 날 (game.rollDaily): 공지, 수다, 번개 초대를 오늘 시각에 줄 세운다
  daily() {
    const g = this.g, c = this.c;
    syncDrillAction(g); // 예비군 버스 단추 (story_army.js): 불러온 뒤에도 대강당에 있게
    if (!c || c.rolled === g.day) return; // 불러오기마다 rollDaily 가 다시 불려도 하루 한 번
    c.rolled = g.day;
    drillNotices(g, g.day); // 학생예비군 문자 (story_army.js)
    const d = g.day, base = d * 1440, dt = dateOfDay(d), key = `${dt.month}-${dt.date}`;
    for (const x of NOTICES[key] || []) this.queue(base + 8 * 60 + 20 + Math.random() * 40, 'dakyung', x, { keep: true });
    // 총MT·전농체전·트로이카는 날짜 없이 주 퀘스트 차례에 장소로 (그 단계에 닿을 때 game.js completeQuest 가 한 번 알린다)
    // 학사 (uoslife.js): 개강 날 등록금 고지서, 11주차 첫날 국가장학금 신청 기간
    const tday = d % 112;
    if (tday === 0) this.queue(base + 9 * 60, 'dakyung', '🧾 이번 학기 등록금 고지서 나왔대! 가방 → 📱 학교생활에서 장학금 빠진 금액 확인해 봐', { keep: true });
    if (tday === 70) this.queue(base + 9 * 60 + 5, 'dakyung', '💰 다음 학기 국가장학금 신청 기간이야 (13주차까지)! 안 하면 교내 경제지원장학도 못 받는대. 가방 → 📱 학교생활', { keep: true });
    // 팀플 발표 날 아침 (story_team.js): 준호가 단톡방에 (팀플 조 단톡은 따로 없어서 과 단톡에)
    const T = g.s.flags?.team;
    // 정송윤 선배 개인 톡 (사용자 2026-12-09 피드백 아이디어: 교과서 거래는 "퀘스트 말고 선배가 알려주는 식", 튜터링은 "선배가 언급만"):
    //   개강 다음 날 전공책은 에타 책방에서 중고로 먼저, 첫 학기 3주차 수업이 어려우면 튜터링. 에타 자유게시판의 전공책 값·대출 예약 글을 읽고 쓴 말 (원문은 옮기지 않음)
    if (tday === 1) this.queue(base + 10 * 60 + 30, 'senior', d < TERM ? '전공책은 새로 사면 꽤 비싸! 에타 책방에 선배들이 쓰던 1학년 전공책을 싸게 올리니까 먼저 찾아봐 📚 도서관에서 빌려도 되는데 인기 있는 책은 예약이 밀려 ㅠ'
      : '이번 학기 전공책도 에타 책방부터 찾아봐! 지난 학기에 다 본 책은 책방에 올려서 팔아도 되고 ㅎㅎ', { dm: true, keep: true });
    // 선배한테 교재 받기 (사용자 2026-12-10 아이디어 "선배한테 강의 교재 혹은 책 받기", story_book.js): 수강신청(9학점 이상)을 마친 다음 날 한 번.
    //   과목은 내 시간표에서 (content.js bookCourse), s.flags.book 에 적어 두고 장면에서 같은 과목을 건넨다. 받으러 가는 건 서브 퀘스트로
    const ob = !g.s.flags.book && g.s.side?.oldbook == null && ttCredits(g.s) >= g.catalog.rule.min && bookCourse(g.s);
    if (ob) {
      g.s.flags.book = { code: ob.code, name: ob.name };
      this.queue(base + 11 * 60 + 30, 'senior', `수강신청 끝났지? 내가 듣던 ${ob.name} 교재 물려줄게 📚 시간 될 때 중앙도서관 앞으로 와! (Q → 서브 퀘스트 '선배한테 교재 받기')`, { dm: true, keep: true });
    }
    // 첫 학기 3일째 와이파이, 5일째 LMS (사용자 2026-12-10 신입생 정보 "웅 좋다 넣어줘")
    //   Member@UOS = 포털 아이디·비밀번호, 안드로이드는 EAP 방법 PEAP·2단계 인증 GTC https://cis.uos.ac.kr/ithelpdesk/html/network/wifi02.do?identified=anonymous
    //   LMS = uclass.uos.ac.kr, 앱은 '코스모스(Cosmos)'에서 학교 '서울시립대학교'를 고르고 포털 아이디로 https://cis.uos.ac.kr/ithelpdesk/html/started/foreign-sub8.do?identified=anonymous
    if (d === 2) this.queue(base + 12 * 60 + 30, 'senior', '학교 와이파이는 Member@UOS! 포털 아이디·비번으로 로그인하면 돼 📶 안드로이드는 EAP 방법 PEAP, 2단계 인증 GTC로 골라야 붙어', { dm: true, keep: true });
    if (d === 4) this.queue(base + 21 * 60, 'senior', '온라인 강의랑 과제는 uclass에 올라와! 폰에는 코스모스 앱 깔고 학교를 서울시립대학교로 고르면 돼 📱', { dm: true, keep: true });
    // 시험 기간 과방 밤샘 (story_club.js, 사용자 2026-12-09 '시험 기간 과방 밤샘'): 시험 주간 첫날 저녁 동기가 같이 밤샐 사람을 찾는다
    if (examWeek(d) && !examWeek(d - 1)) this.queue(base + 19 * 60 + 40, this.friend(), '오늘 과방에서 밤샐 사람~ 시험 기간이라 과방 24시간 열려 있대 ☕ (학생회관 🚪 과방·동아리방)', { keep: true });
    // 짝선짝후 (story_jjak.js, 사용자 2026-12-10 "넣어줘"): 1학년 1학기 첫 주에 방장이 매칭 소식, 2학년 1학기엔 거꾸로 짝후배. 만나는 건 서브 퀘스트로
    if (d === 3) this.queue(base + 12 * 60 + 10, 'dakyung', '📢 학생회에서 짝선짝후 매칭했대! 짝선배가 우리 과 건물에 힌트를 남겨 뒀대 ㅋㅋ (Q → 서브 퀘스트 \'짝선배 찾기\')', { keep: true });
    if (d === 2 * TERM + 3) this.queue(base + 12 * 60 + 10, 'dakyung', '📢 이번엔 우리가 짝선배다!! 짝후배 매칭 결과 나왔대. 우리 과 건물에서 새내기 짝후배 만나 봐 (Q → 서브 퀘스트 \'짝후배 맞이하기\')', { keep: true });
    // ○○인의 밤 (story_night.js, 사용자 2026-12-10): 1학년 2학기 11월 17일(월)에 방장이 알린다. 가는 건 서브 퀘스트로
    if (d === TERM + 77) this.queue(base + 12 * 60 + 20, 'dakyung', `🌙 이번 주에 ${nightName(g.deptName())} 한대! 자작마루 소강당에서 공연이랑 시상식 있어 (Q → 서브 퀘스트 '우리 과의 밤')`, { keep: true });
    if (d === 15) this.queue(base + 20 * 60 + 30, 'senior', '수업 따라가기 힘든 과목 있으면 튜터링도 알아봐! 그 과목 잘하는 선배가 몇 명 모아서 같이 봐 주는 거야. 모집 공고는 학교 공지에 올라와 (학생회관 📌 공지 게시판)', { dm: true, keep: true });
    if (T && !T.done && T.day === d) this.queue(base + 8 * 60 + 10, 'junseo', `오늘 ${T.course} 강의실 가서 우리 조 발표하자! 떨지 말고 하던 대로 💪`, { keep: true });
    const bk = bdayIs(g.s.birthday, d); // 내 생일 (새 게임에서 고름): 아침에 동기들 축하. 방학 중 생일은 개강 날에 늦게
    if (bk) {
      const late = bk === 'late';
      this.queue(base + 8 * 60 + 5, 'dakyung', late ? `🎂 방학 때 ${g.s.name} 생일이었대!! 늦었지만 다들 축하해 줘 🎉` : `🎂 오늘 ${g.s.name} 생일이래!! 다들 축하해 줘 🎉`, { keep: true });
      ['harin', 'seyeon', 'jungin'].forEach((f, i) => this.queue(base + 8 * 60 + 7 + i * 2, f, (late ? ['늦었지만 생일 축하해!! 🎂', '방학 때 생일이었어? 늦은 생축 🥳', '늦은 HBD!! 맛있는 거 먹어 🍰'] : ['생일 축하해!! 🎂', '생축생축 🥳 오늘 하루 행복해!', 'HBD!! 맛있는 거 먹어 🍰'])[i], { keep: true }));
      // 저녁 깜짝 파티 초대 (story_bday.js): 명석이 부르고, 정인과 친한 동기 하나가 같이 준비한다. 다른 번개보다 먼저 자리를 잡는다
      if (c.inv == null) { c.bday = d; this.queue(base + 16 * 60 + 30, 'harin', MEETS.bday.ask[0], { inv: { kind: 'bday', who: ['harin', 'jungin', this.friend(['harin', 'jungin'])], at: base + MEETS.bday.hour * 60 } }); }
    }
    if (Math.random() < 0.55) {
      const [h, x, y] = pick(CHATTER), a = pick(GROUP), b = pick(GROUP.filter((o) => o !== a));
      const at = base + h * 60 + Math.random() * 20;
      this.queue(at, a, x); this.queue(at + 2 + Math.random() * 4, b, y);
    }
    // 번개: 개강 다음 날 첫 번개, 그 뒤로 이틀에 한 번쯤 (기말 주간은 쉰다)
    const termDay = d % 112, term = Math.floor(d / 112);
    // 수업 째고 한강: 봄 학기 6주차 수요일 낮 (story_hangang.js). 한 학기에 한 번
    if (c.bday === d) { /* 생일 파티 날엔 다른 번개를 안 연다 */ } else if (c.inv == null && term % 2 === 0 && d === hangangDay(term) && c.hangang !== term) {
      const A = this.friend(), B = this.friend([A]), C = this.friend([A, B]);
      this.queue(base + 12 * 60 + 40, A, MEETS.hangang.ask[0], { inv: { kind: 'hangang', who: [A, B, C], at: base + MEETS.hangang.hour * 60 } });
      c.hangang = term; c.last = d;
    } else if (c.inv == null && termDay >= 59 && termDay <= 61 && c.hof !== term) {
      // 일일호프 (meetup.js MEETS.hof, 사용자 2026-12-09 "일일호프 넣자"): 학기마다 한 번, 중간고사 다음 주(9주차) 방장이 단톡방에. 번개가 잡혀 있던 날이면 다음 날
      const B = this.friend(['dakyung']), C = this.friend(['dakyung', B]);
      this.queue(base + 12 * 60 + 30, 'dakyung', MEETS.hof.ask[0], { inv: { kind: 'hof', who: ['dakyung', B, C], at: base + MEETS.hof.hour * 60 } });
      c.hof = term; c.last = d;
    } else if (c.inv == null && c.jujeom !== Math.floor(d / 224) && eventOf(d, false, g.s) === 'festival') {
      // 축제 학과 주점 (MEETS.jujeom, 사용자 2026-12-09 "축제 때 학과 부스 주점"): 대동제 날짜나 주 퀘스트 '대동제 마지막 밤' 차례에 한 해 한 번. 무대 공연(밤 9시) 앞
      const B = this.friend(['dakyung']), C = this.friend(['dakyung', B]);
      this.queue(base + 16 * 60 + 30, 'dakyung', MEETS.jujeom.ask[0], { inv: { kind: 'jujeom', who: ['dakyung', B, C], at: base + MEETS.jujeom.hour * 60 } });
      c.jujeom = Math.floor(d / 224); c.last = d;
    } else if (c.inv == null && termDay >= 1 && termDay < 98 && (termDay === 1 || (d - c.last >= 2 && Math.random() < 0.6))) {
      const kinds = Object.keys(MEETS).filter((k) => !MEETS[k].special), kind = kinds[c.n % kinds.length];
      const m = MEETS[kind], A = this.friend(), B = this.friend([A]), C = this.friend([A, B]);
      this.queue(base + (14 + Math.random() * 3) * 60, A, pick(m.ask), { inv: { kind, who: [A, B, C], at: base + m.hour * 60 } });
      c.last = d;
    }
  }
  // 번개에 부를 동기: 친한 사람일수록 자주 (이미 고른 사람 빼고)
  friend(not = []) {
    const B = this.g.s.bonds || {}, list = GROUP.filter((o) => !not.includes(o));
    const w = list.map((o) => 1 + (B[o] || 0)), sum = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i];
    return list[0];
  }

  // ---------------------------------------------------------- 매 프레임 (game.update, 1초마다)
  update(dt) {
    const g = this.g, s = g.s;
    if (!s.chat) { if (s.quest > 0) this.join(true); return; }
    if ((this.acc += dt) < 1) return;
    this.acc = 0;
    const c = this.c;
    while (c.q.length && c.q[0].at <= s.t) {
      const e = c.q.shift();
      if (s.t - e.at > 180 && !e.inv && !e.keep) continue; // 잠·긴 시간 건너뛰기로 세 시간 넘게 밀린 수다는 버린다 (학사 공지·생일 축하는 남긴다)
      if (e.inv) {
        if (c.inv != null || s.t > e.inv.at - 30) continue; // 이미 다른 번개가 있거나 너무 늦게 왔다
        const i = this.post(e.f, e.x, { inv: { ...e.inv, st: 'open' } });
        c.inv = i;
        // 다른 동기 둘이 콜
        e.inv.who.slice(1).forEach((f, k) => this.queue(s.t + 3 + k * 4 + Math.random() * 3, f, pick(REPLIES)));
      } else if (e.dm) this.g.story.phone({ from: e.f, text: e.x }); // 개인 톡 (선배 팁): 휴대폰 알림 + 개인 톡방
      else this.post(e.f, e.x);
    }
    // 번개가 지나갔다
    const inv = this.invite();
    if (inv && !inv.quest && !inv.main && s.t > inv.at + 90) { // main: 주 퀘스트 종강총회는 늦어도 그대로 (사용자 2026-12-07)
      if (inv.st === 'go') { this.post(inv.who[0], '어디야? 다음 번개엔 꼭 와 ㅠㅠ'); if (g.dest?.meet) g.clearDest(); }
      inv.st = inv.st === 'go' ? 'miss' : inv.st === 'open' ? 'past' : inv.st;
      c.inv = null; c.n++;
      g.refreshHUD();
    }
  }
  invite() { const c = this.c; return c && c.inv != null ? c.log[c.inv]?.inv : null; }

  // 번개 답: 콜이면 가게로 길 안내
  answer(go) {
    const g = this.g, inv = this.invite();
    if (!inv || inv.st !== 'open') return;
    const m = MEETS[inv.kind];
    inv.st = go ? 'go' : 'no';
    this.post('me', go ? '콜! 나도 갈래' : '이번엔 패스 ㅠ 다음에 갈게!');
    if (go) {
      this.queue(g.s.t + 1.5, inv.who[0], `오케이! ${m.name} ${hhmm(m.hour)}에 봐 👍`);
      this.route();
      g.toast(`${m.icon} ${m.name} 번개 ${hhmm(m.hour)} · 길 안내를 켰어요`, 'gold');
    } else {
      this.queue(g.s.t + 2, inv.who[0], 'ㅇㅋ 다음에 꼭 같이 가자!');
      this.c.inv = null; this.c.n++;
    }
    g.refreshHUD();
    this.render();
  }
  route() {
    const g = this.g, inv = this.invite(), P = inv && g.placeById[placeOf(MEETS[inv.kind])];
    if (!P) return;
    const d = g.dests?.find((o) => o.name === P.name) || { name: P.name, x: P.spot[0], z: P.spot[1] };
    g.setDest({ ...d, meet: true });
  }
  // HUD 퀘스트 칸 한 줄 (콜 한 번개)
  sideLine() {
    const inv = this.invite();
    if (!inv || inv.st !== 'go') return null;
    const m = MEETS[inv.kind];
    const now = inv.quest || inv.now;
    return { title: `⚡ 번개: ${m.name} ${now ? '지금 바로' : hhmm(m.hour)}`, desc: `${inv.who.map((o) => CAST[o].name).join(', ')}${wa(CAST[inv.who[inv.who.length - 1]].name)} 번개. ${now ? '' : '시간 맞춰 '}가게 앞 파란 원으로 가요` };
  }
  // 가게 앞 (game.checkZones): 모이는 시각 한 시간 반 뒤까지. 한 시간 넘게 일찍 오면 그 시각까지 기다렸다가 모인다 (사용자 2026-12-07 "19 일찍 갔는데 왜 같이 안 먹지")
  zone() {
    const g = this.g, inv = this.invite();
    if (!inv || inv.st !== 'go' || (!inv.quest && !inv.main && g.s.t > inv.at + 90)) return null;
    const P = g.placeById[placeOf(MEETS[inv.kind])], p = g.player.pos;
    if (!P || Math.hypot(P.spot[0] - p.x, P.spot[1] - p.z) > 9) return null;
    const who = inv.who.map((o) => CAST[o].name.slice(-2)).join('·');
    if (g.s.t < inv.at - 60) return { kind: 'meet', text: `⚡ ${hhmm(MEETS[inv.kind].hour)} 번개까지 기다리기 (${who})` };
    return { kind: 'meet', text: `⚡ 번개 자리로 (${who})` };
  }
  // 번개 서브 퀘스트(19에서 삼겹살 …)를 수락하면 동기가 바로 휴대폰으로 연락한다. 시각 없이 '지금 바로', 가게에 가면 모임 (game.sideArrive)
  // (사용자 2026-12-07 "번개 톡 퀘스트 전체다, 퀘스트 수락하면 핸드폰으로 연락 오는 걸로 하자 그리고 바로 가면 되는". 예전엔 번개가 와야만 깨졌다)
  // quest 번개는 시간이 지나도 사라지지 않고, 퀘스트를 그만두면 접는다 (questDrop)
  questInvite(kind) {
    const g = this.g, c = this.c;
    if (!c) return;
    const cur = this.invite();
    if (cur?.kind === kind) { cur.quest = true; if (cur.st === 'open') this.answer(true); return; }
    if (cur) { cur.st = 'past'; c.inv = null; if (g.dest?.meet) g.clearDest(); }
    const bd = kind === 'bday'; // 생일 깜짝 파티: 명석이 부르고 정인이 같이 준비한다 (story_bday.js 는 명석이 케이크를 든다)
    const m = MEETS[kind], A = bd ? 'harin' : this.friend(), B = bd ? 'jungin' : this.friend([A]), C = this.friend([A, B]);
    const text = kind === 'hangang' ? '날씨 미쳤다 🌸 수업 째고 뚝섬 한강 갈 사람?? 지금 바로 회기역으로!' : bd ? '지금 학생회관 앞에서 잠깐 볼 수 있어? 줄 게 있어서 ㅎㅎ' : `${pick(m.ask)} 지금 바로 ${m.name} 앞으로 와!`;
    c.inv = this.post(A, text, { inv: { kind, who: [A, B, C], at: g.s.t, st: 'go', quest: true } });
    this.queue(g.s.t + 1, B, pick(REPLIES)); this.queue(g.s.t + 2, C, pick(REPLIES));
    g.refreshHUD();
  }
  questDrop(kind) {
    const inv = this.invite();
    if (!inv?.quest || inv.kind !== kind) return;
    inv.st = 'no'; this.c.inv = null; this.c.n++;
    this.post('me', '미안 ㅠ 오늘은 못 갈 것 같아!');
  }
  async meet(now) {
    const g = this.g;
    let inv = this.invite();
    if (inv && now && inv.kind !== now) { inv.st = 'past'; this.c.inv = null; inv = null; if (g.dest?.meet) g.clearDest(); } // 다른 번개는 접고 이 가게에서
    if (!inv && now === 'bday' && this.c && !this.busy) { this.questInvite('bday'); inv = this.invite(); } // 생일 퀘스트로 학생회관에 왔는데 부름이 없으면 (거절했으면) 명석이 다시 부른다
    if (!inv && now && this.c && !this.busy) { // 가게 앞에서 바로 부름: 내가 단톡방에 올리고 동기 셋이 온다
      const m = MEETS[now], A = this.friend(), B = this.friend([A]), C = this.friend([A, B]);
      inv = { kind: now, who: [A, B, C], at: g.s.t, st: 'go', now: true };
      this.c.inv = this.post('me', `지금 ${m.name} 앞인데 같이 먹을 사람? ⚡`, { inv });
      this.post(A, '콜!! 바로 갈게');
    }
    if (!inv || this.busy) return;
    this.busy = true;
    if (g.dest?.meet) g.clearDest();
    if (g.s.t < inv.at - 60) g.advance(inv.at - 10 - g.s.t); // 일찍 왔으면 모이는 시각 10분 전까지 기다린다
    const r = await (inv.kind === 'hangang' ? runHangang(g, inv) : inv.kind === 'bday' ? runBirthday(g, inv) : runMeetup(g, inv));
    const c = this.c;
    inv.st = 'done'; c.inv = null; c.n++;
    g.emit('action', { type: `meet_${inv.kind}` }); // 서브 퀘스트 (19에서 삼겹살 …), 주 퀘스트 종강총회
    c.q = c.q.filter((e) => e.at >= g.s.t); // 모임 동안 밀린 말은 버린다 (다음 날 아침에 어제 답장이 뒤늦게 뜨지 않게)
    // 다음 날 아침 단톡방
    const morning = (r.blackout ? g.day : g.day + 1) * 1440 + 9 * 60 + 10;
    const [A, B, C] = inv.who;
    if (r.blackout) {
      this.queue(Math.max(g.s.t + 2, morning), B, '어제 기억나? ㅋㅋㅋㅋ');
      this.queue(Math.max(g.s.t + 4, morning + 3), A, '📷 너 어제 이러고 있었음 ㅋㅋ (사진은 앨범에 넣어 둠)');
      this.queue(Math.max(g.s.t + 6, morning + 6), C, '물 많이 마셔 ㅠㅠ 해장은 학식으로');
    } else {
      this.queue(morning, A, '어제 재밌었다 ㅋㅋ 다음에 또 가자!');
      this.queue(morning + 4, C, '사진 잘 나왔더라 👍');
    }
    this.busy = false;
    g.refreshHUD();
    g.save();
  }

  // ---------------------------------------------------------- 화면
  badge() {
    const c = this.c, b = $('chat-badge'), btn = document.querySelector('[data-open="chat"]');
    btn?.classList.toggle('hidden', !c);
    if (!c || !b) return;
    const n = this.roomUnread() + this.dmRooms().reduce((a, [id]) => a + this.dmUnread(id), 0);
    b.textContent = n > 99 ? '99+' : n;
    b.classList.toggle('hidden', !n);
  }
  open(tab = 'list') {
    const g = this.g;
    if (!this.c || this.on || g.cineOpen || g.modalOpen || g.mapOpen) return;
    this.on = true; this.tab = tab === 'dm' ? 'list' : tab;
    this.bindInput();
    g.overlayOpen = true;
    $('st-phone').classList.add('hidden');
    $('chat').classList.remove('hidden', 'out');
    this.render();
  }
  close() {
    if (!this.on) return;
    this.on = false;
    $('ph-text')?.blur();
    this.badge();
    $('chat').classList.add('out');
    setTimeout(() => { if (!this.on) $('chat').classList.add('hidden'); }, 260);
    this.g.overlayOpen = false;
  }
  // 열려 있을 때 키 (game.update, 입력 칸 밖에서): Esc 뒤로(목록이면 닫기)·P 닫기, Enter 열린 번개에 콜 아니면 입력 칸으로
  keys() {
    const k = (a, b) => this.g.input.consume(a) || (b && this.g.input.consume(b));
    if (k('escape')) { if (this.tab === 'list') this.close(); else this.go('list'); }
    else if (k('p', 'ㅔ')) this.close();
    else if (k('enter')) { if (this.tab === 'room' && this.invite()?.st === 'open') this.answer(true); else if (this.tab !== 'list') $('ph-text')?.focus(); }
  }
  render() {
    const g = this.g, c = this.c, tab = this.tab, room = tab === 'room', list = tab === 'list', dmId = tab.startsWith('dm:') ? tab.slice(3) : null;
    $('ph-clock').textContent = g.timeText();
    $('ph-title').textContent = list ? '채팅' : room ? this.title() : CAST[dmId]?.name || dmId;
    $('ph-count').textContent = room ? GROUP.length + 1 : '';
    $('ph-in').classList.toggle('hidden', list);
    const el = $('ph-log');
    if (list) { // 대화방 목록: 단톡방, 그 아래 개인 톡방 (마지막 말 순)
      const row = (key, av, name, last, n) => `<button type="button" class="ph-room" data-room="${key}">${av}<span class="nm"><b>${esc(name)}</b><small>${esc(last ? (last.f === 'me' ? '나: ' : '') + (last.x || '') : '')}</small></span><span class="rt"><time>${last ? hm(last.t) : ''}</time>${n ? `<em>${n > 99 ? '99+' : n}</em>` : ''}</span></button>`;
      const lastRoom = [...c.log].reverse().find((e) => e.f !== 'sys');
      let html = row('room', '<i class="av grp">👥</i>', `${this.title()} ${GROUP.length + 1}`, lastRoom, this.roomUnread());
      for (const [id, last] of this.dmRooms()) {
        const def = CAST[id];
        html += row(`dm:${id}`, `<i class="av" style="background:${def?.color || '#888'}">${esc((def?.name || id).slice(-2, -1) || id.slice(0, 1))}</i>`, def?.name || id, last, this.dmUnread(id));
      }
      el.innerHTML = html;
      el.scrollTop = 0;
      $('ph-foot').textContent = g.input.isTouch ? '방을 누르면 들어가요 · ‹ 닫기' : '방을 누르면 들어가요 · Esc·P 닫기';
      return;
    }
    if (room) c.read = c.log.length;
    else (c.dmRead ||= {})[dmId] = c.dm.filter((e) => e.f === dmId).length;
    this.badge();
    const msgs = room ? c.log : c.dm.filter((e) => e.f === dmId || e.to === dmId);
    let html = '', lastDay = -1, lastF = null;
    for (const e of msgs) {
      const d = Math.floor(e.t / 1440);
      if (d !== lastDay) { const dt = dateOfDay(d); html += `<div class="ph-day">${dt.year}년 ${dt.month}월 ${dt.date}일 ${DAYS[d % 7]}요일</div>`; lastDay = d; lastF = null; }
      if (e.f === 'sys') { html += `<div class="ph-sys">${esc(e.x)}</div>`; lastF = null; continue; }
      const me = e.f === 'me', def = CAST[e.f], cont = lastF === e.f;
      lastF = e.f;
      const body = e.inv ? this.card(e.inv) : `<p>${esc(e.x)}</p>${e.place ? placeCard(e.place) : ''}`;
      html += `<div class="ph-msg${me ? ' me' : ''}${cont ? ' cont' : ''}">`
        + (me ? '' : `<i class="av" style="background:${def?.color || '#888'}">${esc((def?.name || e.f).slice(-2, -1) || '?')}</i>`)
        + `<div class="bd">${me || cont ? '' : `<b>${esc(def?.name || e.f)}</b>`}${e.inv ? `<p>${esc(e.x)}</p>` : ''}${body}</div><time>${hm(e.t)}</time></div>`;
    }
    if (!msgs.length) html = '<div class="ph-sys">아직 대화가 없어요</div>';
    el.innerHTML = html;
    el.scrollTop = el.scrollHeight;
    const inv = this.invite();
    $('ph-foot').textContent = room && inv?.st === 'open' ? (g.input.isTouch ? '번개에 답하려면 콜! 또는 다음에를 누르세요' : '콜! 단추 · 입력 칸 밖에서 Enter 콜 · Esc 목록')
      : g.input.isTouch ? '‹ 를 누르면 목록으로' : 'Enter 보내기 · Esc 목록으로';
  }
  card(inv) {
    const m = MEETS[inv.kind], d = Math.floor(inv.at / 1440);
    const when = d === this.g.day ? '오늘' : `${dateOfDay(d).month}/${dateOfDay(d).date}`;
    const state = { open: '', go: '✅ 간다고 했어요 · 지도에 길 안내 중', no: '이번엔 쉬기로 했어요', done: '🎉 다녀왔어요', miss: '⏰ 못 갔어요', past: '⏰ 지난 번개' }[inv.st] || '';
    return `<div class="ph-inv"><small>⚡ 번개</small><b>${m.icon} ${esc(m.name)}</b><span>${when} ${inv.now || inv.quest ? '지금 바로' : hhmm(m.hour)} · ${esc(inv.who.map((o) => CAST[o].name).join(', '))}</span>`
      + (inv.st === 'open' && this.invite() === inv ? `<div class="ph-btns"><button data-go="1" type="button" class="go${inv.main ? ' guide-main' : inv.quest ? ' guide-sub' : ''}">콜!</button><button data-no="1" type="button">다음에</button></div>` : `<em>${state}</em>`)
      + '</div>';
  }
}
