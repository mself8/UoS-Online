// 대강당 안 세트 (입학식, story_ceremony.js). 연출 동안만 장면에 두고 끝나면 버린다 (cine.js setPiece).
// 근거 (2026-12-06 사진 조사, /workspace/uos-online-research/photos/daegangdang-ceremony·daegangdang-interior, 출처는 sources.md):
//   학교 시설 대관 안내 '대강당 1100석, 시설 노후로 1층만 사용' / 2024·2025 입학식 블로그 사진:
//   밝은 나무 무대 바닥, 황갈색 뒷벽 위·흰 벽 아래, 남색(왼쪽 40%)·크림색 현수막 'U, Our Star!', 진홍 벨벳 휘장과 금색 술,
//   베이지 옆막, 무대 위 가운데 나무 연단·왼쪽 사회자 연단, 왼쪽 태극기·오른쪽 교기, 양옆에 가운 입은 교수님 줄, 무대 앞 관악대,
//   진홍 천 의자 4 블록(가운데 통로는 계단식, 뒤로 높아짐), 뒤쪽 2층 발코니(흰 곡면 앞판, 갈색 손잡이), 흰 타공 벽과 톱니 기둥, 흰 천장 매입등.
// 좌표: 원점은 무대 앞 가운데 객석 바닥, 객석은 +z, 무대는 -z. 앉은 사람은 -z(무대)를 본다 (heading π).
// 크기는 사진 속 사람·의자에 견준 어림값이다. 객석 20줄 × 58석 = 1,160석.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { figureParts, paletteOf, bake, randomLook, JOINT } from './figure.js';
import { makeCharacter } from './player.js';
import { performerMat, PERF_GLOW } from './events.js';

export const ROWS = 20, ROW0 = 4.4, PITCH = 0.95, RISE = 0.15, SEAT_W = 0.53;
const CROSS = 10, GAP = 1.2; // 앞 블록(10줄)과 뒤 블록 사이 가로 통로 (2차 사진 조사)
export const rowZ = (i) => ROW0 + PITCH * i + (i >= CROSS ? GAP : 0);
export const rowY = (i) => RISE * (i + 1);      // i 번째 줄 바닥 높이
export const BACK_Y = rowY(ROWS);               // 맨 뒤 가로 통로 바닥
const BLOCKS = [[-17.8, -10.6], [-9.4, -0.9], [0.9, 9.4], [10.6, 17.8]];
const W = 19, BACK = 27, STAGE_Y = 1.1, STAGE_D = 11, CEIL = 13.5, BAL_Z = 17.4, BAL_Y = 6.3;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

// 블록 b 의 k 번째 자리 x (블록 왼쪽 -x 끝부터)
export function seatX(b, k) {
  const [a, c] = BLOCKS[b], n = Math.floor((c - a) / SEAT_W), x0 = (a + c) / 2 - (n * SEAT_W) / 2;
  return x0 + SEAT_W * (k + 0.5);
}
const seatsIn = (b) => Math.floor((BLOCKS[b][1] - BLOCKS[b][0]) / SEAT_W);

const lambert = (o) => new THREE.MeshLambertMaterial(o);
// 정점 색 상자 묶음 (한 번에 합쳐 메시 하나로)
export function Boxes() {
  const list = [];
  const add = (geo, color) => {
    geo = geo.index ? geo.toNonIndexed() : geo;
    geo.deleteAttribute('uv');
    const c = new THREE.Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    list.push(geo);
    return geo;
  };
  return {
    box(w, h, d, x, y, z, color, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return add(g.translate(x, y, z), color); },
    add,
    geo() { const g = mergeGeometries(list); list.length = 0; return g; },
    mesh(mat) { return new THREE.Mesh(this.geo(), mat); },
  };
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function plane(w, h, tex, x, y, z, ry = 0, basic = false) {
  const mat = basic ? (new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })) : lambert({ map: tex });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = ry;
  return m;
}
// 주름 천 (휘장, 옆막): 세로 줄 명암
function pleats(base, n, fringe = null) {
  return canvasTex(512, 256, (x, w, h) => {
    const c = new THREE.Color(base);
    for (let i = 0; i < w; i++) {
      const k = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin((i / w) * n * Math.PI * 2));
      x.fillStyle = `rgb(${(c.r * 255 * k) | 0},${(c.g * 255 * k) | 0},${(c.b * 255 * k) | 0})`;
      x.fillRect(i, 0, 1, h);
    }
    if (fringe) { x.fillStyle = fringe; x.fillRect(0, h - 18, w, 18); for (let i = 0; i < w; i += 8) x.fillRect(i, h - 26, 3, 8); }
  });
}

