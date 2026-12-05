// 미래관 동쪽 선큰 마당 (지하층 앞 낮은 마당)과 그리로 내려가는 남동 계단.
// 근거: 국토지리정보원 1:5000 수치지형도 37705063
//   옹벽 F004 …000798 (콘크리트, 높이 3.0m, 상단선) (-196.8,-152.9)(-197.5,-162.3)(-198.0,-169.3): 미래관 동쪽 면이 4m 들어간 자리(z -169 ~ -153) 앞을 곧게 따라간다
//   계단 C039 …000153 (폭 3.9m) x -200.2 ~ -196.3, z -145.4 ~ -152.9: 앞 광장 남동 모서리에서 북쪽으로 그 띠까지. 옹벽은 계단 북쪽 끝에서 시작한다
//   35m 등고선이 옹벽 위(동쪽 차도와 인도 높이)를 따라간다
//   캠퍼스맵 33번 사진 3 (2016, 남동쪽에서): 동쪽 면 앞 인도 가를 따라 사람 허리 높이 쇠 난간(세로 살)이 서 있고 그 너머로 건물 아래층이 내려간다
//   캠퍼스맵 33번 층 안내: 지하 1층(강의실, 학생 라운지), 지하 2층(강의실, 학생회실)
// 그래서 띠는 인도보다 3m 낮은 마당이고 계단은 광장에서 북쪽으로 내려간다. 전에는 계단이 북쪽으로 올라가 둔덕 위로 이어졌다.
// 마당 바닥 쪽 건물 면의 유리문과 창은 사진이 없어 짐작 (계단이 닿는 곳이니 문이 있어야 한다).
// 5m 지형 격자로는 곧은 옹벽을 깎을 수 없어 garage.js 경사로처럼 마당 안은 지형을 그리지 않고(셰이더 구멍) 높이는 마당 바닥, 계단 단으로 바꾼다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight } from './paths.js';

// o: 계단 위 끝 가운데, t: 북쪽(계단이 내려가는 쪽). u = t 방향, v = 동쪽.
// stair: 계단 길이, len: 북쪽 끝(북동 1층 별동 남쪽 면), v0/v1: 서쪽(계단 서쪽 가)·동쪽(옹벽 선), face: 건물 동쪽 면(u 7.7 → 23.4), corner: 건물 남쪽 면 u
export const WELLS = [
  { name: '미래관 동쪽 선큰 마당', building: '미래관', o: [-198.25, -145.55], t: [-0.0762, -0.9971], stair: 7.2, len: 23.4,
    v0: -1.95, v1: 2.0, face: [-1.37, -1.26], corner: 7.68, depth: 3.0, door: 10.4, windows: [12.6, 22.6] },
];
const RISE = 0.155, RAIL = 1.05, COPE = 0.3;

function frame(W) {
  const L = Math.hypot(...W.t), tx = W.t[0] / L, tz = W.t[1] / L, nx = -tz, nz = tx; // n: 동쪽
  const P = (u, v) => [W.o[0] + tx * u + nx * v, W.o[1] + tz * u + nz * v];
  const local = (x, z) => { const dx = x - W.o[0], dz = z - W.o[1]; return [dx * tx + dz * tz, dx * nx + dz * nz]; };
  const rect = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  const faceV = (u) => W.face[0] + (W.face[1] - W.face[0]) * Math.min(1, Math.max(0, (u - W.corner) / (W.len - W.corner)));
  return { ...W, tx, tz, nx, nz, P, local, rect, faceV, hole: rect(0, W.len, W.v0, W.v1) };
}
const inRect = (F, x, z) => { const [u, v] = F.local(x, z); return u > 0 && u < F.len && v > F.v0 && v < F.v1; };

