// 주차된 차: 주차 칸 열에 일곱쯤 세단이나 SUV. 몸통 색은 흰색, 은색, 검정이 대부분 (서울 도로의 차 색 비율을 따랐다).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight } from './paths.js';

function hash(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

// 옆모습(x 앞뒤, y 높이)을 폭만큼 밀어낸 덩어리, 가운데 정렬
function side(prof, width) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(prof.map(([x, y]) => new THREE.Vector2(x, y))),
    { depth: width - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -(width - 0.08) / 2);
  return g;
}
function wheels(xs, r, z) {
  const list = [];
  for (const x of xs) for (const s of [-1, 1]) {
    const w = new THREE.CylinderGeometry(r, r, 0.24, 12); w.rotateX(Math.PI / 2); w.translate(x, r, s * z); list.push(w);
  }
  return mergeGeometries(list);
}
export const MODELS = {
  sedan: {
    body: mergeGeometries([
      side([[-2.35, 0.3], [2.35, 0.3], [2.4, 0.55], [2.3, 0.78], [0.9, 0.9], [-1.6, 0.92], [-2.3, 0.85], [-2.4, 0.55]], 1.8),
      new THREE.BoxGeometry(1.15, 0.06, 1.42).translate(-0.4, 1.4, 0),
    ].map((g) => (g.index ? g.toNonIndexed() : g))),
    glass: side([[0.95, 0.88], [0.25, 1.38], [-0.95, 1.4], [-1.65, 0.9]], 1.62),
    wheel: wheels([1.45, -1.45], 0.32, 0.8),
  },
  suv: {
    body: mergeGeometries([
      side([[-2.3, 0.36], [2.3, 0.36], [2.35, 0.62], [2.2, 0.92], [1.2, 1.0], [-2.2, 1.02], [-2.33, 0.9], [-2.35, 0.6]], 1.86),
      new THREE.BoxGeometry(2.5, 0.07, 1.6).translate(-0.75, 1.63, 0),
    ].map((g) => (g.index ? g.toNonIndexed() : g))),
    glass: side([[1.2, 0.98], [0.55, 1.6], [-2.05, 1.62], [-2.2, 1.0]], 1.72),
    wheel: wheels([1.4, -1.4], 0.36, 0.83),
  },
};
const PAINT = [['#f1f1ef', 34], ['#c5c8cb', 14], ['#8e9296', 10], ['#1d1f22', 20], ['#3a3d42', 8], ['#24324a', 5], ['#7a2a2a', 3], ['#b8ae9a', 3], ['#4a5a48', 3]];
export const pickPaint = (t) => { let s = t * PAINT.reduce((a, [, w]) => a + w, 0); for (const [c, w] of PAINT) { s -= w; if (s <= 0) return c; } return PAINT[0][0]; };

export function buildCars(stalls, terrain, opts) {
  const H = meshHeight(terrain);
  const group = new THREE.Group(), colliders = [];
  const fill = opts.low ? 0.5 : 0.72;
  const placed = { sedan: [], suv: [] };
  for (const s of stalls) {
    if (hash(s.x, s.z) > fill) continue;
    const kind = hash(s.z, s.x) < 0.38 ? 'suv' : 'sedan';
    const flip = hash(s.x * 3.1, s.z) < 0.25 ? -1 : 1; // 대부분 뒤로 넣는다
    const dx = s.nx * flip, dz = s.nz * flip;
    const jit = (hash(s.x * 7.3, s.z * 1.7) - 0.5) * 0.3;
    const x = s.x + s.nx * jit, z = s.z + s.nz * jit;
    const yf = H(x + dx * 1.6, z + dz * 1.6), yb = H(x - dx * 1.6, z - dz * 1.6);
    placed[kind].push({ x, z, y: Math.min(yf, yb) + Math.abs(yf - yb) / 2, yaw: Math.atan2(-dz, dx) + (hash(s.z * 5.1, s.x) - 0.5) * 0.06, pitch: Math.atan2(yf - yb, 3.2), color: pickPaint(hash(s.x * 1.3, s.z * 9.7)) });
    for (const k of [-1.2, 1.2]) colliders.push({ x: x + s.nx * k, z: z + s.nz * k, r: 0.95, h: 1.5 });
  }
  const paint = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: '#1a2129', roughness: 0.1, metalness: 0.6 });
  const tyre = new THREE.MeshStandardMaterial({ color: '#18191b', roughness: 0.9 });
  const o = new THREE.Object3D(), c = new THREE.Color();
  let count = 0;
  for (const kind of ['sedan', 'suv']) {
    const list = placed[kind];
    if (!list.length) continue;
    const M = MODELS[kind];
    const meshes = [new THREE.InstancedMesh(M.body, paint, list.length), new THREE.InstancedMesh(M.glass, glass, list.length), new THREE.InstancedMesh(M.wheel, tyre, list.length)];
    list.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.yaw, p.pitch, 'YZX'); o.updateMatrix();
      for (const m of meshes) m.setMatrixAt(i, o.matrix);
      meshes[0].setColorAt(i, c.set(p.color));
    });
    for (const m of meshes) { m.castShadow = opts.shadows; m.receiveShadow = opts.shadows; group.add(m); }
    count += list.length;
  }
  return { group, colliders, count };
}
