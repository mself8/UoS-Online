// 건물 출입구.
// 자리: OSM 출입구 점, 건물 벽에서 끝나는 보도, building_overrides.json 의 entrances 를 먼저 쓰고,
// 아무것도 없으면 가장 가까운 길을 바라보는 벽에 둔다.
// 모양: 어두운 틀의 유리문, 캐노피(주출입구엔 앞면에 건물 이름과 기둥 둘), 화강석 단과 계단.
// 주출입구 앞에는 판석 앞마당을 깔고, 길과 떨어져 있으면 가까운 길까지 보도를 잇는다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { ROAD_W } from './landscape.js';
import { meshHeight, Raster } from './paths.js';

function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function signedArea(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return a / 2;
}
// 가장 가까운 벽: 점, 거리, 벽 번호, 벽 위 위치 t(m)
function nearestWall(x, z, pts) {
  let best = { d: Infinity };
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez) || 1e-9;
    const t = Math.max(0, Math.min(L, ((x - ax) * ex + (z - az) * ez) / L));
    const px = ax + ex / L * t, pz = az + ez / L * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, i, t, L };
  }
  return best;
}

const DARK = new Set(['metalSilver', 'curtain', 'darkCurtain', 'modern', 'darkStone', 'concreteGlass', 'panelGrey', 'finsWhite']);

// ---------------------------------------------------------------- 자리 정하기
export function planEntrances(data, terrain, isBlocked) {
  const walk = new Raster(terrain, 1);
  for (const r of data.roads) {
    if (r.area) { if (r.pts.length > 3) walk.poly(r.pts); }
    else walk.line(r.pts, (ROAD_W[r.t] || 3) / 2);
  }
  const osm = data.entrances || [];
  const out = [];
  for (const b of data.buildings) {
    if (!b.campus || b.style === 'glass' || b.style === 'shed') continue;
    if (b.area < (b.name ? 120 : 400)) continue;
    const pts = signedArea(b.pts) < 0 ? b.pts.slice().reverse() : b.pts;
    // 벽 i 의 위치 t 에 문을 둘 수 있는지 보고, 되면 자리 정보를 돌려준다
    const at = (i, t, W) => {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az);
      if (L < W + 1.2) return null;
      t = Math.max(W / 2 + 0.6, Math.min(L - W / 2 - 0.6, t));
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      let nx = tz, nz = -tx;
      const x = ax + tx * t, z = az + tz * t;
      if (pointInPoly(x + nx * 0.4, z + nz * 0.4, pts)) { nx = -nx; nz = -nz; }
      // 문 앞이 다른 건물(덩어리)에 막혀 있거나 지형 밖이면 안 된다
      if (isBlocked(x + nx * 0.4, z + nz * 0.4, 0) || isBlocked(x + nx * 3, z + nz * 3, 0.6)) return null;
      if (!terrain.inBounds(x, z, 12)) return null;
      return { x, z, nx, nz, i, t };
    };
    const cand = [];
    const add = (x, z, prio, kind) => {
      const w = nearestWall(x, z, pts);
      if (w.d < 3.5 || prio === 0) cand.push({ i: w.i, t: w.t, prio, kind });
    };
    if (b.entrances) for (const [x, z] of b.entrances) add(x, z, 0, 'main');
    else {
      for (const [x, z, k] of osm) add(x, z, k === 'main' ? 1 : 2, k);
      for (const r of data.roads) {
        if (r.area || !(r.t === 'footway' || r.t === 'steps' || r.t === 'pedestrian' || r.t === 'path')) continue;
        for (const p of [r.pts[0], r.pts[r.pts.length - 1]]) add(p[0], p[1], 3, 'path');
      }
    }
    cand.sort((a, b2) => a.prio - b2.prio);
    const chosen = [];
    const max = b.area > 1500 ? 3 : 2;
    for (const c of cand) {
      if (chosen.length >= max) break;
      const W = chosen.length === 0 ? 3.6 : 2.4;
      const e = at(c.i, c.t, W);
      if (!e || chosen.some((o) => Math.hypot(o.x - e.x, o.z - e.z) < 10)) continue;
      chosen.push({ ...e, W });
    }
    // 없으면: 길이 가장 가까운 쪽 벽
    if (!chosen.length) {
      let best = null;
      for (let i = 0; i < pts.length; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az);
        if (L < 5) continue;
        for (let t = 2.4; t <= L - 2.4; t += 3) {
          const e = at(i, t, 3.6);
          if (!e) continue;
          let d = 40;
          for (let k = 2; k < 40; k++) if (walk.on(e.x + e.nx * k, e.z + e.nz * k)) { d = k; break; }
          const score = d - Math.min(L, 40) * 0.05; // 같은 거리면 긴 벽(정면)
          if (!best || score < best.score) best = { ...e, score };
        }
      }
      if (best) chosen.push({ ...best, W: 3.6 });
    }
    chosen.forEach((e, k) => out.push({
      x: e.x, z: e.z, nx: e.nx, nz: e.nz, tx: e.nz, tz: -e.nx, W: e.W, main: k === 0 && b.area >= 250,
      name: b.name, dark: DARK.has(b.style), classic: b.style === 'oldbrick' || b.style === 'stucco',
    }));
  }
  return { list: out, walk };
}

