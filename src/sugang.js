// 수강신청 풀코스 (아이디어: "수강신청을 근처 피시방(레드포스, 아크)에서 하는.. ui 는 컴퓨터 화면이고 진짜 시립대 수강신청 화면을 띄우는 거지",
//   "예비수강신청 장바구니 경쟁률 전략 짜기 -> 네이비즘 정각 광클 -> …").
// 정문 앞 레드포스 PC방 → 자리에 앉아 1인칭으로 모니터에 다가간다 → 화면 가득 수강신청 화면만 (브라우저 탭 둘: 수강신청시스템, 서버시간).
//   1) 장바구니수강신청: 개설강좌 표의 '장바구니인원'과 '수강정원'을 보고 최대 12과목을 담는다 (학교 화면처럼 경쟁률은 비율로 안 보여 주고 숫자 둘만)
//   2) 서버시간 탭: 09:59:40 부터 초 시계. 59분이면 빨간 글씨, 51초부터 배경이 점점 분홍 (네이비즘 화면 연출)
//   3) 10:00:00 수강신청(학생): [장바구니조회] → 줄마다 [수강신청]. 수강인원이 장바구니 경쟁만큼 빠르게 차오른다. 처리 중 → 신청결과 표 또는 알림
//   4) 너무 빨리 연타하면 '수강매크로방지' 그림 글자 입력
//   5) 로그아웃: 신청한 과목은 시간표에 들어간다. 놓친 과목은 '더 신청하기'(강좌조회)나 PC방 '시간표 고치기'에서 다른 과목으로
//   6) 본 신청이 열린 뒤엔 왼쪽 메뉴·[조회]·[장바구니 담기]로 장바구니에 더 담거나 강좌조회에서 바로 신청한다. 이미 신청한 과목이 있으면 (다시 들어옴)
//      기다리기 없이 강좌조회로 바로 연다 (사용자 2026-12-10 "피시방 가면 수강신청은 항상 할 수 있게", "장바구니 조회 강의 조회 버튼이 있는데 진짜 누를 수 있게")
// 화면 모양·열·색은 학교 사용자 지침서(2024.7 차세대) 캡처 묘사를 보고 닮게 그렸다 (/workspace/uos-online-research/info/sugang_screen.md).
// 정원 초과·시간 중복·학점 초과 알림 문구는 공개 자료에서 찾지 못해 지어낸 문구다. 정원·장바구니인원은 게임 값이다.
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { randomLook } from './figure.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { WEEKDAYS } from './timetable.js';
import { dateOfDay } from './season.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const DAYS = '월화수목금토일';
export const PCBANG = { id: 'pcbang', name: '레드포스 PC방', point: [-518.7, -92.9] }; // 전농로 222 3층 (네이버 플레이스 37.58394, 127.05362)
// 강의시간 표기의 건물 번호 (학교 수강안내: "5301"은 5번 건물 3층 01호)
const BNUM = { 전농관: 1, 제1공학관: 2, 건설공학관: 3, 창공관: 4, 인문학관: 5, 배봉관: 6, 대학본부: 7, 자연과학관: 8, 과학기술관: 14, '21세기관': 15,
  조형관: 16, 정보기술관: 19, 법학관: 20, 미래관: 33, 음악관: 35, '100주년 기념관': 37, 시대융합관: 39 };
const CART_MAX = 12, OPEN0 = 20; // 서버시간 09:59:40 부터
const TERM_DAYS = 112; // 한 학기 게임 날 수 (game.js 와 같다)

const h32 = (str) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// 강의시간: 요일[교시들]/건물번호-호실 (1교시 09:00, 매 교시 정각)
export function slotText(c) {
  const per = (d) => { const a = Math.floor((d.s - 540) / 60) + 1, b = Math.floor((d.s + d.dur - 1 - 540) / 60) + 1; return Array.from({ length: b - a + 1 }, (_, i) => a + i).join(','); };
  const room = String(c.room).replace('호', ''), bn = BNUM[c.b];
  return `${c.days.map((d) => `${WEEKDAYS[d.d]}[${per(d)}]`).join(' ')}/${bn ? `${bn}-${room}` : `${c.b} ${room}`}`;
}
// 과목 경쟁: 정원과 장바구니인원 (과목·학기마다 같은 값)
function demand(c, term) {
  const r = h32(`${c.code}:${c.sec}:${term}`);
  const cap = c.kind === '교필' ? 40 : c.cat === 'general' ? 50 + (r % 4) * 20 : 40 + (r % 3) * 10;
  const ratio = c.kind === '교필' ? 1.0 + ((r >>> 5) % 40) / 100 : 0.5 + ((r >>> 5) % 150) / 100;
  return { cap, cart: Math.round(cap * ratio), ratio };
}