// 입학식 현수막: 왼쪽 남색에 'U, Our Star!'·별·구호, 오른쪽 크림색에 환영 문구 (2024·2025 입학식 현수막 모양)
function bannerTex(year) {
  return canvasTex(2048, 336, (x, w, h) => {
    const L = w * 0.4;
    x.fillStyle = '#f4efe1'; x.fillRect(0, 0, w, h);
    const gr = x.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, '#1b3a86'); gr.addColorStop(1, '#2450a8');
    x.fillStyle = gr; x.fillRect(0, 0, L, h);
    x.fillStyle = '#ffffff'; x.font = `700 30px ${FONT}`; x.textAlign = 'center'; x.fillText('서울시립대학교', 120, h / 2 + 4);
    x.font = `500 15px ${FONT}`; x.fillText('UNIVERSITY OF SEOUL', 120, h / 2 + 28);
    x.fillStyle = '#ffd34d'; x.font = `italic 800 64px ${FONT}`; x.textAlign = 'left'; x.fillText('U, Our Star!', 270, 130);
    x.fillStyle = '#ffffff'; x.font = `600 34px ${FONT}`; x.fillText('그대, 서울과 시대를 밝히는 별이 되어라!', 270, 205);
    x.fillStyle = '#ffd34d';
    for (const [sx, sy, r] of [[650, 70, 12], [700, 110, 8], [610, 250, 9], [740, 260, 12], [230, 70, 7]]) star(x, sx, sy, r);
    x.fillStyle = '#1b3a86'; x.textAlign = 'center';
    x.font = `800 66px ${FONT}`; x.fillText(`${year}학년도 신입생 여러분의 입학을 환영합니다!`, L + (w - L) / 2, 150);
    x.font = `500 26px ${FONT}`; x.fillStyle = '#4a5a80';
    x.fillText(`${year}학년도 입학식  |  3월 2일(월) 오전 11시  서울시립대학교 대강당`, L + (w - L) / 2, 230);
  });
}
function star(x, cx, cy, r) {
  x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  x.closePath(); x.fill();
}
// 태극기 (가로 3 : 세로 2, 가운데 태극, 네 귀퉁이 건곤감리)
function taegeukTex() {
  return canvasTex(384, 256, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = h / 4, a = Math.atan2(2, 3);
    x.save(); x.translate(cx, cy); x.rotate(a);
    x.fillStyle = '#cd2e3a'; x.beginPath(); x.arc(0, 0, R, Math.PI, 0); x.fill();
    x.fillStyle = '#0047a0'; x.beginPath(); x.arc(0, 0, R, 0, Math.PI); x.fill();
    x.fillStyle = '#cd2e3a'; x.beginPath(); x.arc(-R / 2, 0, R / 2, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#0047a0'; x.beginPath(); x.arc(R / 2, 0, R / 2, 0, Math.PI * 2); x.fill();
    x.restore();
    const bars = (ang, dist, pat) => { // pat: 위에서부터 세 줄, 0 = 끊긴 줄
      x.save(); x.translate(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist); x.rotate(ang + Math.PI / 2);
      x.fillStyle = '#000';
      const bw = R * 1.0, bh = R / 6;
      pat.forEach((full, i) => {
        const y = (i - 1) * bh * 1.5 - bh / 2;
        if (full) x.fillRect(-bw / 2, y, bw, bh); else { x.fillRect(-bw / 2, y, bw * 0.45, bh); x.fillRect(bw * 0.05, y, bw * 0.45, bh); }
      });
      x.restore();
    };
    const d = R * 1.55;
    bars(Math.PI + a, d, [1, 1, 1]); bars(-a, d, [0, 1, 0]); bars(Math.PI - a, d, [1, 0, 1]); bars(a, d, [0, 0, 0]);
  });
}
function schoolFlagTex() {
  return canvasTex(256, 384, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#1b3a86'; x.lineWidth = 10; x.beginPath(); x.arc(w / 2, 120, 56, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#1b3a86'; x.font = `800 26px ${FONT}`; x.textAlign = 'center';
    [...'서울시립대학교'].forEach((ch, i) => x.fillText(ch, w / 2, 218 + i * 24));
  });
}
function topBandTex() {
  return canvasTex(2048, 160, (x, w, h) => {
    x.fillStyle = '#3e2c22'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e0c27a'; x.textAlign = 'center'; x.font = `700 64px ${FONT}`; x.fillText('서울시립대학교', w / 2 - 230, 102);
    x.font = `600 40px ${FONT}`; x.fillText('UNIVERSITY OF SEOUL', w / 2 + 250, 100);
  });
}