// 주출입구 앞마당과, 길에서 떨어진 출입구를 잇는 보도 (data.roads 에 더해 바닥 그림, 띠, 나무 자리에 함께 쓰인다)
export function entranceWalks(ents, walk, isBlocked) {
  const roads = [];
  const rect = (e, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [e.x + e.tx * u + e.nx * v, e.z + e.tz * u + e.nz * v]);
  for (const e of ents) {
    const depth = e.main ? 3.2 : 2.3;
    let F;
    if (e.main) {
      const fw = e.W / 2 + 3.5, fd = depth + 5;
      const poly = rect(e, -fw, fw, 0.2, fd);
      roads.push({ t: 'pedestrian', area: true, synthetic: true, pts: poly });
      walk.poly(poly);
      F = [e.x + e.nx * (fd - 0.5), e.z + e.nz * (fd - 0.5)];
    } else F = [e.x + e.nx * depth, e.z + e.nz * depth];
    // 이미 길 위면 그만
    let near = false;
    for (let k = 0; k < 9 && !near; k++) near = walk.on(F[0] + e.nx * (k % 3 - 1) * 1.5 + e.tx * (Math.floor(k / 3) - 1) * 1.5, F[1] + e.nz * (k % 3 - 1) * 1.5 + e.tz * (Math.floor(k / 3) - 1) * 1.5);
    if (near && !e.main) continue;
    if (e.main) {
      // 앞마당 앞 가장자리에서 바로 길이 닿으면 그만
      let touch = false;
      for (let k = 0; k <= 3 && !touch; k++) touch = walk.on(F[0] + e.nx * (1 + k), F[1] + e.nz * (1 + k));
      if (touch) continue;
    }
    // 가까운 길 찾기 (부채꼴로 바깥쪽부터)
    let hit = null;
    for (let rr = 2; rr <= 40 && !hit; rr += 1) {
      for (let a = 0; a <= 12 && !hit; a++) {
        for (const sgn of a ? [1, -1] : [1]) {
          const ang = sgn * a * 0.13, ca = Math.cos(ang), sa = Math.sin(ang);
          const dx = e.nx * ca - e.tx * sa, dz = e.nz * ca - e.tz * sa;
          const qx = F[0] + dx * rr, qz = F[1] + dz * rr;
          if (!walk.on(qx, qz)) continue;
          let clear = true;
          for (let s = 0.5; s < rr; s += 1) if (isBlocked(F[0] + dx * s, F[1] + dz * s, 0.4)) { clear = false; break; }
          if (clear) { hit = [qx + dx * 0.8, qz + dz * 0.8]; break; }
        }
      }
    }
    if (hit) roads.push({ t: 'footway', synthetic: true, pts: [F, hit] });
  }
  return roads;
}

// ---------------------------------------------------------------- 모양
function doorTexture() {
  // 문짝 하나 (128 x 256): 알루미늄 틀, 위쪽 고정창, 유리, 손잡이 막대
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const e = document.createElement('canvas'); e.width = 128; e.height = 256;
  const g = c.getContext('2d'), ge = e.getContext('2d');
  g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, 128, 256);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 128, 256);
  const glass = (x, y, w, h) => {
    const gr = g.createLinearGradient(x, y, x + w, y + h);
    gr.addColorStop(0, '#2b3a46'); gr.addColorStop(0.45, '#3f5566'); gr.addColorStop(0.55, '#5f7a8c'); gr.addColorStop(1, '#22303a');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    ge.fillStyle = '#ffe2b0'; ge.fillRect(x, y, w, h);
  };
  glass(10, 10, 108, 36);      // 위 고정창
  glass(10, 56, 108, 190);     // 문 유리
  g.fillStyle = '#c9cdd1'; g.fillRect(98, 120, 8, 70); // 손잡이
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  const te = new THREE.CanvasTexture(e); te.colorSpace = THREE.SRGBColorSpace; te.wrapS = THREE.RepeatWrapping;
  return { map: t, em: te };
}

