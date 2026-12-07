// 총MT (docs/구현계획.md B '총MT', 3단계 4월): 회기역에서 출발 → 상봉역 경춘선 승강장에 모여 → 기차 창밖 → 대성리 펜션
//   (해 질 녘 바비큐 → 밤 게임(눈치 게임) → 단체 사진) → 북한강 해돋이 → 다음 날 낮 회기역.
// 언제: 봄 학기 4주차 금요일 오후 3시 (게임 날짜 3월 27일). 단톡방 방장이 열하루 전·전날·당일에 공지한다 (chat.js).
//   모이는 곳은 상봉역 경춘선 승강장 (사용자 2026-12-07: "엠티는 상봉역으로"). 상봉역은 게임 지도 동쪽 끝에서 1.8km 밖이라
//   지도 안 회기역에서 출발 단추를 누르면 경의중앙선 두 정거장(회기 → 중랑 → 상봉)을 지나 상봉역 승강장 장면으로 간다.
// 출처
//   청량리역은 7080년대부터 대성리·청평·강촌으로 MT 가는 대학생들의 출발지, 역 시계탑이 약속 장소 (서울시 미디어허브 '청량리역' 글)
//   경춘선 상봉→대성리 일반 전철 약 34분 (한경 2021 경춘선 기사). 상봉 다음 역은 망우
//   대성리역 = 경기 가평군 청평면, 내려서 걸어가는 MT 명소 (같은 기사)
//   MT는 공결(출석 인정) 사유가 아니다. 술자리 음주 강요는 인권침해로 보고 인권센터(법학관 322호)가 상담한다 (조사 파일 student_info.md)
//   회비 4만 원은 게임 값 (어림)
// 세트는 장면마다 짓고 다음 세트로 갈 때 치운다 (cine.setPiece). 바깥 세트는 하늘을 남긴다 (keepSky)
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { randomLook } from './figure.js';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { takePhoto } from './photo.js';
import { gauge, press } from './meetup.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rang = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '이랑' : '랑'; }; // 받침 있으면 '이랑'
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TERM = 112;
const LINE = '#0c8e72'; // 경춘선 노선 색 (청록)
export const MT = { week: 4, wd: 4, hour: 15, fee: 40000 };
// 이번(또는 다음) 봄 학기 총MT 날
export function mtDay(day) {
  let t = Math.floor(day / TERM);
  if (t % 2) t++;
  let d = t * TERM + (MT.week - 1) * 7 + MT.wd;
  if (day > d) d += 2 * TERM;
  return d;
}
const GO = ['dakyung', 'harin', 'jungin', 'seyeon', 'seohyun']; // 같이 가는 동기 (방장 다경이 출석을 부른다)
const SR = '2학년 선배';

// ------------------------------------------------------------ 공통
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const lam = (o) => new THREE.MeshLambertMaterial(o);
export function person(look, { x = 0, y = 0, z = 0, ry = 0, bag } = {}) {
  look ||= {}; // 도우미 선배처럼 정한 생김새가 없으면 기본 모습 (story.js 와 같다)
  const ch = makeCharacter({ ...look, bag: bag === undefined ? look.bag : bag, shadows: false });
  ch.root.position.set(x, y, z); ch.root.rotation.y = ry;
  return ch;
}
export const faceTo = (ch, x, z) => { ch.root.rotation.y = Math.atan2(x - ch.root.position.x, z - ch.root.position.z); };
// 먼 산 능선: 반지름 r0~r1 사이 고리, 높이는 잡음. 안개에 묻혀 푸르스름해진다
export function ridges(grp, { cx = 0, cz = 0, r0 = 220, r1 = 420, h0 = 30, h1 = 90, from = 0, to = Math.PI * 2, color = '#3f5a44', n = 26 }) {
  const B = Boxes();
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * (i + rnd() * 0.6) / n, r = r0 + (r1 - r0) * rnd(), h = h0 + (h1 - h0) * rnd(), w = 60 + rnd() * 90;
    const g = new THREE.ConeGeometry(w, h, 7, 1); g.translate(cx + Math.sin(a) * r, h / 2 - 2, cz + Math.cos(a) * r);
    B.add(g, new THREE.Color(color).offsetHSL(0, 0, (rnd() - 0.5) * 0.06));
  }
  grp.add(B.mesh(lam({ vertexColors: true, flatShading: true })));
}
// 글자 판 (역 이름표, 전광판, 펜션 간판)
function signTex(w, h, draw) { return canvasTex(w, h, (x, W, H) => draw(x, W, H)); }

