// 교표 조형물 (사용자 2026-12: "100주년 기념관 왼쪽에 시립대학교 이름의 구조물이 있고 시대융합관 앞에도 그런게 있는데").
// 근거:
//   - 서울시립대신문 2024.12.10 '정문과 시융관에 새 교표 조형물 설치돼': 2024.12.3 정문과 시대융합관 앞에 새 조형물 완공,
//     "100년의 역사성이라는 의미를 담은 라인 형태". 기사 사진 (정문, 100주년기념관 벽돌 상자 남쪽 면을 오른쪽 뒤에 두고 남서쪽에서):
//     - 이음매가 보이는 낮고 긴 밝은 화강석 받침, 앞면 오른쪽 위에 흰 UNIVERSITY OF SEOUL
//     - 왼쪽: 흰 세로 막대(옆면 남색)를 늘어세운 교표. 왼쪽 위와 오른쪽 아래 모서리가 둥글고, 왼쪽 위에서 오른쪽 아래로
//       비스듬한 틈을 사이에 두고 위아래 막대가 반 칸 엇갈린다 (교표 S 를 줄로 그린 모양)
//     - 오른쪽: 흰 입체 글자 '서울시립대학교' (옆면은 옅은 파랑 그늘), 가는 다리로 받침 위에 조금 떠 있다
//     - 뒤로 돌 화단과 둥글게 다듬은 관목, 숲 비탈
//   - 정문 자리: 수치지형도 37705063 도로 경계선(-380.2,-55.6)→(-375.5,-56.2)과 화단 턱(기타콘크리트구조물, →(-367.5,-57.1)).
//     원형 화단 북서쪽, 100주년 벽돌 상자(남쪽 면 z -68, 서쪽 끝 x -358) 왼쪽 앞. 받침 뒷면을 이 선에 붙인다.
//   - 시대융합관 자리 (사용자 2026-12: "위치가 오른쪽에 그 시대융합관 앞 계단식 앞마당 쪽에 있어"): 선큰 광장 동쪽 계단식 잔디(흰 공, sunken.js
//     u 39~57.8) 남쪽 끝 단 바로 앞, 잔디 단과 같은 틀 방향으로 남쪽(대로)을 본다. 받침 윗면이 맨 아래 잔디 단 높이와 비슷하다.
//     (예전에는 기사의 "시융관 앞" 만으로 광장 서쪽 화단 대로 쪽 가에 두었다)
//   위성사진(V-World)은 설치 전에 찍혀 조형물이 보이지 않는다. 크기는 사진 비례로 어림했다 (글자 몸통 ≈ 교표 높이의 0.62).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const EMBLEMS = [
  { name: '정문 교표 조형물', c: [-373.6, -56.4], dir: [0.9931, -0.1173], bed: 4.3 },
  { name: '시대융합관 교표 조형물', c: [-67.94, -130.06], dir: [0.9976, -0.0697], bed: 0 }, // sunken.js 틀 W(48.4, 48.35): 잔디 단 가운데, 남쪽 끝(v 48) 0.35m 앞
];
const LB = 11.2, DB = 1.1, HB = 0.65;                 // 받침 길이, 깊이, 앞면 평균 높이
const EX = 0.3, EH = 1.8, EW = EH * 1.99, SD = 0.32;  // 교표: 왼쪽 여백, 높이, 폭(공식 교표 가로:세로 1.99), 막대 두께
// 공식 교표 (uos.ac.kr 상징 > 교표, UI 그리드 그림): 세로 막대 위 9개, 아래 9개가 가운데를 중심으로 180° 돌린 대칭.
// 위 막대는 윗변에서 비스듬한 선까지(왼쪽 끝 넓은 덩어리는 왼쪽 위 모서리가 둥글다), 아래 막대는 그 선에서 밑변까지.
// 위 막대 가로 자리 (폭 0..1, 왼쪽부터): 넓은 덩어리에서 오른쪽으로 갈수록 가늘어지고 틈은 넓어진다
const BARS = [[0, 0.18], [0.202, 0.328], [0.349, 0.464], [0.494, 0.585], [0.622, 0.693], [0.732, 0.79], [0.83, 0.871], [0.912, 0.942], [0.982, 1]];
const DIAG = (u) => 0.5 + 0.247 * (1 - 2 * u), DGAP = 0.016, CR = 0.18; // 비스듬한 선 (높이 0..1), 위아래 틈, 둥근 모서리 반지름 (높이 비)
const TX = EX + EW + 0.25, TW = LB - TX - 0.3, TH = 1.18, TY = 0.32, TD = 0.26, TL = 7; // 글자: 시작, 폭, 높이, 다리 높이, 두께, 글자 수
const NAVY = '#1c2e6e', WHITE = '#f3f4f5', SIDE = '#aebbd6';
const KO_FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';

