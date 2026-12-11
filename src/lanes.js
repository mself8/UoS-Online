// 큰길 차로 (사용자 2026-12: "밖의 도로가, 4차선인데 3차선으로 되어있는데다가 중앙선이 두개씩 있는 경우도 있고…
// 교통 시스템을 완전히 무시하는 방식으로 만들어졌어. 교통 시스템을 고려해서 다 수정해줘").
// 예전에는 큰길(primary, secondary …)이 모두 폭 15m 왕복 4차로 그림 하나였다. 그런데 OSM 은 가운데 분리대나 겹 중앙선이 있는 큰길을
// 오가는 차도 두 줄로 따로 그린다 (전농로, 제기로, 서울시립대로 정문 앞, 망우로, 왕산로). 그래서 두 줄이 저마다 노란 겹선과
// 왕복 차선을 갖고 서로 겹쳐 중앙선이 둘, 차로가 셋처럼 보였다 (항공사진: 전농로는 노란 중앙선 하나에 서쪽 2, 동쪽 3 차로).
// 여기서 큰길마다 정한다 (우측통행):
//   oneway  한쪽 차도. OSM oneway=yes 이거나, 같은 이름 큰길이 옆 4~25m 에 나란히(반대로) 달리면 둘을 짝으로 보고
//           짝이 왼쪽에 오도록 방향을 맞춘다 (OSM 이 짝 한쪽에만 oneway 를 적은 망우로, 왕산로)
//   lanes   차로 수 (OSM lanes: 왕복이면 양쪽 합, 한쪽 차도면 그 차도의 수. 없으면 길 종류로)
//   lw      차로 폭
//   med     짝이 있는 한쪽 차도에서 제 가운데 선부터 가운데(짝과의 경계)까지 거리. 짝 사이 거리를 두 차도 차로 수 비로 나눈다.
//           두 차도가 거기서 맞닿아, 저마다 왼쪽 가에 그은 노란 실선이 노란 겹선(중앙선)이 된다.
//           차로 폭이 3.6m 를 넘으면 차로를 더한다 (망우로: 가운데 버스전용차로)
//   w       아스팔트 폭 (landscape.roadW 가 쓰는 값: 지형, 가로수, 보도, 달리는 차가 모두 같은 폭을 본다)
//   pair    짝 번호 (차선 그림에서 짝끼리 겹친 아스팔트를 다른 길로 치지 않는다)
const BIG = new Set(['secondary', 'secondary_link', 'tertiary', 'tertiary_link']); // primary, trunk 는 world.js ROAD_ALIAS 가 secondary 로
const EDGE = 0.5;   // 가장자리 흰 실선 바깥 여유
const MED = 0.3;    // 짝 경계에서 첫 차로까지 (노란 실선 자리)

// 지도 자료에 차로 수가 없는 큰길: 항공사진 단면에서 잰 값 (one: 한쪽 차도, two: 왕복, lw: 차로 폭)
// 왕산로: V-World 항공사진을 길 방향으로 돌린 넓은 단면 세 곳 (-819,-119) 22m, (-755,-209) 20.6m, (-977,32) 22.5m:
// 모두 왕복 6차로 (횡단보도 예고 ◇ 가 한쪽 세 차로에 하나씩). 처음 잰 24m 는 좁게 자른 단면에서 인도를 넣어 잘못 읽은 값
// 망우로: 항공사진 단면 (-240, -596 부근, 틀 -204.54,-608.71,-19.4) 연석 사이 22m, 왕복 6차로 → 차로 3.4m.
//   OSM 짝 선 간격은 13m 로 실제(가운데에서 차도 가운데까지 5.4m 씩)보다 넓다
const NAME_LANES = { 왕산로: { one: 3, two: 6, lw: 3.4 }, 망우로: { one: 3, two: 6, lw: 3.4 } };
// 중앙버스전용차로: 망우로 (2005 개통, 2010 경춘로까지 연장), 왕산로 청량리역~흥인지문 (2011 개통, 망우로와 이어짐).
// 항공사진 (망우로 -240,-596 부근): 가운데 차로에 파란 버스 두 대, 가운데 정류장으로 건너는 횡단보도.
// 왕산로는 청량리역 남서쪽(흥인지문 쪽, x < -880) 짝 차도 구간만: (-977,32) 가운데 차로에 파란 버스와 가운데 정류장 지붕.
// 청량리역 앞 (-819,-119) 은 환승센터라 버스가 길가 차로에 서고, (-755,-209) 에도 가운데 버스차로가 없다.
// 방향마다 가장 안쪽 차로가 버스 차로: 일반 차로와 사이에 파란 겹선 (중앙버스전용차로 청색 복선), 승용차는 들어가지 않는다
// (갈림 조각 r.fork 는 짝 쪽으로 모여드는 꼬리가 길어 짝 판정을 25% 로 느슨하게)
const BUS_LANE = { 망우로: () => true, 왕산로: (r) => r.pts[Math.floor(r.pts.length / 2)][0] < -880 };
// 판 위 일방 차도 (OSM residential 이라 BIG 밖): 짝을 잇지 않고 저마다 차로 수(ROAD_FIX lanes)와 폭(w)으로. 왼쪽 가는 노란 실선 (r.yl, 마주 오는 차도와 노란 겹선)
// 청량리역 고가: 항공사진에 노란 겹선과 흰 점선 차선 (world.js ROAD_FIX 근거)
const DECK_LANES = new Set(['청량리역고가도로교']);
const deckLane = (r) => DECK_LANES.has((r.name || '').replace(/\s/g, '')); // 이름 띄어쓰기가 다른 토막도 (청량리역 고가도로교)
const isLink = (r) => /_link$/.test(r.osmT || r.t);
const isPrimary = (r) => /^(primary|trunk)$/.test(r.osmT || '');

