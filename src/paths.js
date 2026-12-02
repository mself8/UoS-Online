// 길 바닥을 지형 위에 얇은 띠로 깐다. 바닥 그림만으로는 가장자리가 흐려서, 보도와 차도는 따로 모양을 만든다.
// 캠퍼스 보도: 붉은 벽돌 블록(헤링본)에 화강석 테두리. 동네 보도: 회색 블록. 광장 길과 계단: 화강석 판석.
// 차도: 아스팔트. 큰길과 캠퍼스 차도에는 높이 13cm 화강석 경계석을 두고 길이 만나는 곳은 끊는다.
// 차선(노란 중앙선, 흰 차선)과 횡단보도는 아스팔트 위에 한 겹 더 얹는다.
import * as THREE from 'three';
import { ROAD_W } from './landscape.js';

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// 지형 메시와 똑같이 삼각형으로 높이를 구한다 (격자 칸을 b-c 대각선으로 나눈 메시)
export function meshHeight(terrain) {
  const { x0, z0, step, nx, nz, h } = terrain;
  return (x, z) => {
    let fx = (x - x0) / step, fz = (z - z0) / step;
    fx = Math.min(Math.max(fx, 0), nx - 1.0001); fz = Math.min(Math.max(fz, 0), nz - 1.0001);
    const i = fx | 0, j = fz | 0, ax = fx - i, az = fz - j;
    const a = h[j * nx + i], b = h[j * nx + i + 1], c = h[(j + 1) * nx + i], d = h[(j + 1) * nx + i + 1];
    return ax + az <= 1 ? a + (b - a) * ax + (c - a) * az : d + (c - d) * (1 - ax) + (b - d) * (1 - az);
  };
}

// 바닥 무늬 (1.2m 한 장, 240px): 빨강 = 벽돌 블록 헤링본(20x10cm), 초록 = 화강석 판석(60x30cm), 파랑 = 아스팔트 알갱이
export function paverPattern() {
  const N = 240, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), r = rng(31);
  const img = g.createImageData(N, N), d = img.data;
  const U = 20, CN = N / U; // 벽돌 반 장 = 10cm = 20px, 한 장에 12칸
  const bVal = new Float32Array(CN * CN), sVal = new Float32Array(2 * 4);
  for (let i = 0; i < bVal.length; i++) bVal[i] = 0.4 + r() * 0.2;
  for (let i = 0; i < sVal.length; i++) sVal[i] = 0.45 + r() * 0.1;
  const mod = (a, n) => ((a % n) + n) % n;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    // 헤링본: 칸 (i, j) 에서 k = (i - j) mod 4. 0,1 = 가로 벽돌 왼쪽, 오른쪽 / 3,2 = 세로 벽돌 아래, 위
    const i = Math.floor(x / U), j = Math.floor(y / U), u = x % U, v = y % U, k = mod(i - j, 4);
    let si = i, sj = j, joint = false;
    if (k === 0) { joint = u < 2 || v < 2; }
    else if (k === 1) { si = i - 1; joint = v < 2; }
    else if (k === 3) { joint = u < 2 || v < 2; }
    else { sj = j - 1; joint = u < 2; }
    const R = joint ? 0.14 : bVal[mod(sj, CN) * CN + mod(si, CN)] + (r() - 0.5) * 0.05;
    // 판석: 줄마다 반 장씩 어긋남
    const srow = Math.floor(y / 60), sx2 = (x + (srow % 2) * 60) % N, scol = Math.floor(sx2 / 120);
    const js = (y % 60 < 1.5) || (sx2 % 120 < 1.5);
    const G = js ? 0.27 : sVal[(srow % 4) * 2 + (scol % 2)] + (r() - 0.5) * 0.09;
    const B = 0.44 + (r() - 0.5) * 0.22 + (r() < 0.03 ? 0.2 : 0);
    const o = (y * N + x) * 4;
    d[o] = R * 255; d[o + 1] = G * 255; d[o + 2] = B * 255; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// 무늬를 고르는 셰이더 조각: pat = (벽돌, 판석, 아스팔트) 비율, 나머지는 민무늬