// ------------------------------------------------------------ 세트 1: 상봉역 경춘선 승강장
// 승강장은 x 방향으로 길고 선로는 -z 쪽. 원점 = 선로 바닥 높이, 승강장 윗면 = PH
const PH = 1.1, TZ = -5.25; // 승강장 높이, 열차 선로 가운데 z
function buildPlatform(people) {
  const grp = new THREE.Group(); grp.name = '상봉역 경춘선 승강장 (총MT 세트)';
  const B = Boxes();
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  // 땅, 승강장 (회색 판석 + 가장자리 노란 점형 블록), 선로 둘
  B.box(700, 0.1, 700, 0, -0.05, 0, '#77756e');
  B.box(80, PH, 7, 0, PH / 2, 0, '#9fa3a6');
  for (const s of [-1, 1]) {
    B.box(80, 0.02, 0.32, 0, PH + 0.01, s * (3.5 - 0.62), '#e8b800');
    B.box(80, 0.02, 0.05, 0, PH + 0.01, s * (3.5 - 0.06), '#f4f4f0');
    const tz = s * 5.25;
    B.box(300, 0.16, 3.4, 0, 0.08, tz, '#6a655d'); // 자갈
    for (let x = -150; x < 150; x += 0.62) B.box(0.22, 0.1, 2.5, x, 0.2, tz, '#8a8580');
    for (const r of [-0.72, 0.72]) B.box(300, 0.14, 0.07, 0, 0.32, tz + r, '#a2a6aa');
  }
  // 지붕 (가운데 기둥 줄 위 긴 판), 기둥, 형광등 줄
  B.box(56, 0.22, 8.6, 0, PH + 3.95, 0, '#7f8b92');
  B.box(56, 0.4, 0.3, 0, PH + 3.7, -4.2, '#6d7980'); B.box(56, 0.4, 0.3, 0, PH + 3.7, 4.2, '#6d7980');
  for (const x of [-22.5, -13.5, -4.5, 4.5, 13.5, 22.5]) B.box(0.34, 3.8, 0.34, x, PH + 1.9, 0, '#5c6a72');
  // 뒤로 보이는 큰 건물들 (선로 건너편과 승강장 뒤, 아파트·상가 어림)
  const pal = ['#9aa3ab', '#b4bbc2', '#8a929b', '#c3c0b8', '#a8b2ba', '#7f8992'];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? -1 : 1, x = -170 + rnd() * 340, z = side * (30 + rnd() * 120), h = 12 + rnd() * (Math.abs(x) < 70 ? 110 : 45), w = 12 + rnd() * 22;
    B.box(w, h, 10 + rnd() * 16, x, h / 2, z, pal[i % pal.length]);
  }
  grp.add(B.mesh(lam({ vertexColors: true })));
  const glowM = new THREE.MeshBasicMaterial({ color: '#f4f8ff', toneMapped: false });
  for (const x of [-18, -9, 0, 9, 18]) add(new THREE.BoxGeometry(5.5, 0.05, 0.16), glowM, x, PH + 3.82, -2.1).name = 'lamp';
  // 역 이름표 (흰 판, 청록 띠, 다음 역): 선로 쪽을 향해 천장에 매단다 (양면)
  const nameT = signTex(1024, 256, (x, W, H) => {
    x.fillStyle = '#fafbfb'; x.fillRect(0, 0, W, H); x.fillStyle = LINE; x.fillRect(0, H - 46, W, 46);
    x.fillStyle = '#16202a'; x.textAlign = 'center'; x.font = `800 112px ${FONT}`; x.fillText('상봉', W / 2, 128);
    x.font = `600 36px ${FONT}`; x.fillStyle = '#4b5560'; x.fillText('Sangbong', W / 2, 176);
    x.fillStyle = '#fff'; x.font = `700 30px ${FONT}`; x.textAlign = 'right'; x.fillText('망우 Mangu →', W - 30, H - 13);
    x.textAlign = 'left'; x.fillText('경춘선', 30, H - 13);
  });
  const sign = add(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshLambertMaterial({ map: nameT, side: THREE.DoubleSide }), -6, PH + 2.85, -1.6);
  for (const dx of [-1.5, 1.5]) add(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 4), lam({ color: '#333' }), -6 + dx, PH + 3.47, -1.6);
  sign.name = 'station sign';
  // 열차 안내 전광판
  const ledT = signTex(1024, 192, (x, W, H) => {
    x.fillStyle = '#0d0f12'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffb02e'; x.font = `700 64px ${FONT}`; x.textAlign = 'left'; x.fillText('경춘선  춘천행', 30, 82);
    x.fillStyle = '#ff5a3c'; x.textAlign = 'right'; x.fillText('곧 도착', W - 30, 82);
    x.fillStyle = '#9fe08a'; x.font = `600 44px ${FONT}`; x.textAlign = 'left'; x.fillText('대성리 · 청평 · 가평 · 남춘천', 30, 160);
  });
  add(new THREE.BoxGeometry(3.0, 0.62, 0.14), lam({ color: '#22272d' }), 6, PH + 2.9, -1.6);
  const led = add(new THREE.PlaneGeometry(2.86, 0.54), new THREE.MeshBasicMaterial({ map: ledT, toneMapped: false }), 6, PH + 2.9, -1.52);
  led.name = 'led';
  // 열차 (4량): 은색 몸통, 청록 띠, 짙은 창 띠, 문. x 방향으로 들어온다
  const train = new THREE.Group(); train.name = 'train';
  const TB = Boxes(), L = 19.5;
  for (let k = 0; k < 4; k++) {
    const cx = -k * (L + 0.6);
    TB.box(L, 2.9, 3.12, cx, 2.2, 0, '#dde2e6');
    TB.box(L - 0.4, 0.4, 3.0, cx, 0.55, 0, '#3b3f44');
    TB.box(L - 1, 0.2, 2.6, cx, 3.75, 0, '#b9bfc4');
    for (const s of [-1, 1]) {
      TB.box(L, 0.18, 0.02, cx, 1.12, s * 1.57, LINE);
      TB.box(L, 0.08, 0.02, cx, 3.38, s * 1.57, LINE);
      TB.box(L - 0.6, 0.85, 0.02, cx, 2.2, s * 1.575, '#25303b');
      for (const dx of [-7.1, -2.4, 2.4, 7.1]) {
        TB.box(1.3, 2.0, 0.03, cx + dx, 2.15, s * 1.58, '#c6ccd1');
        TB.box(0.45, 0.8, 0.035, cx + dx - 0.3, 2.35, s * 1.585, '#25303b'); TB.box(0.45, 0.8, 0.035, cx + dx + 0.3, 2.35, s * 1.585, '#25303b');
      }
    }
  }
  // 앞머리: 짙은 앞창, 노란 비상 띠, 앞등
  TB.box(0.06, 1.0, 2.6, L / 2 + 0.02, 2.6, 0, '#1d252d');
  TB.box(0.06, 0.3, 3.1, L / 2 + 0.02, 1.1, 0, LINE);
  train.add(TB.mesh(lam({ vertexColors: true })));
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), new THREE.MeshBasicMaterial({ color: '#fffbe8', toneMapped: false })); l.rotation.y = Math.PI / 2; l.position.set(L / 2 + 0.06, 1.45, s * 1.05); train.add(l); }
  train.position.set(-160, 0, TZ);
  grp.add(train);
  // 사람: 나와 동기들, 선배 (승강장 가운데에 둘러서서), 다른 승객
  const heads = {}, chars = {};
  const ring = [[0.6, 1.6], [-0.9, 1.3], [-1.6, 0.2], [-0.8, -0.9], [0.7, -1.0], [1.7, 0.1], [1.9, 1.3]];
  people.forEach((p, i) => {
    const [x, z] = ring[i % ring.length];
    const ch = person(p.look, { x, y: PH, z: z + 0.3 });
    faceTo(ch, 0, 0.3); grp.add(ch.root);
    heads[p.id] = V(x, PH + 1.55, z + 0.3); chars[p.id] = ch;
  });
  for (const [x, z] of [[-14, 1.2], [-15, 0.4], [11, -0.8], [16, 1.6]]) { const ch = person(randomLook(rnd), { x, y: PH, z }); ch.root.rotation.y = Math.PI * (rnd() > 0.5 ? 0.5 : 1); grp.add(ch.root); }
  return { group: grp, train, heads, chars };
}

