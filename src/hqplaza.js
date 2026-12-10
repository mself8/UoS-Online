// 대학본부 앞 광장과 남쪽 큰 계단 (사용자 2026-12: 대로에서 대학본부로 갈 때는 계단을 올라간다).
// 근거
//   - 국토지리정보원 1:5000 수치지형도 37705063 계단 면 UFID …C03910000000000000175: 폭 6.8m, 남북 11.5m
//     (-157.5,-150.3)(-150.7,-150.7)(-149.7,-139.4)(-156.5,-138.6). 양옆 옹벽 1.0m (x -157.9, -149.8).
//   - 35m 등고선이 계단 아래 끝에서 3.5m 안으로 들어온다: 계단 발치는 35 아래, 광장은 35 위.
//   - 광장 서쪽 가 옹벽 2.0m (x -189, 서쪽 차도 34.4m), 동쪽 가는 계단 두 개(…181 폭 3.6m, …182 폭 3.0m)로 낮은 땅(34.9m)과 이어진다.
//   - 캠퍼스맵 7번 사진 1·2 (계단 발치에서 북쪽): 넓은 화강석 계단을 오르면 광장, 양옆 낮은 돌벽 위 철쭉 화단,
//     계단 꼭대기 양옆 큰 화분, 그 너머 현관.
// 5m 등고선 지형은 광장을 35.0m 로 두어 계단 자리에 단차가 없었다. 광장을 36.4m 로 올리면 서쪽 옹벽 2.0m, 계단 10단(1.5m)과 맞는다.
// (2023 리모델링 뒤 360도 사진의 계단은 넓은 3단 + 7단 + 6단 = 16단. 광장·발치 높이는 그대로 두고 1.5m 를 16단으로 나눈다: HQ_PLAZA.flights)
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
  // 계단 짜임 (동대문구청 VR 투어 서울시립대학교 360도 사진 2, 2023 리모델링 뒤, 계단 남쪽 마당에서): 아래부터 넓은 3단(양옆 화단 벽 밑까지 넓다),
  // 깊은 층계참(가운데 큰 화분), 7단, 좁은 층계참(화분), 6단, 꼭대기(화분). 위 끝에서 v 마다 단 n 개 (단 앞턱 간격 tread), 단 높이 = (광장 - 발치) / 모든 단 수.
  // 길이는 수치지형도 계단 면 11.5m 안에 나눴다 (층계참 깊이는 사진 어림). 예전 캠퍼스맵 사진(리모델링 전)은 한 줄 10단이었다
  flights: [{ v: 1.6, n: 6 }, { v: 5.12, n: 7 }, { v: 10.24, n: 3, wide: [-3.9, 3.55] }], tread: 0.42, // wide: 발치 돌벽 안쪽 면 사이
  pots: [{ v: 0.8, r: 0.45 }, { v: 4.62, r: 0.42 }, { v: 9.15, r: 0.62 }], // 가운데 줄 화분 (사진: 짙은 회색 사발 화분에 성긴 관목)
  beds: { west: 3.0, east: 4.4, v0: -0.5, v1: 10.24 }, // 양옆 화단 폭(벽 포함)과 범위 (위 끝에서 v)
  // 서쪽 가 옹벽 2.0m (수치지형도 F004 …810, 서쪽 차도와 광장 사이) 위 보도: 차도 쪽 격자점은 그대로 두어 차도가 기울지 않게 하고
  // 옹벽에서 주차장 서쪽 가(x -184.1)까지 비탈진 칸을 광장 높이 판으로 덮는다.
  // V-World 항공사진 (2026-12-04 확인): 옹벽 쪽 밝은 콘크리트 띠(x -189 ~ -186.6) + 주차장 쪽 붉은 벽돌 띠(x -186.6 ~ -184), 초록 없음.
  // 같은 사진에서 정면 계단 옆 철쭉 화단은 초록이라 꽃 핀 화단이 아니다. 남쪽 끝(z -157 ~ -155)에서 벽돌 띠가 서쪽 횡단보도로 꺾인다.
  // (예전에는 이 자리에 철쭉 화단을 두었다.)
  westBed: { x0: -189.2, xm: -186.6, x1: -184.1, z0: -177.5, z1: -152.5 },
  // 계단 발치 양옆 화강석 화단 돌벽 (동대문구청 VR 투어 360도 사진 2, 2023 리모델링 뒤): 큐브 면 고해상도(2304px) 서쪽·동쪽 면에서 벽 밑선을 땅 위 자리로
  // 옮겨 잼 (사진기 (-152.6,-133.0) 높이 1.65m). 땅은 평평하지 않아 (대로가 서쪽으로 갈수록 오르고 동쪽으로 내려감) 화소마다 시선을 게임 땅 높이와 만나게 했다.
  // 벽은 계단 양옆 선을 따라 남북으로 내려오다 둥글게 꺾여 캠퍼스 대로 북쪽 가(z -132)를 따라가고, 서쪽은 x -162, 동쪽은 x -143.6 에서 끝난다
  // (끝 x 는 수치지형도 옹벽 …781 끝 -161.6, 구조물 …488 끝 -143.8 과 맞다). 서쪽 벽은 대로가 오르는 만큼 끝으로 갈수록 낮아진다.
  // 꺾여 대로를 따라가는 줄은 수치지형도 도로 가(z -133.8 ~ -134.2), 옹벽 …781, 구조물 …488 과 같다. 처음에는 사진기를 (-152.7,-130.8) 로 잡아 이 줄이
  // 2m 남쪽(-132)으로 나왔는데, 멀리 보이는 건물 모서리 여섯(조형관 둘, 건설공학관 셋, 계단 화분)의 방위로 사진기 자리와 방위를 다시 맞추니
  // 2.2m 북쪽 (-152.6,-133.0), 방위 1.7° 덜 돈 자리로 나와 (어긋남 0.4°) 사진과 측량이 맞는다. 점은 벽 안쪽 면, side: 화단이 진행 방향 오른쪽(1)/왼쪽(-1)
  footWalls: [
    { side: 1, pts: [[-157.1, -138.9], [-157.0, -137.3], [-157.1, -135.7], [-157.45, -134.7], [-158.15, -134.1], [-159.25, -133.9], [-161.95, -133.8]] },
    { side: -1, pts: [[-149.6, -139.2], [-149.55, -138.0], [-149.25, -137.1], [-148.6, -135.8], [-147.9, -134.9], [-146.9, -134.35], [-143.6, -134.3]] },
  ],
  // 넓은 단 옆 난간 끝 기둥 (사진 2 고해상도 북쪽 면): 난간이 넓은 단 끝을 따라 내려와 발치 돌벽 안쪽 면 앞 땅에 선 기둥에서 끝난다.
  // 기둥 밑동 방위·내려본 각으로 서쪽 z -137.4, 동쪽 z -138.2. x 는 돌벽 안쪽 면 (위) 에서 10cm 안
  railFoot: [[-156.95, -137.4], [-149.7, -138.2]],
  // 보도 남쪽 끝 계단 (사용자 2026-12-06: 항공샷에 맞게): V-World 항공사진은 북쪽 길 횡단보도(줄무늬 x -194 ~ -188.3, z -156.5 ~ -152)의
  // 동쪽 끝이 옹벽 위 보도 남쪽 끝 벽돌 자리(x -189 ~ -184, z -157 ~ -152)에 닿고, 2011년 동문탑 사진에도 탑 왼쪽에 붉은 벽돌 계단이 보인다.
  // 보도(광장 높이)에서 서쪽으로 내려가 횡단보도(차도 높이)에 닿는 계단. 단 높이는 그 밑 땅보다 조금 위 (땅이 동쪽으로 오르는 비탈)
  westSteps: { x0: -189.2, x1: -185.0, z0: -156.7, n: 7 },
  // 보도 북쪽 끝에서 대학본부 서쪽 벽을 따라 북쪽으로 내려가는 계단 (수치지형도 C039 …000152, 폭 2.0m, 남북 25m):
  // (-186.9,-178.0)(-188.0,-191.5)(-188.9,-203.1)(-186.9,-203.3)(-186.0,-191.6)(-185.0,-178.2). 35m 등고선이 z -189.3 에서 계단을 가로지른다
  westStair: { pts: [[-185.95, -178.1], [-187.0, -191.55], [-187.9, -203.2]], w: 2.0, at35: 11.5 },
  // 땅을 맞출 범위: 광장 (z ≤ -150), 그 남쪽은 큰길 쪽 원래 땅으로 이어 붙인다
  box: { x0: -188, x1: -133, z0: -178, z1: -133 },
  stairCols: [-157.9, -149.8], // 계단 두 옹벽 사이 (이 안 격자점은 계단 단면을 따른다)
  // 동쪽 가 계단 (수치지형도 C039 …181, …182): 광장 → 동쪽 낮은 땅
  eastSteps: [{ pts: [[-133.9, -169.85], [-124.75, -170.6]], w: 3.6 }, { pts: [[-133.6, -163.4], [-124.15, -164.0]], w: 3.0 }],
};

