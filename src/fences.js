// 길가 울타리·난간 (docs/보수공사.md '도로, 인도, 계단 디테일' — 길가 울타리, 사용자 2026-12-10 "서칭해줘").
// 근거: 카카오맵 로드뷰 2026-07-13 촬영 파노라마 (번호 = 카카오 panoid, 괄호 = 게임 자리, 각도 = 보는 방위 °). OSM 에는 캠퍼스 안 울타리 선이 없다 (12-08 확인).
// 자리: 게임 길 선(world.js ROAD_FIX 를 반영한 선) 차도 가에서 0.3m 밖, 수치지형도 인도 면(data.sidewalks) 가에서 0.45m 밖
//   (인도 둘레를 따라 걷는 자동 따라가기 몸(0.3m)이 울타리를 스치지 않게). 다른 길·보도가 가로지르는 곳(그 길 반폭 + 0.5m 안)은 비웠다.
//   높이는 기둥마다 땅(meshHeight). 생김새·높이는 사진에서 어림.
// 충돌: 얇은 벽, bridges.js 물가 울타리처럼 소품(prop). 길찾기 길망의 지름길·이음은 crossesFence 로 울타리 선을 넘지 않는다 (route.js:
//   1m 마다 보는 검사는 두께 12~20cm 울타리를 건너뛴다 → 자동 따라가기가 울타리에 막히지 않게). 오가는 사람들(npc.js)도 울타리 너머 길가로 걷지 않는다.
// 사진은 있지만 넣지 않은 곳: 과학기술관 서쪽 길 서쪽 가(미래관 동쪽 검은 돌벽 앞 x -196.6, z -169 ~ -194)의 흰 세로살 울타리
//   (로드뷰 1212564351(-194.7, -183.8) 260°) — 게임은 그 띠에 미래관 동쪽 보도(ROAD_FIX)를 깔아 두어 울타리가 보도 한가운데에 선다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight } from './paths.js';

// kind: bars 회색 세로살 울타리(콘크리트 턱 위), parapet 콘크리트 턱 위 흰 관 난간, rail 검은 기둥·밤색 손잡이·검은 가로대, wood 나무 울타리
const FENCES = [
  // 북쪽 길 북쪽 가, 과학기술관 북쪽 주차장 앞 (x -142.5 ~ -131): 회색 세로살 울타리, 위아래 가로대, 낮은 콘크리트 턱 위.
  //   로드뷰 1212564318(-145.6, -218.4) 30°·340°, 1212564314(-135.6, -218.4) 20°, 1212564310(-125.6, -218.8) 290°.
  //   서쪽 끝은 주차장 들머리 길(OSM 914, 철망 문 1212564323(-155.6, -218.0) 45°) 앞에서 끊는다
  { kind: 'bars', pts: [[-142.48, -222.05], [-131.03, -222.25]] },
  // 북쪽 길 북쪽 가, 창의혁신관 북쪽 굽은 데(x -14)부터 동쪽 x 40 까지: 같은 회색 세로살 울타리.
  //   로드뷰 1212564265(-16.1, -226.3) 30°·75°, 1212564252(13.0, -219.1) 10°·60°. 1212564236(52.2, -212.3) 320° 쪽(x 45 너머)은 울타리 없이 잔디 비탈
  { kind: 'bars', pts: [[-13.98, -229.16], [-12.44, -229.21], [-5.38, -227.52], [2.17, -225.61], [20.68, -220.41], [29.26, -218.14], [39.23, -216.38], [39.97, -216.33]] },
  // 정보기술관 동쪽 인도 서쪽(건물 쪽) 가, z 3.5 ~ 28 (건물 쪽 땅이 낮다): 콘크리트 턱 위 흰 관 난간.
  //   로드뷰 1212564113(154.3, 5.8) 330°, 1212564109(153.9, 15.7) 250°, 1212564105(153.5, 25.7) 225°·345° (남쪽 끝은 턱이 끝나 땅 높이가 같아지는 곳)
  { kind: 'parapet', pts: [[148.43, 3.51], [148.39, 5.84], [147.47, 27.98]] },
  // 정보기술관 남쪽 인도 북쪽(건물 쪽) 가, x 89 ~ 137: 같은 턱과 흰 관 난간 (서쪽 끝 x 89 에서 턱이 북쪽으로 꺾여 끝난다).
  //   로드뷰 1212564073(88.4, 46.0) 20°·60°, 1212564076(98.4, 46.4) 330°, 1212564088(128.3, 47.2) 320°, 1212564092(138.3, 47.2) 290°
  { kind: 'parapet', pts: [[89.02, 38.97], [98.3, 39.13], [121.89, 40.12], [128.93, 40.49], [136.99, 40.73]] },
  // 하늘못 북쪽 길 북쪽 연석 (차도와 인도 사이), 중앙도서관 큰 계단 앞부터 횡단보도 서쪽까지: 검은 네모 기둥, 밤색 위 손잡이, 검은 가로대 셋.
  //   서쪽 끝(x 182.7) 너머는 점자블록 깔린 틈. 로드뷰 1212564540(186.0, -136.1) 0°, 1212564544(196.0, -135.3) 330°·40°, 1212564548(205.6, -132.5) 300°
  { kind: 'rail', pts: [[182.71, -140.9], [186.92, -141.36], [193.09, -140.93], [195.47, -140.38]] },
  // 같은 길 횡단보도 동쪽은 인도 북쪽 가(화단 앞)에 같은 꼴 울타리: 로드뷰 1212564544(196.0, -135.3) 40°, 1212564548(205.6, -132.5) 340°, 1212564557(225.1, -127.7) 300°
  { kind: 'rail', pts: [[202.04, -141.2], [208.5, -139.47], [227.99, -134.86]] },
  // 같은 길 남쪽 가 (하늘못 물가 비탈 위): 짙은 밤색 나무 울타리 (네모 기둥, 위아래 가로대, 촘촘한 세로살) — bridges.js 물가 울타리와 같은 꼴.
  //   하늘못 남쪽에서 오는 보도(OSM 839)가 길에 닿는 곳은 비운다. 로드뷰 1212564536(176.4, -134.1) 150°, 1212564544(196.0, -135.3) 200°, 1212564548(205.6, -132.5) 250°
  { kind: 'wood', pts: [[172.0, -132.59], [178.36, -134.58], [182.58, -135.6], [186.67, -135.67], [191.08, -135.35], [194.66, -134.43]] },
  { kind: 'wood', pts: [[198.18, -133.49], [201.97, -132.44]] },
];
// step: 기둥 간격, h: 높이(벽 충돌 높이도), t: 충돌 벽 반두께
const KIND = { bars: { step: 2.4, h: 1.2, t: 0.1 }, parapet: { step: 1.5, h: 1.05, t: 0.1 }, rail: { step: 2.0, h: 1.0, t: 0.06 }, wood: { step: 2.0, h: 1.0, t: 0.06 } };
export const FN_STATS = {}; // 시험용

