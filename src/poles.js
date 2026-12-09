// 후문 북쪽 골목(망우로18다길) 콘크리트 전신주 13개와 전선.
// 근거: OpenStreetMap (© OpenStreetMap contributors, ODbL) power=pole 12101676673 ~ 12101676685 (넷은 material=concrete).
// 카카오 로드뷰 2026-07 (후문에서 북쪽 골목): 콘크리트 전신주 줄, 전선 여러 가닥 (사진은 레포에 넣지 않는다).
// OSM 에 전선(power=minor_line)은 없어서 전선은 골목을 따라 이웃한 기둥끼리 잇는다 (POLES 순서).
// 게임 골목 차도는 실제보다 넓어서 차도나 건물 안에 떨어지는 기둥은 가장 가까운 빈자리(모든 차도 가 밖 0.35m, 3.5m 안)로 옮긴다.
// 3.5m 안에 빈자리가 없는 기둥은 세우지 않는다 (지금 자료로 13개 중 11개가 선다).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight } from './paths.js';
import { roadW } from './landscape.js';

// 골목을 따라 (후문 서쪽 두 개 → 골목 남쪽 끝에서 북쪽 회기역 쪽으로)
const POLES = [[81.42, -236.23], [102.84, -245.6], [124.93, -254.09], [125.82, -262.14], [125.34, -271.43], [123.0, -286.32], [121.64, -306.32],
  [125.84, -309.67], [125.16, -325.12], [119.07, -327.07], [117.59, -340.78], [120.11, -357.8], [114.78, -361.75]];
const CAR = new Set(['residential', 'service', 'unclassified', 'living_street', 'tertiary', 'secondary']);
const PH = 10; // 땅 위 높이 (골목 전신주 10m)

export function planPoles(data) {
  const pts = [], keep = [];
  const segd = (x, z, [ax, az], [bx, bz]) => {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, s = L2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    return Math.hypot(x - ax - dx * s, z - az - dz * s);
  };
  const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  for (const [x, z] of POLES) {
    // 둘레 8m 안 차도와 건물만 본다
    const roads = data.roads.filter((r) => !r.area && !r.hidden && r.pts.length > 1 && CAR.has(r.t) && r.pts.some((q, i) => i && segd(x, z, r.pts[i - 1], q) < 8));
    const blds = data.buildings.filter((b) => b.pts.length > 2 && b.pts.some(([bx, bz]) => Math.abs(bx - x) < 30 && Math.abs(bz - z) < 30));
    const ok = (px, pz) => roads.every((r) => { const hw = (roadW(r) || 6) / 2; for (let i = 1; i < r.pts.length; i++) if (segd(px, pz, r.pts[i - 1], r.pts[i]) < hw + 0.35) return false; return true; })
      && !blds.some((b) => pip(px, pz, b.pts) || [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([dx, dz]) => pip(px + dx, pz + dz, b.pts)));
    // 차도 안이나 건물 안이면: OSM 점에서 가장 가까운, 모든 차도 가 밖(0.35m)이고 건물 밖인 자리 (3.5m 안)
    let p = ok(x, z) ? [x, z] : null;
    for (let rad = 0.25; !p && rad <= 3.5; rad += 0.25) {
      const n = Math.ceil(rad * 8);
      for (let k = 0; k < n && !p; k++) { const a = (k / n) * Math.PI * 2, px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad; if (ok(px, pz)) p = [px, pz]; }
    }
    if (!p) continue; // 둘 자리가 없으면 세우지 않는다
    pts.push(p);
    keep.push([[p[0] - 0.8, p[1] - 0.8], [p[0] + 0.8, p[1] - 0.8], [p[0] + 0.8, p[1] + 0.8], [p[0] - 0.8, p[1] + 0.8]]);
  }
  return { pts, keep };
}

export function buildPoles(plan, terrain, opts = {}) {
  const H = meshHeight(terrain), group = new THREE.Group(), props = [];
  const P = plan.pts, ys = P.map(([x, z]) => H(x, z));
  const concrete = [], steel = [], wires = [];
  // 기둥마다 완금(가로 팔) 방향: 앞뒤 전선 방향의 가운데에 직각
  const arm = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    return [-dz, dx];
  });
  P.forEach(([x, z], i) => {
    const y = ys[i];
    concrete.push(new THREE.CylinderGeometry(0.095, 0.16, PH + 0.5, 12).translate(x, y + (PH - 0.5) / 2, z)); // 땅속 0.5m 까지
    const [ax, az] = arm[i], rot = Math.atan2(ax, az);
    steel.push(new THREE.BoxGeometry(0.08, 0.08, 1.7).rotateY(rot).translate(x, y + PH - 0.6, z)); // 완금
    for (const o of [-0.7, 0, 0.7]) steel.push(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 8).translate(x + ax * o, y + PH - 0.48, z + az * o)); // 애자
    steel.push(new THREE.BoxGeometry(0.06, 0.06, 0.5).rotateY(rot).translate(x, y + PH - 2.6, z)); // 통신선 받침
    props.push({ x, z, r: 0.2 }); // 가로등처럼 낮게: 가는 기둥이 카메라를 당기지 않게
  });
  // 전선: 이웃한 기둥 사이, 위 세 가닥(애자) + 아래 통신선 한 가닥, 가운데가 처진다
  const span = (a, b, sag) => {
    const pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t)); }
    wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.012, 4, false));
  };
  for (let i = 1; i < P.length; i++) {
    const L = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), sag = 0.02 * L + 0.1;
    for (const o of [-0.7, 0, 0.7]) {
      const A = new THREE.Vector3(P[i - 1][0] + arm[i - 1][0] * o, ys[i - 1] + PH - 0.38, P[i - 1][1] + arm[i - 1][1] * o);
      const B = new THREE.Vector3(P[i][0] + arm[i][0] * o, ys[i] + PH - 0.38, P[i][1] + arm[i][1] * o);
      span(A, B, sag);
    }
    span(new THREE.Vector3(P[i - 1][0], ys[i - 1] + PH - 2.6, P[i - 1][1]), new THREE.Vector3(P[i][0], ys[i] + PH - 2.6, P[i][1]), sag * 1.3);
  }
  const add = (list, mat, name, shadow = true) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = shadow && !!opts.shadows; m.receiveShadow = !!opts.shadows; m.name = name; group.add(m); };
  add(concrete, new THREE.MeshStandardMaterial({ color: '#b3b0a8', roughness: 0.9 }), '전신주');
  add(steel, new THREE.MeshStandardMaterial({ color: '#6b7076', roughness: 0.5, metalness: 0.4 }), '전신주 완금');
  add(wires, new THREE.MeshStandardMaterial({ color: '#1f2226', roughness: 0.6 }), '전선', false);
  return { group, props };
}