// 꺾은선 위 점들 (5m 간격), 진행 방향
function samples(pts, step = 5) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-3) continue;
    const n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) out.push({ x: ax + (bx - ax) * (k + 0.5) / n, z: az + (bz - az) * (k + 0.5) / n, dx: (bx - ax) / L, dz: (bz - az) / L });
  }
  return out;
}
function nearest(p, pts) {
  let best = null;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], ex = bx - ax, ez = bz - az, LL = ex * ex + ez * ez;
    if (LL < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * ex + (p.z - az) * ez) / LL));
    const qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(p.x - qx, p.z - qz);
    if (!best || d < best.d) best = { d, qx, qz, ex: ex / Math.sqrt(LL), ez: ez / Math.sqrt(LL), t, end: (t === 0 && i === 1) || (t === 1 && i === pts.length - 1) };
  }
  return best;
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

// 차로 사이 노란 빗금 안전지대 (paths.js 가 칠한다). 그 구간 양 끝(a, b: 짝 가운데 선 위 점)에서 같은 이름 큰길을 끊고, 가운데 토막의 두 차도를
// gap 만큼 띄운다. 차로 폭은 lw (항공사진), 차도 가운데를 짝 경계에서 med + gap/2 + 0.2 에 둔다.
// 서울시립대로 (청량리역 → 정문 길): V-World 항공사진을 짝 가운데 선을 따라 펴 보면 남쪽 횡단보도(z 243)에서 북쪽 횡단보도(z 121)까지
//   가운데에 폭 3.7m 노란 빗금 띠, 양쪽 차로 둘씩 (차로 가운데 간격 2.8m 남짓, 마름모 표시 둘). 그 북쪽은 노란 겹선.
//   연석 사이 16m 남짓 = 빗금 3.7 + 차도 6.2 x 2 (끊기 전 게임 차도 폭 16.9m 와 비슷). 끊는 자리는 두 횡단보도 바깥 가에서 2m 남짓 (게임 짝 가운데 선 위)
const MEDIANS = [{ name: '서울시립대로', a: [-701.94, 240.34], b: [-627.06, 123.26], gap: 3.7, lw: 2.8 }];
function splitAtMedians(data) {
  for (const M of MEDIANS) {
    const out = [];
    let drawn = false;
    for (const r of data.roads) {
      if (r.name !== M.name || !BIG.has(r.t) || r.area || r.pts.length < 2) { out.push(r); continue; }
      const proj = (q) => {
        let best = null;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], ex = bx - ax, ez = bz - az, LL = ex * ex + ez * ez;
          if (LL < 1e-6) continue;
          const t = Math.max(0, Math.min(1, ((q[0] - ax) * ex + (q[1] - az) * ez) / LL)), d = Math.hypot(q[0] - ax - ex * t, q[1] - az - ez * t);
          if (!best || d < best.d) best = { u: i - 1 + t, d };
        }
        return best && best.d < 15 && best.u > 0.01 && best.u < r.pts.length - 1.01 ? best.u : null;
      };
      const ua = proj(M.a), ub = proj(M.b);
      if (ua == null || ub == null) { out.push(r); continue; }
      const u0 = Math.min(ua, ub), u1 = Math.max(ua, ub);
      // 끊기 전 짝 간격 (1) 과 같은 셈): 빗금 밖 토막은 이 값으로 차로 폭을 정한다 (토막마다 재면 짧은 끝 토막이 1m 넓어졌다)
      const ds = [];
      for (const p of samples(r.pts, 2.5)) {
        let best = Infinity;
        for (const o of data.roads) {
          if (o === r || o.name !== r.name || !BIG.has(o.t) || o.area || o.pts.length < 2) continue;
          const q = nearest(p, o.pts);
          if (q && !q.end && q.d >= 4 && q.d <= 25 && Math.abs(q.ex * p.dx + q.ez * p.dz) >= 0.94) best = Math.min(best, q.d);
        }
        if (best < Infinity) ds.push(best);
      }
      const sepFix = ds.length ? median(ds) : undefined, seam = MEDIANS.indexOf(M);
      const pt = (u) => { const i = Math.min(r.pts.length - 2, Math.floor(u)), t = u - i, [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1]; return [+(ax + (bx - ax) * t).toFixed(2), +(az + (bz - az) * t).toFixed(2)]; };
      const piece = (v0, v1) => { const P = [pt(v0)]; for (let i = Math.ceil(v0); i <= Math.floor(v1); i++) if (i > v0 + 0.02 && i < v1 - 0.02) P.push(r.pts[i].slice()); P.push(pt(v1)); return P; };
      out.push({ ...r, fork: true, seam, sepFix, pts: piece(0, u0) }, { ...r, fork: true, seam, gap: M.gap, gapLw: M.lw, gapDraw: !drawn, pts: piece(u0, u1) }, { ...r, fork: true, seam, sepFix, pts: piece(u1, r.pts.length - 1) });
      drawn = true;
    }
    data.roads = out;
  }
}

