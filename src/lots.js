// 캠퍼스 주차장 칸 줄 (사용자 2026-12: "전체적으로 주차장들 모습이 필지 모양이랑 잘 안맞고 비스듬하게 되어있는데").
// OSM 주차장 면 안에서 통로(parking_aisle) 선을 따라 칸을 자동으로 그으면, 통로 선이 위성사진의 차 자리와 1~3m 어긋나거나
// 꺾여 있어 칸이 비스듬히 놓이고 한쪽 줄이 통째로 빠졌다 (대강당 동쪽은 동쪽 긴 줄이 없고 서쪽에 칸이 생겼다).
// V-World z19 항공사진에서 차가 선 줄을, 주차장마다 그 가장자리 방향에 맞춘 틀 (u, v) 로 재어 칸 줄을 정한다.
// 통로 선도 두 줄 사이 가운데로 옮긴다. (과학기술관 서쪽 지하 주차장 옆 주차장은 garage.js)
const rad = (d) => (d * Math.PI) / 180;
// 틀: 원점 O, 각 deg 도. u = (cos, sin) (동쪽 쪽), v = (-sin, cos) (남쪽 쪽). F(u, v) 는 게임 좌표
function frame(O, deg) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  const F = (u, v) => [+(O[0] + c * u - s * v).toFixed(2), +(O[1] + s * u + c * v).toFixed(2)];
  return { F, U: [c, s], V: [-s, c] };
}
// 칸 줄: 첫 칸의 통로 쪽 모서리 (u, v), 늘어서는 축 along ('u' | 'v', + 방향), 칸 안쪽 into ('+u' '-u' '+v' '-v'), 칸 수
function row(fr, u, v, along, into, count) {
  const vec = (k) => { const b = k[1] === 'u' ? fr.U : fr.V, g = k[0] === '-' ? -1 : 1; return [b[0] * g, b[1] * g]; };
  return { o: fr.F(u, v), u: vec('+' + along), n: vec(into), count };
}

const A16 = frame([-132, -103], 4.3), A14 = frame([-106, 38], 1.5);
const A4 = frame([70.2, -6.2], 24.9), A4N = frame([38, -34], 1.5);
const A17 = frame([38, -208], -2.6), A17S = frame([-24, -170], -2.6);
const A39 = frame([-184, -170], -1.7);
const A13 = frame([103.3, -191.2], -3.5);
// 장애인 칸: 통로 쪽 모서리 (u, v) 부터 +u 로 빗금 통로 hatch m, 그 옆 칸 w m. 차는 세우지 않는다 (paths.js 가 파랗게 칠한다)
function disabled(fr, u, v, into, w, hatch) { const r = row(fr, u, v, 'u', into, 1); return { o: r.o, u: r.u, n: r.n, w, hatch }; }