// 대학본부 남서쪽 갈림목 (사용자 2026-12: "대학본부 앞 길도 도로와 연석이 어긋나서 연석이 도로 가운데까지 삐져나와",
// 2026-12-05: "대학본부 앞 주차장 모양", "장산곶매 동상 위치도 잘못된 거 같아").
// 근거: 수치지형도 37705063 도로경계 N3L_A0010000 …7543(섬과 주차장 서쪽 가), …7678(진입로 동쪽 풀밭 가)와 V-World z19 항공사진.
//   - 큰길에서 북쪽 길(x -191.5)과 주차장 진입로가 갈라지는 곳은 서쪽 인도(x -197)부터 동쪽 비탈 풀밭까지 한 판 아스팔트 마당이고,
//     경계석 섬은 북쪽 끝 하나뿐이다: 서쪽은 옹벽 위 보도(westBed) 앞 x -189.3, 남쪽은 둥근 머리(z -147.7), 동쪽은 남서→북동 곧은 변
//     ((-180.6,-148.6) → (-176.8,-153.8)). 항공사진에서도 흰 경계석 고리가 그 변을 따라 돌고, 동쪽 변 안쪽은 노란 빗금이다.
//     동문탑(장산곶매)은 이 섬 위에 선다 (landscape.js alumniTower).
//   - 진입로는 그 동쪽 변과 풀밭 가 사이(주차장 입구 x -176.8 ~ -169.6)로 오른다: OSM 선 그대로 ((-177.4,-148) → (-173.1,-154)).
//     항공사진 진입로의 흰 화살표도 x -176. (예전에는 진입로를 서쪽으로 3~5m 옮겨 섬 동쪽 반을 차도로 덮었다)
//   - 게임은 OSM 두 길 사이 쐐기를 잔디 섬으로 두어, 두 길 경계석이 마당 한가운데서 뾰족하게 만났다.
// 쐐기는 아스팔트 채움(차도 띠보다 6mm 낮게, 차도 경계석은 비운다), 섬은 경계석 높이.
const HQ_JUNCTION = {
  moves: [
    { from: [-182.0, -143.2], to: [-182.4, -143.6] },
  ],
  // 섬: 북쪽은 주차장 남쪽 가(z -154)까지 (그 사이 틈이 잔디 조각으로 남지 않게)
  island: [[-189.3, -152.5], [-189.3, -150.6], [-188.8, -149.5], [-187.9, -148.9], [-186.8, -148.3], [-186.1, -148.0], [-185.5, -147.8],
    [-184.8, -147.7], [-183.5, -147.7], [-182.6, -147.9], [-181.6, -148.1], [-181.0, -148.4], [-180.6, -148.6], [-178.5, -151.4], [-176.8, -153.8], [-176.8, -154.0], [-185.0, -154.0], [-185.0, -152.5]], // 서쪽 끝 북쪽 변은 보도 남쪽 계단 앞 (z -152.5)
  fill: [[-190.6, -136.0], [-185.6, -138.0], [-183.6, -142.6], [-180.4, -145.9], [-178.4, -148.8], [-177.6, -151.0], [-190.6, -151.0]],
  // 섬 동쪽 끝 노란 빗금 (V-World 항공사진: 섬 동쪽 곧은 변과 남북 선 x -180.3 사이, z -154.6 ~ -149.6). 노란 줄이 넓고(약 0.5m)
  // 사이 어두운 틈이 좁다, 줄은 동남쪽으로 기운다 (변에 거의 직각). 섬 다각형으로 한 번 더 자른다
  hatch: { pts: [[-180.4, -148.8], [-176.0, -154.0], [-180.4, -154.0]], dir: [0.83, 0.56], step: 0.85, w: 0.5 },
};
export function planHqJunction(data) {
  const near = (p, q, e) => Math.hypot(p[0] - q[0], p[1] - q[1]) < e;
  const hit = (q) => data.roads.some((r) => !r.area && r.t === 'service' && r.pts.some((p) => near(p, q, 0.3)));
  if (!HQ_JUNCTION.moves.every((m) => hit(m.from))) return; // OSM 이 바뀌면 손대지 않는다
  for (const r of data.roads) {
    if (r.area) continue;
    for (const p of r.pts) for (const m of HQ_JUNCTION.moves) if (near(p, m.from, 0.3)) { p[0] = m.to[0]; p[1] = m.to[1]; }
  }
  // 북쪽 길 횡단보도: 항공사진 줄무늬 가운데 z -154.3, 폭 4.5m (OSM 인도는 z -151 에서 건너 게임 횡단보도가 3m 남쪽, 3m 폭이었다).
  // 동쪽 끝은 옹벽 위 보도 남쪽 끝 계단(HQ_PLAZA.westSteps) 발치
  const fw = data.roads.find((r) => !r.area && r.t === 'footway' && near(r.pts[0], [-195.8, -151.2], 0.3) && near(r.pts[1], [-192.0, -150.9], 0.3) && r.pts[2] && near(r.pts[2], [-177.4, -148.0], 0.3));
  if (fw) { fw.pts = [fw.pts[0], [-195.7, -154.3], [-189.6, -154.3], [-185.6, -154.3], ...fw.pts.slice(2)]; fw.xw = 2.25; }
  data.islands = [...(data.islands || []), { pts: HQ_JUNCTION.island, flares: [{ pts: HQ_JUNCTION.fill, lift: -0.006 }], hatch: HQ_JUNCTION.hatch }];
}