// ------------------------------------------------------------ PC방 세트
function screenTex(seed, login) {
  return canvasTex(512, 320, (x, w, h) => {
    x.scale(2, 2); w /= 2; h /= 2; // 모니터에 바짝 다가가도 흐리지 않게 두 배로 그린다
    if (login) {
      x.fillStyle = '#eaecf1'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffffff'; x.fillRect(68, 26, 120, 112);
      x.fillStyle = '#005eb8'; x.fillRect(68, 26, 120, 22); x.fillRect(80, 112, 96, 14);
      x.fillStyle = '#c9ced8'; x.fillRect(80, 64, 96, 10); x.fillRect(80, 82, 96, 10);
      return;
    }
    // 다른 손님 화면 (사용자 2026-12-08 "피시방에서 우리 컴 말고 다른 컴은 롤, 피파 하는 화면으로"): 번갈아 AOS(롤 같은) 판, 축구 게임(피파 같은) 판.
    //   실제 게임 캡처·로고는 쓰지 않고 장르 모양만 그린다
    let k = seed * 9301 + 49297;
    const rnd = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
    (seed % 2 ? drawMoba : drawSoccer)(x, w, h, rnd);
  });
}
// AOS 판: 위에서 본 숲·길·강, 영웅 동그라미와 체력 줄, 아래 스킬 칸, 오른쪽 아래 작은 지도
function drawMoba(x, w, h, rnd) {
  x.fillStyle = '#2f4a2a'; x.fillRect(0, 0, w, h);
  x.lineCap = 'round';
  x.strokeStyle = '#7a6a4a'; x.lineWidth = 26; x.beginPath(); x.moveTo(-10, h + 10); x.lineTo(w + 10, -10); x.stroke(); // 가운데 길
  x.strokeStyle = 'rgba(70,140,170,0.75)'; x.lineWidth = 18; x.beginPath(); x.moveTo(-10, 20); x.quadraticCurveTo(w * 0.5, h * 0.55, w + 10, h - 10); x.stroke(); // 강
  for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? '#1f3a1c' : '#284a24'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 6 + rnd() * 9, 0, Math.PI * 2); x.fill(); } // 숲
  const hero = (px, py, c) => {
    x.fillStyle = c; x.beginPath(); x.arc(px, py, 6, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 1; x.stroke();
    x.fillStyle = '#111'; x.fillRect(px - 9, py - 13, 18, 3); x.fillStyle = c === '#4aa3ff' ? '#3ddc6a' : '#ff4a4a'; x.fillRect(px - 9, py - 13, 18 * (0.3 + rnd() * 0.7), 3);
  };
  for (let i = 0; i < 6; i++) { const t = 0.3 + rnd() * 0.4; x.fillStyle = i % 2 ? '#7fb4ff' : '#ff8a8a'; x.fillRect(t * w + (rnd() - 0.5) * 30, (1 - t) * h + (rnd() - 0.5) * 20, 3, 3); } // 졸병
  for (let i = 0; i < 3; i++) hero(w * (0.35 + rnd() * 0.25), h * (0.3 + rnd() * 0.3), '#4aa3ff');
  for (let i = 0; i < 2; i++) hero(w * (0.5 + rnd() * 0.25), h * (0.2 + rnd() * 0.3), '#ff5a5a');
  // 아래 스킬 칸
  x.fillStyle = 'rgba(10,14,20,0.88)'; x.fillRect(w * 0.27, h - 26, w * 0.46, 26);
  x.fillStyle = '#c8a24a'; x.beginPath(); x.arc(w * 0.27 + 12, h - 13, 9, 0, Math.PI * 2); x.fill();
  for (let i = 0; i < 4; i++) { x.fillStyle = ['#3d6fd1', '#a04bd1', '#d18a3d', '#d13d4f'][i]; x.fillRect(w * 0.27 + 26 + i * 17, h - 22, 14, 12); }
  x.fillStyle = '#3ddc6a'; x.fillRect(w * 0.27 + 26, h - 8, 64 * (0.5 + rnd() * 0.5), 3); x.fillStyle = '#3d8bff'; x.fillRect(w * 0.27 + 26, h - 4, 64 * (0.4 + rnd() * 0.6), 2);
  // 작은 지도, 점수
  x.fillStyle = '#16261a'; x.fillRect(w - 42, h - 42, 40, 40); x.strokeStyle = '#7a6a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(w - 40, h - 4); x.lineTo(w - 4, h - 40); x.stroke();
  for (let i = 0; i < 6; i++) { x.fillStyle = i < 3 ? '#4aa3ff' : '#ff5a5a'; x.fillRect(w - 40 + rnd() * 34, h - 40 + rnd() * 34, 3, 3); }
  x.fillStyle = 'rgba(10,14,20,0.8)'; x.fillRect(w / 2 - 34, 0, 68, 12);
  x.font = `700 9px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#7fb4ff'; x.fillText(String(3 + Math.floor(rnd() * 12)), w / 2 - 20, 6); x.fillStyle = '#ffffff'; x.fillText(`${10 + Math.floor(rnd() * 20)}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`, w / 2, 6);
  x.fillStyle = '#ff8a8a'; x.fillText(String(2 + Math.floor(rnd() * 12)), w / 2 + 20, 6);
}
// 축구 게임 판: 중계 화면처럼 비스듬히 본 경기장, 두 팀 선수, 왼쪽 위 점수판, 오른쪽 아래 선수 위치 판
function drawSoccer(x, w, h, rnd) {
  x.fillStyle = '#1b1f2b'; x.fillRect(0, 0, w, h * 0.3);
  for (let i = 0; i < 140; i++) { x.fillStyle = ['#c9d3e6', '#e6c9c9', '#3a4360', '#d8d0a8'][i % 4]; x.fillRect(rnd() * w, rnd() * h * 0.27, 2, 2); } // 관중석
  const top = h * 0.3, L = (y) => (w * 0.5) * (0.62 + 0.38 * ((y - top) / (h - top))); // y 높이에서 경기장 반폭
  for (let i = 0; i < 8; i++) { // 잔디 줄무늬
    const y0 = top + ((h - top) * i) / 8, y1 = top + ((h - top) * (i + 1)) / 8;
    x.fillStyle = i % 2 ? '#3f8f3a' : '#47a042'; x.beginPath(); x.moveTo(w / 2 - L(y0), y0); x.lineTo(w / 2 + L(y0), y0); x.lineTo(w / 2 + L(y1), y1); x.lineTo(w / 2 - L(y1), y1); x.fill();
  }
  x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1.2;
  x.beginPath(); x.moveTo(w / 2 - L(top), top); x.lineTo(w / 2 + L(top), top); x.lineTo(w / 2 + L(h), h); x.lineTo(w / 2 - L(h), h); x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(w / 2, top); x.lineTo(w / 2, h); x.stroke();
  x.beginPath(); x.ellipse(w / 2, top + (h - top) * 0.55, 26, 12, 0, 0, Math.PI * 2); x.stroke();
  const man = (px, py, c) => { const sz = 0.6 + 0.4 * ((py - top) / (h - top)); x.fillStyle = c; x.fillRect(px - 2.5 * sz, py - 9 * sz, 5 * sz, 7 * sz); x.fillStyle = '#f0d0b0'; x.fillRect(px - 1.5 * sz, py - 12 * sz, 3 * sz, 3 * sz); x.fillStyle = '#222'; x.fillRect(px - 2 * sz, py - 2 * sz, 4 * sz, 2 * sz); };
  for (let i = 0; i < 14; i++) { const py = top + 12 + rnd() * (h - top - 16), px = w / 2 + (rnd() * 2 - 1) * L(py) * 0.9; man(px, py, i % 2 ? '#d83a3a' : '#2f5fd8'); }
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(w * (0.4 + rnd() * 0.2), top + (h - top) * (0.4 + rnd() * 0.3), 1.8, 0, Math.PI * 2); x.fill();
  // 점수판 (팀 이름 없이 색 칸)
  x.fillStyle = 'rgba(8,10,16,0.9)'; x.fillRect(6, 6, 84, 14);
  x.fillStyle = '#2f5fd8'; x.fillRect(8, 8, 8, 10); x.fillStyle = '#d83a3a'; x.fillRect(54, 8, 8, 10);
  x.font = `700 9px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.fillText(`${Math.floor(rnd() * 3)} - ${Math.floor(rnd() * 3)}`, 35, 13); x.fillText(`${20 + Math.floor(rnd() * 70)}'`, 76, 13);
  // 선수 위치 판
  x.fillStyle = 'rgba(20,60,30,0.85)'; x.fillRect(w - 46, h - 28, 42, 24); x.strokeStyle = 'rgba(255,255,255,0.6)'; x.strokeRect(w - 46, h - 28, 42, 24);
  for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#ff6a6a' : '#6a9aff'; x.fillRect(w - 44 + rnd() * 38, h - 26 + rnd() * 20, 2, 2); }
}
function buildRoom() {
  const grp = new THREE.Group();
  grp.name = 'PC방 (수강신청 세트)';
  const B = Boxes(), RX = 4.5, RZ = 3.6, H = 2.7;
  B.box(RX * 2, 0.1, RZ * 2, 0, -0.05, 0, '#4a4b55');
  B.box(RX * 2, H, 0.1, 0, H / 2, -RZ, '#3a3d4c'); B.box(RX * 2, H, 0.1, 0, H / 2, RZ, '#3a3d4c');
  B.box(0.1, H, RZ * 2, -RX, H / 2, 0, '#33364a'); B.box(0.1, H, RZ * 2, RX, H / 2, 0, '#33364a');
  B.box(RX * 2, 0.1, RZ * 2, 0, H + 0.05, 0, '#1a1b22');
  const rows = [-1.6, 0.8], cols = [-3.2, -1.95, -0.7, 0.55, 1.8, 3.05];
  const scr = [];
  for (const z of rows) {
    B.box(8.0, 0.05, 0.75, -0.08, 0.74, z - 0.3, '#5a5c68'); // 긴 책상
    B.box(8.0, 0.36, 0.04, -0.08, 0.92, z - 0.66, '#44465a'); // 칸막이
    for (const x of cols) {
      B.box(0.62, 0.38, 0.04, x, 1.07, z - 0.52, '#0e0f12'); // 모니터 틀
      B.box(0.06, 0.18, 0.06, x, 0.85, z - 0.55, '#0e0f12');
      B.box(0.44, 0.02, 0.15, x, 0.775, z - 0.2, '#15161a'); // 키보드
      B.box(0.5, 0.5, 0.5, x, 0.25, z + 0.35, '#6a1e26'); B.box(0.5, 0.7, 0.1, x, 0.85, z + 0.6, '#8a2630'); // 의자 (빨간 게이밍 의자)
      scr.push([x, z]);
    }
  }
  grp.add(B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
  // 벽 위 LED 띠, 모니터 화면 (빛나는 그림)
  const led = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  for (const [x, z, w, d, c] of [[0, -RZ + 0.08, RX * 2, 0.03, '#ff2f6d'], [0, RZ - 0.08, RX * 2, 0.03, '#2fd0ff'], [-RX + 0.08, 0, 0.03, RZ * 2, '#a04bff'], [RX - 0.08, 0, 0.03, RZ * 2, '#a04bff']]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), led(c)); m.position.set(x, H - 0.12, z); grp.add(m);
  }
  // 천장 조명판 (빛나는 판 + 은은한 불빛)
  for (const x of [-2.6, 0, 2.6]) for (const z of [-1.4, 1.2]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.5), new THREE.MeshBasicMaterial({ color: '#fff4e0', toneMapped: false }));
    m.position.set(x, H - 0.02, z); grp.add(m);
  }
  // 카운터와 간판 (입구 쪽 벽)
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(512, 100, (x, w, h) => {
    x.fillStyle = '#120408'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff2f45'; x.font = `900 62px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#ff2f45'; x.shadowBlur = 18; x.fillText('REDFORCE PC', w / 2, h / 2 + 4);
  }), toneMapped: false }));
  sign.position.set(0, 2.15, -RZ + 0.07); grp.add(sign);
  const mine = [0.55, 0.8]; // 내 자리 (뒷줄 가운데 오른쪽)
  scr.forEach(([x, z], i) => {
    const me = x === mine[0] && z === mine[1];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.33), new THREE.MeshBasicMaterial({ map: screenTex(i + 1, me), toneMapped: false }));
    m.position.set(x, 1.07, z - 0.495); grp.add(m);
  });
  // 다른 손님 몇 명 (모니터를 보고 앉음)
  let seed = 11;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const [x, z] of scr.filter((_, i) => i % 3 !== 2)) {
    if (x === mine[0] && z === mine[1]) continue;
    const ch = makeCharacter({ ...randomLook(r), bag: null, shadows: false });
    ch.root.position.set(x, SIT_DROP, z + 0.3); ch.root.rotation.y = Math.PI; sit(ch);
    ch.armL.rotation.x = ch.armR.rotation.x = -1.1;
    grp.add(ch.root);
  }
  return { group: grp, mine };
}

