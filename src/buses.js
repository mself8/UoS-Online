// 시립대학교 버스 차고지(전농관 서쪽)에 선 버스 두 대.
// 근거: V-World 항공사진 (2026-12-04 확인) — 동서로 긴 마당 가운데 흰 대형 버스(약 12m, x -358.5 ~ -346.5, z 2.9 ~ 5)와
// 그 남쪽 흰 중형 버스(약 6.5m, x -354.4 ~ -348, z 6.5 ~ 8.5). 둘 다 동서로 서 있다. 마당 모양은 lots.js '버스 차고지'.
// 색은 지붕이 흰 것만 사진에서 보이므로 흰 몸통에 짙은 창 띠, 옆 줄무늬는 눈으로 고른 회청색.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const DEPOT_BUSES = [
  { x: -352.5, z: 3.95, head: 1, L: 11.5, W: 2.49, H: 3.3, R: 0.5, axles: [3.4, -2.6] }, // 대형 (앞 동쪽)
  { x: -351.2, z: 7.5, head: 1, L: 6.99, W: 2.03, H: 2.75, R: 0.4, axles: [2.0, -1.6] }, // 중형 (앞 동쪽)
  // 회기역 남쪽 콘크리트 마당 (lots.js '회기역 남쪽 마당'): V-World z19 항공사진에 동서로 선 대형 버스 둘, 짐칸 트럭 둘.
  // 흰 몸에 동쪽 끝 지붕이 파란 버스 (x -54.4 ~ -42.5), 지붕 양 끝이 빨간 흰 버스 (x -56.3 ~ -43.8),
  // 흰 짐칸 트럭 (x -32.2 ~ -23.7, 좁은 운전석이 동쪽), 회청색 짐칸에 흰 운전석 트럭 (x -53.6 ~ -45.1). 색은 눈으로 고름
  { x: -48.5, z: -735.4, head: 1, L: 11.9, W: 2.49, H: 3.3, R: 0.5, axles: [3.5, -2.7], pal: { caps: ['#2e5fa8', null] } },
  { x: -50.0, z: -720.9, head: -1, L: 12.0, W: 2.49, H: 3.4, R: 0.5, axles: [3.5, -2.7], pal: { caps: ['#bf3a2f', '#bf3a2f'], stripe: '#bf3a2f' } },
  { kind: 'truck', x: -27.95, z: -734.9, head: 1, L: 8.5, W: 2.49, H: 3.3, cabL: 2.1, R: 0.5, axles: [2.7, -2.5], pal: { box: '#efefea', cab: '#e8e7e2' } },
  { kind: 'truck', x: -49.35, z: -700.3, head: 1, L: 8.5, W: 2.49, H: 3.2, cabL: 2.1, R: 0.5, axles: [2.7, -2.5], pal: { box: '#6e7d88', cab: '#ebeae5' } },
];

function box(list, w, h, d, x, y, z, col) {
  let g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.deleteAttribute('uv');
  g.translate(x, y, z);
  const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  list.push(g);
}
function wheel(list, R, w, x, y, z) {
  let g = new THREE.CylinderGeometry(R, R, w, 16).toNonIndexed();
  g.deleteAttribute('uv');
  g.rotateZ(Math.PI / 2); g.translate(x, y, z);
  const n = g.attributes.position.count, a = new Float32Array(n * 3).fill(0.07);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  list.push(g);
}

// 앞이 +z 인 버스 한 대 (바닥 y = 0). pal: 몸통, 지붕, 치마, 줄무늬 색 (없으면 차고지의 흰 버스)
function busGeometry(S, pal = {}) {
  const { L, W, H, R } = S, h = L / 2, hw = W / 2, clr = R * 0.7, out = [];
  const WHITE = pal.body || '#f1f1ec', GLASS = '#46535e', STRIPE = pal.stripe || '#5f7385', DARK = '#2a2c2f';
  box(out, W, H - clr - 0.1, L - 0.1, 0, clr + (H - clr - 0.1) / 2, 0, WHITE); // 몸통
  box(out, W - 0.16, 0.1, L - 0.4, 0, H - 0.05, 0, pal.roof || '#e4e4de'); // 지붕 덮개
  box(out, W + 0.02, 0.5, L - 0.3, 0, clr + 0.25, 0, pal.skirt || '#d9d9d3'); // 아래 치마
  const winLo = H * 0.42, winHi = H - 0.32;
  for (const s of [-1, 1]) {
    box(out, 0.02, winHi - winLo, L - 2.1, s * (hw + 0.005), (winLo + winHi) / 2, -0.55, GLASS); // 옆 창 띠
    box(out, 0.02, 0.14, L - 0.8, s * (hw + 0.006), winLo - 0.25, 0, STRIPE); // 옆 줄무늬
    const z0 = -h + 0.5, z1 = h - 1.6, n = Math.max(2, Math.round((z1 - z0) / 1.35));
    for (let i = 1; i < n; i++) box(out, 0.03, winHi - winLo, 0.12, s * (hw + 0.008), (winLo + winHi) / 2, z0 + (z1 - z0) * i / n, WHITE); // 창 기둥
  }
  if (L > 9) box(out, W * 0.55, 0.22, 2.2, 0, H + 0.11, -h * 0.3, '#dcdcd6'); // 지붕 냉방기
  if (pal.caps) pal.caps.forEach((c, i) => { if (c) box(out, W - 0.1, 0.06, 1.3, 0, H + 0.02, (i ? -1 : 1) * (h - 0.7), c); }); // 지붕 끝 색 (앞, 뒤)
  // 앞 유리, 운전석 옆 창, 앞문(오른쪽 = -x), 뒤 창
  box(out, W - 0.2, H - 1.25, 0.02, 0, 1.0 + (H - 1.25) / 2, h - 0.04, GLASS);
  box(out, 0.02, winHi - winLo + 0.3, 0.8, hw + 0.005, (winLo - 0.3 + winHi) / 2, h - 0.6, GLASS);
  box(out, 0.02, H - clr - 0.55, 0.95, -hw - 0.006, clr + 0.25 + (H - clr - 0.55) / 2, h - 1.15, DARK);
  box(out, W - 0.5, H * 0.3, 0.02, 0, H - 0.35 - H * 0.15, -h + 0.04, GLASS);
  // 등, 범퍼, 번호판
  for (const s of [-1, 1]) {
    box(out, 0.32, 0.16, 0.03, s * (hw - 0.3), 0.95, h + 0.0, '#f4f1dc');
    box(out, 0.22, 0.32, 0.03, s * (hw - 0.22), 1.05, -h - 0.0, '#9c2a26');
  }
  box(out, W - 0.05, 0.28, 0.12, 0, clr + 0.1, h - 0.02, '#3b3d40');
  box(out, W - 0.05, 0.28, 0.12, 0, clr + 0.1, -h + 0.02, '#3b3d40');
  box(out, 0.52, 0.15, 0.02, 0, 0.62, h + 0.03, '#f4f4f0');
  for (const az of S.axles) for (const s of [-1, 1]) wheel(out, R, 0.32, s * (hw - 0.2), R, az);
  return mergeGeometries(out);
}

