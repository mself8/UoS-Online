// 대학본부 앞 광장과 남쪽 큰 계단 (사용자 2026-12: 대로에서 대학본부로 갈 때는 계단을 올라간다).
// 근거
//   - 국토지리정보원 1:5000 수치지형도 37705063 계단 면 UFID …C03910000000000000175: 폭 6.8m, 남북 11.5m
//     (-157.5,-150.3)(-150.7,-150.7)(-149.7,-139.4)(-156.5,-138.6). 양옆 옹벽 1.0m (x -157.9, -149.8).
//   - 35m 등고선이 계단 아래 끝에서 3.5m 안으로 들어온다: 계단 발치는 35 아래, 광장은 35 위.
//   - 광장 서쪽 가 옹벽 2.0m (x -189, 서쪽 차도 34.4m), 동쪽 가는 계단 두 개(…181 폭 3.6m, …182 폭 3.0m)로 낮은 땅(34.9m)과 이어진다.
//   - 캠퍼스맵 7번 사진 1·2 (계단 발치에서 북쪽): 넓은 화강석 계단을 오르면 광장, 양옆 낮은 돌벽 위 철쭉 화단,
//     계단 꼭대기 양옆 큰 화분, 그 너머 현관.
// 5m 등고선 지형은 광장을 35.0m 로 두어 계단 자리에 단차가 없었다. 광장을 36.4m 로 올리면 서쪽 옹벽 2.0m, 계단 10단(1.5m)과 맞는다.
// 계단 발치(큰길 쪽 낮은 마당)는 34.9m. 1층 바닥은 광장보다 15cm 위.
// 지형 격자(5m)로는 계단 띠를 곧게 깎을 수 없어, 계단 두 줄(x -155, -150)의 격자점은 계단 단면보다 조금 낮게 두고
// 위 끝 판, 계단 상자, 양옆 화단 상자로 그 위를 덮는다 (상자 윗면이 그 아래 땅보다 높게 잰다).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const ABS = 14.5; // 게임 높이 = 해발 - ABS
export const HQ_PLAZA = {
  building: '대학본부',
  level: 36.4 - ABS, // 광장
  foot: 34.9 - ABS, // 계단 발치
  floorUp: 0.15,
  top: [-154.1, -150.5], bot: [-153.1, -139.0], w: 6.8, // 계단 가운데 선 (위 → 아래), 폭
  flight: { v0: 6.2, n: 10, tread: 0.4 }, // 위 끝에서 v0 m 판, 그다음 n 단 (단 높이 = (광장 - 발치) / n)
  beds: { west: 3.0, east: 4.4, v0: -0.5, v1: 10.5 }, // 양옆 화단 폭(벽 포함)과 범위 (위 끝에서 v)
  // 서쪽 가 옹벽 2.0m (수치지형도 F004, 서쪽 차도와 광장 사이) 위 화단: 차도 쪽 격자점은 그대로 두어 차도가 기울지 않게 하고
  // 옹벽에서 광장 격자 줄(x -185)까지 비탈진 칸을 화단 상자로 덮는다
  westBed: { x0: -189.2, x1: -185.2, z0: -177.5, z1: -152.5 },
  // 땅을 맞출 범위: 광장 (z ≤ -150), 그 남쪽은 큰길 쪽 원래 땅으로 이어 붙인다
  box: { x0: -188, x1: -133, z0: -178, z1: -133 },
  stairCols: [-157.9, -149.8], // 계단 두 옹벽 사이 (이 안 격자점은 계단 단면을 따른다)
  // 동쪽 가 계단 (수치지형도 C039 …181, …182): 광장 → 동쪽 낮은 땅
  eastSteps: [{ pts: [[-133.9, -169.85], [-124.75, -170.6]], w: 3.6 }, { pts: [[-133.6, -163.4], [-124.15, -164.0]], w: 3.0 }],
};

