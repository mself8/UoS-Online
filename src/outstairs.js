// 바깥 계단: 땅에서 건물 받침 지붕(위층 마당) 높이로 곧게 오르는 넓은 계단, 위 끝 층계참, 그 옆 보행 데크.
// 100주년기념관 동쪽 (사용자 2026-12: "오른쪽은 건물이 아니라 그 위층으로 연결되는 외부 계단"):
//   학교 캠퍼스맵 37번 사진 1 (정문 쪽 높은 곳에서 북쪽): 동쪽 길 횡단보도 옆에서 북쪽으로 받침 지붕까지 곧게 오르는 계단,
//   바깥(동쪽)은 계단 따라 비스듬한 흰 옆벽 위 금속 난간. 사진 2: 위에서 북쪽으로 검은 난간 데크가 이어진다.
//   수치지형도 37705063 계단 면 C039 …000148 (폭 7.8m) (-324.2,-94.8)(-316.6,-95.3)(-315.4,-79.0)(-323.1,-78.5),
//   그 동쪽·북쪽 콘크리트 구조물 G003 …000469 (x -316.5..-312.5, z -114..-82) = 데크.
// 높이: 아래 끝은 땅, 위 끝은 건물 받침(OSM 원래 건물, id > 0) 지붕. 열린 가장자리에는 얇은 충돌 벽을 두어
// 떨어지거나 옆·아래에서 들어오지 않게 한다 (걸을 수 있는 면은 높이만 보고 고르기 때문).
import * as THREE from 'three';

export const OUT_STAIRS = [
  {
    name: '100주년기념관 동쪽 바깥 계단', building: '100주년 기념관',
    a: [-319.25, -78.75], b: [-320.4, -95.05], w: 7.7, // 아래 끝 가운데, 위 끝 가운데(건물 면), 폭
    wall: 1, landing: 1.8,                              // 옆벽 쪽 (+1: 오르는 방향 오른쪽 = 동쪽), 위 층계참 깊이
    deck: [[-316.6, -93.2], [-312.9, -93.4], [-313.5, -114.0], [-317.7, -113.8]], // 남동 → 북동 → 북서 (서쪽은 건물)
  },
  {
    // 음악관 로비 (refs/music_front23.jpg 고해상도, 위키미디어 2026 사진): 금속판 덩어리 북쪽 벽을 따라 앞 길에서 로비 안쪽으로 곧게 오르는
    // 넓은 계단, 북쪽 가에 계단 따라 비스듬한 짙은 회색 낮은 벽(난간 없음). 위 끝은 로비 북쪽 절반을 덮은 2층 테라스
    // (1층 유리 현관의 지붕: 두꺼운 짙은 회색 앞판, 앞 가장자리에 유리 난간). 자리는 music.js 의 정면 틀 (s, d) 로 잰 값:
    // 계단 s 18.45 ~ 21.35, d -1.6 ~ 5.8, 테라스 s 9.4 ~ 18.45, d -0.3 ~ 6, 유리 난간 s 11 ~ 18.45
    name: '음악관 로비 바깥 계단', building: '음악관', rise: 3.6,
    a: [244.26, -40.26], b: [251.26, -37.84], w: 2.9, wall: -1, landing: 1.2,
    wallColor: '#55585c', wallH: 1.0, rail: false,
    deck: [[251.92, -39.14], [245.97, -41.2], [248.93, -49.76], [254.88, -47.69]], // 뒤 남 → 앞 남 → 앞 북 → 뒤 북
    deckRails: [[[245.97, -41.2], [248.41, -48.24]]], deckGlass: true, deckCols: false, deckColor: '#4f5256', deckTh: 0.9,
  },
  {
    // 법학관 구름다리 서쪽 잔디 비탈의 벽돌 계단 (캠퍼스맵 20번 사진 1, 위키미디어 '서울시립대학교 법학관.jpg' 2011): 다리 머리 옆에서
    // 다리 서쪽 난간 바로 바깥을 따라 남쪽으로, 다리 밑 깎인 길(roadcut.js)로 내려간다. 붉은 벽돌 디딤판, 서쪽은 잔디.
    // 항공사진에는 나무 그늘에 가려 보이지 않아 자리는 사진(다리 난간 바로 옆, 다리 머리에서 길까지)으로 둔 것
    name: '법학관 구름다리 서쪽 계단', topGround: true,
    a: [-205.3, 51.4], b: [-205.3, 44.0], w: 2.4, wall: -1, landing: 0.6, rail: false,
    treadColor: '#ad6f5c',
  },
];

const RISE = 0.165;