// ------------------------------------------------------------ 세트 2: 경춘선 안 (긴 의자, 창밖으로 북한강)
// 열차는 +x 로 달린다. 나는 +z 쪽 의자에 앉아 -z 창(맞은편 동기들 뒤)을 본다
function outsideTex() {
  const t = canvasTex(2048, 512, (x, W, H) => {
    const sky = x.createLinearGradient(0, 0, 0, H * 0.55); sky.addColorStop(0, '#9cc4ea'); sky.addColorStop(1, '#e8eef0');
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    const hill = (base, amp, col, k) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 8) x.lineTo(i, base - amp * (0.5 + 0.5 * Math.sin(i * k) * Math.cos(i * k * 0.37 + 1.3))); x.lineTo(W, H); x.fill(); };
    hill(250, 120, '#8ea3b4', 0.0047); hill(285, 95, '#6f8a7c', 0.0071); // 먼 산 (늦봄 전 연한 산빛)
    x.fillStyle = '#6d8fa6'; x.fillRect(0, 300, W, 90); // 북한강
    for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(Math.random() * W, 305 + Math.random() * 80, 30 + Math.random() * 60, 2); }
    hill(392, 18, '#7b8a5a', 0.02); x.fillStyle = '#6b7651'; x.fillRect(0, 392, W, H - 392); // 강둑, 가까운 풀
    for (let i = 0; i < 26; i++) { const px = (i / 26) * W + Math.random() * 40; x.fillStyle = '#4a4a44'; x.fillRect(px, 330, 4, 90); x.fillRect(px - 10, 334, 24, 3); } // 전철 기둥
    for (let i = 0; i < 40; i++) { const px = Math.random() * W, r = 14 + Math.random() * 20; x.fillStyle = ['#e9c8d4', '#5f7a45', '#8a9a5a'][i % 3]; x.beginPath(); x.arc(px, 420, r, 0, Math.PI * 2); x.fill(); } // 나무 (벚꽃 조금)
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
// 다른 장면도 쓴다 (story_home.js: 1호선). tex = 창밖 그림 (가로로 흐르는 canvasTex), seat = 의자 색
export function buildTrain(people, { tex: out, seat = '#2f5f9a', name = '경춘선 안 (총MT 세트)' } = {}) {
  const grp = new THREE.Group(); grp.name = name;
  const B = Boxes(), L = 18, W = 2.9, H = 2.3, WY0 = 0.95, WY1 = 1.85;
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(L, 0.1, W, 0, -0.05, 0, '#8d9399');
  B.box(L, 0.08, W, 0, H + 0.04, 0, '#eef0f1');
  for (const s of [-1, 1]) {
    const z = s * W / 2;
    B.box(L, WY0, 0.08, 0, WY0 / 2, z, '#e3e6e8'); B.box(L, H - WY1, 0.08, 0, (H + WY1) / 2, z, '#e3e6e8');
    for (let x = -L / 2; x <= L / 2; x += 3) B.box(0.5, WY1 - WY0, 0.08, x, (WY0 + WY1) / 2, z, '#e3e6e8'); // 창 사이 벽
    // 긴 의자 (짙은 청색 쿠션), 등받이, 스테인리스 손잡이 막대와 손잡이
    B.box(L - 2, 0.12, 0.48, 0, 0.44, z - s * 0.3, seat); B.box(L - 2, 0.5, 0.1, 0, 0.72, z - s * 0.08, seat);
    B.box(L - 2, 0.38, 0.4, 0, 0.19, z - s * 0.3, '#7a8188');
    B.box(L, 0.03, 0.03, 0, 1.95, z - s * 0.45, '#c9ced3');
    for (let x = -L / 2 + 1; x < L / 2; x += 0.75) { B.box(0.02, 0.18, 0.02, x, 1.85, z - s * 0.45, '#c9ced3'); B.box(0.1, 0.1, 0.02, x, 1.72, z - s * 0.45, '#f2f2f0'); }
  }
  for (const x of [-L / 2 + 0.6, L / 2 - 0.6]) for (const s of [-1, 1]) B.box(0.05, H, 0.05, x, H / 2, s * 0.9, '#c9ced3');
  B.box(0.08, H, W, -L / 2, H / 2, 0, '#cfd4d8'); B.box(0.08, H, W, L / 2, H / 2, 0, '#cfd4d8');
  grp.add(B.mesh(lam({ vertexColors: true })));
  const glowM = new THREE.MeshBasicMaterial({ color: '#f6f9ff', toneMapped: false });
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(L - 1, 0.03, 0.22), glowM, 0, H - 0.02, s * 0.6);
  // 창밖: 양쪽 창 바로 밖에 흐르는 그림 (앞쪽 창은 반대로 흘러야 해서 그림을 뒤집는다)
  const tex = out || outsideTex(), back = tex.clone(); back.needsUpdate = true; back.repeat.x = -1;
  const winH = WY1 - WY0 + 0.4;
  add(new THREE.PlaneGeometry(L, winH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, (WY0 + WY1) / 2, -W / 2 - 0.12);
  add(new THREE.PlaneGeometry(L, winH), new THREE.MeshBasicMaterial({ map: back, toneMapped: false }), 0, (WY0 + WY1) / 2, W / 2 + 0.12).rotation.y = Math.PI;
  // 사람: 동기들은 맞은편(-z) 의자에 나를 보고 앉는다. 나는 1인칭(+z 의자)이라 몸을 두지 않는다
  const heads = {}, chars = {};
  people.forEach((p, i) => {
    const x = -1.8 + i * 0.9, z = -(W / 2 - 0.42);
    const ch = person(p.look, { x, y: SIT_DROP, z, ry: 0, bag: null });
    sit(ch); ch.armL.rotation.x = ch.armR.rotation.x = -0.35;
    grp.add(ch.root); heads[p.id] = V(x, 1.18, z); chars[p.id] = ch;
  });
  return { group: grp, heads, chars, scroll: [tex, back] };
}