// 대학본부 남서쪽 갈림목 (사용자 2026-12: "대학본부 앞 길도 도로와 연석이 어긋나서 연석이 도로 가운데까지 삐져나와").
// 근거: 수치지형도 37705063 도로경계 N3L_A0010000 와 V-World z19 항공사진.
//   - 큰길에서 북쪽 길(x -191.5)과 주차장 진입로가 갈라지는 곳은 서쪽 인도(x -197)부터 동쪽 비탈 풀밭까지 한 판 아스팔트 마당이고,
//     경계석은 북쪽 끝 둥근 머리(x -189.3 ~ -181.6, 남쪽 끝 z -148.4) 하나뿐이다. 그 머리 뒤로 서쪽 화단(westBed)이 이어진다.
//   - 게임은 OSM 두 길 사이 쐐기를 잔디 섬으로 두어, 두 길 경계석이 마당 한가운데서 뾰족하게 만났다.
//   - 진입로는 풀밭 가를 따라 북쪽으로 올라 x -178 에서 주차장에 든다 (OSM 선은 동쪽으로 3m 벗어나 x -173 으로 들어갔다).
// 쐐기는 아스팔트 채움(차도 띠보다 6mm 낮게, 차도 경계석은 비운다), 머리는 경계석 높이 섬.
const HQ_JUNCTION = {
  moves: [
    { from: [-182.0, -143.2], to: [-182.4, -143.6] },
    { from: [-177.4, -148.0], to: [-179.4, -148.8] }, // 진입로와 인도(횡단보도)가 함께 쓰는 점
    { from: [-173.1, -154.0], to: [-178.2, -154.0] },
    { from: [-173.4, -160.2], to: [-178.0, -160.0] }, // 진입로 끝 = 주차장 통로 가운데 점
  ],
  // 머리: 북쪽은 주차장 남쪽 가(z -154)까지 (그 사이 틈이 잔디 조각으로 남지 않게)
  island: [[-189.3, -154.0], [-189.3, -150.6], [-188.8, -149.5], [-187.7, -148.8], [-186.0, -148.4], [-184.2, -148.4],
    [-182.9, -148.8], [-182.0, -149.5], [-181.6, -150.6], [-181.4, -154.0]],
  fill: [[-190.6, -136.0], [-185.6, -138.0], [-183.6, -142.6], [-181.1, -147.4], [-180.8, -150.0], [-190.6, -150.0]],
};
export function planHqJunction(data) {
  const near = (p, q, e) => Math.hypot(p[0] - q[0], p[1] - q[1]) < e;
  const hit = (q) => data.roads.some((r) => !r.area && r.t === 'service' && r.pts.some((p) => near(p, q, 0.3)));
  if (!HQ_JUNCTION.moves.every((m) => hit(m.from))) return; // OSM 이 바뀌면 손대지 않는다
  for (const r of data.roads) {
    if (r.area) continue;
    for (const p of r.pts) for (const m of HQ_JUNCTION.moves) if (near(p, m.from, 0.3)) { p[0] = m.to[0]; p[1] = m.to[1]; }
  }
  data.islands = [...(data.islands || []), { pts: HQ_JUNCTION.island, flares: [{ pts: HQ_JUNCTION.fill, lift: -0.006 }] }];
}

// 계단 좌표: 가운데 선을 따라 v(아래로), 옆으로 u (동쪽 +)
function frame(P) {
  const [ax, az] = P.top, [bx, bz] = P.bot, L = Math.hypot(bx - ax, bz - az);
  const nx = (bx - ax) / L, nz = (bz - az) / L;
  return { x: ax, z: az, nx, nz, tx: nz, tz: -nx, L };
}
const W2 = (e, u, v) => [e.x + e.tx * u + e.nx * v, e.z + e.tz * u + e.nz * v];

// 계단 단면 높이 (v: 위 끝에서)
function profile(P) {
  const { v0, n, tread } = P.flight, r = (P.level - P.foot) / n;
  return (v) => (v < v0 ? P.level : v >= v0 + n * tread ? P.foot : P.level - r * (Math.floor((v - v0) / tread) + 1));
}

