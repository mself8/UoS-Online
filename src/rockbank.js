// 돌 비탈: 길가에 큰 자연석을 두세 켜 쌓은 낮은 옹벽.
// 자동화온실 앞 (캠퍼스맵 26번 사진 2: 순환로를 동쪽으로 보면 오른쪽(남쪽) 길 가장자리에서 온실 콘크리트 받침 밑까지
// 둥근 밝은 화강석 큰 돌을 쌓았고 돌 사이에 작은 관목). 자리: 수치지형도 옹벽 F004 (높이 1.0m, x 75..126 길 남쪽 가)와
// V-World 항공사진의 어두운 돌 띠 (길 남쪽 가 z 48.5 쯤에서 온실 벽까지, 동쪽 끝 x 126 은 온실 마당 진입로).
// 지형 5m 격자로는 단이 뭉개져 길과 온실 바닥 높이가 같아서, 길 가에서 온실 벽 쪽으로 높아지는 흙 둔덕 위에 돌을 얹는다.
// 띠는 조각마다 [x, 벽 쪽 z] 두 점으로 정하고, 길 쪽 가장자리는 실행 때 길 자료(정보기술관 남쪽 차도, world.js 가 수치지형도
// 차도 경계 가운데로 옮긴 선)의 남쪽 가 + 경계석에서 잰다.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/BufferGeometryUtils.js';
import { rockGeo } from './pond.js';

export const ROCKBANKS = [
  // ledge: 서쪽 유리 온실 동쪽 끝 앞 평평한 흙 턱 (위키미디어 '서울시립대학교 온실.jpg'(2011)와 캠퍼스맵 26번 사진 1: 돌 비탈 위,
  //   온실 벽 앞에 노란 물탱크 GH_TANK 가 선 맨땅 턱이 있고 돌은 그 앞에서 길로 내려간다). 턱 안 돌·관목은 감춘다. 깊이는 사진 어림
  { name: '자동화온실 앞 돌 비탈', h: 1.0, near: [100, 46],
    ledge: { pts: [[90.8, 49.6], [94.6, 49.6], [94.6, 52.06], [90.8, 51.95]], base: [[90.3, 47.2], [95.1, 47.2], [95.1, 52.06], [90.3, 51.95]], top: 0.9 }, pieces: [
    [[74.0, 51.37], [94.6, 52.0]],    // 서쪽 유리 온실 북쪽 벽
    [[94.6, 52.3], [101.4, 52.5]],    // 사이 콘크리트 동
    [[101.4, 50.05], [126.0, 50.88]], // 자동화온실 북쪽 벽
  ] },
  // 자작마루 서쪽 진입로 양옆 자연석 화단 (내 손안에 서울 2020-05 사진 '경농관에서 자작마루로 올라가는 길': 밝은 회색 판석 길 양옆에
  // 자연석을 두세 켜 쌓은 화단, 위에 철쭉이 빽빽 (shrubGap 관목 간격, shrubS 크기, soil 흙 색). 캠퍼스맵 18번 사진 1 아래 양옆 낮은 돌벽). 길 자리 = 수치지형도 계단 면 …157 띠 (z 23.9 ~ 27.3).
  // fixed: 조각마다 [x, 길 쪽 z, 바깥 z] (길 자료에서 재지 않는다), 바깥 z 가 길 쪽보다 작으면 북쪽 화단
  { name: '자작마루 서쪽 길 북쪽 돌 화단', h: 0.7, fixed: true, ramp: 1.2, shrubGap: [0.7, 0.4], shrubS: [0.6, 0.35], soil: '#4a4a36', pieces: [[[-193.4, 23.8, 21.8], [-183.4, 23.8, 21.8]]] },
  { name: '자작마루 서쪽 길 남쪽 돌 화단', h: 0.7, fixed: true, ramp: 1.2, shrubGap: [0.7, 0.4], shrubS: [0.6, 0.35], soil: '#4a4a36', pieces: [[[-193.4, 27.4, 29.4], [-183.4, 27.4, 29.4]]] },
];

// 노란 가로 물탱크: 같은 두 사진. 관리동 바로 서쪽, 서쪽 유리 온실 동쪽 끝 벽 앞 턱 위에 노란 쇠 받침(다리 넷 + 밑 막대)을 단
// 누운 원통, 이음 띠 둘, 위에 작은 주입구. 축은 온실 벽과 나란히(동서). 크기는 사진의 온실 칸·벽 높이와 견준 어림
export const GH_TANK = { x: 92.9, z: 50.98, axis: 0.031, r: 0.65, len: 2.9, lift: 0.35, color: '#eed524', frame: '#d9bd1e' };

