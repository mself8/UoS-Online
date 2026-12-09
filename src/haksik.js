// 학생식당에서 학식 먹기 (사용자 2026-12-09 "그 학식 먹는걸 다른 19 뿅맥 처럼 명석이랑 플레이가 보이는 화면? 으로 할까? 학관 식당 사진 참고해도 되고").
// 학생회관 1층 학생식당(sc1)에서 배식구에서 받고 '자리에 앉기'를 누르면 (facility.js runCafeteria) 작은 실내 세트(cine.js setPiece)에서
//   명석이와 마주 앉아 먹는다. 입학식에서 명석이를 만나기 전이면 혼자 먹는다. 돈·시간·퀘스트 사건은 그대로 game.js eatMeal 이 한다.
// 흐름: 식당 넓게 → 명석이 한마디 → 위에서 본 내 식판(메뉴 이름) → 둘이 먹는 옆모습, 산 것과 때(계란·라면·아침·점심·저녁)에 맞춘 한마디 → 빈 식판 → 어두워짐.
//   끼니마다 보는 장면이라 Esc·'건너뛰기' 단추로 언제든 끝낸다.
// 모습 근거: 학교 누리집 갤러리 2026 학생식당 사진 (짙은 회색 띠 위 큰 흰 'B' 'C' 글자, 흰 상판 배식대와 회색 가로줄 타일, 스테인리스 주방과
//   빨강·노랑·청록·남색 타일 벽, 흰 사각 LED 천장, 밝은 회색 돌 바닥, 파란 조리복·흰 모자)와 블로그 사진 (조사 sources.md §13: 흰·나무 상판 4인 테이블,
//   분홍 의자, 아래가 회색 타일인 흰 기둥, 끝 창가, 빨간 줄 차단봉, 흰 칸 식판, 라면은 검은 쟁반에 스테인리스 그릇)
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { randomLook } from './figure.js';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { isMeal } from './dining.js';
import { ss } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = (o) => new THREE.MeshLambertMaterial(o);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const won = (n) => `${n.toLocaleString('ko-KR')}원`;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

// 세트 좌표: 우리 테이블 가운데가 원점. 배식구 벽은 -z, 창은 -x 끝
const TOP = 0.72, XW = 8, ZB = -5.5, ZK = -7, ZF = 7, H = 3; // 테이블 윗면, 벽 x ±8, 배식구 벽 z, 주방 안쪽 벽 z, 뒤 벽 z, 천장
const CX0 = -7.6, CX1 = 6.2; // 배식구 (A·B·C 코너)
// 우리 자리 [x, z, 바라보는 방향]: 나는 +z 쪽에 앉아 배식구 쪽을 본다
const SEAT = { me: [-0.28, 0.62, Math.PI], harin: [-0.28, -0.62, 0] };
const TABLES = [];
for (const z of [-3, 0, 3, 5.6]) for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) TABLES.push([x, z]);
// 다른 학생 [테이블 x, z, 자리 쪽(+1 = +z 쪽), x 어긋남]
const DINERS = [[2.8, 0, 1, -0.28], [2.8, 0, -1, 0.28], [-2.8, 0, 1, 0.28], [0, -3, 1, 0.28], [0, -3, -1, -0.28], [-2.8, -3, -1, -0.28], [0, 3, -1, 0.28], [-5.6, 0, -1, 0.28]];
const STAFF = { shirt: '#2e5f8c', inner: '#2e5f8c', pants: '#23272e', hair: '#f4f4f2', hairStyle: 4, outer: 0, bag: null }; // 파란 조리복, 흰 모자 (모자 머리 + 흰 머리색)

// 명석이 한마디: 산 것과 때에 맞춰 (낱개 간식 · 라면 · 아침 · 점심 · 저녁). 조식은 천원의 아침밥 B코너 ₩1,000
const kind = (c, h) => (!isMeal(c) ? 'snack' : /라면/.test(c.menu[0]) ? 'ramen' : h < 11 ? 'am' : h < 15 ? 'noon' : 'pm');
const HELLO = {
  snack: ['계란 하나로 버틸 수 있겠어? ㅋㅋ', '간단하게 먹는 것도 좋지.'],
  ramen: ['출출할 때는 학식 라면만 한 게 없지.', '학식 라면은 국물이 진짜 좋다.'],
  am: ['아침부터 학식이라니, 우리 좀 부지런한데?', '천 원에 아침을 이렇게 먹다니, 천원의 아침밥 최고다.'],
  noon: ['점심이라 줄 길었는데 금방 나왔다.', '오후 수업 전에 든든하게 먹어 두자.'],
  pm: ['저녁까지 학교에 있으니까 진짜 대학생 같다.', '오늘 하루 길었다… 저녁은 든든하게!'],
};
const BYE = { snack: '그래도 좀 낫다. 이따 제대로 먹자!', ramen: '국물까지 다 마셨다. 이제 좀 살겠다.', am: '든든하다! 오늘 하루 버틸 수 있겠다.', noon: '배부르다… 오후 수업 졸리겠다 ㅋㅋ', pm: '잘 먹었다. 이제 좀 쉬자!' };

