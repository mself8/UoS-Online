// 번개 모임 자리 (docs/구현계획.md 1-3 '모임 자리 — 테이블 장면', 2-B '19 삼겹살·파전 골목·봉구비어').
// 단톡방(chat.js)에서 '콜!' 한 번개 시간에 그 가게 앞에 가면 → 가게 안 작은 세트(cine.js setPiece)에서 동기들과 둘러앉는다.
// 흐름: 가게 이름 자막 → 테이블을 천천히 도는 카메라, 말하는 사람 비추기 → (19) 고기 뒤집기 → 잔 받기(술·음료 고르기) → 건배 타이밍
//   → 대화 고르기 → 술게임(주량 막대) → 단체 사진 → 계산(N빵) → 가게 앞으로, 두 시간 뒤.
//   주량 막대가 차면 화면이 흔들리고 흐려지다 눈이 감기듯 암전 → 다음 날 아침 기숙사 (단톡방에 "어제 기억나?"와 흐릿한 사진)
// 가게 자리·메뉴는 food_spots.js (네이버 플레이스). 1인 계산(cost)은 메뉴 값으로 어림잡은 게임 값이다.
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { randomLook } from './figure.js';
import { CAST } from './story_freshman.js';
import { FOOD_SPOTS } from './food_spots.js';
import { COLLEGES } from './content.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { takePhoto } from './photo.js';
import { wait } from './cine.js';
import { grill } from './eat_games.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const won = (n) => `₩${Math.round(n).toLocaleString('ko-KR')}`;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

// 번개 네 곳. place = content.js PLACES id (food_ + food_spots id), hour = 모이는 시각
export const MEETS = {
  ilgu: { spot: 'n1603223353', name: '일구19고깃집', short: '19', icon: '🥩', hour: 19, cost: 15000, table: 'grill', drink: '소주',
    ask: ['오늘 19 콜?', '19고깃집 통삼겹 먹으러 갈 사람!', '배고프다… 19 갈 사람 손'] },
  pajeon: { spot: 'n19873214', name: '버드나무파전', short: '파전', icon: '🥞', hour: 18.5, cost: 10000, table: 'pajeon', drink: '막걸리',
    ask: ['파전에 막걸리 땡긴다… 회기 파전골목 갈 사람?', '버드나무파전 콜?'] },
  bonggu: { spot: 'n1189862594', name: '봉구비어', short: '봉구비어', icon: '🍺', hour: 21, cost: 9000, table: 'beer', drink: '뿅맥',
    ask: ['과제 끝! 봉구비어 갈 사람', '봉구비어에서 뿅맥 한잔 ㄱㄱ'] },
  // 공사판 (아이디어: "공사판에서 술 먹다 필름 끊기기"). 한 사람 계산은 메뉴 값으로 어림잡은 게임 값
  //   명물은 요구르트 소주, 술게임은 어목조동 (사용자 2026-12-07 "공사판은 요구르트 소주를 먹는 거로 해줘 … 여기서 술게임 하자(어목조동 게임)")
  gongsa: { spot: 'n37021094', name: '공사판', short: '공사판', icon: '🍲', hour: 21, cost: 12000, table: 'pot', drink: '요구르트 소주',
    ask: ['오늘 공사판 콜? 요구르트 소주 땡긴다', '정문 공사판에서 요구르트 소주 한잔 할 사람!'] },
};
// 수업 째고 한강 (story_hangang.js): 번개처럼 초대·콜·길 안내를 쓰지만 모이는 곳은 회기역이고 장면은 따로. 번개 순서에는 안 든다 (special)
MEETS.hangang = { place: 'hoegi', name: '회기역 → 뚝섬 한강', short: '한강', icon: '🌸', hour: 15, special: true,
  ask: ['날씨 미쳤다 🌸 오후 수업 째고 뚝섬 한강 갈 사람?? 3시 회기역!'] };
// 생일 (story_bday.js): 내 생일 저녁, 명석이가 학생회관 앞으로 부른다 (깜짝 파티라 이름에 티를 내지 않는다)
MEETS.bday = { place: 'sc', name: '학생회관 앞 (명석이가 부름)', short: '학생회관', icon: '👀', hour: 19, special: true,
  ask: ['저녁 7시에 학생회관 앞에서 잠깐 볼 수 있어? 줄 게 있어서 ㅎㅎ'] };
// 종강총회 (story_end.js): 마지막 기말고사를 본 날 방장이 단톡방에 올린다. 자리는 19고깃집 고기 불판
MEETS.jong = { ...MEETS.ilgu, name: '종강총회 (일구19고깃집)', short: '종강총회', icon: '🎉', hour: 19, special: true, sub: '종강총회',
  ask: ['🎉 종강!!! 저녁 7시 19고깃집에서 종강총회 하자! 다들 와~'] };
// 일일호프 (사용자 2026-12-09 "일일호프 넣자"): 과 학생회가 하루 동안 정문 공사판을 빌려 연다. 티켓값이 한 사람 계산, 끝에 경품 추첨 (raffle).
//   학기마다 한 번 중간고사 다음 주에 방장이 단톡방에 (chat.js), 서브 퀘스트로도. 술게임은 그날 고른 하나 (drinkGame).
//   에브리타임 자유게시판의 공사판 일일호프 글(큰 화면 야구 중계·경품·사전 예약)을 읽고 정함 (원문은 옮기지 않음)
MEETS.hof = { ...MEETS.gongsa, name: '학생회 일일호프 (공사판)', short: '일일호프', icon: '🎟️', hour: 19, cost: 10000, drink: '생맥주', special: true, sub: '과 학생회 일일호프', raffle: true,
  ask: ['🎟️ 오늘 우리 과 학생회 일일호프 한대! 정문 공사판, 티켓 만 원에 안주 포함이래. 같이 갈 사람!'],
  hello: (A, B) => [{ who: A, text: '왔다! 입구에서 학생회 선배가 티켓 확인하더라. 여기 앉아!' }, { who: B, text: '서빙도 학생회 선배들이 한대 ㅋㅋ 이따 경품 추첨도 있어!' }] };
// 축제 학과 주점 (사용자 2026-12-09 "축제 때 학과 부스 주점"): 대동제 때 운동장 쪽에 천막을 치고 과 학생회가 연다. 바깥 천막 세트 (table 'booth').
//   대동제 날짜나 주 퀘스트 '대동제 마지막 밤' 차례에 방장이 단톡방에 (chat.js). 무대 공연(밤 9시, story_fest.js) 앞 저녁 6시 반.
//   메뉴는 게임에서 정한 것. 에타의 축제 주점 글(합석 강요 없음, 테이블비)을 읽고 정함 (원문은 옮기지 않음)
MEETS.jujeom = { place: 'field', name: '우리 과 주점 (운동장 천막)', short: '과 주점', icon: '🏮', hour: 18.5, cost: 8000, table: 'booth', drink: '막걸리', special: true, sub: '대동제 학과 주점',
  ask: ['🏮 대동제 우리 과 주점 열었어!! 운동장 쪽 천막이야. 학생회 선배들이 파전 부친대 ㅋㅋ 다들 와!'],
  hello: (A, B) => [{ who: A, text: '왔어? 여기가 우리 과 천막! 파전 방금 나왔어.' }, { who: B, text: '축제 주점은 역시 밖에서 먹어야 제맛이지. 무대 소리 들려?' }] };
// 과팅 (아이디어.md "과팅(시대팅)", 사용자 2026-12-10 "넣어줘"): 시대팅에서 다른 과와 4:4 과팅이 매칭돼 정문 청량회관(요리주점)에서 만난다.
//   앱은 '매칭됐다'까지만 쓴다. 두 테이블을 붙여 마주 앉고 (blind), 대화·술게임 대신 이상형 질문 고르기 (idealGame). 술은 다른 번개처럼 골라서.
//   한 사람 계산은 메뉴 값으로 어림잡은 게임 값. 서브 퀘스트로만 온다 (special)
MEETS.gwating = { spot: 'n1050979600', name: '시대팅 과팅 (청량회관)', short: '과팅', icon: '💘', hour: 19, cost: 15000, table: 'beer', drink: '생맥주', special: true, sub: '시대팅 과팅', blind: true,
  cheers: '다들 잔 들어요! 오늘 만남을 위하여!',
  ask: ['시대팅에서 과팅 매칭됐어!! 4:4라서 우리 넷 나가면 돼 ㅋㅋ'],
  hello: (A, B, other) => { const [S0, S1] = BLIND_NAMES; return [{ who: A, text: `시대팅에서 매칭된 ${other} 분들이야. 인사하자!` },
    { who: S0, text: `안녕하세요! ${other} ${S0}${josa(S0, '이에요', '예요')} ㅎㅎ` }, { who: S1, text: `저는 ${S1}${josa(S1, '이에요', '예요')}. 반가워요!` }, { who: B, text: '(작게) 야 나 떨려 ㅋㅋㅋ' }]; } };
export const placeOf = (m) => m.place || `food_${m.spot}`;