// 계단 좌표: 가운데 선을 따라 v(아래로), 옆으로 u (동쪽 +)
function frame(P) {
  const [ax, az] = P.top, [bx, bz] = P.bot, L = Math.hypot(bx - ax, bz - az);
  const nx = (bx - ax) / L, nz = (bz - az) / L;
  return { x: ax, z: az, nx, nz, tx: nz, tz: -nx, L };
}
const W2 = (e, u, v) => [e.x + e.tx * u + e.nx * v, e.z + e.tz * u + e.nz * v];

// 계단 단면 높이 (v: 위 끝에서)
const risers = (P) => P.flights.flatMap((f) => Array.from({ length: f.n }, (_, k) => f.v + k * P.tread));
function profile(P) {
  const R = risers(P), r = (P.level - P.foot) / R.length;
  return (v) => P.level - r * R.filter((x) => x <= v + 1e-9).length;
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
      y = z <= -145 ? P.level - 1.1 : z <= -140 ? P.foot - 0.1 : P.foot; // -145 줄은 둘째 층계참 밑 (단 짜임 P.flights)
    } else if (x <= P.stairCols[0]) y = P.level + (dem - P.level) * sm((z + 150) / 15); // 서쪽: 원래 땅(남서쪽이 높다)으로
    else y = z <= -145 ? P.level : P.level + (dem - P.level) * sm((z + 150) / 17); // 동쪽: 큰길 쪽 비탈
    writes.push([k, y]);
  }
  for (const [k, y] of writes) h[k] = y;
  // 계단 서쪽 가(x -157 쯤)는 x -160 격자점(서쪽 둔덕 쪽 높은 땅)과 섞여 단보다 높아져 단을 밀어 올렸다: 그 두 점만 단 밑으로 낮춘다
  // (그 자리는 서쪽 화단 상자와 발치 돌벽 화단이 덮는다)
  for (const [x, z, y] of [[-160, -145, P.level - 0.9], [-160, -140, P.foot + 0.35]]) { const k = Math.round((z - z0) / step) * nx + Math.round((x - x0) / step); h[k] = Math.min(h[k], y); }
  // 서쪽 계단(westStair) 위쪽 절반 옆 땅: 35m 등고선이 계단과 대학본부 사이 땅을 z -189.5 까지 35 위로 둔다.
  // 계단 동쪽 격자점(x -185)을 계단보다 조금 낮게까지 올려, 계단이 풀밭 위에 떠 보이지 않게 (서쪽 x -190 은 차도라 그대로)
  {
    const i = Math.round((-185 - x0) / step);
    for (const [z, y] of [[-180, P.level - 0.35], [-185, P.level - 0.95], [-190, 35.0 - ABS - 0.1]]) { const k = Math.round((z - z0) / step) * nx + i; h[k] = Math.max(h[k], y); }
  }
  for (const b of data.buildings) if (b.campus && b.name === P.building) b.base = P.level + P.floorUp;
  for (const s of P.eastSteps) data.roads.push({ t: 'steps', pts: s.pts, w: s.w, name: '대학본부 동쪽 계단' });
  const W = P.westBed, [wsA, wsM, wsB] = P.westStair.pts;
  // 걷는 길 그물에만 (그림은 buildHqPlaza): 옹벽 위 보도 가운데 선과 그 북쪽 끝에서 내려가는 서쪽 계단. 빠져 있어 북쪽 순환로(과학기술관 쪽)에서
  // 대학본부로 가는 길찾기가 서쪽 길을 따라 큰길까지 내려갔다 큰 계단으로 되올라왔다. 보도에서 주차장 통로(z -160)로는 route.js LINKS 로 들어선다.
  // noMask: 이 자리 나무는 이미 keep(아래)이 비켜 두어, 나무 심기 격자는 그대로 둔다
  const wx = (W.x0 + W.x1) / 2;
  data.roads.push({ t: 'footway', pts: [[wx, -154.3], [wx, -160.0], [wx + 0.35, W.z0], wsA.slice()], w: 2.6, name: '대학본부 서쪽 보도', hidden: true, noMask: true });
  data.roads.push({ t: 'steps', pts: P.westStair.pts.map((p) => p.slice()), w: P.westStair.w, name: '대학본부 서쪽 계단', hidden: true, noMask: true });
  const stairKeep = [[wsA[0] - 2, wsA[1] + 0.5], [wsA[0] + 1.6, wsA[1] + 0.5], [wsM[0] + 1.6, wsM[1]], [wsB[0] + 1.6, wsB[1] - 0.5], [wsB[0] - 1.6, wsB[1] - 0.5], [wsM[0] - 1.6, wsM[1]]];
  return { P, e: frame(P), keep: [keepPoly(P), [[W.x0 - 1, W.z0], [W.x1 + 0.3, W.z0], [W.x1 + 0.3, W.z1], [W.x0 - 1, W.z1]], stairKeep] };
}

