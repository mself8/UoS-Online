// 사람 모양과 따릉이.
// 사람은 부위마다 색 칸(slot)을 달아 둔다. 한 사람(플레이어, 인물)은 칸을 정점 색으로 굽고,
// 군중은 칸 번호와 사람 번호로 팔레트 텍스처에서 색을 읽는다 (InstancedMesh 한 벌로 수백 명).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const SLOT = { skin: 0, top: 1, bottom: 2, hair: 3, shoe: 4, bag: 5, inner: 6, fore: 7, thigh: 8, shin: 9, eye: 10, sole: 11 };
export const NSLOT = 12;
// 관절 위치 (사람 기준, 발바닥이 0)
export const JOINT = { hipX: 0.095, hipY: 0.9, thigh: 0.43, armX: 0.262, armY: 1.36 };
export const HAIR_STYLES = 6; // 0 짧은 머리, 1 긴 머리, 2 묶은 머리, 3 단발, 4 모자, 5 아주 짧은 머리

function S(geo, slot) {
  geo.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(slot), 1));
  return geo;
}
const ball = (r, q, slot, [x, y, z], [sx, sy, sz] = [1, 1, 1]) => S(new THREE.SphereGeometry(r, q.w, q.h).scale(sx, sy, sz).translate(x, y, z), slot);
const rod = (r0, r1, len, q, slot, y0) => S(new THREE.CylinderGeometry(r0, r1, len, q.c, 1).translate(0, y0 - len / 2, 0), slot);
const box = (w, h, d, slot, [x, y, z]) => S(new THREE.BoxGeometry(w, h, d).translate(x, y, z), slot);

const HEAD_Y = 1.655;
// 머리 덮개: 정수리 쪽 반구 (뒤로 기울여 이마는 드러나고 뒤통수는 덮게)
function cap(q, r, theta, tilt, sx, sy, sz, slot = SLOT.hair) {
  return S(new THREE.SphereGeometry(r, q.w, q.h, 0, Math.PI * 2, 0, theta).scale(sx, sy, sz).rotateX(tilt).translate(0, HEAD_Y + 0.008, -0.01), slot);
}
// 옆머리, 뒷머리 띠: 얼굴 쪽(+z)은 비워 둔다
function band(q, r, t0, t1, gap, tilt, sx = 1, sz = 1) {
  return S(new THREE.SphereGeometry(r, q.w, q.h, Math.PI / 2 + gap, Math.PI * 2 - gap * 2, t0, t1 - t0).scale(sx, 1, sz).rotateX(tilt).translate(0, HEAD_Y + 0.008, -0.01), SLOT.hair);
}