// 둘러앉는 자리 (테이블 가운데가 원점, 앞쪽 +z). 0 = 나
const SEATS = [[-0.42, 0.72, Math.PI], [-0.42, -0.72, 0], [0.42, -0.72, 0], [0.42, 0.72, Math.PI]];
// 과팅 자리: 붙인 두 테이블(가운데 x = ±0.65)의 의자 여덟. 앞 넷 = 나(둘째 자리)와 동기 셋, 뒤 넷 = 상대 과 (BLIND_NAMES 차례, 첫째가 내 맞은편)
const BLIND = [[-0.23, 0.72, Math.PI], [-1.07, 0.72, Math.PI], [0.23, 0.72, Math.PI], [1.07, 0.72, Math.PI], [-0.23, -0.72, 0], [-1.07, -0.72, 0], [0.23, -0.72, 0], [1.07, -0.72, 0]];
const BLIND_NAMES = ['하은', '지호', '서윤', '도현']; // 상대 과 넷 (지어낸 이름, 성 없이)
const TOP = 0.72; // 테이블 윗면

// ------------------------------------------------------------ 세트
function glowTex() {
  return canvasTex(64, 64, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.35, 'rgba(255,200,120,0.45)'); g.addColorStop(1, 'rgba(255,180,90,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
}
// 뒷벽 메뉴판: 가게 이름과 메뉴 (값을 아는 것만 값까지)
function menuTex(m) {
  const f = FOOD_SPOTS.find((o) => o.id === m.spot);
  return canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#3b2a1f'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#d9b26a'; x.lineWidth = 10; x.strokeRect(18, 18, w - 36, h - 36);
    x.fillStyle = '#fff3d6'; x.textAlign = 'center'; x.font = `800 92px ${FONT}`; x.fillText(m.name, w / 2, 130);
    x.font = `600 50px ${FONT}`;
    (f?.menu || []).slice(0, 4).forEach((it, i) => {
      x.textAlign = 'left'; x.fillText(it.name, 120, 250 + i * 72);
      if (!it.est) { x.textAlign = 'right'; x.fillText(it.price.toLocaleString('ko-KR'), w - 120, 250 + i * 72); }
    });
  });
}
// 창밖 밤거리 (흐린 불빛)
function streetTex() {
  return canvasTex(512, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1630'); g.addColorStop(1, '#2a2438');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const cols = ['#ffcf6a', '#ff7a5a', '#7ad0ff', '#ffffff', '#ff9ad6'];
    for (let i = 0; i < 26; i++) {
      const cx = (i * 97) % w, cy = 60 + ((i * 53) % 150), r = 8 + (i % 5) * 5;
      const gg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      gg.addColorStop(0, cols[i % cols.length]); gg.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = 0.55; x.fillStyle = gg; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    x.globalAlpha = 1;
  });
}
// 파전 윗면: 노릇한 반죽에 파와 고추
function pajeonTex() {
  return canvasTex(256, 256, (x, w) => {
    x.fillStyle = '#d9a441'; x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); x.fill();
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39, r = (i % 9) * 12, cx = w / 2 + Math.cos(a) * r, cy = w / 2 + Math.sin(a) * r;
      x.strokeStyle = i % 7 ? '#3f7a2a' : '#c8302c'; x.lineWidth = i % 7 ? 5 : 4;
      x.beginPath(); x.moveTo(cx - 14, cy - 4); x.lineTo(cx + 14, cy + 4); x.stroke();
    }
    x.fillStyle = 'rgba(120,60,10,0.25)';
    for (let i = 0; i < 30; i++) { x.beginPath(); x.arc((i * 71) % w, (i * 113) % w, 6, 0, 7); x.fill(); }
  });
}