// 길찾기(route.js)·오가는 사람들(npc.js)용: 곧은 토막 a-b 가 울타리 선을 가로지르나
const BOX = FENCES.map((F) => ({ P: F.pts, x0: Math.min(...F.pts.map((p) => p[0])), x1: Math.max(...F.pts.map((p) => p[0])), z0: Math.min(...F.pts.map((p) => p[1])), z1: Math.max(...F.pts.map((p) => p[1])) }));
export function crossesFence(ax, az, bx, bz) {
  for (const B of BOX) {
    if (Math.max(ax, bx) < B.x0 || Math.min(ax, bx) > B.x1 || Math.max(az, bz) < B.z0 || Math.min(az, bz) > B.z1) continue;
    for (let i = 1; i < B.P.length; i++) {
      const [cx, cz] = B.P[i - 1], [dx, dz] = B.P[i];
      const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
      const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
      if ((d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0)) return true;
    }
  }
  return false;
}

// 꺾인 선을 토막마다 step 남짓 간격 점으로 (꺾이는 점은 그대로 둔다)
function resample(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return out;
}

// 두 점 사이 네모 막대 (a, b: [x, y, z]) — bridges.js beam 과 같다
const _m = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _x = new THREE.Vector3(1, 0, 0);
function beam(a, b, sx, sy) {
  _a.set(...a); _b.set(...b);
  const g = new THREE.BoxGeometry(sx, sy, _a.distanceTo(_b));
  _m.lookAt(_a, _b, Math.abs(_b.x - _a.x) + Math.abs(_b.z - _a.z) < 1e-4 ? _x : _up);
  g.applyMatrix4(_m);
  g.translate((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2);
  return g;
}
const post = (x, y0, y1, z, s) => { const g = new THREE.BoxGeometry(s, y1 - y0, s); g.translate(x, (y0 + y1) / 2, z); return g; };

export function buildFences(terrain, opts = {}) {
  const H = meshHeight(terrain), group = new THREE.Group(), walls = [];
  const L = { grey: [], curb: [], white: [], black: [], brown: [], wood: [] };
  let len = 0;
  for (const F of FENCES) {
    const K = KIND[F.kind], P = resample(F.pts, K.step).map(([x, z]) => [x, H(x, z), z]);
    for (let i = 0; i < P.length; i++) {
      const [x, y, z] = P[i];
      if (F.kind === 'bars') L.grey.push(post(x, y + 0.15, y + 1.2, z, 0.06));
      else if (F.kind === 'parapet') L.white.push(post(x, y + 0.6, y + 1.05, z, 0.045));
      else if (F.kind === 'rail') L.black.push(post(x, y - 0.05, y + 1.0, z, 0.07));
      else L.wood.push(post(x, y - 0.1, y + 1.0, z, 0.12), post(x, y + 1.0, y + 1.07, z, 0.09));
      if (i === 0) continue;
      const [px, py, pz] = P[i - 1], at = (h) => [[px, py + h, pz], [x, y + h, z]], seg = Math.hypot(x - px, z - pz);
      // 사이 세로살: 토막을 s 간격으로 나눠 가운데에, 높이 y0 ~ y1 (땅 높이는 두 기둥 사이 곧게)
      const bars = (list, s, w, y0, y1) => {
        const n = Math.max(1, Math.round(seg / s));
        for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, sy = py + (y - py) * t; list.push(post(px + (x - px) * t, sy + y0, sy + y1, pz + (z - pz) * t, w)); }
      };
      if (F.kind === 'bars') { // 턱 0.15m, 위 가로대 1.15m, 아래 0.3m, 세로살 13cm 간격
        L.curb.push(beam(...at(0.05), 0.2, 0.25));
        L.grey.push(beam(...at(1.15), 0.05, 0.05), beam(...at(0.3), 0.05, 0.04));
        bars(L.grey, 0.13, 0.02, 0.15, 1.15);
      } else if (F.kind === 'parapet') { // 턱 0.6m (땅 밑 0.1m 부터), 위에 흰 관 손잡이
        L.curb.push(beam(...at(0.25), 0.2, 0.7));
        L.white.push(beam(...at(1.05), 0.05, 0.05));
      } else if (F.kind === 'rail') { // 밤색 위 손잡이 1m, 검은 가로대 셋
        L.brown.push(beam(...at(0.99), 0.09, 0.05));
        for (const h of [0.75, 0.5, 0.25]) L.black.push(beam(...at(h), 0.035, 0.035));
      } else { // bridges.js 물가 울타리: 위아래 가로대, 28cm 간격 세로살
        L.wood.push(beam(...at(0.92), 0.07, 0.09), beam(...at(0.18), 0.06, 0.08));
        bars(L.wood, 0.28, 0.035, 0.18, 0.92);
      }
      const nx = -(z - pz) / seg * K.t, nz = (x - px) / seg * K.t;
      const pts = [[px - nx, pz - nz], [x - nx, z - nz], [x + nx, z + nz], [px + nx, pz + nz]];
      walls.push({ pts, minx: Math.min(...pts.map((q) => q[0])), maxx: Math.max(...pts.map((q) => q[0])), minz: Math.min(...pts.map((q) => q[1])), maxz: Math.max(...pts.map((q) => q[1])), top: Math.max(py, y) + K.h, prop: true });
      len += seg;
    }
  }
  const add = (list, mat, name) => {
    if (!list.length) return;
    const m = new THREE.Mesh(mergeGeometries(list), mat);
    m.castShadow = m.receiveShadow = !!opts.shadows; m.name = name; group.add(m);
  };
  add(L.grey, new THREE.MeshStandardMaterial({ color: '#8e9599', roughness: 0.5, metalness: 0.5 }), '회색 세로살 울타리');
  add(L.curb, new THREE.MeshStandardMaterial({ color: '#c3c0b8', roughness: 0.9 }), '울타리 콘크리트 턱');
  add(L.white, new THREE.MeshStandardMaterial({ color: '#ecece8', roughness: 0.45, metalness: 0.2 }), '흰 관 난간');
  add(L.black, new THREE.MeshStandardMaterial({ color: '#2a2c2e', roughness: 0.6, metalness: 0.3 }), '검은 울타리');
  add(L.brown, new THREE.MeshStandardMaterial({ color: '#8a5a36', roughness: 0.7 }), '울타리 밤색 손잡이');
  add(L.wood, new THREE.MeshStandardMaterial({ color: '#7a5537', roughness: 0.8 }), '물가 나무 울타리');
  FN_STATS.count = FENCES.length; FN_STATS.len = +len.toFixed(1); FN_STATS.walls = walls.length;
  return { group, walls };
}