// 짐칸 트럭 (앞이 +z, 바닥 y = 0): 앞 운전석(cabL) + 뒤 네모 짐칸. pal: cab, box 색
function truckGeometry(S, pal = {}) {
  const { L, W, H, R, cabL } = S, h = L / 2, hw = W / 2, clr = R * 0.8, out = [];
  const CAB = pal.cab || '#ecebe6', BOX = pal.box || '#efefea', GLASS = '#3f4b55', DARK = '#26282b';
  const cabH = Math.min(2.6, H - 0.3), boxL = L - cabL - 0.25;
  box(out, W * 0.9, 0.35, L - 0.4, 0, clr + 0.18, -0.1, DARK); // 바닥 틀
  box(out, W, cabH - clr, cabL, 0, clr + (cabH - clr) / 2, h - cabL / 2, CAB); // 운전석
  box(out, W - 0.2, (cabH - clr) * 0.38, 0.02, 0, clr + (cabH - clr) * 0.72, h + 0.005, GLASS); // 앞 유리
  for (const sg of [-1, 1]) box(out, 0.02, (cabH - clr) * 0.32, cabL * 0.55, sg * (hw + 0.005), clr + (cabH - clr) * 0.72, h - cabL * 0.35, GLASS); // 옆 창
  box(out, W, H - clr - 0.35, boxL, 0, clr + 0.35 + (H - clr - 0.35) / 2, -h + boxL / 2, BOX); // 짐칸
  for (const sg of [-1, 1]) box(out, 0.32, 0.16, 0.03, sg * (hw - 0.3), clr + 0.45, h + 0.01, '#f4f1dc');
  box(out, W - 0.05, 0.25, 0.12, 0, clr + 0.1, h - 0.02, '#3b3d40');
  for (const az of S.axles) for (const sg of [-1, 1]) wheel(out, R, 0.32, sg * (hw - 0.2), R, az);
  return mergeGeometries(out);
}

// 시내 간선버스 (파랑): 달리는 차(traffic.js)가 가운데 버스전용차로로 몬다. 앞이 +x (차 모델과 같게).
// 근거: 항공사진 망우로 (-240,-596)·왕산로 (-977,32) 가운데 차로의 파란 버스 (지붕 앞쪽 파랑, 뒤쪽 흰 냉방기). 색은 눈으로 고름
export const CITY_BUS = { L: 11.0, W: 2.49, H: 3.2, R: 0.5, axles: [3.3, -2.5] };
export function cityBusMesh(count, opts = {}) {
  const g = busGeometry(CITY_BUS, { body: '#2f6cc9', roof: '#3a76d2', skirt: '#e9ecef', stripe: '#f2f4f6' });
  g.rotateY(Math.PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05 }), count);
  m.castShadow = !!opts.shadows; m.name = '시내버스';
  return m;
}

export function buildDepotBuses(terrain, opts = {}) {
  const group = new THREE.Group(), colliders = [];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  for (const S of DEPOT_BUSES) {
    const yaw = S.head > 0 ? Math.PI / 2 : -Math.PI / 2; // 앞(+z)을 동쪽(+x)으로
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    let y = -Infinity; // 바퀴 자리 가운데 가장 높은 땅 + 포장 두께
    for (const az of S.axles) for (const s of [-1, 1]) { const x = S.x + fx * az + fz * s * S.W / 2, z = S.z + fz * az - fx * s * S.W / 2; y = Math.max(y, terrain.heightAt(x, z)); }
    const m = new THREE.Mesh(S.kind === 'truck' ? truckGeometry(S, S.pal) : busGeometry(S, S.pal), mat);
    m.position.set(S.x, y + 0.05, S.z); m.rotation.y = yaw;
    m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; m.name = S.kind === 'truck' ? '트럭' : '버스';
    group.add(m);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [S.x + fx * a * S.L / 2 + fz * b * S.W / 2, S.z + fz * a * S.L / 2 - fx * b * S.W / 2]);
    colliders.push({ pts: c, minx: Math.min(...c.map((p) => p[0])), maxx: Math.max(...c.map((p) => p[0])), minz: Math.min(...c.map((p) => p[1])), maxz: Math.max(...c.map((p) => p[1])), top: y + S.H });
  }
  return { group, colliders };
}
