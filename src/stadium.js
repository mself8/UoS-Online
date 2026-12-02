// 대운동장 (2024년 3월 새단장 뒤 모습).
// 근거: 항공사진 실측, 서울시립대신문 2024.03.04 '개강 맞아 새단장한 대운동장' (트랙을 UOS Blue, UOS Gray 로 전면 교체,
// 가장자리에 영문 학교 이름, 100m 레인 반대편에 50m 레인 추가, 산책로 보도블록), 2023.11 아디다스 농구장 보수 드론 사진.
// 배치 (잔디 가운데 기준 u 동쪽, v 남쪽, 미터): 인조잔디 58 x 92, 서쪽 100m 레인 6개 + 산책로, 동쪽 50m 레인 5개,
// 북쪽 끝에 농구장 두 면(골대 뒤 그물 울타리 너머), 서쪽, 북쪽, 동쪽 계단식 스탠드.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const A = (3.6 * Math.PI) / 180;
const F = { cx: -244.3, cz: -248.8, ux: Math.cos(A), uz: -Math.sin(A), vx: Math.sin(A), vz: Math.cos(A) };
const W = (u, v) => [F.cx + F.ux * u + F.vx * v, F.cz + F.uz * u + F.vz * v];
const TURF = { u0: -29, u1: 29, v0: -46, v1: 46 };
const FLOOR = { u0: -42.8, u1: 38.8, v0: -74.6, v1: 48 };
const COURT = { u0: -30.4, u1: 33.5, v0: -71.8, v1: -50.2 };
const WEST = { border: [-30.5, -29], lanes: [-37.8, -30.5], n: 6, walk: [-42.8, -37.8] };
const EAST = { border: [29, 30.5], lanes: [30.5, 36.6], n: 5 };
// 스탠드: 앞(경기장 쪽) 가장자리, 뒤로 오르는 방향, 단 수
const STANDS = [
  { u0: -50.4, u1: -42.8, v0: -74.6, v1: 44, up: [-1, 0], n: 9 },  // 서쪽
  { u0: -50.4, u1: 46, v0: -81.6, v1: -74.6, up: [0, -1], n: 8 },  // 북쪽
  { u0: 38.8, u1: 46, v0: -74.6, v1: 44, up: [1, 0], n: 8 },      // 동쪽
];
const BLUE = '#3f6cbf', GRAY = '#a3a6a9';

function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
const rect = (r) => [W(r.u0, r.v0), W(r.u1, r.v0), W(r.u1, r.v1), W(r.u0, r.v1)];

// 지형을 다지기 전에 부른다: 대운동장이 데이터에 있으면 바닥 높이를 정하고 땅을 평평하게 한다
export function planStadium(data, terrain) {
  const turf = data.areas.find((a) => a.t === 'leisure=pitch' && a.name === '잔디구장');
  const [tx, tz] = W(0, 0);
  if (!turf || !pointInPoly(tx, tz, turf.pts)) return null;
  // 바닥 높이: 잔디 위 원래 땅의 평균
  let s = 0, n = 0;
  for (let u = TURF.u0; u <= TURF.u1; u += 4) for (let v = TURF.v0; v <= TURF.v1; v += 4) { s += terrain.heightAt(...W(u, v)); n++; }
  const level = Math.round((s / n) * 10) / 10;
  const natural = (u, v) => terrain.heightAt(...W(u, v));
  // 스탠드 뒤 원래 땅 높이 (언덕에 기댄 스탠드는 단을 높여 뒤 땅에 닿게 한다)
  const backs = STANDS.map((st) => {
    let hi = -Infinity;
    const bu = st.up[0] > 0 ? st.u1 + 1.5 : st.up[0] < 0 ? st.u0 - 1.5 : null, bv = st.up[1] < 0 ? st.v0 - 1.5 : null;
    for (let t = 0; t <= 1; t += 0.05) {
      const u = bu ?? st.u0 + (st.u1 - st.u0) * t, v = bv ?? st.v0 + (st.v1 - st.v0) * t;
      hi = Math.max(hi, natural(u, v));
    }
    return hi;
  });
  terrain.grade(rect(FLOOR), level, 4);
  // 농구장 OSM 윤곽은 서쪽 레인까지 덮어서, 항공사진에서 잰 자리로 바꾸고 새단장 색을 준다
  const court = data.areas.find((a) => a.t === 'leisure=pitch' && a.sport === 'basketball' && pointInPoly(...W(0, -61), a.pts));
  if (court) { court.pts = rect(COURT); court.palette = { surround: '#6f8fb4', east: '#2a9fdf', west: '#2d5cc4', stripe: 0.12 }; }
  // 나무, 시설이 스탠드 위에 서지 않게
  const foot = rect({ u0: -51, u1: 46.5, v0: -82, v1: 48.5 });
  data.areas.push({ t: 'leisure=stadium', synthetic: true, pts: foot, c: W(0, 0) });
  return { level, backs, foot };
}