// ------------------------------------------------------------ 교수님 연구실 세트 (빌넣)
function buildOffice() {
  const grp = new THREE.Group();
  grp.name = '교수 연구실 (빌넣 세트)';
  const B = Boxes(), RX = 2.1, RZ = 1.9, H = 2.6;
  B.box(RX * 2, 0.1, RZ * 2, 0, -0.05, 0, '#8a6f55'); // 마루
  B.box(RX * 2, H, 0.1, 0, H / 2, -RZ, '#e8e2d6'); B.box(RX * 2, H, 0.1, 0, H / 2, RZ, '#e8e2d6');
  B.box(0.1, H, RZ * 2, -RX, H / 2, 0, '#e3ddd0'); B.box(0.1, H, RZ * 2, RX, H / 2, 0, '#e3ddd0');
  B.box(RX * 2, 0.1, RZ * 2, 0, H + 0.05, 0, '#f4f1ea');
  // 뒷벽 책장 둘: 칸마다 색색 책
  let seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const BOOK = ['#7a2e2e', '#2e4a7a', '#2f6b4a', '#b08a3a', '#4a4a52', '#8a5a2e', '#5a3a7a', '#c9c2b0', '#1f2a3a'];
  for (const cx of [-1.25, 1.25]) {
    // 열린 책장: 뒤판·옆판·위판만 (통짜 상자면 책이 안에 묻혀 안 보인다)
    B.box(1.3, 2.2, 0.03, cx, 1.1, -RZ + 0.075, '#4e3928');
    B.box(0.04, 2.2, 0.36, cx - 0.63, 1.1, -RZ + 0.24, '#5b4330'); B.box(0.04, 2.2, 0.36, cx + 0.63, 1.1, -RZ + 0.24, '#5b4330');
    B.box(1.3, 0.04, 0.36, cx, 2.18, -RZ + 0.24, '#5b4330');
    for (let k = 0; k < 5; k++) {
      const y = 0.12 + k * 0.42;
      B.box(1.22, 0.03, 0.32, cx, y, -RZ + 0.26, '#6b5038');
      for (let x = cx - 0.57; x < cx + 0.55;) {
        const w = 0.035 + r() * 0.04, h = 0.26 + r() * 0.1;
        if (r() < 0.08) { x += 0.08; continue; }
        B.box(w, h, 0.24, x + w / 2, y + 0.015 + h / 2, -RZ + 0.27, BOOK[Math.floor(r() * BOOK.length)]);
        x += w + 0.004;
      }
    }
  }
  // 책상 (모니터, 서류 더미, 머그잔), 교수님 의자
  B.box(1.7, 0.05, 0.8, 0, 0.75, -0.55, '#6e4f36'); B.box(1.7, 0.7, 0.04, 0, 0.38, -0.17, '#5e422d');
  B.box(0.05, 0.72, 0.76, -0.82, 0.36, -0.55, '#5e422d'); B.box(0.05, 0.72, 0.76, 0.82, 0.36, -0.55, '#5e422d');
  B.box(0.55, 0.34, 0.03, 0.45, 1.02, -0.78, '#15171c'); B.box(0.05, 0.16, 0.05, 0.45, 0.84, -0.78, '#15171c');
  for (let i = 0; i < 6; i++) B.box(0.3, 0.012, 0.22, -0.5 + (i % 2) * 0.02, 0.785 + i * 0.013, -0.45, i % 3 ? '#f7f5ef' : '#e9e4d8');
  B.box(0.07, 0.09, 0.07, -0.15, 0.82, -0.35, '#2a4f7a');
  B.box(0.34, 0.06, 0.04, 0, 0.8, -0.2, '#2d2620'); // 이름패
  B.box(0.55, 0.45, 0.5, 0, 0.22, -1.05, '#2b2b30'); B.box(0.55, 0.8, 0.08, 0, 0.75, -1.33, '#2b2b30');
  // 문 앞 손님 의자
  B.box(0.45, 0.45, 0.45, 0.55, 0.22, 0.25, '#4a5a6a');
  grp.add(B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
  // 왼쪽 창 (낮 하늘), 천장 등
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(256, 176, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc9f0'); gr.addColorStop(1, '#e8f3fb'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#7aa36a'; x.fillRect(0, h * 0.72, w, h * 0.28); x.strokeStyle = '#f4f1ea'; x.lineWidth = 8; x.strokeRect(0, 0, w, h); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke();
  }), toneMapped: false }));
  win.position.set(-RX + 0.06, 1.5, -0.3); win.rotation.y = Math.PI / 2; grp.add(win);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.6), new THREE.MeshBasicMaterial({ color: '#fffaf0', toneMapped: false }));
  panel.position.set(0, H - 0.02, 0); grp.add(panel);
  // 교수님 (의자에 앉아 문 쪽을 본다)
  const prof = makeCharacter({ shirt: '#4b5a70', pants: '#2d3440', hair: '#a3a3a3', hairStyle: 0, outer: 2, inner: '#f2f2f0', shoe: '#3a2a20', bag: null, shadows: false });
  prof.root.position.set(0, SIT_DROP, -1.0); sit(prof);
  prof.armL.rotation.x = prof.armR.rotation.x = -1.0;
  grp.add(prof.root);
  return { group: grp, prof };
}