// 지형 메시 전에: 광장을 올리고, 계단 자리와 남쪽 가를 이어 붙이고, 대학본부 1층 바닥을 광장 위로
export function gradeHqPlaza(data, terrain) {
  const P = HQ_PLAZA, { nx, nz, step, x0, z0, h } = terrain, B = P.box;
  const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const writes = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) continue;
    const k = j * nx + i, dem = h[k];
    let y;
    if (z <= -150) y = P.level;
    else if (x > P.stairCols[0] && x < P.stairCols[1]) {
      // 계단 두 줄: 위 끝 판 밑 (-145) 은 광장보다 0.6m, 계단 발치 (-140) 는 발치보다 0.1m 낮게, 그 남쪽은 발치
      y = z <= -145 ? P.level - 0.6 : z <= -140 ? P.foot - 0.1 : P.foot;
    } else if (x <= P.stairCols[0]) y = P.level + (dem - P.level) * sm((z + 150) / 15); // 서쪽: 원래 땅(남서쪽이 높다)으로
    else y = z <= -145 ? P.level : P.level + (dem - P.level) * sm((z + 150) / 17); // 동쪽: 큰길 쪽 비탈
    writes.push([k, y]);
  }
  for (const [k, y] of writes) h[k] = y;
  for (const b of data.buildings) if (b.campus && b.name === P.building) b.base = P.level + P.floorUp;
  for (const s of P.eastSteps) data.roads.push({ t: 'steps', pts: s.pts, w: s.w, name: '대학본부 동쪽 계단' });
  const W = P.westBed;
  return { P, e: frame(P), keep: [keepPoly(P), [[W.x0 - 1, W.z0], [W.x1 + 1, W.z0], [W.x1 + 1, W.z1], [W.x0 - 1, W.z1]]] };
}

function keepPoly(P) {
  const e = frame(P), b = P.beds;
  return [W2(e, -P.w / 2 - b.west - 1, b.v0 - 2), W2(e, P.w / 2 + b.east + 1, b.v0 - 2), W2(e, P.w / 2 + b.east + 1, e.L + 1), W2(e, -P.w / 2 - b.west - 1, e.L + 1)];
}

