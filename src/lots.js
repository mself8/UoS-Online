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
// 칸 줄: 첫 칸의 통로 쪽 모서리 (u, v), 늘어서는 축 along ('u' | 'v', + 방향), 칸 안쪽 into ('+u' '-u' '+v' '-v'), 칸 수, 칸 폭 w (없으면 2.5m)
function row(fr, u, v, along, into, count, w) {
  const vec = (k) => { const b = k[1] === 'u' ? fr.U : fr.V, g = k[0] === '-' ? -1 : 1; return [b[0] * g, b[1] * g]; };
  return { o: fr.F(u, v), u: vec('+' + along), n: vec(into), count, ...(w ? { w } : {}) };
}

const A16 = frame([-132, -103], 4.3), A14 = frame([-106, 38], 1.5);
const A4 = frame([70.2, -6.2], 24.9), A4N = frame([38, -34], 1.5);
const A17 = frame([38, -208], -2.6), A17S = frame([-24, -170], -2.6);
const A39 = frame([-184, -170], -1.7);
const A13 = frame([103.3, -191.2], -3.5);
const HG = frame([-124.1, -243.5], -5.6);
const E9 = frame([369.0, -446.2], 64.4); // 캠퍼스 밖 동쪽 마당 주차장: 동쪽 가(u, 남남동) 0 ~ 59.3, v 0(동쪽 가) ~ 22(서쪽 가)
// 장애인 칸: 통로 쪽 모서리 (u, v) 부터 + along 쪽으로 빗금 통로 hatch m, 그 옆 칸 w m. 차는 세우지 않는다 (paths.js 가 파랗게 칠한다)
function disabled(fr, u, v, into, w, hatch, along = 'u') { const r = row(fr, u, v, along, into, 1); return { o: r.o, u: r.u, n: r.n, w, hatch }; }

