// 음악관(2016): 사진(정면 서쪽 잔디 계단에서, 북서쪽 길에서)대로 따로 짓는다.
// 아래 두 층: 왼쪽(북) 밝은 회색 석재 덩어리 (로비 쪽으로 오목하게 휘고, 크기가 제각각인 네모 창),
//            오른쪽(남) 짙은 회색 금속판 덩어리 (사선 줄눈, 흰 '음악관' 글자), 가운데 깊이 들어간 두 층 높이 유리 로비.
// 위 두 층: 아래 덩어리 위에 통째로 얹힌 유리 상자. 앞에 흰 세로 핀이 줄지어 서고, 짙은 금속 지붕판이 내밀며
//           지붕선은 가운데가 낮은 V 자.
// 좌표: 서쪽 벽(정면)의 북쪽 끝 N0 에서 남쪽으로 s, 건물 안쪽(동쪽)으로 d. 윤곽은 약 34 x 22.7m 네모.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const MUSIC = '음악관';
const N0 = [267.17, -47.97], S0 = [255.96, -15.8]; // OSM 윤곽의 정면 두 꼭짓점 (z 는 남쪽이 +: N0 가 북쪽 끝)
const STONE_END = 17, DARK_START = 23.5, RECESS = 6, LOBBY_BACK = 14;
const LOW = 9.0, BAND = 1.2, GLASS_TOP = 17.0, ROOF_HI = 19.0, ROOF_LO = 17.9, VALLEY = 17, OVER = 1.2;

// 건물 윤곽을 아래층 모양(로비만큼 파낸 것)으로 바꾸고, 정면 로비 앞에 문 자리를 준다. buildWorld 처음에 부른다.
export function prepMusic(data) {
  const b = data.buildings.find((o) => o.name === MUSIC && o.campus);
  if (!b) return null;
  const near = (p) => b.pts.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 3);
  if (!near(N0) || !near(S0)) return null; // OSM 윤곽이 바뀌었으면 보통 건물로
  const L = Math.hypot(S0[0] - N0[0], S0[1] - N0[1]), u = [(S0[0] - N0[0]) / L, (S0[1] - N0[1]) / L];
  let iv = [-u[1], u[0]]; // 안쪽(d) 방향: 윤곽 가운데 쪽
  if ((b.c[0] - N0[0]) * iv[0] + (b.c[1] - N0[1]) * iv[1] < 0) iv = [-iv[0], -iv[1]];
  const W = (s, d) => [N0[0] + u[0] * s + iv[0] * d, N0[1] + u[1] * s + iv[1] * d];
  const local = ([x, z]) => [(x - N0[0]) * u[0] + (z - N0[1]) * u[1], (x - N0[0]) * iv[0] + (z - N0[1]) * iv[1]];
  const D = Math.max(...b.pts.map((p) => local(p)[1]));
  // 석재 덩어리 앞면: 곧게 가다가 로비 쪽으로 오목하게 휜다
  const curve = [];
  for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; curve.push([9 + (STONE_END - 9) * Math.sin(a), RECESS * (1 - Math.cos(a))]); }
  // 원래 윤곽을 N0 부터 돌려, 바로 다음 꼭짓점이 S0 가 되게 (반대 방향이면 뒤집는다). 정면 벽 자리에 파낸 모양을 끼운다
  const i0 = b.pts.findIndex(([x, z]) => Math.hypot(x - N0[0], z - N0[1]) < 3);
  let ring = [...b.pts.slice(i0), ...b.pts.slice(0, i0)];
  const isS = ([x, z]) => Math.hypot(x - S0[0], z - S0[1]) < 3;
  if (!isS(ring[1])) ring = [ring[0], ...ring.slice(1).reverse()];
  if (!isS(ring[1])) return null;
  const front = [[0, 0], ...curve, [DARK_START, RECESS], [DARK_START, 0]].map(([s, d]) => W(s, d));
  const plan = { b, outline: b.pts, u, iv, L, D, W, local, curve };
  b.pts = [...front, ...ring.slice(1)];
  b.custom = 'music';
  b.entrances = [W((STONE_END + DARK_START) / 2, RECESS)];
  return plan;
}