// q: 0 군중(가볍게), 1 플레이어와 인물
export function figureParts(qual = 0) {
  const q = qual ? { w: 18, h: 12, c: 12, l: 20 } : { w: 11, h: 8, c: 8, l: 12 };
  const P = Math.PI;
  // 몸통: 허리에서 어깨로 넓어지는 회전체를 납작하게
  const prof = [[0.152, 0.86], [0.158, 0.98], [0.171, 1.08], [0.187, 1.18], [0.197, 1.27], [0.195, 1.33], [0.172, 1.39], [0.125, 1.435], [0.06, 1.462], [0.001, 1.47]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const torso = S(new THREE.LatheGeometry(prof, q.l).scale(1.2, 1, 0.78), SLOT.top);
  const core = mergeGeometries([
    torso,
    ball(0.17, q, SLOT.bottom, [0, 0.9, 0], [1.12, 0.62, 0.84]), // 골반
    ball(0.085, q, SLOT.top, [-0.215, 1.352, 0], [1, 0.9, 1]), ball(0.085, q, SLOT.top, [0.215, 1.352, 0], [1, 0.9, 1]), // 어깨
    rod(0.058, 0.064, 0.14, q, SLOT.skin, 1.54), // 목
    ball(0.185, q, SLOT.skin, [0, HEAD_Y, 0], [0.94, 1.06, 0.98]), // 머리
    ball(0.042, q, SLOT.skin, [-0.172, 1.645, -0.005], [0.45, 1, 0.75]), ball(0.042, q, SLOT.skin, [0.172, 1.645, -0.005], [0.45, 1, 0.75]), // 귀
    ball(0.028, q, SLOT.skin, [0, 1.627, 0.178], [0.85, 1.1, 1]), // 코
    ball(0.023, q, SLOT.eye, [-0.066, 1.668, 0.163], [1, 1.25, 0.6]), ball(0.023, q, SLOT.eye, [0.066, 1.668, 0.163], [1, 1.25, 0.6]), // 눈
    box(0.052, 0.011, 0.02, SLOT.hair, [-0.068, 1.71, 0.162]), box(0.052, 0.011, 0.02, SLOT.hair, [0.068, 1.71, 0.162]), // 눈썹
  ]);
  const top = (r = 0.2, th = 0.47 * P, tilt = -0.3, sx = 1, sy = 1, sz = 1.05) => cap(q, r, th, tilt, sx, sy, sz);
  const hair = [
    mergeGeometries([top(), band(q, 0.197, 0.4 * P, 0.6 * P, 0.95, -0.3)]),
    mergeGeometries([top(), band(q, 0.198, 0.4 * P, 0.8 * P, 1.0, -0.3, 1.02),
      S(new THREE.CapsuleGeometry(0.16, 0.22, 4, q.w).scale(1.12, 1, 0.5).translate(0, 1.47, -0.105), SLOT.hair)]),
    mergeGeometries([top(), band(q, 0.197, 0.4 * P, 0.6 * P, 0.95, -0.3),
      ball(0.066, q, SLOT.hair, [0, 1.71, -0.2]),
      S(new THREE.CapsuleGeometry(0.046, 0.16, 3, q.c).rotateX(-0.2).translate(0, 1.585, -0.235), SLOT.hair)]),
    mergeGeometries([top(0.21, 0.47 * P, -0.15, 1.05, 1, 1.06), band(q, 0.212, 0.4 * P, 0.74 * P, 0.85, -0.15, 1.08, 1.05)]),
    mergeGeometries([
      S(new THREE.SphereGeometry(0.205, q.w, q.h, 0, P * 2, 0, 0.5 * P).scale(1.02, 0.86, 1.06).translate(0, HEAD_Y + 0.03, -0.008), SLOT.inner),
      S(new THREE.CylinderGeometry(0.13, 0.13, 0.016, q.c * 2, 1, false, -P / 2, P).scale(1.35, 1, 1.15).rotateX(0.12).translate(0, HEAD_Y + 0.045, 0.1), SLOT.inner),
      band(q, 0.197, 0.45 * P, 0.6 * P, 1.1, -0.3)]),
    mergeGeometries([top(0.196, 0.5 * P, -0.35, 0.98, 1.0, 1.0), band(q, 0.19, 0.45 * P, 0.58 * P, 1.1, -0.35)]),
  ];
  // 후드: 목 뒤에 모인 모자와 끈
  const hood = mergeGeometries([
    S(new THREE.TorusGeometry(0.13, 0.05, 6, q.c + 4, P * 1.25).rotateX(P / 2).rotateY(P * 1.125).translate(0, 1.43, -0.01), SLOT.top),
    ball(0.13, q, SLOT.top, [0, 1.46, -0.15], [1.25, 0.72, 0.8]),
    S(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 4).translate(-0.045, 1.32, 0.152), SLOT.inner),
    S(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 4).translate(0.045, 1.32, 0.152), SLOT.inner),
  ]);
  // 앞이 열린 겉옷: 안에 입은 옷이 보이고 깃이 선다
  const jacket = mergeGeometries([
    box(0.1, 0.44, 0.02, SLOT.inner, [0, 1.17, 0.148]),
    S(new THREE.TorusGeometry(0.088, 0.03, 6, q.c + 4).rotateX(P / 2).scale(1.05, 1, 0.92).translate(0, 1.44, 0), SLOT.top),
  ]);
  // 치마
  const skirt = S(new THREE.LatheGeometry([[0.27, 0.6], [0.25, 0.7], [0.205, 0.84], [0.175, 0.95]].map(([r, y]) => new THREE.Vector2(r, y)), q.l).scale(1, 1, 0.86), SLOT.bottom);
  // 백팩
  const pack = mergeGeometries([
    S(new THREE.CapsuleGeometry(0.12, 0.18, 4, q.w).scale(1.25, 1, 0.62).translate(0, 1.15, -0.215), SLOT.bag),
    box(0.17, 0.12, 0.04, SLOT.bag, [0, 1.05, -0.285]),
    box(0.035, 0.3, 0.02, SLOT.bag, [-0.1, 1.24, 0.142]), box(0.035, 0.3, 0.02, SLOT.bag, [0.1, 1.24, 0.142]),
    box(0.035, 0.02, 0.3, SLOT.bag, [-0.11, 1.4, -0.0]), box(0.035, 0.02, 0.3, SLOT.bag, [0.11, 1.4, -0.0]),
  ]);
  // 크로스백: 왼어깨에서 오른허리로 끈, 허리 옆에 작은 가방
  const sling = mergeGeometries([
    S(new THREE.BoxGeometry(0.035, 0.62, 0.02).rotateZ(0.62).translate(0.02, 1.13, 0.155), SLOT.bag),
    S(new THREE.BoxGeometry(0.035, 0.62, 0.02).rotateZ(0.62).translate(0.02, 1.13, -0.155), SLOT.bag),
    S(new THREE.CapsuleGeometry(0.075, 0.12, 3, q.c).rotateZ(P / 2).scale(1, 1, 0.55).translate(0.2, 0.9, 0.05), SLOT.bag),
  ]);
  // 팔 (어깨가 원점). 소매 아래부터는 fore 칸: 반소매면 살색, 긴소매면 옷 색
  const arm = (side) => {
    const fore = S(new THREE.CylinderGeometry(0.05, 0.042, 0.25, q.c).translate(0, -0.125, 0).rotateX(-0.3).translate(0, -0.31, 0), SLOT.fore);
    const hy = -0.31 - 0.27 * Math.cos(0.3), hz = 0.27 * Math.sin(0.3);
    return mergeGeometries([
      ball(0.068, q, SLOT.top, [0, 0, 0]),
      rod(0.068, 0.062, 0.2, q, SLOT.top, 0),
      rod(0.058, 0.052, 0.12, q, SLOT.fore, -0.2),
      ball(0.052, q, SLOT.fore, [0, -0.31, 0]),
      fore,
      ball(0.048, q, SLOT.skin, [0, hy, hz], [0.75, 1.15, 0.95]),
    ]).rotateZ(side * 0.07);
  };
  // 허벅지 (엉덩이 관절이 원점), 정강이와 신발 (무릎이 원점)
  const thigh = mergeGeometries([ball(0.086, q, SLOT.thigh, [0, 0, 0]), rod(0.088, 0.072, 0.43, q, SLOT.thigh, 0)]);
  const shin = mergeGeometries([
    ball(0.07, q, SLOT.shin, [0, 0, 0]),
    rod(0.068, 0.05, 0.4, q, SLOT.shin, 0),
    S(new THREE.CapsuleGeometry(0.058, 0.13, 3, q.c).rotateX(P / 2).scale(1.05, 0.72, 1).translate(0, -0.425, 0.05), SLOT.shoe),
    box(0.12, 0.025, 0.25, SLOT.sole, [0, -0.4575, 0.05]),
  ]);
  return { core, hair, hood, jacket, skirt, pack, sling, armL: arm(-1), armR: arm(1), thigh, shin };
}

