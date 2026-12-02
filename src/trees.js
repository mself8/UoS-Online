// 나무와 관목.
// 실제 캠퍼스 사진에서 자주 보이는 수종을 따로 만든다: 느티나무, 은행나무, 벚나무, 소나무, 메타세쿼이아,
// 배봉산의 참나무와 잣나무, 건물 앞 둥근 회양목과 철쭉, 구름 모양으로 다듬은 향나무.
// 나뭇잎은 코드로 그린 잎 묶음 그림을 여러 장의 판에 붙여 덩어리를 만들고(멀리서 비어 보이지 않게 안쪽에 잎 잎 그림을 붙인 어두운 덩어리를 하나 더 둔다),
// 판의 법선을 수관 바깥쪽으로 맞춰 부드럽게 빛을 받게 한다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------------------------------------------------------------- 잎 그림 (4 x 2 칸)
const CELL = 256;
const CELLS = { zelkova: 0, ginkgo: 1, blossom: 2, oak: 3, pine: 4, meta: 5, boxwood: 6, azalea: 7 };

function hsl(h, s, l) { return `hsl(${h},${s}%,${l}%)`; }

function paintLeaves() {
  const c = document.createElement('canvas'); c.width = CELL * 4; c.height = CELL * 2;
  const g = c.getContext('2d');
  const r = rng(77);
  const cellXY = (k) => [(k % 4) * CELL, Math.floor(k / 4) * CELL];
  // 둥근 잎 묶음: 가장자리로 갈수록 성기게
  const cluster = (k, n, drawLeaf, edge = 0.78) => {
    const [x0, y0] = cellXY(k), cx = x0 + CELL / 2, cy = y0 + CELL / 2, R = CELL / 2 - 14;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = R * Math.sqrt(r());
      if (d > R * edge && r() < 0.55) continue;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      const lit = 1 - ((y - cy) / R) * 0.18 - ((x - cx) / R) * 0.06; // 위쪽이 밝다
      g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2);
      drawLeaf(lit);
      g.restore();
    }
  };
  // 느티나무: 작고 끝이 뾰족한 잎
  cluster(CELLS.zelkova, 1400, (lit) => {
    g.fillStyle = hsl(78 + r() * 18, 38 + r() * 18, (26 + r() * 14) * lit);
    g.beginPath(); g.ellipse(0, 0, 7 + r() * 3, 3.2, 0, 0, Math.PI * 2); g.fill();
  });
  // 은행나무: 부채꼴 잎
  cluster(CELLS.ginkgo, 1050, (lit) => {
    g.fillStyle = hsl(74 + r() * 12, 45 + r() * 15, (32 + r() * 12) * lit);
    g.beginPath(); g.moveTo(0, 4); g.arc(0, 4, 9 + r() * 3, -2.4, -0.75); g.closePath(); g.fill();
  });
  // 벚꽃: 연분홍 꽃잎 다섯 장, 어린 잎 조금
  cluster(CELLS.blossom, 1500, (lit) => {
    if (r() < 0.15) { g.fillStyle = hsl(90, 40, 34 * lit); g.beginPath(); g.ellipse(0, 0, 6, 2.6, 0, 0, Math.PI * 2); g.fill(); return; }
    g.fillStyle = hsl(345 + r() * 10, 60 + r() * 20, (84 + r() * 8) * Math.min(1.02, lit));
    for (let p = 0; p < 5; p++) { const a = p * 1.2566; g.beginPath(); g.arc(Math.cos(a) * 3, Math.sin(a) * 3, 2.6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#e9b8a0'; g.beginPath(); g.arc(0, 0, 1.2, 0, Math.PI * 2); g.fill();
  });
  // 참나무: 크고 짙은 잎
  cluster(CELLS.oak, 950, (lit) => {
    g.fillStyle = hsl(84 + r() * 16, 32 + r() * 14, (22 + r() * 12) * lit);
    g.beginPath(); g.ellipse(0, 0, 10 + r() * 3, 4.5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(4, 2, 4, 3, 0, 0, Math.PI * 2); g.fill();
  });
  // 소나무: 바늘잎 다발
  cluster(CELLS.pine, 340, (lit) => {
    g.lineWidth = 1.6; g.lineCap = 'round';
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + r() * 0.3, L = 10 + r() * 9;
      g.strokeStyle = hsl(100 + r() * 30, 30 + r() * 15, (20 + r() * 10) * lit);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke();
    }
  }, 0.85);
  // 메타세쿼이아: 깃털 모양 잎
  cluster(CELLS.meta, 320, (lit) => {
    const L = 16 + r() * 8;
    g.strokeStyle = hsl(85 + r() * 15, 40, 26 * lit); g.lineWidth = 1; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke();
    g.strokeStyle = hsl(80 + r() * 20, 42 + r() * 12, (32 + r() * 10) * lit); g.lineWidth = 1.4;
    for (let t = -L + 2; t < L; t += 2.6) { const w = 5 * (1 - Math.abs(t) / L) + 1.5; g.beginPath(); g.moveTo(t, -w); g.lineTo(t, w); g.stroke(); }
  }, 0.85);
  // 회양목 (꽉 찬 칸: 관목은 불투명)
  {
    const [x0, y0] = cellXY(CELLS.boxwood);
    g.fillStyle = hsl(95, 35, 17); g.fillRect(x0, y0, CELL, CELL);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = hsl(85 + r() * 25, 35 + r() * 15, 16 + r() * 16);
      g.save(); g.translate(x0 + r() * CELL, y0 + r() * CELL); g.rotate(r() * 6.28);
      g.beginPath(); g.ellipse(0, 0, 3.5, 2, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }
  // 철쭉: 잎 위에 분홍, 진분홍, 흰 꽃
  {
    const [x0, y0] = cellXY(CELLS.azalea);
    g.fillStyle = hsl(95, 35, 18); g.fillRect(x0, y0, CELL, CELL);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = hsl(85 + r() * 25, 35, 16 + r() * 14);
      g.beginPath(); g.ellipse(x0 + r() * CELL, y0 + r() * CELL, 3.5, 2, r() * 3, 0, Math.PI * 2); g.fill();
    }
    const cols = ['#e0457f', '#f28cb6', '#d63a4a', '#f3eef2', '#c94fb0'];
    for (let i = 0; i < 700; i++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      const x = x0 + r() * CELL, y = y0 + r() * CELL;
      for (let p = 0; p < 5; p++) { const a = p * 1.2566; g.beginPath(); g.arc(x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, 2.2, 0, Math.PI * 2); g.fill(); }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { tex: t };
}

// 나무껍질: 세로로 갈라진 결 (회색조, 줄기 색과 곱한다)
function paintBark() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d'), r = rng(5);
  g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 260; i++) {
    const x = r() * 64, y = r() * 256, L = 10 + r() * 50, v = 120 + r() * 110;
    g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + r() * 3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + L); g.stroke();
    if (x < 6) { g.beginPath(); g.moveTo(x + 64, y); g.lineTo(x + 64 + (r() - 0.5) * 6, y + L); g.stroke(); }
  }
  for (let i = 0; i < 90; i++) { // 깊게 갈라진 골
    const x = r() * 64, y = r() * 256, L = 20 + r() * 70;
    g.strokeStyle = 'rgba(40,40,40,.7)'; g.lineWidth = 1 + r() * 1.5;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 8, y + L / 2, x + (r() - 0.5) * 4, y + L); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function cellUV(k, inset = 6 / CELL) {
  const u0 = (k % 4) / 4, v1 = 1 - Math.floor(k / 4) / 2;
  return [u0 + inset / 4, v1 - 0.5 + inset / 2, u0 + 0.25 - inset / 4, v1 - inset / 2];
}

// ---------------------------------------------------------------- 수관 (잎판 묶음)
// blobs: [{ c: [x,y,z], r: [rx,ry,rz], n: 판 수, s: [최소, 최대] 판 크기, flat: 수평 경향 }]
function crownGeometry(cellKey, blobs, seed) {
  const r = rng(seed);
  const pos = [], nor = [], uv = [], col = [];
  const [u0, v0, u1, v1] = cellUV(CELLS[cellKey]);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // 전체 수관 중심 (법선 기준)
  let cy = 0, cn = 0;
  for (const b of blobs) { cy += b.c[1] * b.n; cn += b.n; }
  cy /= cn;
  for (const b of blobs) {
    for (let i = 0; i < b.n; i++) {
      // 겉면 쪽으로 몰리게
      const a = r() * Math.PI * 2, z = r() * 2 - 1, rad = 0.35 + 0.65 * Math.sqrt(r());
      const s2 = Math.sqrt(1 - z * z);
      v.set(Math.cos(a) * s2 * rad * b.r[0], z * rad * b.r[1], Math.sin(a) * s2 * rad * b.r[2]);
      const p = new THREE.Vector3(b.c[0] + v.x, b.c[1] + v.y, b.c[2] + v.z);
      // 판 방향: 바깥쪽 + 무작위, flat 이면 수평
      n.set(v.x / b.r[0], v.y / b.r[1], v.z / b.r[2]).normalize();
      n.x += (r() - 0.5) * 1.2; n.y += (r() - 0.5) * 1.2 + (b.flat || 0) * 2; n.z += (r() - 0.5) * 1.2; n.normalize();
      t1.crossVectors(n, Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
      t2.crossVectors(n, t1).normalize();
      const rot = r() * Math.PI * 2, cr = Math.cos(rot), sr = Math.sin(rot);
      const e1 = t1.clone().multiplyScalar(cr).addScaledVector(t2, sr), e2 = t1.clone().multiplyScalar(-sr).addScaledVector(t2, cr);
      const size = b.s[0] + r() * (b.s[1] - b.s[0]);
      e1.multiplyScalar(size / 2); e2.multiplyScalar(size / 2);
      // 빛 받는 법선: 수관 중심에서 바깥쪽 + 위쪽
      const ln = new THREE.Vector3(p.x, (p.y - cy) * 0.9 + 1.2, p.z).normalize();
      // 안쪽, 아래쪽은 어둡게 (그늘)
      const outward = Math.min(1, rad), hgt = THREE.MathUtils.clamp((p.y - (cy - b.r[1])) / (b.r[1] * 2), 0, 1);
      const shade = 0.42 + 0.45 * (outward - 0.35) / 0.65 + 0.25 * hgt;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const quad = corners.map(([a1, a2]) => p.clone().addScaledVector(e1, a1).addScaledVector(e2, a2));
      const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        pos.push(quad[k].x, quad[k].y, quad[k].z); nor.push(ln.x, ln.y, ln.z); uv.push(...uvs[k]);
        col.push(shade, shade, shade);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

// 울퉁불퉁한 타원체. 같은 자리 정점은 같은 높낮이를 갖도록 방향으로 잡음을 정하고, 법선은 타원체 법선을 쓴다
function bumpyBall(detail, cx, cy, cz, rx, ry, rz, amp, seed, floorY = -Infinity) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position, nrm = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i);
    const h = Math.sin(ux * 12.9898 + uy * 78.233 + uz * 37.719 + seed) * 43758.5453;
    const k = 1 - amp / 2 + amp * (h - Math.floor(h));
    p.setXYZ(i, ux * rx * k + cx, Math.max(floorY, uy * ry * k + cy), uz * rz * k + cz);
    const n = new THREE.Vector3(ux / rx, uy / ry, uz / rz).normalize();
    nrm.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

// 줄기와 가지: [아래점, 위점, 아래 반지름, 위 반지름]
function woodGeometry(limbs, bark) {
  const parts = [];
  const c = new THREE.Color(bark);
  for (const [a, b, ra, rb] of limbs) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const L = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(rb, ra, L, 6, 1, true);
    g.translate(0, L / 2, 0);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * Math.max(1, Math.round(ra * 8)) / 2, uv.getY(k) * L / 2);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    g.applyQuaternion(q); g.translate(A.x, A.y, A.z);
    parts.push(g.toNonIndexed());
  }
  const geo = mergeGeometries(parts);
  const n = geo.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = 0.9 + 0.1 * Math.sin(geo.attributes.position.getY(i) * 3.1);
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// 줄기 위에서 갈라지는 가지들
function forks(top, n, spread, rise, r0, seed) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.8;
    const s = spread * (0.7 + r() * 0.5);
    out.push([top, [Math.cos(a) * s, top[1] + rise * (0.8 + r() * 0.4), Math.sin(a) * s], r0, r0 * 0.35]);
  }
  return out;
}

// ---------------------------------------------------------------- 수종 (크기는 미터, 배율 1 기준)
function makeSpecies(low) {
  const K = low ? 0.85 : 1.5; // 판 수 배율 (낮은 그래픽은 줄인다)
  const S = {};
  // 느티나무: 우산처럼 넓게 퍼지는 수관, 줄기가 낮게 여러 갈래
  {
    const blobs = [
      { c: [0, 6.6, 0], r: [4.2, 2.6, 4.2], n: 46 * K, s: [1.8, 2.8] },
      { c: [1.6, 7.6, 0.8], r: [2.6, 1.9, 2.6], n: 16 * K, s: [1.6, 2.4] },
      { c: [-1.5, 7.3, -1.0], r: [2.6, 1.8, 2.6], n: 16 * K, s: [1.6, 2.4] },
    ];
    S.zelkova = { cell: 'zelkova', blobs, bark: '#8a8174', wood: [[[0, 0, 0], [0, 3.0, 0], 0.32, 0.24], ...forks([0, 3.0, 0], 4, 2.4, 3.2, 0.16, 1)] };
  }
  // 은행나무: 곧은 줄기, 길쭉한 원뿔형 수관
  {
    const blobs = [
      { c: [0, 5.2, 0], r: [2.7, 2.2, 2.7], n: 26 * K, s: [1.5, 2.3] },
      { c: [0, 7.6, 0], r: [2.2, 2.2, 2.2], n: 22 * K, s: [1.4, 2.1] },
      { c: [0, 9.8, 0], r: [1.4, 1.8, 1.4], n: 14 * K, s: [1.2, 1.8] },
    ];
    S.ginkgo = { cell: 'ginkgo', blobs, bark: '#7c746a', wood: [[[0, 0, 0], [0, 10.5, 0], 0.26, 0.08], ...forks([0, 4, 0], 3, 1.6, 1.4, 0.07, 2), ...forks([0, 6.5, 0], 3, 1.3, 1.2, 0.06, 3)] };
  }
  // 벚나무: 낮게 갈라져 옆으로 퍼짐, 봄이라 꽃
  {
    const blobs = [
      { c: [0, 4.6, 0], r: [3.6, 1.9, 3.6], n: 40 * K, s: [1.5, 2.4] },
      { c: [1.4, 5.4, -0.8], r: [2.2, 1.4, 2.2], n: 14 * K, s: [1.3, 2.0] },
    ];
    S.cherry = { cell: 'blossom', blobs, bark: '#5a4a44', wood: [[[0, 0, 0], [0.2, 1.9, 0], 0.24, 0.2], ...forks([0.2, 1.9, 0], 4, 2.6, 2.2, 0.13, 4)] };
  }
  // 참나무 (배봉산 숲)
  {
    const blobs = [
      { c: [0, 7.4, 0], r: [3.4, 2.8, 3.4], n: 36 * K, s: [1.8, 2.8] },
      { c: [0.8, 9.2, 0.4], r: [2.2, 1.8, 2.2], n: 12 * K, s: [1.6, 2.4] },
    ];
    S.oak = { cell: 'oak', blobs, bark: '#6f675d', wood: [[[0, 0, 0], [0, 4.6, 0], 0.3, 0.2], ...forks([0, 4.6, 0], 3, 1.8, 2.4, 0.13, 5)] };
  }
  // 소나무: 붉은 갈색 줄기가 휘고, 위쪽에 납작한 잎 뭉치
  {
    const blobs = [
      { c: [0.6, 6.9, 0.2], r: [2.2, 0.9, 2.0], n: 20 * K, s: [1.4, 2.0], flat: 0.6 },
      { c: [-1.4, 5.8, 0.6], r: [1.6, 0.7, 1.4], n: 12 * K, s: [1.2, 1.8], flat: 0.6 },
      { c: [1.8, 5.2, -0.9], r: [1.5, 0.6, 1.3], n: 10 * K, s: [1.1, 1.6], flat: 0.6 },
      { c: [0.2, 7.9, -0.3], r: [1.3, 0.6, 1.2], n: 8 * K, s: [1.0, 1.5], flat: 0.6 },
    ];
    S.pine = {
      cell: 'pine', blobs, bark: '#8a5a3e',
      wood: [[[0, 0, 0], [0.5, 2.6, 0.1], 0.24, 0.2], [[0.5, 2.6, 0.1], [0.3, 5.0, 0.2], 0.2, 0.15], [[0.3, 5.0, 0.2], [0.6, 7.2, 0.1], 0.15, 0.08],
        [[0.4, 4.6, 0.2], [-1.4, 5.7, 0.6], 0.09, 0.04], [[0.4, 4.2, 0.1], [1.8, 5.1, -0.9], 0.08, 0.04]],
    };
  }
  // 메타세쿼이아: 곧고 높은 원뿔
  {
    const blobs = [];
    for (let i = 0; i < 6; i++) {
      const y = 3 + i * 2.1, rad = 2.6 * (1 - i / 6.5) + 0.3;
      blobs.push({ c: [0, y, 0], r: [rad, 1.4, rad], n: Math.round((14 - i) * K), s: [1.0, 1.7] });
    }
    S.meta = { cell: 'meta', blobs, bark: '#7a5644', wood: [[[0, 0, 0], [0, 15, 0], 0.32, 0.05]] };
  }
  // 잣나무 (숲의 상록수)
  {
    const blobs = [];
    for (let i = 0; i < 4; i++) {
      const y = 2.6 + i * 2.0, rad = 2.3 * (1 - i / 4.6) + 0.3;
      blobs.push({ c: [0, y, 0], r: [rad, 1.4, rad], n: Math.round((14 - i * 2) * K), s: [1.2, 1.9] });
    }
    S.conifer = { cell: 'pine', blobs, bark: '#5a4636', wood: [[[0, 0, 0], [0, 9.5, 0], 0.25, 0.05]] };
  }
  let seed = 100;
  for (const [k, sp] of Object.entries(S)) {
    sp.crown = crownGeometry(sp.cell, sp.blobs, seed++);
    sp.woodGeo = woodGeometry(sp.wood, sp.bark);
    sp.name = k;
  }
  return S;
}

// 관목: 둥근 회양목, 납작한 철쭉, 구름 모양 향나무
function makeShrubs() {
  const ball = (cellKey, parts, seed) => {
    const r = rng(seed);
    const geos = parts.map(([x, y, z, rx, ry, rz], i) => bumpyBall(1, x, y, z, rx, ry, rz, 0.14, seed * 10 + i, -0.1));
    const geo = mergeGeometries(geos);
    const [u0, v0, u1, v1] = cellUV(CELLS[cellKey], 8 / CELL);
    const n = geo.attributes.position.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // 위에서 내려다본 좌표로 잎 그림을 붙인다
      const x = geo.attributes.position.getX(i), y = geo.attributes.position.getY(i), z = geo.attributes.position.getZ(i);
      uv[i * 2] = u0 + (((x * 0.7 + y * 0.31) % 1 + 1) % 1) * (u1 - u0);
      uv[i * 2 + 1] = v0 + (((z * 0.7 + y * 0.43) % 1 + 1) % 1) * (v1 - v0);
      const s = 0.62 + 0.38 * Math.max(0, geo.attributes.normal.getY(i));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = s;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  };
  return {
    boxwood: ball('boxwood', [[0, 0.45, 0, 0.75, 0.55, 0.75]], 1),
    azalea: ball('azalea', [[0, 0.3, 0, 1.1, 0.5, 0.9], [0.8, 0.25, 0.3, 0.7, 0.4, 0.6]], 2),
    // 가이즈카향나무: 위로 갈수록 작아지는 뭉치 몇 개
    juniper: ball('boxwood', [[0, 0.7, 0, 0.9, 0.7, 0.9], [0.1, 1.8, 0.1, 0.75, 0.6, 0.75], [-0.1, 2.7, 0, 0.55, 0.5, 0.55], [0.6, 1.3, -0.3, 0.5, 0.4, 0.5], [0, 3.4, 0, 0.32, 0.4, 0.32]], 3),
  };
}

// ---------------------------------------------------------------- 재질
function foliageMaterial(map, opts, time) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.5 });
  if (opts.msaa) m.alphaToCoverage = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vFadeWP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 swayP = instanceMatrix[3].xz;
        #else
          vec2 swayP = vec2(0.0);
        #endif
        float swayK = max(0.0, transformed.y - 2.0) * 0.012;
        transformed.x += sin(uTime * 1.3 + swayP.x * 0.21 + transformed.y * 0.4) * swayK;
        transformed.z += cos(uTime * 1.1 + swayP.y * 0.17 + transformed.x * 0.4) * swayK;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 fadeWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fadeWP = instanceMatrix * fadeWP;
        #endif
        vFadeWP = (modelMatrix * fadeWP).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFadeWP;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float fadeD = distance(vFadeWP, cameraPosition);
        float fadeN = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
        if (fadeD < 1.5 + fadeN * 4.0) discard;`)
      // 멀리서 밉맵 때문에 잎이 성겨지지 않게 알파를 키운다
      .replace('#include <alphatest_fragment>', `vec2 lodX = dFdx(vMapUv * vec2(1024.0, 512.0)), lodY = dFdy(vMapUv * vec2(1024.0, 512.0));
        float lodL = max(0.0, 0.5 * log2(max(dot(lodX, lodX), dot(lodY, lodY))));
        diffuseColor.a *= 1.0 + lodL * 0.28;
        #include <alphatest_fragment>`)
      // 양면 판의 뒷면도 바깥쪽 법선으로 빛을 받게
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;');
  };
  return m;
}

