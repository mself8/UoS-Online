// 길 안내: 걸을 수 있는 길(보도, 계단, 다리, 광장 둘레, 차도 가장자리) 그래프에서 A* 최단 경로.
// 땅 위 화살표 띠, 미니맵과 큰 지도의 선, 남은 거리와 걷는 시간을 game.js 가 이 결과로 그린다.
import * as THREE from 'three';
import { crossesFence } from './fences.js';

// 걸을 수 있는 길과 걷기 비용 배율 (보도를 조금 더 좋아하게)
export const COST = {
  footway: 1, pedestrian: 1, path: 1.05, cycleway: 1.05, steps: 1.15, living_street: 1.05, track: 1.1,
  service: 1.15, residential: 1.15, unclassified: 1.15, tertiary: 1.2, secondary: 1.25, secondary_link: 1.25,
  // big: 큰길 차도(secondary·tertiary) 선 위를 걷는 비용. 0 이면 차도 선은 길망에 넣지 않는다 → 그 옆 인도로 걷고 횡단보도(OSM 건널목 길)로 건넌다.
  //   (회기역 → 학교 길이 망우로 왕복 6차로를 횡단보도 없는 x -110 에서 비스듬히 건넜다. 항공사진 횡단보도는 x -52. 빼도 갈 수 있는 곳은 그대로:
  //   출입구·바깥 점 72곳 사이 666 길 중 못 가는 길 0, 전체 길이 +1.6% (아래 onBig 까지), 따릉이 대여소 사이 156 길 그대로). 위 tertiary·secondary 값은 길 이름 찾기(twin.js)에 쓴다
  big: 0,
};
const BIG_ROAD = new Set(['secondary', 'secondary_link', 'tertiary', 'tertiary_link']);
export const WALK_SPEED = 1.25; // m/s (걸어서 몇 분)
// 길찾기에만 쓰는 이음: 창의혁신관 서쪽 주차장. 북쪽 순환로 위 주차장 입구(횡단보도 자리, 길 점 (-56.0, -224.1))에서 통로(차 칸 줄 사이, x -53) 를
// 따라 남쪽 끝 시대융합관 동쪽 보도 (-59.5, -201.5, world.js ROAD_FIX) 까지 (OSM 에 주차장 안 길이 없어 과학기술관 → 창의혁신관이 대학본부를 한 바퀴 돌았다)
const LINKS = [[[-56.0, -224.1], [-53.0, -219.0], [-53.0, -203.5], [-59.5, -201.5]],
  // 대학본부 앞: 서쪽 옹벽 위 보도(hqplaza.js westBed, 광장 높이)에서 동쪽 주차장 통로 서쪽 끝으로 (둘 다 광장 높이, 경계석 없음)
  [[-186.65, -160.0], [-181.0, -159.8]]];