// ------------------------------------------------------------ 세트 3: 대성리 펜션 (바비큐 데크, 북한강, 맞은편 산). 동쪽(+x)이 강
function buildPension(people) {
  const grp = new THREE.Group(); grp.name = '대성리 펜션 (총MT 세트)';
  const B = Boxes();
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(648, 0.1, 900, -300, -0.05, 0, '#69714a'); // 땅 (이른 봄 풀). 동쪽 끝은 강둑(x 24)까지만: 더 가면 강을 덮는다
  B.box(26, 0.12, 60, 12, 0.0, 0, '#a9a08e'); // 자갈 마당
  // 강 (x 22 동쪽), 둑
  add(new THREE.PlaneGeometry(500, 900).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#4f7b93', shininess: 60, specular: '#9fb8c8' }), 280, -0.9, 0);
  B.box(4, 1.0, 120, 24, -0.45, 0, '#7d7560');
  // 펜션 (2층 나무 집, 박공 지붕), 창은 따뜻한 불빛
  const PX = -8;
  B.box(9, 6.2, 16, PX, 3.1, 0, '#cfa77a');
  for (let y = 0.3; y < 6.2; y += 0.3) B.box(9.04, 0.03, 16.04, PX, y, 0, '#b38a5e'); // 판자 줄
  const roof = new THREE.CylinderGeometry(0.01, 6.4, 2.6, 4, 1); roof.rotateY(Math.PI / 4); roof.scale(1, 1, 16.6 / 9.05); roof.translate(PX, 7.5, 0);
  B.add(roof, '#5a4a42');
  B.box(10, 0.25, 17, PX, 6.25, 0, '#4a3c35');
  // 데크와 긴 탁자, 의자, 바비큐 통, 줄 전구 기둥
  B.box(8, 0.4, 14, PX + 8.5, 0.2, 0, '#9b6b45');
  for (let z = -7; z <= 7; z += 0.25) B.box(8, 0.01, 0.02, PX + 8.5, 0.405, z, '#7d5537');
  B.box(1.0, 0.06, 3.4, PX + 8.2, 1.15, 0, '#8a5a38'); for (const dz of [-1.5, 1.5]) for (const dx of [-0.4, 0.4]) B.box(0.06, 0.75, 0.06, PX + 8.2 + dx, 0.78, dz, '#5a3a24');
  for (const s of [-1, 1]) B.box(0.38, 0.06, 3.2, PX + 8.2 + s * 0.85, 0.85, 0, '#8a5a38');
  const GX = PX + 10.8, GZ = -4.2; // 바비큐 통 (반으로 자른 드럼)
  B.add(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 18, 1, false, 0, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2).translate(GX, 1.05, GZ), '#2b2b2b'); // 아래 반쪽 (위가 열린 통)
  for (const dz of [-0.45, 0.45]) for (const dx of [-0.3, 0.3]) B.box(0.05, 0.8, 0.05, GX + dx, 0.8, GZ + dz, '#2b2b2b');
  for (let i = -5; i <= 5; i++) B.box(0.82, 0.015, 0.015, GX, 1.07, GZ + i * 0.1, '#777');
  for (const [x, z] of [[PX + 4.6, -7], [PX + 12.4, -7], [PX + 12.4, 7], [PX + 4.6, 7]]) B.box(0.1, 3.2, 0.1, x, 1.6 + 0.4, z, '#5a3a24');
  // 강가 벤치 (해돋이)
  B.box(3.2, 0.08, 0.5, 21, 0.48, 1.5, '#8a5a38'); B.box(3.2, 0.44, 0.08, 21, 0.24, 1.5, '#5a3a24');
  grp.add(B.mesh(lam({ vertexColors: true })));
  const coal = add(new THREE.BoxGeometry(0.78, 0.02, 0.8), new THREE.MeshBasicMaterial({ color: '#ff5a1a', toneMapped: false }), GX, 1.03, GZ);
  coal.name = 'coal';
  // 창 불빛, 줄 전구
  const win = new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false });
  for (const z of [-5, -1.5, 2, 5.5]) for (const y of [1.6, 4.6]) add(new THREE.PlaneGeometry(1.6, 1.1), win, PX + 4.52, y, z).rotation.y = Math.PI / 2;
  const bulb = new THREE.MeshBasicMaterial({ color: '#ffe6a8', toneMapped: false });
  for (const [a, b] of [[[PX + 4.6, -7], [PX + 12.4, -7]], [[PX + 12.4, -7], [PX + 12.4, 7]], [[PX + 12.4, 7], [PX + 4.6, 7]]]) {
    for (let k = 0; k <= 12; k++) { const t = k / 12, sag = Math.sin(t * Math.PI) * 0.45; add(new THREE.SphereGeometry(0.06, 8, 6), bulb, a[0] + (b[0] - a[0]) * t, 3.55 - sag, a[1] + (b[1] - a[1]) * t); }
  }
  // 간판
  const signT = signTex(512, 160, (x, W, H) => { x.fillStyle = '#3b2a1f'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff0cc'; x.font = `800 72px ${FONT}`; x.textAlign = 'center'; x.fillText('강변 펜션', W / 2, 104); });
  add(new THREE.PlaneGeometry(3.2, 1.0), lam({ map: signT }), PX + 4.53, 5.3, -5).rotation.y = Math.PI / 2;
  // 강 건너 산 (해 뜨는 동쪽), 다른 쪽 산
  ridges(grp, { cx: 0, cz: 0, r0: 260, r1: 420, h0: 50, h1: 120, from: Math.PI * 0.12, to: Math.PI * 0.88, color: '#3c5643', n: 22 });
  ridges(grp, { cx: 0, cz: 0, r0: 200, r1: 360, h0: 40, h1: 100, from: Math.PI * 0.9, to: Math.PI * 2.1, color: '#4a5a40', n: 26 });
  // 사람: 탁자 둘레에 앉음 (나는 서쪽 줄 가운데), 선배 둘은 바비큐 통 옆에 서 있음
  const heads = {}, chars = {};
  const TX = PX + 8.2, seats = [[-0.85, 0.0], [0.85, -0.9], [0.85, 0.0], [0.85, 0.9], [-0.85, -0.9], [-0.85, 0.9]];
  let k = 0;
  for (const p of people) {
    if (p.id === 'senior' || p.id === SR) {
      const [x, z] = p.id === 'senior' ? [GX - 0.8, GZ - 0.2] : [GX + 0.2, GZ - 0.9];
      const ch = person(p.look, { x, y: 0.4, z, bag: null }); faceTo(ch, GX, GZ + 0.2);
      grp.add(ch.root); heads[p.id] = V(x, 2.0, z); chars[p.id] = ch; continue;
    }
    const [dx, dz] = seats[k++ % seats.length];
    const ch = person(p.look, { x: TX + dx, y: 0.4 + SIT_DROP, z: dz, ry: dx < 0 ? Math.PI / 2 : -Math.PI / 2, bag: null });
    sit(ch); ch.armL.rotation.x = ch.armR.rotation.x = -0.9;
    grp.add(ch.root); heads[p.id] = V(TX + dx, 0.4 + 1.22, dz); chars[p.id] = ch;
  }
  // 탁자 위: 상추 바구니, 접시, 컵
  const P = Boxes();
  for (const dz of [-1.2, -0.3, 0.6, 1.4]) P.add(new THREE.CylinderGeometry(0.13, 0.1, 0.03, 14).translate(TX, 1.19, dz), '#f4f2ee');
  P.box(0.3, 0.08, 0.2, TX, 1.22, 0.15, '#5f9a3a');
  for (const [dx, dz] of seats) P.add(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 10).translate(TX + dx * 0.55, 1.23, dz), '#eef3f5');
  grp.add(P.mesh(lam({ vertexColors: true })));
  const meat = [];
  for (let i = 0; i < 3; i++) { const o = add(new THREE.BoxGeometry(0.1, 0.03, 0.34), lam({ color: '#e9a3a0' }), GX - 0.18 + i * 0.18, 1.1, GZ); meat.push(o); }
  return { group: grp, heads, chars, meat, grill: V(GX, 1.1, GZ), table: V(TX, 1.2, 0), bench: V(21, 0.5, 1.5) };
}