// ------------------------------------------------------------ 화면 (수강신청시스템 + 서버시간)
export class Sugang {
  constructor(game) { this.g = game; }

  // 이번 학기 신청할 수 있는 과목 줄 (전공: 내 학년까지, 교양필수, 교양선택 몇 개)
  rows() {
    const g = this.g, off = g.offerCache(g.term), year = g.catalog.yearOf(g.s), passed = g.passedCodes();
    const list = [...off.major.filter((c) => c.yr <= year + 1), ...off.general.filter((c) => c.kind === '교필'), ...off.general.filter((c) => c.kind !== '교필').slice(0, 10), ...off.other.slice(0, 3)]
      .filter((c) => !passed.has(c.code));
    return list.map((c, i) => ({ c, i, ...demand(c, g.term) }));
  }

  // 수강신청 변경 기간: 학기 첫 7일 (2026-1 학사달력 3/3~3/9)
  changing() { return this.g.day % TERM_DAYS < 7; }
  bills() {
    const g = this.g, B = g.s.bill;
    if (!B || B.term !== g.term || !this.changing()) return [];
    return B.list.filter((e) => !g.s.tt.list.some((x) => x.code === e.code));
  }
  sideLine() {
    const L = this.bills();
    return L.length ? { title: `🙏 빌넣: ${L[0].name}${L.length > 1 ? ` 외 ${L.length - 1}` : ''}`, desc: `정원이 찬 과목이에요. ${L.map((e) => `${e.name}(${e.b})`).join(', ')} 건물 교수님 연구실을 찾아가 증원을 부탁해 봐요. 변경 기간(개강 첫 주)까지만` } : null;
  }
  // 과목 건물 앞 (game.checkZones)
  zone() {
    const g = this.g, p = g.player.pos;
    for (const e of this.bills()) {
      const P = g.placeOfBuilding(e.b);
      if (P?.spot && Math.hypot(P.spot[0] - p.x, P.spot[1] - p.z) < (P.r || 10) + 4) return { kind: 'bill', ref: e, text: `🙏 교수님 연구실 문 두드리기 (빌넣: ${e.name})` };
    }
    return null;
  }
  // 빌넣 (아이디어: "이선좌 뜨면 교수님 연구실 찾아가 증원 빌넣 선택지 미니게임").
  // 증원은 교수님 재량이라 될 때도 안 될 때도 있다 (확률은 게임 값: 공손하고 까닭이 분명할수록, 전공필수일수록 잘 된다)
  async beg(e) {
    const g = this.g, st = g.story, s = g.s;
    if (this.on) return;
    this.on = true;
    const D = g.cine, p0 = g.player.pos, home = [p0.x, p0.z];
    D.begin({ hour: 12.5 });
    await D.fade(true);
    // 연구실 세트 (건물 자리 400m 위): 문 앞에 서서 책상 너머 교수님을 본다
    const R = buildOffice(), O = V(home[0], g.world.groundAt(home[0], home[1]) + 400, home[1]);
    R.group.position.copy(O);
    D.setPiece(R.group, { hideWorld: true });
    D.firstPerson(O.clone().add(V(0.15, 1.6, 1.55)), { yaw: Math.PI, pitch: -0.14, look: false });
    await D.fade(false, { ms: 800 });
    const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
    await say([{ who: 'me', text: `(${e.b} 교수님 연구실. 똑똑…)` }, { who: '교수님', text: '네, 들어오세요. 무슨 일로 왔어요?' }]);
    D.moveEye(O.clone().add(V(0.1, 1.55, 0.95)), { yaw: Math.PI, pitch: -0.16, ms: 1200 });
    $('st-sub').classList.remove('hidden');
    const o = await st.ask([
      { label: `안녕하세요, ${s.name}입니다. ${e.name} 수강신청 때 정원이 다 차서요… 꼭 듣고 싶어서 찾아왔습니다`, polite: true },
      { label: '1학년인데, 이번 학기 시간표에 이 과목이 꼭 필요해서요. 혹시 증원이 될까요?', polite: true },
      { label: '교수님~ 한 자리만 늘려 주세요 ㅎㅎ', polite: false },
    ]);
    $('st-sub').classList.add('hidden');
    let ok = o.polite; // 구현계획: 공손한 말을 고르면 성공
    const off = g.offerCache(g.term), c = [...off.major, ...off.general, ...off.other].find((x) => x.key === e.key);
    const why = c ? g.whyNot(c, g.catalog.limit(s), g.passedCodes()) : '과목을 찾지 못했어요';
    if (why && why !== 'in') ok = false; // 시간이 겹치거나 학점이 넘치면 증원돼도 못 넣는다
    s.bill.list = s.bill.list.filter((x) => x.key !== e.key);
    if (g.dest?.bill) { const nd = g.billDest(); if (nd) g.setDest(nd); else g.clearDest(); } // 다음 빌넣 과목으로, 없으면 길 안내 끄기
    if (ok) {
      await say([{ who: '교수님', text: '강의실에 자리가 조금 남아요. 이번만 증원해 줄게요. 대신 결석하지 말고 수업 잘 들어요.' }, { who: 'me', text: '감사합니다! 열심히 듣겠습니다!' }]);
      g.enroll(e.key, true);
      g.toast(`🙏 빌넣 성공! ${e.name} 시간표에 들어갔어요`, 'gold');
    } else {
      const hint = !why ? '음… 그렇게 부탁하면 곤란해요. 정원은 강의실 크기에 맞춘 거라 이번엔 어렵겠어요.' : why.startsWith('시간') ? `시간표를 보니 ${why.slice(7)} 수업이랑 겹치네요. 이번엔 어렵겠어요.` : why.startsWith('학점') ? '학점이 이미 꽉 찼네요. 이번엔 어렵겠어요.' : '미안하지만 강의실이 꽉 차서 더는 못 늘려요. 다음 학기에 꼭 들어요.';
      await say([{ who: '교수님', text: hint }, { who: 'me', text: '네… 알겠습니다. 감사합니다.' }]);
      g.toast(`${e.name} 빌넣은 안 됐어요. PC방 '시간표 고치기'에서 다른 과목을 찾아봐요`);
    }
    g.gainXP(10);
    await D.fade(true, { ms: 600 });
    g.player.place(home[0], home[1], g.player.heading);
    D.end();
    g.advance(20);
    await D.fade(false, { ms: 700 });
    this.on = false;
    g.refreshHUD(); g.save();
  }