// ---------------------------------------------------------------- 무늬
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rs = true, rt = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.wrapS = rs ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = rt ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  return t;
}
// 밝은 회색 석재 + 흩어진 네모 창 (12m x 9.6m 한 장, 1m = 32점, 아래 0.6m 는 민 돌)
const STONE_W = 12, STONE_H = 9.6;
function stoneTexture() {
  const K = 32, [c, g] = canvas(STONE_W * K, STONE_H * K);
  let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let y = 0; y < STONE_H; y += 0.6) for (let x = (y / 0.6) % 2 ? -0.6 : 0; x < STONE_W; x += 1.2) {
    const l = 190 + Math.round((r() - 0.5) * 14);
    g.fillStyle = `rgb(${l},${l + 3},${l + 6})`; g.fillRect(x * K, (STONE_H - y - 0.6) * K, 1.2 * K, 0.6 * K);
    g.fillStyle = 'rgba(120,124,128,0.55)'; g.fillRect(x * K, (STONE_H - y - 0.6) * K, 1.2 * K, 1); g.fillRect(x * K, (STONE_H - y - 0.6) * K, 1, 0.6 * K);
  }
  // [x, y(바닥에서), w, h] m — 사진처럼 크고 작은 창을 고르지 않게
  const wins = [[0.9, 1.7, 0.8, 0.8], [2.6, 2.4, 1.9, 1.3], [5.6, 1.5, 0.7, 0.7], [7.4, 3.3, 0.9, 0.9], [9.6, 1.9, 0.7, 0.7], [11.0, 3.9, 0.6, 0.6],
    [1.5, 5.4, 0.7, 0.7], [3.6, 6.1, 0.7, 0.7], [5.3, 4.6, 2.2, 1.5], [8.9, 6.3, 0.8, 0.8], [0.4, 8.0, 0.6, 0.6], [6.7, 7.9, 0.7, 0.7], [10.3, 5.6, 0.9, 0.9]];
  for (const [x, y, w, h] of wins) {
    const X = x * K, Y = (STONE_H - y - h) * K;
    g.fillStyle = '#5a5e62'; g.fillRect(X - 3, Y - 3, w * K + 6, h * K + 6);
    const gr = g.createLinearGradient(0, Y, 0, Y + h * K); gr.addColorStop(0, '#6f8698'); gr.addColorStop(1, '#2a3540');
    g.fillStyle = gr; g.fillRect(X, Y, w * K, h * K);
    if (w > 1.2) { g.fillStyle = '#5a5e62'; g.fillRect(X + w * K / 2 - 1, Y, 2, h * K); }
  }
  return tex(c, true, false);
}
// 짙은 금속판: 사선 줄눈 판이 조금씩 다른 밝기 (4m 한 장)
function darkTexture() {
  const K = 64, N = 4 * K, [c, g] = canvas(N, N);
  g.fillStyle = '#6b6e73'; g.fillRect(0, 0, N, N);
  const slope = 0.62, w = 0.95 * K; // 판 폭
  let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = -12; k < 12; k++) {
    const l = 104 + Math.round((r() - 0.5) * 22);
    g.fillStyle = `rgb(${l},${l + 2},${l + 6})`;
    g.beginPath();
    const x0 = k * w;
    g.moveTo(x0, N); g.lineTo(x0 + N / slope, 0); g.lineTo(x0 + w + N / slope, 0); g.lineTo(x0 + w, N); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(52,54,58,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, N); g.lineTo(x0 + N / slope, 0); g.stroke();
  }
  // 가로 이음 (판 길이 1.3m 마다 엇갈림)
  g.strokeStyle = 'rgba(30,32,35,0.5)'; g.lineWidth = 1;
  for (let y = 0; y < N; y += 1.3 * K) { g.beginPath(); g.moveTo(0, y); g.lineTo(N, y - N * 0.18); g.stroke(); }
  return tex(c);
}
// 위층 유리 (1.5m 폭, 유리 높이 GLASS_TOP-LOW-BAND): 하늘이 비친 푸른 유리, 세로 멀리언, 가운데 층 가로대
function glassTexture(H) {
  const K = 40, [c, g] = canvas(1.5 * K, Math.round(H * K));
  const gr = g.createLinearGradient(0, 0, 0, c.height);
  gr.addColorStop(0, '#a9c3d6'); gr.addColorStop(0.45, '#7b98ae'); gr.addColorStop(0.5, '#3d4d5a'); gr.addColorStop(0.55, '#86a1b5'); gr.addColorStop(1, '#55707f');
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#c9ced2'; g.fillRect(0, 0, 3, c.height);
  g.fillStyle = '#c9ced2'; g.fillRect(0, c.height / 2 - 4, c.width, 7);
  g.fillStyle = 'rgba(210,214,218,0.8)'; g.fillRect(0, c.height * 0.5 + 1.0 * K, c.width, 2); g.fillRect(0, c.height - 1.0 * K, c.width, 2);
  return tex(c, true, false);
}
// 로비 유리 (짙은 틀 격자, 속은 어둡게)
function lobbyTexture() {
  const K = 32, [c, g] = canvas(1.6 * K, 9 * K);
  const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#506676'); gr.addColorStop(1, '#1f2a33');
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#25282c'; g.fillRect(0, 0, 3, c.height);
  for (const y of [1.5, 3.0, 4.5, 6.0, 7.5]) g.fillRect(0, c.height - y * K - 2, c.width, 4);
  g.fillStyle = '#1a1c1f'; g.fillRect(0, c.height - 3.0 * K, c.width, 3.0 * K - 1.5 * K); // 아래 검은 살창 (사진 로비 아래)
  g.fillStyle = '#3a3e42'; for (let x = 0; x < c.width; x += 4) g.fillRect(x, c.height - 3.0 * K, 1, 1.5 * K);
  return tex(c, true, false);
}
function signTexture() {
  const [c, g] = canvas(256, 96);
  g.fillStyle = '#f2f2ef'; g.font = 'bold 66px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('음 악 관', 128, 50);
  const t = tex(c, false, false); return t;
}