export const PATTERN_GLSL = `
  vec3 pvT = texture2D(paverMap, vWorldXZ / 1.2).rgb;
  float patF = pat.x * mix(1.0, pvT.r / 0.5, 0.6) + pat.y * mix(1.0, pvT.g / 0.5, 0.6) + pat.z * mix(1.0, pvT.b / 0.44, 0.5) + (1.0 - pat.x - pat.y - pat.z);
  float dnT = texture2D(detailMap, vWorldXZ * 0.35).r * 0.6 + texture2D(detailMap, vWorldXZ * 0.08).r * 0.4;
  diffuseColor.rgb *= patF * (0.92 + dnT * 0.16);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.95), uSnow * (0.45 - pat.z * 0.3) * smoothstep(0.35, 0.75, dnT));`;

// 길 격자 (0.5m): 경계석을 끊을 자리
export class Raster {
  constructor(terrain, res = 0.5) {
    this.x0 = terrain.x0; this.z0 = terrain.z0; this.res = res;
    this.w = Math.ceil(terrain.w / res); this.d = Math.ceil(terrain.d / res);
    this.a = new Uint8Array(this.w * this.d);
  }
  line(pts, r) {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = Math.hypot(x1 - x0, z1 - z0) || 1;
      for (let s = 0; s <= L; s += this.res) this.disc(x0 + (x1 - x0) * s / L, z0 + (z1 - z0) * s / L, r);
    }
  }
  disc(x, z, r) {
    const R = r / this.res, cx = (x - this.x0) / this.res, cz = (z - this.z0) / this.res;
    for (let j = Math.floor(cz - R); j <= cz + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) {
      if (i < 0 || j < 0 || i >= this.w || j >= this.d) continue;
      if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cz) ** 2 <= R * R) this.a[j * this.w + i] = 1;
    }
  }
  poly(pts) {
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    for (const [x, z] of pts) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z); }
    for (let z = minz; z <= maxz; z += this.res) for (let x = minx; x <= maxx; x += this.res) if (pointInPoly(x, z, pts)) this.disc(x, z, this.res * 0.7);
  }
  on(x, z) {
    const i = Math.floor((x - this.x0) / this.res), j = Math.floor((z - this.z0) / this.res);
    if (i < 0 || j < 0 || i >= this.w || j >= this.d) return false;
    return this.a[j * this.w + i] === 1;
  }
}

// 꺾은선을 촘촘히 다시 나눈다: 각 점의 위치, 진행 방향, 옆 방향(모서리에서는 폭을 늘려 띠가 접히지 않게)
function resample(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-3) continue;
    const n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) out.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n, seg: i });
  }
  const last = pts[pts.length - 1];
  out.push({ x: last[0], z: last[1], seg: pts.length - 2 });
  const dir = (i) => { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / L, (bz - az) / L]; };
  let s = 0;
  for (let k = 0; k < out.length; k++) {
    const p = out[k];
    if (k) s += Math.hypot(p.x - out[k - 1].x, p.z - out[k - 1].z);
    p.s = s;
    let [dx, dz] = dir(Math.max(0, Math.min(pts.length - 2, p.seg)));
    let m = 1;
    // 원래 꼭짓점이면 앞뒤 방향의 평균
    const atVertex = p.seg > 0 && Math.abs(p.x - pts[p.seg][0]) < 1e-6 && Math.abs(p.z - pts[p.seg][1]) < 1e-6;
    if (atVertex) {
      const [px, pz] = dir(p.seg - 1);
      const ax = px + dx, az = pz + dz, L = Math.hypot(ax, az);
      if (L > 0.2) { const cos = (ax * dx + az * dz) / L; dx = ax / L; dz = az / L; m = Math.min(2, 1 / Math.max(0.5, cos)); }
    }
    p.dx = dx; p.dz = dz; p.nx = -dz * m; p.nz = dx * m;
  }
  return out;
}