// 지형 메시 전에 (미래관 앞 광장 고르기 뒤): 바닥 높이, 마당 옆 격자점, 벽을 마당 바닥까지 내릴 건물
export function planWells(data, terrain) {
  const wells = [];
  for (const W of WELLS) {
    const F = frame(W);
    // 옹벽 위 인도 높이 (옹벽 바깥 1.6m), 계단 위 광장 높이
    let rim = 0, n = 0;
    for (let u = W.stair + 1; u <= W.len - 1; u += 1) { rim += terrain.heightAt(...F.P(u, W.v1 + 1.6)); n++; }
    rim /= n;
    F.floor = rim - W.depth;
    // 구멍 안 격자점은 바깥 인도 높이로: 미래관 앞 광장 고르기가 그 점들을 광장 높이(2m 넘게 위)로 올려 옹벽 위 인도가 건물 쪽으로 기울었다.
    // 수치지형도 35m 등고선이 옹벽 위를 따라오다 z -150 에서 계단을 가로질러 건물 모서리로 돌아간다: 계단 위쪽 광장 모서리도 인도 높이쯤.
    // 계단 위 끝 바로 남쪽 점(top)은 그 동쪽 점(차도 모서리)과 같게: 계단 위 끝이 가로로 기울지 않게
    const { nx: NX, nz: NZ, step, x0, z0, h } = terrain, writes = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = x0 + i * step, z = z0 + j * step, [u, v] = F.local(x, z);
      if (u > 0 && u < W.len && v > W.v0 && v < W.v1) writes.push([j * NX + i, terrain.heightAt(...F.P(u, W.v1 + 1.6))]);
      else if (u > -step && u <= 0 && v > W.v0 && v < W.v1) writes.push([j * NX + i, h[j * NX + i + 1]]);
    }
    for (const [k, y] of writes) h[k] = y;
    // 마당에 닿는 건물 조각은 벽을 마당 바닥 밑까지 (world.js 건물 아래 끝)
    for (const b of data.buildings) {
      if (!b.campus || b.name !== W.building) continue;
      if (b.pts.some(([x, z]) => { const [u, v] = F.local(x, z); return u > W.corner - 1 && u < W.len + 1 && v > W.v0 - 1.5 && v < W.v1 + 1; })) b.sink = Math.min(b.sink ?? Infinity, F.floor);
    }
    wells.push(F);
  }
  return {
    wells,
    keep: wells.map((F) => F.rect(-0.6, F.len + 0.3, F.v0 - 0.6, F.v1 + 0.6)), // 나무, 잔디 소품, 틈 메우기가 들어가지 않을 자리
    holes: wells.map((F) => F.hole), // 길 그림을 빼는 볼록 다각형
  };
}

// 지형 메시를 만든 뒤: 구멍 안 높이는 계단 단, 마당 바닥
export function wellHeights(WP, terrain) {
  if (!WP?.wells.length) return;
  const MH = meshHeight(terrain), base = terrain.heightAt.bind(terrain);
  for (const F of WP.wells) {
    F.MH = MH;
    F.top = MH(...F.P(0, (F.v0 + F.v1) / 2)); // 계단 위 끝 광장 (그려진 지형 높이)
    F.steps = Math.max(2, Math.round((F.top - F.floor) / RISE));
    F.rise = (F.top - F.floor) / F.steps;
    F.tread = F.stair / F.steps;
    F.yAt = (u) => (u >= F.stair ? F.floor : Math.max(F.floor, F.top - F.rise * Math.max(1, Math.ceil(u / F.tread - 1e-6))));
  }
  terrain.heightAt = (x, z) => {
    for (const F of WP.wells) {
      const [u, v] = F.local(x, z);
      if (u > 0 && u < F.len && v > F.v0 && v < F.v1) return F.yAt(u);
    }
    return base(x, z);
  };
}
export function wellHoles(WP) {
  return (WP ? WP.wells : []).map((F) => ({ o: F.o, t: [F.tx, F.tz], r: [0, F.len, F.v0, F.v1] }));
}
export function wellHoleAt(WP) {
  if (!WP) return () => false;
  return (x, z) => WP.wells.some((F) => inRect(F, x, z));
}