function fadeOnly(m) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFadeWP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 fadeWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fadeWP = instanceMatrix * fadeWP;
        #endif
        vFadeWP = (modelMatrix * fadeWP).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFadeWP;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float fadeD = distance(vFadeWP, cameraPosition);
        float fadeN = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
        if (fadeD < 1.2 + fadeN * 2.5) discard;`);
  };
  return m;
}

// ---------------------------------------------------------------- 심기
// plan: [{ sp: 수종 이름, x, z, s: 배율, rot }]
export function buildTreeMeshes(plan, terrain, opts) {
  const time = { value: 0 };
  const { tex: atlas } = paintLeaves();
  const S = makeSpecies(opts.low);
  const SH = makeShrubs();
  const leafMat = foliageMaterial(atlas, opts, time);
  const woodMat = fadeOnly(new THREE.MeshLambertMaterial({ map: paintBark(), vertexColors: true }));
  const shrubMat = fadeOnly(new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true }));
  const group = new THREE.Group();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  const bySp = {};
  for (const t of plan) (bySp[t.sp] ||= []).push(t);
  const r = rng(9);
  for (const [name, list] of Object.entries(bySp)) {
    const sp = S[name], shrub = SH[name];
    const meshes = sp
      ? [new THREE.InstancedMesh(sp.crown, leafMat, list.length), new THREE.InstancedMesh(sp.woodGeo, woodMat, list.length)]
      : [new THREE.InstancedMesh(shrub, shrubMat, list.length)];
    list.forEach((t, i) => {
      q.setFromAxisAngle(up, t.rot ?? r() * Math.PI * 2);
      sc.set(t.s, t.s * (t.sy ?? (0.92 + r() * 0.16)), t.s);
      p.set(t.x, terrain.heightAt(t.x, t.z) - 0.15, t.z);
      m.compose(p, q, sc);
      // 나무마다 잎 색을 조금씩 다르게
      const k = 0.88 + r() * 0.22;
      col.setRGB(k * (0.96 + r() * 0.08), k, k * (0.92 + r() * 0.1));
      for (const mesh of meshes) { mesh.setMatrixAt(i, m); if (mesh.material !== woodMat) mesh.setColorAt(i, col); }
    });
    for (const mesh of meshes) {
      mesh.castShadow = opts.shadows && (mesh.material === leafMat || mesh.material === woodMat || (!sp && list[0].s > 0.8));
      mesh.receiveShadow = opts.shadows && mesh.material !== leafMat;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  }
  return { group, time, count: plan.length };
}

export const SPECIES_R = { zelkova: 4.2, ginkgo: 2.6, cherry: 3.6, oak: 3.4, pine: 2.4, meta: 2.6, conifer: 2.3, boxwood: 0.8, azalea: 1.1, juniper: 0.9 };
