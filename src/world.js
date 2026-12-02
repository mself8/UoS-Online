// 캠퍼스 세계 만들기: 지형, 바닥 그림, 건물, 나무, 물, 충돌 정보
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

// ------------------------------------------------------------ 작은 도구
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pointInPoly(x, z, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export function polyBounds(pts) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, z] of pts) { if (x < a) a = x; if (z < b) b = z; if (x > c) c = x; if (z > d) d = z; }
  return { minx: a, minz: b, maxx: c, maxz: d };
}

// 점에서 다각형 테두리까지 가장 가까운 점
export function closestOnPoly(x, z, pts) {
  let best = Infinity, bx = 0, bz = 0, nx = 0, nz = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const ax = pts[j][0], az = pts[j][1], ex = pts[i][0] - ax, ez = pts[i][1] - az;
    const L = ex * ex + ez * ez || 1e-9;
    let t = ((x - ax) * ex + (z - az) * ez) / L;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + ex * t, pz = az + ez * t;
    const d = (x - px) ** 2 + (z - pz) ** 2;
    if (d < best) { best = d; bx = px; bz = pz; nx = ez; nz = -ex; }
  }
  return { d: Math.sqrt(best), x: bx, z: bz, nx, nz };
}

function polyArea(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return a / 2;
}

// ------------------------------------------------------------ 지형
export class Terrain {
  constructor(t) {
    this.x0 = t.x0; this.z0 = t.z0; this.step = t.step; this.nx = t.nx; this.nz = t.nz;
    this.h = new Float32Array(t.nx * t.nz);
    t.h.forEach((row, j) => row.forEach((v, i) => { this.h[j * t.nx + i] = v / 10; }));
    this.w = (t.nx - 1) * t.step;
    this.d = (t.nz - 1) * t.step;
  }
  heightAt(x, z) {
    let fx = (x - this.x0) / this.step, fz = (z - this.z0) / this.step;
    fx = Math.min(Math.max(fx, 0), this.nx - 1.0001);
    fz = Math.min(Math.max(fz, 0), this.nz - 1.0001);
    const i = fx | 0, j = fz | 0, ax = fx - i, az = fz - j, n = this.nx, h = this.h;
    return h[j * n + i] * (1 - ax) * (1 - az) + h[j * n + i + 1] * ax * (1 - az)
      + h[(j + 1) * n + i] * (1 - ax) * az + h[(j + 1) * n + i + 1] * ax * az;
  }
  // 다각형 안쪽 지형을 level 아래로 낮춘다 (연못)
  carve(pts, level) {
    const b = polyBounds(pts);
    for (let j = 0; j < this.nz; j++) {
      const z = this.z0 + j * this.step;
      if (z < b.minz - this.step || z > b.maxz + this.step) continue;
      for (let i = 0; i < this.nx; i++) {
        const x = this.x0 + i * this.step;
        if (x < b.minx - this.step || x > b.maxx + this.step) continue;
        const inside = pointInPoly(x, z, pts);
        const near = inside || closestOnPoly(x, z, pts).d < this.step * 0.8;
        if (near) this.h[j * this.nx + i] = Math.min(this.h[j * this.nx + i], inside ? level - 1.2 : level - 0.2);
      }
    }
  }
  inBounds(x, z, m = 0) {
    return x > this.x0 + m && x < this.x0 + this.w - m && z > this.z0 + m && z < this.z0 + this.d - m;
  }
}

// ------------------------------------------------------------ 공간 격자 (충돌, 근처 찾기)
export class Grid {
  constructor(cell = 24) { this.cell = cell; this.map = new Map(); }
  key(i, j) { return i * 100003 + j; }
  add(item, b) {
    const c = this.cell;
    for (let i = Math.floor(b.minx / c); i <= Math.floor(b.maxx / c); i++)
      for (let j = Math.floor(b.minz / c); j <= Math.floor(b.maxz / c); j++) {
        const k = this.key(i, j);
        if (!this.map.has(k)) this.map.set(k, []);
        this.map.get(k).push(item);
      }
  }
  query(x, z, r = 0) {
    const c = this.cell, out = new Set();
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++)
      for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
        const a = this.map.get(this.key(i, j));
        if (a) for (const it of a) out.add(it);
      }
    return out;
  }
}

