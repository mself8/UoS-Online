// 큰 파란 파라솔: 중앙도서관 남서쪽 정원 (캠퍼스맵 21번 사진 1, 2025-05: 정원 돌길 옆 사람 키보다 높은 파란 팔각 파라솔 서너 개.
// V-World 위성에서 서쪽 산책길(x 186..188) 바로 서쪽 파란 점 셋을 자리로)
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
    // 기둥과 받침
    const p = new THREE.CylinderGeometry(0.045, 0.045, H + 0.7, 8); p.translate(x, y + (H + 0.7) / 2, z); metal.push(p);
    const b = new THREE.CylinderGeometry(0.32, 0.36, 0.12, 12); b.translate(x, y + 0.06, z); metal.push(b);
    colliders.push({ pts: [[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]], minx: x - 0.3, maxx: x + 0.3, minz: z - 0.3, maxz: z + 0.3, top: y + H + 0.8, name: P.name });
  }
  const mk = (list, mat) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = !!opts.shadows; group.add(m); };
  mk(cloth, new THREE.MeshStandardMaterial({ color: '#1f6ad0', roughness: 0.8, side: THREE.DoubleSide, emissive: '#1d4f9e', emissiveIntensity: 0.45 })); // 밑면도 천을 비친 빛으로 밝은 파랑
  mk(metal, new THREE.MeshStandardMaterial({ color: '#d9d9d6', roughness: 0.45, metalness: 0.5 }));
  return { group, colliders };
}