// 바닥 그림 (잔디, 레인, 테두리 글자, 산책로, 농구장 둘레)
function floorTexture() {
  const S = 10, w = Math.round((FLOOR.u1 - FLOOR.u0) * S), h = Math.round((FLOOR.v1 - FLOOR.v0) * S);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const X = (u) => (u - FLOOR.u0) * S, Y = (v) => (v - FLOOR.v0) * S;
  const box = (u0, u1, v0, v1, col) => { g.fillStyle = col; g.fillRect(X(u0), Y(v0), (u1 - u0) * S, (v1 - v0) * S); };
  box(FLOOR.u0, FLOOR.u1, FLOOR.v0, FLOOR.v1, GRAY);
  // 산책로 보도블록
  box(WEST.walk[0], WEST.walk[1], FLOOR.v0, FLOOR.v1, '#c9c3b8');
  g.strokeStyle = 'rgba(120,110,100,.35)'; g.lineWidth = 1;
  for (let v = FLOOR.v0; v < FLOOR.v1; v += 0.6) { g.beginPath(); g.moveTo(X(WEST.walk[0]), Y(v)); g.lineTo(X(WEST.walk[1]), Y(v)); g.stroke(); }
  // 농구장 둘레
  box(COURT.u0 - 0.2, COURT.u1 + 3, COURT.v0 - 1.4, COURT.v1, '#6f8fb4');
  // 인조잔디: 5m 마다 결이 다른 띠
  for (let v = TURF.v0, k = 0; v < TURF.v1; v += 5, k++) box(TURF.u0, TURF.u1, v, Math.min(TURF.v1, v + 5), k % 2 ? '#4f8b3d' : '#58964a');
  // 축구장 선
  g.strokeStyle = '#f2f2ec'; g.lineWidth = 0.12 * S;
  const m = 0.8, L = { u0: TURF.u0 + m, u1: TURF.u1 - m, v0: TURF.v0 + m, v1: TURF.v1 - m };
  const sr = (u0, v0, u1, v1) => g.strokeRect(X(u0), Y(v0), (u1 - u0) * S, (v1 - v0) * S);
  sr(L.u0, L.v0, L.u1, L.v1);
  g.beginPath(); g.moveTo(X(L.u0), Y(0)); g.lineTo(X(L.u1), Y(0)); g.stroke();
  g.beginPath(); g.arc(X(0), Y(0), 9.15 * S, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#f2f2ec'; g.beginPath(); g.arc(X(0), Y(0), 0.2 * S, 0, Math.PI * 2); g.fill();
  for (const s of [-1, 1]) {
    const e = s < 0 ? L.v0 : L.v1;
    sr(-20.15, Math.min(e, e - s * 16.5), 20.15, Math.max(e, e - s * 16.5));
    sr(-9.15, Math.min(e, e - s * 5.5), 9.15, Math.max(e, e - s * 5.5));
    g.beginPath(); g.arc(X(0), Y(e - s * 11), 0.2 * S, 0, Math.PI * 2); g.fill();
    const a = Math.acos(5.5 / 9.15);
    g.beginPath(); g.arc(X(0), Y(e - s * 11), 9.15 * S, s < 0 ? Math.PI / 2 - a : -Math.PI / 2 - a, s < 0 ? Math.PI / 2 + a : -Math.PI / 2 + a); g.stroke();
  }
  // 레인 (UOS Blue), 흰 선, 출발선과 결승선, 레인 번호
  const lanes = (u0, u1, n, v0, v1, start, finish, rev) => {
    box(u0, u1, v0, v1, BLUE);
    g.strokeStyle = '#f4f4f4'; g.lineWidth = 0.05 * S;
    for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; g.beginPath(); g.moveTo(X(u), Y(v0)); g.lineTo(X(u), Y(v1)); g.stroke(); }
    g.lineWidth = 0.08 * S;
    for (const v of [start, finish]) { g.beginPath(); g.moveTo(X(u0), Y(v)); g.lineTo(X(u1), Y(v)); g.stroke(); }
    g.fillStyle = '#f4f4f4'; g.font = `bold ${0.7 * S}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 0; k < n; k++) {
      const u = u0 + (u1 - u0) * (k + 0.5) / n;
      g.save(); g.translate(X(u), Y(start - 1)); g.rotate(Math.PI); g.fillText(String(rev ? k + 1 : n - k), 0, 0); g.restore();
    }
  };
  lanes(WEST.lanes[0], WEST.lanes[1], WEST.n, FLOOR.v0 + 0.5, TURF.v1, COURT.v0 + 3, COURT.v0 + 103, false);
  lanes(EAST.lanes[0], EAST.lanes[1], EAST.n, COURT.v1 + 1.5, TURF.v1, -18, 32, true);
  // 잔디 가장자리 회색 띠에 영문 학교 이름 (레인 쪽에서 읽힌다)
  g.fillStyle = 'rgba(248,248,246,.92)'; g.font = `bold ${0.95 * S}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const word = 'UNIVERSITY OF SEOUL', ww = g.measureText(word).width + 4 * S;
  // 동쪽: 남에서 북으로, 글자 위가 서쪽 / 서쪽: 북에서 남으로, 글자 위가 동쪽
  for (const [b, v0, rot] of [[EAST.border, TURF.v1 - 2, -Math.PI / 2], [WEST.border, TURF.v0 + 2, Math.PI / 2]]) {
    g.save(); g.translate(X((b[0] + b[1]) / 2), Y(v0)); g.rotate(rot);
    for (let d = 0; d < (TURF.v1 - TURF.v0 - 4) * S - ww / 2; d += ww) g.fillText(word, d, 0);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// 그물 무늬 (작은 네모)
function netTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(30,33,36,.75)'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildStadium(S, terrain, opts) {
  const group = new THREE.Group(), colliders = [], surfaces = [];
  const L = S.level, Y0 = L + 0.095;
  const local = new THREE.Matrix4().makeBasis(new THREE.Vector3(F.ux, 0, F.uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(F.vx, 0, F.vz)).setPosition(F.cx, 0, F.cz);
  // 바닥: 농구장 자리를 비운 네 조각
  const pos = [], uv = [];
  const q = (u0, u1, v0, v1) => {
    const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const i of [0, 3, 1, 1, 3, 2]) {
      const [u, v] = P[i], [x, z] = W(u, v);
      pos.push(x, Y0, z); uv.push((u - FLOOR.u0) / (FLOOR.u1 - FLOOR.u0), 1 - (v - FLOOR.v0) / (FLOOR.v1 - FLOOR.v0));
    }
  };
  q(FLOOR.u0, FLOOR.u1, COURT.v1, FLOOR.v1);
  q(FLOOR.u0, FLOOR.u1, FLOOR.v0, COURT.v0);
  q(FLOOR.u0, COURT.u0, COURT.v0, COURT.v1);
  q(COURT.u1, FLOOR.u1, COURT.v0, COURT.v1);
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  fg.computeVertexNormals();
  const floor = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }));
  floor.receiveShadow = opts.shadows;
  group.add(floor);

  // 스탠드: 단마다 바닥까지 채운 상자. 윗면은 밝은 콘크리트, 챌판은 어둡게. 걸어 올라갈 수 있다
  const solid = [], rails = [], posts = [];
  const tint = (geo, top, side) => {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.normal, a = new Float32Array(n.count * 3);
    const ct = new THREE.Color(top), cs = new THREE.Color(side);
    for (let i = 0; i < n.count; i++) { const c = n.getY(i) > 0.5 ? ct : cs; a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
    return g;
  };
  const boxUV = (u0, u1, v0, v1, y0, y1) => {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2);
    return g.applyMatrix4(local);
  };
  const minAlong = (u0, u1, v0, v1) => {
    let lo = Infinity;
    for (let a = 0; a <= 1; a += 0.1) for (let b = 0; b <= 1; b += 0.5) lo = Math.min(lo, terrain.heightAt(...W(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b)), terrain.heightAt(...W(u0 + (u1 - u0) * b, v0 + (v1 - v0) * a)));
    return lo;
  };
  const maxAlong = (u0, u1, v0, v1) => {
    let hi = -Infinity;
    for (let a = 0; a <= 1; a += 0.1) for (let b = 0; b <= 1; b += 0.5) hi = Math.max(hi, terrain.heightAt(...W(u0 + (u1 - u0) * a, v0 + (v1 - v0) * b)), terrain.heightAt(...W(u0 + (u1 - u0) * b, v0 + (v1 - v0) * a)));
    return hi;
  };
  const e = { x: F.cx, z: F.cz, tx: F.ux, tz: F.uz, nx: F.vx, nz: F.vz };
  STANDS.forEach((st, si) => {
    const across = st.up[0] !== 0, D = across ? st.u1 - st.u0 : st.v1 - st.v0, t = D / st.n;
    // 뒤 땅이 높으면 단을 높여 닿게 (0.35~0.6m)
    const rise = Math.min(0.6, Math.max(0.42, (S.backs[si] + 0.3 - L) / st.n));
    let prev = L;
    for (let k = 0; k < st.n; k++) {
      // 앞에서 k 번째 단의 범위
      const a = k * t, b = (k + 1) * t;
      const r = across
        ? (st.up[0] < 0 ? { u0: st.u1 - b, u1: st.u1 - a, v0: st.v0, v1: st.v1 } : { u0: st.u0 + a, u1: st.u0 + b, v0: st.v0, v1: st.v1 })
        : { u0: st.u0, u1: st.u1, v0: st.v1 - b, v1: st.v1 - a };
      const top = Math.max(prev + 0.2, L + (k + 1) * rise, maxAlong(r.u0, r.u1, r.v0, r.v1) + 0.15);
      prev = top;
      solid.push(tint(boxUV(r.u0, r.u1, r.v0, r.v1, Math.min(L, minAlong(r.u0, r.u1, r.v0, r.v1)) - 0.6, top), '#dcdad4', '#b4b3ae'));
      surfaces.push({ e, ...r, y: top });
      // 맨 윗단 뒤 난간
      if (k === st.n - 1) {
        const ru0 = across ? (st.up[0] < 0 ? r.u0 + 0.1 : r.u1 - 0.1) : r.u0, ru1 = across ? ru0 : r.u1;
        const rv0 = across ? r.v0 : r.v0 + 0.1, rv1 = across ? r.v1 : rv0;
        const len = Math.hypot(ru1 - ru0, rv1 - rv0);
        rails.push(boxUV(Math.min(ru0, ru1) - 0.03, Math.max(ru0, ru1) + 0.03, Math.min(rv0, rv1) - 0.03, Math.max(rv0, rv1) + 0.03, top + 1.05, top + 1.1));
        for (let s = 0; s <= len; s += 2.5) {
          const pu = ru0 + (ru1 - ru0) * s / len, pv = rv0 + (rv1 - rv0) * s / len;
          posts.push(boxUV(pu - 0.03, pu + 0.03, pv - 0.03, pv + 0.03, top, top + 1.1));
          const [x, z] = W(pu, pv); colliders.push({ x, z, r: 0.25, h: 1.1 });
        }
      }
    }
  });

  // 골대 뒤 그물 울타리 (농구장과 사이, 아래는 어두운 판), 남쪽 끝도 낮게
  const panels = [], nets = [], poles = [];
  const fence = (v, u0, u1, ph, nh) => {
    panels.push(boxUV(u0, u1, v - 0.08, v + 0.08, L - 0.3, L + ph));
    const [ax, az] = W(u0, v), [bx, bz] = W(u1, v), len = u1 - u0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([ax, L + ph, az, bx, L + ph, bz, bx, L + nh, bz, ax, L + ph, az, bx, L + nh, bz, ax, L + nh, az], 3));
    const ru = len / 0.12, rv = (nh - ph) / 0.12;
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, ru, 0, ru, rv, 0, 0, ru, rv, 0, rv], 2));
    g.computeVertexNormals(); nets.push(g);
    for (let u = u0; u <= u1 + 0.01; u += len / Math.round(len / 5)) {
      poles.push(boxUV(u - 0.07, u + 0.07, v - 0.07, v + 0.07, L, L + nh + 0.2));
    }
    for (let u = u0; u <= u1; u += 0.9) { const [x, z] = W(u, v); colliders.push({ x, z, r: 0.2, h: ph }); }
  };
  fence(-48, WEST.lanes[1] + 0.5, EAST.lanes[1], 2.4, 7);
  fence(47.6, WEST.lanes[1] + 0.5, EAST.lanes[1], 1.2, 5.5);
  // 축구 골대 (7.32 x 2.44) 와 그물
  const goal = [], gnet = [];
  for (const s of [-1, 1]) {
    const v = s * (TURF.v1 - 0.8), back = v + s * 1.6;
    for (const u of [-3.66, 3.66]) {
      goal.push(boxUV(u - 0.06, u + 0.06, v - 0.06, v + 0.06, L, L + 2.44));
      const [x, z] = W(u, v); colliders.push({ x, z, r: 0.15, h: 2.44 });
    }
    goal.push(boxUV(-3.72, 3.72, v - 0.06, v + 0.06, L + 2.38, L + 2.5));
    // 그물: 뒤판과 옆판, 윗판
    const P = (u, vv, y) => { const [x, z] = W(u, vv); return [x, y, z]; };
    const quad = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 60, 0, 60, 20, 0, 0, 60, 20, 0, 20], 2)); g.computeVertexNormals(); gnet.push(g); };
    quad(P(-3.66, back, L), P(3.66, back, L), P(3.66, back, L + 1.6), P(-3.66, back, L + 1.6));
    quad(P(-3.66, v, L + 2.44), P(3.66, v, L + 2.44), P(3.66, back, L + 1.6), P(-3.66, back, L + 1.6));
    for (const u of [-3.66, 3.66]) quad(P(u, v, L), P(u, back, L), P(u, back, L + 1.6), P(u, v, L + 2.44));
  }

  const add = (list, mat, cast = true) => {
    if (!list.length) return;
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { if (!mat.vertexColors && g.attributes.color) g.deleteAttribute('color'); if (!mat.map && g.attributes.uv) g.deleteAttribute('uv'); return g; })), mat);
    m.castShadow = opts.shadows && cast; m.receiveShadow = opts.shadows; group.add(m);
  };
  add(solid, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  const metal = new THREE.MeshStandardMaterial({ color: '#2f3337', roughness: 0.5, metalness: 0.4 });
  add([...rails, ...posts, ...poles], metal);
  add(panels, new THREE.MeshStandardMaterial({ color: '#3a3e43', roughness: 0.7 }));
  add(goal, new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.4 }));
  const nt = netTexture();
  add(nets, new THREE.MeshStandardMaterial({ map: nt, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 }), false);
  add(gnet, new THREE.MeshStandardMaterial({ map: nt, color: '#ffffff', transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 }), false);

  // 걸을 수 있는 면의 둘레 상자 (출입구 단과 같은 형식)
  for (const s of surfaces) {
    const P = [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]].map(([u, v]) => W(u, v));
    s.minx = Math.min(...P.map((p) => p[0])); s.maxx = Math.max(...P.map((p) => p[0]));
    s.minz = Math.min(...P.map((p) => p[1])); s.maxz = Math.max(...P.map((p) => p[1]));
  }
  return { group, colliders, surfaces };
}
