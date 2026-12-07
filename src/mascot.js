// 이루매: 서울시립대학교 공식 캐릭터. 학교 상징 동물 장산곶매의 어린 매로, '도전과 꿈을 이루어 간다'는 뜻의 이름이다.
// 학교 영문 누리집 마스코트 쪽(UOS_About_04_02_09)의 공식 그림에 맞춘 모양 (사용자 2026-12-07 "이루매 디자인을 실제 디자인에 맞게"):
//   등까지 덮는 큰 갈색 머리(두건 꼴, 아래 끝은 물결), 머리 뒤 꼭대기가 뒤로 뾰족하게 솟은 깃, 머리 앞 커다란 흰 얼굴,
//   작은 갈색 눈, 크게 벌린 노란 부리(입속 빨강), 볼의 빗금 셋, 흰 몸과 짧은 흰 팔, 가슴의 갈색 UOS 글자, 노란 발. 짙은 갈색 테두리
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const BROWN = '#916251', LINE = '#5c391c', WHITE = '#fbfaf6', YELLOW = '#fcb814', RED = '#d9382f';

function painted(geo, c) {
  const cc = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}
const ball = (r, sx, sy, sz, x, y, z, c, seg = 14) => painted(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)).scale(sx, sy, sz).translate(x, y, z), c);
// 테두리: 면을 바깥으로 조금 부풀린 뒷면만 짙은 갈색으로 (공식 그림의 굵은 선)
const LINE_MAT = new THREE.MeshBasicMaterial({ color: LINE, side: THREE.BackSide });
function outline(geo, t = 0.014) {
  const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * t, p.getY(i) + n.getY(i) * t, p.getZ(i) + n.getZ(i) * t);
  g.deleteAttribute('color');
  return new THREE.Mesh(g, LINE_MAT);
}
// 머리(두건) 옆모습: [반지름, 높이] 아래 끝에서 꼭대기까지
const HOOD = [[0.33, 0.33], [0.41, 0.44], [0.455, 0.6], [0.455, 0.74], [0.42, 0.88], [0.34, 1.0], [0.2, 1.1], [0, 1.15]];
const hoodR = (y) => { // 높이 y 에서 머리 반지름 (HOOD 선형 보간)
  for (let i = 1; i < HOOD.length; i++) if (y <= HOOD[i][1]) { const [r0, y0] = HOOD[i - 1], [r1, y1] = HOOD[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); }
  return 0;
};
// 흰 얼굴: 머리 앞면 위에 덧씌운 큰 타원 (가로 반지름 FW, 세로 FH, 가운데 높이 FY), 가운데는 살짝 도톰하게
const FW = 0.37, FH = 0.245, FY = 0.77;
const faceZ = (x, y) => { const k = (x / FW) ** 2 + ((y - FY) / FH) ** 2; return Math.sqrt(Math.max(0, hoodR(y) ** 2 - x * x)) + 0.01 + 0.035 * Math.max(0, 1 - k); };
function faceGeo() {
  const NS = 10, NT = 40, pos = [], idx = [];
  for (let i = 0; i <= NS; i++) for (let j = 0; j < NT; j++) {
    const sr = i / NS, t = (j / NT) * Math.PI * 2, x = FW * sr * Math.cos(t), y = FY + FH * sr * Math.sin(t);
    pos.push(x, y, faceZ(x, y));
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) {
    const a = i * NT + j, b = i * NT + (j + 1) % NT, c = a + NT, d = b + NT;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2)); // 다른 조각과 합치려면 같은 속성이 있어야 한다
  return g;
}
// 가슴 UOS 글자 (갈색, 투명 바탕)
let uosTex = null;
function uosTexture() {
  if (uosTex) return uosTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.font = '900 78px "Pretendard", "Apple SD Gothic Neo", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = g.strokeStyle = '#6b4330'; g.lineWidth = 7; g.lineJoin = 'round';
  g.strokeText('UOS', 128, 52); g.fillText('UOS', 128, 52);
  uosTex = new THREE.CanvasTexture(c); uosTex.colorSpace = THREE.SRGBColorSpace;
  return uosTex;
}