// ------------------------------------------------------------ 그림
function floorTex() { // 밝은 회색 돌 바닥: 작은 점무늬
  const t = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#d2cfc8'; x.fillRect(0, 0, w, h);
    let s = 3;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 1500; i++) {
      const v = r();
      x.fillStyle = v < 0.5 ? 'rgba(90,86,80,.32)' : v < 0.8 ? 'rgba(255,255,255,.55)' : 'rgba(150,118,96,.3)';
      x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 7);
  return t;
}
function stripeTex() { // 회색 가로줄 타일 (배식대 앞, 벽 아래): 1m 에 10줄
  return canvasTex(32, 256, (x, w, h) => {
    x.fillStyle = '#c6c3bc'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) { x.fillStyle = '#a7a49d'; x.fillRect(0, i * 25.6, w, 3); x.fillStyle = '#d6d3cd'; x.fillRect(0, i * 25.6 + 3, w, 2); }
  });
}
function bandTex() { // 배식구 위 짙은 회색 띠: 코너마다 큰 흰 글자, A 옆에 '라면' 표
  return canvasTex(2048, 112, (x, w, h) => {
    x.fillStyle = '#3a3b3e'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f4f4f2'; x.font = `500 78px ${FONT}`; x.textBaseline = 'middle';
    const at = (wx) => ((wx - CX0) / (CX1 - CX0)) * w;
    for (const [L, wx] of [['A', -6.9], ['B', -2.6], ['C', 1.8]]) x.fillText(L, at(wx), h * 0.55);
    x.fillRect(at(-6.35), h * 0.56, 64, 30);
    x.fillStyle = '#3a3b3e'; x.font = `700 20px ${FONT}`; x.fillText('라면', at(-6.35) + 11, h * 0.56 + 16);
  });
}
function tileTex() { // 주방 안쪽 벽: 빨강·노랑·청록·남색·흰 타일
  return canvasTex(512, 128, (x, w, h) => {
    const C = ['#b83a3f', '#e3bd45', '#3f9aa0', '#2f3f6e', '#e9e7e1', '#e9e7e1', '#cfd6d8'];
    for (let i = 0; i < w / 32; i++) for (let j = 0; j < h / 16; j++) { x.fillStyle = C[(i * 7 + j * 3 + ((i * j) % 5)) % C.length]; x.fillRect(i * 32, j * 16, 31, 15); }
  });
}
function posterTex() { // 뒤 벽 주황 포스터 줄 (천원의 아침밥)
  return canvasTex(1024, 160, (x) => {
    for (let i = 0; i < 8; i++) {
      const px = 9 + i * 127;
      x.fillStyle = '#f2992e'; x.fillRect(px, 4, 110, 152);
      x.fillStyle = '#fff4e0'; x.beginPath(); x.arc(px + 55, 66, 32, 0, 7); x.fill();
      x.fillStyle = '#d9692a'; x.beginPath(); x.arc(px + 55, 70, 22, 0, Math.PI); x.fill();
      x.fillStyle = '#ffffff'; x.font = `800 16px ${FONT}`; x.textAlign = 'center'; x.fillText('천원의 아침밥', px + 55, 128);
    }
  });
}
function windowTex(h) { // 끝 창: 때에 따라 낮 하늘·노을, 아래로 흐린 나무
  return canvasTex(512, 192, (x, w, hh) => {
    const dusk = h >= 17, gr = x.createLinearGradient(0, 0, 0, hh);
    if (dusk) { gr.addColorStop(0, '#56689a'); gr.addColorStop(0.65, '#e3a273'); gr.addColorStop(1, '#f3d0a2'); }
    else { gr.addColorStop(0, '#a6d0ee'); gr.addColorStop(1, '#eef6fb'); }
    x.fillStyle = gr; x.fillRect(0, 0, w, hh);
    for (let i = 0; i < 16; i++) {
      const cx = (i * 83) % w, cy = hh * 0.8 + ((i * 37) % 26), r = 28 + (i % 4) * 10, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, dusk ? 'rgba(58,66,58,.85)' : 'rgba(108,158,92,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  });
}

// ------------------------------------------------------------ 식판
// 메뉴 이름 → 음식 색 (앞에서부터 처음 맞는 것)
const TONE = [
  [/떡볶이|김치|깍두기|겉절이|무생채|육개장|닭개장|부대|짬뽕|쫄면|제육|매콤|고추장|해장|라면|떡강정|지코바/, '#c9472d'],
  [/까스|가스|튀김|전병|부추전|크로플|해시브라운|핫도그/, '#d39a48'],
  [/된장|비지|갈비|불고기|장조림|조림|찜|스테이크|보쌈|함박|너비아니|오돌뼈|소시지|미트볼|볶음밥|만두/, '#8f5c34'],
  [/단무지|계란|메추리|콘|치즈|모찌|감자|호박/, '#e7c35a'],
  [/나물|무침|샐러드|상추|치커리|부추|쑥갓|미나리|브로콜리|청경채|오이|줄기|고사리|톳|양상추|야채|채소/, '#6f9a3e'],
];
const tone = (n) => (TONE.find(([re]) => re.test(n)) || [0, '#c7a77a'])[1];
const SOUP = /국|탕|찌개|전골|개장|순두부|시리얼|라멘|국수|우동|샤브/;
const broth = (n) => (/된장|비지/.test(n) ? '#9a7040' : /김치|육개장|닭개장|부대|짬뽕|해장|매콤|찌개/.test(n) ? '#c9512f' : /시리얼|우유/.test(n) ? '#f3eee2' : '#e4d6b4');
const hemi = (r, sx, sy, sz) => new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(sx, sy, sz);

// 내 식판·명석이 식판 (앞이 +z). food = 먹을수록 줄어드는 것 { m, kind: 'pile' 쌓인 것 | 'soup' 국물 면, y, dep }
function mealTray(c, mats) {
  const grp = new THREE.Group(), B = Boxes(), food = [];
  const mat = (col) => mats.get(col) || mats.set(col, lam({ color: col })).get(col);
  const put = (geo, col, x, y, z, kind = 'pile', dep = 0) => { const m = new THREE.Mesh(geo, mat(col)); m.position.set(x, y, z); grp.add(m); food.push({ m, kind, y, dep }); };
  const items = c.menu.filter((m) => !/;|국산|원산지/.test(m)), name = items[0] || '';
  const T = 0.018; // 식판 윗면
  if (!isMeal(c)) { // 낱개 (삶은계란): 작은 접시
    B.add(new THREE.CylinderGeometry(0.08, 0.065, 0.014, 18).translate(0, 0.007, 0), '#f6f6f2');
    for (const x of [-0.032, 0.032]) put(new THREE.SphereGeometry(0.024, 12, 8).scale(1, 0.85, 1.3), /계란/.test(name) ? '#f2ede2' : tone(name), x, 0.034, 0);
  } else if (/라면|우동|국수|면/.test(name) && c.p < 4500) { // 라면 코너: 검은 쟁반, 스테인리스 그릇, 단무지 (facility.js 배식구와 같은 기준)
    B.box(0.42, T, 0.31, 0, T / 2, 0, '#202124');
    B.add(new THREE.CylinderGeometry(0.1, 0.07, 0.075, 20, 1, true).translate(-0.06, T + 0.0375, 0), '#c5cad0');
    B.add(new THREE.CircleGeometry(0.07, 20).rotateX(-Math.PI / 2).translate(-0.06, T + 0.001, 0), '#c5cad0');
    put(new THREE.CylinderGeometry(0.092, 0.092, 0.003, 20), broth(name + '매콤'), -0.06, T + 0.065, 0, 'soup', 0.045);
    put(hemi(0.068, 1, 0.3, 1), '#e9cc7a', -0.06, T + 0.066, 0);
    B.add(new THREE.CylinderGeometry(0.055, 0.045, 0.012, 16).translate(0.13, T + 0.006, -0.03), '#f6f6f2');
    for (let i = 0; i < 3; i++) put(new THREE.BoxGeometry(0.034, 0.006, 0.05), '#f0cf4a', 0.112 + i * 0.017, T + 0.016 + i * 0.002, -0.03);
  } else { // 흰 칸 식판: 앞줄 밥·국, 뒷줄 반찬 셋
    B.box(0.42, T, 0.31, 0, T / 2, 0, '#f5f5f1');
    for (const [w, d, x, z] of [[0.17, 0.125, -0.1, 0.072], [0.14, 0.1, -0.125, -0.082], [0.11, 0.1, 0.012, -0.082], [0.1, 0.1, 0.138, -0.082]]) B.box(w, 0.002, d, x, T + 0.001, z, '#e4e4de');
    put(hemi(0.058, 1.25, 0.62, 0.9), '#f7f5ef', -0.1, T + 0.002, 0.072); // 밥
    const soup = items.find((m) => SOUP.test(m));
    B.add(new THREE.CylinderGeometry(0.058, 0.042, 0.05, 18, 1, true).translate(0.1, T + 0.025, 0.07), '#f8f8f5'); // 국그릇
    B.add(new THREE.CircleGeometry(0.042, 18).rotateX(-Math.PI / 2).translate(0.1, T + 0.001, 0.07), '#f8f8f5');
    put(new THREE.CylinderGeometry(0.054, 0.054, 0.003, 18), soup ? broth(soup) : '#e4d6b4', 0.1, T + 0.042, 0.07, 'soup', 0.028);
    const sides = items.filter((m) => m !== soup).slice(0, 3);
    [[-0.125, 1.3], [0.012, 1], [0.138, 0.95]].forEach(([x, k], i) => sides[i] && put(hemi(0.04, k * 1.15, 0.5, 0.95), tone(sides[i]), x, T + 0.002, -0.082));
  }
  for (const x of [0.236, 0.249]) B.box(0.006, 0.006, 0.21, x, 0.003, 0.02, '#c9ced4'); // 젓가락 (숟가락은 손에)
  grp.add(B.mesh(lam({ vertexColors: true, side: THREE.DoubleSide }))); // 그릇 안쪽 면도 보이게
  return { group: grp, food };
}
function setFood(list, f) {
  for (const o of list) {
    if (o.kind === 'soup') { o.m.position.y = o.y - o.dep * (1 - f); const k = 0.8 + 0.2 * f; o.m.scale.set(k, 1, k); }
    else { const k = 0.45 + 0.55 * f; o.m.scale.set(k, Math.max(0.04, f), k); }
  }
}

// ------------------------------------------------------------ 세트
function chair(B, x, z, face) { // 분홍 의자. (x, z) = 앉은 사람 엉덩이, face = 보는 쪽 (+1 = +z)
  const PINK = '#d48fa2', LEG = '#d7d9dc';
  B.box(0.42, 0.035, 0.4, x, 0.445, z + face * 0.06, PINK);
  B.add(new THREE.BoxGeometry(0.42, 0.36, 0.03).rotateX(-face * 0.12).translate(x, 0.67, z - face * 0.165), PINK);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.022, 0.43, 0.022, x + sx * 0.18, 0.215, z + face * 0.06 + sz * 0.17, LEG);
}
function tray(B, x, z, r) { // 다른 학생 식판 (움직이지 않음)
  B.box(0.4, 0.016, 0.3, x, TOP + 0.008, z, '#f3f3ef');
  const C = ['#c9472d', '#6f9a3e', '#8f5c34', '#e7c35a', '#f7f5ef'];
  for (const [dx, dz] of [[-0.1, 0.07], [0.1, 0.07], [-0.11, -0.08], [0.02, -0.08], [0.13, -0.08]]) B.box(0.08, 0.02, 0.07, x + dx, TOP + 0.026, z + dz, C[Math.floor(r() * C.length)]);
}
function spoonMaker() { // 숟가락 하나 (도형·재질은 같이 쓴다). 몸(root)에 달고 손 자리는 spoonAt 이 맞춘다
  const m = lam({ color: '#d5d9de' }), hg = new THREE.BoxGeometry(0.011, 0.005, 0.13).translate(0, 0, 0.055), bg = new THREE.SphereGeometry(0.019, 10, 6).scale(1, 0.35, 1.4).translate(0, 0, 0.135);
  return () => { const g = new THREE.Group(); g.add(new THREE.Mesh(hg, m), new THREE.Mesh(bg, m)); return g; };
}
// 숟가락질 한 번의 자세 (a = 0 식판 위 ~ 1 입 앞). 팔꿈치가 없는 몸이라 곧은 팔로는 손이 얼굴 앞 반 뼘까지 오지 않아 (팔 0.57m),
// 오른팔을 입 쪽으로 들면서 길이를 3/4 로 줄여 접힌 팔처럼 보이게 한다. 숟가락은 팔에 달면 같이 찌그러져서 몸에 달고 손 자리·방향만
// 팔을 따라 맞추고, 들면 숟가락 끝이 입 쪽을 향한다. 엉덩이를 축으로 윗몸을 살짝 숙인다 (다리는 그대로 수평)
const HAND = V(-0.04, -0.565, 0.08), qS = new THREE.Quaternion(), eS = new THREE.Euler();
function spoonAt(e, a) {
  const ch = e.ch, lean = 0.1 * a;
  ch.armL.rotation.set(-1.0 - 0.9 * a, 0, 0.63 * a); ch.armL.scale.y = 1 - 0.26 * a;
  ch.armL.updateMatrix();
  ch.spoon.position.copy(HAND).applyMatrix4(ch.armL.matrix);
  ch.spoon.quaternion.copy(ch.armL.quaternion).multiply(qS.setFromEuler(eS.set(1.05 - 2.22 * a, 0.3 + 0.29 * a, 0)));
  ch.root.rotation.x = lean;
  ch.legL.rotation.x = ch.legR.rotation.x = -Math.PI / 2 - lean;
  ch.root.position.set(e.x - e.fx * 0.9 * Math.sin(lean), SIT_DROP + 0.9 * (1 - Math.cos(lean)), e.z - e.fz * 0.9 * Math.sin(lean));
}

function buildRoom(g, c, people) {
  const grp = new THREE.Group();
  grp.name = '학생회관 학생식당 (학식 세트)';
  const B = Boxes(), Wb = Boxes(), add = (geo, mat, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; grp.add(o); return o; }; // B = 가구·사람 소품, Wb = 벽·기둥·배식구
  const WALL = '#efeee9', TILE = '#bdbab3', ZM = (ZF + ZK) / 2;
  let seed = 11 + ((g.day * 7 + Math.floor(g.hour)) % 89);
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // 바닥, 천장 (천장은 빛을 받지 않는 흰 면과 사각 LED 판·작은 둥근 등. 조명을 따로 달면 재질마다 셰이더를 새로 만든다)
  add(new THREE.PlaneGeometry(2 * XW, ZF - ZK).rotateX(-Math.PI / 2), lam({ map: floorTex() }), 0, 0, ZM);
  const C = Boxes();
  C.box(2 * XW, 0.04, ZF - ZK, 0, H + 0.02, ZM, '#d3d1ca');
  for (let x = -6.6; x < 6.7; x += 2.2) for (let z = -4.2; z < 6.4; z += 2.1) C.box(0.6, 0.012, 0.6, x, H - 0.006, z, '#ffffff');
  for (let x = -5.5; x < 5.6; x += 2.2) for (let z = -3.15; z < 5.4; z += 2.1) C.add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10).translate(x, H - 0.006, z), '#fff8e6');
  grp.add(C.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));

  // 벽: 뒤(+z)·오른쪽(+x) 흰 벽 아래 회색 줄 타일, 왼쪽(-x) 끝 창
  Wb.box(2 * XW, H, 0.1, 0, H / 2, ZF + 0.05, WALL);
  Wb.box(0.1, H, ZF - ZB, XW + 0.05, H / 2, (ZF + ZB) / 2, WALL);
  Wb.box(0.1, 1.0, ZF - ZB, -XW - 0.05, 0.5, (ZF + ZB) / 2, TILE);
  Wb.box(0.1, 0.2, ZF - ZB, -XW - 0.05, H - 0.1, (ZF + ZB) / 2, WALL);
  for (let z = ZB; z < ZF + 0.01; z += 1.25) Wb.box(0.1, H - 1.2, 0.07, -XW + 0.03, 1.0 + (H - 1.2) / 2, z, '#f4f4f2'); // 창틀
  Wb.box(0.16, 0.05, ZF - ZB, -XW + 0.06, 1.0, (ZF + ZB) / 2, '#f4f4f2');
  add(new THREE.PlaneGeometry(ZF - ZB, H - 1.2), new THREE.MeshBasicMaterial({ map: windowTex(g.hour), toneMapped: false }), -XW + 0.01, 1.0 + (H - 1.2) / 2, (ZF + ZB) / 2, Math.PI / 2);
  const stripe = lam({ map: stripeTex() }); // 1m 높이 띠는 모두 같은 그림
  add(new THREE.PlaneGeometry(2 * XW, 1.0), stripe, 0, 0.5, ZF - 0.002, Math.PI);
  add(new THREE.PlaneGeometry(ZF - ZB, 1.0), stripe, XW - 0.002, 0.5, (ZF + ZB) / 2, -Math.PI / 2);
  add(new THREE.PlaneGeometry(6.4, 1.0), lam({ map: posterTex(), transparent: true, alphaTest: 0.5 }), -1.5, 1.75, ZF - 0.004, Math.PI);
  // 기둥: 아래 회색 타일, 위 흰색 (오른쪽 뒤 기둥은 처음 다가가는 카메라 길이라 뺐다)
  for (const [x, z] of [[-4.2, -1.5], [4.2, -1.5], [-4.2, 4.3]]) { Wb.box(0.6, 1.0, 0.6, x, 0.5, z, '#b4b1ab'); Wb.box(0.6, H - 1.0, 0.6, x, 1.0 + (H - 1.0) / 2, z, '#f1f0ec'); }

  // 배식구: 회색 줄 타일 몸통, 흰 상판, 그 위로 주방이 보이고 맨 위 짙은 회색 띠에 A·B·C
  const CW = CX1 - CX0, CM = (CX0 + CX1) / 2;
  Wb.box(CW, 1.0, 0.6, CM, 0.5, ZB + 0.3, '#cdc9c1');
  add(new THREE.PlaneGeometry(CW, 1.0), stripe, CM, 0.5, ZB + 0.602);
  Wb.box(CW + 0.06, 0.04, 0.72, CM, 1.02, ZB + 0.27, '#f2f0eb');
  Wb.box(CW, 0.75, 0.36, CM, 2.475, ZB + 0.42, '#3a3b3e');
  add(new THREE.PlaneGeometry(CW, 0.75), new THREE.MeshBasicMaterial({ map: bandTex() }), CM, 2.475, ZB + 0.602);
  Wb.box(CW, H - 2.85, 0.1, CM, (H + 2.85) / 2, ZB + 0.3, WALL);
  Wb.box(XW + CX0, H, 0.6, (CX0 - XW) / 2, H / 2, ZB + 0.3, TILE);
  Wb.box(XW - CX1, H, 0.6, (CX1 + XW) / 2, H / 2, ZB + 0.3, TILE);
  for (const x of [-3.15, 1.25]) Wb.box(0.05, 1.06, 0.6, x, 1.57, ZB + 0.3, '#b7bcc1'); // 코너 사이 스테인리스 칸막이
  // 주방: 스테인리스 안쪽 벽과 색 타일, 조리대, 솥, 후드
  Wb.box(CW, H, 0.1, CM, H / 2, ZK - 0.05, '#c2c6ca');
  for (const x of [CX0, CX1]) Wb.box(0.1, H, ZB - ZK, x, H / 2, (ZB + ZK) / 2, '#c2c6ca');
  add(new THREE.PlaneGeometry(CW, 0.85), lam({ map: tileTex() }), CM, 1.65, ZK + 0.01);
  for (const x of [-6.6, -4.6, -2.2, -0.2, 2.3, 4.7]) {
    Wb.box(1.4, 0.9, 0.6, x, 0.45, ZK + 0.35, '#aeb3b8');
    Wb.add(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 16).translate(x - 0.3, 1.03, ZK + 0.35), '#d0d4d8');
  }
  Wb.box(CW, 0.3, 0.9, CM, 2.5, ZK + 0.45, '#9ea3a8');
  // 줄 서는 차단봉 (검은 기둥, 빨간 줄)
  for (const x of [-7.0, -5.6, -4.2]) {
    B.add(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8).translate(x, 0.45, -3.95), '#2b2b2e');
    B.add(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14).translate(x, 0.015, -3.95), '#2b2b2e');
    B.add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10).translate(x, 0.92, -3.95), '#c9ccd0');
  }
  B.box(2.8, 0.05, 0.01, -5.6, 0.86, -3.95, '#d0393a');

  // 테이블 (나무·흰 상판, 흰 다리)과 분홍 의자
  TABLES.forEach(([x, z], i) => {
    B.box(1.2, 0.03, 0.75, x, TOP - 0.015, z, i % 4 === 1 ? '#eeeeea' : '#d9c29e');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.04, TOP - 0.03, 0.04, x + sx * 0.54, (TOP - 0.03) / 2, z + sz * 0.3, '#e8e8e6');
    for (const sx of [-0.28, 0.28]) for (const sz of [1, -1]) chair(B, x + sx, z + sz * 0.62, -sz);
  });

  // 사람: 나·명석, 다른 학생, 줄 선 학생, 조리하시는 분
  const heads = {}, chars = {}, eaters = [], mats = new Map(), spoon = spoonMaker();
  const seated = (look, x, z, ry, e) => { // e = 숟가락질 하는 사람 (eaters 한 줄)
    const ch = makeCharacter({ ...look, bag: null, shadows: false });
    ch.root.position.set(x, SIT_DROP, z); ch.root.rotation.order = 'YXZ'; ch.root.rotation.y = ry; sit(ch);
    ch.armR.rotation.x = -1.0; ch.armR.rotation.z = -0.1; // 왼손은 식판 옆 테이블 위
    ch.root.add(ch.spoon = spoon()); // 오른손 (앞이 +z 인 사람의 오른쪽 = -x 쪽 팔 armL) 에 든 숟가락
    grp.add(ch.root);
    Object.assign(e, { ch, x, z, fx: Math.sin(ry), fz: Math.cos(ry), a: 0 });
    spoonAt(e, 0);
    eaters.push(e);
    return ch;
  };
  for (const p of people) {
    const [x, z, ry] = SEAT[p.id], T = mealTray(c, mats);
    chars[p.id] = seated(p.look, x, z, ry, { id: p.id, food: T.food, f: 1, ph: p.id === 'me' ? 0 : 1.1, T: 2.4 });
    heads[p.id] = V(x, 1.24, z);
    T.group.position.set(x, TOP, z * 0.32); T.group.rotation.y = ry ? 0 : Math.PI; // 식판 앞쪽이 먹는 사람 쪽
    grp.add(T.group);
  }
  DINERS.forEach(([tx, tz, side, dx], i) => {
    seated(randomLook(r), tx + dx, tz + side * 0.62, side > 0 ? Math.PI : 0, { id: `d${i}`, ph: r() * 3, T: 2.2 + r() * 1.2, always: true });
    tray(B, tx + dx, tz + side * 0.2, r);
  });
  tray(B, 5.6 + 0.28, 3 - 0.2, r); tray(B, -5.6 - 0.28, 0.2, r); // 빈자리에 남은 식판
  for (const [x, z] of [[-5.6, -4.45], [-6.35, -4.45]]) { // 배식구 앞 줄: 식판을 든 학생
    const ch = makeCharacter({ ...randomLook(r), shadows: false });
    ch.root.position.set(x, 0, z); ch.root.rotation.y = Math.PI; ch.armL.rotation.x = ch.armR.rotation.x = -0.75;
    grp.add(ch.root);
    B.box(0.4, 0.016, 0.3, x, 0.98, z - 0.45, '#f3f3ef');
  }
  for (const x of [-5.4, -1.4, 3.0]) {
    const ch = makeCharacter({ ...STAFF, shadows: false });
    ch.root.position.set(x, 0, ZB - 0.45); ch.armL.rotation.x = ch.armR.rotation.x = -0.55;
    grp.add(ch.root);
  }
  // 은은한 자체 밝기: 실내라 그늘이 너무 짙지 않게. 벽은 천장 등에 고르게 밝아 더 세게
  grp.add(B.mesh(lam({ vertexColors: true, emissive: '#2a2926' })), Wb.mesh(lam({ vertexColors: true, emissive: '#6a6862' })));
  return { group: grp, heads, chars, eaters };
}