// 앉은 사람 한 벌 도형 (정점 색). 허리 0.5m 의자에 앉아 무릎을 굽히고 손은 무릎 위. +z 를 본다
let LQ = null;
function seatedGeo(look) {
  const P = (LQ ||= figureParts(0)), J = JOINT;
  const pal = paletteOf({ ...look, skirt: false }, 'early');
  const M = (...ms) => ms.reduce((a, b) => a.multiply(b), new THREE.Matrix4());
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), Rx = (a) => new THREE.Matrix4().makeRotationX(a);
  const base = T(0, 0.5 - J.hipY, 0), out = [];
  const put = (geo, m) => out.push(bake(geo.clone(), pal).applyMatrix4(m));
  put(P.core, base); put(P.hair[look.hairStyle ?? 0] || P.hair[0], base);
  if (look.outer === 1) put(P.hood, base); else if (look.outer === 2) put(P.jacket, base);
  for (const sx of [-1, 1]) {
    const hip = M(base.clone(), T(sx * J.hipX, J.hipY, 0), Rx(-Math.PI / 2));
    put(P.thigh, hip);
    put(P.shin, M(hip.clone(), T(0, -J.thigh, 0), Rx(Math.PI / 2)));
    put(sx < 0 ? P.armL : P.armR, M(base.clone(), T(sx * J.armX, J.armY, 0), Rx(-0.5)));
  }
  return mergeGeometries(out);
}
// 사람 하나를 앉힌다 (makeCharacter 로 만든 움직일 수 있는 사람)
export function sit(ch) {
  ch.legL.rotation.x = ch.legR.rotation.x = -Math.PI / 2;
  ch.kneeL.rotation.x = ch.kneeR.rotation.x = Math.PI / 2;
  ch.armL.rotation.x = ch.armR.rotation.x = -0.5;
  ch.armL.rotation.z = ch.armR.rotation.z = 0;
  ch.body.position.y = 0;
}
export const SIT_DROP = 0.5 - JOINT.hipY; // 앉으면 몸이 내려가는 높이

