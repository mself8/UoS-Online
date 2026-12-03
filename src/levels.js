// 높이가 다른 마당(단)과 그 사이 계단 (사용자 2026-12: "정보기술관 입구는 계단을 통해 올라가게 되어 있는데",
// "21세기관 안뜰은 통로보다 3m 넘게 낮다"). 5m 등고선 지형으로는 옹벽 단이 그냥 비탈로 뭉개져 있던 곳.
// 마당(pts, level): 안쪽 지형 격자점을 level 로 두고, 둘레보다 높은 마당은 돌 판(윗면 level)으로 덮어 격자 비탈을 가린다.
//   가장자리 바깥 땅이 0.4m 넘게 낮으면 옹벽 면, 위에 관목 띠와 떨어지지 않게 얇은 충돌 벽 (계단 자리와 건물 쪽은 비운다).
// 계단(a 아래 끝 가운데 → b 위 끝 가운데, 폭 w): 아래는 a 의 땅, 위는 b 너머 마당 높이. 단 높이 약 15cm, 양옆 낮은 콘크리트 벽.
// building: 그 건물 1층 바닥을 마당 높이 + floorUp 으로 (h 가 있으면 그 높이 조각만), noGrade 면 건물 터를 다지지 않는다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const LEVELS = [
  {
    // 정보기술관 동관 서쪽 앞 마당과 남관 북쪽 단. 근거: 국토지리정보원 1:5000 수치지형도 37705063
    //   옹벽 F004 …000827 (높이 4.0m, 상단선) (111.9,-24.8)(122.7,-24.3)(122.4,-14.3)(111.8,-14.5)(111.0,5.7)
    //   계단 C039 …000140 x 112.2..115.8, z -24.6..-15.2 (대로에서 마당으로 27단), …000132 / …000134 (폭 8m, 남관 북쪽 단으로)
    //   30m 등고선이 대로(서쪽, 북쪽)와 건물 터를 가르고, 남관 남쪽 표고점 33.5m: 건물 터는 대로보다 4m 높다.
    //   위키미디어 사진(서울시립대학교 정보기술관.jpg, 서쪽 언덕에서): 소나무 언덕 너머 2m 넘는 콘크리트 벽, 벽 위 관목, 그 위 입구 차양
    name: '정보기술관 앞 마당', level: 33.9 - 14.5,
    building: { name: '정보기술관', floorUp: 0.15, noGrade: true },
    pts: [[111.0, -14.5], [122.5, -14.5], [122.5, -21.0], [125.8, -21.0], [125.8, 5.0], [127.5, 5.0], [127.5, 19.0],
      [81.6, 19.0], [81.6, 13.4], [111.0, 13.4]],
    stairs: [
      { a: [114.05, -24.6], b: [113.95, -14.5], w: 3.5, name: '정보기술관 북쪽 계단' },
      { a: [85.7, 4.95], b: [85.6, 13.4], w: 6.9, name: '정보기술관 남관 서쪽 계단' },
      { a: [103.5, 5.6], b: [103.4, 13.4], w: 9.6, name: '정보기술관 남관 동쪽 계단' },
    ],
  },
  {
    // 21세기관 서쪽 광장과 날개 1층 통로 (건물 조각은 building_overrides.json split). 위성사진의 판석 광장: 서쪽 큰 계단(C039 …158, 폭 21.5m)
    // 위 길보다 1m 남짓 낮고, 북쪽 끝은 작은 계단(…159, 폭 3.3m)으로 0.6m 내려간다. 북동쪽 건물 옆은 옹벽(F004 …1783, 상단선, 1.0m) 밑 낮은 터,
    // 남쪽(z -8.5 남쪽)은 나무 언덕. 통로는 광장과 같은 높이 (위키미디어 사진: 광장에서 곧게 통로로)
    name: '21세기관 서쪽 광장', level: 17.0,
    building: { name: '21세기관', h: 26.6, floorUp: 0.1 },
    pts: [[-122.5, -7.35], [-127.5, -7.8], [-125.16, -43.4], [-112.9, -43.4], [-114.0, -28.5], [-108.8, -28.1], [-105.6, -28.1], [-105.9, -15.4],
      [-98.85, -15.2], [-98.85, -10.3], [-107.3, -10.45], [-107.4, -8.6]], // 서쪽 끝은 큰 계단 위 선을 북쪽 끝까지 곧게, 남서 모서리는 직각 (지형 구멍이 마당 안에 꼭 맞게)
    stairs: [
      { a: [-126.8, -18.45], b: [-128.05, -18.55], w: 21.3, name: '21세기관 서쪽 큰 계단' }, // 광장에서 서쪽 길로 오른다
      { a: [-117.7, -44.8], b: [-117.7, -43.4], w: 3.3, name: '21세기관 광장 북쪽 계단' },
    ],
  },
  {
    // 학생회관 서쪽 벽돌길과 위 정원 사이 단 (사용자 2026-12: "학생회관 앞 공터와 대강당 앞 광장 사이에도 단차가 있어서 계단이 있어").
    // 위성사진: 대로에서 학생회관 서쪽을 따라 북쪽으로 벽돌길(x 10~17)이 대로 높이로 이어지다 북쪽 끝 회색 계단으로 위 정원(산울타리, 잔디)에 오른다.
    // 서쪽은 나무 비탈, 동쪽은 석축 화단(F004 …784/785, 0.5m), 남쪽 끝은 대로 쪽으로 넓어진다. 계단 C039 …183 (폭 6.8m, z -63.6..-59.8).
    // 위키미디어 사진(서울시립대학교 학생회관.jpg): 학생회관 남서쪽 벽돌 광장, 돌 놓인 화단, 왼쪽 뒤로 넓은 계단이 올라간다
    name: '학생회관 서쪽 벽돌길', level: 14.35, color: '#9c7766', open: true,
    pts: [[10.2, -59.8], [17.1, -59.6], [17.3, -46.0], [18.0, -40.0], [5.5, -40.0], [8.2, -46.0], [10.2, -46.0]],
    stairs: [{ a: [13.65, -59.75], b: [13.6, -63.6], w: 6.8, name: '학생회관 서쪽 계단' }],
    reroute: [[[11, -61], [13.6, -66.2]]], // OSM 보행로 두 길이 만나는 점(벽돌길보다 3m 서쪽, 비탈 중간)을 계단 위 끝으로
  },
  {
    // 21세기관 안뜰 (북쪽 7층 동과 남쪽 3층 동 사이, 동쪽 대강당 쪽으로 열림): 통로보다 3m 넘게 낮다 (사용자).
    // 서쪽 끝 계단: 수치지형도 C039 …000166 (폭 4.3m, x -99.0..-89.1) 를 OSM 계단 선(-89.7,-11.9)→(-96.7,-12.7) 에 맞춰
    name: '21세기관 안뜰', level: 13.7, sunken: true,
    pts: [[-96.2, -20.8], [-39.5, -17.2], [-40.0, -1.95], [-71.7, -4.0], [-71.5, -6.9], [-77.8, -7.3], [-78.0, -4.1], [-87.3, -4.7],
      [-87.6, 0.8], [-97.5, 0.2], [-96.86, -10.2], [-96.56, -15.2], [-96.36, -18.55]],
    stairs: [{ a: [-89.3, -12.55], b: [-98.85, -12.8], w: 4.3, name: '21세기관 안뜰 계단' }],
  },
];

