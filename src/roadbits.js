// 길 위 작은 시설: 차도의 과속방지턱, 보행로 입구의 볼라드 (docs/보수공사.md '도로, 인도, 계단 디테일 살려야됨').
// 근거: OpenStreetMap (© OpenStreetMap contributors, ODbL) 2026-11-09 캠퍼스 둘레 원본 (api.openstreetmap.org/api/0.6/map,
//   위도 37.5815 ~ 37.5875, 경도 127.0535 ~ 127.0640) 의 traffic_calming=hump 점 11개와 barrier=bollard 점 4개.
//   시대인재관 앞 턱 (127.5, -187.5) 은 교수님이 둔 과속방지턱 주의표지 (rest.js ROAD_SIGNS, 위키미디어 2026-05-28 사진) 와 같은 길이다.
// 과속방지턱: 원호형, 차 가는 방향 폭 3.6m, 높이 10cm, 노랑과 흰색을 번갈아 45° 빗금 (국토교통부 도로안전시설 설치 및 관리지침을 옮긴
//   경기일보 2024-01-16 기사·생활정보 기사). 빗금 한 줄 폭 45cm 는 어림. OSM 점은 몇 m 어긋날 수 있어 횡단보도 줄무늬와 겹치면 길을 따라 비켜 세운다.
//   땅 높이(surfaces)에 넣어 사람·자전거·달리는 차가 턱을 타고 넘는다.
// 볼라드: OSM 점이 놓인 길을 가로질러 1.5m 간격으로 두 개. 길 가운데는 비운다 (길 안내 선과 자동 따라가기가 가운데로 지나간다).
//   높이 0.9m, 지름 16cm, 위쪽 흰 반사띠 (서울 길가 볼라드 어림).
//   자주터 남쪽 볼라드는 주차장 통로 끝 (달리는 차는 주차장 통로를 다니지 않는다, traffic.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight, AISLE_W } from './paths.js';
import { roadW } from './landscape.js';

const HUMPS = [ // [x, z] (build_campus.py to_xz 와 같은 원점), OSM 노드 번호
  [156.17, -150.39], // 4872695547 시대인재관 동쪽 길
  [127.5, -187.54], // 11247159685 시대인재관 앞 길 (테니스장 오르막 횡단보도 서쪽)
  [-328.06, 176.07], // 13568916359
  [-479.32, 188.01], [-460.66, 169.39], [-513.84, 241.5], [-530.74, 267.92], [-494.69, 212.82], // 전농로27길
  [-462.39, 186.03], [-453.5, 199.02], [-445.57, 211.56], // 전농로29길
];
const BOLLARDS = [ // [x, z], OSM 노드 4873519378 · 4873519379 · 4873519380 · 4873521731
  [-29.47, 33.64], [9.26, -37.5], [-29.99, -37.47], [-104.23, -114.28],
];
const CAR = { service: 1, living_street: 1, unclassified: 1, residential: 1, tertiary: 1, secondary_link: 1, secondary: 1 };
const LIFT = 0.075; // 차도 높이 (paths.js LIFT.road)
const HL = 3.6, HH = 0.1; // 과속방지턱 폭(차 방향), 높이
const R = (HL * HL / 4 + HH * HH) / (2 * HH); // 원호 반지름
const prof = (u) => Math.max(0, Math.sqrt(Math.max(0, R * R - u * u)) - (R - HH));

export const RB_STATS = {}; // 시험용

// 가장 가까운 길 토막: { r, x, z (길 가운데 선 위 점), t: [tx, tz], d }
function nearestRoad(roads, x, z, ok) {
  let best = null;
  for (const r of roads) {
    if (r.area || r.pts.length < 2 || !ok(r)) continue;
    const P = r.pts;
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      if (L2 < 1e-6) continue;
      const s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), px = ax + dx * s, pz = az + dz * s, d = Math.hypot(x - px, z - pz);
      if (!best || d < best.d) { const L = Math.sqrt(L2); best = { r, x: px, z: pz, t: [dx / L, dz / L], d }; }
    }
  }
  return best;
}
const widthOf = (r) => (r.sv === 'parking_aisle' ? AISLE_W : roadW(r) || (CAR[r.t] ? 5 : 2));

// 과속방지턱 칠: 노랑·흰 45° 빗금 (1.8m 네모 한 장에 두 쌍), 바랜 얼룩
function humpTexture() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N), Y = [226, 178, 38], W = [236, 235, 228];
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = ((i + j) / N) % 0.5 < 0.25 ? Y : W, n = (rnd() - 0.5) * 18, o = (j * N + i) * 4;
    img.data[o] = k[0] + n; img.data[o + 1] = k[1] + n; img.data[o + 2] = k[2] + n * 0.8; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// zebra: paths.js 횡단보도 { x, z, dx, dz (차 가는 방향), half (줄무늬 폭의 절반), w (차도 폭) }