// 축제 주점 앞 띠: 과 이름과 차림표 (게임에서 정한 메뉴)
function boothTex(dept) {
  return canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#7a1f2b'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffd27a'; x.lineWidth = 10; x.strokeRect(18, 18, w - 36, h - 36);
    x.fillStyle = '#fff3d6'; x.textAlign = 'center'; x.font = `800 80px ${FONT}`; x.fillText(`${dept} 주점`, w / 2, 125);
    x.font = `600 50px ${FONT}`;
    ['해물파전', '어묵탕', '소떡소떡', '수박화채'].forEach((t, i) => x.fillText(t, w / 2 + (i % 2 ? 210 : -210), 255 + Math.floor(i / 2) * 85));
    x.font = `500 34px ${FONT}`; x.fillStyle = '#ffd27a'; x.fillText('2026 대동제 · 합석 강요 없어요!', w / 2, 450);
  });
}
// 천막 둘레 밤 축제: 짙은 하늘, 멀리 다른 천막들, 알록달록 불빛 (둘러싼 원통 안쪽에 감는다)
function festTex() {
  const t = canvasTex(1024, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#070b1c'); g.addColorStop(0.7, '#1a1830'); g.addColorStop(1, '#2b2233');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalAlpha = 0.35;
    for (let i = 0; i < 9; i++) { const cx = 60 + i * 115; x.fillStyle = i % 2 ? '#e9e4da' : '#d9e2ea'; x.beginPath(); x.moveTo(cx - 50, 190); x.lineTo(cx, 156); x.lineTo(cx + 50, 190); x.fill(); x.fillRect(cx - 46, 190, 92, 40); }
    const cols = ['#ffcf6a', '#ff7a5a', '#7ad0ff', '#ffffff', '#ff9ad6', '#b5ff8a'];
    x.globalAlpha = 0.7;
    for (let i = 0; i < 60; i++) {
      const cx = (i * 71) % w, cy = 110 + ((i * 37) % 80), r = 5 + (i % 4) * 4, gg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      gg.addColorStop(0, cols[i % cols.length]); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    x.globalAlpha = 1;
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return t;
}

function buildRoom(m, people, dept) {
  const grp = new THREE.Group();
  grp.name = `${m.name} (번개 세트)`;
  const B = Boxes(), lam = (o) => new THREE.MeshLambertMaterial(o);
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  const RX = 3.4, RZ = 2.6, H = 2.75, booth = m.table === 'booth', seats = m.blind ? BLIND : SEATS;
  const floor = booth ? '#5d5a54' : m.table === 'grill' ? '#8a8580' : '#7a5c42', wall = '#efe4d2';
  // 방: 바닥, 벽 넷, 어두운 천장, 벽 아래 나무 판
  B.box(RX * 2, 0.1, RZ * 2, 0, -0.05, 0, floor);
  if (booth) { // 축제 천막: 쇠기둥 넷과 흰 지붕, 둘레는 운동장 흙바닥
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.07, H, 0.07, sx * (RX - 0.1), H / 2, sz * (RZ - 0.1), '#9aa0a6');
    B.box(RX * 2 + 0.3, 0.06, RZ * 2 + 0.3, 0, H + 0.03, 0, '#f4f4f0');
    B.add(new THREE.CylinderGeometry(14, 14, 0.08, 32).translate(0, -0.12, 0), '#4a3f35');
  } else {
    B.box(RX * 2, H, 0.1, 0, H / 2, -RZ, wall); B.box(RX * 2, H, 0.1, 0, H / 2, RZ, wall);
    B.box(0.1, H, RZ * 2, -RX, H / 2, 0, wall); B.box(0.1, H, RZ * 2, RX, H / 2, 0, wall);
    B.box(RX * 2, 0.1, RZ * 2, 0, H + 0.05, 0, '#3a3330');
    for (const [w, d, x, z] of [[RX * 2, 0.04, 0, -RZ + 0.07], [RX * 2, 0.04, 0, RZ - 0.07], [0.04, RZ * 2, -RX + 0.07, 0], [0.04, RZ * 2, RX - 0.07, 0]]) B.box(w, 0.9, d, x, 0.45, z, '#9a6b45');
  }
  // 테이블 (나와 동기들) + 뒤쪽 다른 손님 테이블
  const table = (cx, cz, top) => {
    B.box(1.3, 0.05, 0.8, cx, TOP - 0.025, cz, top);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.05, TOP - 0.05, 0.05, cx + sx * 0.58, (TOP - 0.05) / 2, cz + sz * 0.33, '#2b2b2b');
    for (const [x, z] of SEATS) { // 둥근 의자
      B.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14).translate(cx + x, 0.475, cz + z * 1.05), m.table === 'grill' ? '#b33a2e' : '#5a3d2b');
      B.add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6).translate(cx + x, 0.225, cz + z * 1.05), '#3a3a3a');
    }
  };
  const tableTop = m.table === 'grill' ? '#9aa0a6' : m.table === 'pajeon' ? '#a87a4c' : booth ? '#dfe3e6' : '#6b4a33';
  if (m.blind) { table(-0.65, 0, tableTop); table(0.65, 0, tableTop); } // 과팅: 두 테이블을 붙여 한 줄
  else { table(0, 0, tableTop); table(2.15, -1.35, tableTop); }
  const room = B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
  grp.add(room);
  // 뒷벽 메뉴판, 옆벽 창(밤거리). 천막은 뒤쪽 기둥 사이에 차림표 현수막, 둘레에 밤 축제 불빛과 줄 전구
  const board = add(new THREE.PlaneGeometry(1.9, 0.95), lam({ map: booth ? boothTex(dept) : menuTex(m) }), -0.6, booth ? 2.1 : 1.85, -RZ + 0.06);
  board.name = 'menu';
  if (booth) {
    const sky = add(new THREE.CylinderGeometry(14, 14, 9, 32, 1, true), new THREE.MeshBasicMaterial({ map: festTex(), side: THREE.BackSide, toneMapped: false }), 0, 3.5, 0);
    sky.name = 'fest-sky';
    const top = add(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: '#070b1c' }), 0, 7.95, 0);
    top.rotation.x = Math.PI / 2;
    const bulb = ['#ffcf6a', '#ff7a5a', '#7ad0ff', '#ff9ad6'].map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    for (let i = 0; i <= 13; i++) for (const z of [-RZ, RZ]) add(new THREE.SphereGeometry(0.035, 8, 6), bulb[i % 4], -RX + i * (RX * 2 / 13), H - 0.12 - Math.sin((i / 13) * Math.PI) * 0.12, z);
  } else {
    const win = add(new THREE.PlaneGeometry(2.6, 1.1), new THREE.MeshBasicMaterial({ map: streetTex(), toneMapped: false }), -RX + 0.06, 1.55, 0.2);
    win.rotation.y = Math.PI / 2;
  }
  // 천장 등: 따뜻한 전구와 빛 번짐
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffe2a8', toneMapped: false }), glow = glowTex();
  for (const [x, z] of [[0, 0], [2.15, -1.35], [-2.2, 1.4]]) {
    add(new THREE.CylinderGeometry(0.005, 0.005, 0.8, 4), lam({ color: '#222' }), x, H - 0.4, z);
    const shade = add(new THREE.ConeGeometry(0.2, 0.18, 16, 1, true), lam({ color: '#2a2a2a', side: THREE.DoubleSide }), x, H - 0.85, z);
    shade.name = 'shade';
    add(new THREE.SphereGeometry(0.06, 10, 8), bulbMat, x, H - 0.95, z);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffd9a0', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.set(1.3, 1.3, 1); s.position.set(x, H - 0.98, z); grp.add(s);
  }
  const meat = [];
  const P = Boxes();
  if (m.table === 'grill') {
    // 가운데 숯불 불판, 위로 은색 연통, 고기, 반찬, 소주·맥주병
    P.add(new THREE.CylinderGeometry(0.25, 0.22, 0.06, 24).translate(0, TOP + 0.02, 0), '#2a2a2a');
    for (let i = -4; i <= 4; i++) { const L = 2 * Math.sqrt(0.23 ** 2 - (i * 0.05) ** 2); P.box(L, 0.012, 0.012, 0, TOP + 0.058, i * 0.05, '#5a5a5a'); }
    add(new THREE.CircleGeometry(0.21, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a14', toneMapped: false }), 0, TOP + 0.045, 0);
    const steel = lam({ color: '#c7ccd1' });
    add(new THREE.CylinderGeometry(0.1, 0.1, H - 1.75, 12), steel, 0, (H + 1.75) / 2, 0);
    add(new THREE.CylinderGeometry(0.1, 0.3, 0.24, 20, 1, true), new THREE.MeshLambertMaterial({ color: '#c7ccd1', side: THREE.DoubleSide }), 0, 1.68, 0);
    for (let i = 0; i < 4; i++) {
      const o = add(new THREE.BoxGeometry(0.075, 0.025, 0.3), lam({ color: '#e9a3a0' }), -0.12 + i * 0.08, TOP + 0.077, 0);
      o.rotation.y = 0.12 * (i - 1.5); meat.push(o);
    }
    const dishes = [['#c8302c', -0.48, 0.18], ['#4f8f3a', -0.48, -0.18], ['#8a5a2a', 0.48, 0.18], ['#e8d9b0', 0.48, -0.18]];
    for (const [c, x, z] of dishes) { P.add(new THREE.CylinderGeometry(0.06, 0.045, 0.035, 14).translate(x, TOP + 0.018, z), '#f4f2ee'); P.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 12).translate(x, TOP + 0.036, z), c); }
    P.box(0.22, 0.06, 0.14, 0.3, TOP + 0.03, 0.27, '#5f9a3a'); // 상추 바구니
    bottles(P, [[0.27, -0.26, '#2f8f4e'], [0.36, -0.22, '#2f8f4e'], [-0.3, -0.28, '#5a3412']]);
    glasses(P, '#eef3f5', 0.03, 0.06);
  } else if (m.table === 'pajeon' || booth) {
    // 큰 접시에 파전, 노란 양은 주전자와 사발, 간장 종지 (축제 주점도 파전에 막걸리)
    P.add(new THREE.CylinderGeometry(0.24, 0.22, 0.02, 28).translate(0, TOP + 0.01, 0), '#f4f2ee');
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 28), [lam({ color: '#c99436' }), lam({ map: pajeonTex() }), lam({ color: '#c99436' })], 0, TOP + 0.03, 0);
    const gold = lam({ color: '#d8b25a' });
    const k = new THREE.Group(); k.position.set(0.42, TOP, -0.18); grp.add(k);
    const kp = (geo, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, gold); o.position.set(x, y, z); o.rotation.z = rz; k.add(o); };
    kp(new THREE.CylinderGeometry(0.085, 0.095, 0.15, 18), 0, 0.075, 0);
    kp(new THREE.CylinderGeometry(0.06, 0.085, 0.03, 18), 0, 0.165, 0);
    kp(new THREE.CylinderGeometry(0.012, 0.02, 0.13, 8), -0.12, 0.12, 0, 1.0);
    kp(new THREE.TorusGeometry(0.07, 0.008, 6, 16, Math.PI), 0, 0.17, 0);
    for (const [x, z] of SEATS) { P.add(new THREE.CylinderGeometry(0.065, 0.045, 0.045, 16).translate(x * 0.85, TOP + 0.022, z * 0.45), '#d8b25a'); P.add(new THREE.CylinderGeometry(0.058, 0.058, 0.005, 14).translate(x * 0.85, TOP + 0.04, z * 0.45), '#f1eee4'); }
    P.add(new THREE.CylinderGeometry(0.045, 0.035, 0.03, 12).translate(-0.3, TOP + 0.015, 0.05), '#f4f2ee');
    P.add(new THREE.CylinderGeometry(0.04, 0.04, 0.005, 12).translate(-0.3, TOP + 0.031, 0.05), '#3a2412');
  } else if (m.table === 'pot') {
    // 휴대용 가스버너 위 닭백숙 냄비, 번데기탕, 소주병
    P.box(0.34, 0.08, 0.28, 0, TOP + 0.04, 0, '#2b2b30');
    P.add(new THREE.CylinderGeometry(0.2, 0.18, 0.14, 24).translate(0, TOP + 0.15, 0), '#b9bcc2');
    P.add(new THREE.CylinderGeometry(0.185, 0.185, 0.01, 24).translate(0, TOP + 0.215, 0), '#e9dcb8');
    P.add(new THREE.SphereGeometry(0.09, 14, 10).scale(1.2, 0.6, 1).translate(0.02, TOP + 0.225, 0), '#f1d9a8');
    for (let i = 0; i < 5; i++) P.box(0.12, 0.012, 0.02, -0.08 + i * 0.035, TOP + 0.222, 0.08 - (i % 2) * 0.14, '#6fa84a', i * 0.6);
    P.add(new THREE.CylinderGeometry(0.09, 0.06, 0.06, 16).translate(-0.36, TOP + 0.03, 0.12), '#f4f2ee');
    P.add(new THREE.CylinderGeometry(0.082, 0.082, 0.005, 16).translate(-0.36, TOP + 0.058, 0.12), '#7a4a22');
    bottles(P, [[0.33, -0.24, '#2f8f4e'], [0.4, -0.18, '#2f8f4e'], [-0.32, -0.26, '#2f8f4e']]);
    // 명물 요구르트 소주: 뽀얀 술이 든 유리 주전자, 빈 요구르트 병 셋 (빨간 뚜껑)
    P.add(new THREE.CylinderGeometry(0.075, 0.085, 0.2, 16).translate(0.12, TOP + 0.1, 0.27), '#f2ead4');
    P.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12).translate(0.12, TOP + 0.21, 0.27), '#d9d4c8');
    for (const [x, z] of [[-0.04, 0.32], [-0.1, 0.27], [-0.02, 0.4]]) {
      P.add(new THREE.CylinderGeometry(0.022, 0.026, 0.07, 10).translate(x, TOP + 0.035, z), '#f6f1e6');
      P.add(new THREE.CylinderGeometry(0.023, 0.023, 0.006, 10).translate(x, TOP + 0.073, z), '#d8352f');
    }
    glasses(P, '#f4efe2', 0.03, 0.06);
  } else {
    // 500cc 잔, 감자튀김 바구니, 피처
    for (const [x, z] of seats) {
      const gx = m.blind ? x : x * 0.8; // 과팅은 한 사람 앞에 한 잔
      P.add(new THREE.CylinderGeometry(0.045, 0.042, 0.15, 14).translate(gx, TOP + 0.075, z * 0.42), '#e0a030');
      P.add(new THREE.CylinderGeometry(0.047, 0.047, 0.03, 14).translate(gx, TOP + 0.165, z * 0.42), '#fbf6ea');
    }
    P.box(0.3, 0.07, 0.2, 0, TOP + 0.035, 0, '#d9d2c3');
    for (let i = 0; i < 16; i++) P.box(0.018, 0.018, 0.13, -0.11 + (i % 8) * 0.03, TOP + 0.08 + Math.floor(i / 8) * 0.02, -0.03 + (i % 3) * 0.03, '#f2c14e', 0.3 * ((i % 5) - 2));
    P.add(new THREE.CylinderGeometry(0.08, 0.075, 0.25, 16).translate(0.36, TOP + 0.125, -0.05), '#d89a2a');
  }
  grp.add(P.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));

  // 사람: 나와 동기 셋 (앉음), 다른 테이블 손님 둘
  const heads = {}, chars = {};
  people.forEach((p, i) => {
    const [x, z, ry] = seats[i];
    const ch = makeCharacter({ ...p.look, bag: null, shadows: false });
    ch.root.position.set(x, SIT_DROP, z * 1.05); ch.root.rotation.y = ry; sit(ch);
    ch.armL.rotation.x = ch.armR.rotation.x = -0.9; // 테이블 위에 손
    grp.add(ch.root);
    heads[p.id] = V(x, 1.22, z * 1.05); chars[p.id] = ch;
  });
  let seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  if (m.blind) BLIND_NAMES.forEach((id, i) => { // 과팅 상대 과 넷: 맞은편 줄 (생김새는 매번 다르게). 말할 때 카메라가 비추게 머리 자리도 적는다
    const [x, z, ry] = BLIND[i + 4];
    const ch = makeCharacter({ ...randomLook(Math.random), bag: null, shadows: false });
    ch.root.position.set(x, SIT_DROP, z * 1.05); ch.root.rotation.y = ry; sit(ch);
    ch.armL.rotation.x = ch.armR.rotation.x = -0.9;
    grp.add(ch.root);
    heads[id] = V(x, 1.22, z * 1.05); chars[id] = ch;
  });
  else for (let i = 0; i < 2; i++) {
    const [x, z, ry] = SEATS[i + 1];
    const ch = makeCharacter({ ...randomLook(r), bag: null, shadows: false });
    ch.root.position.set(2.15 + x, SIT_DROP, -1.35 + z * 1.05); ch.root.rotation.y = ry; sit(ch);
    grp.add(ch.root);
  }
  return { group: grp, heads, chars, meat };
}
function bottles(P, list) {
  for (const [x, z, c] of list) {
    P.add(new THREE.CylinderGeometry(0.035, 0.035, 0.17, 12).translate(x, TOP + 0.085, z), c);
    P.add(new THREE.CylinderGeometry(0.013, 0.03, 0.07, 10).translate(x, TOP + 0.205, z), c);
  }
}
function glasses(P, c, r, h) {
  for (const [x, z] of SEATS) P.add(new THREE.CylinderGeometry(r, r * 0.8, h, 10).translate(x * 0.9, TOP + h / 2, z * 0.5), c);
}