// ------------------------------------------------------------ 색, 무늬
const ROAD_W = {
  secondary: 15, secondary_link: 8, tertiary: 10, residential: 6.5, unclassified: 6, service: 4.6,
  pedestrian: 5, living_street: 5, footway: 2.6, path: 1.8, steps: 3.2, cycleway: 2.2, track: 3,
};

function noiseCanvas(size, seed, amp = 40) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const r = rng(seed);
  for (let i = 0; i < size * size; i++) {
    const v = 128 + (r() - 0.5) * amp * 2;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// 바닥 그림: 땅, 잔디, 숲, 운동장, 길을 한 장의 큰 텍스처에 그린다
function paintGround(data, terrain, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const sx = size / terrain.w, sz = size / terrain.d;
  const X = (x) => (x - terrain.x0) * sx, Z = (z) => (z - terrain.z0) * sz;
  const path = (pts, close) => {
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    if (close) g.closePath();
  };
  const fill = (pts, color) => { path(pts, true); g.fillStyle = color; g.fill(); };

  // 동네 바닥
  g.fillStyle = '#8d877b';
  g.fillRect(0, 0, size, size);
  // 캠퍼스는 잔디
  fill(data.campus, '#6e8f4e');

  const order = {
    'landuse=forest': 1, 'natural=wood': 1, 'natural=scrub': 1, 'leisure=park': 2, 'leisure=garden': 3,
    'landuse=grass': 3, 'landuse=meadow': 3, 'landuse=flowerbed': 4, 'leisure=playground': 5,
    'leisure=sports_centre': 5, 'amenity=parking': 6, 'leisure=pitch': 7, 'leisure=track': 8, 'natural=water': 9,
  };
  const areas = data.areas.filter((a) => order[a.t]).sort((a, b) => order[a.t] - order[b.t]);
  for (const a of areas) {
    switch (a.t) {
      case 'landuse=forest': case 'natural=wood': case 'natural=scrub': fill(a.pts, '#4c6a37'); break;
      case 'leisure=park': fill(a.pts, a.campus ? '#6f9550' : '#6a8a4c'); break;
      case 'leisure=garden': case 'landuse=grass': case 'landuse=meadow': fill(a.pts, '#77a056'); break;
      case 'landuse=flowerbed': {
        fill(a.pts, '#6f9a4f');
        const r = rng(a.pts.length * 977), b = polyBounds(a.pts);
        const cols = ['#e9a3c0', '#f4d35e', '#ffffff', '#e85d75'];
        for (let i = 0; i < 160; i++) {
          const x = b.minx + r() * (b.maxx - b.minx), z = b.minz + r() * (b.maxz - b.minz);
          if (!pointInPoly(x, z, a.pts)) continue;
          g.fillStyle = cols[i % 4];
          g.fillRect(X(x), Z(z), 2, 2);
        }
        break;
      }
      case 'leisure=playground': fill(a.pts, '#c7a26b'); break;
      case 'leisure=sports_centre': fill(a.pts, '#b9b2a3'); break;
      case 'amenity=parking': {
        fill(a.pts, '#5f5f60');
        break;
      }
      case 'leisure=pitch': {
        const nm = a.name || '';
        const color = nm.includes('농구') || nm.includes('테니스') ? '#3d7a6c' : nm === '운동장' && a.campus ? '#5f9a46' : '#5c9446';
        fill(a.pts, color);
        path(a.pts, true); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = Math.max(1, 0.25 * sx); g.stroke();
        break;
      }
      case 'leisure=track': fill(a.pts, '#b4513c'); break;
      case 'natural=water': fill(a.pts, '#2f5a72'); break;
    }
  }

  // 건물 둘레 포장 (건물 앞 보도)
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const b of data.buildings) {
    path(b.pts, true);
    g.fillStyle = b.campus ? '#b7ad9c' : '#9d978b';
    g.fill();
    g.strokeStyle = b.campus ? '#b9ae9c' : '#9b9488';
    g.lineWidth = (b.campus ? 7 : 3) * sx;
    g.stroke();
  }

  // 길: 보행로 먼저, 차도 나중
  const pedestrianAreas = data.roads.filter((r) => r.area && r.pts.length > 3);
  for (const r of pedestrianAreas) fill(r.pts, '#c2b49c');
  const rank = { footway: 0, path: 0, steps: 1, cycleway: 0, pedestrian: 1, track: 0, service: 2, living_street: 2, unclassified: 3, residential: 3, tertiary: 4, secondary_link: 4, secondary: 5 };
  const roads = data.roads.filter((r) => !r.area && rank[r.t] !== undefined).sort((a, b) => rank[a.t] - rank[b.t]);
  for (const r of roads) {
    const w = (ROAD_W[r.t] || 4) * sx;
    path(r.pts, false);
    if (r.t === 'footway' || r.t === 'pedestrian' || r.t === 'cycleway') {
      g.strokeStyle = '#c9b89a'; g.lineWidth = w; g.stroke();
    } else if (r.t === 'path' || r.t === 'track') {
      g.strokeStyle = '#a58e6a'; g.lineWidth = w; g.stroke();
    } else if (r.t === 'steps') {
      g.strokeStyle = '#d6cbb8'; g.lineWidth = w; g.stroke();
      g.setLineDash([0.35 * sx, 0.3 * sx]); g.strokeStyle = '#8e8574'; g.lineWidth = w; g.stroke(); g.setLineDash([]);
    } else {
      g.strokeStyle = '#a7a196'; g.lineWidth = w + 1.6 * sx; g.stroke(); // 연석
      path(r.pts, false); g.strokeStyle = '#4b4c4f'; g.lineWidth = w; g.stroke();
      if (r.t === 'secondary') {
        path(r.pts, false); g.strokeStyle = '#e0b43c'; g.lineWidth = 0.3 * sx; g.stroke();
      }
    }
  }

  // 결 (자글자글한 질감)
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.35;
  g.fillStyle = g.createPattern(noiseCanvas(256, 7, 50), 'repeat');
  g.fillRect(0, 0, size, size);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  return c;
}

