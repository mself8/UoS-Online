// 학생회관 서쪽 정문 회랑 (2026-12-07 사용자: "1이 제일 현실이랑 똑같은 거 아니야? 그러면 1로 해줘" — 정문을 자주터 쪽 서쪽 면으로).
// 근거 사진 (자리·출처는 building_overrides 학생회관 _정문, 조사 메모 uos-online-research/photos/sources.md 17절):
//   - 1983 원설계 평면도: 서쪽 면에 축 여섯 = 기둥 다섯 칸. 2021·2026 북서쪽 사진: 북쪽 끝 통유리 계단탑 다음부터 기둥 줄
//   - 정면 사진(uosblog 2026-11, kimsun5670 2026-10, 학교 캠퍼스맵): 두 층 높이 네모 벽돌 기둥, 짙은 회색 천장에 둥근 매입등,
//     천장 앞 가장자리 회색 띠(기둥 사이), 앞에 넓은 돌계단 서너 단. 정문 칸 북쪽에 유리 자동문, 문 위 벽돌에 금색 '학생회관' 글씨와
//     그 밑 짙은 띠, 칸 남쪽은 큰 유리창. 그 앞에서 바깥으로 곧게 내려가는 경사로(양옆 스테인리스 난간)
//   - nana-0u0- 블로그 2025-05: 정문 오른쪽 기둥 앞 붉은 벽돌 바닥에 이루매 조각상 (게임 이루매 모델, mascot.js)
//   - 남서쪽 사진(snoopy2929 2021-03): 회랑 남쪽 끝은 트여 있고 앞은 돌 놓인 화단 (계단 없음)
//   - foryouas 블로그 2026-11: 동쪽 1층 카페 앞 짙은 갈색 나무 데크 테라스, 둥근 탁자와 나무 의자, 가로 나무살 담
//   - 서울시립대신문 2023-03-14: 리모델링 때 1층 카페 테라스, 3층 옥외 나무 데크와 벤치 (옥상 가운데 갈색 면, building_overrides 옥상 box)
// 회랑 위 3층은 building_overrides 의 띄운 조각(lift 2, 짙은 천장), 2층 바깥 계단과 통로는 outstairs.js.
// 틀: u = 서쪽 면 남쪽 끝에서 북쪽으로 (m), w = 면에서 안쪽(동쪽)으로 (m). 바닥 단 높이 = 정문 1층 바닥 (+2cm, 문 단이 묻히게)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight } from './paths.js';
import { makeIrumae } from './mascot.js';

const S0 = [26.55, -59.48], N0 = [28.33, -96.0]; // 서쪽 면 남 → 북 (building_overrides 띄운 조각의 바깥 변)
const LEN = Math.hypot(N0[0] - S0[0], N0[1] - S0[1]);
const T = [(N0[0] - S0[0]) / LEN, (N0[1] - S0[1]) / LEN], E = [-T[1], T[0]]; // 북쪽, 동쪽(안)
const P = (u, w) => [S0[0] + T[0] * u + E[0] * w, S0[1] + T[1] * u + E[1] * w];

export const SC = {
  depth: 5.5, tower: 30.8,                      // 회랑 깊이, 북쪽 계단탑 남쪽 벽 (u)
  piers: [0.65, 6.65, 12.65, 18.65, 24.65], pw: 1.2, // 기둥 가운데 u, 굵기
  door: 22.45,                                  // 정문 가운데 (building_overrides entrances [33.14, -81.64])
  ramp: [19.25, 21.05, 5.6],                    // 경사로 u0, u1, 회랑 앞으로 나간 길이
  tread: 0.34,                                  // 계단 디딤 깊이
  statue: [17.4, -2.0],                         // 이루매 조각상 (정문 칸 남쪽 기둥 앞)
  liftFloors: 2, fh: 3.5,                       // 띄운 층 수, 층 높이 (world.js: (높이 11.4 - 난간 0.9) / 3 층)
};
// 동쪽 카페 테라스: 본동 동쪽 벽 (북 → 남) 을 따라 s, 벽에서 바깥으로 d. 동쪽 문틀(보조 출입구, z -86.8) 단 남쪽 끝 다음부터
const EA = [79.27, -93.37], EB = [77.45, -56.97], EL = Math.hypot(EB[0] - EA[0], EB[1] - EA[1]);
const ET = [(EB[0] - EA[0]) / EL, (EB[1] - EA[1]) / EL], EN = [ET[1], -ET[0]]; // 남쪽, 동쪽(바깥)
const Q = (s, d) => [EA[0] + ET[0] * s + EN[0] * d, EA[1] + ET[1] * s + EN[1] * d];
const TERRACE = { s0: 13.8, s1: 27.0, d: 6.0, h: 0.28 };