// 0) 같은 이름 일방 큰길의 끝점이 다른 조각의 가운데 꼭짓점에 붙은 곳(OSM 에서 짝 차도가 갈라지는 자리)에서 그 조각을 나눈다.
//    망우로 (-108,-650): 북쪽 차도는 여기서 갈라지는데 남쪽은 41m 서쪽 (-149,-629) 까지 왕복 한 조각이라, 그 41m 가 왕복 폭으로 북쪽 차도와 겹쳤다
function splitAtForks(data) {
  const big = (r) => BIG.has(r.t) && !r.area && r.pts.length > 1 && r.name && !isLink(r);
  const ends = data.roads.filter((o) => big(o) && o.oneway).flatMap((o) => [o.pts[0], o.pts.at(-1)].map((p) => ({ p, name: o.name, o })));
  const out = [];
  for (const r of data.roads) {
    if (!big(r)) { out.push(r); continue; }
    const cut = [];
    for (let i = 1; i < r.pts.length - 1; i++) if (ends.some((e) => e.o !== r && e.name === r.name && Math.hypot(e.p[0] - r.pts[i][0], e.p[1] - r.pts[i][1]) < 0.5)) cut.push(i);
    if (!cut.length) { out.push(r); continue; }
    let a = 0;
    for (const i of [...cut, r.pts.length - 1]) { out.push({ ...r, fork: true, pts: r.pts.slice(a, i + 1).map((p) => p.slice()) }); a = i; }
  }
  data.roads = out;
}