// ------------------------------------------------------------ 옷차림
const pick = (r, a) => a[Math.floor(r() * a.length)];
export const LOOKS = {
  skin: ['#f3cfae', '#efc4a0', '#e8b98f', '#e8b98f', '#dcaa80', '#c68c5f', '#a8704a'],
  hair: ['#141210', '#1d1a19', '#1d1a19', '#2e2420', '#2e2420', '#3a2a20', '#4a3426', '#6b4a33', '#8a5a3c', '#b08860', '#5a3a4a'],
  top: ['#1f2a44', '#2b2f36', '#ececec', '#ececec', '#8a8f98', '#c9b48f', '#5b6b3a', '#8fb8de', '#7a2e3a', '#d9d2c3', '#3f7fd6', '#e85d5d', '#f2c14e', '#47b37a', '#d65c9a', '#5ec4c9', '#9a7b5f', '#6f5bd6'],
  bottom: ['#2d3a5c', '#2d3a5c', '#4a6a9a', '#1f1f22', '#1f1f22', '#5a5f66', '#c9b99a', '#3b3530', '#e8e4da'],
  skirt: ['#1f1f22', '#3b4a6b', '#c9b99a', '#7a2e3a', '#d9d2c3', '#6b7a5a'],
  shoe: ['#f2f2f0', '#f2f2f0', '#f2f2f0', '#1b1b1b', '#1b1b1b', '#8a6a4a', '#c0c6cc', '#2c4a6e'],
  bag: ['#20262e', '#20262e', '#2c4a6e', '#6b3b2b', '#e3dccf', '#3b5a3b', '#7d8794', '#a33a3a'],
  inner: ['#f2f2f0', '#d9d9d9', '#2b2f36', '#c9b48f', '#8fb8de', '#1f2a44'],
  tights: ['#1b1b1b', '#3a3236'],
};
// 아무나 한 명
export function randomLook(r) {
  const x = r(), style = x < 0.34 ? 0 : x < 0.53 ? 1 : x < 0.65 ? 2 : x < 0.78 ? 3 : x < 0.89 ? 4 : 5;
  const skirt = (style === 1 || style === 2 || style === 3) && r() < 0.32;
  const bag = r() < 0.62 ? pick(r, LOOKS.bag) : null;
  return {
    skin: pick(r, LOOKS.skin), hair: pick(r, LOOKS.hair), hairStyle: style,
    shirt: pick(r, LOOKS.top), pants: skirt ? pick(r, LOOKS.skirt) : pick(r, LOOKS.bottom), inner: pick(r, LOOKS.inner), shoe: pick(r, LOOKS.shoe),
    outer: r() < 0.5 ? 0 : r() < 0.5 ? 1 : 2, skirt, tee: r() < 0.6, shorts: r() < 0.35, tights: pick(r, LOOKS.tights),
    bag, sling: !!bag && r() < 0.25,
  };
}

