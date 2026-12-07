// 큰 파란 파라솔: 중앙도서관 남서쪽 정원 (캠퍼스맵 21번 사진 1, 2025-05: 정원 돌길 옆 사람 키보다 높은 파란 팔각 파라솔 서너 개.
// V-World 위성에서 서쪽 산책길(x 186..188) 바로 서쪽 파란 점 셋을 자리로)
// 같은 사진: 가운데 기둥이 아니라 옆 기둥 파라솔 — 짙은 갈색 기둥이 천 남서쪽 가장자리(산책길 반대쪽) 밑에 서고, 위 끝이 활처럼 휘어
// 천 꼭대기 위로 넘어가 천을 매단다. 그래서 천 밑 가운데가 비어 있다 (사진: 둘째 파라솔 밑 긴 벤치)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const PARASOLS = [
  { name: '중앙도서관 정원 파라솔', c: [182.7, -186.3] },
  { name: '중앙도서관 정원 파라솔', c: [182.4, -179.6] },
  { name: '중앙도서관 정원 파라솔', c: [183.7, -171.7] },
];

export function buildParasols(terrain, opts = {}) {
  const group = new THREE.Group(); group.name = '파라솔';
  const colliders = [], cloth = [], metal = [];
  for (const P of PARASOLS) {
    const [x, z] = P.c, y = terrain.heightAt(x, z), R = P.r ?? 2.3, H = P.h ?? 2.7;
    // 천: 얕은 팔각 원뿔 (살 끝이 처진 모양), 꼭대기 작은 덮개
    const c = new THREE.ConeGeometry(R, 0.75, 8, 1, true); c.rotateY(Math.PI / 8); c.translate(x, y + H + 0.375, z); cloth.push(c);
    const t = new THREE.ConeGeometry(0.28, 0.25, 8); t.translate(x, y + H + 0.82, z); cloth.push(t);
    // 옆 기둥 (천 남서쪽 가장자리 밑: 사진에서 기둥이 천 왼쪽 앞), 위 끝 휜 팔이 천 꼭대기 위로, 짧은 걸이로 천을 매단다. 받침은 십자 다리.
    // 서쪽 테니스장 울타리(코트 단 동쪽 가)에서 0.8m 넘게 비키도록 정서쪽이 아니라 남서쪽
    const [dx, dz] = P.pole ?? [-Math.SQRT1_2, Math.SQRT1_2], px = x + dx * R * 0.9, pz = z + dz * R * 0.9, gy = terrain.heightAt(px, pz);
    const p = new THREE.CylinderGeometry(0.055, 0.065, y + H + 0.3 - gy, 8); p.translate(px, (gy + y + H + 0.3) / 2, pz); metal.push(p);
    const along = (t, v) => new THREE.Vector3(px + (x - px) * t, v, pz + (z - pz) * t);
    const arm = new THREE.CatmullRomCurve3([along(0, y + H + 0.3), along(0.06, y + H + 0.95), along(0.35, y + H + 1.3), along(0.83, y + H + 1.2), along(1, y + H + 1.0)]);
    metal.push(new THREE.TubeGeometry(arm, 16, 0.045, 6, false));
    const hang = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6); hang.translate(x, y + H + 0.9, z); metal.push(hang);
    for (const r of [Math.PI / 4, -Math.PI / 4]) { const f = new THREE.BoxGeometry(0.9, 0.08, 0.12); f.rotateY(r); f.translate(px, gy + 0.04, pz); metal.push(f); }
    colliders.push({ pts: [[px - 0.3, pz - 0.3], [px + 0.3, pz - 0.3], [px + 0.3, pz + 0.3], [px - 0.3, pz + 0.3]], minx: px - 0.3, maxx: px + 0.3, minz: pz - 0.3, maxz: pz + 0.3, top: y + H + 1.3, name: P.name });
  }
  const mk = (list, mat) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = !!opts.shadows; group.add(m); };
  mk(cloth, new THREE.MeshStandardMaterial({ color: '#1f6ad0', roughness: 0.8, side: THREE.DoubleSide, emissive: '#1d4f9e', emissiveIntensity: 0.45 })); // 밑면도 천을 비친 빛으로 밝은 파랑
  mk(metal, new THREE.MeshStandardMaterial({ color: '#4d3d31', roughness: 0.55, metalness: 0.35 })); // 사진: 짙은 갈색 칠 쇠 기둥
  return { group, colliders };
}