export const LOTS = [
  {
    // 건설공학관 동쪽: 서쪽 줄(건물 앞), 가운데 두 줄, 동쪽 줄 (북쪽으로 길게). 통로 두 줄은 u 11.5, 28
    name: '건설공학관 동쪽', near: [-114, -82],
    rows: [row(A16, 8.0, 2.5, 'v', '-u', 14), row(A16, 15.0, 6.0, 'v', '+u', 17), row(A16, 25.0, 6.0, 'v', '-u', 17), row(A16, 31.0, -12.5, 'v', '+u', 24)],
    moves: [{ from: [-121.3, -98.1], to: A16.F(11.5, 4.0) }, { from: [-125.6, -51.5], to: A16.F(11.5, 50.9) }],
  },
  {
    // 자연과학관 동쪽 (큰길 남쪽): 서쪽 줄, 가운데 두 줄, 동쪽 줄. OSM 면은 남쪽 나무숲까지 5m 더 내려가 있었다 (수치지형도 도로경계 v 18.5)
    name: '자연과학관 동쪽', near: [-90, 50],
    pts: [A14.F(4.0, -2.0), A14.F(35.6, -2.0), A14.F(35.6, 19.8), A14.F(4.0, 19.8)],
    rows: [row(A14, 9.2, 1.0, 'v', '-u', 5), row(A14, 14.4, -0.5, 'v', '+u', 6), row(A14, 24.6, -0.5, 'v', '-u', 6), row(A14, 30.3, -0.5, 'v', '+u', 7)],
    aisle: { ends: [[-78.0, 31.7], [-94.1, 30.5]], pts: [[-78.0, 31.7], A14.F(27.6, -1), A14.F(27.6, 17), A14.F(11.8, 17), A14.F(11.8, -1), [-94.1, 30.5]] },
  },
  {
    // 대강당 동쪽: 긴 비탈 통로 동쪽에 한 줄(20칸), 서쪽은 두 토막. OSM 통로 선은 동쪽 줄 위를 지나 2.5m 서쪽으로 옮긴다.
    // 북쪽 네모 주차장: 북쪽 줄(벽 앞, 장애인 칸 포함), 남쪽 줄
    // OSM 면은 동쪽 줄 북쪽 끝과 서쪽 둘째 토막, 북쪽 줄 벽 쪽을 빠뜨려, 두 틀로 면을 다시 둘렀다
    name: '대강당 동쪽', near: [58, 5],
    pts: [A4N.F(0.3, 2.3), A4N.F(30.5, 2.3), A4.F(5.6, -12.0), A4.F(5.6, 45), A4.F(-5.3, 50.5), A4.F(-9.8, 50), A4.F(-9.8, 39),
      A4.F(-5.3, 39), A4.F(-5.3, 18.8), A4.F(-10.6, 18.8), A4.F(-10.6, 2.5), A4.F(-5.3, 2.5), A4.F(-5.3, -6),
      A4N.F(29, 13.2), A4N.F(20.5, 13.2), A4N.F(20.5, 19.6), A4N.F(0.3, 19.6)],
    rows: [row(A4, 0.2, -11.5, 'v', '+u', 22), row(A4, -5.2, 3.0, 'v', '-u', 6), row(A4, -4.4, 39.5, 'v', '-u', 4),
      row(A4N, 1.5, 7.8, 'u', '-v', 11), row(A4N, 2.0, 13.0, 'u', '+v', 7)],
    moves: [{ from: [70.2, -6.2], to: A4.F(-2.5, 0) }, { from: [40.8, -24.8], to: A4N.F(2.0, 10.4) }, { from: [63.2, -23.7], to: A4N.F(25.5, 10.4) }],
    insert: [{ after: [47.2, 43.4], before: [70.2, -6.2], pt: A4.F(-2.5, 47) }],
  },
  {
    // 배봉관 동쪽·남쪽: 건물 동쪽 벽 앞 세로 줄, 북쪽 위 마당 세 칸, 통로 건너 세로 줄, 창공관 북쪽 벽 앞 가로 줄,
    // 배봉관 남쪽 벽 앞 두 토막과 그 남쪽 긴 줄 두 토막
    name: '배봉관 동쪽', near: [45, -175],
    // 건물 동쪽 벽은 게임에서 x 42.2 (u 3.4 쯤): 세로 줄 뒤끝을 u 3.7 에. 통로 건너 줄은 OSM 면 동쪽 가(u 20.8) 안에
    rows: [row(A17, 8.7, 14.5, 'v', '-u', 12), row(A17, 11.0, 9.5, 'v', '+u', 3), row(A17, 15.4, 26.5, 'v', '+u', 9), row(A17, 27.5, 25.5, 'u', '+v', 10),
      row(A17S, 15.0, 11.0, 'u', '-v', 6), row(A17S, 46.5, 10.5, 'u', '-v', 7), row(A17S, 5.5, 16.5, 'u', '+v', 9), row(A17S, 46.5, 15.8, 'u', '+v', 13)],
    moves: [{ from: [60.9, -183.1], to: A17.F(21.75, 22.7) }, { from: [87.8, -185.5], to: A17.F(48.73, 22.7) }],
    insert: [{ after: [44.3, -198.3], before: [50.6, -184.3], pt: A17.F(8.6, 15) }],
  },
  {
    // 대학본부 남서쪽: 북쪽 벽 앞 한 줄 (장애인 칸 셋 포함, 항공사진 x -183.7 ~ -165.1), 서쪽 가 두 칸 (빗금 섬 북쪽)
    name: '대학본부 남서쪽', near: [-174, -162],
    rows: [row(A39, 0.4, 5.2, 'u', '-v', 7), row(A39, 5.4, 11.0, 'v', '-u', 2)],
  },
  {
    // 대강당–21세기관 광장 남쪽 순환로 북쪽 가 (일방 순환로 4.6m 선의 북쪽 틈). 수치지형도: 서쪽 보도 …444 남쪽 가(z 30.7, x -33.8 에서 끝)와
    // 광장 남쪽 도로경계 대각선 …6379 ((-33.8,26.5)→(-16.8,34.6)) 이 차도 북쪽 가 → 게임 차도 북쪽 가(z 32.5~35)와 사이 2.5m 가 잔디 띠였다.
    // 항공사진: 그 띠에 흰 차 (x -38, 길 따라 세움), 횡단보도 줄무늬가 z 31.5 부터. 칸 줄 없이 아스팔트 면만 (차는 world.js STREET_PARK)
    name: '광장 남쪽 순환로 북쪽 가', near: [-40, 31.5], add: true,
    pts: [[-63, 28.85], [-50, 29.7], [-33.8, 30.65], [-25, 30.65], [-20, 33.0], [-16.8, 34.6], [-16.8, 37.4], [-29.4, 35.6], [-50, 33.9], [-63, 32.9]],
    rows: [],
  },
  {
    // 건설공학관 남쪽 OSM 주차장: 2020년 이 자리에 건설공학관 별관(5층)이 섰다 (건축물대장, 항공사진). 면을 뺀다
    name: '건설공학관 남쪽 (별관 자리)', near: [-150.6, -21.3], drop: true,
  },
  {
    // 시대인재관 남쪽: 긴 몸통 벽 앞 한 줄 (벽 쪽으로 머리). OSM 에 주차장 면이 없어 잔디와 나무였다 (add: 면을 새로 둔다).
    // 항공사진: 계단탑 앞 장애인 칸(빗금 x 99.5 ~ 100.9, 칸 ~ 103.3), 그 동쪽 칸 7개 (x 103.3 ~ 120.3), 앞머리 z -191.2 ~ -192.1.
    // 캠퍼스맵 13번 사진 3(2026): 벽 밑 좁은 화단에 키 작은 나무, 그 앞에 차가 벽을 보고 선다. 면 앞은 순환로 가장자리에 0.3m 걸쳐 칸과 길 사이에 경계석이 서지 않는다
    name: '시대인재관 남쪽', near: [110, -194], add: true,
    pts: [A13.F(-3.9, -5.3), A13.F(17.9, -5.3), [121.6, -189.8], [104.2, -190.2], [101.3, -191.5], [99.4, -192.5]],
    rows: [row(A13, 0, 0, 'u', '-v', 7)],
    marks: [disabled(A13, -3.8, 0, '-v', 2.4, 1.4)],
  },
];