const rect = (F, a0, a1, b0, b1) => [F(a0, b0), F(a1, b0), F(a1, b1), F(a0, b1)];
const bbox = (pts) => ({ minx: Math.min(...pts.map((p) => p[0])), maxx: Math.max(...pts.map((p) => p[0])), minz: Math.min(...pts.map((p) => p[1])), maxz: Math.max(...pts.map((p) => p[1])) });

// 나무·관목·소품을 두지 않는 자리 (world.js keepOut)
export const STU_KEEP = [
  rect(P, -0.5, SC.tower, -1.0, SC.depth),                                   // 회랑과 계단
  rect(P, SC.ramp[0] - 0.4, SC.ramp[1] + 0.4, -SC.ramp[2] - 0.5, 0),        // 경사로
  rect(P, SC.statue[0] - 1.4, SC.statue[0] + 1.4, SC.statue[1] - 1.4, SC.statue[1] + 1.4),
  rect(Q, TERRACE.s0 - 0.3, TERRACE.s1 + 0.3, 0, TERRACE.d + 0.6),           // 카페 테라스
];

// 벽돌 (외관 redbrick 색): 0.96m 네모에 벽돌 4장 × 12켜, 켜마다 반 장 엇갈림
let brickTex = null;
export function brickTexture() { // outstairs.js 학생회관 바깥 계단 옆벽도
  if (brickTex) return brickTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b3a395'; g.fillRect(0, 0, 256, 256);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < 12; r++) for (let k = -1; k < 4; k++) {
    const x = k * 64 + (r % 2) * 32, y = r * 256 / 12, l = 0.85 + rnd() * 0.22;
    g.fillStyle = `rgb(${Math.round(140 * l)},${Math.round(68 * l)},${Math.round(52 * l)})`;
    g.fillRect(x + 2, y + 2, 60, 256 / 12 - 3);
  }
  brickTex = new THREE.CanvasTexture(c); brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping; brickTex.colorSpace = THREE.SRGBColorSpace; brickTex.anisotropy = 4;
  return brickTex;
}
// 화강석 판 (0.6m), 판마다 밝기 조금씩
function graniteTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#8d8a84'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const l = 0.93 + rnd() * 0.1;
    g.fillStyle = `rgb(${Math.round(186 * l)},${Math.round(183 * l)},${Math.round(176 * l)})`;
    g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62);
    for (let k = 0; k < 40; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(90,88,84,0.25)' : 'rgba(240,238,232,0.25)'; g.fillRect(i * 64 + 1 + rnd() * 61, j * 64 + 1 + rnd() * 61, 1.5, 1.5); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// 나무 데크 판 (폭 0.14m, 길이 방향 = u)
function woodTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2e241d'; g.fillRect(0, 0, 256, 256);
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 3; k++) {
    const x = k * 128 + rnd() * 64, l = 0.85 + rnd() * 0.25;
    g.fillStyle = `rgb(${Math.round(98 * l)},${Math.round(72 * l)},${Math.round(55 * l)})`;
    g.fillRect(x + 1, r * 16 + 1, 126, 14);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// 금색 글씨 (투명 바탕)
function letters(text, color) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 190px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  g.fillText(text, 512, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ents: 출입구 목록 (정문 1층 바닥 높이)
export function buildStuHall(terrain, ents, opts = {}) {
  const group = new THREE.Group(), colliders = [], surfaces = [], props = []; // props: 작은 둥근 충돌체 {x, z, r, h} (world.js 가 네모로)
  const H = meshHeight(terrain);
  const door = ents.find((e) => e.name === '학생회관' && e.main);
  if (!door) return { group, colliders, surfaces, props };
  const base = door.floor, top = base + 0.02, ceil = base + SC.liftFloors * SC.fh;
  const shadow = (m, cast = true) => { m.castShadow = cast && !!opts.shadows; m.receiveShadow = !!opts.shadows; return m; };

  // 면 틀 상자: u0..u1, w0..w1, y0..y1 (X = 북, Z = 안쪽: 오른손 축)
  const MX = new THREE.Matrix4(), AX = new THREE.Vector3(T[0], 0, T[1]), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(E[0], 0, E[1]);
  const box = (list, u0, u1, w0, w1, y0, y1, F = P, axes = [AX, AZ]) => {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, w1 - w0), [x, z] = F((u0 + u1) / 2, (w0 + w1) / 2);
    MX.makeBasis(axes[0], AY, axes[1]).setPosition(x, (y0 + y1) / 2, z);
    list.push(g.applyMatrix4(MX)); return g;
  };
  // 윗면 (세계 크기 UV: sc m 마다 무늬 한 번)
  const topQuad = (list, u0, u1, w0, w1, y, sc, F = P, ya = y) => {
    const a = F(u0, w0), b = F(u1, w0), c = F(u1, w1), d = F(u0, w1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], ya, a[1], d[0], y, d[1], c[0], y, c[1], a[0], ya, a[1], c[0], y, c[1], b[0], ya, b[1]], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([u0 / sc, w0 / sc, u0 / sc, w1 / sc, u1 / sc, w1 / sc, u0 / sc, w0 / sc, u1 / sc, w1 / sc, u1 / sc, w0 / sc], 2));
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position; for (let k = 0; k < p.count; k += 3) { const x = p.getX(k + 1), yy = p.getY(k + 1), z = p.getZ(k + 1); p.setXYZ(k + 1, p.getX(k + 2), p.getY(k + 2), p.getZ(k + 2)); p.setXYZ(k + 2, x, yy, z); const uv = g.attributes.uv, s1 = uv.getX(k + 1), t1 = uv.getY(k + 1); uv.setXY(k + 1, uv.getX(k + 2), uv.getY(k + 2)); uv.setXY(k + 2, s1, t1); } g.computeVertexNormals(); }
    list.push(g);
  };
  const frameE = { x: S0[0], z: S0[1], tx: T[0], tz: T[1], nx: E[0], nz: E[1] };
  const surf = (u0, u1, w0, w1, y, y1) => surfaces.push({ e: frameE, u0, u1, v0: w0, v1: w1, y, ...(y1 !== undefined && { y1 }), ...bbox(rect(P, u0, u1, w0, w1)) });
  const wallC = (pts, h) => colliders.push({ pts, ...bbox(pts), top: h });
  const ground = (u0, u1, w) => { let g = -Infinity; for (let k = 0; k <= 8; k++) g = Math.max(g, H(...P(u0 + (u1 - u0) * k / 8, w))); return g; };

  const stone = [], tiles = [], bricks = [], dark = [], steel = [], wood = [], woodTop = [];
  // 1) 바닥 단: 계단 띠 뒤부터 안쪽 벽까지 (밑은 땅 아래로)
  const g0 = Math.min(...[0, 0.25, 0.5, 0.75, 1].map((f) => H(...P(SC.tower * f, 0))));
  const n = Math.max(2, Math.round((top - (g0 + 0.02)) / 0.16)), band = (n - 1) * SC.tread;
  box(stone, 0, SC.tower, band, SC.depth, g0 - 0.4, top - 0.01);
  topQuad(tiles, 0, SC.tower, band, SC.depth, top, 2.4);
  surf(0, SC.tower, band, SC.depth, top);
  // 2) 앞 계단: 기둥 사이 칸마다 (정문 칸은 경사로 옆만). 단 높이는 칸 앞 땅에 맞춰 고르게
  const gaps = [];
  for (let i = 0; i < SC.piers.length; i++) gaps.push([SC.piers[i] + SC.pw / 2, i + 1 < SC.piers.length ? SC.piers[i + 1] - SC.pw / 2 : SC.tower]);
  for (let [u0, u1] of gaps) {
    if (u0 < SC.ramp[1] && u1 > SC.ramp[0]) u0 = SC.ramp[1];
    const gb = ground(u0, u1, -0.25) + 0.02, rs = (top - gb) / n;
    for (let k = 0; k < n - 1; k++) {
      const w0 = k * SC.tread, y = gb + rs * (k + 1);
      box(stone, u0, u1, w0, band, gb - 0.4, y - 0.01);
      topQuad(tiles, u0, u1, w0, w0 + SC.tread, y, 2.4);
      surf(u0, u1, w0, w0 + SC.tread, y);
    }
  }
  // 기둥 앞 (기둥이 땅까지 내려오니 계단 띠도 기둥 밑을 채운다) — 기둥 자리는 기둥 상자가 덮는다
  // 3) 기둥: 땅에서 천장까지, 벽돌
  const bt = brickTexture().clone(); bt.needsUpdate = true; bt.repeat.set(SC.pw / 0.96, (ceil - g0 + 0.3) / 0.96);
  for (const uc of SC.piers) {
    const u0 = uc - SC.pw / 2, u1 = uc + SC.pw / 2, gb = ground(u0, u1, -0.05) - 0.3;
    box(bricks, u0, u1, 0, SC.pw, gb, ceil + 0.02);
    wallC(rect(P, u0, u1, 0, SC.pw), ceil);
  }
  // 4) 천장 앞 회색 띠 (기둥 사이), 남쪽 끝 띠
  for (const [u0, u1] of gaps) box(dark, u0, u1, -0.04, 0.3, ceil - 0.42, ceil + 0.01);
  box(dark, -0.04, 0.3, 0, SC.depth, ceil - 0.42, ceil + 0.01);
  // 5) 천장 판: 띄운 조각 밑면(world.js)은 해도 하늘빛도 못 받아 새까맣다. 사진은 밝은 바닥에서 되비친 빛에 짙은 회색으로 보이니 조금 스스로 밝힌다
  { const cg = new THREE.PlaneGeometry(SC.tower, SC.depth); cg.rotateX(Math.PI / 2); const [x, z] = P(SC.tower / 2, SC.depth / 2);
    const m = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: '#4d4c49', emissive: '#3a3936', roughness: 0.9 })); m.rotation.y = Math.atan2(T[0], T[1]) - Math.PI / 2; m.position.set(x, ceil - 0.006, z); m.name = '학생회관 회랑 천장'; group.add(m); }
  // 천장 둥근 매입등: 칸마다 두 줄
  const lampG = [];
  for (const [u0, u1] of gaps) for (let u = u0 + 1.2; u < u1 - 0.6; u += 2.4) for (const w of [1.9, 4.1]) {
    const g = new THREE.CircleGeometry(0.11, 14); g.rotateX(Math.PI / 2); const [x, z] = P(u, w); g.translate(x, ceil - 0.012, z); lampG.push(g);
  }
  // 6) 정문 위: 짙은 띠와 금색 '학생회관' (벽돌 위), 안쪽 벽 면 (w = depth)
  const bandW = 4.4, inW = SC.depth - 0.06;
  box(dark, SC.door - bandW / 2, SC.door + bandW / 2, inW - 0.08, inW, base + 3.0, base + 3.55);
  const lt = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshStandardMaterial({ map: letters('학 생 회 관', '#e0b75a'), transparent: true, roughness: 0.4, metalness: 0.1, emissive: '#b8913f', emissiveMap: null, emissiveIntensity: 0.35, depthWrite: false }));
  { const [x, z] = P(SC.door, inW - 0.03); lt.position.set(x, base + 4.05, z); lt.rotation.y = Math.atan2(-E[0], -E[1]); lt.name = '학생회관 금색 글씨'; group.add(lt); }
  // 7) 경사로: 회랑 앞 가장자리(계단 띠 끝)에서 바깥으로 곧게, 양옆 스테인리스 난간 (위·가운데 두 줄)
  const [r0, r1, rl] = SC.ramp, gr = H(...P((r0 + r1) / 2, -rl)) + 0.03;
  {
    const yAt = (w) => gr + (top - gr) * (w + rl) / (band + rl);
    topQuad(tiles, r0, r1, -rl, band, top, 2.4, P, gr);
    // 옆면 (땅 밑까지)
    const side = []; const q = (a, b, c, d) => side.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (const u of [r0, r1]) { const [ax, az] = P(u, -rl), [bx, bz] = P(u, band); q([ax, gr - 0.4, az], [bx, g0 - 0.4, bz], [bx, top, bz], [ax, gr, az]); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(side, 3)); sg.computeVertexNormals();
    group.add(shadow(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#aaa69e', roughness: 0.85, side: THREE.DoubleSide })), false));
    surf(r0, r1, -rl, band, gr, top);
    for (const u of [r0 + 0.06, r1 - 0.06]) {
      for (const hh of [0.9, 0.45]) {
        const a = P(u, -rl + 0.15), b = P(u, band + 0.3), ya = yAt(-rl + 0.15) + hh, yb = top + hh;
        const v = new THREE.Vector3(b[0] - a[0], yb - ya, b[1] - a[1]), g = new THREE.CylinderGeometry(0.025, 0.025, v.length(), 8);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()));
        g.translate((a[0] + b[0]) / 2, (ya + yb) / 2, (a[1] + b[1]) / 2); steel.push(g);
      }
      for (let w = -rl + 0.15; w <= band + 0.31; w += (band + rl + 0.15) / 5) {
        const g = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8), [x, z] = P(u, w); g.translate(x, yAt(Math.min(w, band)) + 0.45, z); steel.push(g);
      }
      // 난간 충돌 띠 (경사로 옆으로 내려서지 않게: 경사로 위 끝 쪽 절반만, 아래는 땅과 거의 같다)
      const side2 = u < (r0 + r1) / 2 ? -1 : 1;
      wallC(rect(P, u + side2 * 0.0, u + side2 * 0.2, -rl * 0.5, band), top + 1);
    }
  }
  // 8) 이루매 조각상 (게임 이루매, 키 약 2.4m: 사용자 2026-12-07 "학관 앞 이루매는 크기가 더 커야", 서쪽을 본다)
  {
    const M = makeIrumae(), [x, z] = P(SC.statue[0], SC.statue[1]);
    M.root.scale.setScalar(2.1);
    M.root.position.set(x, H(x, z) + 0.02, z);
    M.root.rotation.y = Math.atan2(-E[0], -E[1]);
    M.root.traverse((o) => { if (o.isMesh) shadow(o); });
    M.root.name = '이루매 조각상';
    group.add(M.root);
    props.push({ x, z, r: 0.95, h: 2.5 });
  }
  // 9) 동쪽 카페 테라스: 나무 데크(땅 위 h), 앞 가장자리 한 단, 둥근 탁자 넷과 나무 의자, 남쪽 끝 가로 나무살 담
  {
    const { s0, s1, d, h } = TERRACE, ET3 = new THREE.Vector3(ET[0], 0, ET[1]), EN3 = new THREE.Vector3(EN[0], 0, EN[1]);
    // 축: X = 남(s), Z = 바깥(d) → X × Y = (-ETz, 0, ETx) = 서쪽 이라 Z 를 바깥으로 두면 왼손 축 → X 를 북으로 뒤집어 s 를 음수로 다룬다
    const AXn = ET3.clone().negate(), Qn = (s, dd) => Q(-s, dd);
    let gmax = -Infinity, gmin = Infinity;
    for (let s = s0; s <= s1; s += 1) for (let dd = 0; dd <= d; dd += 1) { const y = H(...Q(s, dd)); gmax = Math.max(gmax, y); gmin = Math.min(gmin, y); }
    const ty = gmax + h, axes = [AXn, EN3];
    box(wood, -s1, -s0, 0.05, d, gmin - 0.3, ty - 0.02, Qn, axes);
    topQuad(woodTop, -s1, -s0, 0.05, d, ty, 2.0, Qn);
    surfaces.push({ poly: rect(Q, s0, s1, 0.05, d), y: ty, ...bbox(rect(Q, s0, s1, 0.05, d)) });
    // 탁자와 의자
    const tableM = new THREE.MeshStandardMaterial({ color: '#2b2c2e', roughness: 0.5, metalness: 0.5 });
    const chairM = new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.7 });
    const tg = [], cg = [];
    for (const [s, dd] of [[s0 + 2.2, 2.2], [s0 + 5.6, 3.6], [s0 + 9.0, 2.2], [s0 + 11.6, 4.0]]) {
      const [x, z] = Q(s, dd);
      const top0 = new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20); top0.translate(x, ty + 0.73, z); tg.push(top0);
      const leg = new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8); leg.translate(x, ty + 0.36, z); tg.push(leg);
      const foot = new THREE.CylinderGeometry(0.25, 0.27, 0.03, 16); foot.translate(x, ty + 0.015, z); tg.push(foot);
      props.push({ x, z, r: 0.5, h: ty + 0.8 - terrain.heightAt(x, z) });
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + 0.4, cx = x + Math.cos(a) * 0.78, cz = z + Math.sin(a) * 0.78, ry = Math.atan2(x - cx, z - cz);
        const parts = [new THREE.BoxGeometry(0.44, 0.04, 0.42).translate(0, 0.45, 0), new THREE.BoxGeometry(0.44, 0.42, 0.04).translate(0, 0.68, -0.2)];
        for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) parts.push(new THREE.BoxGeometry(0.04, 0.45, 0.04).translate(lx, 0.225, lz));
        const ch = mergeGeometries(parts); ch.rotateY(ry); ch.translate(cx, ty, cz); cg.push(ch);
      }
    }
    group.add(shadow(new THREE.Mesh(mergeGeometries(tg), tableM)), shadow(new THREE.Mesh(mergeGeometries(cg), chairM)));
    // 남쪽 끝 가로 나무살 담 (높이 1.6m)
    for (let y = 0.1; y < 1.6; y += 0.16) box(wood, -(s1 + 0.12), -s1, 0.1, d, ty + y, ty + y + 0.11, Qn, axes);
    for (const dd of [0.15, d / 2, d - 0.1]) box(wood, -(s1 + 0.2), -(s1 + 0.02), dd - 0.05, dd + 0.05, ty, ty + 1.65, Qn, axes);
    wallC(rect(Q, s1, s1 + 0.2, 0.05, d), ty + 1.6);
  }
  // 10) 옥상 가운데 갈색 면 = 3층 옥외 나무 데크 (building_overrides 옥상 box 위에 판자 무늬와 벤치)
  {
    const roofTop = base + 11.4 + 0.12 + 0.012; // 옥상 box(0.12) 윗면 바로 위
    const rt = (x0, x1, z0, z1) => { // 축 맞춘 네모 (x 동, z 남)
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([x0, roofTop, z0, x0, roofTop, z1, x1, roofTop, z1, x0, roofTop, z0, x1, roofTop, z1, x1, roofTop, z0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([z0 / 2, x0 / 2, z1 / 2, x0 / 2, z1 / 2, x1 / 2, z0 / 2, x0 / 2, z1 / 2, x1 / 2, z0 / 2, x1 / 2], 2));
      g.computeVertexNormals(); woodTop.push(g);
    };
    rt(42.0, 50.0, -88.0, -60.8); rt(35.6, 42.0, -67.2, -60.8);
    const benchG = [];
    for (const z of [-84.5, -79.0, -73.5]) { const b = new THREE.BoxGeometry(0.5, 0.45, 2.2); b.translate(48.9, roofTop + 0.225, z); benchG.push(b); }
    for (const x of [38.0, 40.6]) { const b = new THREE.BoxGeometry(1.8, 0.45, 0.5); b.translate(x, roofTop + 0.225, -61.6); benchG.push(b); }
    for (const b of benchG) wood.push(b);
  }

  const add = (list, mat, name, cast = true) => { if (!list.length) return; const m = shadow(new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat), cast); m.name = name; group.add(m); };
  add(stone, new THREE.MeshStandardMaterial({ color: '#aaa69e', roughness: 0.85 }), '학생회관 회랑 단');
  add(tiles, new THREE.MeshStandardMaterial({ map: graniteTexture(), roughness: 0.8 }), '학생회관 회랑 바닥', false);
  add(bricks, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.85 }), '학생회관 회랑 기둥');
  add(dark, new THREE.MeshStandardMaterial({ color: '#56585b', roughness: 0.6, metalness: 0.2 }), '학생회관 회랑 띠');
  add(steel, new THREE.MeshStandardMaterial({ color: '#d4d7d9', roughness: 0.3, metalness: 0.35 }), '학생회관 경사로 난간');
  const wt = woodTexture();
  add(wood, new THREE.MeshStandardMaterial({ color: '#5e4636', roughness: 0.8 }), '학생회관 나무 데크 틀');
  add(woodTop, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.75 }), '학생회관 나무 데크', false);
  if (lampG.length) { const m = new THREE.Mesh(mergeGeometries(lampG), new THREE.MeshBasicMaterial({ color: '#fff6e0', toneMapped: false })); m.name = '학생회관 회랑 매입등'; group.add(m); }
  return { group, colliders, surfaces, props };
}