class Builder {
  constructor(H, terrain) {
    this.H = H; this.pos = []; this.nor = []; this.col = []; this.pat = []; this.e = 2.0;
    // 지형 밖으로 나간 길은 깔지 않는다 (허공에 뜬다)
    const m = 1;
    this.inB = (x, z) => x > terrain.x0 + m && x < terrain.x0 + terrain.w - m && z > terrain.z0 + m && z < terrain.z0 + terrain.d - m;
  }
  normalAt(x, z) {
    const H = this.H, e = this.e;
    const n = new THREE.Vector3(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e));
    return n.normalize();
  }
  vert(x, y, z, n, c, p) {
    this.pos.push(x, y, z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.pat.push(p[0], p[1], p[2]);
  }
  // 띠: samples 를 따라 옆 방향 o0~o1 사이를 덮는다. 폭이 넓으면 가로로도 나눠 지형 굴곡을 따른다
  strip(S, o0, o1, lift, color, pat, keep) {
    const n = Math.max(1, Math.ceil(Math.abs(o1 - o0) / 2.5));
    for (let k = 0; k < S.length - 1; k++) {
      const a = S[k], b = S[k + 1];
      if (keep && !keep(a, b)) continue;
      for (let c = 0; c < n; c++) {
        const t0 = o0 + (o1 - o0) * c / n, t1 = o0 + (o1 - o0) * (c + 1) / n;
        const P = [[a, t0], [b, t0], [b, t1], [a, t1]].map(([p, t]) => { const x = p.x + p.nx * t, z = p.z + p.nz * t; return [x, this.H(x, z) + lift, z]; });
        this.quad(P, color, pat);
      }
    }
  }
  quad(P, color, pat, normal) {
    if (!P.every((p) => this.inB(p[0], p[2]))) return;
    // 윗면이 위를 보게 감는다
    const ux = P[1][0] - P[0][0], uz = P[1][2] - P[0][2], vx = P[3][0] - P[0][0], vz = P[3][2] - P[0][2];
    const up = uz * vx - ux * vz > 0;
    const order = up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of order) { const p = P[i]; this.vert(p[0], p[1], p[2], normal || this.normalAt(p[0], p[2]), color, pat); }
  }
  // 세운 면 (경계석 옆면, 계단 챌판): 양면. 법선은 모양에서 구한다
  wall(A, B, y0a, y1a, y0b, y1b, color) {
    if (!this.inB(A[0], A[1]) || !this.inB(B[0], B[1])) return;
    const ex = B[0] - A[0], ez = B[1] - A[1], L = Math.hypot(ex, ez) || 1;
    const n = new THREE.Vector3(-ez / L, 0, ex / L), m = n.clone().negate();
    const P = [[A[0], y0a, A[1]], [B[0], y0b, B[1]], [B[0], y1b, B[1]], [A[0], y1a, A[1]]];
    for (const i of [0, 1, 2, 0, 2, 3]) this.vert(P[i][0], P[i][1], P[i][2], n, color, [0, 0, 0]);
    for (const i of [0, 2, 1, 0, 3, 2]) this.vert(P[i][0], P[i][1], P[i][2], m, color, [0, 0, 0]);
  }
  tri(P, color, pat) {
    if (!P.every((p) => this.inB(p[0], p[2]))) return;
    const ux = P[1][0] - P[0][0], uz = P[1][2] - P[0][2], vx = P[2][0] - P[0][0], vz = P[2][2] - P[0][2];
    const order = uz * vx - ux * vz > 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of order) { const p = P[i]; this.vert(p[0], p[1], p[2], this.normalAt(p[0], p[2]), color, pat); }
  }
  // 면(광장, 앞마당): 2.5m 칸으로 잘라 지형을 따라 깐다
  polygon(pts, lift, color, pat, cell = 2.5) {
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    for (const [x, z] of pts) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z); }
    const clip = (poly, axis, v, keepLess) => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const ia = keepLess ? a[axis] <= v : a[axis] >= v, ib = keepLess ? b[axis] <= v : b[axis] >= v;
        if (ia) out.push(a);
        if (ia !== ib) { const t = (v - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
      return out;
    };
    const Y = (x, z) => this.H(x, z) + lift;
    for (let x = Math.floor(minx / cell) * cell; x < maxx; x += cell) for (let z = Math.floor(minz / cell) * cell; z < maxz; z += cell) {
      let q = clip(pts, 0, x, false); if (q.length < 3) continue;
      q = clip(q, 0, x + cell, true); if (q.length < 3) continue;
      q = clip(q, 1, z, false); if (q.length < 3) continue;
      q = clip(q, 1, z + cell, true); if (q.length < 3) continue;
      let tris;
      try { tris = THREE.ShapeUtils.triangulateShape(q.map(([a, b]) => new THREE.Vector2(a, b)), []); } catch (e) { continue; }
      for (const t of tris) this.tri(t.map((i) => [q[i][0], Y(q[i][0], q[i][1]), q[i][1]]), color, pat);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('pat', new THREE.Float32BufferAttribute(this.pat, 3));
    g.computeBoundingSphere();
    return g;
  }
}