export function buildRoadBits(zebra, data, terrain, { snowU } = {}, opts = {}) {
  const H = meshHeight(terrain), group = new THREE.Group(), surfaces = [], props = [];
  const pos = [], uv = [], placed = [], rects = [];
  for (const [ox, oz] of HUMPS) {
    const nr = nearestRoad(data.roads, ox, oz, (r) => CAR[r.t]);
    if (!nr || nr.d > 3) continue;
    const t = nr.t, n = [-t[1], t[0]], W = widthOf(nr.r) - 0.04;
    let cx = nr.x, cz = nr.z, moved = 0;
    // 같은 차도의 횡단보도와 겹치면 길을 따라 비킨다 (줄무늬 끝에서 0.4m)
    for (const c of zebra) {
      const ex = c.x - cx, ez = c.z - cz;
      if (Math.abs(c.dx * t[0] + c.dz * t[1]) < 0.8 || Math.abs(ex * n[0] + ez * n[1]) > W / 2 + 1) continue;
      const s = ex * t[0] + ez * t[1], need = c.half + HL / 2 + 0.4;
      if (Math.abs(s) >= need) continue;
      const m = (need - Math.abs(s)) * (s > 0 ? -1 : 1);
      cx += t[0] * m; cz += t[1] * m; moved += m;
    }
    const at = (u, v) => [cx + t[0] * u + n[0] * v, cz + t[1] * u + n[1] * v];
    const y = (u, v) => { const [x, z] = at(u, v); return H(x, z) + LIFT + prof(u) + 0.004; };
    const NU = 16, NV = Math.max(2, Math.ceil(W / 0.5));
    const vert = (u, v, yy, su, sv) => { const [x, z] = at(u, v); pos.push(x, yy, z); uv.push(su, sv); };
    const tex = (u, v) => [(v + W / 2) / 1.8, (u + HL / 2) / 1.8];
    // 윗면
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const u0 = -HL / 2 + (HL * i) / NU, u1 = -HL / 2 + (HL * (i + 1)) / NU, v0 = -W / 2 + (W * j) / NV, v1 = -W / 2 + (W * (j + 1)) / NV;
      const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      for (const k of [0, 2, 1, 0, 3, 2]) { const [u, v] = q[k]; vert(u, v, y(u, v), ...tex(u, v)); }
    }
    // 양 끝 옆면 (차도 가장자리): 차도 높이에서 윗면까지
    for (const v of [-W / 2, W / 2]) for (let i = 0; i < NU; i++) {
      const u0 = -HL / 2 + (HL * i) / NU, u1 = -HL / 2 + (HL * (i + 1)) / NU;
      const [x0, z0] = at(u0, v), [x1, z1] = at(u1, v), b0 = H(x0, z0) + LIFT - 0.01, b1 = H(x1, z1) + LIFT - 0.01;
      const quad = [[u0, b0], [u1, b1], [u1, y(u1, v)], [u0, y(u0, v)]];
      for (const k of (v < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])) { const [u, yy] = quad[k]; vert(u, v, yy, 0.05, 0.05); } // 바깥(-n / +n)을 보게
    }
    const poly = [at(-HL / 2, -W / 2), at(HL / 2, -W / 2), at(HL / 2, W / 2), at(-HL / 2, W / 2)];
    surfaces.push({ poly, minx: Math.min(...poly.map((p) => p[0])), maxx: Math.max(...poly.map((p) => p[0])), minz: Math.min(...poly.map((p) => p[1])), maxz: Math.max(...poly.map((p) => p[1])),
      f: (x, z) => H(x, z) + LIFT + prof((x - cx) * t[0] + (z - cz) * t[1]) });
    placed.push({ x: +cx.toFixed(2), z: +cz.toFixed(2), moved: +moved.toFixed(2), w: +W.toFixed(2), road: nr.r.t });
    rects.push({ cx, cz, t, n, W, ...surfaces[surfaces.length - 1] });
  }
  if (pos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ map: humpTexture(), roughness: 0.78, metalness: 0 });
    m.onBeforeCompile = (sh) => { // 눈 오는 날에는 길(paths.js)처럼 하얗게
      sh.uniforms.uSnow = snowU || { value: 0 };
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.95), uSnow * 0.45);');
    };
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = !!opts.shadows; mesh.name = '과속방지턱';
    group.add(mesh);
  }

  // 볼라드
  const body = [], band = [], bl = [];
  for (const [ox, oz] of BOLLARDS) {
    const nr = nearestRoad(data.roads, ox, oz, () => true);
    if (!nr || nr.d > 2.5) continue;
    const n = [-nr.t[1], nr.t[0]];
    for (const v of [-0.75, 0.75]) {
      const x = nr.x + n[0] * v, z = nr.z + n[1] * v, y0 = H(x, z) + 0.05;
      const post = new THREE.CylinderGeometry(0.075, 0.08, 0.9, 14); post.translate(x, y0 + 0.45 - 0.05, z); body.push(post);
      const cap = new THREE.SphereGeometry(0.075, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); cap.translate(x, y0 + 0.85, z); body.push(cap);
      const ring = new THREE.CylinderGeometry(0.079, 0.079, 0.06, 14, 1, true); ring.translate(x, y0 + 0.7, z); band.push(ring);
      props.push({ x, z, r: 0.1, h: 0.9 });
      bl.push([+x.toFixed(2), +z.toFixed(2)]);
    }
  }
  const add = (list, mat, name) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = !!opts.shadows; m.name = name; group.add(m); };
  add(body, new THREE.MeshStandardMaterial({ color: '#3b3e42', roughness: 0.55, metalness: 0.3 }), '볼라드');
  add(band, new THREE.MeshStandardMaterial({ color: '#e9e9e4', roughness: 0.35, emissive: '#2a2a28' }), '볼라드 반사띠');
  Object.assign(RB_STATS, { humps: placed, bollards: bl });
  // 달리는 차(traffic.js)는 땅 높이에 차도 두께(LIFT)를 더한다. 과속방지턱 판 높이는 차도 두께를 품고 있어 턱 위에서는 그만큼 뺀다
  const inHump = (x, z) => rects.some((h) => x >= h.minx && x <= h.maxx && z >= h.minz && z <= h.maxz
    && Math.abs((x - h.cx) * h.t[0] + (z - h.cz) * h.t[1]) <= HL / 2 && Math.abs((x - h.cx) * h.n[0] + (z - h.cz) * h.n[1]) <= h.W / 2);
  return { group, surfaces, props, carDrop: (x, z) => (inHump(x, z) ? LIFT : 0) };
}
