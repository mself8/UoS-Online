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
//   - 시대융합관 자리는 기사에 "시융관 앞" 뿐이라 추정: 선큰 광장 서쪽 화단의 중앙 보행로(대로) 쪽 가, 남쪽(대로)을 본다.
//   위성사진(V-World)은 설치 전에 찍혀 조형물이 보이지 않는다. 크기는 사진 비례로 어림했다 (글자 몸통 ≈ 교표 높이의 0.62).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const EMBLEMS = [
  { name: '정문 교표 조형물', c: [-373.6, -56.4], dir: [0.9931, -0.1173], bed: 3.2 },
  { name: '시대융합관 교표 조형물', c: [-102.0, -131.1], dir: [1, 0], bed: 0 },
];
const LB = 10.6, DB = 1.1, HB = 0.65;                 // 받침 길이, 깊이, 앞면 평균 높이
const EX = 0.3, EW = 3.0, EH = 1.9, ER = 0.6;          // 교표: 왼쪽 여백, 폭, 높이, 둥근 모서리 반지름
const SW = 0.13, SP = 0.25, SD = 0.32;                 // 막대 폭, 간격, 두께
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
// 교표 막대들: 위 막대는 둥근 왼쪽 위 모서리에서 비스듬한 틈까지, 아래 막대는 반 칸 엇갈려 틈에서 바닥(오른쪽 아래는 둥글게)까지
function emblemGeometries() {
  const split = (u) => EH * (0.74 - 0.56 * (u / EW)), gap = 0.07;
  const topAt = (u) => (u < ER ? EH - ER + Math.sqrt(Math.max(0, ER * ER - (ER - u) ** 2)) : EH);
  const botAt = (u) => (u > EW - ER ? ER - Math.sqrt(Math.max(0, ER * ER - (u - (EW - ER)) ** 2)) : 0);
  const white = [], navy = [];
  const slat = (u, y0, y1) => {
    if (y1 - y0 < 0.08) return;
    const h = y1 - y0;
    const f = new THREE.PlaneGeometry(SW, h); f.translate(u, (y0 + y1) / 2, SD / 2); white.push(f);           // 앞
    const bk = new THREE.PlaneGeometry(SW, h); bk.rotateY(Math.PI); bk.translate(u, (y0 + y1) / 2, -SD / 2); white.push(bk); // 뒤
    for (const s of [-1, 1]) { const p = new THREE.PlaneGeometry(SD, h); p.rotateY(s * Math.PI / 2); p.translate(u + s * SW / 2, (y0 + y1) / 2, 0); navy.push(p); }
    for (const [y, r] of [[y1, -Math.PI / 2], [y0, Math.PI / 2]]) { const p = new THREE.PlaneGeometry(SW, SD); p.rotateX(r); p.translate(u, y, 0); white.push(p); }
  };
  for (let u = SW / 2; u <= EW - SW / 2 + 1e-6; u += SP) slat(u, split(u) + gap, topAt(u));
  for (let u = SW / 2 + SP / 2; u <= EW - SW / 2 + 1e-6; u += SP) slat(u, botAt(u), split(u) - gap);
  return [mergeGeometries(white), mergeGeometries(navy)];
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
  const leaf = new THREE.MeshStandardMaterial({ color: '#3d6a33', roughness: 0.9 });
  const rock = new THREE.MeshStandardMaterial({ color: '#cfccc4', roughness: 0.9, flatShading: true });
  const [emWhite, emNavy] = emblemGeometries();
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
    em.add(shadow(new THREE.Mesh(emWhite, whiteM)), shadow(new THREE.Mesh(emNavy, navyM))); g.add(em);
    const lt = shadow(new THREE.Mesh(letGeo, letMats)); lt.position.set(-LB / 2 + TX + TW / 2, TY, DB / 2); g.add(lt);
    const lg = shadow(new THREE.Mesh(legGeo, leg)); lg.position.set(-LB / 2 + TX + TW / 2, 0, DB / 2); g.add(lg);
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.225), nameM); nm.position.set(LB / 2 - 2.0, -0.17, DB + 0.004); nm.userData.noGroundCheck = true; g.add(nm);
    group.add(g);
    const C = [W(-LB / 2, 0), W(LB / 2, 0), W(LB / 2, DB), W(-LB / 2, DB)];
    const xs = C.map((p) => p[0]), zs = C.map((p) => p[1]);
    colliders.push({ pts: C, minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs), top: top + EH, name: E.name });

    // 뒤 화단: 땅을 따라 덮은 흙, 둥글게 다듬은 관목 두 줄, 양 끝에 돌 몇 개 (사진)
    if (E.bed) {
      const nu = 24, nv = 6, u0 = -LB / 2 - 0.4, u1 = LB / 2 + 0.4, pos = [], idx = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const [x, z] = W(u0 + ((u1 - u0) * i) / nu, -E.bed * (j / nv));
        pos.push(x, terrain.heightAt(x, z) + 0.07, z);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
      const bed = new THREE.Mesh(bg, soil); bed.receiveShadow = !!opts.shadows; bed.userData.noGroundCheck = true; group.add(bed);
      const sg = new THREE.SphereGeometry(1, 12, 8);
      let k = 0;
      for (let u = u0 + 0.6; u < u1 - 0.4; u += 1.15, k++) for (const [v, r0] of [[-0.85, 0.5], [-2.2, 0.62]]) {
        const r = r0 * (0.85 + 0.3 * ((k * 7 + (v < -1 ? 3 : 0)) % 5) / 4), [x, z] = W(u + (v < -1 ? 0.5 : 0), v);
        const m = shadow(new THREE.Mesh(sg, leaf)); m.scale.set(r, r * 0.75, r); m.position.set(x, terrain.heightAt(x, z) + r * 0.45, z); group.add(m);
      }
      const rg = new THREE.DodecahedronGeometry(1, 0);
      for (const [u, v, s] of [[LB / 2 + 0.1, -0.3, 0.45], [LB / 2 - 0.5, -0.25, 0.35], [LB / 2 + 0.2, -1.0, 0.38], [-LB / 2 - 0.1, -0.35, 0.4]]) {
        const [x, z] = W(u, v), m = shadow(new THREE.Mesh(rg, rock)); m.scale.set(s, s * 0.7, s * 0.85); m.rotation.y = u; m.position.set(x, terrain.heightAt(x, z) + s * 0.3, z); group.add(m);
      }
    }
  }
  return { group, colliders };
}