const WARM = new Set(['summer']), MILD = new Set(['spring', 'autumn']), COLD = new Set(['winter', 'late', 'early']);
// 사람 한 명의 칸별 색 (선형 RGB). season으로 소매와 바지 길이가 바뀐다
export function paletteOf(o, season = 'spring') {
  const C = (h) => new THREE.Color(h);
  const skin = o.skin || LOOKS.skin[1], top = o.shirt || '#3f7fd6', bottom = o.pants || '#2d3440';
  const shortSleeve = !o.outer && o.tee && (WARM.has(season) || (MILD.has(season) && o.shorts));
  const shorts = !o.skirt && o.shorts && WARM.has(season);
  const leg = o.skirt ? (COLD.has(season) ? o.tights || '#1b1b1b' : skin) : null;
  const out = new Array(NSLOT);
  out[SLOT.skin] = C(skin); out[SLOT.top] = C(top); out[SLOT.bottom] = C(bottom);
  out[SLOT.hair] = C(o.hair || '#1d1a19'); out[SLOT.shoe] = C(o.shoe || '#f2f2f0'); out[SLOT.bag] = C(o.bag || '#20262e');
  out[SLOT.inner] = C(o.inner || '#f2f2f0'); out[SLOT.fore] = C(shortSleeve ? skin : top);
  out[SLOT.thigh] = C(leg || bottom); out[SLOT.shin] = C(leg || (shorts ? skin : bottom));
  out[SLOT.eye] = C('#1a1716'); out[SLOT.sole] = C('#f4f2ee');
  return out;
}