// 세트 4: 펜션 방 (밤 게임, 단체 사진). 장판 바닥에 둘러앉는다
function buildRoom(people) {
  const grp = new THREE.Group(); grp.name = '펜션 방 (총MT 세트)';
  const B = Boxes(), RX = 3.4, RZ = 3.0, H = 2.5;
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(RX * 2, 0.1, RZ * 2, 0, -0.05, 0, '#d9b36a'); // 노란 장판
  for (const [w, d, x, z] of [[RX * 2, 0.1, 0, -RZ], [RX * 2, 0.1, 0, RZ], [0.1, RZ * 2, -RX, 0], [0.1, RZ * 2, RX, 0]]) B.box(w, H, d, x, H / 2, z, '#f1ead8');
  B.box(RX * 2, 0.08, RZ * 2, 0, H + 0.04, 0, '#faf7ef');
  for (const [w, d, x, z] of [[RX * 2, 0.04, 0, -RZ + 0.07], [RX * 2, 0.04, 0, RZ - 0.07], [0.04, RZ * 2, -RX + 0.07, 0], [0.04, RZ * 2, RX - 0.07, 0]]) B.box(w, 0.12, d, x, 0.06, z, '#b88a5a');
  // 낮은 상 (과자, 컵, 음료 병), 이불 더미, 배낭들
  B.box(1.3, 0.05, 0.8, 0, 0.33, 0, '#c99a62'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.05, 0.3, 0.05, sx * 0.6, 0.15, sz * 0.35, '#8a5a38');
  for (let i = 0; i < 7; i++) B.box(0.22, 0.05, 0.3, -0.45 + i * 0.15, 0.37, (i % 2 ? 0.15 : -0.15), ['#e5484d', '#f2c14e', '#3d8fb0', '#2f9e6a'][i % 4], i * 0.4);
  for (const [x, z] of [[0.5, 0.25], [-0.5, -0.25], [0.2, -0.28]]) B.add(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10).translate(x, 0.47, z), '#3a8a4a');
  for (let i = 0; i < 4; i++) B.box(1.6, 0.18, 0.9, -RX + 1.1, 0.09 + i * 0.18, RZ - 0.8, ['#eae4f2', '#cfe3ef', '#f4dfe0', '#e8efe0'][i]);
  for (let i = 0; i < 5; i++) B.box(0.34, 0.45, 0.22, RX - 0.4, 0.23, -RZ + 0.5 + i * 0.5, ['#2d3a4a', '#7a3a3a', '#3a5a3a', '#4a4a5a', '#6a5a3a'][i]);
  grp.add(B.mesh(lam({ vertexColors: true })));
  add(new THREE.BoxGeometry(1.2, 0.04, 0.5), new THREE.MeshBasicMaterial({ color: '#fbfcff', toneMapped: false }), 0, H - 0.01, 0);
  const heads = {}, chars = {};
  const n = people.length;
  people.forEach((p, i) => {
    const a = (i / n) * Math.PI * 2, r = 1.45, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const ch = person(p.look, { x, y: SIT_DROP - 0.42, z, bag: null }); faceTo(ch, 0, 0);
    sit(ch); ch.armL.rotation.x = ch.armR.rotation.x = -0.7;
    grp.add(ch.root); heads[p.id] = V(x, 0.8, z); chars[p.id] = ch;
  });
  return { group: grp, heads, chars };
}