// 세트를 짓는다. look: 내 생김새, mates: { id: look } (옆자리 동기), seat: 내 자리 { row, b, k }
export function buildHall({ year = 2026, look, mates = {}, seat, low = false }) {
  const g = new THREE.Group();
  g.name = '대강당 안 (입학식 세트)';
  const B = Boxes(), wall = '#ecebe6', panel = '#e2e1db', carpet = '#5d4c47', wood = '#e2c08a', brown = '#7a5235'; // 무대 = 밝은 단풍나무 띠마루

  // ---- 객석 바닥 (줄마다 한 칸씩 높아진다), 무대 앞 관악대 자리, 뒤 가로 통로
  B.box(W * 2, 0.2, ROW0 - 0.5, 0, -0.1, (ROW0 - 0.5) / 2, carpet);
  for (let i = 0; i < ROWS; i++) B.box(W * 2, rowY(i), PITCH, 0, rowY(i) / 2, rowZ(i), carpet);
  B.box(W * 2, rowY(CROSS - 1), GAP, 0, rowY(CROSS - 1) / 2, rowZ(CROSS - 1) + PITCH / 2 + GAP / 2, '#6e5f58'); // 가로 통로
  B.box(W * 2, BACK_Y, BACK - rowZ(ROWS - 1) - PITCH / 2, 0, BACK_Y / 2, (rowZ(ROWS - 1) + PITCH / 2 + BACK) / 2, carpet);
  // 가운데 통로 계단 코(밝은 줄)
  for (let i = 0; i < ROWS; i++) B.box(1.6, 0.02, 0.06, 0, rowY(i) + 0.01, rowZ(i) - PITCH / 2 + 0.03, '#c9a24a');

  // ---- 무대: 나무 바닥, 앞판, 넓은 나무 계단(가운데)
  B.box(26, STAGE_Y, STAGE_D, 0, STAGE_Y / 2, -STAGE_D / 2, wood);
  B.box(26, STAGE_Y - 0.06, 0.04, 0, (STAGE_Y - 0.06) / 2, 0.01, '#b9905e');
  for (let s = 0; s < 5; s++) B.box(8, STAGE_Y * (1 - (s + 1) / 6), 0.3, 0, (STAGE_Y * (1 - (s + 1) / 6)) / 2, 0.15 + s * 0.3, wood);
  // 무대 뒷벽: 위는 황갈색, 아래는 흰 벽 / 무대 양옆 벽, 위는 어두운 천장
  B.box(26, 4.3, 0.2, 0, STAGE_Y + 2.15, -STAGE_D, '#efeee9');
  B.box(26, 8.5, 0.2, 0, STAGE_Y + 4.3 + 4.25, -STAGE_D, '#b8a273');
  for (const sx of [-1, 1]) B.box(0.3, CEIL + 1, STAGE_D, sx * 13.15, (CEIL + 1) / 2, -STAGE_D / 2, '#3a3534');
  B.box(26.6, 0.3, STAGE_D, 0, CEIL + 0.85, -STAGE_D / 2, '#1d1b1b');
  B.box(26.6, 1.2, 0.3, 0, 11.6, -0.6, '#1d1b1b'); // 휘장 뒤 검은 막
  // 프로시니엄 옆벽(흰 벽, 검은 스피커와 흰 틀, 에어컨), 위 띠
  for (const sx of [-1, 1]) {
    B.box(W - 13, CEIL, 0.6, sx * (13 + (W - 13) / 2), CEIL / 2, 0, wall);
    B.box(1.5, 2.6, 0.2, sx * 15.4, 8.2, 0.38, '#f6f6f4');
    B.box(1.2, 2.3, 0.2, sx * 15.4, 8.2, 0.42, '#1b1b1c');
    B.box(1.4, 0.7, 0.5, sx * 16.5, 5.6, 0.5, '#f4f4f2');
  }
  B.box(26, CEIL - 11, 0.6, 0, 11 + (CEIL - 11) / 2, 0, '#3e2c22');

  // ---- 객석 방: 옆벽(흰 타공판, 톱니 기둥), 뒤벽, 천장
  for (const sx of [-1, 1]) {
    B.box(0.3, CEIL, BACK, sx * (W + 0.15), CEIL / 2, BACK / 2, panel);
    for (let z = 2.5; z < BACK; z += 3.4) {
      const prism = new THREE.CylinderGeometry(0.55, 0.55, CEIL, 3).rotateY(sx > 0 ? Math.PI : 0).translate(sx * (W - 0.1), CEIL / 2, z);
      B.add(prism, '#d6d5cf');
    }
  }
  B.box(W * 2, CEIL, 0.3, 0, CEIL / 2, BACK + 0.15, panel);
  B.box(W * 2, 0.3, BACK, 0, CEIL + 0.15, BACK / 2, '#f3f2ee');
  // 뒤 출입문 둘 (가운데 통로 끝 양옆), 초록 비상구 표시
  for (const sx of [-1, 1]) {
    B.box(1.8, 2.3, 0.08, sx * 2.2, BACK_Y + 1.15, BACK - 0.02, '#6b4a33');
    B.box(0.5, 0.18, 0.06, sx * 2.2, BACK_Y + 2.55, BACK - 0.05, '#2bb673');
  }

  // ---- 2층 발코니 (지금은 쓰지 않는다): 바닥판, 흰 곡면 앞판, 갈색 손잡이, 빨간 좌석 4줄, 아래 천장
  B.box(W * 2, 0.3, BACK - BAL_Z, 0, BAL_Y, (BAL_Z + BACK) / 2, '#e6e4de');
  const front = new THREE.CylinderGeometry(60, 60, 1.1, 64, 1, true, Math.PI - 0.33, 0.66).translate(0, BAL_Y + 0.7, BAL_Z + 60 - 0.2);
  B.add(front, '#f5f4f0');
  const rail = new THREE.CylinderGeometry(60.05, 60.05, 0.08, 64, 1, true, Math.PI - 0.33, 0.66).translate(0, BAL_Y + 1.29, BAL_Z + 60 - 0.2);
  B.add(rail, brown);
  for (let r = 0; r < 4; r++) B.box(W * 2, 0.45 * (r + 1), 1.0, 0, BAL_Y + 0.15 + 0.225 * (r + 1), BAL_Z + 1.6 + r * 1.0, '#7d6a63');
  B.box(1.6, 0.8, 0.1, -4, BAL_Y + 4.6, BACK - 0.05, '#2a2c30'); B.box(1.6, 0.8, 0.1, 4, BAL_Y + 4.6, BACK - 0.05, '#2a2c30'); // 영사실 창
  g.add(B.mesh(lambert({ vertexColors: true })));

  // ---- 그림이 든 판: 현수막, 위 띠 글씨, 휘장, 옆막, 깃발
  g.add(plane(17, 2.8, bannerTex(year), 0, STAGE_Y + 6.2, -STAGE_D + 0.12));
  g.add(plane(14, 1.1, topBandTex(), 0, 12.25, 0.31));
  const val = plane(26.2, 1.0, pleats('#8a1424', 40, '#c9a24a'), 0, 10.55, -0.2);
  g.add(val);
  const drape = pleats('#d9cdb0', 6);
  for (const sx of [-1, 1]) {
    g.add(plane(1.6, 9.9, drape, sx * 12.2, STAGE_Y + 4.95, -0.7));
    g.add(plane(1.6, 9.9, drape, sx * 11.6, STAGE_Y + 4.95, -6.5));
  }
  const flag = (tex, w, h, x, z) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.1, 8), lambert({ color: '#c9a24a' }));
    pole.position.set(x, STAGE_Y + 1.55, z); g.add(pole);
    const f = plane(w, h, tex, x + (x < 0 ? 0.05 : -0.05), STAGE_Y + 3.0 - h / 2, z + 0.02);
    f.material.side = THREE.DoubleSide; f.rotation.y = x < 0 ? 0.5 : -0.5; f.rotation.z = x < 0 ? 0.08 : -0.08;
    g.add(f);
  };
  flag(taegeukTex(), 1.2, 0.8, -10.4, -6);
  flag(schoolFlagTex(), 0.75, 1.15, 10.4, -6);

  // ---- 무대 소품: 가운데 연단, 사회자 연단, 화분
  const P = Boxes();
  P.box(1.0, 1.15, 0.6, 0, STAGE_Y + 0.575, -2.3, '#8b5a33');
  P.box(1.1, 0.06, 0.7, 0, STAGE_Y + 1.18, -2.32, '#6b4426');
  P.box(0.03, 0.4, 0.03, 0.15, STAGE_Y + 1.38, -2.15, '#222');
  P.box(0.75, 1.1, 0.5, -11, STAGE_Y + 0.55, -3.2, '#8b5a33');
  for (const sx of [-1, 1]) {
    P.add(new THREE.CylinderGeometry(0.32, 0.25, 0.55, 12).translate(sx * 11.8, STAGE_Y + 0.28, -1.0), '#3b3b3e');
    P.add(new THREE.IcosahedronGeometry(0.65, 1).scale(1, 1.3, 1).translate(sx * 11.8, STAGE_Y + 1.25, -1.0), '#3f7a3a');
  }
  // 관악대 보면대
  for (let i = 0; i < 9; i++) P.box(0.5, 0.04, 0.35, -5 + i * 1.25, 1.05, 2.2, '#1d1d20', 0);
  g.add(P.mesh(lambert({ vertexColors: true })));

  // ---- 의자 (인스턴스): 1층 객석, 2층 발코니, 무대 위 교수님 자리(나무 의자)
  const chairs = [], stageChairs = [];
  for (let i = 0; i < ROWS; i++) for (let b = 0; b < 4; b++) for (let k = 0; k < seatsIn(b); k++) chairs.push([seatX(b, k), rowY(i), rowZ(i), 0]);
  for (let r = 0; r < 4; r++) for (let x = -17.6; x <= 17.6; x += SEAT_W) if (Math.abs(x) > 0.8) chairs.push([x, BAL_Y + 0.15 + 0.45 * (r + 1), BAL_Z + 1.6 + r * 1.0, 0]);
  const profs = [];
  for (const sx of [-1, 1]) for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) {
    const x = sx * (3.4 + k * 0.85), z = -6.2 - r * 1.3;
    stageChairs.push([x, STAGE_Y, z, 0]); profs.push([x, STAGE_Y, z, 0]);
  }
  for (let i = 0; i < 9; i++) stageChairs.push([-5 + i * 1.25, 0, 2.9, Math.PI]); // 관악대 의자
  const inst = (geo, list) => {
    const m = new THREE.InstancedMesh(geo, lambert({ vertexColors: true }), list.length), o = new THREE.Object3D();
    list.forEach(([x, y, z, ry], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.frustumCulled = false;
    return m;
  };
  // 극장 의자: 천 방석·등판, 짙은 팔걸이. 등판이 +z 라 앉은 사람은 -z 를 본다
  const chairB = (cloth, frame) => {
    const C = Boxes();
    C.box(0.47, 0.1, 0.44, 0, 0.42, -0.02, cloth); C.box(0.47, 0.62, 0.08, 0, 0.78, 0.22, cloth); C.box(0.47, 0.05, 0.06, 0, 1.1, 0.23, frame);
    for (const x of [-0.25, 0.25]) C.box(0.04, 0.62, 0.42, x, 0.31, 0.02, frame);
    return C.geo();
  };
  g.add(inst(chairB('#c0202a', '#3a3a3e'), chairs));
  g.add(inst(chairB('#7a5235', '#4a3324').rotateY(Math.PI), stageChairs));

  // ---- 앉은 사람 (인스턴스): 새내기 객석(내 자리·동기 자리는 비운다), 가운 입은 교수님, 관악대
  const r = rng(year * 31 + 7), taken = new Set();
  const key = (row, b, k) => `${row}|${b}|${k}`;
  if (seat) {
    taken.add(key(seat.row, seat.b, seat.k)); for (const m of Object.values(mates)) taken.add(key(m.row, m.b, m.k));
    for (let k = seat.k - 1; k <= seat.k + 1; k++) taken.add(key(seat.row - 1, seat.b, k)); // 바로 앞줄 세 자리는 비워 무대가 보이게 (단이 15cm 씩이라 앞사람 머리가 눈높이)
  }
  const people = [];
  for (let i = 0; i < ROWS; i++) for (let b = 0; b < 4; b++) for (let k = 0; k < seatsIn(b); k++) {
    if (taken.has(key(i, b, k)) || r() > (i < 14 ? 0.93 : 0.72)) continue;
    people.push([seatX(b, k), rowY(i), rowZ(i), Math.PI]);
  }
  const NV = low ? 8 : 14, variants = Array.from({ length: NV }, () => ({ ...randomLook(r), skirt: false, bag: null }));
  const byV = variants.map(() => []);
  people.forEach((p) => byV[Math.floor(r() * NV)].push(p));
  variants.forEach((v, i) => { if (byV[i].length) g.add(inst(seatedGeo(v), byV[i])); });
  const gown = (h) => ({ skin: '#e8b98f', hair: h, hairStyle: 0, shirt: '#1d2a56', outer: 2, inner: '#3c4f8f', pants: '#1d2a56', shoe: '#1b1b1b', bag: null });
  const pg = [[], []];
  profs.forEach((p, i) => pg[i % 2].push([p[0], p[1], p[2] + 0.05, 0]));
  g.add(inst(seatedGeo(gown('#2e2420')), pg[0]), inst(seatedGeo(gown('#8d8a86')), pg[1]));
  const band = [];
  for (let i = 0; i < 9; i++) band.push([-5 + i * 1.25, 0, 2.9, Math.PI]);
  g.add(inst(seatedGeo({ skin: '#efc4a0', hair: '#1d1a19', shirt: '#18181b', inner: '#18181b', pants: '#18181b', shoe: '#1b1b1b', outer: 0 }), band));

  // ---- 천장 매입등 (밝기를 바꿀 수 있게 재질 하나)
  const lampMat = (new THREE.MeshBasicMaterial({ color: '#fff4d6', toneMapped: false }));
  const lamps = [];
  for (let x = -16; x <= 16; x += 2.6) for (let z = 1.5; z < BAL_Z; z += 2.6) lamps.push([x, CEIL - 0.02, z]);
  const lm = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 12).rotateX(Math.PI / 2), lampMat, lamps.length), o = new THREE.Object3D();
  lamps.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.updateMatrix(); lm.setMatrixAt(i, o.matrix); });
  lm.frustumCulled = false; g.add(lm);
  // 발코니 아래 천장
  const U = Boxes(); U.box(W * 2, 0.2, BACK - BAL_Z, 0, BAL_Y - 0.1, (BAL_Z + BACK) / 2, '#d9d7d0'); g.add(U.mesh(lambert({ vertexColors: true })));

  // ---- 무대 조명 (공연 때): 천장 앞쪽에서 무대로 내리는 색 빛줄기와 무대 바닥 빛
  const beams = [];
  for (const [x, tx] of [[-7, -3.5], [-2.5, -1], [2.5, 1], [7, 3.5]]) {
    const a = new THREE.Vector3(x, CEIL - 0.3, 3), b = new THREE.Vector3(tx, STAGE_Y, -3), L = a.distanceTo(b);
    const mat = (new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    const m = new THREE.Mesh(new THREE.ConeGeometry(1.5, L, 20, 1, true).translate(0, -L / 2, 0), mat);
    m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize());
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24).rotateX(-Math.PI / 2), (new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })));
    pool.position.set(tx, STAGE_Y + 0.02, -3);
    m.visible = pool.visible = false; m.renderOrder = pool.renderOrder = 3;
    g.add(m, pool); beams.push({ m, pool });
  }

  // ---- 움직이는 사람: 나와 옆자리 동기(앉음), 총장님, 사회자, 신입생 대표, 응원단
  const char = (lk, x, y, z, ry) => { const ch = makeCharacter({ ...lk, shadows: false }); ch.root.position.set(x, y, z); ch.root.rotation.y = ry; g.add(ch.root); return ch; };
  const seated = {};
  const seatAt = (s, lk) => { const ch = char(lk, seatX(s.b, s.k), rowY(s.row) + SIT_DROP, rowZ(s.row), Math.PI); sit(ch); return ch; };
  if (seat) seated.me = seatAt(seat, look);
  for (const [id, m] of Object.entries(mates)) seated[id] = seatAt(m, m.look);
  const suit = { shirt: '#23293b', outer: 2, inner: '#f2f2f0', pants: '#23293b', shoe: '#1b1b1b', hairStyle: 0, bag: null };
  const pres = char({ ...suit, hair: '#6e6a66', skin: '#e8c3a2' }, 0, STAGE_Y, -2.95, 0);
  const mc = char({ ...suit, shirt: '#3b4250', pants: '#3b4250', hair: '#1d1a19' }, -11, STAGE_Y, -3.75, 0.25);
  const rep = char({ shirt: '#1f2a44', outer: 2, inner: '#f2f2f0', pants: '#2d3440', shoe: '#1b1b1b', hair: '#1d1a19', hairStyle: 1, bag: null }, 0, STAGE_Y, -0.9, 0);
  rep.root.visible = false;
  const cheer = [];
  for (let i = 0; i < 8; i++) {
    const row = i < 5 ? 0 : 1, x = row ? -3 + (i - 5) * 3 : -6 + i * 3;
    const ch = char({ shirt: '#1f4fb0', inner: '#ffffff', pants: '#f2f2f0', shoe: '#f2f2f0', hair: i % 3 ? '#1d1a19' : '#3a2a20', hairStyle: i % 4, outer: 0, tee: true, bag: null }, x, STAGE_Y, -1.6 - row * 1.8, 0);
    ch.root.traverse((m) => { if (m.isMesh) m.material = performerMat(m.material); });
    ch.root.visible = false;
    cheer.push({ ch, ph: i * 0.37, x });
  }

  // 공연 조명 켜고 끄기, 매 프레임 몸짓
  let show = false, speak = false, glow0 = 0;
  const lights = (on) => {
    if (on && !show) glow0 = PERF_GLOW.value;
    PERF_GLOW.value = on ? 0.45 : glow0; // 어두운 객석에서 응원단이 조명을 받은 것처럼
    show = on;
    lampMat.color.set(on ? '#2a2723' : '#fff4d6');
    for (const b of beams) b.m.visible = b.pool.visible = on;
    for (const c of cheer) c.ch.root.visible = on;
  };
  const update = (dt, t) => {
    pres.armR.rotation.x = speak ? -0.55 + Math.sin(t * 2.1) * 0.22 : -0.1;
    pres.armL.rotation.x = speak ? -0.35 + Math.sin(t * 1.3 + 1) * 0.12 : -0.1;
    if (rep.root.visible) { rep.armR.rotation.x = -2.95; rep.armR.rotation.z = 0.1; }
    if (show) {
      const beat = t * 2.2, n = Math.floor(beat);
      for (const c of cheer) {
        const ch = c.ch, k = beat + c.ph * 0.1, pat = n % 4;
        ch.root.position.y = STAGE_Y + Math.max(0, Math.sin(k * Math.PI)) * 0.3;
        ch.armL.rotation.x = pat === 0 || pat === 3 ? -2.9 : -0.2; ch.armR.rotation.x = pat === 0 || pat === 2 ? -2.9 : -0.2;
        ch.armL.rotation.z = pat === 1 ? -1.3 : 0; ch.armR.rotation.z = pat === 1 ? 1.3 : 0;
        ch.legL.rotation.x = pat === 1 ? -0.5 : 0; ch.root.rotation.y = Math.sin(beat * 0.5) * 0.3;
      }
      beams.forEach((b, i) => {
        const c = new THREE.Color().setHSL((t * 0.12 + i * 0.23) % 1, 0.85, 0.6);
        b.m.material.color.copy(c); b.pool.material.color.copy(c);
      });
      for (const [id, ch] of Object.entries(seated)) if (id !== 'me') { // 옆자리 동기는 박수
        ch.armL.rotation.x = ch.armR.rotation.x = -1.15; const c = Math.sin(t * 15) * 0.18;
        ch.armL.rotation.z = -0.45 + c; ch.armR.rotation.z = 0.45 - c;
      }
    } else for (const [id, ch] of Object.entries(seated)) if (id !== 'me') sit(ch);
  };
  return { group: g, seated, pres, mc, rep, cheer, lights, update, speaking: (v) => { speak = v; } };
}

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