function pavedMaterial(paver, detail, opts, offset, snowU) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: offset });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.paverMap = { value: paver };
    sh.uniforms.detailMap = { value: detail };
    sh.uniforms.uSnow = snowU || { value: 0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pat; varying vec3 vPat; varying vec2 vWorldXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat = pat; vWorldXZ = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D paverMap; uniform sampler2D detailMap; uniform float uSnow; varying vec3 vPat; varying vec2 vWorldXZ;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 pat = vPat;' + PATTERN_GLSL);
  };
  return m;
}

const lin = (hex) => new THREE.Color(hex);
const BRICK = [1, 0, 0], SLAB = [0, 1, 0], ASPH = [0, 0, 1], NONE = [0, 0, 0];

// 두 선분이 만나는 점
function segX(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { p: [a[0] + r[0] * t, a[1] + r[1] * t], t } : null;
}

export function buildPaths(data, terrain, opts, { paver, detail, inCampus, snowU }) {
  const H = meshHeight(terrain);
  const step = opts.low ? 2.5 : 1.5;
  const ground = new Builder(H, terrain), lines = new Builder(H, terrain), base = new Builder(H, terrain);
  const UP = new THREE.Vector3(0, 1, 0);
  const C = {
    brick: lin('#9e5646'), edge: lin('#c9c4b8'), walk: lin('#a9a59c'), slab: lin('#bdb8ae'), steps: lin('#c4c0b6'),
    asphalt: lin('#47494c'), alley: lin('#55575a'), curb: lin('#c2beb4'), yellow: lin('#e0ad24'), white: lin('#ecece6'),
  };
  const car = { service: 1, living_street: 1, unclassified: 1, residential: 1, tertiary: 1, secondary_link: 1, secondary: 1 };
  const roads = data.roads.filter((r) => !r.area && r.pts.length > 1);
  const campusOf = new Map(roads.map((r) => [r, inCampus(r.pts)]));
  const hasCurb = (r) => r.t === 'secondary' || r.t === 'secondary_link' || r.t === 'tertiary' || (r.t === 'service' && campusOf.get(r)) || (r.t === 'residential' && campusOf.get(r));

  // 경계석을 끊을 자리: 다른 차도 위, 보도가 닿는 곳, 광장
  const block = new Raster(terrain);
  for (const r of roads) {
    if (car[r.t]) block.line(r.pts, (ROAD_W[r.t] || 5) / 2 - 0.15);
    else if (r.t === 'footway' || r.t === 'pedestrian' || r.t === 'steps' || r.t === 'cycleway') block.line(r.pts, (ROAD_W[r.t] || 2) / 2 - 0.1);
  }
  for (const r of data.roads) if (r.area && r.pts.length > 3) block.poly(r.pts);

  // 계단: 지형을 따라 15cm 챌판으로 나누고, 양옆 옆면, 길면 난간
  const rail = lin('#8c9298'), riserC = lin('#a9a59b'), cheek = lin('#b7b3a9');
  const stairs = (pts, w) => {
    const S = resample(pts, 0.34);
    if (S.length < 2) return;
    const h0 = H(S[0].x, S[0].z), R = 0.15;
    const q = S.map((p) => h0 + Math.round((H(p.x, p.z) - h0) / R) * R + 0.07);
    const side = (p, k) => [p.x + p.nx * k, p.z + p.nz * k];
    for (let k = 0; k < S.length - 1; k++) {
      const a = S[k], b = S[k + 1], y = q[k];
      ground.quad([side(a, -w / 2), side(b, -w / 2), side(b, w / 2), side(a, w / 2)].map(([x, z]) => [x, y, z]), C.steps, SLAB, UP);
      if (q[k + 1] !== y) ground.wall(side(b, -w / 2), side(b, w / 2), Math.min(y, q[k + 1]), Math.max(y, q[k + 1]), Math.min(y, q[k + 1]), Math.max(y, q[k + 1]), riserC);
      for (const sg of [-1, 1]) {
        const A = side(a, sg * w / 2), B = side(b, sg * w / 2);
        ground.wall(A, B, H(A[0], A[1]) - 0.3, y, H(B[0], B[1]) - 0.3, y, cheek);
      }
    }
    // 난간: 높이 차가 60cm 넘는 계단 양옆
    if (Math.abs(q[q.length - 1] - q[0]) < 0.6 || S[S.length - 1].s < 3) return;
    for (const sg of [-1, 1]) {
      const o = sg * (w / 2 - 0.12);
      let last = null;
      for (let k = 0; k < S.length; k++) {
        const p = S[k], isPost = k === 0 || k === S.length - 1 || Math.round(p.s / 0.34) % 7 === 0;
        const [x, z] = side(p, o), y = q[Math.min(k, q.length - 2)];
        if (last) lines.wall(last.xz, [x, z], last.y + 0.86, last.y + 0.93, y + 0.86, y + 0.93, rail);
        if (isPost) {
          lines.wall([x - p.dx * 0.025, z - p.dz * 0.025], [x + p.dx * 0.025, z + p.dz * 0.025], y, y + 0.93, y, y + 0.93, rail);
          lines.wall([x - p.nx * 0.025, z - p.nz * 0.025], [x + p.nx * 0.025, z + p.nz * 0.025], y, y + 0.93, y, y + 0.93, rail);
        }
        last = { xz: [x, z], y };
      }
    }
  };

  // 건물 둘레 포장 (캠퍼스 건물, 폭 1.8m)
  const apronC = lin('#bab6ad');
  for (const b of data.buildings) {
    if (!b.campus || b.area < 60) continue;
    const pts = b.pts, n = pts.length, AW = 1.8;
    const nrm = [];
    for (let i = 0; i < n; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n], L = Math.hypot(bx - ax, bz - az) || 1;
      let nx = (bz - az) / L, nz = -(bx - ax) / L;
      if (pointInPoly((ax + bx) / 2 + nx * 0.3, (az + bz) / 2 + nz * 0.3, pts)) { nx = -nx; nz = -nz; }
      nrm.push([nx, nz, L]);
    }
    for (let i = 0; i < n; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n], [nx, nz, L] = nrm[i];
      const k = Math.max(1, Math.ceil(L / 2.5));
      for (let j = 0; j < k; j++) {
        const t0 = j / k, t1 = (j + 1) / k;
        const p0 = [ax + (bx - ax) * t0, az + (bz - az) * t0], p1 = [ax + (bx - ax) * t1, az + (bz - az) * t1];
        base.quad([p0, p1, [p1[0] + nx * AW, p1[1] + nz * AW], [p0[0] + nx * AW, p0[1] + nz * AW]].map(([x, z]) => [x, H(x, z) + 0.025, z]), apronC, SLAB);
      }
      // 꺾인 곳 메우기
      const [px, pz] = nrm[(i + n - 1) % n];
      base.tri([[ax, az], [ax + px * AW, az + pz * AW], [ax + nx * AW, az + nz * AW]].map(([x, z]) => [x, H(x, z) + 0.025, z]), apronC, SLAB);
    }
  }
  // 광장과 출입구 앞마당 (면)
  for (const r of data.roads) {
    if (!r.area || r.pts.length < 3 || r.t !== 'pedestrian') continue;
    base.polygon(r.pts, 0.028, inCampus(r.pts) ? C.slab : lin('#b0aba1'), SLAB);
  }

  // 1) 보도
  for (const r of roads) {
    if (car[r.t]) continue;
    const w = ROAD_W[r.t] || 2, S = resample(r.pts, step), campus = campusOf.get(r);
    if (r.t === 'footway' || r.t === 'cycleway') {
      const e = 0.15;
      if (campus) {
        ground.strip(S, -w / 2, w / 2, 0.03, C.brick, BRICK);
        ground.strip(S, -w / 2 - e, -w / 2, 0.03, C.edge, SLAB);
        ground.strip(S, w / 2, w / 2 + e, 0.03, C.edge, SLAB);
      } else ground.strip(S, -w / 2, w / 2, 0.03, C.walk, SLAB);
    } else if (r.t === 'pedestrian') {
      ground.strip(S, -w / 2, w / 2, 0.03, C.slab, SLAB);
    } else if (r.t === 'steps') {
      stairs(r.pts, w * 0.95);
    }
  }

  // 2) 차도와 경계석
  const curbH = 0.13, curbW = 0.18;
  for (const r of roads) {
    if (!car[r.t]) continue;
    const w = ROAD_W[r.t] || 5, S = resample(r.pts, step), campus = campusOf.get(r);
    const big = r.t === 'secondary' || r.t === 'tertiary' || r.t === 'secondary_link';
    ground.strip(S, -w / 2, w / 2, 0.035, big || campus ? C.asphalt : C.alley, ASPH);
    if (!hasCurb(r)) continue;
    for (const side of [-1, 1]) {
      const o0 = side * w / 2, o1 = side * (w / 2 + curbW);
      const keep = (a, b) => {
        const mx = (a.x + b.x) / 2 + (a.nx + b.nx) / 2 * (o0 + o1) / 2, mz = (a.z + b.z) / 2 + (a.nz + b.nz) / 2 * (o0 + o1) / 2;
        return !block.on(mx, mz);
      };
      ground.strip(S, Math.min(o0, o1), Math.max(o0, o1), 0.035 + curbH, C.curb, NONE, keep);
      // 차도 쪽 옆면
      for (let k = 0; k < S.length - 1; k++) {
        const a = S[k], b = S[k + 1];
        if (!keep(a, b)) continue;
        const A = [a.x + a.nx * o0, a.z + a.nz * o0], B = [b.x + b.nx * o0, b.z + b.nz * o0];
        const ya = H(A[0], A[1]) + 0.035, yb = H(B[0], B[1]) + 0.035;
        ground.wall(A, B, ya - 0.02, ya + curbH, yb - 0.02, yb + curbH, C.curb, new THREE.Vector3(-a.nx * side, 0, -a.nz * side).normalize());
        const A2 = [a.x + a.nx * o1, a.z + a.nz * o1], B2 = [b.x + b.nx * o1, b.z + b.nz * o1];
        const ya2 = H(A2[0], A2[1]), yb2 = H(B2[0], B2[1]);
        ground.wall(A2, B2, ya2 - 0.05, ya2 + 0.035 + curbH, yb2 - 0.05, yb2 + 0.035 + curbH, C.curb, new THREE.Vector3(a.nx * side, 0, a.nz * side).normalize());
      }
    }
  }

  // 3) 차선
  const dashed = (len, gap) => (a, b) => ((a.s + b.s) / 2) % (len + gap) < len;
  for (const r of roads) {
    if (!car[r.t]) continue;
    const w = ROAD_W[r.t] || 5, campus = campusOf.get(r);
    const S = resample(r.pts, step);
    const L = S.length ? S[S.length - 1].s : 0;
    if (L < 6) continue;
    // 교차로 근처는 비운다 (끝에서 4m)
    const inner = (a, b) => a.s > 4 && b.s < L - 4;
    const both = (f, g) => (a, b) => f(a, b) && g(a, b);
    if (r.t === 'secondary' || r.t === 'tertiary') {
      lines.strip(S, -0.27, -0.12, 0.04, C.yellow, NONE, inner);
      lines.strip(S, 0.12, 0.27, 0.04, C.yellow, NONE, inner);
      for (const side of [-1, 1]) {
        const eo = side * (w / 2 - 0.45);
        lines.strip(S, Math.min(eo, eo + side * 0.15), Math.max(eo, eo + side * 0.15), 0.04, C.white, NONE, inner);
        if (r.t === 'secondary') {
          const lo = side * w / 4 + side * 0.4;
          lines.strip(S, lo - 0.075, lo + 0.075, 0.04, C.white, NONE, both(inner, dashed(3, 5)));
        }
      }
    } else if (campus && r.t === 'service' || campus && r.t === 'residential') {
      lines.strip(S, -0.075, 0.075, 0.04, C.yellow, NONE, both(inner, dashed(4, 3)));
    }
  }

  // 4) 횡단보도: 보행로가 차도를 건너는 곳. 줄은 차가 다니는 방향으로 길게, 길을 가로질러 늘어선다
  const cars = roads.filter((r) => car[r.t] && (r.t !== 'service' || campusOf.get(r)) && (r.t !== 'residential' || campusOf.get(r)) || r.t === 'secondary' || r.t === 'tertiary');
  const walks = roads.filter((r) => r.t === 'footway' || r.t === 'pedestrian' || r.t === 'steps');
  const bb = (pts) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return [a, b, c, d]; };
  const wbs = walks.map((wk) => bb(wk.pts));
  const done = [];
  let crossings = 0;
  for (const cr of cars) {
    const w = ROAD_W[cr.t] || 5, cb = bb(cr.pts);
    walks.forEach((wk, wi) => {
      const wb = wbs[wi];
      if (wb[1] < cb[0] || wb[0] > cb[1] || wb[3] < cb[2] || wb[2] > cb[3]) return;
      for (let i = 1; i < cr.pts.length; i++) for (let j = 1; j < wk.pts.length; j++) {
        const X = segX(cr.pts[i - 1], cr.pts[i], wk.pts[j - 1], wk.pts[j]);
        if (!X) continue;
        const P = X.p;
        if (done.some((q) => Math.hypot(q[0] - P[0], q[1] - P[1]) < 8)) continue;
        done.push(P); crossings++;
        const [ax, az] = cr.pts[i - 1], [bx, bz] = cr.pts[i], L = Math.hypot(bx - ax, bz - az) || 1;
        const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
        const half = cr.t === 'secondary' ? 2.0 : 1.5; // 줄 길이의 절반
        for (let k = -w / 2 + 0.6; k <= w / 2 - 0.5; k += 0.9) {
          const cx = P[0] + nx * k, cz = P[1] + nz * k;
          for (const [s0, s1] of [[-half, 0], [0, half]]) {
            const q = [[s0, -0.225], [s1, -0.225], [s1, 0.225], [s0, 0.225]].map(([s, t]) => { const x = cx + dx * s + nx * t, z = cz + dz * s + nz * t; return [x, H(x, z) + 0.04, z]; });
            lines.quad(q, C.white, NONE);
          }
        }
      }
    });
  }

  const group = new THREE.Group();
  const bm = new THREE.Mesh(base.geometry(), pavedMaterial(paver, detail, opts, -1, snowU));
  bm.receiveShadow = opts.shadows;
  group.add(bm);
  const gm = new THREE.Mesh(ground.geometry(), pavedMaterial(paver, detail, opts, -2, snowU));
  gm.receiveShadow = opts.shadows;
  const lm = new THREE.Mesh(lines.geometry(), pavedMaterial(paver, detail, opts, -5, snowU));
  lm.receiveShadow = opts.shadows;
  lm.renderOrder = 1;
  group.add(gm, lm);
  return { group, crossings, tris: (ground.pos.length + lines.pos.length + base.pos.length) / 9 };
}
