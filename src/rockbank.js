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
  { name: '자동화온실 앞 돌 비탈', h: 1.0, near: [100, 46], pieces: [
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
          rocks.push({ x, z, y: terrain.heightAt(x, z) + ht(x) * t - 0.1 + s * 0.08, sx: s * (1 + r() * 0.3), sy: s * (0.75 + r() * 0.3), sz: s * (0.85 + r() * 0.25), rot: r() * 6.28 });
        }
      }
      // 돌 사이 작은 관목
      const [g0, g1] = B.shrubGap ?? [2.2, 2.5];
      for (let x = a[0] + Math.min(1, g0) + r() * g0; x < b[0] - 0.6; x += g0 + r() * g1) {
        const [rz, wz] = at(x), t = 0.3 + r() * 0.6, z = rz + (wz - rz) * t;
        const [s0, s1] = B.shrubS ?? [0.45, 0.35];
        shrubs.push({ x, z, y: terrain.heightAt(x, z) + ht(x) * t + 0.15, s: s0 + r() * s1 });
      }
      // 충돌: 둔덕 네모 (돌 꼭대기 높이)
      const pts = [[a[0], a[1]], [b[0], b[1]], [b[0], b[2]], [a[0], a[2]]];
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
      colliders.push({ pts, minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs), top: terrain.heightAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + H + 0.2, name: B.name });
    }
  }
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
    list.forEach((o, i) => {
      q.setFromAxisAngle(up, o.rot); sc.set(o.sx, o.sy, o.sz); pv.set(o.x, o.y, o.z);
      m4.compose(pv, q, sc); mesh.setMatrixAt(i, m4);
      const v = 0.3 + r() * 0.16, warm = r() * 0.04;
      col.setRGB(v + warm, v + warm * 0.75, v - 0.01); mesh.setColorAt(i, col);
    });
    mesh.castShadow = mesh.receiveShadow = !!opts.shadows; group.add(mesh);
  });
  // 관목: 짙은 초록 덩이
  if (shrubs.length) {
    const sg = smooth(rockGeo(21)), mesh = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ roughness: 1 }), shrubs.length);
    shrubs.forEach((o, i) => {
      q.setFromAxisAngle(up, r() * 6.28); sc.set(o.s * 1.3, o.s, o.s * 1.2); pv.set(o.x, o.y, o.z);
      m4.compose(pv, q, sc); mesh.setMatrixAt(i, m4);
      col.setRGB(0.05 + r() * 0.03, 0.1 + r() * 0.05, 0.03); mesh.setColorAt(i, col);
    });
    mesh.castShadow = !!opts.shadows; group.add(mesh);
  }
  return { group, colliders };
}
