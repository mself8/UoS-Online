// 이루매: 서울시립대학교 공식 캐릭터. 학교 상징 동물 장산곶매의 어린 매로, '도전과 꿈을 이루어 간다'는 뜻의 이름이다.
// 학교 마스코트 안내(영문 누리집 UOS_About_04_02_09)의 설명을 따른 낮은 다각형 해석:
//   매의 상징색인 갈색이 주색, 머리와 몸이 1:1 인 2등신, 짧은 팔(날개)과 다리, 살짝 올라간 꼬리깃, 가슴의 학교 표지(여기서는 남색 둥근 배지).
// 얼굴과 배는 밝은 크림색, 노란 굽은 부리, 큰 눈. 공식 그림을 베끼지 않고 설명만 따랐다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const BROWN = '#8a5a35', DARK = '#6a4227', CREAM = '#f3e4c6', BEAK = '#f2b232', FOOT = '#e39a2e', NAVY = '#1d3a6b';

function painted(geo, c) {
  const cc = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}
const ball = (r, sx, sy, sz, x, y, z, c, seg = 14) => painted(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)).scale(sx, sy, sz).translate(x, y, z), c);

// 앞은 +z, 키 약 1.2m (scale 로 키운다). 날개 둘은 따로 (파닥임)
export function makeIrumae() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const parts = [
    // 다리와 발
    painted(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 8).translate(-0.1, 0.07, 0.02), FOOT),
    painted(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 8).translate(0.1, 0.07, 0.02), FOOT),
    ball(0.07, 1, 0.38, 1.5, -0.1, 0.02, 0.07, FOOT, 10),
    ball(0.07, 1, 0.38, 1.5, 0.1, 0.02, 0.07, FOOT, 10),
    // 몸통과 배
    ball(0.29, 1, 1.02, 0.94, 0, 0.38, 0, BROWN),
    ball(0.21, 1, 1.12, 0.6, 0, 0.35, 0.13, CREAM),
    // 가슴 배지 (학교 표지 자리)
    painted(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16).rotateX(Math.PI / 2).translate(0, 0.45, 0.255), NAVY),
    painted(new THREE.TorusGeometry(0.038, 0.009, 6, 16).translate(0, 0.45, 0.268), '#ffffff'),
    // 머리 (몸과 같은 크기: 2등신)
    ball(0.3, 1, 0.96, 0.96, 0, 0.88, 0, BROWN, 18),
    ball(0.22, 1.18, 0.92, 0.62, 0, 0.84, 0.16, CREAM, 16),
    // 눈, 눈빛, 눈썹 (어린 매답게 또렷한 눈매)
    ball(0.058, 1, 1.12, 0.6, -0.1, 0.9, 0.275, '#1a1414', 10),
    ball(0.058, 1, 1.12, 0.6, 0.1, 0.9, 0.275, '#1a1414', 10),
    ball(0.019, 1, 1, 1, -0.083, 0.925, 0.31, '#ffffff', 6),
    ball(0.019, 1, 1, 1, 0.117, 0.925, 0.31, '#ffffff', 6),
    painted(new THREE.BoxGeometry(0.09, 0.022, 0.03).rotateZ(-0.35).translate(-0.105, 0.985, 0.255), DARK),
    painted(new THREE.BoxGeometry(0.09, 0.022, 0.03).rotateZ(0.35).translate(0.105, 0.985, 0.255), DARK),
    // 볼
    ball(0.035, 1.3, 0.8, 0.4, -0.17, 0.81, 0.235, '#f2a59a', 8),
    ball(0.035, 1.3, 0.8, 0.4, 0.17, 0.81, 0.235, '#f2a59a', 8),
    // 굽은 부리: 앞으로 내민 원뿔 + 아래로 꺾인 끝
    painted(new THREE.ConeGeometry(0.058, 0.13, 10).rotateX(Math.PI / 2 + 0.25).translate(0, 0.82, 0.335), BEAK),
    painted(new THREE.ConeGeometry(0.026, 0.06, 8).rotateX(Math.PI).translate(0, 0.775, 0.385), BEAK),
    // 머리 위 솜털 깃 셋
    painted(new THREE.ConeGeometry(0.035, 0.12, 6).rotateZ(0.25).translate(-0.04, 1.2, -0.02), DARK),
    painted(new THREE.ConeGeometry(0.035, 0.14, 6).translate(0, 1.22, 0), DARK),
    painted(new THREE.ConeGeometry(0.035, 0.12, 6).rotateZ(-0.25).translate(0.04, 1.2, -0.02), DARK),
  ];
  // 살짝 올라간 꼬리깃 셋
  for (const [x, rz] of [[-0.07, 0.3], [0, 0], [0.07, -0.3]]) {
    parts.push(painted(new THREE.BoxGeometry(0.07, 0.2, 0.025).translate(0, 0.1, 0).rotateX(-0.95).rotateZ(rz).translate(x, 0.22, -0.25), DARK));
  }
  const body = new THREE.Mesh(mergeGeometries(parts), mat);
  body.castShadow = true;
  const wing = (side) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(mergeGeometries([
      ball(0.1, 0.8, 2.2, 1.55, 0, -0.17, 0, DARK, 10),
      ball(0.06, 0.8, 1.5, 1.3, 0, -0.33, 0.02, BROWN, 8),
    ]), mat);
    m.castShadow = true;
    g.add(m);
    g.position.set(side * 0.27, 0.53, 0);
    g.rotation.z = side * 0.25;
    return g;
  };
  const root = new THREE.Group(), pivot = new THREE.Group(), outfit = new THREE.Group();
  const wL = wing(-1), wR = wing(1);
  pivot.add(body, wL, wR, outfit);
  root.add(pivot);
  return { root, pivot, wL, wR, outfit };
}