// ------------------------------------------------------------ 작은 놀이 (화면 위 막대)
// 누르기: 스페이스·엔터·화면 누르기. 이야기 대사 넘기기 키와 겹치지 않게 창(window)에서 직접 받는다
// (게임 키 입력까지 가지 않게 막는다: 다음 대사가 바로 넘어가지 않도록)
export function press(onPress) {
  const key = (e) => { const k = e.key.toLowerCase(); if (k === ' ' || k === 'enter') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) onPress(); } };
  const tap = (e) => { e.preventDefault(); e.stopImmediatePropagation(); onPress(); };
  window.addEventListener('keydown', key, true);
  window.addEventListener('pointerdown', tap, true);
  return () => { window.removeEventListener('keydown', key, true); window.removeEventListener('pointerdown', tap, true); };
}
// 한쪽으로 가는 바늘: 0 → 1 (ms 동안). zone 안에서 누르면 성공. 돌려주는 값 = 누른 자리 (안 누르면 1.05)
export function gauge({ title, hint, ms, zone, left, mid, right, onMove }) {
  const el = $('mt-game');
  el.innerHTML = `<b>${title}</b><div class="mt-bar"><i class="z" style="left:${zone[0] * 100}%;width:${(zone[1] - zone[0]) * 100}%"></i><i class="n"></i></div>
    <div class="mt-lab"><span>${left}</span><span>${mid}</span><span>${right}</span></div><small>${hint}</small>`;
  el.classList.remove('hidden');
  const needle = el.querySelector('.n');
  return new Promise((done) => {
    const t0 = performance.now();
    let off = null, raf = 0;
    const finish = (p) => { cancelAnimationFrame(raf); off?.(); el.classList.add('hidden'); done(p); };
    const step = () => {
      const p = (performance.now() - t0) / ms;
      needle.style.left = `${Math.min(1, p) * 100}%`;
      onMove?.(Math.min(1.05, p));
      if (p >= 1.05) return finish(1.05);
      raf = requestAnimationFrame(step);
    };
    off = press(() => finish((performance.now() - t0) / ms));
    raf = requestAnimationFrame(step);
  });
}
// 건배: 잔 둘이 가운데로 다가와 부딪히는 순간에 누른다
function clink(touch) {
  const el = $('mt-game');
  el.innerHTML = `<b>건배! 잔이 가운데서 만날 때 누르세요</b><div class="mt-clink"><i class="l">🍻</i><i class="m"></i><i class="r">🍻</i></div><small>${touch ? '화면을 누르세요' : 'Space · Enter'}</small>`;
  el.classList.remove('hidden');
  const L = el.querySelector('.l'), R = el.querySelector('.r'), ms = 1500;
  return new Promise((done) => {
    const t0 = performance.now();
    let off = null, raf = 0;
    const finish = (ok) => { cancelAnimationFrame(raf); off?.(); setTimeout(() => el.classList.add('hidden'), 450); done(ok); };
    const pos = () => Math.min(1.25, (performance.now() - t0) / ms);
    const step = () => {
      const p = pos();
      L.style.left = `${p * 44}%`; R.style.right = `${p * 44}%`;
      if (p >= 1.25) return finish(false);
      raf = requestAnimationFrame(step);
    };
    off = press(() => { const p = pos(); el.classList.add(Math.abs(p - 1) < 0.1 ? 'hit' : 'miss'); finish(Math.abs(p - 1) < 0.1); });
    raf = requestAnimationFrame(step);
  });
}
// 주량 막대 (화면 오른쪽). 차오를수록 화면이 흐려지고 흔들린다
export function meter(D, v) {
  const el = $('mt-meter');
  el.classList.toggle('hidden', v == null);
  if (v == null) return;
  el.querySelector('i').style.width = `${Math.min(100, v)}%`; // 가로 막대 (story.css)
  el.classList.toggle('hot', v >= 70);
  D.blur(v > 55 ? Math.min(3.5, ((v - 55) / 45) * 2.6) : 0);
  D.shake(v > 65 ? Math.min(1.8, ((v - 65) / 35) * 1.5) : 0);
}

// ------------------------------------------------------------ 이야기
const TOPICS = [
  { ask: (A) => [{ who: A, text: '근데 다들 MBTI 뭐야? 나 맞혀 봐.' }], opts: (A, B) => [
    { label: '음… 너 E 같은데?', bond: { [A]: 1 }, lines: [{ who: A, text: '헐 맞아. 그렇게 티 나?' }] },
    { label: 'MBTI 안 믿어 ㅋㅋ', bond: { [B]: 1 }, lines: [{ who: B, text: 'ㅋㅋㅋ 이런 말 하는 사람 꼭 T더라.' }] },
  ] },
  { ask: (A) => [{ who: A, text: '다들 집 어디야? 나 통학 왕복 세 시간이야…' }], opts: (A, B) => [
    { label: '나는 기숙사 살아', bond: { [B]: 1 }, lines: [{ who: B, text: '부럽다. 기숙사는 신청자 중에서 추첨이라던데 운 좋았네!' }] },
    { label: '나도 통학해 ㅠ', bond: { [A]: 1 }, lines: [{ who: A, text: '통학 동지! 아침에 회기역에서 같이 올라가자.' }] },
  ] },
  { ask: (A, B) => [{ who: B, text: '수업 들어 보니까 어때? 생각했던 거랑 비슷해?' }], opts: (A, B) => [
    { label: '생각보다 재밌어', bond: { [B]: 1 }, lines: [{ who: B, text: '오, 모범생 발견. 나중에 노트 좀 보여 줘.' }] },
    { label: '벌써 과제가 나왔어…', bond: { [A]: 1 }, lines: [{ who: A, text: '나도 ㅠㅠ 내일 같이 중앙도서관 가자.' }] },
  ] },
  { ask: (A) => [{ who: A, text: '동아리 들 거야? 나 아직 못 정했어.' }], opts: (A, B) => [
    { label: '응원단 궁금해', bond: { [A]: 1 }, lines: [{ who: A, text: '입학식 때 AMICUS 진짜 멋있었지! 같이 보러 가자.' }] },
    { label: '천천히 둘러보려고', bond: { [B]: 1 }, lines: [{ who: B, text: '맞아, 박람회 때 같이 돌아보자.' }] },
  ] },
];

// 필름 끊긴 다음 날 아침: 기숙사 침대에 누워 천장을 본다 (구현계획 '다음 날 아침 침대 천장에서 눈을 떠요')
function wakeRoom() {
  const grp = new THREE.Group();
  grp.name = '기숙사 방 (깨는 장면)';
  const B = Boxes();
  B.box(3, 0.1, 4, 0, -0.05, 0, '#b9a58a'); B.box(3, 0.1, 4, 0, 2.5, 0, '#f2efe8');
  B.box(0.1, 2.5, 4, -1.5, 1.25, 0, '#e6e0d4'); B.box(0.1, 2.5, 4, 1.5, 1.25, 0, '#e6e0d4');
  B.box(3, 2.5, 0.1, 0, 1.25, -2, '#e9e3d8'); B.box(3, 2.5, 0.1, 0, 1.25, 2, '#e9e3d8');
  B.box(1.0, 0.42, 2.0, -0.9, 0.21, 0.6, '#cfc8b8'); B.box(1.0, 0.12, 1.5, -0.9, 0.48, 0.85, '#8fb0d8'); B.box(0.6, 0.12, 0.35, -0.9, 0.5, -0.2, '#f4f1ea');
  B.box(0.06, 0.06, 1.4, 1.2, 2.2, 0, '#d8d2c6'); // 커튼 봉
  // 조명을 따로 달지 않고(달면 재질마다 셰이더를 새로 만든다) 벽은 은은한 자체 밝기, 누워서 보는 천장은 빛과 상관없는 밝은 면
  grp.add(B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#4a463f' })));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(3, 4), new THREE.MeshBasicMaterial({ color: '#d6d0c4' }));  // 천장 상자 밑면(2.45) 바로 아래, 형광등(2.44) 바로 위
  ceil.position.set(0, 2.445, 0); ceil.rotation.x = Math.PI / 2; grp.add(ceil);
  const glow = (w, h, c, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); grp.add(m); };
  glow(0.9, 0.16, '#fffdf3', -0.6, 2.44, 0.2, 0, Math.PI / 2); // 형광등
  glow(0.5, 1.1, '#fff1bf', 1.44, 1.5, 0, -Math.PI / 2); // 커튼 틈 햇살
  return grp;
}

