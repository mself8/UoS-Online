// 신호등 (사용자 2026-12-05: "교통 시스템을 완전히 무시하는 방식으로 만들어졌어. 교통 시스템을 고려해서 다 수정해줘").
// 큰길 횡단보도(paths.js 가 긋는 자리)마다:
//   - 차량 신호: 정지선 옆 오른쪽 인도에 기둥, 차로 위로 뻗은 팔 끝에 가로 3구 신호(빨강, 노랑, 초록)가 다가오는 차를 본다
//   - 보행 신호: 횡단보도 양 끝 인도에 낮은 기둥과 빨간 사람 / 초록 사람 등
//   - 주기 48초: 차 초록 30초 → 노랑 3초 → 빨강 15초 (빨강 동안 보행 초록). 횡단보도마다 주기를 어긋나게 (오가는 차도를 따로 그린
//     큰길의 짝 횡단보도는 같은 보행로라 같은 주기)
//   - 달리는 차(traffic.js)는 빨강과 노랑(멈출 수 있을 만큼 멀 때)에 정지선 앞에서 선다
//   - 교차로: 서로 55m 안의 큰길 횡단보도를 한 무리로 묶는다. 차도 방향이 같은(45° 안) 횡단보도는 같은 때, 직각인 것은 엇갈려
//     초록이 켜진다 (2현시: 한 축 초록 20초 + 노랑 3초 + 모두 빨강 1초, 그다음 다른 축). 보행 신호는 건너는 차도가 빨강일 때
//     (곧 나란한 다른 축 차가 갈 때) 초록. 회전 연결로(_link) 횡단보도는 따로
//   - 교차로에서 빠져나가는 쪽 차로(횡단보도가 교차로 뒤에 있는 방향)는 신호도 정지선도 없다: 교차로 안에서 서지 않게.
//     꺾어 나가는 차는 횡단보도 위 사람만 보고 양보한다 (traffic.js look)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const CYCLE = 48, GREEN = 30, AMBER = 3, SPLIT = 20, NEAR = 55;
const hash = (n) => { let h = (n * 2654435761) >>> 0; h ^= h >>> 15; return (h % 1000) / 1000; };

const prep = (g) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); return g; };
function geo(list, g, x, y, z, ry = 0) { g = prep(g); if (ry) g.rotateY(ry); g.translate(x, y, z); list.push(g); }

// 교차로 무리: 가까운 횡단보도를 따라가며 축(0, 1)을 매긴다 (휘는 길도 이웃끼리 견주어). 빠져나가는 쪽 정지 자리에 exit 표시
export function groupSignals(list) {
  const big = list.filter((S) => !/_link$/.test(S.road.t));
  let comps = 0;
  for (const S0 of big) {
    if (S0.grp !== undefined) continue;
    S0.grp = 0; S0.comp = comps; const Q = [S0], mem = [S0];
    while (Q.length) {
      const a = Q.shift();
      for (const b of big) if (b.grp === undefined && Math.hypot(a.x - b.x, a.z - b.z) < NEAR) {
        b.grp = Math.abs(a.dx * b.dx + a.dz * b.dz) >= 0.7 ? a.grp : 1 - a.grp; b.comp = comps; Q.push(b); mem.push(b);
      }
    }
    const split = mem.some((m) => m.grp === 1), base = hash(comps + 101) * CYCLE;
    for (const m of mem) { m.split = split; m.phase = split && m.grp ? base - (SPLIT + AMBER + 1) : base; }
    // 빠져나가는 쪽: 가장 가까운 다른 축 횡단보도(45m 안)에서 멀어지는 방향
    if (split) for (const m of mem) {
      let o = null, od = 45;
      for (const b of mem) if (b.grp !== m.grp) { const d = Math.hypot(b.x - m.x, b.z - m.z); if (d < od) { od = d; o = b; } }
      if (o) for (const st of m.stops) if ((m.dx * (o.x - m.x) + m.dz * (o.z - m.z)) * st.dir < 0) st.exit = true;
    }
    comps++;
  }
  list.comps = comps;
  return comps;
}