const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const bbox = (P) => ({ minx: Math.min(...P.map((p) => p[0])), maxx: Math.max(...P.map((p) => p[0])), minz: Math.min(...P.map((p) => p[1])), maxz: Math.max(...P.map((p) => p[1])) });
const edgeDist = (x, z, P) => { let d = Infinity; for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1e-9))); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return d; };
const mid = (P) => { const a = P[0], b = P[P.length - 1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
const signed = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length]; a += x0 * z1 - x1 * z0; } return a / 2; };

// 터 다지기 전에: 건물 1층 바닥
export function prepLevels(data) {
  for (const L of LEVELS) {
    const B = L.building;
    if (!B) continue;
    for (const b of data.buildings) {
      if (!b.campus || b.name !== B.name || (B.h !== undefined && b.h !== B.h)) continue;
      b.fixBase = L.level + B.floorUp;
      if (B.noGrade) b.noGrade = true;
    }
  }
}

// 지형 메시 전에: 마당 격자점, 계단 높이, 걸을 수 있는 면
export function gradeLevels(data, terrain) {
  const { nx, nz, step, x0, z0, h } = terrain;
  for (const L of LEVELS) {
    const bb = bbox(L.pts);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * step, z = z0 + j * step;
      if (x < bb.minx - step || x > bb.maxx + step || z < bb.minz - step || z > bb.maxz + step) continue;
      if (pip(x, z, L.pts)) h[j * nx + i] = L.level;
    }
  }
  const levelAt = (x, z) => { for (const L of LEVELS) if (pip(x, z, L.pts)) return L.level; return terrain.heightAt(x, z); };
  const stairs = [];
  for (const L of LEVELS) for (const S of L.stairs || []) {
    const [ax, az] = S.a, [bx, bz] = S.b, len = Math.hypot(bx - ax, bz - az);
    const d = [(bx - ax) / len, (bz - az) / len], n = [-d[1], d[0]];
    const y0 = levelAt(ax - d[0] * 0.3, az - d[1] * 0.3), y1 = levelAt(bx + d[0] * 0.3, bz + d[1] * 0.3);
    const steps = Math.max(2, Math.round((y1 - y0) / 0.155));
    stairs.push({ S, L, len, d, n, y0, y1, steps });
  }
  const buildingAt = (x, z) => data.buildings.some((b) => !b.canopy && !b.lift && b.pts.length >= 3 && pip(x, z, b.pts));
  // 바깥이 더 높은 가장자리 (계단으로 오르는 쪽): 5m 격자 비탈이 판 위로 솟으니, 그 안쪽 띠(와 계단 자리)는 지형을 그리지 않는다 (지형 셰이더 구멍)
  // 그려진 지형 메시 높이 (격자 칸을 b-c 대각선으로 나눈 삼각형, world.js 지형 메시와 같게)
  const meshH = (x, z) => {
    let fx = (x - x0) / step, fz = (z - z0) / step;
    fx = Math.min(Math.max(fx, 0), nx - 1.0001); fz = Math.min(Math.max(fz, 0), nz - 1.0001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = h[j * nx + i], b = h[j * nx + i + 1], c = h[(j + 1) * nx + i], d = h[(j + 1) * nx + i + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  const holes = [];
  for (const L of LEVELS) {
    if (L.sunken) continue;
    const P = signed(L.pts) < 0 ? L.pts.slice().reverse() : L.pts;
    for (let i = 0; i < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], len = Math.hypot(bx - ax, bz - az);
      if (len < 1) continue;
      const tx = (bx - ax) / len, tz = (bz - az) / len, ox = tz, oz = -tx;
      // 안쪽 그려질 지형(격자 보간)이 판보다 높아지는 곳이 있으면
      let hi = false;
      for (let u = 0.25; u < len && !hi; u += 0.5) for (const v of [0.2, 1.5, 3, 4.5]) {
        const x = ax + tx * u - ox * v, z = az + tz * u - oz * v;
        if (pip(x, z, L.pts) && !buildingAt(x, z) && meshH(x, z) > L.level + 0.01) { hi = true; break; }
      }
      if (!hi) continue;
      // 이 가장자리에서 바깥으로 오르는 계단: 그 폭만큼은 계단 자리 지형도 그리지 않는다 (계단 상자가 덮는다)
      const bands = [];
      for (const st of stairs) if (st.L === L) {
        const v = (st.S.a[0] - ax) * ox + (st.S.a[1] - az) * oz, u = (st.S.a[0] - ax) * tx + (st.S.a[1] - az) * tz;
        if (Math.abs(v) < 0.6 && u > -1 && u < len + 1) bands.push([Math.max(0, u - st.S.w / 2 + 0.1), Math.min(len, u + st.S.w / 2 - 0.1), st.len + 0.25]);
      }
      // 사각형이 마당 밖으로 나가지 않게 (비스듬한 옆 가장자리): 깊이와 양 끝을 줄인다
      const inside = (u, v) => pip(ax + tx * u - ox * v, az + tz * u - oz * v, L.pts);
      let fit = null;
      for (const d of [5.5, 4.5, 3.5, 2.5, 1.5]) {
        const ok = (u) => { for (let v = 0.05; v < d; v += 0.5) if (!inside(u, v)) return false; return inside(u, d); };
        // 안으로 꺾인 꼭짓점에서는 옆 띠와 사이에 쐐기 틈이 생기니 마당 안이면 가장자리 끝 너머까지 늘린다
        let u0 = -3; while (u0 < len && !ok(u0)) u0 += 0.25;
        let u1 = len + 3; while (u1 > u0 && !ok(u1)) u1 -= 0.25;
        if (u1 - u0 > len * 0.6) { fit = { u0, u1, d }; break; }
      }
      if (fit) holes.push({ o: [ax, az], t: [tx, tz], r: [fit.u0, fit.u1, 0, fit.d], L });
      for (const [b0, b1, out] of bands) holes.push({ o: [ax, az], t: [tx, tz], r: [b0, b1, -out, 0.05], L });
    }
  }
  // (구멍을 고른 뒤) 올린 마당 안은 지형 높이를 마당 판 윗면으로 (길 그림, 차양, 가로등이 가장자리 격자 비탈을 따라 기울지 않게)
  for (const L of LEVELS) if (!L.sunken) terrain.flats.push({ pts: L.pts, y: L.level + 0.03, ...bbox(L.pts) });
  const keep = [];
  for (const L of LEVELS) keep.push(L.pts);
  for (const s of stairs) {
    const P = (u, v) => [s.S.a[0] + s.d[0] * u + s.n[0] * v, s.S.a[1] + s.d[1] * u + s.n[1] * v], w = s.S.w / 2 + 0.6;
    keep.push([P(-1, -w), P(s.len + 0.5, -w), P(s.len + 0.5, w), P(-1, w)]);
  }
  // OSM 보행로 점 옮기기 (reroute: [옛 점, 새 점], 1.5m 안의 꼭짓점)
  for (const L of LEVELS) for (const [from, to] of L.reroute || []) for (const r of data.roads) {
    if (r.area) continue;
    r.pts = r.pts.map((p) => (Math.hypot(p[0] - from[0], p[1] - from[1]) < 1.5 ? to.slice() : p));
  }
  // 걷는 길(보도, 길)이 계단 자리를 지나면 그 토막을 뺀다 (땅 비탈에 깔린 길이 계단 단 사이로 비치지 않게, 계단은 hidden 계단 길이 잇는다)
  const stairRect = stairs.map((st) => { const w = st.S.w / 2 + 0.3, Q = (u, v) => [st.S.a[0] + st.d[0] * u + st.n[0] * v, st.S.a[1] + st.d[1] * u + st.n[1] * v]; return [Q(-1.6, -w), Q(st.len + 1.6, -w), Q(st.len + 1.6, w), Q(-1.6, w)]; }); // 길 끝 둥근 마감(반지름 1.5m 쯤)이 계단 단을 덮지 않게
  const inStair = (x, z) => stairRect.some((R) => pip(x, z, R));
  const WALK = new Set(['footway', 'path', 'pedestrian', 'cycleway']);
  for (let k = data.roads.length - 1; k >= 0; k--) {
    const r = data.roads[k];
    if (r.area || !WALK.has(r.t) || r.pts.length < 2) continue;
    const dense = [];
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
      for (let m = i === 1 ? 0 : 1; m <= n; m++) dense.push([ax + (bx - ax) * m / n, az + (bz - az) * m / n, m === 0 || m === n]);
    }
    if (!dense.some(([x, z]) => inStair(x, z))) continue;
    const runs = []; let cur = [];
    const ins = dense.map(([x, z]) => inStair(x, z));
    for (let i = 0; i < dense.length; i++) {
      if (ins[i]) { if (cur.length) runs.push(cur); cur = []; continue; }
      if (dense[i][2] || !cur.length || ins[i - 1] || ins[i + 1]) cur.push([dense[i][0], dense[i][1]]); // 꼭짓점과 계단 앞뒤 끝점만
    }
    if (cur.length) runs.push(cur);
    data.roads.splice(k, 1, ...runs.filter((R) => R.length > 1 && Math.hypot(R[0][0] - R.at(-1)[0], R[0][1] - R.at(-1)[1]) > 1).map((R) => ({ ...r, pts: R })));
  }
  // OSM 계단 중 마당 위나 이 계단 자리에 있는 것은 빼고 (지형을 따라 그린 계단이 겹친다), 이 계단은 걷는 길 그물에만 (그림은 여기서)
  const inKeep = (x, z) => keep.some((K) => pip(x, z, K));
  for (let k = data.roads.length - 1; k >= 0; k--) {
    const r = data.roads[k];
    if (r.t === 'steps' && !r.area && r.pts.length > 1 && (r.pts.every(([x, z]) => inKeep(x, z)) || inKeep(...mid(r.pts)))) data.roads.splice(k, 1);
  }
  for (const s of stairs) data.roads.push({ t: 'steps', pts: [s.S.a.slice(), s.S.b.slice()], w: s.S.w, name: s.S.name, hidden: true });
  return { stairs, keep, buildingAt, holes: holes.map(({ o, t, r }) => ({ o, t, r })), rawHoles: holes };
}