// ---------------------------------------------------------------- 짓기
export function buildWells(WP, opts = {}) {
  const group = new THREE.Group(), colliders = [];
  if (!WP?.wells.length) return { group, colliders };
  const lists = { wall: [], cope: [], floor: [], step: [], metal: [], glass: [], frame: [] };
  // 틀 좌표 상자: u0..u1, v0..v1, y0..y1
  const box = (F, list, u0, u1, v0, v1, y0, y1) => {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(F.tx, 0, F.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(F.nx, 0, F.nz)));
    const [cx, cz] = F.P((u0 + u1) / 2, (v0 + v1) / 2);
    g.translate(cx, (y0 + y1) / 2, cz);
    list.push(g);
  };
  const strip = (F, u0, u1, v0, v1, top) => { const c = F.rect(u0, u1, v0, v1); colliders.push({ pts: c, minx: Math.min(...c.map((p) => p[0])), maxx: Math.max(...c.map((p) => p[0])), minz: Math.min(...c.map((p) => p[1])), maxz: Math.max(...c.map((p) => p[1])), top }); };
  for (const F of WP.wells) {
    const MH = F.MH, low = F.floor - 0.3;
    // 마당 바닥 (밝은 콘크리트 블록), 계단 단 (화강석)
    box(F, lists.floor, F.stair - F.tread - 0.02, F.len + 0.2, F.v0, F.v1, low, F.floor + 0.02); // 계단 마지막 단(바닥 높이)부터, 건물 밑까지
    for (let k = 1; k < F.steps; k++) box(F, lists.step, (k - 1) * F.tread, k * F.tread + 0.02, F.v0, F.v1, low, F.top - F.rise * k);
    // 계단 위 끝 화강석 턱 (광장 지형, 포장 가장자리를 덮는다): 0.5m 토막마다 바로 앞 광장 높이 + 6cm
    for (let v = F.v0; v < F.v1 - 1e-6; v += 0.5) {
      const ve = Math.min(F.v1, v + 0.5);
      let y = -Infinity; for (const vv of [v, (v + ve) / 2, ve]) for (const u of [-COPE - 0.05, -0.15, -0.01]) y = Math.max(y, MH(...F.P(u, vv)));
      box(F, lists.cope, -COPE, 0.0, v - 0.01, ve + 0.01, low, y + 0.06);
    }
    // 옹벽 (동쪽 v1 바깥 0.3m, 남쪽 끝부터 북쪽 끝까지), 계단 서쪽 벽 (건물 남쪽 면까지). 1m 토막마다 바깥 그려진 땅 높이 + 갓돌
    const rail = [];
    const side = (v0, v1, vOut, u0, u1) => {
      for (let u = u0; u < u1 - 1e-6; u += 1) {
        const ue = Math.min(u1, u + 1), um = (u + ue) / 2;
        // 바깥 그려진 땅 (벽 위 띠 전체와 그 바깥): 갓돌이 어디서도 땅이나 인도 포장(+9cm 까지) 밑에 묻히지 않게
        const sgn = Math.sign(vOut - (v0 + v1) / 2), edge = sgn > 0 ? v0 : v1;
        let out = -Infinity;
        for (const uu of [u, um, ue]) for (const dv of [0.01, 0.15, 0.32, Math.abs(vOut - edge)]) out = Math.max(out, MH(...F.P(uu, edge + sgn * dv)));
        box(F, lists.wall, u, ue + 0.01, v0, v1, low, out + 0.03);
        box(F, lists.cope, u, ue + 0.01, v0 - 0.03, v1 + 0.03, out + 0.03, out + 0.12);
        if (out - F.yAt(Math.min(um, F.len - 0.01)) > 0.45) rail.push({ u, ue, v: edge + sgn * 0.15, y: out + 0.12 }); // 난간은 마당 쪽 가에서 15cm
      }
    };
    side(F.v1, F.v1 + COPE, F.v1 + COPE + 0.4, -COPE, F.len);
    // 계단 서쪽은 1m 두께 덩어리 (사진: 광장 모서리의 흰 덩어리). 옆 격자점을 인도 높이로 내려 건물 모서리 앞 지형이 꺼진 세모도 덮는다
    side(F.v0 - 1.0, F.v0, F.v0 - 1.4, -COPE, F.corner);
    // 쇠 난간 (사진: 가는 세로 살, 위 손잡이, 1.5m 마다 기둥)
    for (const R of rail) {
      box(F, lists.metal, R.u, R.ue + 0.01, R.v - 0.03, R.v + 0.03, R.y + RAIL - 0.05, R.y + RAIL);
      box(F, lists.metal, R.u, R.ue + 0.01, R.v - 0.015, R.v + 0.015, R.y + 0.08, R.y + 0.11);
      for (let k = 0; k < 8; k++) { const u = R.u + (k + 0.5) * (R.ue - R.u) / 8; box(F, lists.metal, u - 0.008, u + 0.008, R.v - 0.008, R.v + 0.008, R.y, R.y + RAIL - 0.04); }
      box(F, lists.metal, R.u - 0.025, R.u + 0.025, R.v - 0.025, R.v + 0.025, R.y - 0.05, R.y + RAIL);
    }
    // 걸어서 떨어지지 않게: 옹벽, 계단 옆 벽 위 충돌 띠 (마당 안에서도 벽이다)
    strip(F, -COPE, F.len, F.v1 - 0.05, F.v1 + COPE, F.floor + F.depth + RAIL + 0.3);
    strip(F, -COPE, F.corner, F.v0 - 1.0, F.v0 + 0.05, F.top + RAIL + 0.3);
    // 마당 쪽 건물 면: 유리 두짝문 (계단 발치 앞), 그 북쪽 띠창 (짐작)
    const fy = F.floor + 0.02, dv = (u) => F.faceV(u) + 0.04;
    { const u0 = F.door - 1.0, u1 = F.door + 1.0;
      box(F, lists.frame, u0 - 0.08, u1 + 0.08, dv(F.door) - 0.03, dv(F.door) + 0.05, fy, fy + 2.48);
      box(F, lists.glass, u0, u1, dv(F.door) + 0.05, dv(F.door) + 0.07, fy, fy + 2.4);
      box(F, lists.frame, F.door - 0.03, F.door + 0.03, dv(F.door) + 0.05, dv(F.door) + 0.09, fy, fy + 2.4);
      box(F, lists.metal, F.door - 0.2, F.door - 0.17, dv(F.door) + 0.08, dv(F.door) + 0.12, fy + 0.8, fy + 1.4);
      box(F, lists.metal, F.door + 0.17, F.door + 0.2, dv(F.door) + 0.08, dv(F.door) + 0.12, fy + 0.8, fy + 1.4); }
    { const [u0, u1] = F.windows, um = (u0 + u1) / 2;
      box(F, lists.frame, u0 - 0.08, u1 + 0.08, dv(um) - 0.03, dv(um) + 0.05, fy + 0.72, fy + 2.68);
      box(F, lists.glass, u0, u1, dv(um) + 0.05, dv(um) + 0.07, fy + 0.8, fy + 2.6);
      for (let u = u0; u <= u1 + 1e-6; u += (u1 - u0) / 7) box(F, lists.frame, u - 0.035, u + 0.035, dv(um) + 0.05, dv(um) + 0.1, fy + 0.8, fy + 2.6); }
  }
  const mats = {
    wall: new THREE.MeshStandardMaterial({ color: '#b7b3ab', roughness: 0.92 }),
    cope: new THREE.MeshStandardMaterial({ color: '#cbc7bf', roughness: 0.85 }),
    floor: new THREE.MeshStandardMaterial({ color: '#c4bfb4', roughness: 0.9 }),
    step: new THREE.MeshStandardMaterial({ color: '#bdb9b1', roughness: 0.8 }),
    metal: new THREE.MeshStandardMaterial({ color: '#8f959b', roughness: 0.4, metalness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: '#28414c', roughness: 0.12, metalness: 0.5 }),
    frame: new THREE.MeshStandardMaterial({ color: '#555b61', roughness: 0.5, metalness: 0.4 }),
  };
  for (const [k, list] of Object.entries(lists)) {
    if (!list.length) continue;
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => g.toNonIndexed())), mats[k]);
    m.castShadow = k !== 'glass' && k !== 'floor'; m.receiveShadow = true;
    if (k === 'wall') m.userData.noGroundCheck = true; // 벽 윗면은 갓돌 속에 묻힌다 (바닥 겹침 검사가 보이는 면만 보게)
    group.add(m);
  }
  return { group, colliders };
}