export function buildSignals(list, groundAt, opts = {}) {
  const group = new THREE.Group(), colliders = [], heads = [];
  const metal = [], dark = [];
  const M = {
    metal: new THREE.MeshStandardMaterial({ color: '#8d9298', roughness: 0.5, metalness: 0.4 }),
    dark: new THREE.MeshStandardMaterial({ color: '#2b2e31', roughness: 0.7 }),
  };
  const lamp = (on, off) => ({ on: new THREE.MeshBasicMaterial({ color: on }), off: new THREE.MeshBasicMaterial({ color: off }) });
  const L = { red: lamp('#ff3b2f', '#3b1714'), amber: lamp('#ffb21e', '#3a2b0e'), green: lamp('#18e07f', '#0d2b1d') };
  const disc = new THREE.CircleGeometry(0.13, 14), man = new THREE.PlaneGeometry(0.22, 0.26);
  const pole = (x, z, h) => {
    const y = groundAt(x, z);
    geo(metal, new THREE.CylinderGeometry(0.09, 0.11, h, 8), x, y + h / 2, z);
    colliders.push({ x, z, r: 0.18, h });
    return y;
  };
  const comps = list.comps ?? groupSignals(list);
  for (const S of list) {
    const phase = S.phase ?? hash(S.key) * CYCLE;
    const at = (s, t) => [S.x + S.dx * s + S.nx * t, S.z + S.dz * s + S.nz * t];
    const sig = { phase, split: !!S.split, car: 0, ped: false, lamps: [] };
    // 차량 신호: 방향마다
    for (const st of S.stops) {
      if (st.exit) continue;
      const right = st.dir > 0 ? st.o1 + 0.95 : st.o0 - 0.95; // 오른쪽 인도 (경계석 바깥)
      const sAlong = -st.dir * (S.half + 2.6);
      const [px, pz] = at(sAlong, right);
      const y = pole(px, pz, 6.2);
      // 팔: 기둥에서 차로 가운데 쪽으로 (차로 폭의 60%, 6.5m 까지)
      const span = Math.abs(st.o1 - st.o0), arm = Math.min(6.5, span * 0.6 + 0.6);
      const inward = st.dir > 0 ? -1 : 1; // 옆 거리 방향 (오른쪽 가에서 가운데로)
      const ax = S.nx * inward, az = S.nz * inward, yaw = Math.atan2(ax, az);
      const armG = new THREE.BoxGeometry(0.12, 0.12, arm); armG.rotateY(yaw); armG.translate(px + ax * arm / 2, y + 5.9, pz + az * arm / 2);
      metal.push(prep(armG));
      // 신호 머리: 팔 끝 가까이, 다가오는 차 쪽(-dir 방향)을 본다
      const hx = px + ax * (arm - 0.9), hz = pz + az * (arm - 0.9), hy = y + 5.55;
      const head = new THREE.BoxGeometry(1.25, 0.44, 0.3); head.rotateY(yaw + Math.PI / 2); head.translate(hx, hy, hz);
      dark.push(prep(head));
      const fx = -S.dx * st.dir, fz = -S.dz * st.dir, faceYaw = Math.atan2(fx, fz);
      ['red', 'amber', 'green'].forEach((c, k) => {
        const off = (k - 1) * 0.4; // 가로 3구: 빨강이 가운데 쪽
        const m = new THREE.Mesh(disc, L[c].off);
        m.position.set(hx - ax * off + fx * 0.16, hy, hz - az * off + fz * 0.16); m.rotation.y = faceYaw;
        group.add(m); sig.lamps.push({ m, c, ped: false });
      });
    }
    // 보행 신호: 횡단보도 양 끝 (오가는 차도를 따로 그린 큰길은 바깥 가만)
    const ends = S.med ? [1] : [1, -1];
    for (const side of ends) {
      const edge = side > 0 ? S.right + 0.7 : S.left - 0.7;
      for (const sAlong of [S.half + 0.6]) {
        const [px, pz] = at(sAlong * side, edge);
        const y = pole(px, pz, 2.9);
        const fx = -S.nx * side, fz = -S.nz * side, faceYaw = Math.atan2(fx, fz); // 길 건너편을 본다
        const box = new THREE.BoxGeometry(0.36, 0.72, 0.22); box.rotateY(faceYaw); box.translate(px, y + 2.55, pz);
        dark.push(prep(box));
        for (const [c, dy] of [['red', 0.17], ['green', -0.17]]) {
          const m = new THREE.Mesh(man, L[c].off);
          m.position.set(px + fx * 0.12, y + 2.55 + dy, pz + fz * 0.12); m.rotation.y = faceYaw;
          group.add(m); sig.lamps.push({ m, c, ped: true });
        }
      }
    }
    S.sig = sig;
    heads.push(sig);
  }
  if (metal.length) { const m = new THREE.Mesh(mergeGeometries(metal), M.metal); m.castShadow = !!opts.shadows; group.add(m); }
  if (dark.length) { const m = new THREE.Mesh(mergeGeometries(dark), M.dark); m.castShadow = !!opts.shadows; group.add(m); }
  // 시각 t (초) 의 신호: car 0 초록, 1 노랑, 2 빨강
  const update = (t) => {
    for (const s of heads) {
      const q = ((t + s.phase) % CYCLE + CYCLE) % CYCLE;
      const G = s.split ? SPLIT : GREEN;
      const car = q < G ? 0 : q < G + AMBER ? 1 : 2, ped = q >= G + AMBER + 1 && q < CYCLE - (s.split ? 2 : 1);
      if (car === s.car && ped === s.ped && s.init) continue;
      s.car = car; s.ped = ped; s.init = true;
      for (const l of s.lamps) {
        const on = l.ped ? (l.c === 'green' ? ped : !ped) : l.c === ['green', 'amber', 'red'][car];
        l.m.material = on ? L[l.c].on : L[l.c].off;
      }
    }
  };
  update(0);
  return { group, colliders, update, list, comps, count: heads.length };
}