// 앞은 +z, 키 약 1.15m (scale 로 키운다). 팔(날개) 둘은 따로 (파닥임)
export function makeIrumae() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const hood = painted(new THREE.LatheGeometry(HOOD.map(([r, y]) => new THREE.Vector2(r, y)), 32), BROWN);
  const parts = [
    // 발
    ball(0.085, 1, 0.42, 1.45, -0.12, 0.03, 0.06, YELLOW, 12),
    ball(0.085, 1, 0.42, 1.45, 0.12, 0.03, 0.06, YELLOW, 12),
    // 흰 몸
    ball(0.27, 1, 0.95, 0.92, 0, 0.26, 0.02, WHITE, 18),
    // 머리(두건)와 아래 끝 물결
    hood,
    painted(new THREE.CircleGeometry(0.33, 24).rotateX(Math.PI / 2).translate(0, 0.335, 0), BROWN),
  ];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    parts.push(ball(0.058, 1, 0.62, 0.8, Math.sin(a) * 0.325, 0.34, Math.cos(a) * 0.325, BROWN, 8));
  }
  // 머리 뒤 꼭대기 깃: 뒤로 뾰족하게 (두 마디로 살짝 휜다)
  parts.push(painted(new THREE.ConeGeometry(0.23, 0.4, 16).translate(0, 0.2, 0).rotateX(-1.2).translate(0, 0.96, -0.12), BROWN));
  parts.push(painted(new THREE.ConeGeometry(0.1, 0.22, 12).translate(0, 0.11, 0).rotateX(-0.75).translate(0, 1.08, -0.43), BROWN));
  // 흰 얼굴: 머리 앞에서 조금 튀어나온 납작한 타원 (머리와 만나는 선이 얼굴 테두리)
  parts.push(painted(faceGeo(), WHITE));
  // 눈 (작은 갈색 세로 타원)
  for (const sx of [-1, 1]) parts.push(ball(0.03, 0.85, 1.4, 0.5, sx * 0.15, 0.88, faceZ(sx * 0.15, 0.88) - 0.004, LINE, 10));
  // 볼 빗금 셋
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x = sx * (0.2 + k * 0.032), y = 0.8;
    parts.push(painted(new THREE.BoxGeometry(0.011, 0.05, 0.01).rotateZ(-sx * 0.5).translate(x, y, faceZ(x, y) + 0.002), LINE));
  }
  // 부리: 노란 윗부리(둥근 방패꼴, 끝이 아래로 굽음) + 입속 빨강 + 아랫부리
  const bz = faceZ(0, 0.8);
  parts.push(ball(0.09, 1, 0.9, 0.8, 0, 0.83, bz + 0.02, YELLOW, 18));                                         // 윗부리
  parts.push(painted(new THREE.ConeGeometry(0.035, 0.055, 12).rotateX(Math.PI).translate(0, 0.775, bz + 0.085), YELLOW)); // 아래로 굽은 끝
  parts.push(ball(0.068, 1.1, 0.55, 0.6, 0, 0.728, bz + 0.05, RED, 14));                                        // 입속
  parts.push(ball(0.07, 1, 0.38, 0.75, 0, 0.685, bz + 0.03, YELLOW, 14));                                       // 아랫부리
  const geo = mergeGeometries(parts);
  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true;
  // 가슴 UOS
  const uos = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1125), new THREE.MeshStandardMaterial({ map: uosTexture(), transparent: true, roughness: 0.8, depthWrite: false }));
  uos.position.set(0, 0.22, 0.262); uos.rotation.x = -0.12;
  const wing = (side) => { // 짧은 흰 팔
    const g = new THREE.Group();
    const ag = ball(0.072, 0.85, 1.55, 1.05, 0, -0.08, 0, WHITE, 12);
    const m = new THREE.Mesh(ag, mat);
    m.castShadow = true;
    g.add(m, outline(ag, 0.012));
    g.position.set(side * 0.255, 0.3, 0.05);
    g.rotation.z = side * 0.25;
    return g;
  };
  const root = new THREE.Group(), pivot = new THREE.Group(), outfit = new THREE.Group();
  const wL = wing(-1), wR = wing(1);
  pivot.add(body, outline(geo), uos, wL, wR, outfit);
  root.add(pivot);
  return { root, pivot, wL, wR, outfit };
}

// 계절·날마다 갈아입는 옷 (게임 안 장식, 공식 그림에 없는 해석). 아래 치수는 옛 머리 기준 (가운데 0.88, 반지름 0.3, 목 0.62), 끝에서 새 머리로 옮긴다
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
  // 옷 치수는 옛 작은 머리(가운데 0.88, 반지름 0.3) 기준이라 새 큰 머리(가운데 0.74, 반지름 약 0.44)에 맞게 키워 옮긴다
  return P.length ? mergeGeometries(P).translate(0, -0.88, 0).scale(1.45, 1.45, 1.45).translate(0, 0.74, 0) : null;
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