const frame = (E) => {
  const [tx, tz] = E.dir, n = [-tz, tx];
  return (u, v) => [E.c[0] + tx * u + n[0] * v, E.c[1] + tz * u + n[1] * v];
};

// 나무, 가로등, 관목이 서지 않게 비워 둘 자리 (받침 + 뒤 화단 + 여유)
export function nearEmblem(x, z, pad = 1) {
  for (const E of EMBLEMS) {
    const dx = x - E.c[0], dz = z - E.c[1];
    const u = dx * E.dir[0] + dz * E.dir[1], v = dx * -E.dir[1] + dz * E.dir[0];
    if (Math.abs(u) < LB / 2 + 0.5 + pad && v > -(E.bed || 0) - pad && v < DB + pad + 1.5) return true;
  }
  return false;
}

const canvasTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// 글자 판 그림: 흰 글자 (가장자리 판은 흰색, 안쪽 판은 옅은 파랑으로 칠해 옆면처럼)
function letterTexture() {
  const W = 2048, H = 360, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  const txt = '서울시립대학교', pitch = W / TL;
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `800 ${H * 1.02}px ${KO_FONT}`;
  for (let i = 0; i < TL; i++) {
    const m = g.measureText(txt[i]), s = (pitch * 0.92) / m.width;
    g.save(); g.translate(pitch * (i + 0.5), H * 0.88); g.scale(s, 1); g.fillText(txt[i], 0, 0); g.restore();
  }
  return canvasTex(c);
}
function graniteTexture(joints) {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 64 }), g = c.getContext('2d');
  g.fillStyle = '#c9c8c3'; g.fillRect(0, 0, 1024, 64);
  for (let k = 0; k < 2600; k++) { const v = 150 + Math.random() * 80; g.fillStyle = `rgba(${v},${v},${v - 4},0.5)`; g.fillRect(Math.random() * 1024, Math.random() * 64, 2, 2); }
  g.fillStyle = 'rgba(120,120,116,0.8)';
  for (let k = 1; k < joints; k++) g.fillRect((1024 * k) / joints - 1, 0, 2, 64);
  return canvasTex(c);
}
function nameTexture() {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 64 }), g = c.getContext('2d');
  g.fillStyle = 'rgba(250,250,250,0.95)'; g.font = '600 50px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
  g.fillText('UNIVERSITY OF SEOUL', 1016, 34);
  return canvasTex(c);
}
// 같은 글자 판을 두께 방향으로 겹쳐 입체 글자처럼 (앞뒤 판은 흰색, 안쪽 판은 옆면 색)
function layered(w, h, d, n) {
  const pos = [], uv = [], idx = [], geo = new THREE.BufferGeometry();
  for (let k = 0; k < n; k++) {
    const z = -d / 2 + (d * k) / (n - 1), b = pos.length / 3;
    pos.push(-w / 2, 0, z, w / 2, 0, z, w / 2, h, z, -w / 2, h, z); uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  geo.addGroup(0, 6, 0); geo.addGroup(6, (n - 2) * 6, 1); geo.addGroup((n - 1) * 6, 6, 0);
  return geo;
}
// 교표 막대 모양들 (교표 평면 좌표, m): 위 막대 9개 + 180° 돌린 아래 막대 9개
function emblemShapes() {
  const out = [], r = CR * EH;
  for (const [a, b] of BARS) {
    const x0 = a * EW, x1 = b * EW, y0 = (DIAG(a) + DGAP) * EH, y1 = (DIAG(b) + DGAP) * EH;
    const P = [[x0, y0], [x1, y1], [x1, EH]];
    if (a === 0) { for (let k = 0; k <= 8; k++) { const t = (Math.PI / 2) * (1 + k / 8); P.push([r + r * Math.cos(t), EH - r + r * Math.sin(t)]); } }
    else P.push([x0, EH]);
    out.push(P, P.map(([x, y]) => [EW - x, EH - y]));
  }
  return out.map((P) => new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y))));
}
export function buildEmblems(terrain, opts = {}) {
  const group = new THREE.Group(); group.name = '교표조형물';
  const colliders = [];
  const shadow = (m) => { m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; m.userData.noGroundCheck = true; return m; };
  const granite = new THREE.MeshStandardMaterial({ color: '#c9c8c3', roughness: 0.75 });
  const graniteFront = new THREE.MeshStandardMaterial({ map: graniteTexture(9), roughness: 0.75 });
  const letT = letterTexture();
  const letMats = [new THREE.MeshStandardMaterial({ map: letT, color: WHITE, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ map: letT, color: SIDE, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5 })];
  const whiteM = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.45 }), navyM = new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.5 });
  const leg = new THREE.MeshStandardMaterial({ color: '#8d9096', roughness: 0.5, metalness: 0.4 });
  const nameM = new THREE.MeshStandardMaterial({ map: nameTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const soil = new THREE.MeshStandardMaterial({ color: '#5b5338', roughness: 1 });
  const rock = new THREE.MeshStandardMaterial({ color: '#cfccc4', roughness: 0.9, flatShading: true });
  const emGeos = emblemShapes().map((sh) => { const g = new THREE.ExtrudeGeometry(sh, { depth: SD, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -SD / 2); return g; });
  const letGeo = layered(TW, TH, TD, 9);
  const legGeo = mergeGeometries(Array.from({ length: TL * 2 }, (_, k) => {
    const g = new THREE.BoxGeometry(0.06, TY + 0.04, 0.06); g.translate(-TW / 2 + (TW / TL) * (Math.floor(k / 2) + (k % 2 ? 0.7 : 0.3)), (TY + 0.04) / 2, 0); return g;
  }));

  for (const E of EMBLEMS) {
    const W = frame(E);
    // 받침 윗면은 수평: 앞면 땅높이 평균 + HB, 밑은 가장 낮은 땅보다 깊게
    const hs = [], lo = [];
    for (let u = -LB / 2; u <= LB / 2 + 1e-6; u += LB / 8) { hs.push(terrain.heightAt(...W(u, DB))); for (const v of [0, DB]) lo.push(terrain.heightAt(...W(u, v))); }
    const top = hs.reduce((a, b) => a + b, 0) / hs.length + HB, bot = Math.min(...lo) - 0.3;
    const g = new THREE.Group(); g.name = E.name;
    g.position.set(E.c[0], top, E.c[1]); g.rotation.y = Math.atan2(-E.dir[1], E.dir[0]);
    const base = shadow(new THREE.Mesh(new THREE.BoxGeometry(LB, top - bot, DB), [granite, granite, granite, granite, graniteFront, granite]));
    base.position.set(0, (bot - top) / 2, DB / 2); g.add(base);
    const em = new THREE.Group(); em.position.set(-LB / 2 + EX, 0, DB / 2);
    for (const eg of emGeos) em.add(shadow(new THREE.Mesh(eg, [whiteM, navyM]))); // 앞뒤는 흰색, 옆은 남색 (사진)
    g.add(em);
    const lt = shadow(new THREE.Mesh(letGeo, letMats)); lt.position.set(-LB / 2 + TX + TW / 2, TY, DB / 2); g.add(lt);
    const lg = shadow(new THREE.Mesh(legGeo, leg)); lg.position.set(-LB / 2 + TX + TW / 2, 0, DB / 2); g.add(lg);
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.225), nameM); nm.position.set(LB / 2 - 2.0, -0.17, DB + 0.004); nm.userData.noGroundCheck = true; g.add(nm);
    group.add(g);
    const C = [W(-LB / 2, 0), W(LB / 2, 0), W(LB / 2, DB), W(-LB / 2, DB)];
    const xs = C.map((p) => p[0]), zs = C.map((p) => p[1]);
    colliders.push({ pts: C, minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs), top: top + EH, name: E.name });

    // 뒤 화단 (사용자 2026-12: "실제처럼 뒤쪽에 화단을 풍성하게"): 사진처럼 받침 뒤로 자연석, 둥글게 다듬은 회양목,
    // 철쭉, 붉은 매자, 키 큰 관목이 숲 비탈까지 켜켜이. 땅을 따라 덮은 흙 위에 네 줄로 심는다
    if (E.bed) {
      const nu = 28, nv = 8, u0 = -LB / 2 - 0.6, u1 = LB / 2 + 0.6, pos = [], idx = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const [x, z] = W(u0 + ((u1 - u0) * i) / nu, -E.bed * (j / nv));
        pos.push(x, terrain.heightAt(x, z) + 0.07, z);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
      const bed = new THREE.Mesh(bg, soil); bed.receiveShadow = !!opts.shadows; bed.userData.noGroundCheck = true; group.add(bed);
      const hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
      const ROWS = [ // 뒤로 떨어진 거리, 간격, 반지름, 색들
        { v: -0.55, step: 0.62, r: [0.32, 0.46], c: ['#3f6e34', '#4b7b3b', '#3a6630'] },             // 회양목
        { v: -1.35, step: 0.8, r: [0.42, 0.62], c: ['#355e2c', '#7a3a3c', '#2f5a2a', '#8d4a3c', '#5c7a34'] }, // 철쭉, 붉은 매자, 황금 사철
        { v: -2.35, step: 1.0, r: [0.6, 0.85], c: ['#2f5328', '#3b6a33', '#46703a'] },
        { v: -3.45, step: 1.25, r: [0.8, 1.15], c: ['#2d4f27', '#35592d'] },
      ];
      const sg = new THREE.SphereGeometry(1, 12, 8), items = [];
      ROWS.forEach((R, ri) => { for (let u = u0 + 0.3 + (ri % 2) * R.step * 0.5, k = 0; u < u1 - 0.2; u += R.step, k++) {
        const h1 = hash(u, ri), h2 = hash(ri, u), r = R.r[0] + (R.r[1] - R.r[0]) * h1;
        const [x, z] = W(u + (h2 - 0.5) * R.step * 0.5, R.v + (h1 - 0.5) * 0.35);
        items.push({ x, z, r, c: R.c[Math.floor(h2 * R.c.length) % R.c.length] });
      } });
      const shrubM = new THREE.MeshStandardMaterial({ roughness: 0.9 }), inst = new THREE.InstancedMesh(sg, shrubM, items.length), m4 = new THREE.Matrix4(), col = new THREE.Color();
      items.forEach((it, i) => {
        m4.compose(new THREE.Vector3(it.x, terrain.heightAt(it.x, it.z) + it.r * 0.42, it.z), new THREE.Quaternion(), new THREE.Vector3(it.r, it.r * 0.78, it.r));
        inst.setMatrixAt(i, m4); inst.setColorAt(i, col.set(it.c));
      });
      inst.castShadow = !!opts.shadows; inst.receiveShadow = !!opts.shadows; group.add(inst);
      const rg = new THREE.DodecahedronGeometry(1, 0);
      for (const [u, v, s] of [[LB / 2 + 0.2, -0.3, 0.5], [LB / 2 - 0.6, -0.2, 0.36], [LB / 2 + 0.4, -1.0, 0.42], [-LB / 2 - 0.2, -0.35, 0.45],
        [-LB / 2 + 0.6, -0.15, 0.3], [-1.2, -0.95, 0.32], [2.4, -0.9, 0.28], [-3.6, -1.9, 0.38], [3.9, -1.8, 0.34]]) {
        const [x, z] = W(u, v), m = shadow(new THREE.Mesh(rg, rock)); m.scale.set(s, s * 0.7, s * 0.85); m.rotation.y = u * 3.1; m.position.set(x, terrain.heightAt(x, z) + s * 0.3, z); group.add(m);
      }
    }
  }
  return { group, colliders };
}