function nameTexture(names) {
  const RH = 64, c = document.createElement('canvas'); c.width = 512; c.height = Math.max(64, RH * names.length);
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  names.forEach((n, i) => {
    g.font = `bold ${n.length > 8 ? 40 : 48}px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(n, 258, i * RH + RH / 2 + 2);
    g.fillStyle = '#eef0f2'; g.fillText(n, 256, i * RH + RH / 2);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, rows: names.length, RH, H: c.height };
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,226,170,1)'); gr.addColorStop(0.5, 'rgba(255,214,150,.35)'); gr.addColorStop(1, 'rgba(255,210,140,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function buildEntrances(ents, terrain, opts) {
  const H = meshHeight(terrain);
  const group = new THREE.Group();
  const stone = [], canopyL = [], canopyD = [], cols = [], frames = [], doors = [], signs = [], glows = [];
  const surfaces = [], colliders = [];
  const names = [...new Set(ents.filter((e) => e.main && e.name).map((e) => e.name))];
  const NT = names.length ? nameTexture(names) : null;
  const m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  const place = (geo, e, y) => { X.set(e.tx, 0, e.tz); Z.set(e.nx, 0, e.nz); m.makeBasis(X, Y, Z).setPosition(e.x, y, e.z); geo.applyMatrix4(m); return geo; };
  const boxAt = (e, u, v, y, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(u, 0, v); return place(g, e, y); };
  const W2 = (e, u, v) => [e.x + e.tx * u + e.nx * v, e.z + e.tz * u + e.nz * v];

  for (const e of ents) {
    const W = e.W, LW = W + (e.main ? 2.4 : 1.6), LD = e.main ? 2.4 : 1.6, rise = e.main ? 0.3 : 0.15;
    // 단: 바닥에서 가장 높은 곳보다 rise 만큼 위
    const corners = [[-LW / 2, 0.1], [LW / 2, 0.1], [-LW / 2, LD], [LW / 2, LD], [0, LD / 2]].map(([u, v]) => H(...W2(e, u, v)));
    const top = Math.max(...corners) + rise, bottom = Math.min(...corners) - 0.4;
    stone.push(boxAt(e, 0, LD / 2, (top + bottom) / 2, LW, top - bottom, LD));
    surfaces.push({ e, u0: -LW / 2, u1: LW / 2, v0: 0, v1: LD, y: top });
    // 앞 계단
    const hf = Math.min(H(...W2(e, -LW / 2, LD + 0.6)), H(...W2(e, LW / 2, LD + 0.6)), H(...W2(e, 0, LD + 0.6)));
    const n = Math.max(1, Math.min(12, Math.round((top - hf) / 0.15) - 1)), riser = (top - hf) / (n + 1), tread = 0.34;
    for (let k = 1; k <= n; k++) {
      const yk = top - k * riser, v0 = LD + (k - 1) * tread;
      stone.push(boxAt(e, 0, v0 + tread / 2, (yk + bottom) / 2, LW, yk - bottom, tread));
      surfaces.push({ e, u0: -LW / 2, u1: LW / 2, v0, v1: v0 + tread, y: yk });
    }
    // 문틀과 유리문
    const DH = 2.75;
    frames.push(boxAt(e, 0, 0.06, top + (DH + 0.25) / 2, W + 0.4, DH + 0.25, 0.14));
    const leaves = Math.round(W / 1.2);
    const dg = new THREE.PlaneGeometry(W, DH);
    const uv = dg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * leaves);
    dg.translate(0, DH / 2, 0.14);
    doors.push(place(dg, e, top));
    // 캐노피 (옛 건물은 문과 단만)
    const CW = W + (e.main ? 3.0 : 1.6), CD = e.main ? 3.3 : 1.9, CT = e.main ? 0.7 : 0.24, CY = top + 3.15;
    if (!e.classic) (e.dark ? canopyD : canopyL).push(boxAt(e, 0, CD / 2, CY + CT / 2, CW, CT, CD));
    if (e.main && !e.classic) {
      for (const s of [-1, 1]) {
        const cg = new THREE.CylinderGeometry(0.15, 0.15, CY - top, 12); cg.translate(s * (CW / 2 - 0.4), 0, CD - 0.4);
        cols.push(place(cg, e, top + (CY - top) / 2));
        const [cx, cz] = W2(e, s * (CW / 2 - 0.4), CD - 0.4);
        colliders.push({ x: cx, z: cz, r: 0.22, h: 3.5 });
      }
      // 앞면 건물 이름
      if (NT && e.name) {
        // 글자 줄(512x64)을 그대로 8:1 판에 붙인다
        const row = names.indexOf(e.name), sh = 0.56, sw = Math.min(CW - 0.2, sh * 8);
        const sg = new THREE.PlaneGeometry(sw, sh * sw / (sh * 8));
        const v1 = 1 - row * NT.RH / NT.H, v0 = v1 - NT.RH / NT.H, a = sg.attributes.uv;
        for (let k = 0; k < a.count; k++) a.setY(k, v0 + a.getY(k) * (v1 - v0));
        sg.translate(0, CY + CT / 2, CD + 0.012);
        signs.push(place(sg, e, 0));
      }
    }
    // 밤 불빛 웅덩이
    const gl = new THREE.PlaneGeometry(e.main ? 7 : 4.5, e.main ? 7 : 4.5); gl.rotateX(-Math.PI / 2); gl.translate(0, 0.02, LD / 2 + 0.6);
    glows.push(place(gl, e, top));
  }

  const add = (list, mat, cast = true) => {
    if (!list.length) return null;
    const mesh = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
    mesh.castShadow = opts.shadows && cast; mesh.receiveShadow = opts.shadows;
    group.add(mesh);
    return mesh;
  };
  add(stone, new THREE.MeshStandardMaterial({ color: '#c6c2b8', roughness: 0.85 }));
  add(canopyL, new THREE.MeshStandardMaterial({ color: '#dad7d0', roughness: 0.7 }));
  add(canopyD, new THREE.MeshStandardMaterial({ color: '#3e4349', roughness: 0.5, metalness: 0.3 }));
  add(cols, new THREE.MeshStandardMaterial({ color: '#e6e4df', roughness: 0.6 }));
  add(frames, new THREE.MeshStandardMaterial({ color: '#4e5358', roughness: 0.5, metalness: 0.3 }));
  const DT = doorTexture();
  const doorMat = new THREE.MeshStandardMaterial({ map: DT.map, emissiveMap: DT.em, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.15, metalness: 0.4 });
  add(doors, doorMat, false);
  if (NT) {
    const sm = add(signs, new THREE.MeshStandardMaterial({ map: NT.tex, transparent: true, alphaTest: 0.4, roughness: 0.3, metalness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), false);
    if (sm) sm.renderOrder = 1;
  }
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const gm = add(glows, glowMat, false);
  if (gm) { gm.receiveShadow = false; gm.visible = false; gm.renderOrder = 2; }

  const setNight = (win) => {
    doorMat.emissiveIntensity = win * 0.9;
    if (gm) { gm.visible = win > 0.05; glowMat.opacity = win * 0.6; }
  };
  // 걸을 수 있는 면 (단, 계단): 로컬 좌표 u(벽 따라), v(바깥쪽) 범위
  for (const s of surfaces) {
    const P = [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]].map(([u, v]) => W2(s.e, u, v));
    s.minx = Math.min(...P.map((p) => p[0])); s.maxx = Math.max(...P.map((p) => p[0]));
    s.minz = Math.min(...P.map((p) => p[1])); s.maxz = Math.max(...P.map((p) => p[1]));
  }
  return { group, surfaces, colliders, setNight, count: ents.length };
}

// 걸을 수 있는 면 위의 높이 (없으면 -Infinity)
export function surfaceHeight(s, x, z) {
  const dx = x - s.e.x, dz = z - s.e.z;
  const u = dx * s.e.tx + dz * s.e.tz, v = dx * s.e.nx + dz * s.e.nz;
  return u >= s.u0 && u <= s.u1 && v >= s.v0 && v <= s.v1 ? s.y : -Infinity;
}