export class Router {
  // cost: 길 종류마다 걷기 비용 배율 (없거나 0 이면 그 길은 안 걷는다. 예: 계단 없는 길 = { ...COST, steps: 0 })
  constructor(data, world, cost = COST) {
    const X = [], Z = [], adj = [], key = new Map(), deck = new Set(); // deck: 다리 판 위 점 (밑 길과 높이가 달라 지름길로 잇지 않는다)
    const node = (x, z) => {
      const k = `${Math.round(x * 2)},${Math.round(z * 2)}`;
      let i = key.get(k);
      if (i === undefined) { i = X.length; X.push(x); Z.push(z); adj.push([]); key.set(k, i); }
      return i;
    };
    const link = (a, b, f) => {
      if (a === b) return;
      const d = Math.hypot(X[a] - X[b], Z[a] - Z[b]) * f;
      adj[a].push([b, d]); adj[b].push([a, d]);
    };
    const solid = (x, z) => { const c = world.isBlocked(x, z, 0); return !!c && !c.prop && !c.water; };
    // 건물 벽을 뚫고 가는 길 토막(OSM 건물 통로, 건물 벽에 붙은 광장 둘레 등)은 20배로 친다: 다른 길이 있으면 돌아가고, 없을 때만 쓴다
    //   (사용자 2026-12-09 "막혀서 g 했을 때 못 가는 경우": 자동 따라가기가 정보기술관을 가로지르는 OSM 통로에서 벽에 막혔다)
    const walled = (ax, az, bx, bz) => {
      const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
      let k = 0;
      for (let s = 1; s < n; s++) if (solid(ax + (bx - ax) * s / n, az + (bz - az) * s / n) && ++k >= 2) return true;
      return false;
    };
    for (const r of data.roads) {
      const f = BIG_ROAD.has(r.t) && cost.big !== undefined ? cost.big : cost[r.t];
      if (!f || r.pts.length < 2) continue;
      const pts = r.area ? [...r.pts, r.pts[0]] : r.pts; // 광장은 둘레를 걷는다
      // 긴 구간은 8m 마다 점을 넣는다 (길 한가운데서도 가까운 점이 잡히게)
      let prev = node(...pts[0]);
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8));
        for (let k = 1; k <= n; k++) { const id = node(ax + (bx - ax) * k / n, az + (bz - az) * k / n); link(prev, id, !r.br && walled(X[prev], Z[prev], X[id], Z[id]) ? f * 20 : f); prev = id; if (r.br) deck.add(id); } // 다리 판(구름다리)은 벽 검사 없이
      }
      if (r.br) deck.add(node(...pts[0]));
    }
    // 격자 (가까운 점 찾기)
    const C = 8, cell = new Map();
    for (let i = 0; i < X.length; i++) { const k = `${Math.floor(X[i] / C)},${Math.floor(Z[i] / C)}`; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); }
    const near = (x, z, R) => {
      const out = [], q = Math.ceil(R / C), cx = Math.floor(x / C), cz = Math.floor(z / C);
      for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) {
        const L = cell.get(`${cx + a},${cz + b}`);
        if (L) for (const i of L) { const d = Math.hypot(X[i] - x, Z[i] - z); if (d <= R) out.push([d, i]); }
      }
      return out.sort((p, q2) => p[0] - q2[0]);
    };
    const clear = (x0, z0, x1, z1) => {
      if (crossesFence(x0, z0, x1, z1)) return false; // 길가 울타리 (fences.js, 얇아서 1m 검사로는 못 본다)
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1);
      for (let s = 1; s < n; s++) if (solid(x0 + (x1 - x0) * s / n, z0 + (z1 - z0) * s / n)) return false;
      return true;
    };
    // 게임 중 출발·도착점을 길에 이을 때 (cands, route): 0.25m 마다 보고, 난간·주차한 차 같은 소품(몸 반지름만큼)도 막힘,
    //   바닥 높이(데크·계단·육교 포함, 지금 높이에서 이어지는 면)가 한 칸에 0.6m 넘게 바뀌어도 막힘. y0 = 출발 높이(육교 위인지 밑인지), y1 = 닿을 길 점 높이
    //   (사용자 2026-12-09 자동 따라가기 막힘: 1m 마다 보면 두께 0.4m 계단 옆벽을 건너뛰었고, 육교 위에서 밑 길에, 경사로 난간 안에서 난간 너머 길에 이었다.
    //   길망을 만들 때는 예전 1m 그대로 = 불러오기 시간 그대로)
    const propNear = (x, z) => { for (const c of world.grid.query(x, z, 0.3)) if (c.prop && x > c.minx - 0.3 && x < c.maxx + 0.3 && z > c.minz - 0.3 && z < c.maxz + 0.3) return true; return false; };
    // 물: 길망은 다리 때문에 물을 지나갈 수 있게 만들지만(solid), 길에 이을 때는 물 위도 막힘 (다리 판은 수면 +0.57m 이상이라 충돌체 윗면(수면 +0.5m)보다 높아 지나간다).
    //   (하늘못: 학생회관·창공관에서 가면 마지막 토막이 못 위를 곧게 지나가 물가에서 멈췄다)
    const stop = (x, z, h) => { const c = world.isBlocked(x, z, 0); return !!c && !c.prop && (!c.water || h < c.top); };
    const sight = (x0, z0, x1, z1, y0, y1) => {
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25);
      let h = world.groundAt(x0, z0, y0);
      for (let s = 1; s <= n; s++) {
        const x = x0 + (x1 - x0) * s / n, z = z0 + (z1 - z0) * s / n, h2 = world.groundAt(x, z, h);
        if ((s < n && (stop(x, z, h2) || propNear(x, z))) || Math.abs(h2 - h) > 0.6) return false;
        h = h2;
      }
      return y1 === undefined || Math.abs(h - y1) < 0.6;
    };
    const nodeY = (i) => world.groundAt(X[i], Z[i], deck.has(i) ? 1e9 : undefined); // 다리 판 위 점은 판 높이
    // 길찾기에만 쓰는 이음 (땅에 길을 그리면 주차 칸 따위가 비켜 사라지는 곳)
    for (const L of LINKS) for (let i = 1; i < L.length; i++) link(node(...L[i - 1]), node(...L[i]), 1.1);
    // 광장·인도 면 안은 가로질러 걷는다: 면 안(둘레 포함) 길 점끼리 20m 안이면, 곧은 선이 면 밖으로 나가지 않고 막힌 데가 없을 때 잇는다
    // (길게 가로지를 땐 점 여럿을 거친다. 40m 로 잇던 첫 판은 길망 만들기가 0.3초 → 2초).
    // 예전엔 면을 둘레로만 걸어, 대강당 남쪽 광장 안을 지나는 길에서 건너편 둘레로 못 건너가 광장을 앞뒤로 지그재그로 돌았다 (회기역 → 대강당)
    const inPoly = (x, z, P) => {
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, zi] = P[i], [xj, zj] = P[j];
        if ((zi > z) !== (zj > z) && x < xi + (z - zi) * (xj - xi) / (zj - zi)) c = !c;
      }
      return c;
    };
    const edgeDist = (x, z, P) => {
      let m = Infinity;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [ax, az] = P[j], [bx, bz] = P[i], ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1e-9;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L));
        m = Math.min(m, Math.hypot(x - ax - ex * t, z - az - ez * t));
      }
      return m;
    };
    const onArea = (x, z, P, tol) => inPoly(x, z, P) || edgeDist(x, z, P) < tol;
    // 두 토막이 서로 가로지르나 (끝이 닿는 것은 아님)
    const cross = (ax, az, bx, bz, P) => {
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [cx, cz] = P[j], [dx, dz] = P[i];
        const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
        if ((d1 > 1e-6) === (d2 > 1e-6) || Math.abs(d1) < 1e-6 || Math.abs(d2) < 1e-6) continue;
        const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
        if ((d3 > 1e-6) !== (d4 > 1e-6) && Math.abs(d3) > 1e-6 && Math.abs(d4) > 1e-6) return true;
      }
      return false;
    };
    for (const r of data.roads) {
      const f = cost[r.t];
      if (!r.area || !f || r.pts.length < 3) continue;
      const P = r.pts;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const ids = [];
      for (let cx = Math.floor((x0 - 1) / C); cx <= Math.floor((x1 + 1) / C); cx++) for (let cz = Math.floor((z0 - 1) / C); cz <= Math.floor((z1 + 1) / C); cz++) {
        for (const i of cell.get(`${cx},${cz}`) || []) if (onArea(X[i], Z[i], P, 0.6)) ids.push(i);
      }
      ids.sort((p, q) => X[p] - X[q]);
      for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
        const i = ids[a], j = ids[b];
        if (X[j] - X[i] > 20) break;
        const d = Math.hypot(X[i] - X[j], Z[i] - Z[j]);
        if (d < 0.5 || d > 20 || adj[i].some(([k]) => k === j)) continue;
        const ux = (X[j] - X[i]) / d, uz = (Z[j] - Z[i]) / d, e = Math.min(0.7, d / 3);
        if (!onArea((X[i] + X[j]) / 2, (Z[i] + Z[j]) / 2, P, 0.3)) continue;
        if (cross(X[i] + ux * e, Z[i] + uz * e, X[j] - ux * e, Z[j] - uz * e, P)) continue;
        if ((deck.has(i) || deck.has(j)) && Math.abs(nodeY(i) - nodeY(j)) > 0.6) continue; // 다리 판 위 점과 밑 광장 (법학관 구름다리 끝)
        if (clear(X[i], Z[i], X[j], Z[j])) link(i, j, f);
      }
    }
    // 지름길: 길 점마다 12m 안에서 곧게 닿는 다른 길 점 가까운 6개에 잇는다 (길 밖이라 1.25배). OSM 에서 서로 엇갈리는데 점을 같이 안 쓰는 길
    //   (광장 둘레와 보도 등), 몇 m 떨어져 나란한 길, 잔디·마당을 가로지르는 짧은 길을 잇는다. 사용자 2026-12-08 "길 찾기 할 때 돌아가는 경우"
    //   (대강당 → 자연과학관 안내 269m, 실제 걸을 수 있는 길 약 50m). 물(하늘못)은 건너지 않는다.
    //   다리 판 위 점은 잇지 않고(밑을 지나는 길과 겹쳐 보인다), 1m 에 0.6m 넘게 오르내리는 비탈(옹벽·축대)은 건너지 않는다
    //   계단 없는 길(cost.steps 0)에서는 잇지 않는다 (지름길이 계단 옆 비탈로 계단을 대신할 수 있다)
    const wall = (x, z) => !!world.isBlocked(x, z, 0) && !world.isBlocked(x, z, 0).prop;
    const hAt = (x, z) => world.groundAt(x, z); // 데크·계단 높이까지 (땅 높이만 보던 때는 3m 높이 연못 데크 위 길과 밑 길을 난간 너머로 이었다. 사용자 2026-12-09 기숙사 → 정보기술관 막힘)
    const open = (x0, z0, x1, z1) => {
      if (crossesFence(x0, z0, x1, z1)) return false; // 길가 울타리 (fences.js)
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1);
      let h = hAt(x0, z0);
      for (let s = 1; s <= n; s++) {
        const x = x0 + (x1 - x0) * s / n, z = z0 + (z1 - z0) * s / n, h2 = hAt(x, z);
        if (Math.abs(h2 - h) > 0.6 || (s < n && wall(x, z))) return false;
        h = h2;
      }
      return true;
    };
    // 큰길 차도 위 점 (cost.big 0 일 때): 차도 한가운데까지 들어온 골목 끝 같은 점. 지름길로 잇지 않는다
    //   (청량리역 → 정문 길이 전농로31길 끝(정문 앞 오거리 한가운데)에서 건너편 서울시립대로 갈래 끝으로 건너뛰어 횡단보도 없이 오거리를 가로질렀다)
    const onBig = new Uint8Array(X.length);
    if (cost.big === 0) for (const r of data.roads) {
      if (!BIG_ROAD.has(r.t) || r.area || r.pts.length < 2) continue;
      const hw = (r.w || 7) / 2 - 0.5;
      for (let s = 1; s < r.pts.length; s++) {
        const [ax, az] = r.pts[s - 1], [bx, bz] = r.pts[s], ex = bx - ax, ez = bz - az, LL = ex * ex + ez * ez || 1e-9;
        for (const [, i] of near((ax + bx) / 2, (az + bz) / 2, Math.sqrt(LL) / 2 + hw)) {
          const t = Math.max(0, Math.min(1, ((X[i] - ax) * ex + (Z[i] - az) * ez) / LL));
          if (Math.hypot(X[i] - ax - ex * t, Z[i] - az - ez * t) < hw) onBig[i] = 1;
        }
      }
    }
    const N0 = X.length;
    if (cost.steps) for (let i = 0; i < N0; i++) {
      let k = 0;
      if (onBig[i]) continue;
      for (const [d, j] of near(X[i], Z[i], 12)) {
        if (k >= 6) break;
        if (j === i || d < 0.01 || deck.has(i) || deck.has(j) || onBig[j]) continue;
        if (adj[i].some(([q]) => q === j)) { k++; continue; }
        if (!open(X[i], Z[i], X[j], Z[j])) continue;
        link(i, j, 1.25); k++;
      }
    }
    // 끊긴 끝점(이웃 하나)은 5m 안의 다른 길 점에 잇는다 (OSM 에서 살짝 떨어진 이음매)
    for (let i = 0; i < X.length; i++) {
      if (adj[i].length !== 1 || onBig[i]) continue;
      for (const [d, j] of near(X[i], Z[i], 5)) {
        if (j === i || adj[i].some(([k]) => k === j) || d < 0.01 || onBig[j]) continue;
        if (!clear(X[i], Z[i], X[j], Z[j]) || Math.abs(nodeY(i) - nodeY(j)) > 0.6) continue; // 높이가 다르면 잇지 않는다 (법학관 구름다리 끝 = 2층 문을 3.5m 밑 길에 이었다, 사용자 2026-12-09)
        link(i, j, 1.1); break;
      }
    }
    // 떨어진 조각(광장 둘레, 짧은 샛길)은 본 길망에서 가장 가까운 점에 잇는다 (20m 안, 막힘 없이)
    const comps = () => {
      const comp = new Int32Array(X.length).fill(-1), size = [];
      for (let i = 0; i < X.length; i++) {
        if (comp[i] >= 0) continue;
        const st = [i], c = size.length; comp[i] = c; let n = 0;
        while (st.length) { const u = st.pop(); n++; for (const [v] of adj[u]) if (comp[v] < 0) { comp[v] = c; st.push(v); } }
        size.push(n);
      }
      return { comp, size, main: size.indexOf(Math.max(...size)) };
    };
    let { comp, size, main } = comps();
    for (let c = 0; c < size.length; c++) {
      if (c === main) continue;
      let best = null;
      for (let i = 0; i < X.length; i++) {
        if (comp[i] !== c) continue;
        for (const [d, j] of near(X[i], Z[i], 20)) {
          if (comp[j] !== main) continue;
          if (best && d >= best[0]) break;
          if (clear(X[i], Z[i], X[j], Z[j]) && Math.abs(nodeY(i) - nodeY(j)) <= 0.6) { best = [d, i, j]; break; }
        }
      }
      if (best) link(best[1], best[2], 1.1);
    }
    ({ comp, main } = comps());
    Object.assign(this, { X, Z, adj, near, clear: sight, nodeY, solid, comp, main, world });
  }

  // 자동 따라가기가 실제로 막힌 곳 (game.js autoTick): 막힌 점 1.5m 안을 지나거나 막은 벽(c, 소품 아닌 것)을 지나는 길 토막을 30배로 쳐서
  //   다음 길 찾기가 돌아가게 한다 (이번 판 동안). 지도(OSM) 길과 3D 캠퍼스가 어긋나 길이 난간·화분·옹벽을 지나는 곳
  //   (사용자 2026-12-09 "자동차나 이런 거에 막혀서 g 했을 때 못 가는 경우")
  block(bx, bz, c) {
    const { X, Z, adj, world } = this, wall = c && !c.prop;
    const hit = (u, v) => {
      const ex = X[v] - X[u], ez = Z[v] - Z[u], L = ex * ex + ez * ez || 1e-9;
      const t = Math.max(0, Math.min(1, ((bx - X[u]) * ex + (bz - Z[u]) * ez) / L));
      if (Math.hypot(bx - X[u] - ex * t, bz - Z[u] - ez * t) < 1.5) return true;
      if (!wall) return false;
      const n = Math.ceil(Math.sqrt(L) / 0.5);
      for (let s = 1; s < n; s++) { const x = X[u] + ex * s / n, z = Z[u] + ez * s / n; if (x > c.minx && x < c.maxx && z > c.minz && z < c.maxz && world.isBlocked(x, z, 0) === c) return true; }
      return false;
    };
    const cx = wall ? (c.minx + c.maxx) / 2 : bx, cz = wall ? (c.minz + c.maxz) / 2 : bz, R = wall ? Math.hypot(c.maxx - c.minx, c.maxz - c.minz) / 2 + 20 : 12;
    for (const [, u] of this.near(cx, cz, R)) for (const e of adj[u]) if (hit(u, e[0])) e[1] *= 30;
  }

  // 본 길망 위에서 (x, z) 에 곧게 닿는 가까운 점들 (최대 8개): [[거리, 점], …]. y: 서 있는 높이 (육교 위면 판 위 길 점만)
  cands(x, z, y) {
    const ok = (i) => this.comp[i] === this.main;
    for (const R of [25, 60, 150]) {
      const out = [];
      for (const [d, i] of this.near(x, z, R)) {
        if (!ok(i) || !this.clear(x, z, this.X[i], this.Z[i], y, this.nodeY(i))) continue;
        out.push([d, i]);
        if (out.length >= 8) break;
      }
      if (out.length) return out;
    }
    const n = this.near(x, z, 300).filter(([, i]) => ok(i));
    return n.length ? [n[0]] : [];
  }

  // 출발점에서 도착점(하나, 또는 [[x, z], …] 가운데 가장 가까운 곳)까지: { pts: [[x, z], …], len, end }. y0: 출발 높이 (없으면 땅)
  // 길 밖 구간은 1.2배로 쳐서, 가까운 길 점 여러 개를 모두 출발, 도착 후보로 둔다
  route(x0, z0, x1, z1, y0) {
    const goals = Array.isArray(x1) ? x1 : [[x1, z1]];
    const { X, Z, adj } = this, N = X.length, OFF = 1.2;
    // 30m 안에 곧게 보이는 도착점이면 바로 간다
    for (const end of goals) {
      const len = Math.hypot(end[0] - x0, end[1] - z0);
      if (len < 30 && this.clear(x0, z0, end[0], end[1], y0)) return { pts: [[x0, z0], end], len, end };
    }
    const src = this.cands(x0, z0, y0);
    const tcost = new Map(), tgoal = new Map();
    goals.forEach(([gx, gz], j) => {
      for (const [d, i] of this.cands(gx, gz)) if (!(tcost.get(i) <= d * OFF)) { tcost.set(i, d * OFF); tgoal.set(i, j); }
    });
    if (!src.length || !tcost.size) return null;
    const g = new Float64Array(N + 1).fill(Infinity), prev = new Int32Array(N + 1).fill(-1), done = new Uint8Array(N + 1);
    const h = (i) => { let m = Infinity; for (const [gx, gz] of goals) m = Math.min(m, Math.hypot(X[i] - gx, Z[i] - gz)); return m; };
    // 이진 힙
    const hi = [], hf = [];
    const push = (i, f) => {
      hi.push(i); hf.push(f); let c = hi.length - 1;
      while (c > 0) { const p = (c - 1) >> 1; if (hf[p] <= hf[c]) break; [hi[p], hi[c]] = [hi[c], hi[p]]; [hf[p], hf[c]] = [hf[c], hf[p]]; c = p; }
    };
    const pop = () => {
      const top = hi[0], li = hi.pop(), lf = hf.pop();
      if (hi.length) {
        hi[0] = li; hf[0] = lf; let c = 0;
        for (;;) {
          const l = c * 2 + 1, r = l + 1; let m = c;
          if (l < hi.length && hf[l] < hf[m]) m = l;
          if (r < hi.length && hf[r] < hf[m]) m = r;
          if (m === c) break;
          [hi[m], hi[c]] = [hi[c], hi[m]]; [hf[m], hf[c]] = [hf[c], hf[m]]; c = m;
        }
      }
      return top;
    };
    for (const [d, i] of src) if (d * OFF < g[i]) { g[i] = d * OFF; push(i, g[i] + h(i)); }
    const t = N; // 도착 (가상 점)
    while (hi.length) {
      const u = pop();
      if (done[u]) continue;
      done[u] = 1;
      if (u === t) break;
      const tc = tcost.get(u);
      if (tc !== undefined && g[u] + tc < g[t]) { g[t] = g[u] + tc; prev[t] = u; push(t, g[t]); }
      for (const [v, d] of adj[u]) {
        const nd = g[u] + d;
        if (nd < g[v]) { g[v] = nd; prev[v] = u; push(v, nd + h(v)); }
      }
    }
    if (!done[t]) return null;
    const ids = [];
    for (let i = prev[t]; i >= 0; i = prev[i]) ids.push(i);
    ids.reverse();
    const end = goals[tgoal.get(prev[t])], [ex, ez] = end;
    const pts = [[x0, z0], ...ids.map((i) => [X[i], Z[i]]), [ex, ez]];
    // 이음매의 짧은 되돌기 (한쪽 다리가 8m 안이고 120도 넘게 되꺾임, 예: Y 자로 만나는 두 길의 이음점까지 갔다 되돌아 나오기): 그 점을 뺀다.
    // 높이가 1m 넘게 다르면 계단·경사로 지그재그라 두고, 막힌 데가 있어도 둔다
    const gy = (x, z) => this.world.groundAt(x, z);
    for (let i = 1; i < pts.length - 1;) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], [cx, cz] = pts[i + 1];
      const l1 = Math.hypot(bx - ax, bz - az), l2 = Math.hypot(cx - bx, cz - bz);
      const back = l1 < 0.05 || l2 < 0.05 || (Math.min(l1, l2) < 8 && ((bx - ax) * (cx - bx) + (bz - az) * (cz - bz)) < -0.5 * l1 * l2);
      if (back && Math.abs(gy(ax, az) - gy(cx, cz)) < 1 && this.clear(ax, az, cx, cz)) { pts.splice(i, 1); if (i > 1) i--; } else i++;
    }
    // 처음과 끝에서 되돌아가는 꺾임 줄이기: 출발점에서 둘째 점이 곧게 보이면 첫 길 점을 건너뛴다
    if (pts.length > 3 && this.clear(x0, z0, pts[2][0], pts[2][1], y0) && Math.hypot(pts[2][0] - x0, pts[2][1] - z0) < Math.hypot(pts[1][0] - x0, pts[1][1] - z0) + Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]) - 0.5) pts.splice(1, 1);
    const n = pts.length;
    if (n > 3 && this.clear(ex, ez, pts[n - 3][0], pts[n - 3][1]) && Math.hypot(pts[n - 3][0] - ex, pts[n - 3][1] - ez) < Math.hypot(pts[n - 2][0] - ex, pts[n - 2][1] - ez) + Math.hypot(pts[n - 3][0] - pts[n - 2][0], pts[n - 3][1] - pts[n - 2][1]) - 0.5) pts.splice(n - 2, 1);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { pts, len, end };
  }
}