// ------------------------------------------------------------ 외벽 텍스처
// 한 장 = 가로 4칸(bay) x 세로 4층. 밤에 켜지는 창은 emissive 그림에 따로 그린다.
function makeFacade(o, seed) {
  const W = 256, H = 256, bw = W / 4, fh = H / 4;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const e = document.createElement('canvas'); e.width = W; e.height = H;
  const g = c.getContext('2d'), ge = e.getContext('2d');
  const r = rng(seed);
  g.fillStyle = o.wall; g.fillRect(0, 0, W, H);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  if (o.brick) { // 벽돌 줄눈
    g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 1;
    for (let y = 0; y < H; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (let y = 0; y < H; y += 6) for (let x = (y / 6) % 2 ? 0 : 7; x < W; x += 14) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 6); g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .06})`; g.fillRect(r() * W, r() * H, 7, 3); }
  }
  for (let fy = 0; fy < 4; fy++) {
    if (o.band) { g.fillStyle = o.band; g.fillRect(0, fy * fh + fh - 6, W, 6); }
    for (let bx = 0; bx < 4; bx++) {
      const x0 = bx * bw, y0 = fy * fh;
      const ww = bw * o.winW, wh = fh * o.winH;
      const wx = x0 + (bw - ww) / 2, wy = y0 + (fh - wh) * 0.42;
      g.fillStyle = o.frame; g.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      const grd = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
      grd.addColorStop(0, o.glass[0]); grd.addColorStop(1, o.glass[1]);
      g.fillStyle = grd; g.fillRect(wx, wy, ww, wh);
      if (o.mullion) { g.fillStyle = o.frame; g.fillRect(wx + ww / 2 - 1, wy, 2, wh); }
      if (r() < 0.45) {
        ge.fillStyle = r() < 0.75 ? '#ffd9a0' : '#cfe6ff';
        ge.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,240,210,.10)'; g.fillRect(wx, wy, ww, wh);
      }
    }
  }
  const mk = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const map = mk(c); map.colorSpace = THREE.SRGBColorSpace;
  const em = mk(e); em.colorSpace = THREE.SRGBColorSpace;
  return { map, em };
}

const STYLES = {
  brick: { wall: '#9a4b3a', brick: true, frame: '#e9e2d6', glass: ['#2c4a63', '#6f8ea6'], winW: .5, winH: .55, band: '#d8cdbb', mullion: true, floor: 3.8 },
  modern: { wall: '#d9d6cf', frame: '#4a525c', glass: ['#3b5e7d', '#9dbad1'], winW: .86, winH: .64, band: '#b9b5ad', mullion: true, floor: 3.8 },
  stone: { wall: '#c9b796', frame: '#6a5b48', glass: ['#334c62', '#7d98ad'], winW: .58, winH: .55, band: '#b09e7e', floor: 3.8 },
  villa: { wall: '#d8cdb8', frame: '#8a8a88', glass: ['#3a4a58', '#7d8b96'], winW: .42, winH: .48, floor: 3.0 },
  villaB: { wall: '#a96a52', brick: true, frame: '#d9d4c8', glass: ['#34434f', '#76858f'], winW: .4, winH: .48, floor: 3.0 },
  apt: { wall: '#ece9e2', frame: '#b5b2aa', glass: ['#40566a', '#8ea3b4'], winW: .7, winH: .5, band: '#d7d3ca', floor: 3.0 },
  comm: { wall: '#b8bcc0', frame: '#5d646b', glass: ['#30475c', '#88a5bb'], winW: .8, winH: .6, mullion: true, floor: 3.2 },
};

// 건물별 외관(style)과 지붕(roof)은 data/building_overrides.json 에서 정한다.
function styleOf(b) {
  if (b.style) return b.style;
  if (b.campus) return 'brick';
  if (b.kind === 'apartments' && b.h > 18) return 'apt';
  if (['commercial', 'civic', 'school', 'church', 'retail', 'office', 'public'].includes(b.kind) || b.area > 900) return 'comm';
  return (b.id % 3 === 0) ? 'villaB' : 'villa';
}

// ------------------------------------------------------------ 건물
function buildBuildings(data, terrain, opts) {
  const parts = {}; // style -> arrays
  const roof = { pos: [], nor: [], col: [] };
  const colliders = [], labels = [], domes = [];
  const tint = new THREE.Color();
  const push = (style) => (parts[style] ||= { pos: [], nor: [], uv: [], col: [] });

  for (const b of data.buildings) {
    let pts = b.pts;
    if (polyArea(pts) < 0) pts = pts.slice().reverse();
    const style = styleOf(b);
    const S = STYLES[style] || STYLES.modern;
    const floorH = S.floor || 3.6;
    const bottom = b.y0 - 2;
    const top = Math.max(b.y0 + b.h, b.y1 + floorH);
    const r = rng(b.id);
    const P = push(style);
    const lum = 0.86 + r() * 0.22;
    tint.setRGB(lum, lum * (0.97 + r() * 0.05), lum * (0.95 + r() * 0.08));
    const uOff = Math.floor(r() * 8);
    let perim = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.01) continue;
      const u0 = (perim / 3.4 + uOff) / 4, u1 = ((perim + len) / 3.4 + uOff) / 4;
      perim += len;
      const vb = (bottom - b.y0) / floorH / 4, vt = (top - b.y0) / floorH / 4;
      const nx = (z1 - z0) / len, nz = -(x1 - x0) / len; // 바깥쪽
      // (p0, q1, q0), (p0, p1, q1)
      P.pos.push(x0, bottom, z0, x1, top, z1, x1, bottom, z1, x0, bottom, z0, x0, top, z0, x1, top, z1);
      P.uv.push(u0, vb, u1, vt, u1, vb, u0, vb, u0, vt, u1, vt);
      for (let k = 0; k < 6; k++) { P.nor.push(nx, 0, nz); P.col.push(tint.r, tint.g, tint.b); }
    }
    // 돔 지붕 (대강당)
    if (b.roof === 'dome') domes.push({ pts, top, r });
    // 지붕
    try {
      const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
      const tris = THREE.ShapeUtils.triangulateShape(contour, []);
      const rc = (style === 'apt' || style === 'villa' || style === 'villaB') ? [0.55, 0.58, 0.55] : b.campus ? [0.5, 0.52, 0.5] : [0.48, 0.47, 0.45];
      const rl = 0.85 + r() * 0.3;
      for (const t of tris) {
        const a = pts[t[0]], bb = pts[t[1]], cc = pts[t[2]];
        const cross = (bb[0] - a[0]) * (cc[1] - a[1]) - (bb[1] - a[1]) * (cc[0] - a[0]);
        const order = cross < 0 ? [a, bb, cc] : [a, cc, bb]; // 위를 보게
        for (const p of order) { roof.pos.push(p[0], top, p[1]); roof.nor.push(0, 1, 0); roof.col.push(rc[0] * rl, rc[1] * rl, rc[2] * rl); }
      }
    } catch (e) { /* 꼬인 다각형은 지붕 생략 */ }

    const bounds = polyBounds(pts);
    colliders.push({ pts, ...bounds, top, name: b.name, campus: b.campus, id: b.id });
    if (b.name && b.campus && b.area > 120) labels.push({ name: b.name, x: b.c[0], y: top + 3, z: b.c[1], kind: 'bld', area: b.area });
  }

  const group = new THREE.Group();
  const facades = {};
  let seed = 11;
  for (const [style, P] of Object.entries(parts)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(P.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(P.col, 3));
    let mat;
    if (style === 'glass') {
      mat = new THREE.MeshStandardMaterial({ color: '#cfe8e4', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
    } else {
      const f = makeFacade(STYLES[style], seed++);
      facades[style] = f;
      mat = new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: style === 'modern' || style === 'comm' ? 0.6 : 0.85, metalness: 0.02 });
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = opts.shadows && style !== 'glass';
    mesh.receiveShadow = opts.shadows;
    mesh.userData.facade = style !== 'glass';
    group.add(mesh);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(roof.pos, 3));
  rg.setAttribute('normal', new THREE.Float32BufferAttribute(roof.nor, 3));
  rg.setAttribute('color', new THREE.Float32BufferAttribute(roof.col, 3));
  const roofMesh = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  roofMesh.receiveShadow = opts.shadows;
  roofMesh.castShadow = opts.shadows;
  group.add(roofMesh);
  const domeMat = new THREE.MeshStandardMaterial({ color: '#6f9c86', roughness: 0.55, metalness: 0.15 });
  for (const d of domes) {
    const bb = polyBounds(d.pts);
    const rx = (bb.maxx - bb.minx) / 2, rz = (bb.maxz - bb.minz) / 2;
    const g = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(rx * 0.97, Math.min(rx, rz) * 0.42, rz * 0.97);
    const m = new THREE.Mesh(g, domeMat);
    m.position.set((bb.minx + bb.maxx) / 2, d.top - 0.2, (bb.minz + bb.maxz) / 2);
    m.castShadow = opts.shadows; m.receiveShadow = opts.shadows;
    group.add(m);
    for (const c of colliders) if (c.pts === d.pts) c.top += Math.min(rx, rz) * 0.42;
  }
  // 여러 조각으로 된 건물(기숙사 등)은 가장 큰 조각에만 이름표
  const byName = new Map();
  for (const l of labels) if (!byName.has(l.name) || byName.get(l.name).area < l.area) byName.set(l.name, l);
  return { group, colliders, labels: [...byName.values()] };
}

// ------------------------------------------------------------ 나무
function buildTrees(data, terrain, isBlocked, opts) {
  const r = rng(2026);
  const spots = [];
  for (const [x, z] of data.trees) spots.push([x, z, 1.1 + r() * 0.3]);
  const dens = { 'landuse=forest': 55, 'natural=wood': 55, 'leisure=park': 140, 'leisure=garden': 110 };
  for (const a of data.areas) {
    const per = dens[a.t];
    if (!per) continue;
    const b = polyBounds(a.pts);
    const n = Math.min(Math.abs(polyArea(a.pts)) / per, 1400);
    for (let k = 0; k < n * 1.6 && k < 3000; k++) {
      const x = b.minx + r() * (b.maxx - b.minx), z = b.minz + r() * (b.maxz - b.minz);
      if (!pointInPoly(x, z, a.pts) || isBlocked(x, z, 2.5)) continue;
      spots.push([x, z, 0.8 + r() * 0.7]);
    }
  }
  // 캠퍼스 안 길가 가로수
  for (const rd of data.roads) {
    if (!['service', 'pedestrian', 'footway'].includes(rd.t)) continue;
    for (let i = 1; i < rd.pts.length; i++) {
      const [x0, z0] = rd.pts[i - 1], [x1, z1] = rd.pts[i];
      const L = Math.hypot(x1 - x0, z1 - z0);
      const nx = -(z1 - z0) / (L || 1), nz = (x1 - x0) / (L || 1);
      const off = (ROAD_W[rd.t] || 3) / 2 + 2.2;
      for (let s = 6; s < L; s += 13) {
        const t = s / L, cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
        for (const side of [-1, 1]) {
          const x = cx + nx * off * side, z = cz + nz * off * side;
          if (!pointInPoly(x, z, data.campus) || isBlocked(x, z, 3) || r() < 0.35) continue;
          spots.push([x, z, 0.9 + r() * 0.35]);
        }
      }
    }
  }
  const max = opts.low ? 1600 : 4200;
  if (spots.length > max) {
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    spots.length = max;
  }

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.6, 6); trunkGeo.translate(0, 1.3, 0);
  const leafGeo = mergeGeometries([
    new THREE.IcosahedronGeometry(1.9, 1).translate(0, 3.6, 0),
    new THREE.IcosahedronGeometry(1.3, 0).translate(0.7, 4.7, 0.3),
  ]);
  const pineGeo = mergeGeometries([
    new THREE.ConeGeometry(1.7, 3.2, 7).translate(0, 3.4, 0),
    new THREE.ConeGeometry(1.25, 2.6, 7).translate(0, 5.0, 0),
  ]);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5b4331', roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true });
  fadeNearCamera(trunkMat); fadeNearCamera(leafMat);
  const broad = spots.filter((_, i) => i % 10 < 7), pine = spots.filter((_, i) => i % 10 >= 7);
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, broad.length);
  const pines = new THREE.InstancedMesh(pineGeo, leafMat, pine.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  const place = (mesh, list, offset, colorFn) => {
    list.forEach(([x, z, sc], i) => {
      q.setFromAxisAngle(up, r() * Math.PI * 2);
      s.set(sc, sc * (0.9 + r() * 0.25), sc);
      p.set(x, terrain.heightAt(x, z) - 0.1, z);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      if (offset !== null) trunks.setMatrixAt(i + offset, m);
      if (colorFn) { colorFn(col, x, z); mesh.setColorAt(i, col); }
    });
  };
  const blossom = (x, z) => pointInPoly(x, z, data.campus) && r() < 0.12;
  place(leaves, broad, 0, (c, x, z) => blossom(x, z) ? c.setHSL(0.94, 0.55, 0.78) : c.setHSL(0.24 + r() * 0.08, 0.45 + r() * 0.2, 0.26 + r() * 0.1));
  place(pines, pine, broad.length, (c) => c.setHSL(0.3 + r() * 0.05, 0.35, 0.2 + r() * 0.06));
  for (const im of [trunks, leaves, pines]) { im.castShadow = opts.shadows; im.receiveShadow = false; im.instanceMatrix.needsUpdate = true; }
  const g = new THREE.Group(); g.add(trunks, leaves, pines);
  return { group: g, count: spots.length, spots };
}

// 카메라 바로 앞의 나무가 화면을 가리지 않게, 가까우면 점점이 뚫어 보이게 한다
function fadeNearCamera(mat) {
  mat.onBeforeCompile = (sh) => {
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
        if (fadeD < 1.5 + fadeN * 4.0) discard;`);
  };
}