export function planOutStairs(data, terrain, roofTop) {
  const out = [];
  for (const S of OUT_STAIRS) {
    // rise: 위 끝 = 건물 1층 바닥 + rise (받침 지붕이 아니라 2층 테라스로 오르는 계단)
    // topGround: 위 끝 = b 의 땅 (비탈 위아래를 잇는 계단)
    const bb = S.rise != null ? data.buildings.find((o) => o.name === S.building && o.campus) : null;
    const y1 = S.topGround ? terrain.heightAt(...S.b) : S.rise != null ? (bb ? (bb.base ?? bb.y0) + S.rise : NaN) : roofTop(S.building);
    if (!Number.isFinite(y1)) continue;
    const [ax, az] = S.a, [bx, bz] = S.b, L = Math.hypot(bx - ax, bz - az);
    const d = [(bx - ax) / L, (bz - az) / L], n = [-d[1], d[0]]; // 오르는 방향, 오른쪽
    const y0 = terrain.heightAt(ax, az);
    if (y1 - y0 < 1) continue;
    const steps = Math.max(2, Math.round((y1 - y0) / RISE));
    const P = (s, v) => [ax + d[0] * s + n[0] * v, az + d[1] * s + n[1] * v];
    const box = (pts, pad) => { const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); return [[Math.min(...xs) - pad, Math.min(...zs) - pad], [Math.max(...xs) + pad, Math.min(...zs) - pad], [Math.max(...xs) + pad, Math.max(...zs) + pad], [Math.min(...xs) - pad, Math.max(...zs) + pad]]; };
    const foot = [P(0, -S.w / 2), P(0, S.w / 2), P(L, S.w / 2), P(L, -S.w / 2)];
    out.push({ S, L, d, n, y0, y1, steps, P, keep: [box(foot, 1), ...(S.deck ? [box(S.deck, 1)] : [])] });
  }
  return out;
}