// near 를 지나는 차도 선의 x 자리 남쪽 가 (길 반폭 + 경계석 0.3)
function roadEdge(data, B) {
  let best = null, bd = 1e9;
  for (const r of data.roads) {
    if (r.area || !['service', 'residential', 'living_street'].includes(r.t) || r.sv === 'parking_aisle') continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [a, b] = [r.pts[i - 1], r.pts[i]];
      if ((a[0] - B.near[0]) * (b[0] - B.near[0]) > 0) continue;
      const z = a[1] + (b[1] - a[1]) * (B.near[0] - a[0]) / ((b[0] - a[0]) || 1e-6), d = Math.abs(z - B.near[1]);
      if (d < bd) { bd = d; best = r; }
    }
  }
  if (!best || bd > 4) return null;
  const half = (best.w || 4.6) / 2 + 0.3, P = best.pts;
  return (x) => {
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]];
      if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) + half;
    }
    return null;
  };
}

// 조각마다 [[x0, 길 쪽 z0, 벽 쪽 z0], [x1, 길 쪽 z1, 벽 쪽 z1]]
function pieces(data, B) {
  if (B.fixed) return B.pieces;
  const edge = roadEdge(data, B);
  if (!edge) return [];
  return B.pieces.map(([a, b]) => [[a[0], edge(a[0]), a[1]], [b[0], edge(b[0]), b[1]]]).filter(([a, b]) => a[1] != null && b[1] != null && a[2] - a[1] > 0.8 && b[2] - b[1] > 0.8);
}

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// 나무, 관목을 두지 않는 자리 (조각마다 네모)
export const rockBankKeep = (data) => ROCKBANKS.flatMap((B) => pieces(data, B).map(([a, b]) => { const o = Math.sign(a[2] - a[1]) * 0.3; return [[a[0], a[1]], [b[0], b[1]], [b[0], b[2] + o], [a[0], a[2] + o]]; }));

// 턱 안인지 (앞 가장자리 0.2m 안쪽부터: 가장자리 돌은 남겨 턱 앞면을 덮는다)
function inLedge(B, x, z) {
  if (!B.ledge) return false;
  const P = B.ledge.pts, xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  return x > Math.min(...xs) - 0.3 && x < Math.max(...xs) + 0.3 && z > Math.min(...zs) + 0.2 && z < Math.max(...zs) + 0.3;
}