// ------------------------------------------------------------ 밤 게임: 눈치 게임
// 1부터 차례로 외친다. 남과 같이 외치면(0.4초 안) 둘 다 벌칙, 끝까지 못 외치면 꼴찌 벌칙
function nunchi(names, touch) {
  const el = $('mt-game');
  el.className = '';
  el.innerHTML = `<b>눈치 게임! 1부터 ${names.length + 1}까지, 남과 겹치지 않게 외치세요</b><div class="mt-nun"></div><small>${touch ? '화면을 눌러 외치기' : 'Space · Enter · E 로 외치기'} · 같이 외치거나 꼴찌면 벌칙</small>`;
  el.classList.remove('hidden');
  const box = el.querySelector('.mt-nun');
  const times = [];
  let t = 1.2;
  for (let i = 0; i < names.length; i++) { t += 0.45 + Math.random() * 1.25; times.push(t); }
  return new Promise((done) => {
    const t0 = performance.now();
    let n = 0, i = 0, mine = null, raf = 0, off = null, over = false;
    const shout = (who, me) => { n++; box.insertAdjacentHTML('beforeend', `<span class="${me ? 'me' : ''}"><i>${n}!</i>${who}</span>`); return box.lastElementChild; };
    const finish = (r) => { if (over) return; over = true; cancelAnimationFrame(raf); off?.(); setTimeout(() => el.classList.add('hidden'), 1500); done(r); };
    const step = () => {
      const s = (performance.now() - t0) / 1000;
      while (i < times.length && s >= times[i]) {
        const e = shout(names[i], false);
        if (mine && Math.abs(times[i] - mine.t) < 0.4) { e.classList.add('x'); mine.el.classList.add('x'); return finish({ result: 'clash', with: names[i] }); }
        i++;
      }
      if (mine && s > mine.t + 0.4) return finish({ result: 'safe', k: mine.k });
      if (!mine && i >= times.length) { const e = shout('나', true); e.classList.add('x'); return finish({ result: 'last' }); }
      raf = requestAnimationFrame(step);
    };
    off = press(() => {
      if (mine || over) return;
      const s = (performance.now() - t0) / 1000, e = shout('나', true);
      mine = { t: s, k: n, el: e };
      if (i > 0 && s - times[i - 1] < 0.4) { e.classList.add('x'); box.children[box.children.length - 2]?.classList.add('x'); finish({ result: 'clash', with: names[i - 1] }); }
    });
    raf = requestAnimationFrame(step);
  });
}