export function buildLevels(G, terrain, opts = {}) {
  const group = new THREE.Group(), surfaces = [], colliders = [];
  if (!G) return { group, surfaces, colliders };
  const H = (x, z) => terrain.heightAt(x, z);
  const slabs = {}, wall = [], hedge = [], step = [];
  const quad = (list, a, b, c, d) => { // 네 점(시계 반대로 바깥에서 볼 때)
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.computeVertexNormals(); list.push(g);
  };
  const boxAt = (list, cx, cz, dx, dz, w, l, y0, y1) => { // 가운데, 방향(길이 축), 폭, 길이
    const g = new THREE.BoxGeometry(w, y1 - y0, l);
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(-dz, 0, dx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, 0, dz)).setPosition(cx, (y0 + y1) / 2, cz);
    list.push(g.applyMatrix4(m));
  };
  const strip = (ax, az, bx, bz, nx, nz, w, top) => { // 선 a-b 에서 n 쪽으로 폭 w 인 충돌 띠
    const c = [[ax, az], [bx, bz], [bx + nx * w, bz + nz * w], [ax + nx * w, az + nz * w]];
    colliders.push({ pts: c, ...bbox(c), top });
  };
  // 계단 위 끝이 닿는 가장자리 자리 (관목, 충돌 벽을 비운다)
  const opening = (x, z) => G.stairs.some((s) => {
    const dx = x - s.S.a[0], dz = z - s.S.a[1], u = dx * s.d[0] + dz * s.d[1];
    return Math.abs(dx * s.n[0] + dz * s.n[1]) < s.S.w / 2 + 0.15 && u > -1 && u < s.len + 1;
  });
  for (const L of LEVELS) {
    let P = L.pts;
    if (signed(P) < 0) P = P.slice().reverse(); // x 동, z 남에서 양의 넓이: 바깥 법선 (dz, -dx)
    const top = L.level + 0.03;
    if (!L.sunken) {
      // 윗면 판
      const tris = THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), []);
      const pos = [];
      for (const t of tris) for (const i of [t[0], t[2], t[1]]) pos.push(P[i][0], top, P[i][1]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < pos.length; k += 9) { for (let c = 0; c < 3; c++) { const t = pos[k + 3 + c]; pos[k + 3 + c] = pos[k + 6 + c]; pos[k + 6 + c] = t; } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); }
      (slabs[L.color || '#c3bfb5'] ||= []).push(g);
      surfaces.push({ poly: P, y: top, ...bbox(P) });
    }
    // 가장자리: 1m 토막마다 바깥 땅과 비교
    for (let i = 0; i < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) continue;
      const tx = (bx - ax) / len, tz = (bz - az) / len, ox = tz, oz = -tx; // 바깥 법선
      const segs = Math.max(1, Math.round(len));
      for (let k = 0; k < segs; k++) {
        const s0 = len * k / segs, s1 = len * (k + 1) / segs, sm = (s0 + s1) / 2;
        const p0 = [ax + tx * s0, az + tz * s0], p1 = [ax + tx * s1, az + tz * s1], pm = [ax + tx * sm, az + tz * sm];
        const out = [pm[0] + ox * 0.6, pm[1] + oz * 0.6];
        if (G.buildingAt(out[0], out[1]) || G.buildingAt(pm[0] - ox * 0.6, pm[1] - oz * 0.6)) continue; // 건물 벽 쪽
        const g0 = H(p0[0] + ox * 0.3, p0[1] + oz * 0.3), g1 = H(p1[0] + ox * 0.3, p1[1] + oz * 0.3);
        const lo = Math.min(g0, g1, H(out[0], out[1]));
        if (L.sunken) {
          // 낮은 마당: 바깥이 높으면 바깥 쪽에 떨어지지 않게 충돌 띠 (옹벽 면은 지형 비탈이 대신)
          if (lo > L.level + 0.6 && !opening(pm[0], pm[1])) strip(p0[0], p0[1], p1[0], p1[1], ox, oz, 0.3, lo + 1);
          continue;
        }
        // 바깥이 더 높은 곳 (지형 구멍 가장자리): 판 윗면에서 바깥 땅까지 세운 면
        const e0 = H(p0[0] + ox * 0.05, p0[1] + oz * 0.05), e1 = H(p1[0] + ox * 0.05, p1[1] + oz * 0.05);
        if (Math.max(e0, e1) > top + 0.03) {
          if (!opening(pm[0], pm[1])) quad(wall, [p0[0], top - 0.05, p0[1]], [p1[0], top - 0.05, p1[1]], [p1[0], Math.max(e1, top), p1[1]], [p0[0], Math.max(e0, top), p0[1]]);
          continue;
        }
        // 옹벽 면: 판 윗면에서 바깥 땅 밑까지 (낮은 턱도: 안쪽 지형 구멍 사이로 판 밑이 비치지 않게)
        if (lo < top - 0.01) quad(wall, [p0[0], g0 - 0.3, p0[1]], [p1[0], g1 - 0.3, p1[1]], [p1[0], top, p1[1]], [p0[0], top, p0[1]]);
        if (L.open || lo > L.level - 0.4 || opening(pm[0], pm[1])) continue;
        // 벽 위 관목 띠 (안쪽 0.15~0.85m) 와 충돌 띠
        const hx0 = p0[0] - ox * 0.5, hz0 = p0[1] - oz * 0.5, hx1 = p1[0] - ox * 0.5, hz1 = p1[1] - oz * 0.5;
        boxAt(hedge, (hx0 + hx1) / 2, (hz0 + hz1) / 2, tx, tz, 0.7, s1 - s0 + 0.02, top - 0.12, top + 0.55); // 밑면은 판 밑에 묻는다
        strip(p0[0], p0[1], p1[0], p1[1], -ox, -oz, 0.9, top + 1.2);
      }
    }
  }
  // 계단: 단마다 상자, 양옆 벽
  for (const s of G.stairs) {
    const { d, n, len, y0, y1, steps } = s, w = s.S.w, tread = len / steps, rise = (y1 - y0) / steps;
    const P = (u, v) => [s.S.a[0] + d[0] * u + n[0] * v, s.S.a[1] + d[1] * u + n[1] * v];
    for (let k = 0; k < steps; k++) {
      const ya = y0 + rise * (k + 1), u0 = k * tread, u1 = (k + 1) * tread + (k === steps - 1 ? 0.3 : 0);
      const [cx, cz] = P((u0 + u1) / 2, 0);
      let gl = Infinity; for (const v of [-w / 2, 0, w / 2]) for (const u of [u0, u1]) gl = Math.min(gl, H(...P(u, v)));
      boxAt(step, cx, cz, d[0], d[1], w, u1 - u0, Math.min(gl, ya) - 0.4, ya);
      const e = { x: s.S.a[0], z: s.S.a[1], nx: d[0], nz: d[1], tx: n[0], tz: n[1] };
      const c = [P(u0, -w / 2), P(u1, -w / 2), P(u1, w / 2), P(u0, w / 2)];
      surfaces.push({ e, u0: -w / 2, u1: w / 2, v0: u0, v1: u1, y: ya, ...bbox(c) });
    }
    // 아래 끝 첫 단 앞 (땅과 첫 단 사이)
    for (const side of [-1, 1]) {
      const v = side * (w / 2 + 0.15);
      for (let k = 0; k < steps; k++) {
        const u0 = k * tread, u1 = (k + 1) * tread, ya = y0 + rise * (k + 1);
        const [cx, cz] = P((u0 + u1) / 2, v);
        const gl = Math.min(H(...P(u0, v)), H(...P(u1, v)));
        boxAt(wall, cx, cz, d[0], d[1], 0.3, tread + 0.01, Math.min(gl, ya) - 0.4, ya + 0.9);
      }
      const a = P(0, v), b = P(len, v);
      strip(a[0], a[1], b[0], b[1], n[0] * side, n[1] * side, 0.3, y1 + 1);
    }
  }
  const add = (list, mat, name) => {
    if (!list.length) return;
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; })), mat);
    m.name = name; m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows;
    group.add(m);
  };
  for (const [c, list] of Object.entries(slabs)) add(list, new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }), '마당 판');
  add(wall, new THREE.MeshStandardMaterial({ color: '#b4b1aa', roughness: 0.9, side: THREE.DoubleSide }), '옹벽');
  add(hedge, new THREE.MeshStandardMaterial({ color: '#3d6234', roughness: 0.95 }), '관목');
  add(step, new THREE.MeshStandardMaterial({ color: '#c9c5bb', roughness: 0.85 }), '계단');
  return { group, surfaces, colliders };
}