// 턱: 네 점 윗면(땅 + top)과 옆면(윗면 점마다 base 의 같은 순번 점, 땅 밑 0.05 까지 내려가는 흙 면).
// 앞면은 북쪽(그늘)을 보므로 서 있는 벽이면 검게 보여, base 를 앞으로 멀리 두어 돌 비탈보다 조금 가파른 완만한 흙 비탈로 만든다
function ledgeGeo(L, terrain) {
  let P = L.pts.map((q, i) => [q, (L.base || L.pts)[i]]);
  if (P.reduce((s, [q], i) => { const [r] = P[(i + 1) % P.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) < 0) P = P.reverse();
  const T = P.map(([[x, z]]) => [x, terrain.heightAt(x, z) + L.top, z]), Bt = P.map(([, [x, z]]) => [x, terrain.heightAt(x, z) - 0.05, z]);
  const pos = [];
  for (let i = 1; i < P.length - 1; i++) pos.push(...T[0], ...T[i + 1], ...T[i]);
  for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; pos.push(...Bt[i], ...T[i], ...T[j], ...Bt[i], ...T[j], ...Bt[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}

// 물탱크: 축은 x, 받침 바닥이 y 0
function tankGeo(T) {
  const { r, len, lift } = T, cy = lift + r, body = [], frame = [];
  body.push(new THREE.CylinderGeometry(r, r, len, 28).rotateZ(Math.PI / 2).translate(0, cy, 0));
  for (const s of [-1, 1]) body.push(new THREE.SphereGeometry(r, 28, 12).scale(0.14, 1, 1).translate(s * len / 2, cy, 0)); // 살짝 볼록한 마구리
  for (const u of [-0.48, 0.48]) body.push(new THREE.CylinderGeometry(r + 0.015, r + 0.015, 0.06, 28).rotateZ(Math.PI / 2).translate(u, cy, 0)); // 이음 띠
  body.push(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 10).translate(0.9, cy + r + 0.08, 0)); // 주입구
  for (const u of [-0.95, 0.95]) {
    for (const v of [-0.42, 0.42]) frame.push(new THREE.BoxGeometry(0.07, lift + 0.25, 0.07).translate(u, (lift + 0.25) / 2, v)); // 다리
    frame.push(new THREE.BoxGeometry(0.1, 0.08, 0.95).translate(u, lift + 0.12, 0)); // 받침 가로대
  }
  for (const v of [-0.42, 0.42]) frame.push(new THREE.BoxGeometry(2.05, 0.06, 0.06).translate(0, 0.08, v)); // 밑 막대
  return { body: mergeGeometries(body), frame: mergeGeometries(frame) };
}

export function buildRockBanks(data, terrain, opts = {}) {
  const group = new THREE.Group(); group.name = '돌 비탈';
  const colliders = [], rocks = [], shrubs = [], soil = {};
  const r = rng(2626);
  for (const B of ROCKBANKS) {
    const H = B.h;
    const PC = pieces(data, B), X0 = Math.min(...PC.map(([a]) => a[0])), X1 = Math.max(...PC.map(([, b]) => b[0]));
    const RP = B.ramp ?? 2.5, ht = (x) => H * Math.max(0, Math.min(1, (x - X0) / RP, (X1 - x) / RP)); // 띠 양 끝 RP(2.5m) 는 땅까지 낮춘다
    for (const [a, b] of PC) {
      const at = (x) => { const t = (x - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
      // 흙 둔덕: 길 쪽 땅에서 벽 쪽 H 까지 기운 면 (0.8m 마다), 양 끝은 세모 벽
      const pos = [], flip = a[2] < a[1], e5 = flip ? -0.05 : 0.05; // flip: 바깥이 북쪽(z 작은 쪽)이면 면 방향을 뒤집는다
      const n = Math.max(1, Math.ceil((b[0] - a[0]) / 0.8));
      const P = (x, z, up) => [x, terrain.heightAt(x, z) + up, z];
      for (let i = 0; i < n; i++) {
        const x0 = a[0] + (b[0] - a[0]) * i / n, x1 = a[0] + (b[0] - a[0]) * (i + 1) / n;
        const [r0, w0] = at(x0), [r1, w1] = at(x1);
        const A = P(x0, r0, -0.05), Bq = P(x1, r1, -0.05), C = P(x1, w1 - e5, ht(x1) - 0.1), D = P(x0, w0 - e5, ht(x0) - 0.1);
        pos.push(...(flip ? [...A, ...C, ...D, ...A, ...Bq, ...C] : [...A, ...D, ...C, ...A, ...C, ...Bq]));
      }
      for (const [x, s] of [[a[0], 1], [b[0], -1]]) {
        if (ht(x) < 0.15) continue;
        const [rz, wz] = at(x), A = P(x, rz, -0.05), D = P(x, wz - e5, ht(x) - 0.1), E = P(x, wz - e5, -0.05);
        pos.push(...((s > 0) !== flip ? [...A, ...E, ...D] : [...A, ...D, ...E]));
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); (soil[B.soil || '#6a6250'] ||= []).push(g);
      // 돌: 길 쪽부터 켜마다 둔덕 높이에 반쯤 묻어, 켜마다 엇갈려 0.8~1.3m 간격
      const W = Math.min(Math.abs(at(a[0])[1] - at(a[0])[0]), Math.abs(at(b[0])[1] - at(b[0])[0]));
      const rows = Math.max(2, Math.round(W / 0.95));
      for (let k = 0; k < rows; k++) {
        const t = (k + 0.5) / rows;
        for (let x = a[0] + 0.4 + r() * 0.6 + (k % 2) * 0.45; x < b[0] - 0.4; x += 0.8 + r() * 0.5) {
          const [rz, wz] = at(x), z = rz + (wz - rz) * t + (r() - 0.5) * 0.25;
          const s = (k === 0 ? 1.05 : 0.9) * (0.85 + r() * 0.5);
          if (ht(x) < 0.3 && k >= rows - 1 - Math.floor(ht(x) / H * rows)) continue; // 끝으로 갈수록 켜가 준다
          rocks.push({ x, z, y: terrain.heightAt(x, z) + ht(x) * t - 0.1 + s * 0.08, sx: s * (1 + r() * 0.3), sy: s * (0.75 + r() * 0.3), sz: s * (0.85 + r() * 0.25), rot: r() * 6.28, hide: inLedge(B, x, z) });
        }
      }
      // 돌 사이 작은 관목
      const [g0, g1] = B.shrubGap ?? [2.2, 2.5];
      for (let x = a[0] + Math.min(1, g0) + r() * g0; x < b[0] - 0.6; x += g0 + r() * g1) {
        const [rz, wz] = at(x), t = 0.3 + r() * 0.6, z = rz + (wz - rz) * t;
        const [s0, s1] = B.shrubS ?? [0.45, 0.35];
        shrubs.push({ x, z, y: terrain.heightAt(x, z) + ht(x) * t + 0.15, s: s0 + r() * s1, hide: inLedge(B, x, z) });
      }
      // 충돌: 둔덕 네모 (돌 꼭대기 높이)
      const pts = [[a[0], a[1]], [b[0], b[1]], [b[0], b[2]], [a[0], a[2]]];
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
      colliders.push({ pts, minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs), top: terrain.heightAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + H + 0.2, name: B.name });
    }
    if (B.ledge) (soil[B.soil || '#6a6250'] ||= []).push(ledgeGeo(B.ledge, terrain));
  }
  const T = GH_TANK, ty = terrain.heightAt(T.x, T.z) + ROCKBANKS[0].ledge.top;
  const tk = tankGeo(T);
  for (const [geo, color, rough, metal] of [[tk.body, T.color, 0.5, 0.05], [tk.frame, T.frame, 0.6, 0.2]]) {
    const m = new THREE.Mesh(geo.rotateY(-T.axis).translate(T.x, ty, T.z), new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
    m.name = '노란 물탱크'; m.castShadow = m.receiveShadow = !!opts.shadows; group.add(m);
  }
  const ca = Math.cos(T.axis), sa = Math.sin(T.axis), hl = T.len / 2 + 0.1, hw = T.r + 0.1;
  const tp = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([u, v]) => [T.x + u * ca - v * sa, T.z + u * sa + v * ca]);
  colliders.push({ pts: tp, minx: Math.min(...tp.map((p) => p[0])), maxx: Math.max(...tp.map((p) => p[0])), minz: Math.min(...tp.map((p) => p[1])), maxz: Math.max(...tp.map((p) => p[1])), top: ty + T.lift + T.r * 2, name: '노란 물탱크' });
  for (const [color, list] of Object.entries(soil)) { // 흙 (화단은 짙은 흙빛)
    const soilMesh = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    soilMesh.receiveShadow = !!opts.shadows; soilMesh.userData.noGroundCheck = true; group.add(soilMesh);
  }
  // 돌: 사진처럼 밝은 회색~누런 회색 화강석
  const smooth = (g) => { g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g); m.computeVertexNormals(); return m; }; // 둥근 호박돌
  const geos = [smooth(rockGeo(11)), smooth(rockGeo(12)), smooth(rockGeo(13))];
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  geos.forEach((geo, gi) => {
    const list = rocks.filter((_, i) => i % 3 === gi);
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    let k = 0;
    list.forEach((o) => {
      const v = 0.3 + r() * 0.16, warm = r() * 0.04;
      if (o.hide) return;
      q.setFromAxisAngle(up, o.rot); sc.set(o.sx, o.sy, o.sz); pv.set(o.x, o.y, o.z);
      m4.compose(pv, q, sc); mesh.setMatrixAt(k, m4);
      col.setRGB(v + warm, v + warm * 0.75, v - 0.01); mesh.setColorAt(k++, col);
    });
    mesh.count = k;
    mesh.castShadow = mesh.receiveShadow = !!opts.shadows; group.add(mesh);
  });
  // 관목: 짙은 초록 덩이
  if (shrubs.length) {
    const sg = smooth(rockGeo(21)), mesh = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ roughness: 1 }), shrubs.length);
    let k = 0;
    shrubs.forEach((o) => {
      const rot = r() * 6.28, c0 = 0.05 + r() * 0.03, c1 = 0.1 + r() * 0.05;
      if (o.hide) return;
      q.setFromAxisAngle(up, rot); sc.set(o.s * 1.3, o.s, o.s * 1.2); pv.set(o.x, o.y, o.z);
      m4.compose(pv, q, sc); mesh.setMatrixAt(k, m4);
      col.setRGB(c0, c1, 0.03); mesh.setColorAt(k++, col);
    });
    mesh.count = k;
    mesh.castShadow = !!opts.shadows; group.add(mesh);
  }
  return { group, colliders };
}