export const LOTS = [
  {
    // 건설공학관 동쪽: 서쪽 줄(건물 앞), 가운데 두 줄, 동쪽 줄 (북쪽으로 길게). 통로 두 줄은 u 11.5, 28
    // 서쪽 줄은 v 6.4 ~ 31.4 10칸: 북쪽 끝은 북동 날개 남쪽 벽 작은 문으로 오르는 ㄱ자 계단(수치지형도 …173, 항공사진도 빈 자리),
    // 남쪽은 본관 동쪽 벽 차양과 계단(…172, v 32.7 ~ 42) 자리
    name: '건설공학관 동쪽', near: [-114, -82],
    rows: [row(A16, 8.0, 6.4, 'v', '-u', 10), row(A16, 15.0, 6.0, 'v', '+u', 17), row(A16, 25.0, 6.0, 'v', '-u', 17), row(A16, 31.0, -12.5, 'v', '+u', 24)],
    moves: [{ from: [-121.3, -98.1], to: A16.F(11.5, 4.0) }, { from: [-125.6, -51.5], to: A16.F(11.5, 50.9) }],
    // 건물 터 다지기(1층 바닥 19.1)가 동쪽 벽 앞 격자점(x -130)까지 올려 서쪽 줄 차가 1.3 ~ 1.7m 비탈에 섰다.
    // 항공사진: 차는 벽 바로 앞 주차장 높이에 머리를 대고 선다 (동쪽 벽 옆문은 1.5m 계단 …172 로 오른다). 그 격자점을 통로 쪽 땅 높이로
    lower: [[-130, -100, -125, -95], [-125, -100, -125, -95], [-130, -95, -125, -95], [-130, -90, -125, -90], [-130, -85, -125, -85], [-130, -80, -125, -80], [-130, -75, -125, -75], [-130, -70, -125, -70], [-130, -65, -125, -65]],
    // 동쪽 줄 북쪽 반: 칸 뒤끝(x -96) 너머 격자점 x -95 가 15.6 ~ 15.8 이라 칸이 동쪽으로 0.7m 기울었다. 항공사진에서 줄 동쪽은 나무 띠이고
    // 땅이 떨어지는 곳은 그 너머 수치지형도 옹벽(…776, 높이 1m, x -91.5)과 등고선 30 (x -88) → 그 격자점을 주차장 높이로
    raise: [-100, -95, -90, -85, -80].map((z) => [-95, z, -100, z, 99]),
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
    // 다시 잼 (사용자 2026-12-04 "주차장이 삐뚤빼뚤"): 틀에 맞춰 돌린 항공사진 1m 격자에서 북쪽 줄은 앞끝 v 9.3, 뒤끝 v 4.0 (수치지형도 도로경계),
    // 칸 9 + 장애인 칸(파랑, u 24.3 ~ 27.8), 그 동쪽은 노란 빗금. 예전 줄은 1.5m 북쪽이라 광장, 보행로에 걸려 한 칸도 서지 않았다.
    // 남쪽 줄은 앞끝 v 14.6, 차는 u 22.3 까지 (화단 섬은 u 22.5 부터). 동쪽 긴 줄 v 23.5 ~ 27.2 는 장애인 칸 (항공사진 파란 휠체어),
    // 서쪽 첫 토막은 나무 화단 섬(v -2) 과 경계 턱(v 14.8) 사이 6칸, 앞끝 u -4.6
    name: '대강당 동쪽', near: [58, 5],
    pts: [A4N.F(0.3, 2.3), A4N.F(30.5, 2.3), A4.F(5.6, -12.0), A4.F(5.6, 45), A4.F(-5.3, 50.5), A4.F(-9.8, 50), A4.F(-9.8, 39),
      A4.F(-5.3, 39), A4.F(-5.3, 15.2), A4.F(-10.6, 15.2), A4.F(-10.6, -1.6), A4.F(-5.3, -1.6), A4.F(-5.3, -6),
      A4N.F(29, 15.0), A4N.F(22.5, 15.0), A4N.F(22.5, 19.8), A4N.F(0.3, 19.8)],
    rows: [row(A4, 0.2, -11.5, 'v', '+u', 14), row(A4, 0.2, 27.3, 'v', '+u', 6), row(A4, -4.6, -0.3, 'v', '-u', 6), row(A4, -4.4, 39.5, 'v', '-u', 4),
      row(A4N, 1.8, 9.3, 'u', '-v', 9), row(A4N, 2.3, 14.6, 'u', '+v', 8)],
    marks: [disabled(A4N, 24.3, 9.3, '-v', 2.3, 1.2), disabled(A4, 0.2, 23.5, '+u', 2.5, 1.3, 'v')],
    moves: [{ from: [70.2, -6.2], to: A4.F(-2.4, 0) }, { from: [40.8, -24.8], to: A4N.F(2.0, 12.0) }, { from: [63.2, -23.7], to: A4N.F(25.5, 12.0) }],
    insert: [{ after: [47.2, 43.4], before: [70.2, -6.2], pt: A4.F(-2.5, 47) }],
    // 대강당 동쪽 벽 앞 줄(항공사진에 차 여섯 대): 칸 뒤끝이 OSM 면 서쪽 가(= 수치지형도 도로 경계 …7475) 밖 격자점 x 55 위에 놓이는데,
    // 그 점은 대강당 터 다지기로 14.2 (주차장 15.1) 라 칸이 0.8m 기울었다 → 주차장 높이 쪽으로 올리되 1층 바닥(14.83)보다 5cm 아래까지만
    raise: [[55, -5, 60, -5, 14.78], [55, 0, 60, 0, 14.78], [55, 5, 60, 5, 14.78]],
  },
  {
    // 배봉관 동쪽·남쪽: 건물 동쪽 벽 앞 세로 줄, 북쪽 위 마당 세 칸, 통로 건너 세로 줄, 창공관 북쪽 벽 앞 가로 줄,
    // 배봉관 남쪽 벽 앞 두 토막과 그 남쪽 긴 줄 두 토막
    name: '배봉관 동쪽', near: [45, -175],
    // 건물 동쪽 벽은 게임에서 x 42.2 (u 3.4 쯤): 세로 줄 뒤끝을 u 3.7 에. 통로 건너 줄은 OSM 면 동쪽 가(u 20.8) 안에
    // 다시 잼 (2026-12-04, 틀에 맞춰 돌린 항공사진): 북쪽 위 마당은 두 칸(v 10.7 ~ 15.7), 창공관 북쪽 줄은 계단 상자(u 24) 바로 옆 u 25 부터 11칸.
    // 배봉관 남쪽 벽 앞 서쪽 토막은 칸 폭 2.3m 6칸(x -5.2 ~ 8.7), 앞끝 v 12 (예전 줄은 1m 북쪽이라 면 밖으로 나가 한 칸도 서지 않았다).
    // 동쪽 토막은 빗금 + 장애인 칸(파랑) 다음 6칸, 앞끝 v 11.2 (예전 줄은 벽에 걸려 다섯 칸이 빠졌다). 남쪽 긴 줄 서쪽은 앞끝 v 16.9
    rows: [row(A17, 8.7, 14.5, 'v', '-u', 12), row(A17, 11.2, 10.7, 'v', '+u', 2), row(A17, 15.4, 26.5, 'v', '+u', 9), row(A17, 25.0, 25.5, 'u', '+v', 11),
      row(A17S, 18.6, 12.0, 'u', '-v', 6, 2.32), row(A17S, 50.9, 11.2, 'u', '-v', 6), row(A17S, 5.5, 16.9, 'u', '+v', 9), row(A17S, 47.6, 16.0, 'u', '+v', 12)],
    marks: [disabled(A17S, 46.6, 11.2, '-v', 2.6, 1.7)],
    // OSM 면 동쪽 끝이 서쪽 토막 여섯째 칸(x 8.7 까지)을 자른다
    nudge: [{ from: [8.2, -164.8], to: [9.3, -164.9] }, { from: [8.5, -160.6], to: [9.6, -160.65] }],
    moves: [{ from: [60.9, -183.1], to: A17.F(21.75, 22.7) }, { from: [87.8, -185.5], to: A17.F(48.73, 22.7) }],
    insert: [{ after: [44.3, -198.3], before: [50.6, -184.3], pt: A17.F(8.6, 15) }],
    // 남쪽 긴 줄 서쪽 끝 칸: 수치지형도 도로 경계(…7267)는 주차장 면을 x -21 (창의혁신관 북쪽 벽 앞 z -158)까지 잇는데,
    // 창의혁신관 터 다지기(19.5)가 격자점 (-20, -155) 를 올려 끝 칸이 0.8m 기울었다 → 옆 격자점(-15, -155) 높이로
    lower: [[-20, -155, -15, -155]],
  },
  {
    // 대학본부 남서쪽: 북쪽 벽 앞 한 줄 (항공사진 x -183.7 ~ -165.1), 서쪽 가 두 칸 (빗금 섬 북쪽).
    // 틀에 맞춰 돌린 항공사진: 줄 동쪽 끝 u 12.9 ~ 18.4 (x -171 ~ -165.5) 는 파랗게 칠한 장애인 칸 둘 (차가 서 있었다)
    name: '대학본부 남서쪽', near: [-174, -162],
    rows: [row(A39, 0.4, 5.2, 'u', '-v', 5), row(A39, 5.4, 11.0, 'v', '-u', 2)],
    marks: [disabled(A39, 12.9, 5.2, '-v', 2.25, 0.5), disabled(A39, 15.65, 5.2, '-v', 2.25, 0.5)],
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
    // 시립대학교 버스 차고지 (전농관 서쪽): 항공사진에는 흰 버스 두 대(대형, 중형)가 동서로 서 있고 칸 줄은 없다. 승용차 칸을 긋지 않는다.
    // 면: OSM 은 남북으로 긴 네모(진입로와 그 동쪽 풀밭까지)였다. 수치지형도 도로경계 A001 …7533 은 북쪽 진입로(폭 4m, x -364.5 ~ -360.6)에서
    // 동서로 긴 마당(x -387.7 ~ -345.1, z -2 ~ 14.3, 동남쪽 모서리 x -353.3 ~ -345.2 z 9.7 ~ 14.2 는 빠짐)으로 이어진다. 항공사진의 회색 마당과 같다.
    // 서쪽 끝 x -387 ~ -384 는 가건물(B001 …12330). 버스는 buses.js
    name: '버스 차고지', near: [-355, 0], rows: [],
    pts: [[-365.3, -3.5], [-364.9, -8.0], [-361.0, -8.0], [-361.2, -4.3], [-359.4, -1.8], [-358.7, -1.3], [-345.1, -1.2], [-345.2, 9.7], [-353.3, 9.7], [-353.3, 14.2], [-383.9, 14.2], [-383.9, -1.8], [-367.2, -1.8]],
    aisle: { ends: [[-359.3, -24.8], [-358.8, 8.4]], pts: [[-359.3, -24.8], [-362.6, -19.0], [-362.6, -4.5], [-361.2, 1.0]] },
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
    // 건물 터 다지기(1층 바닥 21.4)가 벽 앞 격자점(z -195)을 21.1 로 올려 칸이 순환로(20.1)와의 사이 비탈에 0.7m 기울었다.
    // 사진 3: 칸과 순환로 사이에 턱이 없다 → 그 격자점을 순환로 쪽 땅 높이로 (벽 밑 좁은 화단이 높이 차를 받는다)
    lower: [100, 105, 110, 115, 120, 125].map((x) => [x, -195, x, -190]),
  },
  {
    // 캠퍼스 밖 북쪽, 서울휘경초등학교 차양 주차장: 수치지형도 무벽건물 두 동(…2806, …2807, 길이 42m 깊이 5.6m) 아래 한 줄씩, 사이 통로 6.2m.
    // 항공사진: 차양 서쪽 7m 에도 흰 칸 선이 이어진다. 자동 칸은 통로 선(2m 남쪽으로 어긋남) 양옆과 면 가장자리를 따라 그어
    // 북쪽 건물 앞 화단 띠와 남쪽 차양 위에 차를 세웠다
    name: '휘경초 차양 주차장', near: [-110, -240],
    rows: [row(HG, -7.3, -0.8, 'u', '-v', 20, 2.48), row(HG, -7.1, 6.8, 'u', '+v', 19, 2.48)],
    nudge: [{ from: [-84.0, -256.0], to: [-82.0, -256.2] }],
    aisle: { ends: [[-135.1, -237.9], [-82.6, -242.1]], pts: [[-135.1, -237.9], HG.F(-6, 2.7), HG.F(41.5, 2.7)] },
  },
  {
    // 캠퍼스 밖 동쪽 마당 주차장 (x 349 ~ 395, z -446 ~ -383): V-World z19 항공사진은 밝은 콘크리트 마당. 차는 두 긴 가에 코를 대고 선다
    // (동쪽 가 v 0 ~ 5: u 10, 21.5, 24, 56 에 차, u 18 ~ 27 에 흰 칸 선 / 서쪽 가 v 17 ~ 22: u 9.5 ~ 32 에 차 8대, u 43.5 ~ 59 흰 칸 선과 차).
    // 가운데 12m 는 통로 (몇 대가 나란히 서 있음), 북쪽 끝 u 0 ~ 8 은 들어오는 자리. 자동 칸은 통로 선 양옆에 두 줄을 그어 가장자리가 비었다
    name: '동쪽 마당 주차장', near: [371.9, -414.7], pave: 'concrete',
    // 차 비율(fill): 항공사진 동쪽 줄 20칸에 4대, 서쪽 줄 15칸에 11대
    rows: [{ ...row(E9, 8.5, 5, 'u', '-v', 20), fill: 0.2 }, { ...row(E9, 9.5, 17, 'u', '+v', 9), fill: 0.75 }, { ...row(E9, 43.5, 17, 'u', '+v', 6), fill: 0.75 }],
  },
  {
    // 회기역 남쪽 콘크리트 마당 (x -57 ~ -22, z -766 ~ -688): V-World z19 항공사진에 칸 선이 없고 대형 버스 둘, 짐칸 트럭 둘
    // (buses.js DEPOT_BUSES), 승용차 여섯(LOOSE_CARS)이 흩어져 선다. 자동 칸(71칸, 네 줄)을 긋지 않는다
    name: '회기역 남쪽 마당', near: [-40, -727], rows: [], pave: 'concrete',
  },
];