  async run(P = this.g.placeById[PCBANG.id]) { // P: 들어간 PC방 (레드포스·아크)
    const g = this.g, D = g.cine;
    if (this.on) return;
    this.on = true;
    D.begin({ hour: 12.5 });
    await D.fade(true);
    const R = buildRoom(), [px, pz] = P.spot, O = V(px, g.world.groundAt(px, pz) + 400, pz);
    R.group.position.copy(O);
    D.setPiece(R.group, { hideWorld: true });
    const eye = O.clone().add(V(R.mine[0], 1.22, R.mine[1] + 0.32));
    // 내 자리 뒤에 서서 PC방을 한 번 보고 → 앉아서 → 모니터로 다가가 화면 가득
    D.firstPerson(O.clone().add(V(R.mine[0] - 0.4, 1.6, R.mine[1] + 1.9)), { yaw: Math.PI + 0.25, pitch: -0.16, look: false });
    await D.fade(false, { ms: 900 });
    await D.caption(P.name, { sub: `${g.timeText()} · 수강신청 하러 왔다`, ms: 1800 });
    await D.moveEye(eye, { yaw: Math.PI, pitch: -0.1, ms: 1600 });
    D.zoom(30, 1700);
    await D.moveEye(O.clone().add(V(R.mine[0], 1.08, R.mine[1] - 0.12)), { yaw: Math.PI, pitch: -0.02, ms: 1800 });
    await D.fade(true, { color: '#eaecf1', ms: 350 });
    const res = await this.screen();
    // 정원이 차서 놓친 과목: 수강신청 변경 기간(개강 첫 주)이면 교수님께 증원을 부탁해 볼 수 있다 (빌넣)
    if (res.full.length && this.changing()) g.s.bill = { term: g.term, list: res.full.map((c) => ({ key: c.key, code: c.code, name: c.name, b: c.b, kind: c.kind })) };
    const bd = res.full.length && g.billDest(); // 빌넣할 과목 건물로 파란 길 안내
    if (bd) g.setDest(bd);
    $('sg').classList.add('hidden');
    await D.fade(true, { ms: 1 });
    g.player.place(px, pz, g.player.heading);
    D.end();
    g.advance(40);
    await D.fade(false, { ms: 700 });
    this.on = false;
    return res;
  }