// 칸 번호를 정점 색으로 굽는다
export function bake(geo, pal) {
  const s = geo.attributes.aSlot.array, n = s.length, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const c = pal[s[i]]; a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  geo.deleteAttribute('aSlot');
  return geo;
}

// 군중용 재질: 칸(aSlot)과 사람 번호(aPal, 인스턴스마다)로 팔레트 텍스처에서 색을 읽는다
export function paletteMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPal = { value: tex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSlot;\nattribute float aPal;\nuniform sampler2D uPal;\nvarying vec3 vPal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPal = texelFetch(uPal, ivec2(int(aSlot + 0.5), int(aPal + 0.5)), 0).rgb;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPal;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vPal;');
  };
  m.customProgramCacheKey = () => 'uos-palette';
  return m;
}

// ------------------------------------------------------------ 따릉이
// 원점은 안장 아래 땅. 앞이 +z. 초록 차체에 흰 흙받이, 앞 바구니
let bikeGeo = null;
const bikeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
function buildBike() {
  const parts = [];
  const col = (geo, hex) => {
    const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(geo);
    return geo;
  };
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const tube = (a, b, r, hex, seg = 10) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    q.setFromUnitVectors(up, d.normalize());
    const g = new THREE.CylinderGeometry(r, r, L, seg, 1).applyQuaternion(q).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    col(g, hex);
    col(new THREE.SphereGeometry(r * 1.02, seg, 6).translate(B.x, B.y, B.z), hex); // 이음매
  };
  const G = '#22a35a', W = '#eef1f2', K = '#1b1b1b', M = '#9aa3a8';
  const R = [0, 0.33, -0.38], F = [0, 0.33, 0.68], BB = [0, 0.29, 0.12];
  // 바퀴: 타이어, 림, 허브, 살
  for (const [x, y, z] of [R, F]) {
    col(new THREE.TorusGeometry(0.3, 0.034, 8, 30).rotateY(Math.PI / 2).translate(x, y, z), K);
    col(new THREE.TorusGeometry(0.262, 0.014, 5, 26).rotateY(Math.PI / 2).translate(x, y, z), M);
    col(new THREE.CylinderGeometry(0.032, 0.032, 0.11, 10).rotateZ(Math.PI / 2).translate(x, y, z), M);
    for (let k = 0; k < 6; k++) col(new THREE.BoxGeometry(0.005, 0.52, 0.005).rotateX((k * Math.PI) / 6).translate(x, y, z), '#c9ced2');
  }
  // 흙받이
  col(new THREE.TorusGeometry(0.345, 0.03, 4, 16, Math.PI * 0.72).rotateZ(-Math.PI * 0.12).scale(1, 1, 1.6).rotateY(Math.PI / 2).translate(...R), W);
  col(new THREE.TorusGeometry(0.345, 0.03, 4, 16, Math.PI * 0.62).rotateZ(Math.PI * 0.38).scale(1, 1, 1.6).rotateY(Math.PI / 2).translate(...F), W);
  // 차체: 낮게 굽은 굵은 관(타기 쉬운 모양), 안장 관, 머리 관
  tube([0, 0.64, 0.56], [0, 0.47, 0.44], 0.036, G);
  tube([0, 0.47, 0.44], [0, 0.34, 0.27], 0.036, G);
  tube([0, 0.34, 0.27], BB, 0.036, G);
  tube(BB, [0, 0.8, -0.03], 0.03, G);
  tube([0, 0.6, 0.565], [0, 0.88, 0.52], 0.034, G);
  // 뒤 삼각, 앞 포크 (흰색)
  for (const x of [-0.055, 0.055]) {
    tube([x * 0.4, 0.29, 0.1], [x, 0.33, -0.38], 0.016, W, 8);
    tube([x * 0.5, 0.76, -0.03], [x, 0.33, -0.38], 0.016, W, 8);
    tube([x * 0.6, 0.62, 0.565], [x, 0.33, 0.68], 0.019, W, 8);
  }
  // 안장, 핸들
  tube([0, 0.8, -0.03], [0, 0.93, -0.045], 0.018, M, 8);
  col(new THREE.CapsuleGeometry(0.07, 0.12, 4, 10).rotateX(Math.PI / 2).scale(1.2, 0.48, 1).translate(0, 0.955, -0.02), K);
  tube([0, 0.88, 0.52], [0, 1.05, 0.49], 0.02, M, 8);
  tube([-0.29, 1.08, 0.4], [-0.12, 1.06, 0.49], 0.014, M, 8);
  tube([-0.12, 1.06, 0.49], [0.12, 1.06, 0.49], 0.014, M, 8);
  tube([0.12, 1.06, 0.49], [0.29, 1.08, 0.4], 0.014, M, 8);
  for (const s of [-1, 1]) col(new THREE.CylinderGeometry(0.021, 0.021, 0.1, 8).rotateZ(Math.PI / 2).rotateY(s * 0.5).translate(s * 0.27, 1.08, 0.41), K);
  // 체인 덮개(흰색), 크랭크와 페달
  const cg = new THREE.Vector3(0, 0.31 - 0.33, -0.38 - 0.12);
  col(new THREE.CapsuleGeometry(0.06, 0.42, 3, 10).scale(0.5, 1, 1).rotateX(Math.atan2(cg.z, cg.y)).translate(0.075, 0.31, -0.13), W);
  for (const s of [-1, 1]) {
    col(new THREE.BoxGeometry(0.02, 0.17, 0.03).translate(0, -0.07 * s, 0.03 * s).translate(s * 0.095, 0.29, 0.12), '#3a3f44');
    col(new THREE.BoxGeometry(0.09, 0.022, 0.055).translate(s * 0.14, 0.29 - 0.15 * s, 0.12 + 0.06 * s), K);
  }
  // 앞 바구니: 흰 망에 초록 띠, 받침대, 전조등
  const bz = 0.8, by = 0.92;
  col(new THREE.BoxGeometry(0.36, 0.015, 0.28).translate(0, by - 0.12, bz), W);
  for (const s of [-1, 1]) col(new THREE.BoxGeometry(0.015, 0.24, 0.28).translate(s * 0.175, by, bz), W);
  col(new THREE.BoxGeometry(0.36, 0.24, 0.015).translate(0, by, bz - 0.135), W);
  col(new THREE.BoxGeometry(0.36, 0.24, 0.015).translate(0, by, bz + 0.135), W);
  col(new THREE.BoxGeometry(0.3, 0.07, 0.01).translate(0, by + 0.03, bz + 0.145), G);
  for (const s of [-1, 1]) tube([s * 0.05, 0.42, 0.67], [s * 0.12, by - 0.12, bz + 0.05], 0.009, M, 6);
  col(new THREE.CylinderGeometry(0.035, 0.03, 0.06, 10).rotateX(Math.PI / 2).translate(0, by - 0.07, bz + 0.17), '#fff6c8');
  // 받침다리, 뒤 반사판
  tube([0.06, 0.28, -0.04], [0.13, 0.015, -0.12], 0.011, M, 6);
  col(new THREE.BoxGeometry(0.06, 0.03, 0.015).translate(0, 0.5, -0.71), '#d23a3a');
  return mergeGeometries(parts);
}
export function makeBike() {
  bikeGeo ||= buildBike();
  const m = new THREE.Mesh(bikeGeo, bikeMat);
  m.castShadow = true;
  return m;
}
