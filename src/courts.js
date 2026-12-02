// 테니스장과 농구장 (OSM leisure=pitch 의 sport=tennis, basketball).
// 테니스: 붉은 바깥 바닥에 초록 코트(항공사진의 하드코트 색), 흰 선, 네트, 철망 울타리(출입문 하나).
// 농구: 초록 바닥에 붉은 제한구역, 흰 선, 양 끝 골대.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight, Builder } from './paths.js';

function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function distToPoly(x, z, pts) {
  let d = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], ex = bx - ax, ez = bz - az, LL = ex * ex + ez * ez || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / LL));
    d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return d;
}

// 가장 작은 둘레 직사각형: 가운데, 긴 축 u, 짧은 축 v, 반 길이
function orientedRect(pts) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az);
    if (L < 1) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of pts) {
      const u = x * ux + z * uz, v = -x * uz + z * ux;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) best = { area, ux, uz, u0, u1, v0, v1 };
  }
  let { ux, uz } = best;
  const cu = (best.u0 + best.u1) / 2, cv = (best.v0 + best.v1) / 2;
  const cx = cu * ux - cv * uz, cz = cu * uz + cv * ux;
  let hu = (best.u1 - best.u0) / 2, hv = (best.v1 - best.v0) / 2;
  if (hv > hu) { [ux, uz] = [-uz, ux]; [hu, hv] = [hv, hu]; }
  return { cx, cz, ux, uz, vx: -uz, vz: ux, hu, hv };
}