// 계절·날마다 갈아입는 옷 (게임 안 장식, 공식 그림에 없는 해석). 머리 가운데 (0, 0.88, 0), 반지름 0.3, 목 높이 0.62
export const OUTFIT_LABEL = { scarf: '목도리', winter: '털모자와 목도리', blossom: '벚꽃 화관', summer: '밀짚모자', leaf: '단풍잎 머리핀', exam: '필승 머리띠' };
export function outfitOf(season, exam = false) {
  if (exam) return 'exam';
  return { winter: 'winter', late: 'scarf', blossom: 'blossom', summer: 'summer', foliage: 'leaf' }[season] || null;
}
// 머리 가운데를 축으로 뒤로 젖힌다 (앞이 들려 눈썹을 가리지 않게)
const tilt = (g, a) => g.translate(0, -0.88, 0).rotateX(a).translate(0, 0.88, 0);
function outfitGeo(kind) {
  const P = [];
  if (kind === 'scarf' || kind === 'winter') {
    const red = '#c8323a', white = '#f4efe6';
    P.push(painted(new THREE.TorusGeometry(0.235, 0.055, 8, 22).rotateX(Math.PI / 2).scale(1, 1.15, 0.95).translate(0, 0.62, 0), red));
    P.push(painted(new THREE.TorusGeometry(0.245, 0.014, 6, 22).rotateX(Math.PI / 2).translate(0, 0.62, 0), white));
    for (const [x, rz, len] of [[0.1, 0.12, 0.3], [0.17, 0.3, 0.24]]) {
      P.push(painted(new THREE.BoxGeometry(0.1, len, 0.035).translate(0, -len / 2, 0).rotateZ(rz).translate(x, 0.6, 0.24), red));
      P.push(painted(new THREE.BoxGeometry(0.102, 0.022, 0.037).translate(0, -len * 0.75, 0).rotateZ(rz).translate(x, 0.6, 0.24), white));
    }
  }
  if (kind === 'winter') {
    const navy = '#2c4a7a', rim = '#3d5f96';
    P.push(painted(tilt(new THREE.SphereGeometry(0.318, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, 0.88, 0), -0.35), navy));
    P.push(painted(tilt(new THREE.TorusGeometry(0.31 * Math.sin(Math.PI * 0.42), 0.04, 8, 22).rotateX(Math.PI / 2).translate(0, 0.88 + 0.318 * Math.cos(Math.PI * 0.42), 0), -0.35), rim));
    P.push(ball(0.075, 1, 1, 1, 0, 1.2, -0.07, '#f4efe6', 10));
  }
  if (kind === 'summer') {
    const straw = '#e2c27a', band = '#1d3a6b';
    const hat = [
      painted(new THREE.CylinderGeometry(0.2, 0.235, 0.18, 18).translate(0, 1.22, 0), straw),
      painted(new THREE.CylinderGeometry(0.46, 0.46, 0.022, 24).translate(0, 1.13, 0), straw),
      painted(new THREE.CylinderGeometry(0.238, 0.238, 0.045, 18).translate(0, 1.16, 0), band),
    ];
    for (const g of hat) P.push(tilt(g, -0.18));
  }
  if (kind === 'blossom') {
    const n = 8, y = 1.06, rr = 0.252;
    P.push(painted(tilt(new THREE.TorusGeometry(rr - 0.01, 0.012, 5, 24).rotateX(Math.PI / 2).translate(0, y, 0), -0.28), '#5e8f45'));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, cx = Math.sin(a) * rr, cz = Math.cos(a) * rr;
      for (let k = 0; k < 5; k++) {
        const b = (k / 5) * Math.PI * 2, ox = Math.cos(b) * 0.032, oy = Math.sin(b) * 0.032;
        P.push(tilt(ball(0.024, 1, 1, 0.5, cx + ox * Math.cos(a), y + oy, cz - ox * Math.sin(a), k % 2 ? '#f6c3d3' : '#f3b0c4', 6), -0.28));
      }
      P.push(tilt(ball(0.014, 1, 1, 1, cx, y, cz, '#f7d250', 5), -0.28));
    }
  }
  if (kind === 'leaf') {
    const sh = new THREE.Shape(), L = 0.14;
    for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? L * 0.45 : L; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    P.push(painted(new THREE.ShapeGeometry(sh).rotateY(0.9).rotateZ(-0.4).translate(0.2, 1.08, 0.14), '#ec6a2c'));
    P.push(painted(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 4).rotateZ(-0.4).translate(0.19, 0.99, 0.13), '#7a4a24'));
  }
  if (kind === 'exam') {
    P.push(painted(tilt(new THREE.TorusGeometry(0.286, 0.03, 6, 24).rotateX(Math.PI / 2).scale(1, 1.5, 1).translate(0, 1.02, 0), -0.32), '#f6f4ee'));
    // 이마 쪽 글씨 자리: 남색 짧은 띠 두 칸 ('필승' 두 글자 느낌)
    for (const x of [-0.04, 0.04]) P.push(painted(tilt(new THREE.BoxGeometry(0.06, 0.04, 0.008).translate(x, 1.02, 0.318), -0.32), '#1d3a6b'));
    for (const rz of [0.5, -0.2]) P.push(painted(tilt(new THREE.BoxGeometry(0.05, 0.16, 0.012).translate(0, -0.08, 0).rotateZ(rz).translate(0, 1.02, -0.3), -0.32), '#f6f4ee'));
  }
  return P.length ? mergeGeometries(P) : null;
}
const OUTFIT_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });

// 캠퍼스를 돌아다니는 이루매 하나: 자리(x, z)에 서서 사람이 오면 돌아보고 날개를 파닥인다. 찾으면 깡충 뛴다
export class Irumae {
  constructor(world, scale = 1.2) {
    this.world = world;
    this.m = makeIrumae();
    this.m.root.scale.setScalar(scale);
    this.group = this.m.root;
    this.x = 0; this.z = 0; this.heading = 0; this.t = Math.random() * 10; this.hop = 0;
    this.group.visible = false;
  }
  place(x, z, heading = 0) { this.x = x; this.z = z; this.heading = heading; this.group.visible = true; }
  // 옷 갈아입기 (outfitOf 의 이름, null 이면 맨몸)
  dress(kind) {
    if (this.kind === kind) return;
    this.kind = kind;
    const o = this.m.outfit;
    for (const c of [...o.children]) { o.remove(c); c.geometry.dispose(); }
    const g = kind && outfitGeo(kind);
    if (g) { const m = new THREE.Mesh(g, OUTFIT_MAT); m.castShadow = true; o.add(m); }
  }
  hide() { this.group.visible = false; }
  cheer() { this.hop = 1.2; }
  update(dt, focus) {
    if (!this.group.visible) return;
    this.t += dt;
    const d = Math.hypot(focus.x - this.x, focus.z - this.z);
    const want = d < 9 ? Math.atan2(focus.x - this.x, focus.z - this.z) : this.heading + Math.sin(this.t * 0.4) * 0.6;
    const r = this.m.pivot;
    r.rotation.y += Math.atan2(Math.sin(want - r.rotation.y), Math.cos(want - r.rotation.y)) * Math.min(1, dt * 3);
    const near = d < 5;
    let y = 0;
    if (this.hop > 0) { this.hop -= dt; y = Math.abs(Math.sin(this.hop * 8)) * 0.35; }
    else y = near ? Math.abs(Math.sin(this.t * 5)) * 0.06 : Math.abs(Math.sin(this.t * 1.6)) * 0.02;
    const flap = this.hop > 0 ? 1.1 : near ? 0.7 : 0.12;
    this.m.wL.rotation.z = -0.25 - Math.abs(Math.sin(this.t * (near ? 9 : 2))) * flap;
    this.m.wR.rotation.z = 0.25 + Math.abs(Math.sin(this.t * (near ? 9 : 2))) * flap;
    r.rotation.z = Math.sin(this.t * 1.3) * 0.04;
    this.group.position.set(this.x, this.world.groundAt(this.x, this.z) + y, this.z);
  }
}