function keepPoly(P) {
  const e = frame(P), b = P.beds;
  return [W2(e, -P.w / 2 - b.west - 1, b.v0 - 2), W2(e, P.w / 2 + b.east + 1, b.v0 - 2), W2(e, P.w / 2 + b.east + 1, e.L + 1), W2(e, -P.w / 2 - b.west - 1, e.L + 1)];
}

// 계단, 위 끝 판, 발치 판, 양옆 화단(화강석 벽 + 낮은 땅덮개), 꼭대기 화분, 서쪽 옹벽 위 보도와 북쪽 계단. 걸을 수 있는 면과 충돌체를 함께 돌려준다
export function buildHqPlaza(G, terrain, opts = {}) {
  const group = new THREE.Group(), surfaces = [], colliders = [], props = [];
  if (!G) return { group, surfaces, colliders, props };
  const { P, e } = G, H = (x, z) => terrain.heightAt(x, z), prof = profile(P);
  const stone = [], wall = [], hedge = [], pots = [], bush = [], coping = [];
  const BUSH_TONES = ['#6f8a3a', '#56722f', '#41602c', '#7f9445', '#4b6a36'];
  const tint = (g, hex) => { const col = new THREE.Color(hex), n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let t = 0; t < n; t++) { arr[t * 3] = col.r; arr[t * 3 + 1] = col.g; arr[t * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.normal) g.deleteAttribute('normal'); return g; };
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
  const hw = P.w / 2, L = 0.03, R = risers(P), wideF = P.flights.find((f) => f.wide), vW = wideF ? wideF.v : Infinity;
  // 위 끝 판 (광장 높이), 단과 층계참 (단 앞턱 사이마다 한 판). 아래 넓은 단은 wide 폭
  const cuts = [P.beds.v0, ...R]; // 마지막 단 앞턱 남쪽은 발치 마당 땅 그대로
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], y = prof(a + 0.01), [u0, u1] = a >= vW - 1e-6 ? wideF.wide : [-hw, hw];
    const g = under(u0, u1, a, b), top = Math.max(y, g.hi + 0.04) + L;
    box(stone, u0, u1, a, b, g.lo - 0.4, top);
    surf(u0, u1, a, b, top);
  }
  // 양옆 화단: 2m 토막마다 윗면을 그 밑 땅보다 30cm, 옆 계단보다 60cm 높게 (계단 따라 층층이 낮아지는 돌벽)
  const beds = [[-hw - P.beds.west, -hw], [hw, hw + P.beds.east]];
  for (const [u0, u1] of beds) {
    const segs = Math.ceil((P.beds.v1 - P.beds.v0) / 2);
    for (let s = 0; s < segs; s++) {
      const a = P.beds.v0 + (P.beds.v1 - P.beds.v0) * s / segs, b = P.beds.v0 + (P.beds.v1 - P.beds.v0) * (s + 1) / segs;
      const g = under(u0, u1, a, b), top = Math.max(g.hi + 0.3, prof(b) + 0.6, Math.min(prof(a), P.level) + 0.35);
      box(wall, u0, u1, a, b, g.lo - 0.4, top);
      // 낮은 땅덮개: 360도 사진 2(2023 가을)에서 계단 옆 벽 너머는 낙엽 덮인 흙 비탈뿐 (철쭉 덩어리가 벽 위로 솟지 않는다), 여름 항공사진은 초록.
      // 예전에는 옛 캠퍼스맵 7번 사진대로 벽 위 0.6m 철쭉 상자 두 겹이었다
      box(hedge, u0 + 0.3, u1 - 0.3, a + (s ? 0 : 0.3), b - (s === segs - 1 ? 0.3 : 0), top - 0.05, top + 0.1);
      const c = [W2(e, u0, a), W2(e, u1, a), W2(e, u1, b), W2(e, u0, b)];
      colliders.push({ pts: c, minx: Math.min(...c.map((p) => p[0])), maxx: Math.max(...c.map((p) => p[0])), minz: Math.min(...c.map((p) => p[1])), maxz: Math.max(...c.map((p) => p[1])), top: top + 0.5 });
    }
  }
  // 계단 발치 화단 돌벽 (P.footWalls): 꺾은선 토막마다 벽(안쪽 면이 선), 그 뒤 화단 쪽에 벽 높이 흙 화단 띠. 높이는 발치 마당에서 1m 남짓
  // 벽은 꺾은선을 따라 한 덩어리로 잇는다 (꼭짓점마다 맞댄 이음, 앞면은 매끈하게 그늘): 360도 사진 2 서쪽 면에서 이 벽은 이음 없이 둥글게 굽은
  // 밝은 회색 화강석 벽에 윗면 가를 짙은 돌띠가 두른다. 예전에는 토막마다 따로 놓은 상자라 꺾이는 데마다 상자 끝이 삐져나오고 높이가 계단처럼 끊겼다
  const wallStrip = (Q, side, th, tops, lo) => { // lo: 밑 높이 (수 하나 또는 꼭짓점마다)
    const n = Q.length, nrm = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; return [-dz / L * side, dx / L * side]; };
    const O = Q.map((b, i) => {
      const n1 = nrm(Q[Math.max(0, i - 1)], Q[Math.max(1, i)]), n2 = nrm(Q[Math.min(n - 2, i)], Q[Math.min(n - 1, i + 1)]);
      let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
      const k = th / Math.max(0.5, mx * n1[0] + mz * n1[1]); return [b[0] + mx * k, b[1] + mz * k];
    });
    const pos = [], idx = [], quadStrip = (A, ya, B, yb, flip) => { // 꼭짓점 줄 둘 (A 줄 높이 ya[i], B 줄 높이 yb[i]) 사이 면
      const v0 = pos.length / 3;
      for (let i = 0; i < n; i++) pos.push(A[i][0], ya[i], A[i][1], B[i][0], yb[i], B[i][1]);
      for (let i = 0; i + 1 < n; i++) { const a0 = v0 + i * 2, a1 = a0 + 2; if (flip) idx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1); else idx.push(a0, a0 + 1, a1, a1, a0 + 1, a1 + 1); }
    };
    const bot = Array.isArray(lo) ? lo : Q.map(() => lo);
    quadStrip(Q, bot, Q, tops, side < 0); quadStrip(Q, tops, O, tops, side < 0); quadStrip(O, tops, O, bot, side < 0);
    for (const i of [0, n - 1]) { // 두 끝 마구리
      const v0 = pos.length / 3; pos.push(Q[i][0], bot[i], Q[i][1], Q[i][0], tops[i], Q[i][1], O[i][0], tops[i], O[i][1], O[i][0], bot[i], O[i][1]);
      if ((i === 0) === (side < 0)) idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); else idx.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  for (const W of P.footWalls || []) {
    const Q = W.pts, th = 0.35, bed = 1.6, N = Q.length - 1, segTop = [];
    let wallLo = Infinity;
    for (let i = 0; i < N; i++) {
      const p = Q[i], q = Q[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), tx = dx / len, tz = dz / len;
      const nx = -tz * W.side, nz = tx * W.side; // 화단 쪽
      const mx = (p[0] + q[0]) / 2 + nx * th / 2, mz = (p[1] + q[1]) / 2 + nz * th / 2;
      let lo = Infinity, hi = -Infinity;
      for (const [sx, sz] of [p, q, [p[0] + nx * bed, p[1] + nz * bed], [q[0] + nx * bed, q[1] + nz * bed]]) { const y = H(sx, sz); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const top = Math.max(hi + 0.45, P.foot + 1.05 - 0.15 * (i + 0.5) / N);
      const rot = Math.atan2(tx, tz);
      segTop.push(top); wallLo = Math.min(wallLo, lo - 0.4);
      const bg = new THREE.BoxGeometry(bed, top - lo + 0.35, len + 0.2); bg.rotateY(rot); bg.translate(mx + nx * (th / 2 + bed / 2), (top - 0.05 + lo - 0.4) / 2, mz + nz * (th / 2 + bed / 2)); hedge.push(bg);
      const c = [[p[0], p[1]], [q[0], q[1]], [q[0] + nx * (th + bed), q[1] + nz * (th + bed)], [p[0] + nx * (th + bed), p[1] + nz * (th + bed)]];
      colliders.push({ pts: c, minx: Math.min(...c.map((r) => r[0])), maxx: Math.max(...c.map((r) => r[0])), minz: Math.min(...c.map((r) => r[1])), maxz: Math.max(...c.map((r) => r[1])), top: top + 0.3 });
      // 화단 위 관목 덩이 (사진 2 고해상도 서쪽·동쪽 면: 벽 위 화단에 무릎 ~ 허리 높이 관목이 빽빽하고 빛이 섞임 — 연두, 올리브, 짙은 초록). 두 줄, 0.75m 마다
      const n = Math.max(1, Math.round(len / 0.75));
      for (let k = 0; k < n; k++) for (const [row, off] of [[0, th + 0.45], [1, th + 1.15]]) {
        const rr = ((Math.sin((i * 31 + k * 7 + row * 3 + Q.length) * 12.9898) * 43758.5453) % 1 + 1) % 1, r = 0.36 + rr * 0.2, a = (k + 0.5 + (row ? 0.35 : 0) - 0.15 + rr * 0.3) / n;
        const x = p[0] + dx * Math.min(1, a) + nx * off, z = p[1] + dz * Math.min(1, a) + nz * off;
        const gb = new THREE.IcosahedronGeometry(r, 1); gb.scale(1, 0.72, 1); gb.translate(x, top - 0.05 + r * 0.42, z);
        bush.push(tint(gb, BUSH_TONES[Math.floor(rr * 997) % BUSH_TONES.length]));
      }
    }
    const tops = Q.map((_, j) => Math.max(segTop[Math.max(0, j - 1)], segTop[Math.min(N - 1, j)])); // 꼭짓점 높이: 옆 토막 가운데 높은 쪽 (화단 흙이 벽 위로 나오지 않게)
    wall.push(wallStrip(Q, W.side, th, tops, wallLo));
    // 윗면 돌띠: 벽보다 앞뒤로 3cm 넓고 8cm 두께
    const Qc = Q.map((p, j) => { const q = Q[Math.min(N, j + 1)], r = Q[Math.max(0, j - 1)], dx = q[0] - r[0], dz = q[1] - r[1], L = Math.hypot(dx, dz) || 1; return [p[0] + dz / L * W.side * 0.03, p[1] - dx / L * W.side * 0.03]; });
    coping.push(wallStrip(Qc, W.side, th + 0.06, tops.map((t) => t + 0.06), tops.map((t) => t - 0.02)));
  }
  // 서쪽 옹벽 위 보도: 광장 높이 판 하나 (옹벽 쪽 콘크리트 띠 + 주차장 쪽 벽돌 띠). 옹벽 쪽과 북쪽 끝(계단 밖)에는 얇은 벽을 두어
  // 아래 차도·풀밭에서 뛰어오르지 않게 한다. 남쪽 끝 5m (횡단보도로 꺾이는 곳)와 주차장 쪽은 열어 둔다
  const walk = [], brick = [];
  const slab = (list, x0, x1, z0, z1, y0, y1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); list.push(g); };
  const edge = (x0, x1, z0, z1, top) => colliders.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], minx: x0, maxx: x1, minz: z0, maxz: z1, top });
  let walkTop;
  {
    const W = P.westBed;
    let lo = Infinity, hi = -Infinity;
    for (let x = W.x0; x <= W.x1 + 1e-6; x += 0.5) for (let z = W.z0; z <= W.z1 + 1e-6; z += 0.5) { const y = H(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const top = walkTop = Math.max(hi + 0.02, P.level + 0.03);
    // 띠마다 바닥부터 윗면까지 한 상자 (콘크리트 띠의 서쪽 면이 옹벽 면). 윗면 밑에 다른 상자를 두면 땅 검사가 그 윗면을 땅에 묻힌 면으로 본다
    const SS = P.westSteps;
    slab(walk, W.x0, W.xm, W.z0, SS.z0, lo - 0.4, top);
    slab(brick, W.xm, W.x1, W.z0, SS.z0, lo - 0.4, top);
    slab(brick, SS.x1, W.x1, SS.z0, W.z1, lo - 0.4, top);
    const rect = (x0, x1, z0, z1, y) => surfaces.push({ poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], minx: x0, maxx: x1, minz: z0, maxz: z1, y });
    rect(W.x0, W.x1, W.z0, SS.z0, top); rect(SS.x1, W.x1, SS.z0, W.z1, top);
    // 남쪽 끝 계단: 동쪽(보도 높이)에서 서쪽(차도 쪽)으로 n 단. 단마다 윗면은 그 밑 땅 가장 높은 곳 + 8cm (보도 높이를 넘지 않게)
    const t = (SS.x1 - SS.x0) / SS.n;
    for (let i = 0; i < SS.n; i++) {
      const xa = SS.x1 - i * t, xb = xa - t;
      let hm = -Infinity; for (let x = xb; x <= xa + 1e-6; x += t / 3) for (let z = SS.z0; z <= W.z1 + 1e-6; z += 0.5) hm = Math.max(hm, H(x, z));
      const y = Math.min(top, hm + 0.08); // 땅에 깐 길 그림(+5cm)보다 위
      slab(brick, xb, xa, SS.z0, W.z1, lo - 0.4, y);
      rect(xb, xa, SS.z0, W.z1, y);
    }
    edge(W.x0 - 0.2, W.x0 + 0.05, W.z0 - 0.2, W.z1 - 5, top + 0.5);
    edge(W.x0 - 0.2, P.westStair.pts[0][0] - P.westStair.w / 2, W.z0 - 0.2, W.z0 + 0.05, top + 0.5);
  }
  // 대학본부 서쪽 계단: 보도 북쪽 끝(보도 높이)에서 북쪽 끝 땅까지. 위에서부터 단(0.35m)마다, 한 단(약 16cm) 내려가도
  // 위·아래 끝을 잇는 곧은 선과 그 밑 땅(+6cm)보다 낮아지지 않으면 내려간다 → 땅이 평평한 곳은 층계참, 비탈은 계단.
  // 35m 등고선 자리(at35)는 해발 35.0 을 넘지 않게 곧은 선을 두 토막으로
  {
    const S = P.westStair, hw = S.w / 2, segs = [];
    let L = 0;
    for (let i = 0; i + 1 < S.pts.length; i++) {
      const [ax, az] = S.pts[i], [bx, bz] = S.pts[i + 1], l = Math.hypot(bx - ax, bz - az);
      segs.push({ ax, az, nx: (bx - ax) / l, nz: (bz - az) / l, l, s0: L }); L += l;
    }
    const seg = (s) => segs.find((q) => s <= q.s0 + q.l + 1e-6) || segs[segs.length - 1];
    const pt = (s, u) => { const g = seg(s), t = s - g.s0; return [g.ax + g.nx * t + g.nz * u, g.az + g.nz * t - g.nx * u]; };
    const under = (s0, s1) => { let lo = Infinity, hi = -Infinity; for (let s = s0; s <= s1 + 1e-6; s += 0.25) for (let u = -hw; u <= hw + 1e-6; u += 0.5) { const y = H(...pt(Math.min(s, L), u)); lo = Math.min(lo, y); hi = Math.max(hi, y); } return { lo, hi }; };
    const top = walkTop, bot = under(L - 0.6, L).hi + 0.03, y35 = 35.0 - ABS;
    const lin = (s) => (s < S.at35 ? top + (Math.min(top, Math.max(y35, bot)) - top) * s / S.at35 : Math.max(y35, bot) + (bot - Math.max(y35, bot)) * (s - S.at35) / (L - S.at35));
    const RISE = 0.165, TREAD = 0.35, pieces = [];
    let y = top;
    for (let s = 0; s < L - 1e-6;) {
      const s1 = Math.min(L, s + TREAD), need = Math.max(lin(s1), under(s, s1).hi + 0.06);
      if (s > 0.6 && y - RISE >= need - 1e-6) y -= RISE;
      const last = pieces[pieces.length - 1], g = seg(s + 1e-4);
      if (last && Math.abs(last.y - y) < 1e-6 && last.g === g) last.s1 = s1; else pieces.push({ s0: s, s1, y, g });
      s = s1;
    }
    for (const q of pieces) {
      const g = q.g, s0 = Math.max(q.s0, g.s0), s1 = Math.min(q.s1, g.s0 + g.l), { lo } = under(s0, s1);
      const [cx, cz] = pt((s0 + s1) / 2, 0), len = s1 - s0 + (s1 < L - 1e-6 ? 0.02 : 0);
      const geo = new THREE.BoxGeometry(S.w, q.y - lo + 0.3, len);
      geo.rotateY(Math.atan2(g.nx, g.nz)); geo.translate(cx, (q.y + lo - 0.3) / 2, cz); stone.push(geo);
      const c = [pt(s0, -hw), pt(s0, hw), pt(s1, hw), pt(s1, -hw)];
      surfaces.push({ e: { x: g.ax, z: g.az, tx: g.nz, tz: -g.nx, nx: g.nx, nz: g.nz }, u0: -hw, u1: hw, v0: s0 - g.s0, v1: s1 - g.s0, y: q.y,
        minx: Math.min(...c.map((p) => p[0])), maxx: Math.max(...c.map((p) => p[0])), minz: Math.min(...c.map((p) => p[1])), maxz: Math.max(...c.map((p) => p[1])) });
    }
  }
  // 가운데 줄 화분 (P.pots): 짙은 회색 사발에 성긴 관목 덩이. 높이는 그 자리 단 윗면
  for (const Q of P.pots) {
    const [x, z] = W2(e, 0, Q.v), y = Math.max(prof(Q.v), H(x, z)) + L, r = Q.r, h = r * 1.15;
    const g = new THREE.CylinderGeometry(r, r * 0.62, h, 20); g.translate(x, y + h / 2, z); pots.push(g);
    const ft = new THREE.CylinderGeometry(r * 0.45, r * 0.5, 0.08, 14); ft.translate(x, y + 0.04, z); pots.push(ft);
    for (let k = 0; k < 4; k++) { // 사발 위 관목: 사진 2 에서 둥근 공으로 다듬은 것이 아니라 사발보다 조금 좁고 낮게 봉긋한 성긴 덩이 (빛이 섞임). 가운데 하나 + 둘레 셋
      const a = k * 2.1 + Q.v, rr = k ? r * 0.55 : r * 0.7, ox = k ? Math.cos(a) * r * 0.42 : 0, oz = k ? Math.sin(a) * r * 0.42 : 0;
      const gb = new THREE.IcosahedronGeometry(rr, 1); gb.scale(1, 0.7, 1); gb.translate(x + ox, y + h + rr * (k ? 0.2 : 0.4), z + oz);
      bush.push(tint(gb, BUSH_TONES[(k + Math.round(Q.v * 10)) % BUSH_TONES.length]));
    }
    props.push({ x, z, r: r + 0.05, h: h + r });
  }
  // 계단 양옆 쇠 난간: 동대문구청 VR 투어 서울시립대학교 360도 사진 2 (계단 남쪽 마당에서, 2023 리모델링 뒤): 계단 두 가장자리를 따라
  // 은색 관 난간(위 손잡이 + 가운데 가로대, 1.5m 남짓 간격 기둥)이 단 기울기대로 내려오고 위·아래 끝은 조금 수평으로 나온다
  const rails = [], up = new THREE.Vector3(0, 1, 0);
  const bar = (p, q, r) => { const d = new THREE.Vector3().subVectors(q, p), len = d.length(); const g = new THREE.CylinderGeometry(r, r, len, 6); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); g.translate(p.x, p.y, p.z); rails.push(g); };
  {
    // 사진: 난간은 꼭대기에서 좁은 단 양옆을 따라 내려온다. 단 앞턱 선을 따라 비탈, 층계참에서는 수평
    const fl = P.flights.filter((f) => !f.wide), r = (P.level - P.foot) / R.length, keysV = [], keysY = [];
    let y0 = P.level, cnt = 0;
    keysV.push(fl[0].v - 0.35); keysY.push(y0);
    for (const f of fl) { const before = P.level - r * cnt; keysV.push(f.v, f.v + f.n * P.tread); keysY.push(before, before - r * f.n); cnt += f.n; }
    keysV.push(keysV[keysV.length - 1] + 0.35); keysY.push(keysY[keysY.length - 1]);
    const yAt = (v) => { for (let i = 1; i < keysV.length; i++) if (v <= keysV[i] + 1e-9) return keysY[i - 1] + (keysY[i] - keysY[i - 1]) * (v - keysV[i - 1]) / ((keysV[i] - keysV[i - 1]) || 1); return keysY[keysY.length - 1]; };
    const pt = (u, v, dy) => { const [x, z] = W2(e, u, v); return new THREE.Vector3(x, yAt(v) + L + dy, z); };
    const va = keysV[0], vb = keysV[keysV.length - 1];
    for (const u of [-hw + 0.12, hw - 0.12]) {
      for (const dy of [0.9, 0.45]) for (let i = 0; i + 1 < keysV.length; i++) if (keysV[i + 1] - keysV[i] > 1e-6) bar(pt(u, keysV[i], dy), pt(u, keysV[i + 1], dy), dy > 0.5 ? 0.025 : 0.016);
      const nPost = Math.max(2, Math.round((vb - va) / 1.5));
      for (let k = 0; k <= nPost; k++) { const v = va + (vb - va) * k / nPost; bar(pt(u, v, 0), pt(u, v, 0.9), 0.02); }
    }
    // 아래쪽 (사진 2 고해상도 북쪽 면, 예전 저해상도로는 못 봤다): 좁은 단 난간이 깊은 층계참 옆 돌벽 위로 비스듬히 벌어져 넓은 3단 끝을 따라 내려오고,
    // 발치 돌벽 안쪽 면 앞으로 조금 더 가서 땅에 선 기둥에서 끝난다. 가로대 둘, 꺾이는 곳마다 기둥
    const wf = P.flights.find((f) => f.wide);
    if (wf && P.railFoot) {
      const yL = P.level - r * (R.length - wf.n), vEnd = wf.v + wf.n * P.tread;
      const at = (u, v, y) => { const [x, z] = W2(e, u, v); return new THREE.Vector3(x, y + L, z); };
      [[-1, wf.wide[0] + 0.12, P.railFoot[0]], [1, wf.wide[1] - 0.12, P.railFoot[1]]].forEach(([sd, uw, [fx, fz]]) => {
        const pts = [at(sd * (hw - 0.12), vb, yL), at(uw, wf.v - 0.05, yL), at(uw, vEnd, P.foot), new THREE.Vector3(fx, H(fx, fz) + 0.1 + L, fz)];
        for (const dy of [0.9, 0.45]) for (let i = 0; i + 1 < pts.length; i++) bar(pts[i].clone().setY(pts[i].y + dy), pts[i + 1].clone().setY(pts[i + 1].y + dy), dy > 0.5 ? 0.025 : 0.016);
        for (const p of pts.slice(1)) bar(p.clone().setY(p.y - 0.15), p.clone().setY(p.y + 0.9), 0.02);
      });
    }
  }
  const add = (list, mat, name) => {
    if (!list.length) return;
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
    m.name = name; m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows;
    group.add(m);
  };
  add(stone, new THREE.MeshStandardMaterial({ color: '#c6c2b8', roughness: 0.85 }), '계단');
  add(wall, new THREE.MeshStandardMaterial({ color: '#b9b7b0', roughness: 0.8 }), '화단 벽'); // 사진 2: 밝은 회색 화강석 (예전 누런 베이지)
  add(coping, new THREE.MeshStandardMaterial({ color: '#8e8c86', roughness: 0.7 }), '화단 벽 윗돌');
  add(walk, new THREE.MeshStandardMaterial({ color: '#c8c4bb', roughness: 0.85 }), '서쪽 옹벽 보도');
  add(brick, new THREE.MeshStandardMaterial({ color: '#ad6f5c', roughness: 0.9 }), '서쪽 보도 벽돌');
  add(hedge, new THREE.MeshStandardMaterial({ color: '#3f6435', roughness: 0.95 }), '철쭉');
  add(pots, new THREE.MeshStandardMaterial({ color: '#4d4d4b', roughness: 0.6 }), '화분');
  if (bush.length) { // 화단 관목: 꼭짓점 빛, 면마다 그늘 (flat)
    const m = new THREE.Mesh(mergeGeometries(bush.map((g) => (g.index ? g.toNonIndexed() : g))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    m.geometry.computeVertexNormals(); m.name = '발치 화단 관목'; m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; group.add(m);
  }
  add(rails, new THREE.MeshStandardMaterial({ color: '#c9cdd0', metalness: 0.5, roughness: 0.35 }), '계단 난간');
  return { group, surfaces, colliders, props };
}