export function buildOutStairs(plans, terrain, opts = {}) {
  const group = new THREE.Group(), surfaces = [], colliders = [];
  const shadow = (m) => { m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; return m; };
  const stone = new THREE.MeshStandardMaterial({ color: '#c9c6bf', roughness: 0.85 });
  const white = new THREE.MeshStandardMaterial({ color: '#e9e8e4', roughness: 0.7 });
  const conc = new THREE.MeshStandardMaterial({ color: '#bdbab3', roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.5, metalness: 0.6 });
  const glassRail = new THREE.MeshStandardMaterial({ color: '#b9cbd2', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.35, depthWrite: false });
  const wallC = (pts, top, name) => {
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    colliders.push({ pts, minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs), top, name });
  };
  const thin = (A, B, t) => { const dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * t / 2, nz = dx / l * t / 2; return [[A[0] - nx, A[1] - nz], [B[0] - nx, B[1] - nz], [B[0] + nx, B[1] + nz], [A[0] + nx, A[1] + nz]]; };
  for (const T of plans || []) {
    const { S, L, d, n, y0, y1, steps, P } = T, w = S.w, hw = w / 2, rise = (y1 - y0) / steps;
    const run = (L - S.landing) / (steps - 1);
    const pos = { stone: [], white: [], conc: [], metal: [], deck: [] };
    const wallM = S.wallColor ? new THREE.MeshStandardMaterial({ color: S.wallColor, roughness: 0.75 }) : white, wh = S.wallH ?? 0.15;
    const treadM = S.treadColor ? new THREE.MeshStandardMaterial({ color: S.treadColor, roughness: 0.85 }) : stone;
    const deckM = S.deckColor ? new THREE.MeshStandardMaterial({ color: S.deckColor, roughness: 0.75 }) : conc;
    const tri = (arr, a, b, c) => arr.push(...a, ...b, ...c);
    const quad = (arr, a, b, c, e) => { tri(arr, a, b, c); tri(arr, a, c, e); };
    const V = (s, v, y) => { const [x, z] = P(s, v); return [x, y, z]; };
    // 계단 덩어리: 단마다 디딤판, 챌판, 양옆면 (밑은 땅 아래까지)
    let minG = Infinity;
    for (let s = 0; s <= L; s += 1) for (const v of [-hw, 0, hw]) minG = Math.min(minG, terrain.heightAt(...P(s, v)));
    const yb = minG - 0.4;
    const e = { x: P(0, -hw)[0], z: P(0, -hw)[1], tx: n[0], tz: n[1], nx: d[0], nz: d[1] }; // 면: u 가로(0..w), v 오르는 쪽
    let prevY = y0;
    for (let k = 0; k < steps; k++) {
      const s0 = k * run, s1 = k === steps - 1 ? L : (k + 1) * run;
      let gmax = -Infinity; // 디딤판 밑 땅이 더 높으면(아래 끝 땅이 고르지 않다) 그 위로
      for (const ss of [s0, (s0 + s1) / 2, s1]) for (let v = -hw; v <= hw + 1e-6; v += hw / 4) gmax = Math.max(gmax, terrain.heightAt(...P(ss, v)));
      const y = Math.max(y0 + rise * (k + 1), gmax + 0.04);
      quad(pos.stone, V(s0, -hw, y), V(s0, hw, y), V(s1, hw, y), V(s1, -hw, y));          // 디딤판 (위를 본다)
      quad(pos.stone, V(s0, -hw, prevY), V(s0, hw, prevY), V(s0, hw, y), V(s0, -hw, y));  // 챌판
      quad(pos.stone, V(s0, -hw, yb), V(s0, -hw, y), V(s1, -hw, y), V(s1, -hw, yb));      // 왼쪽 옆면
      quad(pos.stone, V(s1, hw, yb), V(s1, hw, y), V(s0, hw, y), V(s0, hw, yb));          // 오른쪽 옆면
      surfaces.push({ e, u0: 0, u1: w, v0: s0, v1: s1, y: y + 0.01, minx: Math.min(...[P(s0, -hw), P(s1, hw), P(s0, hw), P(s1, -hw)].map((p) => p[0])) - 0.5, maxx: Math.max(...[P(s0, -hw), P(s1, hw), P(s0, hw), P(s1, -hw)].map((p) => p[0])) + 0.5, minz: Math.min(...[P(s0, -hw), P(s1, hw), P(s0, hw), P(s1, -hw)].map((p) => p[1])) - 0.5, maxz: Math.max(...[P(s0, -hw), P(s1, hw), P(s0, hw), P(s1, -hw)].map((p) => p[1])) + 0.5 });
      prevY = y;
    }
    // 옆벽 (흰, 두께 0.25): 계단 코 선을 따라 비스듬히, 디딤판 위 0.15. 층계참 앞에서 끝난다 (데크로 이어지는 곳)
    const ws = S.wall * (hw + 0.125), sEnd = L - S.landing;
    const W = 0.25, segs = Math.ceil(sEnd / 0.5);
    for (let i = 0; i < segs; i++) {
      const s0 = sEnd * i / segs, s1 = sEnd * (i + 1) / segs;
      const t0 = y0 + (s0 / sEnd) * (y1 - y0 - rise) + rise + wh, t1 = y0 + (s1 / sEnd) * (y1 - y0 - rise) + rise + wh;
      for (const side of [-1, 1]) {
        const v = ws + side * W / 2;
        quad(pos.white, V(s0, v, yb), V(s1, v, yb), V(s1, v, t1), V(s0, v, t0));
      }
      quad(pos.white, V(s0, ws - W / 2, t0), V(s1, ws - W / 2, t1), V(s1, ws + W / 2, t1), V(s0, ws + W / 2, t0));
    }
    quad(pos.white, V(0, ws - W / 2, yb), V(0, ws - W / 2, y0 + rise + wh), V(0, ws + W / 2, y0 + rise + wh), V(0, ws + W / 2, yb));
    // 난간: 옆벽 위 기둥과 손잡이 (rail: false 면 낮은 벽만)
    const railH = 0.95;
    if (S.rail !== false) for (let s = 0.3; s < sEnd; s += 1.6) {
      const t = y0 + (s / sEnd) * (y1 - y0 - rise) + rise + 0.15;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, railH, 0.05), metal); post.position.set(...V(s, ws, t + railH / 2)); group.add(post);
    }
    if (S.rail !== false) {
      const A = V(0, ws, y0 + rise + 0.15 + railH), B = V(sEnd, ws, y1 + 0.15 + railH);
      const len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 6), metal);
      bar.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
      bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize());
      group.add(bar);
    }
    wallC(thin(P(0, ws), P(sEnd, ws), 0.3), y1 + 1.1, S.name);
    // 데크: 위 끝 높이 판(두께 0.35), 바깥 두 변에 검은 난간(살), 동쪽 가장자리 밑 기둥
    if (S.deck) {
      const D = S.deck, top = y1 + 0.02, th = S.deckTh ?? 0.35;
      quad(pos.conc, [D[0][0], top, D[0][1]], [D[1][0], top, D[1][1]], [D[2][0], top, D[2][1]], [D[3][0], top, D[3][1]]); // 윗면 (위를 본다)
      quad(pos.conc, [D[0][0], top - th, D[0][1]], [D[3][0], top - th, D[3][1]], [D[2][0], top - th, D[2][1]], [D[1][0], top - th, D[1][1]]);
      for (const [i, j] of [[0, 1], [1, 2]]) { const A = D[i], B = D[j]; quad(S.deckColor ? pos.deck : pos.conc, [A[0], top - th, A[1]], [B[0], top - th, B[1]], [B[0], top, B[1]], [A[0], top, A[1]]); }
      // 난간: deckRails [[A, B] …] (없으면 바깥 두 변). deckGlass 면 유리 판과 위 손잡이, 아니면 검은 살
      for (const [A, B] of S.deckRails || [[D[0], D[1]], [D[1], D[2]]]) {
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
        if (S.deckGlass) {
          const gp = new THREE.Mesh(new THREE.BoxGeometry(len, 1.0, 0.03), glassRail); gp.position.set((A[0] + B[0]) / 2, top + 0.55, (A[1] + B[1]) / 2); gp.rotation.y = -ang; group.add(gp);
          const hr = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.07), metal); hr.position.set((A[0] + B[0]) / 2, top + 1.07, (A[1] + B[1]) / 2); hr.rotation.y = -ang; group.add(hr);
          for (let t = 0; t <= len + 1e-6; t += len / Math.max(1, Math.round(len / 1.5))) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.07, 0.05), metal); po.position.set(A[0] + (B[0] - A[0]) * t / len, top + 0.535, A[1] + (B[1] - A[1]) * t / len); group.add(po); }
          wallC(thin(A, B, 0.3), top + 1.1, S.name);
          continue;
        }
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.06), metal);
        rail.position.set((A[0] + B[0]) / 2, top + 1.05, (A[1] + B[1]) / 2); rail.rotation.y = -ang; group.add(rail);
        const nb = Math.max(2, Math.round(len / 0.12));
        const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 1.05, 0.025), metal, nb + 1);
        const m = new THREE.Matrix4();
        for (let k = 0; k <= nb; k++) { const t = k / nb; m.makeTranslation(A[0] + (B[0] - A[0]) * t, top + 0.525, A[1] + (B[1] - A[1]) * t); bars.setMatrixAt(k, m); }
        group.add(bars);
        wallC(thin(A, B, 0.3), top + 1.1, S.name);
      }
      // 기둥 (동쪽 가장자리 안쪽 0.4m, 5m 마다). deckCols: false 면 없음 (음악관 테라스는 1층 유리 현관 위)
      const A = D[1], B = D[2], len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (S.deckCols !== false) for (let s = 1; s < len; s += 5) {
        const t = s / len, x = A[0] + (B[0] - A[0]) * t - 0.4, z = A[1] + (B[1] - A[1]) * t, g = terrain.heightAt(x, z);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, top - th - g + 0.2, 10), conc);
        col.position.set(x, (top - th + g - 0.2) / 2, z); group.add(shadow(col));
      }
      // 걸을 수 있는 면: 데크를 서쪽 변(0→3) 방향 네모로
      const ux = D[3][0] - D[0][0], uz = D[3][1] - D[0][1], ul = Math.hypot(ux, uz), tx = -uz / ul, tz = ux / ul;
      const wid = Math.min(Math.abs((D[1][0] - D[0][0]) * tx + (D[1][1] - D[0][1]) * tz), Math.abs((D[2][0] - D[3][0]) * tx + (D[2][1] - D[3][1]) * tz));
      const xs = D.map((p) => p[0]), zs = D.map((p) => p[1]);
      surfaces.push({ e: { x: D[0][0], z: D[0][1], tx: Math.sign(tx * (D[1][0] - D[0][0]) + tz * (D[1][1] - D[0][1])) * tx, tz: Math.sign(tx * (D[1][0] - D[0][0]) + tz * (D[1][1] - D[0][1])) * tz, nx: ux / ul, nz: uz / ul }, u0: 0, u1: wid, v0: 0, v1: ul, y: top, minx: Math.min(...xs) - 0.5, maxx: Math.max(...xs) + 0.5, minz: Math.min(...zs) - 0.5, maxz: Math.max(...zs) + 0.5 });
    }
    for (const [k, mat] of [['stone', treadM], ['white', wallM], ['conc', conc], ['deck', deckM]]) {
      if (!pos[k].length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos[k], 3));
      g.computeVertexNormals();
      const mesh = shadow(new THREE.Mesh(g, mat)); mesh.material.side = THREE.DoubleSide; mesh.name = `${S.name} ${k}`;
      group.add(mesh);
    }
  }
  return { group, surfaces, colliders };
}