// ------------------------------------------------------------ 장면
// c = 배식구에서 받은 메뉴 (dining status 의 코너 한 줄: { c: 코너, p: 값, menu: [...], meal })
export async function runHaksik(g, P, c) {
  const D = g.cine, st = g.story, s = g.s, cam = g.cam.camera;
  const first = st.active() && st.ch.id === 'freshman' && st.step?.id === 'meal' && isMeal(c); // 1장 '명석과 첫 학식' (낱개 간식은 끼니가 아니라 단계가 안 끝난다)
  const mate = first || s.quest > 0 || (s.bonds?.harin || 0) > 0; // 입학식(첫 주 퀘스트)에서 명석이를 만난 뒤면 같이 먹는다
  const k = kind(c, g.hour), hello = k === 'am' && c.p > 1000 ? HELLO.am.slice(0, 1) : HELLO[k];
  const mid = k === 'snack' ? null : `${(c.menu[0] || '').split(/[&·]/)[0]} 맛있다. 오늘 메뉴 잘 골랐다.`;
  const ff0 = st.ff;
  let skip = false, mode = 'wide', cut = true, focus = null, eating = false, tt = 0, wt = 0;
  // 건너뛰기: 기다림을 모두 깨우고, 지금 자막을 끝내고, 남은 대사는 빨리 감기(story.ff)로 지나간다
  const wake = [];
  const nap = (ms) => (skip || st.ff ? Promise.resolve() : new Promise((res) => { const t = setTimeout(res, ms); wake.push(() => { clearTimeout(t); res(); }); }));
  const doSkip = () => {
    if (skip) return;
    skip = true; st.ff = true;
    for (const f of wake.splice(0)) f();
    while (st.cine && !st.cine.choice) st.advance();
    $('cn-cap').classList.add('hidden');
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); doSkip(); } };
  const btn = document.createElement('button');
  btn.textContent = g.input.isTouch ? '⏭ 건너뛰기' : '⏭ 건너뛰기 (Esc)';
  btn.style.cssText = 'position:fixed;top:14px;right:14px;z-index:39;padding:7px 14px;border:1px solid rgba(255,255,255,.4);border-radius:999px;background:rgba(10,14,20,.5);color:#fff;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer';
  btn.onclick = (e) => { e.stopPropagation(); doSkip(); };
  // 대사: 말하는 사람을 비추고 (keep 이면 지금 카메라 그대로), 말하는 동안은 숟가락을 내려놓는다
  const say = async (lines, keep = false) => {
    if (skip) return;
    const m0 = mode;
    if (!keep) mode = 'talk';
    $('st-sub').classList.remove('hidden');
    for (const L of lines) { focus = L.who; await st.runLines([L]); }
    focus = null; mode = m0;
    $('st-sub').classList.add('hidden');
  };
  const caption = (text, sub) => { if (!skip) D.caption(text, { sub, ms: 0 }); };

  D.begin({ hour: 12.5 });
  $('story').appendChild(btn);
  addEventListener('keydown', onKey, true);
  try {
    await D.fade(true, { ms: 300 });
    const [px, pz] = P.spot, O = V(px, g.world.groundAt(px, pz) + 400, pz);
    const R = buildRoom(g, c, [{ id: 'me', look: s.look }, ...(mate ? [{ id: 'harin', look: CAST.harin.look }] : [])]);
    R.group.position.copy(O);
    D.setPiece(R.group, { hideWorld: true });
    g.player.obj.visible = false;
    // 카메라: 처음엔 식당을 넓게 천천히 다가가고, 대사는 말하는 사람을 테이블 건너편 어깨 너머로, 식판은 위에서 내려다보고 (학식 인증샷),
    //   먹을 땐 옆에서 둘을. 모두 테이블 +x 쪽에서 찍어 두 사람의 좌우가 바뀌지 않는다
    const cp = V(0, 0, 0), cl = V(0, 0, 0), tp = V(0, 0, 0), tl = V(0, 0, 0), W0 = V(5.4, 2.6, 5.4), W1 = V(2.6, 1.9, 2.6);
    D.shot((dt) => {
      const hd = focus && R.heads[focus];
      if (mode === 'talk' && hd) {
        const d = V(hd.x, 0, hd.z).normalize();
        tp.set(-d.x * 1.4 + Math.abs(d.z) * 0.3, 1.45, -d.z * 1.4).add(O); tl.copy(hd).add(O).y -= 0.06;
      } else if (mode === 'tray') { tp.set(-0.28, 1.14, 0.52).add(O); tl.set(-0.28, 0.72, 0.17).add(O); }
      else if (mode === 'side') { tp.set(1.85, 1.32, 0.3).add(O); tl.set(-0.3, 0.93, 0).add(O); }
      else { wt += dt; tp.lerpVectors(W0, W1, ss(0, 4.5, wt)).add(O); tl.set(-0.4, 0.85, -0.5).add(O); }
      R.chars.me.root.visible = mode !== 'tray'; // 식판을 볼 땐 내 눈 자리라 내 몸은 숨긴다
      const k = cut ? 1 : 1 - Math.exp(-dt * 2.6);
      cut = false;
      cp.lerp(tp, k); cl.lerp(tl, k);
      cam.position.copy(cp); cam.lookAt(cl);
    });
    // 숟가락질: 들어 올림 → 입 앞 → 내려놓음 → 쉼. 다른 학생은 늘, 우리는 먹는 동안만 (말할 땐 멈춤). 먹을수록 식판이 빈다
    const cyc = (t, T) => { const p = (t % T) / T; return p < 0.28 ? ss(0, 0.28, p) : p < 0.46 ? 1 : p < 0.72 ? 1 - ss(0.46, 0.72, p) : 0; };
    D.tick = (dt) => {
      tt += dt;
      for (const e of R.eaters) {
        const on = (e.always || eating) && focus !== e.id;
        e.a = on ? cyc(tt + e.ph, e.T) : Math.max(0, e.a - dt * 2.5);
        spoonAt(e, e.a);
        if (e.food) { if (on) e.f = Math.max(0.08, e.f - dt / 9); setFood(e.food, e.f); }
      }
    };

    await D.fade(false, { ms: 900 });
    caption('학생회관 1층 학생식당', `${g.timeText()} · ${c.meal || '학식'}`);
    await nap(2300);
    D.hideCaption();
    // 1장 첫 학식은 자리 잡는 말부터. 먹고 나서 '맛있다'는 이야기는 이야기 쪽 (story_freshman meal 의 after) 에서 이어진다
    if (mate) await say(first ? [{ who: 'harin', text: '와, 사람 진짜 많다. 그래도 자리 잡았네!' }, { who: 'harin', text: '우리 첫 학식이네. 잘 먹겠습니다!' }] : [{ who: 'harin', text: pick(hello) }]);
    // 내 식판을 위에서: 메뉴 이름, 코너와 값
    mode = 'tray'; cut = true;
    caption(c.menu[0], `${c.c} · ${won(c.p)}`);
    await nap(2400);
    D.hideCaption();
    if (first) await say([{ who: 'me', text: '잘 먹겠습니다!' }], true);
    // 옆에서: 둘이 먹는 모습
    mode = 'side'; cut = true; eating = true;
    await nap(2600);
    const midLine = first ? pick(hello) : mid;
    if (mate && midLine) await say([{ who: 'harin', text: midLine }]);
    await nap(mate ? 2000 : 1400);
    eating = false;
    for (const e of R.eaters) if (e.food) { e.f = 0.03; setFood(e.food, e.f); } // 싹싹 비웠다
    await nap(400);
    if (!mate) await say([{ who: 'me', text: pick(['혼자 먹어도 학식은 든든하다.', '잘 먹었습니다!']) }]);
    else if (first) await say([{ who: 'me', text: '잘 먹었습니다!' }]);
    else await say([{ who: 'harin', text: BYE[k] }]);
    await D.fade(true, { ms: skip ? 250 : 700 });
  } finally {
    removeEventListener('keydown', onKey, true);
    btn.remove();
    $('cn-cap').classList.add('hidden');
    D.end();
    st.ff = ff0;
    D.fade(false, { ms: 700 });
  }
}
