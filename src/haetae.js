// 돌 해태 한 쌍: 박물관 서쪽 현관 앞 (위키미디어 박물관 사진: 흰 박공 현관 두 기둥 앞, 벽돌 마당 위에 받침 없이 앉은
// 사람 허리 높이(약 1.1m)의 회색 돌 해태가 바깥(서쪽)을 본다. 왼쪽(북쪽)은 왼쪽 기둥 바로 앞, 오른쪽(남쪽)은 현관 단 남쪽 끝 앞).
// 앉은 짐승: 뒷다리와 엉덩이 덩어리, 곧게 세운 앞다리 둘, 가슴, 갈기 덩어리 위 큰 머리와 주둥이, 귀. 거친 돌이라 면을 깎은 듯 평평하게.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const HAETAE = [
  { name: '박물관 해태 (북쪽)', c: [-255.6, -8.4], dir: [-1, 0] }, // 사진: 왼쪽 기둥 바로 오른쪽 앞
  { name: '박물관 해태 (남쪽)', c: [-256.0, -1.8], dir: [-1, 0] }, // 사진: 오른쪽 기둥 밖 광장
];

// 몸 조각: [가운데 x(옆), y(위), z(앞), 폭, 높이, 깊이, 앞뒤 기울기(rad, +면 위가 앞으로)]. 앞은 +z
const PARTS = [
  [0, 0.05, 0, 0.56, 0.1, 0.82, 0],          // 발 밑 돌판
  [0, 0.3, -0.16, 0.54, 0.42, 0.5, 0],       // 엉덩이와 접은 뒷다리
  [0.2, 0.2, -0.02, 0.14, 0.26, 0.36, 0],    // 뒷다리 옆 불룩
  [-0.2, 0.2, -0.02, 0.14, 0.26, 0.36, 0],
  [0.13, 0.33, 0.24, 0.13, 0.56, 0.14, 0],   // 앞다리
  [-0.13, 0.33, 0.24, 0.13, 0.56, 0.14, 0],
  [0.13, 0.12, 0.3, 0.15, 0.1, 0.2, 0],      // 앞발
  [-0.13, 0.12, 0.3, 0.15, 0.1, 0.2, 0],
  [0, 0.6, 0.06, 0.44, 0.5, 0.38, 0.32],     // 가슴과 몸통 (앞으로 세움)
  [0, 0.86, 0.06, 0.5, 0.3, 0.34, 0.1],      // 갈기
  [0, 0.97, 0.16, 0.42, 0.32, 0.34, 0],      // 머리
  [0, 0.91, 0.36, 0.28, 0.17, 0.14, 0],      // 주둥이
  [0, 0.85, 0.38, 0.24, 0.05, 0.1, 0],       // 아래턱
  [0.15, 1.15, 0.08, 0.09, 0.09, 0.07, 0],   // 귀
  [-0.15, 1.15, 0.08, 0.09, 0.09, 0.07, 0],
  [0, 0.42, -0.42, 0.1, 0.3, 0.1, -0.5],     // 꼬리 (등 뒤로 말아 올림)
];

export function buildHaetae(terrain, opts = {}) {
  const group = new THREE.Group(); group.name = '해태';
  const colliders = [];
  const geos = PARTS.map(([x, y, z, w, h, d, tilt]) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (tilt) g.rotateX(tilt);
    g.translate(x, y, z);
    return g;
  });
  const body = mergeGeometries(geos);
  const stone = new THREE.MeshStandardMaterial({ color: '#a29d93', roughness: 0.95, flatShading: true });
  for (const H of HAETAE) {
    const [x, z] = H.c, y = terrain.heightAt(x, z);
    const m = new THREE.Mesh(body, stone);
    m.name = H.name;
    m.position.set(x, y, z);
    m.rotation.y = Math.atan2(H.dir[0], H.dir[1]); // +z 앞을 dir 로
    m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows;
    group.add(m);
    const r = 0.42, pts = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
    colliders.push({ pts, minx: x - r, maxx: x + r, minz: z - r, maxz: z + r, top: y + 1.2, name: H.name });
  }
  return { group, colliders };
}