// 땅 위 화살표 띠 (경로를 따라 흐르는 갈매기 무늬)
function chevronTexture(fill) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = fill; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(14, 44); g.lineTo(32, 22); g.lineTo(50, 44); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 색: 주 퀘스트는 노랑, 서브 퀘스트·번개·지도에서 고른 곳은 파랑 (사용자 2026-12-07 "동시에 노란, 파란색 길찾기가 있을 수 있는")
export const ROUTE_FILL = { main: 'rgba(255,196,40,0.42)', sub: 'rgba(50,140,255,0.42)' };
export class RouteLine {
  constructor(scene, world, fill = ROUTE_FILL.main, lift = 0.16) {
    this.world = world; this.lift = lift;
    this.tex = chevronTexture(fill);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat);
    this.mesh.renderOrder = 3; this.mesh.frustumCulled = false; this.mesh.visible = false;
    scene.add(this.mesh);
  }
  // pts: [[x, z], …]. 1m 간격으로 나눠 땅(출입구 단, 다리 포함)을 따라 그린다
  set(pts) {
    if (!pts || pts.length < 2) { this.mesh.visible = false; return; }
    const W = 1.1, P = [];
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 1));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) P.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]);
    }
    const pos = [], uv = [], idx = [];
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * W / 2, nz = dx / l * W / 2;
      if (i > 0) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      const [x, z] = P[i];
      const yl = this.world.groundAt(x + nx, z + nz) + this.lift, yr = this.world.groundAt(x - nx, z - nz) + this.lift;
      pos.push(x + nx, yl, z + nz, x - nx, yr, z - nz);
      uv.push(0, s / W, 1, s / W); // 갈매기 꼭짓점이 도착 쪽을 보게
      if (i > 0) { const o = (i - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh.geometry.dispose();
    this.mesh.geometry = g;
    this.mesh.visible = true;
  }
  hide() { this.mesh.visible = false; }
  tick(dt) { this.tex.offset.y -= dt * 1.4; }
}