const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;

export function planLots(data) {
  for (const L of LOTS) {
    let lot = data.areas.find((a) => a.t === 'amenity=parking' && pip(...L.near, a.pts));
    if (!lot && L.add) data.areas.push(lot = { t: 'amenity=parking', name: null, c: L.near.slice(), campus: true, pts: [] });
    if (!lot) continue; // OSM 이 바뀌면 손대지 않는다
    if (L.drop) { data.areas.splice(data.areas.indexOf(lot), 1); continue; } // 없어진 주차장
    if (L.pts) lot.pts = L.pts.map((p) => p.slice());
    lot.rows = L.rows;
    if (L.marks) lot.marks = L.marks;
    for (const r of data.roads) {
      if (r.area || r.pts.length < 2) continue;
      if (L.aisle && r.sv === 'parking_aisle') {
        const a = r.pts[0], b = r.pts[r.pts.length - 1], [e0, e1] = L.aisle.ends;
        if (near(a, e0, 0.5) && near(b, e1, 0.5)) r.pts = L.aisle.pts.map((p) => p.slice());
        else if (near(b, e0, 0.5) && near(a, e1, 0.5)) r.pts = L.aisle.pts.map((p) => p.slice()).reverse();
      }
      for (const ins of L.insert || []) {
        for (let i = 1; i < r.pts.length; i++) {
          const p = r.pts[i - 1], q = r.pts[i];
          if (near(p, ins.after, 0.3) && near(q, ins.before, 0.3)) { r.pts.splice(i, 0, ins.pt.slice()); break; }
          if (near(q, ins.after, 0.3) && near(p, ins.before, 0.3)) { r.pts.splice(i, 0, ins.pt.slice()); break; }
        }
      }
    }
    // 점 옮기기는 끼워 넣기 뒤에 (끼워 넣기가 옮기기 전 점으로 자리를 찾는다)
    for (const m of L.moves || []) for (const r of data.roads) for (const p of r.pts) if (near(p, m.from, 0.3)) { p[0] = m.to[0]; p[1] = m.to[1]; }
  }
}