// 칸 선 없이 선 승용차 (항공사진 자리): [x, z, 차 앞뒤 방향 각(도, 0 = 북쪽, 시계 방향)]
// 회기역 남쪽 마당: 북쪽 가에 코를 댄 넷 (북쪽에서 15° 동쪽으로 기움), 동쪽 가에 동서로 선 둘
export const LOOSE_CARS = [[-45.2, -751.9, 15], [-42.5, -753.8, 15], [-39.4, -755.7, 15], [-36.4, -754.0, 15], [-27.6, -719.3, 90], [-28.6, -711.7, 90]]
  .map(([x, z, d]) => { const nx = Math.sin(rad(d)), nz = -Math.cos(rad(d)); return { x, z, ax: -nz, az: nx, nx, nz, fill: 1 }; });

const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;

// 건물 터 다지기 뒤에: 주차장 가 격자점을 그 안쪽 땅 높이로 내린다 (lower: [격자 x, z, 기준 x, z], 높을 때만)
// 그다음 주차장마다 면 안 격자점(건물 안은 빼고)을 그 점들의 평면(최소제곱)에 맞춘다: 5m 격자와 건물 터 다지기가 남긴
// 울퉁불퉁함에 차가 비스듬히 서지 않게 (사용자: "주차장이 삐뚤빼뚤"). 평면에서 0.4m 넘게 벗어난 점(건물 터에 끌려 오른 가장자리 등)은
// 빼고 다시 맞추고, 남은 점이 60% 아래거나 남은 점의 흩어짐이 크면(두 층 마당, 비탈 통로) 그 주차장은 그대로 둔다
const PLANE = { minNodes: 4, out: 0.4, keep: 0.6, rms: 0.22, maxMove: 1.2 };
export function gradeLots(terrain, data) {
  const { nx, nz, step, x0, z0, h } = terrain, k = (x, z) => Math.round((z - z0) / step) * nx + Math.round((x - x0) / step);
  for (const L of LOTS) {
    const ref = (L.lower || []).map(([x, z, rx, rz]) => [k(x, z), h[k(rx, rz)]]); // 기준을 먼저 읽고 쓴다
    for (const [i, y] of ref) h[i] = Math.min(h[i], y);
  }
  if (!data) return;
  const blds = data.buildings.filter((b) => b.pts.length >= 3 && !b.canopy);
  const fit = (P) => { // z = a + b x + c z (가운데를 빼고 풀어 수치를 안정하게)
    const n = P.length, mx = P.reduce((s, p) => s + p.x, 0) / n, mz = P.reduce((s, p) => s + p.z, 0) / n, my = P.reduce((s, p) => s + p.y, 0) / n;
    let sxx = 0, szz = 0, sxz = 0, sxy = 0, szy = 0;
    for (const p of P) { const X = p.x - mx, Z = p.z - mz, Y = p.y - my; sxx += X * X; szz += Z * Z; sxz += X * Z; sxy += X * Y; szy += Z * Y; }
    const det = sxx * szz - sxz * sxz;
    const b = Math.abs(det) < 1e-6 ? 0 : (sxy * szz - szy * sxz) / det, c = Math.abs(det) < 1e-6 ? 0 : (szy * sxx - sxy * sxz) / det;
    return (x, z) => my + b * (x - mx) + c * (z - mz);
  };
  let done = 0;
  for (const a of data.areas) {
    if (a.t !== 'amenity=parking' || a.pts.length < 3 || a.noPlane) continue;
    const xs = a.pts.map((p) => p[0]), zs = a.pts.map((p) => p[1]);
    const i0 = Math.max(0, Math.ceil((Math.min(...xs) - x0) / step)), i1 = Math.min(nx - 1, Math.floor((Math.max(...xs) - x0) / step));
    const j0 = Math.max(0, Math.ceil((Math.min(...zs) - z0) / step)), j1 = Math.min(nz - 1, Math.floor((Math.max(...zs) - z0) / step));
    const P = [];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + i * step, z = z0 + j * step;
      if (!pip(x, z, a.pts) || blds.some((b) => pip(x, z, b.pts))) continue;
      P.push({ x, z, y: h[j * nx + i], i: j * nx + i });
    }
    if (P.length < PLANE.minNodes) continue;
    let f = fit(P), Q = P.filter((p) => Math.abs(p.y - f(p.x, p.z)) <= PLANE.out);
    if (Q.length < Math.max(PLANE.minNodes, P.length * PLANE.keep)) continue;
    f = fit(Q);
    const rms = Math.sqrt(Q.reduce((s, p) => s + (p.y - f(p.x, p.z)) ** 2, 0) / Q.length);
    if (rms > PLANE.rms) continue;
    for (const p of P) { const y = f(p.x, p.z); if (Math.abs(y - p.y) <= PLANE.maxMove) h[p.i] = y; }
    done++;
  }
  return done;
}
// 차도 고르기(통로 가로 기울기 없애기) 뒤에: 면 밖 칸 뒤끝 격자점을 통로 쪽 땅 높이로 올린다 (raise: [격자 x, z, 기준 x, z, 넘지 않을 높이])
export function raiseLots(terrain) {
  const { nx, step, x0, z0, h } = terrain, k = (x, z) => Math.round((z - z0) / step) * nx + Math.round((x - x0) / step);
  for (const L of LOTS) for (const [x, z, rx, rz, cap] of L.raise || []) h[k(x, z)] = Math.max(h[k(x, z)], Math.min(h[k(rx, rz)], cap));
}

export function planLots(data) {
  for (const L of LOTS) {
    let lot = data.areas.find((a) => a.t === 'amenity=parking' && pip(...L.near, a.pts));
    if (!lot && L.add) data.areas.push(lot = { t: 'amenity=parking', name: null, c: L.near.slice(), campus: true, pts: [] });
    if (!lot) continue; // OSM 이 바뀌면 손대지 않는다
    if (L.drop) { data.areas.splice(data.areas.indexOf(lot), 1); continue; } // 없어진 주차장
    if (L.pts) lot.pts = L.pts.map((p) => p.slice());
    for (const m of L.nudge || []) for (const p of lot.pts) if (near(p, m.from, 0.3)) { p[0] = m.to[0]; p[1] = m.to[1]; } // 면 꼭짓점 옮기기
    lot.rows = L.rows;
    if (L.marks) lot.marks = L.marks;
    if (L.pave) lot.pave = L.pave; // 'concrete': 밝은 콘크리트 마당 (paths.js)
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