// 계단, 위 끝 판, 발치 판, 양옆 화단(화강석 벽 + 철쭉), 꼭대기 화분. 걸을 수 있는 면과 충돌체를 함께 돌려준다
export function buildHqPlaza(G, terrain, opts = {}) {
  const group = new THREE.Group(), surfaces = [], colliders = [], props = [];
  if (!G) return { group, surfaces, colliders, props };
  const { P, e } = G, H = (x, z) => terrain.heightAt(x, z), prof = profile(P);
  const stone = [], wall = [], hedge = [], pots = [];
  const m4 = new THREE.Matrix4(), X = new THREE.Vector3(e.tx, 0, e.tz), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(e.nx, 0, e.nz);
  m4.makeBasis(X, Y, Z).setPosition(e.x, 0, e.z);
  // 상자: 계단 좌표 u0..u1, v0..v1, 높이 y0..y1
  const box = (list, u0, u1, v0, v1, y0, y1) => {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2);
    list.push(g.applyMatrix4(m4));
  };
  // 상자 밑 땅: 50cm 간격으로 가장 높은/낮은 곳
  const under = (u0, u1, v0, v1) => {
    let lo = Infinity, hi = -Infinity;
    const nu = Math.max(1, Math.ceil((u1 - u0) / 0.5)), nv = Math.max(1, Math.ceil((v1 - v0) / 0.5));
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const y = H(...W2(e, u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv)); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    return { lo, hi };
  };
  const surf = (u0, u1, v0, v1, y) => {
    const c = [W2(e, u0, v0), W2(e, u1, v0), W2(e, u1, v1), W2(e, u0, v1)];
    surfaces.push({ e, u0, u1, v0, v1, y, minx: Math.min(...c.map((p) => p[0])), maxx: Math.max(...c.map((p) => p[0])), minz: Math.min(...c.map((p) => p[1])), maxz: Math.max(...c.map((p) => p[1])) });
  };
  const hw = P.w / 2, L = 0.03, { v0, n, tread } = P.flight, vEnd = v0 + n * tread;
  // 위 끝 판 (광장 높이), 단, 발치 판
  const slabs = [[P.beds.v0, v0, P.level], ...Array.from({ length: n }, (_, k) => [v0 + k * tread, v0 + (k + 1) * tread, prof(v0 + k * tread + 0.01)]), [vEnd, e.L, P.foot]];
  for (const [a, b, y] of slabs) {
    const g = under(-hw, hw, a, b), top = Math.max(y, g.hi + 0.04) + L;
    box(stone, -hw, hw, a, b, g.lo - 0.4, top);
    surf(-hw, hw, a, b, top);
  }
  // 양옆 화단: 2m 토막마다 윗면을 그 밑 땅보다 30cm, 옆 계단보다 60cm 높게 (계단 따라 층층이 낮아지는 돌벽)
  const beds = [[-hw - P.beds.west, -hw], [hw, hw + P.beds.east]];
  for (const [u0, u1] of beds) {
    const segs = Math.ceil((P.beds.v1 - P.beds.v0) / 2);
    for (let s = 0; s < segs; s++) {
      const a = P.beds.v0 + (P.beds.v1 - P.beds.v0) * s / segs, b = P.beds.v0 + (P.beds.v1 - P.beds.v0) * (s + 1) / segs;
      const g = under(u0, u1, a, b), top = Math.max(g.hi + 0.3, prof(b) + 0.6, Math.min(prof(a), P.level) + 0.35);
      box(wall, u0, u1, a, b, g.lo - 0.4, top);
      // 철쭉 덩어리: 벽 안쪽 30cm 들여서, 계단 쪽은 낮게 둥글린 느낌으로 두 겹
      box(hedge, u0 + 0.3, u1 - 0.3, a + (s ? 0 : 0.3), b - (s === segs - 1 ? 0.3 : 0), top - 0.05, top + 0.45);
      box(hedge, u0 + 0.7, u1 - 0.7, a + 0.2, b - 0.2, top + 0.4, top + 0.62);
      const c = [W2(e, u0, a), W2(e, u1, a), W2(e, u1, b), W2(e, u0, b)];
      colliders.push({ pts: c, minx: Math.min(...c.map((p) => p[0])), maxx: Math.max(...c.map((p) => p[0])), minz: Math.min(...c.map((p) => p[1])), maxz: Math.max(...c.map((p) => p[1])), top: top + 0.5 });
    }
  }
  // 서쪽 옹벽 화단: 5m 토막마다 윗면을 그 밑 땅보다 30cm 위
  {
    const W = P.westBed, segs = Math.ceil((W.z1 - W.z0) / 5);
    for (let s = 0; s < segs; s++) {
      const za = W.z0 + (W.z1 - W.z0) * s / segs, zb = W.z0 + (W.z1 - W.z0) * (s + 1) / segs;
      let lo = Infinity, hi = -Infinity;
      for (let x = W.x0; x <= W.x1 + 1e-6; x += 0.5) for (let z = za; z <= zb + 1e-6; z += 0.5) { const y = H(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const top = Math.max(hi + 0.3, P.level + 0.3);
      const g = new THREE.BoxGeometry(W.x1 - W.x0, top - lo + 0.4, zb - za); g.translate((W.x0 + W.x1) / 2, (top + lo - 0.4) / 2, (za + zb) / 2); wall.push(g);
      const hg = new THREE.BoxGeometry(W.x1 - W.x0 - 0.6, 0.5, zb - za - (s === 0 || s === segs - 1 ? 0.3 : 0)); hg.translate((W.x0 + W.x1) / 2, top + 0.2, (za + zb) / 2); hedge.push(hg);
      const c = [[W.x0, za], [W.x1, za], [W.x1, zb], [W.x0, zb]];
      colliders.push({ pts: c, minx: W.x0, maxx: W.x1, minz: za, maxz: zb, top: top + 0.5 });
    }
  }
  // 꼭대기 양옆 큰 화분 (돌 화분에 둥근 관목)
  for (const u of [-hw + 0.9, hw - 0.9]) {
    const [x, z] = W2(e, u, P.beds.v0 - 1.1), y = H(x, z);
    const g = new THREE.CylinderGeometry(0.75, 0.55, 0.7, 20); g.translate(x, y + 0.35, z); pots.push(g);
    const s = new THREE.SphereGeometry(0.72, 12, 9); s.scale(1, 0.7, 1); s.translate(x, y + 0.85, z); hedge.push(s);
    props.push({ x, z, r: 0.8, h: 1.2 });
  }
  const add = (list, mat, name) => {
    if (!list.length) return;
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
    m.name = name; m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows;
    group.add(m);
  };
  add(stone, new THREE.MeshStandardMaterial({ color: '#c6c2b8', roughness: 0.85 }), '계단');
  add(wall, new THREE.MeshStandardMaterial({ color: '#bfb6a2', roughness: 0.8 }), '화단 벽');
  add(hedge, new THREE.MeshStandardMaterial({ color: '#3f6435', roughness: 0.95 }), '철쭉');
  add(pots, new THREE.MeshStandardMaterial({ color: '#b9b3a6', roughness: 0.7 }), '화분');
  return { group, surfaces, colliders, props };
}