// 철망 무늬 (마름모)
function meshTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(40,60,50,1)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildCourts(data, terrain, opts) {
  const H = meshHeight(terrain);
  const group = new THREE.Group(), colliders = [];
  const surround = new Builder(H, terrain), court = new Builder(H, terrain), lines = new Builder(H, terrain);
  const col = (h) => new THREE.Color(h);
  const C = { clay: col('#a8644e'), green: col('#4b7d5a'), bball: col('#557f66'), key: col('#9c5444'), white: col('#eeeeea') };
  const NONE = [0, 0, 0];
  const solids = { post: [], net: [], tape: [], board: [], rim: [], fence: [], rail: [] };
  const posts = [];
  const walks = data.roads.filter((r) => !r.area && ['footway', 'pedestrian', 'path', 'service', 'steps'].includes(r.t));

  const courts = data.areas.filter((a) => a.t === 'leisure=pitch' && (a.sport === 'tennis' || a.sport === 'basketball'));
  const tennis = courts.filter((a) => a.sport === 'tennis');

  for (const a of courts) {
    const R = orientedRect(a.pts);
    const P = (u, v) => [R.cx + R.ux * u + R.vx * v, R.cz + R.uz * u + R.vz * v];
    const Y = (u, v, lift) => { const [x, z] = P(u, v); return [x, H(x, z) + lift, z]; };
    // 코트 좌표 (가운데 cu, cv 기준)의 직사각형 면, 굵은 선
    const rectQ = (B, cu, cv, u0, u1, v0, v1, lift, color) => {
      const nu = Math.max(1, Math.ceil((u1 - u0) / 2.5)), nv = Math.max(1, Math.ceil((v1 - v0) / 2.5));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a0 = u0 + (u1 - u0) * i / nu, a1 = u0 + (u1 - u0) * (i + 1) / nu, b0 = v0 + (v1 - v0) * j / nv, b1 = v0 + (v1 - v0) * (j + 1) / nv;
        B.quad([[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([u, v]) => Y(cu + u, cv + v, lift)), color, NONE);
      }
    };
    const lineU = (cu, cv, v, u0, u1, t = 0.08) => rectQ(lines, cu, cv, u0, u1, v - t / 2, v + t / 2, 0.12, C.white);
    const lineV = (cu, cv, u, v0, v1, t = 0.08) => rectQ(lines, cu, cv, u - t / 2, u + t / 2, v0, v1, 0.12, C.white);
    const arc = (cu, cv, ou, r, a0, a1, t = 0.08) => {
      const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r / 0.5));
      for (let k = 0; k < n; k++) {
        const s0 = a0 + (a1 - a0) * k / n, s1 = a0 + (a1 - a0) * (k + 1) / n;
        const q = [[s0, r - t / 2], [s1, r - t / 2], [s1, r + t / 2], [s0, r + t / 2]].map(([s, rr]) => Y(cu + ou + Math.cos(s) * rr, cv + Math.sin(s) * rr, 0.12));
        lines.quad(q, C.white, NONE);
      }
    };
    const tn = a.sport === 'tennis', pal = a.palette;
    surround.polygon(a.pts, 0.1, tn ? C.clay : pal ? col(pal.surround) : C.bball, NONE);

    if (tn) {
      // 규격: 23.77 x 10.97 (단식 8.23), 서비스 라인은 네트에서 6.40
      const L = 23.77, Wd = 10.97, Ws = 8.23, sv = 6.4;
      const n = Math.max(1, Math.round((2 * R.hv) / 17.5));
      for (let k = 0; k < n; k++) {
        const cv = (k - (n - 1) / 2) * (2 * R.hv / n), cu = 0;
        rectQ(court, cu, cv, -L / 2 - 1.2, L / 2 + 1.2, -Wd / 2 - 0.9, Wd / 2 + 0.9, 0.11, C.green);
        for (const s of [-1, 1]) {
          lineV(cu, cv, s * L / 2, -Wd / 2, Wd / 2);            // 베이스라인
          lineU(cu, cv, s * Wd / 2, -L / 2, L / 2);             // 복식 사이드라인
          lineU(cu, cv, s * Ws / 2, -L / 2, L / 2);             // 단식 사이드라인
          lineV(cu, cv, s * sv, -Ws / 2, Ws / 2);               // 서비스 라인
          lineV(cu, cv, s * (L / 2 - 0.1), -0.05, 0.05, 0.2);   // 센터 마크
        }
        lineU(cu, cv, 0, -sv, sv);                              // 센터 서비스 라인
        // 네트: 기둥에서 1.07m, 가운데 0.914m
        const hw = Wd / 2 + 0.914;
        const pts = [-hw, 0, hw].map((v, i) => { const [x, z] = P(cu, cv + v); return { x, z, y: H(x, z), h: i === 1 ? 0.914 : 1.07 }; });
        for (let i = 0; i < 2; i++) {
          const A = pts[i], B = pts[i + 1];
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute([A.x, A.y + 0.05, A.z, B.x, B.y + 0.05, B.z, B.x, B.y + B.h, B.z, A.x, A.y + 0.05, A.z, B.x, B.y + B.h, B.z, A.x, A.y + A.h, A.z], 3));
          g.computeVertexNormals(); solids.net.push(g);
          const L2 = Math.hypot(B.x - A.x, B.z - A.z), tg = new THREE.BoxGeometry(L2, 0.06, 0.03);
          const ang = Math.atan2(-(B.z - A.z), B.x - A.x), mid = new THREE.Vector3((A.x + B.x) / 2, (A.y + A.h + B.y + B.h) / 2 - 0.03, (A.z + B.z) / 2);
          const tilt = Math.atan2(B.y + B.h - A.y - A.h, L2);
          tg.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ang, tilt, 'YZX')).setPosition(mid)); solids.tape.push(tg);
        }
        for (const q of [pts[0], pts[2]]) {
          const pg = new THREE.CylinderGeometry(0.045, 0.045, 1.1, 8); pg.translate(q.x, q.y + 0.55, q.z); solids.post.push(pg);
          colliders.push({ x: q.x, z: q.z, r: 0.12, h: 1.1 });
        }
      }
      // 울타리: 윤곽을 따라 3.6m 철망. 이웃 테니스장과 붙은 변은 빼고, 길에 가장 가까운 변 가운데에 문
      const pts = a.pts, FH = 3.6;
      let gate = null, gd = Infinity;
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 4) return;
        for (const w of walks) for (const [x, z] of w.pts) { const d = Math.hypot(x - mx, z - mz); if (d < gd) { gd = d; gate = i; } }
      });
      const shared = (x, z) => tennis.some((o) => o !== a && (pointInPoly(x, z, o.pts) || distToPoly(x, z, o.pts) < 1.2));
      for (let i = 0; i < pts.length; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.round(L / 3));
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2;
          const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
          if (shared((x0 + x1) / 2, (z0 + z1) / 2)) continue;
          if (i === gate && Math.abs(tm - 0.5) * L < 0.8) continue; // 출입문 자리
          const y0 = H(x0, z0), y1 = H(x1, z1), seg = Math.hypot(x1 - x0, z1 - z0);
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z0, x1, y1, z1, x1, y1 + FH, z1, x0, y0, z0, x1, y1 + FH, z1, x0, y0 + FH, z0], 3));
          const ru = seg / 0.55, rv = FH / 0.55;
          g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, ru, 0, ru, rv, 0, 0, ru, rv, 0, rv], 2));
          g.computeVertexNormals(); solids.fence.push(g);
          posts.push([x0, y0, z0]);
          if (k === n - 1) posts.push([x1, y1, z1]);
          for (let s = 0; s < seg; s += 0.9) colliders.push({ x: x0 + (x1 - x0) * s / seg, z: z0 + (z1 - z0) * s / seg, r: 0.2, h: 1.2 });
          const rg = new THREE.BoxGeometry(seg, 0.05, 0.05);
          rg.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, Math.atan2(-(z1 - z0), x1 - x0), Math.atan2(y1 - y0, seg), 'YZX')).setPosition(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2 + FH, (z0 + z1) / 2)));
          solids.rail.push(rg);
        }
      }
    } else {
      // 농구: 28 x 15 에 맞추되 땅이 작으면 줄인다
      const n = Math.max(1, Math.floor((2 * R.hu + 2) / 31));
      const L = Math.min(28, 2 * R.hu / n - 2), Wc = Math.min(15, 2 * R.hv - 2);
      for (let k = 0; k < n; k++) {
        const cu = (k - (n - 1) / 2) * (2 * R.hu / n), cv = 0;
        // 색을 칠한 코트 (대운동장 새단장): 동쪽, 서쪽 코트 색이 다르고 밝은 줄무늬
        let key = C.key;
        if (pal) {
          const base = col(P(cu, 0)[0] > R.cx ? pal.east : pal.west), light = base.clone().lerp(C.white, pal.stripe);
          for (let i = 0; i < 9; i++) { const u0 = -L / 2 - 1 + (L + 2) * i / 9; rectQ(court, cu, cv, u0, u0 + (L + 2) / 9, -Wc / 2 - 1, Wc / 2 + 1, 0.11, i % 2 ? light : base); }
          key = null; // 제한구역은 선만
        }
        for (const s of [-1, 1]) {
          lineV(cu, cv, s * L / 2, -Wc / 2, Wc / 2);
          lineU(cu, cv, s * Wc / 2, -L / 2, L / 2);
          // 제한구역 (붉은 칠)과 자유투 원
          const kd = Math.min(5.8, L / 2 - 2), kw = Math.min(4.9, Wc - 2);
          if (key) rectQ(court, cu, cv, s > 0 ? L / 2 - kd : -L / 2, s > 0 ? L / 2 : -L / 2 + kd, -kw / 2, kw / 2, 0.11, key);
          lineV(cu, cv, s * (L / 2 - kd), -kw / 2, kw / 2);
          lineU(cu, cv, -kw / 2, s > 0 ? L / 2 - kd : -L / 2, s > 0 ? L / 2 : -L / 2 + kd);
          lineU(cu, cv, kw / 2, s > 0 ? L / 2 - kd : -L / 2, s > 0 ? L / 2 : -L / 2 + kd);
          arc(cu, cv, s * (L / 2 - kd), 1.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2);
          // 3점 선 (반지름 6.75, 바구니에서)
          const bu = s * (L / 2 - 1.575), r3 = Math.min(6.75, Wc / 2 - 0.4, L / 2 - 2);
          arc(cu, cv, bu, r3, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2);
          // 골대: 기둥, 팔, 백보드, 링
          const [px, pz] = P(cu + s * (L / 2 + 1.0), cv), py = H(px, pz);
          const pg = new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8); pg.translate(px, py + 1.7, pz); solids.post.push(pg);
          colliders.push({ x: px, z: pz, r: 0.2, h: 3.4 });
          const [bx, bz] = P(cu + s * (L / 2 - 1.2), cv);
          const arm = new THREE.BoxGeometry(2.2, 0.1, 0.1);
          arm.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-R.uz, R.ux)).setPosition(new THREE.Vector3((px + bx) / 2, py + 3.3, (pz + bz) / 2))); solids.post.push(arm);
          const bd = new THREE.BoxGeometry(0.05, 1.05, 1.8);
          bd.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-R.uz, R.ux)).setPosition(new THREE.Vector3(bx, py + 3.4, bz))); solids.board.push(bd);
          const [rx, rz] = P(cu + s * (L / 2 - 1.575), cv);
          const rg = new THREE.TorusGeometry(0.23, 0.02, 6, 16); rg.rotateX(Math.PI / 2); rg.translate(rx, py + 3.05, rz); solids.rim.push(rg);
        }
        lineV(cu, cv, 0, -Wc / 2, Wc / 2);
        arc(cu, cv, 0, 1.8, 0, Math.PI * 2);
      }
    }
  }

  const flat = (offset) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: offset });
  const addB = (B, offset, order) => {
    if (!B.pos.length) return;
    const m = new THREE.Mesh(B.geometry(), flat(offset)); m.receiveShadow = opts.shadows; m.renderOrder = order; group.add(m);
  };
  addB(surround, -3.5, 0); addB(court, -4.2, 0); addB(lines, -5.5, 1); // 보도, 차도 위로
  const addS = (list, mat, cast = true) => {
    if (!list.length) return null;
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
    m.castShadow = opts.shadows && cast; m.receiveShadow = opts.shadows; group.add(m);
    return m;
  };
  const dark = new THREE.MeshStandardMaterial({ color: '#2f4438', roughness: 0.6, metalness: 0.3 });
  addS(solids.post, dark); addS(solids.rail, dark);
  addS(solids.net, new THREE.MeshStandardMaterial({ color: '#1c1f22', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), false);
  addS(solids.tape, new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.6 }), false);
  addS(solids.board, new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.4 }));
  addS(solids.rim, new THREE.MeshStandardMaterial({ color: '#d9612a', roughness: 0.5, metalness: 0.4 }), false);
  addS(solids.fence, new THREE.MeshStandardMaterial({ map: meshTexture(), color: '#ffffff', transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.7 }), false);
  if (posts.length) {
    const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 6).translate(0, 1.8, 0), dark, posts.length);
    const m = new THREE.Matrix4();
    posts.forEach(([x, y, z], i) => pm.setMatrixAt(i, m.makeTranslation(x, y, z)));
    pm.castShadow = opts.shadows; group.add(pm);
  }
  return { group, colliders, count: courts.length };
}
