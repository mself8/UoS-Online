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
  const root = new THREE.Group(), pivot = new THREE.Group();
  const wL = wing(-1), wR = wing(1);
  pivot.add(body, wL, wR);
  root.add(pivot);
  return { root, pivot, wL, wR };
}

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