export function planLanes(data) {
  splitAtMedians(data);
  splitAtForks(data);
  const roads = data.roads.filter((r) => (BIG.has(r.t) || deckLane(r)) && !r.area && r.pts.length > 1);
  const box = (r) => { const xs = r.pts.map((p) => p[0]), zs = r.pts.map((p) => p[1]); return [Math.min(...xs) - 30, Math.max(...xs) + 30, Math.min(...zs) - 30, Math.max(...zs) + 30]; };
  const B = new Map(roads.map((r) => [r, box(r)]));
  // 1) 짝 찾기: 5m 마다 같은 이름 큰길 가운데 가장 가까운 나란한 선 (4~25m, 끝점에 걸린 것은 빼고)
  const info = new Map();
  for (const r of roads) {
    if (isLink(r) || !r.name || deckLane(r)) continue;
    const S = samples(r.pts, 2.5);
    if (S.length < 2) continue;
    const vote = new Map();
    for (const p of S) {
      let best = null;
      for (const o of roads) {
        if (o === r || o.name !== r.name || isLink(o)) continue;
        const b = B.get(o);
        if (p.x < b[0] || p.x > b[1] || p.z < b[2] || p.z > b[3]) continue;
        const q = nearest(p, o.pts);
        if (!q || q.end || q.d < 4 || q.d > 25 || Math.abs(q.ex * p.dx + q.ez * p.dz) < 0.94) continue;
        if (!best || q.d < best.q.d) best = { o, q };
      }
      if (!best) continue;
      const v = vote.get(best.o) || { n: 0, left: 0, d: [], anti: 0 };
      v.n++; v.d.push(best.q.d);
      v.left += Math.sign((best.q.qx - p.x) * p.dz - (best.q.qz - p.z) * p.dx); // 왼쪽 법선 (dz, -dx)
      v.anti += Math.sign(-(best.q.ex * p.dx + best.q.ez * p.dz));
      vote.set(best.o, v);
    }
    let top = null;
    for (const [o, v] of vote) if (!top || v.n > top.v.n) top = { o, v };
    if (top && top.v.n >= Math.max(2, S.length * (r.fork ? 0.25 : 0.4))) info.set(r, { o: top.o, left: top.v.left, sep: median(top.v.d) });
    else if (top && r.oneway && top.v.n >= 1) info.set(r, { o: top.o, left: top.v.left, sep: median(top.v.d), weak: 1 }); // 교차로 안 짧은 토막
  }
  // 2) 방향: 짝이 왼쪽에 오게 (oneway 가 적힌 길은 적힌 방향을 믿는다). 한쪽만 짝으로 본 것은 버린다 (교차로 안 짧은 일방 토막은 둔다)
  for (const [r, f] of [...info]) if (!f.weak && !info.has(f.o)) info.delete(r);
  let conflicts = 0;
  const up = new Map(), root = (r) => { while (up.get(r) !== r) r = up.get(r); return r; };
  for (const [r, f] of info) {
    if (f.left < 0) { if (r.oneway) conflicts++; else r.pts.reverse(); }
    r.oneway = 1;
    for (const q of [r, f.o]) if (!up.has(q)) up.set(q, q);
    up.set(root(r), root(f.o)); // 짝으로 이어진 토막은 모두 한 무리 (OSM 이 두 차도를 끊은 자리가 달라 짝이 여럿)
  }
  const pid = new Map();
  let pairs = 0;
  for (const r of up.keys()) { const g = root(r); if (!pid.has(g)) pid.set(g, ++pairs); pid.set(r, pid.get(g)); }
  // 3) 차로 수, 차로 폭, 아스팔트 폭
  const lanesOf = (r) => {
    let n = r.lanes;
    if (info.has(r) && n >= 6) n = Math.round(n / 2); // 한쪽 차도에 왕복 차로 수를 적은 OSM (망우로 lanes=6, oneway=yes)
    if (n) return n;
    if (isLink(r)) return 1;
    const N = NAME_LANES[r.name];
    if (N) return r.oneway ? N.one : N.two;
    if (r.oneway) return isPrimary(r) ? 3 : 2;
    return r.t === 'tertiary' ? 2 : 4;
  };
  const base = new Map(roads.map((r) => [r, lanesOf(r)]));
  // 차로 수가 적히지 않은 왕복 조각은 끝이 맞닿은 같은 이름 왕복 조각의 수를 물려받는다 (망우로: lanes=6 조각 사이 태그 없는 조각이 4차로로 좁아졌다)
  {
    const key = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`, ends = new Map();
    for (const r of roads) for (const p of [r.pts[0], r.pts.at(-1)]) { const k = key(p); if (!ends.has(k)) ends.set(k, []); ends.get(k).push(r); }
    const known = new Set(roads.filter((r) => r.lanes || r.oneway));
    for (let pass = 0; pass < 6; pass++) {
      for (const r of roads) {
        if (known.has(r) || !r.name || isLink(r)) continue;
        // 이웃이 짝 차도(한쪽)면 그 수의 두 배 (항공사진: 망우로 태그 없는 조각도 폭 22m 왕복 6차로)
        const nb = [r.pts[0], r.pts.at(-1)].flatMap((p) => ends.get(key(p)) || []).filter((o) => o !== r && o.name === r.name && known.has(o) && !isLink(o));
        if (nb.length) { base.set(r, Math.max(...nb.map((o) => (o.oneway ? 2 : 1) * base.get(o)))); known.add(r); }
      }
    }
  }
  for (const r of roads) {
    let n = base.get(r);
    const f = info.get(r);
    r.pair = pid.get(r) || 0;
    if (f && NAME_LANES[r.name]) {
      // 항공사진으로 잰 차로 폭이 있는 길: 짝 선 간격(OSM)과 상관없이 차로 수 × 폭. 차도 자리는 4) 에서 옮긴다.
      // OSM 이 더 적게 적은 조각은 항공사진을 믿는다 (왕산로 청량리역 앞 (-606,-440) lanes=2: 항공사진 단면은 연석 사이 24m, 그 차도만 9.6m)
      n = Math.max(n, NAME_LANES[r.name].one);
      const lw = NAME_LANES[r.name].lw, med = (n * lw + 2 * MED) / 2;
      Object.assign(r, { lanes: n, lw, med: +med.toFixed(2) });
      if (!r.w) r.w = +(2 * med + 0.4).toFixed(2);
    } else if (f) {
      const np = base.get(f.o);
      let med = (r.sepFix ?? f.sep) * n / (n + np), lw = (2 * med - 2 * MED) / n; // sepFix: 빗금 구간에서 끊긴 토막 (splitAtMedians)
      if (r.gap) { lw = r.gapLw; med = (n * lw + 2 * MED) / 2; } // 빗금 안전지대 (MEDIANS): 항공사진으로 잰 차로 폭 (OSM 짝 선은 이 구간에서 더 벌어져 있다)
      else while (lw > 3.6 && (2 * med - 2 * MED) / (n + 1) >= 2.9) { n++; lw = (2 * med - 2 * MED) / n; }
      Object.assign(r, { lanes: n, lw: +lw.toFixed(2), med: +med.toFixed(2) });
      if (!r.w) r.w = +(2 * med + 0.4).toFixed(2); // 0.2m 씩 짝 쪽으로 겹쳐 틈이 나지 않게
    } else {
      if (!r.oneway && n % 2) n++; // 왕복 홀수 차로는 짝수로 (OSM lanes=3 은 대개 가운데 좌회전 칸)
      const lw = NAME_LANES[r.name]?.lw ?? (r.t === 'tertiary' || isLink(r) ? 3.0 : 3.25);
      r.lanes = n;
      if (!r.w) r.w = +(n * lw + 2 * EDGE).toFixed(2);
      r.lw = +((r.w - 2 * EDGE) / n).toFixed(2);
      if (deckLane(r) && r.oneway) r.yl = true;
    }
    r.bus = !!BUS_LANE[r.name]?.(r) && isPrimary(r) && (r.med || !r.oneway) && lanesPerDir(r) >= 2;
  }
  // 판 위 마주 달리는 두 차도는 한 무리 번호: paths.js 가 한 길로 보아 맞닿은 노란선을 지우지 않고, 횡단보도도 두 차도에 다 긋는다
  { const dp = new Map(); for (const r of roads) if (deckLane(r)) { const k = r.name.replace(/\s/g, ''); if (!dp.has(k)) dp.set(k, ++pairs); r.pair = dp.get(k); } }
  placePairs(info, pid);
  return { pairs, conflicts };
}

// 4) 짝 차도 자리: 두 차도 사이 가운데 선에서 med 만큼 오른쪽에 차도 가운데 선이 오도록 점을 옮긴다 (4m 마다 점을 더해).
//   OSM 은 두 차도를 실제보다 넓게 긋거나(망우로 13m, 실제 11m) 한 점으로 모아(망우로 -292,-575) 아스팔트와 차선이 겹쳐 엉켰다.
//   짝 선이 모이는 끝점도 옮긴다 (그러면 이어지는 왕복 조각의 제 방향 차로와 차로 자리가 맞는다).
//   r.keys: 점마다 옛 자리 (더한 점은 null). 달리는 차 길 그물(traffic.js)은 이 옛 자리로 길을 잇는다 (옆길이 붙은 점이 옮겨도 끊기지 않게)
// 두 번 돈다: 처음은 OSM 선에서, 다음은 옮긴 선에서 (모여드는 꼬리에서 두 차도가 비스듬해 처음엔 1m 쯤 벌어진다)
function placePairs(info, pid) { placePass(info, pid, true); placePass(info, pid, false); }
function placePass(info, pid, first) {
  const members = [...info.keys()], orig = new Map(members.map((r) => [r, r.pts.map((p) => p.slice())]));
  for (const r of members) {
    const mates = members.filter((o) => o !== r && pid.get(o) === pid.get(r));
    const src = orig.get(r);
    let P = [], K = [];
    if (first) {
      for (let i = 0; i < src.length; i++) {
        if (i > 0) {
          const [ax, az] = src[i - 1], [bx, bz] = src[i], m = Math.ceil(Math.hypot(bx - ax, bz - az) / 4);
          for (let k = 1; k < m; k++) { P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]); K.push(null); }
        }
        P.push(src[i].slice()); K.push(src[i].slice());
      }
    } else { P = src; K = r.keys; }
    const N = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L, (b[0] - a[0]) / L, (b[1] - a[1]) / L]; // 오른쪽 법선, 진행 방향
    });
    const D = P.map((p, i) => {
      const [nx, nz, tx, tz] = N[i];
      let best = null;
      for (const o of mates) {
        const op = orig.get(o);
        for (let j = 1; j < op.length; j++) {
          const [ax, az] = op[j - 1], [bx, bz] = op[j], ex = bx - ax, ez = bz - az, LL = ex * ex + ez * ez;
          if (LL < 1e-6) continue;
          const sl = Math.sqrt(LL);
          if ((ex * tx + ez * tz) / sl > -0.8) continue; // 마주 달리는 짝 토막만
          const t = Math.max(0, Math.min(1, ((p[0] - ax) * ex + (p[1] - az) * ez) / LL));
          const qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(qx - p[0], qz - p[1]);
          if (d > 1 && Math.abs((qx - p[0]) * ex + (qz - p[1]) * ez) / sl > 0.3 * d) continue; // 짝 선에 거의 직각인 발만 (짝 끝 너머는 빼고)
          if (!best || d < best.d) best = { d, qx, qz, o };
        }
      }
      if (!best || best.d > 30) return null;
      const s = (best.qx - p[0]) * nx + (best.qz - p[1]) * nz; // 짝은 왼쪽 (음수)
      if (s > 0.5) return null;
      const mr = r.med, mo = best.o.med || mr;
      return s * mr / (mr + mo) + mr + (r.gap ? r.gap / 2 + 0.2 : 0); // 오른쪽 법선 방향으로 옮길 거리 (gap: 빗금 안전지대만큼 더 띄운다)
    });
    // 짝 발을 못 찾은 점: 양옆에 값이 있으면 그 사이를 곧게 잇고 (꺾이는 꼭짓점 둘레에서 0 이 끼어 두 차도가 1.6m 벌어졌다),
    // 끝 쪽으로 짝이 없으면 20m 에 걸쳐 0 으로 줄인다. 그다음 이웃 점과 살짝 고르게 (±1점: 넓게 고르면 짝 선이 꺾이는 곳에서 두 차도가 1.6m 벌어졌다). 끝점은 제 값 그대로
    const known = D.map((d, i) => (d == null ? -1 : i)).filter((i) => i >= 0);
    const raw = D.map((d, i) => {
      if (d != null) return d;
      if (!known.length) return 0;
      const a = known.filter((k) => k < i).at(-1), b = known.find((k) => k > i);
      if (a != null && b != null) return D[a] + (D[b] - D[a]) * (i - a) / (b - a);
      const k = a ?? b, gap = Math.abs(i - k) * 4;
      return D[k] * Math.max(0, 1 - gap / 20);
    }), sm = raw.map((_, i) => { const h = Math.min(1, i, raw.length - 1 - i); let t = 0; for (let j = i - h; j <= i + h; j++) t += raw[j]; return t / (2 * h + 1); });
    r.pts = P.map((p, i) => [+(p[0] + N[i][0] * sm[i]).toFixed(2), +(p[1] + N[i][1] * sm[i]).toFixed(2)]);
    r.keys = K;
  }
}

// 승용차가 고를 차로 (버스 차로는 뺀다). rnd: 0..1, prev: 앞 토막 차로 (없으면 null), change: 차로를 바꿀지
export function pickLane(r, rnd, prev, change) {
  const n = lanesPerDir(r), lo = r.bus ? 1 : 0;
  if (prev == null || change) return lo + Math.floor(rnd * (n - lo));
  return Math.max(lo, Math.min(prev, n - 1));
}

// 차로 k (0 부터, 진행 방향 오른쪽으로 갈수록 큰 수) 가운데의 옆 거리 (+ 는 진행 방향 오른쪽). 왕복이면 제 방향 차로만 센다
export function laneOffset(r, k) {
  if (!r.lw) return 0;
  if (r.med) return -r.med + MED + (k + 0.5) * r.lw;
  if (r.oneway) return -r.w / 2 + EDGE + (k + 0.5) * r.lw;
  return 0.2 + (k + 0.5) * ((r.w / 2 - EDGE - 0.2) / (r.lanes / 2));
}
// 한 방향 차로 수
export const lanesPerDir = (r) => (r.oneway ? r.lanes || 1 : Math.max(1, Math.floor((r.lanes || 2) / 2)));

// 차선 그림: [{ o0, o1, color: 'yellow' | 'white', dash: [len, gap] | null }] (옆 거리, + 는 진행 방향 오른쪽)
export function laneMarks(r) {
  const out = [], line = (o, color, dash = null, wd = 0.15) => out.push({ o0: o - wd / 2, o1: o + wd / 2, color, dash, o });
  const n = r.lanes || 2;
  if (r.med) {
    // 짝이 있는 한쪽 차도: 왼쪽 가(가운데)에 노란 실선, 오른쪽 가에 흰 실선, 사이에 흰 점선
    line(-r.med + 0.15, 'yellow'); out[out.length - 1].median = true; // 짝까지 거리에 따라 paths.js 가 점마다 옮긴다
    line(r.w / 2 - 0.2 - 0.38, 'white');
    for (let k = 1; k < n; k++) {
      if (k === 1 && r.bus) { const o = -r.med + MED + r.lw; line(o - 0.125, 'blue'); line(o + 0.125, 'blue'); }
      else line(-r.med + MED + k * r.lw, 'white', [3, 5]);
    }
  } else if (r.oneway) {
    // 짝 없는 한쪽 차도 (나들목, 연결로): 양쪽 흰 실선, 사이에 흰 점선
    if (r.yl) line(-r.w / 2 + 0.15, 'yellow'); else line(-r.w / 2 + 0.38, 'white'); // yl: 마주 오는 차도와 맞닿는 왼쪽 가 (둘이 노란 겹선)
    line(r.w / 2 - 0.38, 'white');
    for (let k = 1; k < n; k++) line(-r.w / 2 + EDGE + k * r.lw, 'white', [3, 5]);
  } else {
    // 왕복: 가운데 노란 겹선, 양쪽 흰 실선, 제 방향 차로 사이 흰 점선
    line(-0.195, 'yellow'); line(0.195, 'yellow');
    const per = n / 2, lwS = (r.w / 2 - EDGE - 0.2) / per;
    for (const side of [-1, 1]) {
      line(side * (r.w / 2 - 0.38), 'white');
      for (let k = 1; k < per; k++) {
        if (k === 1 && r.bus) { const o = side * (0.2 + lwS); line(o - 0.125, 'blue'); line(o + 0.125, 'blue'); }
        else line(side * (0.2 + k * lwS), 'white', [3, 5]);
      }
    }
  }
  return out;
}

// 정지선 자리: 횡단보도 앞에서 그 방향 차로를 가로지르는 옆 거리 구간 (dir +1: 선 방향으로 다가오는 차, -1: 반대로 다가오는 차)
export function stopSpans(r) {
  if (!r.lw) return [];
  if (r.med) return [{ dir: 1, o0: -r.med + MED, o1: r.med - 0.45 }];
  if (r.oneway) return [{ dir: 1, o0: -r.w / 2 + 0.45, o1: r.w / 2 - 0.45 }];
  return [{ dir: 1, o0: 0.3, o1: r.w / 2 - 0.45 }, { dir: -1, o0: -(r.w / 2 - 0.45), o1: -0.3 }];
}