  // 화면 하나: 장바구니 → 로그인·대기 → 정각 → 결과. 로그아웃하면 끝
  screen() {
    const g = this.g, s = g.s, rows = this.rows(), lim = g.catalog.limit(s);
    const dt = dateOfDay(g.day), today = `${dt.year}.${String(dt.month).padStart(2, '0')}.${String(dt.date).padStart(2, '0')}(${DAYS[g.day % 7]})`;
    const st = { tab: 'sugang', page: 'cart', cart: new Set(), t0: 0, clicks: [], busy: false, macro: null, done: new Map(), msg: '', left: 3585 };
    // 이번 학기에 이미 신청한 과목은 '신청됨'으로 두고, 다시 들어왔으면 정각을 기다리지 않고 강좌조회로 바로 연다 (정각 5분 뒤라 인기 과목은 이미 찼다)
    const pre = new Set(rows.filter((r) => s.tt.list.some((e) => e.key === r.c.key)).map((r) => r.i));
    for (const i of pre) st.done.set(i, 'ok');
    if (s.tt.list.length) Object.assign(st, { page: 'main', t0: performance.now() - 300 * 1000, tLogin: performance.now(), loaded: true, all: true, free: true, msg: '강좌가 조회되었습니다. 더 신청할 과목의 [수강신청]을 눌러요.' });
    let root = $('sg');
    if (!root) { $('story').insertAdjacentHTML('beforeend', '<div id="sg" class="hidden"></div>'); root = $('sg'); }
    root.classList.remove('hidden');
    const now = () => (st.t0 ? (performance.now() - st.t0) / 1000 : -1); // 서버시간 10:00:00 기준 초 (st.t0 = 09:59:40 에 연 때 + 20초)
    // 수강인원: 정각부터 차오른다. 장바구니인원이 정원보다 많은 과목은 몇 초 안에 마감 (2배면 약 5초), 적은 과목은 끝까지 자리가 남는다
    const taken = (r) => { const t = now(); if (t < 0) return 0; return Math.min(r.cap, Math.round(r.cap * Math.min(r.ratio, 1.02) * (1 - Math.exp(-t * r.ratio / 2.5))) + (st.done.get(r.i) === 'ok' ? 1 : 0)); };
    const used = () => s.tt.list.reduce((a, e) => a + e.cr, 0);
    const clock = () => {
      const t = now(), sec = st.t0 ? Math.floor(t) : -OPEN0, hh = sec < 0 ? 9 : 10, mm = sec < 0 ? 59 : Math.floor(sec / 60), ss = sec < 0 ? 60 + sec : sec % 60;
      return { hh, mm, ss, txt: `${dt.year}년 ${String(dt.month).padStart(2, '0')}월 ${String(dt.date).padStart(2, '0')}일 ${String(hh).padStart(2, '0')}시 ${String(mm).padStart(2, '0')}분 ${String(ss).padStart(2, '0')}초` };
    };
    const ttHTML = () => `<div class="sg-mini">${s.tt.list.map((e) => `<span>${esc(e.name)}</span>`).join('') || '<em>신청한 과목이 아직 없어요</em>'}</div>`;

    const table = (cols, body, cls = '') => `<div class="sg-tbl ${cls}"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
    const cartPage = () => {
      const body = rows.map((r) => {
        const c = r.c, inn = st.cart.has(r.i);
        return `<tr class="${inn ? 'sel' : ''}"><td>${r.i + 1}</td><td><button class="sg-b" data-cart="${r.i}">${inn ? '취소' : '신청'}</button></td><td>${c.kind}</td><td>${c.code}</td><td>${String(c.sec).padStart(2, '0')}</td>`
          + `<td class="l">${esc(c.name)}</td><td>${esc(c.dept || '교양')}</td><td>주간</td><td>${c.yr || '-'}</td><td>${c.cr}</td><td class="l">${slotText(c)}</td><td><b>${r.cart}</b></td><td>${r.cap}</td></tr>`;
      }).join('');
      return `<div class="sg-title">장바구니수강신청<small>${st.msg || '장바구니 내역이 조회되었습니다.'}</small></div>
        <div class="sg-info"><span>학년도 <i>${dt.year}</i></span><span>학기 <i>${g.term % 2 + 1}학기</i></span><span>성명/학번 <i>${esc(s.name)} / ${s.sid}</i></span><span>학과 <i>${esc(g.deptName())}</i></span></div>
        <div class="sg-note">장바구니는 확정이 아니에요. 본 신청 날 다시 [수강신청]을 눌러야 해요 · 최대 ${CART_MAX}과목 · <b>장바구니인원</b>이 <b>수강정원</b>보다 많으면 정각에 빨리 차요</div>
        <div class="sg-head">개설강좌 총 ${rows.length} 건 <span class="sg-num">담은 과목 <i>${st.cart.size}</i> / ${CART_MAX}</span><span class="sg-num">최대신청가능학점 <i>${lim.max}</i></span></div>
        ${table(['NO', '신청', '이수구분', '교과번호', '분반', '교과목명', '개설학부(과)', '주야', '이수학년', '학점', '강의시간', '장바구니인원', '수강정원'], body, 'tall')}
        <div class="sg-foot">${st.t0 ? '<button class="sg-b big" data-nav="main">담은 과목 신청하러 가기 → 수강신청(학생)</button>' : `<button class="sg-b big" data-go="wait" ${st.cart.size ? '' : 'disabled'}>담기 끝 → 본 수강신청 날로</button>`}</div>`;
    };
    const mainPage = () => {
      const open = now() >= 0;
      const cartRows = rows.filter((r) => st.loaded && (st.all || st.cart.has(r.i))); // st.all: 강좌조회 (열린 과목 전체에서 바로 신청)
      const body = cartRows.map((r) => {
        const c = r.c, d = st.done.get(r.i), n = taken(r), full = n >= r.cap && d !== 'ok';
        return `<tr class="${d === 'ok' ? 'ok' : ''}"><td>${r.i + 1}</td><td>${d === 'ok' ? '<em>신청됨</em>' : `<button class="sg-b" data-reg="${r.i}">수강신청</button>`}</td><td>${c.kind}</td><td>${c.code}</td><td>${String(c.sec).padStart(2, '0')}</td>`
          + `<td class="l">${esc(c.name)}</td><td>${esc(c.dept || '교양')}</td><td>${c.cr}</td><td class="l">${slotText(c)}</td><td data-n="${r.i}" class="${full ? 'red' : ''}">${open ? n : 0}</td><td>${r.cap}</td></tr>`;
      }).join('') || `<tr><td colspan="11" class="muted">[장바구니조회]를 누르면 담아 둔 과목이 나와요</td></tr>`;
      const mine = s.tt.list.map((e, i) => `<tr><td>${i + 1}</td><td>${e.kind}</td><td>${e.code}</td><td>${String(e.sec).padStart(2, '0')}</td><td class="l">${esc(e.name)}</td><td>${e.cr}</td><td class="l">${slotText(e)}</td><td>${dt.year}-${String(dt.month).padStart(2, '0')}-${String(dt.date).padStart(2, '0')}</td></tr>`).join('');
      return `<div class="sg-title">수강신청(학생)<small>${st.msg || ''}</small></div>
        <div class="sg-info"><span>학년도 <i>${dt.year}</i></span><span>학기 <i>${g.term % 2 + 1}학기</i></span><span>성명/학번 <i>${esc(s.name)} / ${s.sid}</i></span><span>학과 <i>${esc(g.deptName())}</i></span></div>
        <div class="sg-search"><span>교과번호 <i></i></span><span>분반 <i class="s"></i></span><button class="sg-b" data-nav="all">🔍 조회</button><button class="sg-b" data-load="1">🔍 장바구니조회</button><button class="sg-b" data-nav="cart">🛒 장바구니 담기</button></div>
        <div class="sg-head">개설강좌 총 ${cartRows.length} 건 <span class="sg-num">최소신청가능학점 <i>9</i></span><span class="sg-num">최대신청가능학점 <i>${lim.max}</i></span></div>
        ${table(['NO', '수강신청', '이수구분', '교과번호', '분반', '교과목명', '개설학부(과)', '학점', '강의시간', '수강인원', '수강정원'], body)}
        <div class="sg-head">신청결과 총 ${s.tt.list.length} 건 <span class="sg-num">신청과목수 <i>${s.tt.list.length}</i></span><span class="sg-num">신청학점 <i>${used()}</i></span></div>
        ${table(['NO', '이수구분', '교과번호', '분반', '교과목명', '학점', '강의시간', '신청일자'], mine || '<tr><td colspan="8" class="muted">신청한 과목이 없어요</td></tr>')}`;
    };
    const srv = (c) => `서버시간 ${String(c.hh).padStart(2, '0')}:${String(c.mm).padStart(2, '0')}:${String(c.ss).padStart(2, '0')}`;
    const pinkOf = (c) => { const k = c.mm === 59 && c.ss >= 51 ? c.ss - 50 : 0, v = Math.max(127, 240 - k * 13); return k ? `rgb(255,${v},${v})` : '#fff'; };
    const tipOf = () => (st.t0 && now() >= 0 ? '정각! 수강신청 탭으로 가서 눌러요!' : '10시 정각에 수강신청이 열려요 · 위 탭이나 Tab 키로 오갈 수 있어요');
    const timePage = () => {
      const c = clock();
      return `<div class="nv" id="nv" style="background:${pinkOf(c)}">
        <div class="nv-menu">표준시간 · 서버시간 · 카운트다운 · 티켓팅 연습게임</div>
        <h2>서울시립대학교 수강신청 서버시간</h2><p class="muted">(sugang.uos.ac.kr)의 서버시간은 . . .</p>
        <div class="nv-clock${c.mm === 59 ? ' red' : ''}" id="nv-clock">${c.txt}</div>
        <p class="nv-tip" id="nv-tip">${tipOf()}</p></div>`;
    };
    // 바뀌는 칸만 고친다 (화면 전체를 다시 그리면 누르는 도중의 단추가 바뀌어 눌림이 사라진다)
    const refresh = () => {
      const c = clock(), open = now() >= 0;
      const set = (id, f) => { const el = $(id); if (el) f(el); };
      set('sg-srv', (el) => { el.textContent = st.page === 'cart' ? '' : srv(c); });
      set('sg-left', (el) => { el.textContent = `${Math.floor(st.left / 60)}분 ${String(st.left % 60).padStart(2, '0')}초 남음`; });
      set('nv', (el) => { el.style.background = pinkOf(c); });
      set('nv-clock', (el) => { el.textContent = c.txt; el.classList.toggle('red', c.mm === 59); });
      set('nv-tip', (el) => { el.textContent = tipOf(); });
      for (const el of root.querySelectorAll('[data-n]')) {
        const r = rows[+el.dataset.n], n = taken(r);
        el.textContent = open ? n : 0; el.classList.toggle('red', n >= r.cap && st.done.get(r.i) !== 'ok');
      }
    };
    const page = () => {
      if (st.tab === 'time') return timePage();
      if (st.page === 'cart') return cartPage();
      if (st.page === 'login') return `<div class="sg-login"><div class="card"><div class="top">UNIVERSITY OF SEOUL</div><b>수강신청시스템</b>
        <div class="pills"><span class="on">KOR</span><span>ENG</span><span class="on">대학</span><span>대학원</span></div>
        <p class="muted small">아이디와 비밀번호를 입력하신 후 로그인하여 주시기 바랍니다.</p><div class="in">${s.sid}</div><div class="in">••••••••</div>
        <button class="sg-b big" data-login="1">로그인</button></div></div>`;
      if (st.page === 'end') {
        const miss = rows.filter((r) => st.cart.has(r.i) && st.done.get(r.i) !== 'ok');
        const min = g.catalog.rule.min; // 최소신청가능학점 (학칙 제57조, 사용자 2026-12-09 "최소 학점은 채우도록 하자")
        // 맨 아래 수강 취소 한 줄 (사용자 2026-12-10 신입생 정보 "웅 좋다 넣어줘"): 변경 기간 뒤 지정 기간(2026-1 3.18~20, 2026-2 9.17~21)에 대학행정 수업>수강>수강신청취소, 취소 없이 안 나가면 F
        //   https://www.uos.ac.kr/korNotice/view.do?list_id=FA2&seq=9945&identified=anonymous , https://www.uos.ac.kr/korNotice/view.do?list_id=FA2&seq=9669&identified=anonymous
        return `<div class="sg-title">수강신청 결과</div><div class="sg-end"><b>${s.tt.list.length}과목 ${used()}학점 신청</b>
          ${used() < min ? `<p style="color:#c62828"><b>⚠️ 최소신청가능학점 ${min}학점보다 적어요. 아래 '더 신청하기'로 ${min}학점 이상 채워야 수강신청이 끝나요.</b></p>` : ''}
          ${miss.length ? `<p>놓친 과목: ${miss.map((r) => esc(r.c.name)).join(', ')}</p><p class="muted">빈자리는 '더 신청하기'(강좌조회)에서 다른 과목으로 채울 수 있어요.${this.changing() ? '<br>정원이 찬 과목은 개강 첫 주(수강신청 변경 기간)에 그 건물 교수님 연구실을 찾아가 증원을 부탁해 볼 수 있어요 (빌넣).' : ''}</p>` : st.cart.size ? '<p>🎉 올클! 담은 과목을 모두 신청했어요.</p>' : ''}
          <p class="muted">듣다가 안 맞는 과목은 3주차쯤 수강 취소 기간에 이루넷에서 지울 수 있어요. 그냥 안 나가면 F예요.</p>
          ${ttHTML()}<button class="sg-b big" data-nav="all">↩ 더 신청하기</button><button class="sg-b big" data-out="1">로그아웃하고 일어나기</button></div>`;
      }
      return mainPage();
    };
    const left = () => `<aside><b>수강신청시스템</b><div class="srch">메뉴명을 입력하세요</div>
      <a data-nav="cart" class="${st.page === 'cart' ? 'on' : ''}">장바구니수강신청</a><a data-nav="main" class="${st.page === 'main' && !st.all ? 'on' : ''}">수강신청(학생)</a><a data-nav="all" class="${st.page === 'main' && st.all ? 'on' : ''}">강좌조회</a></aside>`;
    const render = () => {
      const c = clock(), logged = st.page !== 'login' && st.page !== 'end';
      const remain = `${Math.floor(st.left / 60)}분 ${String(st.left % 60).padStart(2, '0')}초 남음`;
      root.innerHTML = `<div class="sg-win">
        <div class="sg-tabs"><button data-tab="sugang" class="${st.tab === 'sugang' ? 'on' : ''}">🎓 수강신청시스템</button><button data-tab="time" class="${st.tab === 'time' ? 'on' : ''}">⏱️ 서버시간 확인</button>
          <span class="sg-srv" id="sg-srv">${st.page === 'cart' ? '' : srv(c)}</span><button class="sg-x" data-x="1" title="나가기" aria-label="나가기">✕</button></div>
        <div class="sg-url">${st.tab === 'time' ? 'time.navyism.com/?host=sugang.uos.ac.kr' : 'sugang.uos.ac.kr'}</div>
        <div class="sg-body">${st.tab === 'time' ? page() : `${logged ? left() : ''}<main>${logged ? `<div class="sg-bar"><span>🏠</span><span class="tab">${st.page === 'cart' ? '장바구니수강신청' : '수강신청(학생)'} ×</span><span class="r">TODAY ${today}</span><span class="chip">${esc(s.name)}</span><u data-end="1">로그아웃</u><span id="sg-left">${remain}</span><u>연장</u></div>` : ''}<div class="sg-page">${page()}</div></main>`}</div>
        ${st.macro ? `<div class="sg-pop"><div><b>수강매크로방지</b><p>매크로 방지를 위하여 아래의 그림에서 영문+숫자를 입력하여 주십시오.</p><canvas id="sg-cap" width="200" height="60"></canvas>
          <input id="sg-in" maxlength="6" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="sg-b" data-cap="1">확인</button><small>※ 영문+숫자 새로고침 안될 경우, 그림 클릭!</small></div></div>` : ''}
        ${st.alert ? `<div class="sg-pop"><div><p>${st.alert}</p><button class="sg-b" data-ok="1">확인</button></div></div>` : ''}
        ${st.spin ? '<div class="sg-spin"><i></i>처리 중입니다.</div>' : ''}
      </div>`;
      if (st.macro) { drawCaptcha(st.macro); setTimeout(() => $('sg-in')?.focus(), 30); }
    };
    // 그림 글자 (찌그러진 영문+숫자)
    const drawCaptcha = (txt) => {
      const cv = $('sg-cap'); if (!cv) return;
      const x = cv.getContext('2d');
      x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 200, 60);
      for (let i = 0; i < 6; i++) { x.strokeStyle = `hsl(${i * 60},40%,60%)`; x.beginPath(); x.moveTo(0, 10 + i * 9); x.bezierCurveTo(60, i * 13, 120, 60 - i * 7, 200, 8 + i * 8); x.stroke(); }
      [...txt].forEach((ch, i) => { x.save(); x.translate(22 + i * 34, 40); x.rotate((i % 2 ? -1 : 1) * 0.25); x.font = `700 ${28 + (i % 3) * 3}px serif`; x.fillStyle = '#333'; x.fillText(ch, 0, 0); x.restore(); });
    };
    const newCaptcha = () => { const a = 'abcdefghkmnpqrstuvwxyz23456789'; return Array.from({ length: 5 }, () => a[Math.floor(Math.random() * a.length)]).join(''); };

    // 수강신청 단추 하나
    const register = async (r) => {
      if (st.macro || st.alert) return;
      // 같은 과목을 6초 안에 네 번 누르면 매크로 방지 그림 글자 (마감 과목 광클)
      const t = performance.now();
      st.clicks = st.clicks.filter((x) => t - x.t < 6000); st.clicks.push({ t, i: r.i });
      if (st.clicks.filter((x) => x.i === r.i).length >= 4) { st.macro = newCaptcha(); st.clicks = []; st.spin = false; st.busy = false; return render(); }
      if (st.busy) return;
      if (now() < 0) { st.alert = '수강신청 기간이 아닙니다.'; return render(); }
      st.busy = true; st.spin = true; render();
      await wait(350 + Math.random() * 550);
      st.spin = false; st.busy = false;
      const why = g.whyNot(r.c, lim, g.passedCodes());
      if (why === 'in') st.msg = '이미 신청한 과목입니다.';
      else if (why.startsWith('학점')) st.alert = '최대신청가능학점을 초과하였습니다.';
      else if (why.startsWith('시간')) st.alert = `강의시간이 겹치는 과목이 있습니다. (${esc(why.slice(7))})`;
      else if (why) st.alert = esc(why);
      else if (taken(r) >= r.cap && !(st.done.get(r.i) === 'full' && Math.random() < 0.12)) { st.alert = '수강정원이 초과되어 신청할 수 없습니다.'; st.done.set(r.i, 'full'); }
      else if (taken(r) >= r.cap) { g.enroll(r.c.key, true); st.done.set(r.i, 'ok'); st.alert = '누가 취소한 자리가 나서 신청되었습니다! 🍀'; } // 마감 뒤에도 다시 누르면 가끔 취소 자리를 줍는다
      else { g.enroll(r.c.key, true); st.done.set(r.i, 'ok'); st.msg = '신청되었습니다.'; }
      render();
    };

    return new Promise((done) => {
      let timer = 0;
      const tick = () => {
        if (st.tLogin) st.left = Math.max(0, 3585 - Math.floor((performance.now() - st.tLogin) / 1000));
        refresh();
        if (st.t0 && st.page === 'main' && !st.free && !st.macro && !st.alert && !st.spin) { // free: 메뉴로 스스로 오가기 시작했으면 결과로 넘기지 않는다
          // 담은 과목이 모두 끝났거나 정각 뒤 90초면 결과로
          const all = rows.filter((r) => st.cart.has(r.i)).every((r) => st.done.get(r.i) === 'ok'); // 올클이면 바로, 아니면 90초 (마감 과목 취소 자리 노리기)
          if (now() > 90 || (now() > 1 && st.loaded && all)) { st.page = 'end'; st.tab = 'sugang'; render(); }
        }
      };
      const click = (e) => {
        const b = e.target.closest('button, canvas, [data-end], [data-nav]'); if (!b) return;
        const live = st.page === 'main' || (st.page === 'cart' && st.t0); // 본 신청 중 (장바구니에 더 담는 중 포함)
        if (b.dataset.end) { if (live) { st.page = 'end'; st.tab = 'sugang'; render(); } return; }
        const d = b.dataset;
        // 오른쪽 위 ✕ (사용자 2026-12-07 "수강신청하고 어떻게 나와야 되는지 모르겠대"): 신청 중이면 결과 화면으로, 그 밖엔 바로 나가기
        if (d.x) { if (live) { st.page = 'end'; st.tab = 'sugang'; return render(); } return finish(); }
        if (b.id === 'sg-cap') { st.macro = newCaptcha(); return render(); }
        if (d.tab) { st.tab = d.tab; return render(); }
        // 왼쪽 메뉴·[조회]·[장바구니 담기]·[더 신청하기]: 본 신청이 열린 뒤엔 장바구니에 더 담거나 강좌조회에서 바로 신청한다
        if (d.nav) {
          st.tab = 'sugang';
          if (!st.t0) { if (d.nav !== 'cart') st.msg = "과목을 다 담았으면 아래 '담기 끝'을 눌러요"; return render(); }
          st.free = true;
          if (d.nav === 'cart') { st.page = 'cart'; st.msg = '더 담고 [담은 과목 신청하러 가기]를 눌러요.'; }
          else { st.page = 'main'; st.all = d.nav === 'all'; st.loaded = true; st.msg = st.all ? '강좌가 조회되었습니다.' : '장바구니 내역이 조회되었습니다.'; }
          return render();
        }
        if (d.cart != null) {
          const i = +d.cart;
          if (st.cart.has(i)) st.cart.delete(i); else if (st.cart.size < CART_MAX) st.cart.add(i); else st.msg = `장바구니는 최대 ${CART_MAX}과목까지 담을 수 있습니다.`;
          return render();
        }
        if (d.go === 'wait') { st.page = 'login'; st.tab = 'time'; st.t0 = performance.now() + OPEN0 * 1000; st.msg = ''; g.toast('⏱️ 본 신청 날 아침 9시 59분 40초. 서버시간을 보다가 정각에 눌러요!', 'gold'); return render(); }
        if (d.login) { st.page = 'main'; st.tLogin = performance.now(); return render(); }
        if (d.load) { st.loaded = true; st.all = false; st.msg = '장바구니 내역이 조회되었습니다.'; return render(); }
        if (d.reg != null) return register(rows[+d.reg]);
        if (d.ok) { st.alert = null; return render(); }
        if (d.cap) { const v = ($('sg-in')?.value || '').trim().toLowerCase(); if (v === st.macro) st.macro = null; else st.macro = newCaptcha(); return render(); }
        if (d.out) { finish(); }
      };
      const key = (e) => {
        if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); if (st.page !== 'cart') { st.tab = st.tab === 'time' ? 'sugang' : 'time'; render(); } return; }
        if (e.key === 'Enter' && (st.alert || st.macro)) { e.preventDefault(); e.stopImmediatePropagation(); root.querySelector(st.alert ? '[data-ok]' : '[data-cap]')?.click(); return; }
        if (e.target.tagName !== 'INPUT') e.stopImmediatePropagation(); // 게임 키(E, Space…)로 넘어가지 않게
      };
      const finish = () => {
        clearInterval(timer); root.removeEventListener('click', click); window.removeEventListener('keydown', key, true);
        const got = rows.filter((r) => st.done.get(r.i) === 'ok' && !pre.has(r.i)).length, missed = rows.filter((r) => st.cart.has(r.i) && st.done.get(r.i) !== 'ok');
        done({ got, miss: missed.length, full: missed.filter((r) => taken(r) >= r.cap).map((r) => r.c) });
      };
      root.addEventListener('click', click);
      window.addEventListener('keydown', key, true);
      timer = setInterval(tick, 250);
      render();
    });
  }
}