// ------------------------------------------------------------ 하늘
export function makeSky() {
  const geo = new THREE.SphereGeometry(1800, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color('#4f8fd6') }, horizon: { value: new THREE.Color('#cfe3f5') },
      bottom: { value: new THREE.Color('#9fb0bf') }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
      sunColor: { value: new THREE.Color('#fff2cc') }, stars: { value: 0 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor; uniform float stars; varying vec3 vDir;
      float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ float y = vDir.y; vec3 c = y > 0.0 ? mix(horizon, top, pow(clamp(y,0.0,1.0),0.55)) : mix(horizon, bottom, clamp(-y*4.0,0.0,1.0));
        float s = max(dot(vDir, sunDir), 0.0); c += sunColor * (pow(s, 600.0)*2.0 + pow(s, 12.0)*0.25);
        if (stars > 0.0 && y > 0.05) { vec3 q = floor(vDir*420.0); float h = hash(q); c += vec3(step(0.9975, h)) * stars * smoothstep(0.05,0.3,y); }
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = -1;
  m.frustumCulled = false;
  return m;
}

// ------------------------------------------------------------ 전체 조립
export async function buildWorld(data, opts, progress) {
  const terrain = new Terrain(data.terrain);
  const scene = new THREE.Group();

  // 물(하늘못 등): 지형을 파고 수면을 놓는다
  const waters = [];
  for (const a of data.areas) {
    if (a.t !== 'natural=water') continue;
    const level = Math.min(...a.pts.map(([x, z]) => terrain.heightAt(x, z))) - 0.35;
    terrain.carve(a.pts, level);
    waters.push({ ...a, level });
  }
  progress(0.35, '지형을 다지는 중…');
  await tick();

  // 지형 메시
  const { nx, nz, step, x0, z0 } = terrain;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    pos[k * 3] = x0 + i * step; pos[k * 3 + 1] = terrain.h[k]; pos[k * 3 + 2] = z0 + j * step;
    uv[k * 2] = i / (nx - 1); uv[k * 2 + 1] = 1 - j / (nz - 1);
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let t = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d;
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  tg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  tg.setIndex(new THREE.BufferAttribute(idx, 1));
  tg.computeVertexNormals();

  const groundCanvas = paintGround(data, terrain, opts.groundSize);
  const groundTex = new THREE.CanvasTexture(groundCanvas);
  groundTex.colorSpace = THREE.SRGBColorSpace;
  groundTex.anisotropy = opts.anisotropy;
  const detail = new THREE.CanvasTexture(noiseCanvas(128, 3, 70));
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
  const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96, metalness: 0 });
  groundMat.onBeforeCompile = (sh) => {
    sh.uniforms.detailMap = { value: detail };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDetailUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvDetailUv = position.xz * 0.35;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D detailMap; varying vec2 vDetailUv;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat dn = texture2D(detailMap, vDetailUv).r * 0.6 + texture2D(detailMap, vDetailUv * 0.23).r * 0.4;\ndiffuseColor.rgb *= 0.78 + dn * 0.44;');
  };
  const ground = new THREE.Mesh(tg, groundMat);
  ground.receiveShadow = opts.shadows;
  scene.add(ground);
  progress(0.55, '건물을 세우는 중…');
  await tick();

  const B = buildBuildings(data, terrain, opts);
  scene.add(B.group);
  const grid = new Grid(24);
  for (const c of B.colliders) grid.add(c, c);
  for (const w of waters) {
    const b = polyBounds(w.pts);
    const c = { pts: w.pts, ...b, top: w.level + 0.5, name: w.name, water: true };
    B.colliders.push(c); grid.add(c, b);
  }
  const isBlocked = (x, z, pad = 0) => {
    for (const c of grid.query(x, z, pad)) {
      if (x < c.minx - pad || x > c.maxx + pad || z < c.minz - pad || z > c.maxz + pad) continue;
      if (pointInPoly(x, z, c.pts)) return c;
      if (pad > 0 && closestOnPoly(x, z, c.pts).d < pad) return c;
    }
    return null;
  };
  progress(0.75, '나무를 심는 중…');
  await tick();

  const T = buildTrees(data, terrain, isBlocked, opts);
  scene.add(T.group);

  // 수면
  const waterMat = new THREE.MeshStandardMaterial({ color: '#3f7ea3', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.88 });
  for (const w of waters) {
    const shape = new THREE.Shape(w.pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, waterMat);
    m.position.y = w.level;
    m.receiveShadow = opts.shadows;
    scene.add(m);
  }
  progress(0.9, '마무리하는 중…');

  // 장소 이름 (면)
  const areaLabels = [];
  for (const a of data.areas) {
    if (!a.name || !(a.campus || a.t === 'leisure=park')) continue;
    if (areaLabels.some((l) => l.name === a.name)) continue;
    areaLabels.push({ name: a.name, x: a.c[0], y: terrain.heightAt(a.c[0], a.c[1]) + 4, z: a.c[1], kind: 'area' });
  }

  return {
    scene, terrain, grid, colliders: B.colliders, isBlocked, waters,
    labels: [...B.labels, ...areaLabels], groundCanvas, treeCount: T.count,
    facadeMeshes: B.group.children.filter((m) => m.userData.facade),
  };
}

function tick() { return new Promise((r) => setTimeout(r, 0)); }