// 번개 모임 한 번. inv: 단톡방 초대 { kind, who: [A, B, C], at } / 끝나면 { blackout } 을 돌려준다
// ------------------------------------------------------------ 술게임 (사용자 2026-12-07 "서브 퀘스트 중에 좀 재밋게 게임을 추가해보자")
// 시간 안에 고르기: 단추 넷 + 줄어드는 시간 막대. 숫자 키 1~4 도 된다. 못 고르면 null
function quick({ title, opts, ms }) {
  const el = $('mt-game');
  el.innerHTML = `<b>${title}</b><div class="mt-time"><i></i></div><div class="mt-opts">${opts.map((o, i) => `<button type="button" data-i="${i}"><kbd>${i + 1}</kbd>${o.label}</button>`).join('')}</div>`;
  el.classList.remove('hidden');
  const bar = el.querySelector('.mt-time i');
  return new Promise((done) => {
    const t0 = performance.now();
    let raf = 0;
    const key = (e) => { const n = +e.key; if (n >= 1 && n <= opts.length) { e.preventDefault(); e.stopImmediatePropagation(); finish(opts[n - 1]); } };
    const finish = (o) => { cancelAnimationFrame(raf); removeEventListener('keydown', key, true); el.classList.add('hidden'); done(o); };
    addEventListener('keydown', key, true);
    el.querySelectorAll('button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); finish(opts[+b.dataset.i]); }; });
    const step = () => { const p = (performance.now() - t0) / ms; bar.style.width = `${Math.max(0, 1 - p) * 100}%`; if (p >= 1) return finish(null); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  });
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const nameOf = (G, id) => (id === 'me' ? G.me : CAST[id].name.slice(-2));
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? a : b; };

// 어목조동: 어 = 물고기, 목 = 나무, 조 = 새, 동 = 동물(물고기·새는 빼고). 이름과 함께 불리면 바로 그 무리 이름 하나. 겹치거나 틀리거나 늦으면 벌주.
//   진 사람(맞힌 사람)이 다음 사람을 부른다. 함정 = 그럴듯하지만 그 무리가 아닌 것 (오징어·고래는 물고기가 아니다)
const AMJD = {
  어: { what: '물고기', ok: ['고등어', '연어', '참치', '꽁치', '갈치', '광어', '우럭', '붕어', '잉어', '금붕어', '상어', '멸치', '가오리', '복어', '장어', '농어'], trap: ['오징어', '고래', '문어', '새우', '조개'] },
  목: { what: '나무', ok: ['소나무', '은행나무', '벚나무', '단풍나무', '느티나무', '전나무', '버드나무', '자작나무', '사과나무', '감나무', '밤나무', '참나무'], trap: ['해바라기', '튤립', '민들레', '코스모스', '국화'] },
  조: { what: '새', ok: ['참새', '까치', '비둘기', '독수리', '앵무새', '부엉이', '펭귄', '타조', '닭', '오리', '갈매기', '제비', '까마귀', '공작'], trap: ['박쥐', '나비', '잠자리', '날다람쥐'] },
  동: { what: '동물', ok: ['호랑이', '기린', '코끼리', '사자', '고양이', '강아지', '판다', '토끼', '다람쥐', '하마', '여우', '수달', '캥거루', '얼룩말'], trap: ['고등어', '참새', '독수리', '연어', '펭귄'] },
};
async function amjd(G, v) {
  const { g, D, say, choose, who, drinking } = G, [A, B, C] = who, cats = Object.keys(AMJD), used = { 어: [], 목: [], 조: [], 동: [] };
  const fresh = (cat) => pick(AMJD[cat].ok.filter((w) => !used[cat].includes(w)));
  await say([{ who: C, text: '어는 물고기, 목은 나무, 조는 새, 동은 동물! 이름이랑 같이 불리면 바로 대야 돼.' },
    { who: A, text: '겹치거나 틀리거나 늦으면 벌주! 동물에 물고기나 새 넣으면 바로 걸린다 ㅋㅋ' }]);
  const drink = async (id) => {
    if (id !== 'me') { g.toast(`🍶 ${nameOf(G, id)} 벌주!`); return; }
    if (drinking) { v += 24; meter(D, v); g.toast(`🍶 벌주! ${G.drinkName} 한 잔`, ''); } else g.toast('🥤 벌칙: 사이다 원샷!', '');
  };
  let caller = B, to = 'me', miss = 0;
  for (let turn = 0; turn < 8 && v < 100; turn++) {
    const cat = pick(cats), K = AMJD[cat];
    await say([{ who: caller, text: `어목조동 어목조동! ${nameOf(G, to)}, ${cat}!` }]);
    if (to === 'me') {
      const right = fresh(cat), dup = used[cat].length ? pick(used[cat]) : null, wrong = cats.filter((c) => c !== cat).map(fresh);
      const opts = [{ label: right, word: right, ok: true }, { label: pick(K.trap), why: 'trap' }, { label: dup || wrong[2], why: dup ? 'dup' : 'cat' }, { label: wrong[0], why: 'cat' }, { label: wrong[1], why: 'cat' }]
        .filter((o, i, a) => o.label && a.findIndex((x) => x.label === o.label) === i).slice(0, 4).sort(() => Math.random() - 0.5);
      const o = await quick({ title: `${nameOf(G, caller)}: "${cat}!" — ${K.what} 이름 하나!`, opts, ms: 4200 });
      if (o?.ok) { used[cat].push(o.word); await say([{ who: 'me', text: `${o.word}!` }, { who: pick(who.filter((id) => id !== caller)), text: pick(['오 빠르다!', '통과~', 'ㅇㅋ 인정!']) }]); }
      else {
        miss++;
        const why = !o ? '늦었어!' : o.why === 'dup' ? `${o.label} 아까 나왔잖아!` : `${o.label}${josa(o.label, '은', '는')} ${K.what}${cat === '동' && (AMJD.어.ok.includes(o.label) || AMJD.조.ok.includes(o.label)) ? '에 안 들어가지! 물고기·새는 빼기로 했잖아' : `${josa(K.what, '이', '가')} 아니지!`}`;
        if (o) await say([{ who: 'me', text: `${o.label}!` }]);
        await say([{ who: pick(who), text: `땡~! ${why} 벌주! ㅋㅋㅋ` }]);
        await drink('me');
      }
    } else if (Math.random() < 0.3) { // 친구가 틀린다
      const w = used[cat].length && Math.random() < 0.5 ? pick(used[cat]) : pick(K.trap);
      const why = used[cat].includes(w) ? '그거 나왔어!' : cat === '동' ? '물고기·새는 빼기로 했잖아!' : `${w}${josa(w, '은', '는')} ${K.what}${josa(K.what, '이', '가')} 아니잖아!`;
      await say([{ who: to, text: `어… ${w}!` }, { who: caller, text: `땡! ${why} 마셔 마셔~` }]);
      await drink(to);
    } else { const w = fresh(cat); used[cat].push(w); await say([{ who: to, text: `${w}!` }]); }
    caller = to; // 대답한 사람(틀렸으면 벌주 마신 사람)이 다음 사람을 부른다
    if (caller === 'me') to = (await choose(who.map((id) => ({ label: `👉 ${nameOf(G, id)} 부르기`, id })))).id;
    else to = Math.random() < 0.55 ? 'me' : pick(who.filter((id) => id !== caller));
  }
  if (v < 100) await say([miss ? { who: A, text: `벌주 ${miss}잔… 괜찮아? 물 마셔 ㅋㅋ` } : { who: A, text: '한 번도 안 걸렸어? 어목조동 장인이다 진짜.' }]);
  return { v, out: v >= 100 };
}

// 뿅맥 1~5단계 (사용자 2026-12-07 "뿅맥은 1~5단계까지 있는데 5단계는 진짜 도수가 높아서 뿅가. 1~5단계 고르는 게임"): 세 판 동안 다 같이 단계를 고르고,
//   제일 센 단계를 고른 사람이 그 판 왕. 고른 만큼 주량 막대가 차서 높게 부를수록 왕에 가깝지만 쓰러지기도 쉽다. 단계별 실제 도수는 몰라서 게임 값
const PPM = [{ n: 1, label: '🍺 1단계 (순한 맛)', add: 8 }, { n: 2, label: '🍺 2단계', add: 13 }, { n: 3, label: '🍻 3단계', add: 19 }, { n: 4, label: '🍻 4단계', add: 27 }, { n: 5, label: '💥 5단계 (뿅 감)', add: 42 }];
async function ppm(G, v) {
  const { g, D, say, choose, who } = G, [A, B, C] = who;
  await say([{ who: A, text: '봉구비어 왔으면 뿅맥이지! 1단계부터 5단계까지 있는데 5단계는 진짜 뿅 가.' },
    { who: B, text: '게임하자. 판마다 다 같이 단계 고르고, 제일 센 거 고른 사람이 그 판 왕!' },
    { who: C, text: '대신 고른 건 다 마시기 ㅋㅋ 쓰러지면 지는 거다.' }]);
  let king = 0;
  for (let r = 0; r < 3 && v < 100; r++) {
    const fr = who.map((id, i) => Math.min(5, 1 + r + Math.floor(Math.random() * 2) + (r === 2 && i === 0 && Math.random() < 0.5 ? 1 : 0)));
    const top = Math.max(...fr);
    await say([{ who: B, text: `${r + 1}판! ${who.map((id, i) => `${nameOf(G, id)} ${fr[i]}단계`).join(', ')}… 너는?` }]);
    const o = (await choose(PPM.map((p) => ({ label: p.label, p })))).p;
    v += o.add; meter(D, v);
    if (o.n === 5) { D.shake(2.6); D.blur(3.2); await D.caption('💥 뿅!', { ms: 900 }); meter(D, v); }
    if (o.n >= top) { king++; await say([{ who: A, text: o.n > top ? '와 미쳤다 ㅋㅋ 이 판 왕!' : '같이 왕! 인정!' }]); }
    else await say([{ who: C, text: `${top}단계 나왔는데 ${o.n}단계? 쫄보 ㅋㅋ` }]);
  }
  if (v < 100) { await say([{ who: B, text: king >= 2 ? `왕 ${king}번! 오늘 뿅맥 챔피언이다.` : '오늘은 내가 이겼다 ㅋㅋ 다음에 또 붙자.' }]); if (king >= 2) G.g.story.bond({ [B]: 1 }); }
  return { v, out: v >= 100 };
}

// ------------------------------------------------------------ 술게임 더 (사용자 2026-12-09 "술게임이 어목조동밖에 없는데 다른 게임도 추가해줘")
// 술자리마다 넷 가운데 하나를 고른다 (지난번과 다른 것). 안 하고 구경해도 되고, 음료수를 골랐으면 벌칙은 사이다 (억지로 마시게 하지 않는다)
const penaltyOf = (G, R) => async (id) => {
  const { g, D, drinking } = G;
  if (id !== 'me') { g.toast(`🍶 ${nameOf(G, id)} 벌주!`); return; }
  if (drinking) { R.v += 24; meter(D, R.v); g.toast(`🍶 벌주! ${G.drinkName} 한 잔`, ''); } else g.toast('🥤 벌칙: 사이다 원샷!', '');
};
const seq = (n, k) => Array.from({ length: k }, (_, j) => n + j + 1).join(', ');

// 베스킨라빈스 31: 돌아가며 숫자를 한 번에 1~3개 이어 부르고, 31을 부르는 사람이 진다. 내 차례 사이 동기들이 부른 것은 고르기 창 제목에
async function br31(G, v) {
  const { say, who } = G, [A, B, C] = who, R = { v }, drink = penaltyOf(G, R), order = ['me', ...who];
  await say([{ who: A, text: '베스킨라빈스 31! 돌아가면서 숫자를 하나에서 세 개까지 이어서 불러.' },
    { who: C, text: '31을 부르는 사람이 벌칙! 30을 부르면 다음 사람이 무조건 걸려 ㅋㅋ' }]);
  let n = 0, i = 1 + Math.floor(Math.random() * 3), log = [], loser = null, k = 1;
  while (!loser) {
    const id = order[i];
    if (id === 'me') {
      const opts = [1, 2, 3].filter((c) => n + c <= 31).map((c) => ({ label: seq(n, c), k: c }));
      const o = await quick({ title: `${log.length ? `${log.join(' → ')} · ` : ''}내 차례! (지금 ${n})`, opts, ms: 6500 });
      log = [];
      if (!o) { loser = 'me'; await say([{ who: B, text: '시간 끝! 늦은 것도 벌칙이야 ㅋㅋ' }]); break; }
      k = o.k;
    } else {
      k = n === 30 ? 1 : n >= 27 ? 30 - n : 1 + Math.floor(Math.random() * 3); // 30을 부를 수 있으면 부른다
      log.push(`${nameOf(G, id)} ${seq(n, k)}`);
    }
    n += k;
    if (n >= 31) { loser = id; await say(id === 'me' ? [{ who: 'me', text: `${seq(n - k, k)}… 어?` }, { who: pick(who), text: '31 걸렸다~ ㅋㅋㅋ 벌칙!' }]
      : [{ who: id, text: `${seq(n - k, k)}…! 아 31이네 ㅋㅋㅋ` }, { who: pick(who.filter((o) => o !== id)), text: '마셔 마셔~' }]); }
    i = (i + 1) % 4;
  }
  await drink(loser);
  return { v: R.v, out: R.v >= 100 };
}

// 손병호 게임: 손가락 다섯 개를 펴고, 차례마다 "~한 사람 접어!" 하면 해당하는 사람이 하나씩 접는다. 다 접으면 벌칙.
//   나에 대한 것은 게임 기록으로 정하고 (기숙사·동아리 …), 동기는 판마다 반반. 내 차례엔 나는 빠지는 걸 부르는 게 요령
const SBH = [
  ['기숙사 사는 사람', (g) => !!g.s.dorm?.in], ['자취하는 사람', (g) => !g.s.dorm?.in && !!g.s.home], ['통학하는 사람', (g) => !g.s.dorm?.in && !g.s.home],
  ['동아리 든 사람', (g) => !!g.s.fun?.club], ['연애 중인 사람', (g) => g.s.cc?.end === 'couple'], ['배봉산 정상 가 본 사람', (g) => g.s.flags.viewDay != null],
  ['하늘못에 동전 던져 본 사람', (g) => g.s.flags.wishDay != null], ['시험 전날 밤새 본 사람', (g) => g.s.allnight != null], ['따릉이 타 본 사람', (g) => (g.s.stats?.bike || 0) > 0],
  ['생일이 여름인 사람', (g) => [6, 7, 8].includes(g.s.birthday?.m)], ['학식 열 번 넘게 먹은 사람', (g) => (g.s.stats?.meals || 0) > 10], ['학교 고양이 쓰다듬어 본 사람', (g) => Object.keys(g.s.cats || {}).length > 0],
];
async function sbh(G, v) {
  const { g, say, who } = G, [A, B] = who, R = { v }, drink = penaltyOf(G, R), order = ['me', ...who];
  await say([{ who: B, text: '손병호 게임! 손가락 다섯 개 펴고, 돌아가면서 "~한 사람 접어!"' },
    { who: A, text: '해당하는 사람은 하나씩 접고, 다 접으면 벌칙. 나만 빠지는 걸 부르는 게 요령이야 ㅋㅋ' }]);
  const left = Object.fromEntries(order.map((id) => [id, 5])), mine = {};
  const is = (id, t) => (id === 'me' ? !!t[1](g) : (mine[`${id}|${t[0]}`] ??= Math.random() < 0.5));
  const hands = () => order.map((id) => `${id === 'me' ? '나' : nameOf(G, id)} ${left[id]}`).join(' · ');
  const pool = SBH.slice().sort(() => Math.random() - 0.5);
  let i = 1 + Math.floor(Math.random() * 3), loser = null;
  while (!loser && pool.length) {
    const id = order[i];
    let t = pool[0];
    if (id === 'me') {
      const opts = pool.slice(0, 3).map((o) => ({ label: `${o[0]} 접어!${is('me', o) ? ' (나도 접음)' : ''}`, t: o }));
      t = (await quick({ title: `내 차례! 손가락 ${hands()}`, opts, ms: 7000 }))?.t || t; // 늦으면 첫째 것
    }
    pool.splice(pool.indexOf(t), 1);
    const fold = order.filter((o) => is(o, t));
    fold.forEach((o) => left[o]--);
    await say([{ who: id, text: `${t[0]} 접어!` }]);
    g.toast(fold.length ? `✊ ${fold.map((o) => (o === 'me' ? '나' : nameOf(G, o))).join('·')} 접음 · ${hands()}` : `🖐️ 아무도 안 접음 · ${hands()}`);
    loser = fold.find((o) => left[o] <= 0) || null;
    i = (i + 1) % 4;
  }
  if (!loser) await say([{ who: A, text: '다들 손가락이 남았네? 무승부 ㅋㅋ' }]);
  else { await say(loser === 'me' ? [{ who: pick(who), text: '다 접었다! 걸렸네 ㅋㅋㅋ' }] : [{ who: loser, text: '아 다 접었어 ㅋㅋㅋ 나 너무 털렸다' }]); await drink(loser); }
  return { v: R.v, out: R.v >= 100 };
}

// 369: 돌아가며 수를 세다가 3·6·9가 든 수에선 수 대신 그 개수만큼 박수 (33 = 짝짝). 틀리거나 늦으면 벌칙. 갈수록 빨라진다
async function g369(G, v) {
  const { say, who } = G, [A, B, C] = who, R = { v }, drink = penaltyOf(G, R), order = ['me', ...who];
  await say([{ who: C, text: '369 하자! 수를 세다가 3, 6, 9가 들어가면 숫자 대신 박수!' }, { who: A, text: '33은 짝짝, 두 번! 틀리거나 늦으면 벌칙~' }]);
  const claps = (n) => [...String(n)].filter((c) => '369'.includes(c)).length;
  let i = 1 + Math.floor(Math.random() * 3), loser = null, log = [];
  for (let n = 1; n <= 40 && !loser; n++, i = (i + 1) % 4) {
    const id = order[i], c = claps(n);
    if (id === 'me') {
      const opts = [{ label: String(n), c: 0 }, { label: '👏 짝!', c: 1 }, { label: '👏👏 짝짝!', c: 2 }].sort(() => Math.random() - 0.5);
      const o = await quick({ title: `${log.join(' → ')}${log.length ? ' → ' : ''}내 차례!`, opts, ms: Math.max(2200, 4300 - n * 55) });
      log = [];
      if (!o || o.c !== c) { loser = 'me'; await say([{ who: 'me', text: o ? o.label : '어… 어…?' }, { who: pick(who), text: `땡! ${n}${c ? `${'013678'.includes(String(n).slice(-1)) ? '은' : '는'} ${'짝'.repeat(c)}이지!` : '에서 박수 치면 어떡해!'} 벌칙 ㅋㅋㅋ` }]); }
    } else if (n > 8 && Math.random() < 0.12) { // 동기가 틀린다
      loser = id; await say([{ who: id, text: c ? `${n}!` : '짝!' }, { who: id === A ? B : A, text: `ㅋㅋㅋ 땡! ${c ? '박수 쳤어야지!' : '거기서 왜 박수야'} 마셔~` }]);
    } else log.push(`${nameOf(G, id)} ${c ? '짝'.repeat(c) : n}`);
  }
  if (!loser) await say([{ who: B, text: '40까지 아무도 안 틀렸어! 다들 정신 멀쩡하네 ㅋㅋ' }]);
  else await drink(loser);
  return { v: R.v, out: R.v >= 100 };
}

const GAMES = [['어목조동', amjd], ['베스킨라빈스 31', br31], ['손병호 게임', sbh], ['369', g369]];
async function drinkGame(G, v) {
  const f = G.g.s.flags, [name, run] = pick(GAMES.filter(([n]) => n !== f.drinkGame));
  f.drinkGame = name;
  const [A, B] = G.who;
  await G.say([{ who: B, text: `술게임 하자! 오늘은 ${name} 어때?` }]);
  const o = await G.choose([{ label: '좋아, 하자!', go: true }, { label: '난 구경할게 ㅎㅎ', lines: [{ who: A, text: '오케이! 구경도 재밌지. 하고 싶으면 언제든 껴~' }] }]);
  return o.go ? run(G, v) : { v, out: false };
}
// 일일호프 경품 추첨 (경품은 게임에서 정한 것, 가방에 들어가지는 않는다)
async function raffle(G) {
  const { g, say, who } = G, [A, B] = who, no = 10 + Math.floor(Math.random() * 80), win = Math.random() < 0.4;
  await say([{ who: '학생회장', text: '자, 경품 추첨 시작합니다! 다들 티켓 번호 확인해 주세요~' },
    { who: '학생회장', text: win ? `${no}번! ${no}번 누구세요?` : `${no + 7}번! …${no + 7}번 안 계세요?` }]);
  if (!win) { await say([{ who: B, text: '아깝다~ 내 번호 바로 옆이었는데 ㅋㅋ' }]); return; }
  const prize = pick(['학생식당 식권 다섯 장', '이루매 인형', '편의점 상품권', '보조배터리']);
  await say([{ who: 'me', text: `어?! 저 ${no}번이요!` }, { who: A, text: `대박!! ${prize} 당첨 ㅋㅋㅋ` }]);
  g.gainXP(10); g.toast(`🎁 경품 당첨: ${prize}! 경험치 +10`, 'gold');
}
// 과팅 아이스브레이킹: 이상형 질문 고르기 (MEETS.gwating). 두 판 동안 내가 질문 카드를 고르면 상대 과가 답하고, 맞은편 사람이 같은 질문을 돌려준다.
//   내 답이 맞은편 사람 답과 같으면 '통했다'. 벌칙·벌주 없이 가볍게 끝난다 (통했으면 인스타 맞팔)
const IDEAL = [
  { q: '이상형 키워드 하나만 말해 주세요!', a: ['웃는 게 예쁜 사람', '대화가 잘 통하는 사람', '자기 일 열심히 하는 사람', '밥 잘 먹는 사람'] },
  { q: '연락은 자주가 좋아요, 가끔이 좋아요?', a: ['자주! 하루 종일 톡', '가끔이어도 꾸준히', '톡보다 전화 한 통'] },
  { q: '첫 데이트는 어디가 좋아요?', a: ['한강 산책', '맛집 탐방', '전시회나 영화', '조용한 카페'] },
  { q: '주말엔 주로 뭐 해요?', a: ['집에서 푹 쉬어요', '친구들 만나요', '운동해요', '알바해요'] },
];
async function idealGame(G) {
  const { g, say, choose, who } = G, [A, B, C] = who, [S0, S1] = BLIND_NAMES, cards = IDEAL.slice().sort(() => Math.random() - 0.5);
  await say([{ who: A, text: '다들 어색하죠 ㅋㅋ 질문 카드 골라서 돌아가며 답하기 해요!' }, { who: S0, text: '좋아요! 먼저 하나 골라 주세요~' }]);
  let same = 0;
  for (let r = 0; r < 2; r++) {
    const c = (await choose(cards.slice(r * 2, r * 2 + 2).map((o) => ({ label: `🃏 ${o.q}`, c: o })))).c;
    const a0 = pick(c.a), a1 = pick(c.a.filter((x) => x !== a0));
    await say([{ who: 'me', text: c.q }, { who: S1, text: `음… 저는 ${a1}!` }, { who: S0, text: `저는 ${a0}! 그쪽은요?` }]);
    const o = await choose(c.a.map((x) => ({ label: x, x })));
    if (o.x === a0) { same++; await say([{ who: S0, text: '헐 저랑 똑같다! 통했네요 ㅋㅋ' }, { who: B, text: '오~~ 벌써 통했대 ㅋㅋㅋ' }]); }
    else await say([{ who: S0, text: `오, ${o.x}! 그것도 좋다 ㅎㅎ` }]);
  }
  if (same) { await say([{ who: S0, text: same > 1 ? '두 번이나 통했네요 ㅋㅋ 우리 인스타 맞팔해요!' : '오늘 재밌었어요! 인스타 맞팔해요 ㅎㅎ' }]); g.toast(`📱 ${S0}${josa(S0, '이와', '와')} 인스타 맞팔!`); }
  else await say([{ who: S1, text: '다들 취향이 다 달라서 더 재밌었어요 ㅋㅋ' }]);
  await say([{ who: C, text: '다음엔 다 같이 학식 먹어요! 우리가 살게요 ㅋㅋ' }]);
}

export async function runMeetup(g, inv) {
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  const m = MEETS[inv.kind], D = g.cine, st = g.story, s = g.s, cam = g.cam.camera;
  const [A, B, C] = inv.who;
  const P = g.placeById[placeOf(m)], [px, pz] = P.spot;
  const people = [{ id: 'me', look: s.look }, ...inv.who.map((id) => ({ id, look: CAST[id].look }))];
  const say = async (lines) => {
    $('st-sub').classList.remove('hidden');
    for (const L of lines) { focus = L.who; await st.runLines([L]); }
    $('st-sub').classList.add('hidden');
  };
  // 고르기: 방금 한 말 아래에 단추. 고른 항목을 돌려준다
  const choose = async (opts) => {
    $('st-sub').classList.remove('hidden');
    focus = 'me';
    const o = await st.ask(opts);
    $('st-sub').classList.add('hidden');
    if (o.bond) st.bond(o.bond);
    if (o.lines) await say(o.lines);
    return o;
  };
  const t0 = s.t;
  const other = m.blind ? pick(COLLEGES.flatMap((c) => c.depts.map((d) => d.name)).filter((n) => n !== g.deptName())) : null; // 과팅 상대 과
  D.begin({ hour: 12.5 });
  await D.fade(true);
  const R = buildRoom(m, people, g.deptName());
  const O = V(px, g.world.groundAt(px, pz) + 400, pz);
  R.group.position.copy(O);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  // 카메라: 아무도 말하지 않으면 테이블을 천천히 돌고, 말하는 사람이 있으면 테이블 건너편에서 그 사람을 비춘다
  let focus = null, photo = false, first = true;
  const cp = V(0, 0, 0), cl = V(0, 0, 0), tp = V(0, 0, 0), tl = V(0, 0, 0), C0 = O.clone().add(V(0, 0.9, 0));
  const PH = m.blind ? V(3.0, 2.1, 0) : V(2.05, 1.45, 0.25); // 단체 사진 사진기 자리 (과팅은 긴 테이블 끝에서 여덟 명을)
  D.shot((dt, t) => {
    const h = focus && R.heads[focus];
    if (photo) { tp.copy(O).add(PH); tl.copy(O).add(V(0, 1.0, 0)); }
    else if (h && m.blind) { tp.copy(O).add(V(h.x * 0.5, 1.75, -Math.sign(h.z) * 1.75)); tl.copy(O).add(h); } // 과팅: 맞은편 줄 머리 너머에서
    else if (h) {
      const d = V(h.x, 0, h.z).normalize();
      tp.copy(O).add(V(-d.x * 1.25 + d.z * 0.35, 1.42, -d.z * 1.25 - d.x * 0.35)); tl.copy(O).add(h).add(V(0, -0.05, 0));
    } else { const a = 0.6 + t * 0.1; tp.copy(C0).add(V(Math.sin(a) * 2.3, 0.95, Math.cos(a) * 1.9)); tl.copy(C0); }
    // 카메라가 1m 넘게 옮겨 가야 하면 (둘레 ↔ 말하는 사람, 말하는 사람끼리, 사진 자리) 미끄러지지 않고 바로 자른다 (한강·총MT와 같은 고침, 사용자 2026-12-11 "그렇게 해줘")
    const k = first || cp.distanceTo(tp) > 1 ? 1 : 1 - Math.exp(-dt * 2.4);
    first = false;
    cp.lerp(tp, k); cl.lerp(tl, k);
    cam.position.copy(cp); cam.lookAt(cl);
  });
  let tt = 0;
  D.tick = (dt) => { tt += dt; for (const [id, ch] of Object.entries(R.chars)) if (id !== 'me') ch.root.rotation.z = Math.sin(tt * 1.3 + id.length) * 0.015; };
  await D.fade(false, { ms: 1200 });
  await D.caption(m.name, { sub: `${g.timeText()} · ${m.sub || '동기 번개'}${other ? ` · ${other}` : ''}`, ms: 2200 });

  const hello = m.hello ? m.hello(A, B, other) : {
    grill: [{ who: A, text: '왔다! 여기 앉아. 고기 방금 올렸어.' }, { who: B, text: '여기 통삼겹 진짜 두껍다. 잘 구워야 돼.' }],
    pajeon: [{ who: A, text: '왔어? 파전 방금 나왔어!' }, { who: B, text: '회기 파전골목은 막걸리랑 같이 먹어야 제맛이래.' },
      { who: C, text: '여기 골목은 1960년대부터 대학생들한테 크고 싼 파전을 팔던 데래. 그래서 이렇게 크대!' }], // 나무위키 '회기역' 주변 (2026-12-09)
    beer: [{ who: A, text: '왔다! 감자튀김 시켜 놨어.' }, { who: B, text: '과제 끝난 기념이다. 오늘은 다 잊자!' }],
    pot: [{ who: A, text: '왔다! 요구르트 소주 벌써 시켜 놨어. 공사판 왔으면 이거지!' }, { who: B, text: '달달해서 술술 넘어가는데 그게 함정이야 ㅋㅋ 오늘 조심해.' }],
  }[m.table];
  await say(hello);

  // (19·종강총회) 불판 여러 점 굽기 (eat_games.js grill, 제안서 A1): 네 점이 따로 익는다. 노릇할 때 뒤집고, 두 면 다 노릇하면 접시로
  if (m.table === 'grill') {
    await say([{ who: C, text: '고기 굽는 건 너한테 맡긴다. 노릇해지면 바로 뒤집어!' }]);
    focus = null; // 테이블을 돌며 불판 위 고기가 보이게
    const r = await grill($('mt-game'), { n: R.meat.length, title: '고기 굽기', touch: g.input.isTouch, panel: true, onColor: (i, c) => R.meat[i].material.color.set(c) });
    const good = r.good >= r.n - 1;
    await say([good ? { who: B, text: '와, 굽는 거 장인인데? 고기 담당 확정!' } : { who: B, text: 'ㅋㅋㅋ 괜찮아, 탄 건 내가 먹을게.' }]);
    if (good) st.bond({ [B]: 1 });
  }

  // 잔 받기
  let v = null;
  await say([{ who: A, text: `자, ${m.drink} 한 잔씩 받아!` }]);
  const drinking = (await choose([{ label: `${m.drink} 받기`, drink: true }, { label: '나는 음료수로 할게' }])).drink;
  if (drinking) { v = 22; meter(D, v); } else await say([{ who: A, text: '오케이, 사이다 한 병 추가요!' }]);
  await say([{ who: A, text: m.cheers || '다들 잔 들어! 우리 과를 위하여!' }]);
  focus = null;
  const hit = await clink(g.input.isTouch);
  await say([hit ? { who: B, text: '위하여~!! 타이밍 완벽했다.' } : { who: C, text: 'ㅋㅋㅋ 혼자 늦었어. 다시, 위하여!' }]);
  if (hit) st.bond({ [A]: 1 });

  // 대화 고르기 (과팅은 아래 이상형 질문 고르기로 대신한다)
  const T = TOPICS[(s.chat?.n || 0) % TOPICS.length];
  if (!m.blind) { await say(T.ask(A, B)); await choose(T.opts(A, B)); }

  // 술게임 (주량 막대): 모든 술자리에서 넷 가운데 하나 (drinkGame. 사용자 2026-12-10 19·파전·봉구비어에도 넣기로).
  //   봉구비어에서 술을 마시면 반은 뿅맥 단계 고르기 (사용자 2026-12-07 "지금은 타이밍 맞추는 거밖에 없어서").
  //   서브 퀘스트 '봉구비어 뿅맥'으로 온 날은 퀘스트 이름대로 늘 뿅맥 (감사 2026-12-10)
  let out = false;
  const G = { g, D, say, choose, who: inv.who, me: s.name, drinking, drinkName: m.drink };
  const ppmQuest = inv.kind === 'bonggu' && s.sideOn === 'bonggu' && s.side?.bonggu == null;
  if (m.blind) await idealGame(G); // 과팅: 술게임 없이 이상형 질문 고르기
  else if (m.table === 'beer' && drinking && (ppmQuest || Math.random() < 0.5)) ({ v, out } = await ppm(G, v));
  else ({ v, out } = await drinkGame(G, v));

  if (m.raffle && !out) await raffle(G);
  const names = inv.who.map((id) => CAST[id].name.slice(-2)).join('·');
  if (out) {
    // 필름 끊김: 흔들리고 흐려지다 눈이 감긴다 → 흐릿한 사진 한 장(다음 날 단톡방) → 다음 날 아침 기숙사
    await say([{ who: B, text: '야… 너 괜찮아? 눈이 반쯤 감겼는데?' }]);
    D.shake(2.2); D.blur(4);
    await takePhoto(g, `${m.short} 번개 · 어제…?`, { blur: 6, quiet: true });
    await D.blink({ times: 2, hold: 260 });
    await D.fade(true, { ms: 2600 });
    meter(D, null);
    await D.caption('……', { ms: 1600 });
  } else {
    // 단체 사진
    meter(D, null);
    await say([{ who: C, text: '오늘 기념으로 사진 한 장 찍자!' }]);
    photo = true;
    for (const [id, ch] of Object.entries(R.chars)) {
      const h = R.heads[id];
      ch.root.rotation.y = Math.atan2(PH.x - h.x, PH.z - h.z); // 사진기 쪽으로 몸을 돌린다
    }
    await wait(1600);
    await takePhoto(g, other ? `${m.short} · ${g.deptName()} × ${other}` : `${m.short} 번개 · ${names}`);
    photo = false;
  }

  // 계산 (N빵)
  const cost = s.money >= m.cost ? m.cost : 0;
  s.money -= cost;
  if (!out) await say([cost ? { who: A, text: `계산은 N빵! 한 사람에 ${won(m.cost)}.` } : { who: A, text: '오늘은 내가 낼게. 다음에 맛있는 거 사 줘!' }]);
  if (!out) await D.fade(true);
  // 끝: 가게 앞 (두 시간 뒤) 또는 다음 날 아침 내 방 (기숙사생이 아니고 자취방이 있으면 자취방, 그 밖엔 기숙사)
  const bonds = Object.fromEntries(inv.who.map((id) => [id, 1]));
  const ownRoom = !s.dorm?.in && s.home;
  if (out) {
    const home = (ownRoom && g.placeById.myroom?.spot) || g.placeById.dorm?.spot || P.spot;
    g.advance((g.day + 1) * 1440 + 9 * 60 - s.t);
    g.player.place(home[0], home[1], g.player.heading);
    // 눈을 뜨면 기숙사 천장: 흐릿하다 또렷해진다
    const W = wakeRoom(), O2 = V(home[0], g.world.groundAt(home[0], home[1]) + 400, home[1]);
    W.position.copy(O2);
    D.setPiece(W, { hideWorld: true });
    D.shake(0); D.blur(6);
    D.firstPerson(O2.clone().add(V(-0.9, 0.68, 0.0)), { yaw: 0, pitch: 1.3, look: false });
    $('cn-lids').classList.add('shut');
    await D.caption('다음 날 아침', { ms: 1400 });
    await D.fade(false, { ms: 600 });
    $('cn-lids').classList.remove('shut'); await wait(700);
    D.tween(2200, (k) => D.blur(6 * (1 - k)));
    await D.blink({ times: 2, hold: 300 });
    await say([{ who: 'me', text: '으… 머리야. 여기 내 방이네…? 어떻게 왔지?' }]);
    await D.fade(true, { ms: 700 });
  } else {
    g.advance(Math.max(90, inv.at + 120 - t0));
    g.player.place(px, pz, g.player.heading);
  }
  D.end();
  await D.fade(false, { ms: 900 });
  st.bond(bonds);
  g.gainXP(25);
  g.toast(out ? `🥴 어떻게 ${ownRoom ? '자취방' : '기숙사'}에 왔는지 기억이 안 난다…${cost ? ` · ${won(cost)}` : ''}`
    : `${m.icon} ${m.name} 번개 끝! ${cost ? `${won(cost)} · ` : ''}경험치 +25`, out ? '' : 'gold');
  return { blackout: out, photo: !out };
}