// ------------------------------------------------------------ 이야기
export async function runMT(g) {
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  const D = g.cine, st = g.story, s = g.s, cam = g.cam.camera;
  const [A, B, C, E, F] = GO;
  const srLook = randomLook(rnd);
  const people = [{ id: 'me', look: s.look }, ...GO.map((id) => ({ id, look: CAST[id].look })), { id: 'senior', look: CAST.senior.look }];
  const S = { focus: null, fix: null, heads: {}, center: V(0, 0, 0), r: 2.6, h: 1.8 };
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); for (const L of lines) { S.focus = L.who; await st.runLines([L]); } $('st-sub').classList.add('hidden'); S.focus = null; };
  const choose = async (opts) => {
    $('st-sub').classList.remove('hidden'); S.focus = 'me';
    const o = await st.ask(opts);
    $('st-sub').classList.add('hidden');
    if (o.bond) st.bond(o.bond);
    if (o.lines) await say(o.lines);
    return o;
  };
  // 말하는 사람을 비추는 카메라 (아무도 말하지 않으면 천천히 둘레를 돈다). S.fix = [자리, 볼 곳] 이면 고정
  const talkCam = () => {
    const cp = V(0, 0, 0), cl = V(0, 0, 0), tp = V(0, 0, 0), tl = V(0, 0, 0);
    let first = true;
    D.shot((dt, t) => {
      const h = S.focus && S.focus !== 'me' && S.heads[S.focus], C0 = S.center;
      if (S.fix) { tp.copy(S.fix[0]); tl.copy(S.fix[1]); }
      else if (h) {
        const d = V(h.x - C0.x, 0, h.z - C0.z); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize();
        tp.set(C0.x - d.x * 1.3 + d.z * 0.5, h.y + 0.15, C0.z - d.z * 1.3 - d.x * 0.5); tl.copy(h).add(V(0, -0.08, 0));
      } else { const a = 0.6 + t * 0.09; tp.set(C0.x + Math.sin(a) * S.r, C0.y + S.h, C0.z + Math.cos(a) * S.r); tl.copy(C0).add(V(0, 0.5, 0)); }
      const k = first ? 1 : 1 - Math.exp(-dt * 2.2);
      first = false;
      cp.lerp(tp, k); cl.lerp(tl, k); cam.position.copy(cp); cam.lookAt(cl);
    });
  };
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z);
  const world = (R, v) => v.clone().add(R.group.position);
  const place = (R) => { R.group.position.copy(base); S.heads = Object.fromEntries(Object.entries(R.heads).map(([k, v]) => [k, world(R, v)])); };

  // ---------------- 1. 상봉역 승강장 (오후 3시)
  g.player.setRiding(false);
  D.begin({ hour: 15, fog: [140, 700] });
  await D.fade(true);
  const R1 = buildPlatform(people);
  place(R1);
  D.setPiece(R1.group, { hideWorld: true, keepSky: true });
  g.player.obj.visible = false;
  S.center = world(R1, V(0.2, PH, 0.3)); S.r = 3.6; S.h = 1.9;
  talkCam();
  await D.fade(false, { ms: 1000 });
  await D.caption('상봉역 · 경춘선 승강장', { sub: `${g.timeText()} · 회기역에서 경의중앙선 두 정거장 · 새내기 총MT 출발`, ms: 2600 });
  await say([
    { who: A, text: '다 왔지? 출석 부를게! 이름 불리면 대답해~' },
    { who: A, text: `${s.name}!` },
  ]);
  await choose([{ label: '(손 들며) 네! 왔어요!', bond: { [A]: 1 } }, { label: '저 여기요~ 회비도 가져왔어!', bond: { [A]: 1 } }]);
  await say([
    { who: 'senior', text: '요즘 MT는 다들 상봉역에서 경춘선 타. 옛날엔 청량리역 시계탑 앞이 약속 장소였대.' },
    { who: B, text: '대성리까지 얼마나 걸려요?' },
    { who: 'senior', text: '여기서 경춘선으로 30분 남짓? 금방이야. 아, 그리고 MT는 공결 아니니까 금요일 수업 빠진 건 결석이다?' },
  ]);
  // 열차가 들어온다: 승강장 끝에서 낮게 본다
  S.fix = [world(R1, V(9, PH + 1.5, -3.0)), world(R1, V(-30, PH + 1.6, TZ))];
  await wait(400);
  await D.tween(5200, (k) => { R1.train.position.x = -160 + 160 * (1 - (1 - k) ** 2.2); }, (k) => k);
  S.fix = null;
  await say([{ who: C, text: '왔다 왔다! 다들 타!' }]);
  await D.fade(true, { ms: 700 });

  // ---------------- 2. 경춘선 안 (창밖으로 북한강)
  const R2 = buildTrain(people.filter((p) => p.id !== 'senior' && p.id !== 'me'));
  place(R2);
  D.setPiece(R2.group, { hideWorld: true });
  g.viewHour = 15.4; // 같은 연출 안에서 시각만 바꾼다
  S.fix = null;
  const fp = D.firstPerson(world(R2, V(0, 1.18, 1.0)), { yaw: Math.PI, pitch: -0.04, look: true, yawR: 1.2, pitchR: [-0.4, 0.4] });
  let tt = 0;
  D.tick = (dt) => { tt += dt; for (const t of R2.scroll) t.offset.x += dt * 0.045; fp.eye.y = world(R2, V(0, 1.18, 0)).y + Math.sin(tt * 9) * 0.004; };
  await D.fade(false, { ms: 900 });
  await D.caption('경춘선 · 대성리까지 약 50분', { sub: '창밖으로 북한강이 따라온다', ms: 2400 });
  await say([
    { who: E, text: '와 강 봐… 서울 벗어나니까 진짜 MT 가는 느낌 난다.' },
    { who: F, text: '근데 가서 뭐 해? 게임 같은 거 해?' },
    { who: B, text: '바비큐 하고, 밤에 게임 하고, 밤새 놀다 해 뜨는 거 보는 거지!' },
  ]);
  await choose([
    { label: '난 바비큐가 제일 기대돼', bond: { [B]: 1 }, lines: [{ who: B, text: '고기 굽는 거 너한테 맡긴다 ㅋㅋ' }] },
    { label: '밤새는 거 자신 있어', bond: { [F]: 1 }, lines: [{ who: F, text: '오 말했다? 먼저 자면 벌칙이야.' }] },
  ]);
  D.timeLapse(15.4, 16.3, 2600);
  await wait(2700);
  D.tick = null;
  await D.fade(true, { ms: 700 });

  // ---------------- 3. 대성리 펜션: 해 질 녘 바비큐
  const R3 = buildPension([...people, { id: SR, look: srLook }]);
  place(R3);
  D.setPiece(R3.group, { hideWorld: true, keepSky: true });
  D.fp = null;
  g.viewHour = 18.7;
  S.center = world(R3, R3.table); S.r = 3.4; S.h = 1.6; S.heads[SR] = world(R3, V(R3.grill.x + 0.2, 2.0, R3.grill.z - 0.9));
  S.fix = [world(R3, V(R3.grill.x + 16, 4.5, R3.grill.z + 12)), world(R3, V(R3.grill.x - 5, 3.2, 0))];
  talkCam();
  D.timeLapse(18.7, 19.4, 9000);
  await D.fade(false, { ms: 1000 });
  await D.caption('대성리 · 강변 펜션', { sub: '오후 7시 · 바비큐 시작', ms: 2400 });
  S.fix = null;
  await say([
    { who: SR, text: '새내기들 왔어? 숯 다 피워 놨다. 고기 올린다!' },
    { who: 'senior', text: `${s.name}, 집게 잡아 볼래? 노릇해지면 뒤집으면 돼.` },
  ]);
  S.fix = [world(R3, V(R3.grill.x + 0.9, 2.3, R3.grill.z + 1.3)), world(R3, V(R3.grill.x, 1.0, R3.grill.z))]; // 선배들 반대쪽 위에서 불판을 내려다본다
  const raw = new THREE.Color('#e9a3a0'), gold = new THREE.Color('#b0703a'), char = new THREE.Color('#33231a');
  let good = 0;
  for (let i = 0; i < 3; i++) {
    const piece = R3.meat[i];
    const p = await gauge({ title: `목살 뒤집기 ${i + 1}/3`, hint: g.input.isTouch ? '노릇할 때 화면을 누르세요' : '노릇할 때 Space · Enter · E', ms: 2200,
      zone: [0.55, 0.78], left: '생고기', mid: '노릇', right: '탐', onMove: (v) => piece.material.color.copy(v < 0.66 ? raw.clone().lerp(gold, v / 0.66) : gold.clone().lerp(char, Math.min(1, (v - 0.66) / 0.39))) });
    const ok = p >= 0.55 && p <= 0.78;
    if (ok) good++;
    piece.material.color.copy(ok ? gold : p < 0.55 ? raw.clone().lerp(gold, 0.4) : char);
    g.toast(ok ? '🥩 딱 좋게 구웠다!' : p < 0.55 ? '🥩 아직 덜 익었어요' : '🔥 조금 탔어요…', ok ? 'good' : '');
    await wait(450);
  }
  S.fix = null;
  await say([good >= 2 ? { who: SR, text: '오, 새내기가 고기를 좀 굽네? 올해 고기 담당 확정!' } : { who: SR, text: 'ㅋㅋ 괜찮아, 원래 첫 판은 다 태워.' }]);
  // 술 권하기: 거절해도 된다
  await say([{ who: SR, text: '자, 새내기! 환영의 의미로 원샷 한번 가자~' }]);
  const o = await choose([{ label: '원샷!', shot: true }, { label: '저는 천천히 마실게요' }, { label: '음료수로 할게요' }]);
  if (o.shot) await say([{ who: B, text: '오~ 잘 마신다! 그래도 천천히 해, 밤 길어.' }]);
  else await say([{ who: SR, text: '그래그래, 강요는 안 하지. 요즘은 다 자기 속도대로 마셔.' },
    { who: 'senior', text: '맞아. 술 억지로 먹이는 건 인권침해야. 혹시 그런 일 겪으면 법학관 322호 인권센터에 말하면 돼.' }]);
  st.bond({ senior: 1 });
  await D.fade(true, { ms: 800 });

  // ---------------- 4. 펜션 방: 밤 게임 (눈치 게임) → 단체 사진
  const R4 = buildRoom(people);
  place(R4);
  D.setPiece(R4.group, { hideWorld: true });
  g.viewHour = 12.5; // 닫힌 방: 밝은 형광등 (번개 세트와 같다)
  S.center = world(R4, V(0, 0.5, 0)); S.r = 2.7; S.h = 1.5;
  talkCam();
  await D.fade(false, { ms: 900 });
  await D.caption('밤 11시 · 펜션 방', { sub: '밤 게임 시작', ms: 2000 });
  await say([{ who: A, text: '자 눈치 게임 한다! 1부터 외치고, 같이 외치면 벌칙이야. 시작!' }]);
  S.fix = [world(R4, V(0, 2.3, 2.6)), world(R4, V(0, 0.4, 0))];
  const r = await nunchi(GO.map((id) => CAST[id].name.slice(-2)).concat(CAST.senior.name.slice(0, 2)).sort(() => Math.random() - 0.5), g.input.isTouch);
  await wait(1200);
  S.fix = null;
  if (r.result === 'safe') await say([{ who: B, text: `${r.k}! 살았다 ㅋㅋㅋ 눈치 빠른데?` }]);
  else {
    await say([r.result === 'clash' ? { who: A, text: `ㅋㅋㅋㅋ ${r.with}${rang(r.with)} 같이 외쳤다! 벌칙!` } : { who: A, text: '꼴찌! 벌칙 당첨~' }]);
    await choose([
      { label: '노래 한 소절 부른다', bond: { [C]: 1 }, lines: [{ who: C, text: '오 생각보다 잘 부르는데?? 앵콜!' }] },
      { label: '성대모사 한다', bond: { [E]: 1 }, lines: [{ who: E, text: 'ㅋㅋㅋㅋㅋ 교수님 말투 똑같아' }] },
    ]);
  }
  await say([{ who: F, text: '우리 오늘 기념으로 다 같이 사진 찍자!' }]);
  // 단체 사진: 모두 사진기 쪽을 보고 손을 든다
  const camAt = world(R4, V(0, 1.9, 2.75)), look = world(R4, V(0, 0.55, -0.2));
  S.fix = [camAt, look];
  for (const [id, ch] of Object.entries(R4.chars)) { faceTo(ch, 0, 2.75); if (id !== 'me') ch.armR.rotation.x = -2.7; }
  await wait(1500);
  await takePhoto(g, '총MT · 대성리');
  for (const ch of Object.values(R4.chars)) ch.armR.rotation.x = -0.7;
  S.fix = null;
  await D.fade(true, { ms: 900 });
  await D.caption('……', { sub: '밤새 이야기는 끝나지 않았다', ms: 1800 });

  // ---------------- 5. 북한강 해돋이 (새벽 5시 → 7시)
  const R5 = buildPension([...people, { id: SR, look: srLook }]);
  place(R5);
  D.setPiece(R5.group, { hideWorld: true, keepSky: true });
  g.viewHour = 5.2;
  // 강가 벤치에 나와 동기 둘이 앉아 동쪽(해 뜨는 쪽)을 본다
  const bz = R5.bench;
  for (const ch of Object.values(R5.chars)) ch.root.visible = false;
  const sitAt = [['me', -0.9], [A, 0], [B, 0.9]];
  for (const [id, dz] of sitAt) { const ch = R5.chars[id]; if (!ch) continue; ch.root.visible = true; ch.root.position.set(bz.x, SIT_DROP + 0.04, bz.z + dz); ch.root.rotation.y = Math.PI / 2; sit(ch); ch.armL.rotation.x = ch.armR.rotation.x = -0.4; }
  S.heads = { [A]: world(R5, V(bz.x, 1.25, bz.z)), [B]: world(R5, V(bz.x, 1.25, bz.z + 0.9)) };
  S.fix = [world(R5, V(bz.x - 4.2, 1.9, bz.z - 1.6)), world(R5, V(bz.x + 60, 12, bz.z + 36))];
  talkCam();
  await D.fade(false, { ms: 1200 });
  await D.caption('새벽 5시 · 북한강', { sub: '밤을 새우고 강가에 나왔다', ms: 2200 });
  D.timeLapse(5.2, 7.0, 9000);
  await wait(3500);
  await say([{ who: A, text: '와… 해 뜬다.' }, { who: B, text: '우리 진짜 밤샜네 ㅋㅋㅋ 이게 MT지.' }]);
  await choose([
    { label: '오길 잘했다', bond: { [A]: 1, [B]: 1 }, lines: [{ who: A, text: '다음엔 여름 MT도 가자!' }] },
    { label: '이제 자고 싶어…', bond: { [B]: 1 }, lines: [{ who: B, text: 'ㅋㅋㅋ 기차에서 다 기절하겠다.' }] },
  ]);
  await wait(2500);
  await D.fade(true, { ms: 900 });

  // ---------------- 끝: 다음 날 낮 회기역
  const home = g.placeById.hoegi?.spot || [P0.x, P0.z];
  g.advance(Math.max(60, (g.day + 1) * 1440 + 12 * 60 - s.t));
  g.player.place(home[0], home[1], g.player.heading);
  s.money -= Math.min(s.money, MT.fee);
  s.energy = Math.min(s.energy, s.maxEnergy * 0.3);
  D.end();
  await D.fade(false, { ms: 900 });
  st.bond(Object.fromEntries(GO.map((id) => [id, 1])));
  g.gainXP(g.boost ? g.boost(60) : 60);
  g.toast(`🚆 총MT 끝! 회비 ₩${MT.fee.toLocaleString('ko-KR')} · 밤을 새워 체력이 바닥이에요`, 'gold');
}