// ---------------------------------------------------------------- 짓기
export function buildMusic(plan, terrain, opts) {
  const group = new THREE.Group();
  if (!plan) return group;
  const { b, W, local, D } = plan;
  const B = b.base ?? b.y0;
  let gmin = Infinity;
  for (const [x, z] of plan.outline) gmin = Math.min(gmin, terrain.heightAt(x, z));
  const bottom = Math.min(gmin, B) - 2;
  const lists = { stone: [], dark: [], lobby: [], glass: [], metal: [], fin: [], soffit: [] };
  // 벽 한 장: (s,d) 두 점, y0~y1, 무늬 좌표는 미터 (u: 벽 따라 / uw, v: (y - v0) / vh)
  const wall = (key, a, c, y0, y1, uw, v0, vh, uStart = 0, out = 0) => {
    const [ax, az] = W(...a), [cx, cz] = W(...c), L = Math.hypot(cx - ax, cz - az);
    if (L < 1e-3) return;
    const g = new THREE.BufferGeometry();
    let nx = (cz - az) / L, nz = -(cx - ax) / L; // 이 방향이 바깥이 되게 점 순서를 맞춘다
    const ox = nx * out, oz = nz * out;
    const pos = [ax + ox, y0, az + oz, cx + ox, y0, cz + oz, cx + ox, y1, cz + oz, ax + ox, y1, az + oz];
    const u0 = uStart / uw, u1 = (uStart + L) / uw;
    const uv = [u0, (y0 - v0) / vh, u1, (y0 - v0) / vh, u1, (y1 - v0) / vh, u0, (y1 - v0) / vh];
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    g.computeVertexNormals();
    // 바깥(nx,nz)을 보게: 법선이 반대면 뒤집는다
    const n = g.attributes.normal;
    if (n.getX(0) * nx + n.getZ(0) * nz < 0) { g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); }
    lists[key].push(g);
  };
  // 바깥 방향이 (s,d) 기준 오른쪽이 되게 점을 주는 대신, wall 은 두 점 사이 법선 (dz, -dx) 를 바깥으로 본다.
  // 정면(d=0)은 바깥이 -d 쪽: s 가 커지는 방향 a→c 로 주면 (W 좌표에서) 법선이 바깥인지 아래에서 맞춘다.
  const outward = (a, c, mid) => { // mid: 덩어리 안쪽 한 점 (s,d). 안쪽을 보면 a,c 를 바꿔서 돌려준다
    const [ax, az] = W(...a), [cx, cz] = W(...c), [mx, mz] = W(...mid);
    const nx = cz - az, nz = -(cx - ax), px = (ax + cx) / 2, pz = (az + cz) / 2;
    return (mx - px) * nx + (mz - pz) * nz > 0 ? [c, a] : [a, c];
  };
  const W2 = (key, a, c, mid, y0, y1, uw, v0, vh, uStart = 0, out = 0) => { const [p, q] = outward(a, c, mid); wall(key, p, q, y0, y1, uw, v0, vh, uStart, out); };
  const top = B + LOW, sv0 = B - 0.6;
  // 석재 덩어리: 정면 곧은 부분 + 오목한 곡면 + 북쪽, 뒤
  const stoneMid = [6, 12];
  const front = [[0, 0], ...plan.curve];
  let acc = 0;
  for (let i = 1; i < front.length; i++) {
    const a = front[i - 1], c = front[i];
    W2('stone', a, c, stoneMid, bottom, top, STONE_W, sv0, STONE_H, acc);
    acc += Math.hypot(c[0] - a[0], c[1] - a[1]);
  }
  W2('stone', [0, 0], [0, D], stoneMid, bottom, top, STONE_W, sv0, STONE_H, 3);
  W2('stone', [0, D], [STONE_END, D], stoneMid, bottom, top, STONE_W, sv0, STONE_H, 7);
  // 금속판 덩어리: 정면, 남쪽, 뒤, 로비 쪽 옆면
  const darkMid = [29, 12];
  W2('dark', [DARK_START, 0], [plan.L, 0], darkMid, bottom, top, 4, B, 4);
  W2('dark', [plan.L, 0], [plan.L, D], darkMid, bottom, top, 4, B, 4);
  W2('dark', [STONE_END, D], [plan.L, D], darkMid, bottom, top, 4, B, 4);
  W2('dark', [DARK_START, 0], [DARK_START, RECESS], darkMid, bottom, top, 4, B, 4);
  // 로비 유리 (들어간 면)
  W2('lobby', [STONE_END, RECESS], [DARK_START, RECESS], [20, 10], bottom, top, 1.6, B, 9);
  // 북쪽 면 계단실 유리 띠 (북서쪽 길 사진)
  W2('lobby', [0, D * 0.42], [0, D * 0.42 + 3.2], stoneMid, B, top - 0.4, 1.6, B, 9, 0, 0.03);
  // 로비 쪽 금속판 면의 가로 창 두 줄
  for (const y of [B + 2.4, B + 5.6]) W2('lobby', [DARK_START, 1.0], [DARK_START, 5.0], darkMid, y, y + 0.9, 1.6, y - 1.5, 9, 0, 0.03);

  // 위 유리 상자: 바닥 띠(짙은 금속), 유리, 흰 핀, 내민 지붕판 (V 자)
  const box = [[0, 0], [plan.L, 0], [plan.L, D], [0, D]], mid = [plan.L / 2, D / 2];
  const gH = GLASS_TOP - LOW - BAND;
  for (let i = 0; i < 4; i++) {
    const a = box[i], c = box[(i + 1) % 4];
    W2('metal', a, c, mid, top, top + BAND, 4, top, 4, 0, 0.9);
    W2('glass', a, c, mid, top + BAND, B + GLASS_TOP, 1.5, top + BAND, gH);
  }
  // 바닥 띠 밑면과 위, 상자 밑면(로비 위 처마)
  const flat = (key, poly, y, down = false) => {
    const sh = new THREE.Shape(poly.map(([s, d]) => { const [x, z] = W(s, d); return new THREE.Vector2(x, -z); }));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    if (down) { const idx = g.index.array; for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.computeVertexNormals(); }
    lists[key].push(g);
  };
  const grow = (d) => [[-d, -d], [plan.L + d, -d], [plan.L + d, D + d], [-d, D + d]];
  flat('soffit', grow(0.9), top - 0.001, true);
  flat('metal', grow(0.9), top + BAND);
  // 흰 핀: 상자 둘레 1.5m 마다, 유리에서 0.75m 앞
  const finH = B + GLASS_TOP - (top + BAND);
  for (let i = 0; i < 4; i++) {
    const a = box[i], c = box[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const ts = (c[0] - a[0]) / L, td = (c[1] - a[1]) / L;
    // 바깥 쪽 (s,d) 법선
    let ns = td, nd = -ts;
    if ((mid[0] - a[0]) * ns + (mid[1] - a[1]) * nd > 0) { ns = -ns; nd = -nd; }
    for (let t = 0.75; t < L - 0.3; t += 1.5) {
      const [x, z] = W(a[0] + ts * t + ns * 0.75, a[1] + td * t + nd * 0.75);
      const g = new THREE.BoxGeometry(0.22, finH, 0.22); g.translate(x, top + BAND + finH / 2, z);
      lists.fin.push(g);
    }
  }
  // 지붕판: 1.2m 내밀고, 위는 가운데(s = VALLEY)가 낮은 V, 밑은 평평
  const rb = B + GLASS_TOP, R = grow(OVER);
  const hAt = (s) => B + ROOF_LO + (ROOF_HI - ROOF_LO) * Math.min(1, Math.abs(s - VALLEY) / (VALLEY + OVER));
  {
    const pts = [], idx = [];
    const v = (s, d, y) => { const [x, z] = W(s, d); pts.push(x, y, z); return pts.length / 3 - 1; };
    const quad = (a, c2, d2, e) => idx.push(a, c2, d2, a, d2, e);
    const s0 = -OVER, s1 = plan.L + OVER, d0 = -OVER, d1 = D + OVER;
    for (const [sa, sb] of [[s0, VALLEY], [VALLEY, s1]]) {
      // 윗면
      quad(v(sa, d0, hAt(sa)), v(sb, d0, hAt(sb)), v(sb, d1, hAt(sb)), v(sa, d1, hAt(sa)));
      // 앞뒤 옆면
      quad(v(sa, d0, rb), v(sb, d0, rb), v(sb, d0, hAt(sb)), v(sa, d0, hAt(sa)));
      quad(v(sb, d1, rb), v(sa, d1, rb), v(sa, d1, hAt(sa)), v(sb, d1, hAt(sb)));
      // 밑면
      quad(v(sa, d1, rb), v(sb, d1, rb), v(sb, d0, rb), v(sa, d0, rb));
    }
    quad(v(s0, d1, rb), v(s0, d0, rb), v(s0, d0, hAt(s0)), v(s0, d1, hAt(s0)));
    quad(v(s1, d0, rb), v(s1, d1, rb), v(s1, d1, hAt(s1)), v(s1, d0, hAt(s1)));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pts.length / 3) * 2).fill(0), 2));
    g.setIndex(idx); g.computeVertexNormals();
    lists.roof = [g];
  }
  // 상자 윗면(지붕판 밑, 유리 위) 막기
  flat('metal', grow(0), rb - 0.001, true);

  const M = {
    stone: new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.85 }),
    dark: new THREE.MeshStandardMaterial({ map: darkTexture(), roughness: 0.5, metalness: 0 }),
    lobby: new THREE.MeshStandardMaterial({ map: lobbyTexture(), roughness: 0.25, metalness: 0.1 }),
    glass: (() => { const t = glassTexture(gH); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.2, metalness: 0 }); })(), // 하늘이 비친 밝은 유리
    metal: new THREE.MeshStandardMaterial({ color: '#66686c', roughness: 0.55, metalness: 0, side: THREE.DoubleSide }),
    soffit: new THREE.MeshStandardMaterial({ color: '#5a5c60', roughness: 0.7 }),
    fin: new THREE.MeshStandardMaterial({ color: '#eef0f0', roughness: 0.5 }),
    roof: new THREE.MeshStandardMaterial({ color: '#6a6c70', roughness: 0.55, metalness: 0, side: THREE.DoubleSide }),
  };
  for (const [k, list] of Object.entries(lists)) {
    if (!list.length) continue;
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g).map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 2).fill(0), 2)); return g; }), false), M[k]);
    m.castShadow = opts.shadows && k !== 'soffit'; m.receiveShadow = opts.shadows;
    group.add(m);
  }
  // '음악관' 흰 글자: 금속판 정면 왼쪽 위
  {
    const [x, z] = W(DARK_START + 2.1, -0.04), g = new THREE.PlaneGeometry(2.6, 0.95);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: signTexture(), transparent: true, roughness: 0.6 }));
    m.position.set(x, B + 6.6, z);
    const [nx, nz] = [-plan.iv[0], -plan.iv[1]]; // 정면 바깥
    m.rotation.y = Math.atan2(nx, nz);
    group.add(m);
  }
  return group;
}
