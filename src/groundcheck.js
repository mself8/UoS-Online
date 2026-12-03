// 바닥 겹침 검사: 지형 위에 얇게 까는 면(길, 광장, 코트, 차선 …)이 다른 면과 같은 높이로 겹치거나
// 지형 밑으로 파묻히면 화면에서 얼룩덜룩 깨져 보인다(z-fighting). 그런 자리를 찾아 넓이와 위치를 알려 준다.
// tools/check_ground.py 가 푸시 전마다 부른다 (window.__uos.checkGround()).
//
// 방법: 장면의 메시 가운데 위를 보는 삼각형으로 지형 위 0~40cm 에 놓인 것을 모아, 0.25m 격자 점마다
//   - 겉모습(메시, 색, 무늬)이 다른 두 면이 나란한데(기울기 차 1° 안) 높이 차가 gap 보다 작으면 "겹침"
//     (비스듬히 엇갈리는 두 면은 선 하나로 만나 깨져 보이지 않는다)
//   - 면이 그려진 지형보다 above 만큼 높지 않으면 "땅 비침"
// 으로 센다. 같은 겉모습끼리 겹치는 것은 깨져 보이지 않으니 세지 않는다.
// 일부러 지형에 닿게 둔 면(물, 잔디 단 …)은 mesh.userData.noGroundCheck = true 로 뺀다.

export function checkGround(world, { res = 0.25, gap = 0.003, above = 0.006, maxLift = 0.4, top = 30 } = {}) {
  const { scene, terrain } = world;
  scene.updateMatrixWorld(true);
  const { x0, z0, step, nx, nz } = terrain;
  // 그려진 지형 높이: 지형 메시 꼭짓점 (b-c 대각선으로 나눈 삼각형)
  const th = world.groundHeights || terrain.h;
  const HT = (x, z) => {
    let fx = (x - x0) / step, fz = (z - z0) / step;
    fx = Math.min(Math.max(fx, 0), nx - 1.0001); fz = Math.min(Math.max(fz, 0), nz - 1.0001);
    const i = fx | 0, j = fz | 0, ax = fx - i, az = fz - j;
    const a = th[j * nx + i], b = th[j * nx + i + 1], c = th[(j + 1) * nx + i], d = th[(j + 1) * nx + i + 1];
    return ax + az <= 1 ? a + (b - a) * ax + (c - a) * az : d + (c - d) * (1 - ax) + (b - d) * (1 - az);
  };
  const hole = world.holeAt || (() => false);

  // 1) 바닥 삼각형 모으기
  const nameOf = (o) => { const p = []; for (let q = o; q && q !== scene; q = q.parent) if (q.name) p.unshift(q.name); return p.join('/') || o.material?.type || 'mesh'; };
  const keys = [], keyId = new Map();
  const keyOf = (s) => { if (!keyId.has(s)) { keyId.set(s, keys.length); keys.push(s); } return keyId.get(s); };
  const tri = [];  // x0 y0 z0 x1 y1 z1 x2 y2 z2 key gx gz (기울기 dy/dx, dy/dz)
  const v = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  let meshes = 0;
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.terrain || o.userData.noGroundCheck) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || (mat.transparent && !mat.depthWrite) || mat.colorWrite === false) return;
    const g = o.geometry, P = g.attributes.position;
    if (!P) return;
    const C = g.attributes.color, PT = g.attributes.pat, I = g.index, e = o.matrixWorld.elements;
    const n = I ? I.count : P.count, both = mat.side === 2;
    const name = nameOf(o), base = name + '#' + o.id + (mat.color ? ':' + mat.color.getHexString() : '');
    let used = false;
    for (let t = 0; t + 2 < n; t += 3) {
      for (let k = 0; k < 3; k++) {
        const ix = I ? I.getX(t + k) : t + k, x = P.getX(ix), y = P.getY(ix), z = P.getZ(ix);
        v[k][0] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[k][1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[k][2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      const ux = v[1][0] - v[0][0], uy = v[1][1] - v[0][1], uz = v[1][2] - v[0][2], wx = v[2][0] - v[0][0], wy = v[2][1] - v[0][1], wz = v[2][2] - v[0][2];
      const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx, L = Math.hypot(cx, cy, cz);
      if (L < 1e-8 || (both ? Math.abs(cy) : cy) < 0.85 * L) continue; // 위를 보는 면만
      const mx = (v[0][0] + v[1][0] + v[2][0]) / 3, my = (v[0][1] + v[1][1] + v[2][1]) / 3, mz = (v[0][2] + v[1][2] + v[2][2]) / 3;
      const d = my - HT(mx, mz);
      if (d < -0.05 || d > maxLift) continue;
      const ix = I ? I.getX(t) : t;
      const look = base + (C ? ':' + [C.getX(ix), C.getY(ix), C.getZ(ix)].map((c) => Math.round(c * 255)).join(',') : '') + (PT ? ':' + [PT.getX(ix), PT.getY(ix), PT.getZ(ix)].join('') : '');
      tri.push(v[0][0], v[0][1], v[0][2], v[1][0], v[1][1], v[1][2], v[2][0], v[2][1], v[2][2], keyOf(look), -cx / cy, -cz / cy);
      used = true;
    }
    if (used) meshes++;
  });

  // 2) 32m 칸으로 나눠 격자 점마다 덮은 면 높이를 모은다
  const TS = 32, NT = Math.ceil(terrain.w / TS), MT = Math.ceil(terrain.d / TS), tiles = new Map();
  const S = 12, nTri = tri.length / S;
  for (let t = 0; t < nTri; t++) {
    const o = t * S, a = Math.min(tri[o], tri[o + 3], tri[o + 6]), b = Math.max(tri[o], tri[o + 3], tri[o + 6]);
    const c = Math.min(tri[o + 2], tri[o + 5], tri[o + 8]), d = Math.max(tri[o + 2], tri[o + 5], tri[o + 8]);
    for (let j = Math.max(0, Math.floor((c - z0) / TS)); j <= Math.min(MT - 1, Math.floor((d - z0) / TS)); j++)
      for (let i = Math.max(0, Math.floor((a - x0) / TS)); i <= Math.min(NT - 1, Math.floor((b - x0) / TS)); i++) {
        const k = j * NT + i; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(t);
      }
  }
  const CN = Math.round(TS / res), MAXE = 8;
  const hs = new Float32Array(CN * CN * MAXE), ks = new Int32Array(CN * CN * MAXE), ts = new Int32Array(CN * CN * MAXE), cnt = new Uint8Array(CN * CN);
  const blocks = new Map(); // 2m 칸: 문제 점 수와 무엇끼리
  let fight = 0, poke = 0, samples = 0;
  const note = (x, z, kind, a, b) => {
    const bk = `${Math.floor(x / 2)},${Math.floor(z / 2)}`;
    let B = blocks.get(bk);
    if (!B) { B = { x: Math.floor(x / 2) * 2 + 1, z: Math.floor(z / 2) * 2 + 1, fight: 0, poke: 0, what: new Map() }; blocks.set(bk, B); }
    B[kind]++;
    const w = kind === 'fight' ? [keys[a], keys[b]].sort().join('  ×  ') : keys[a] + '  ×  지형';
    B.what.set(w, (B.what.get(w) || 0) + 1);
  };
  for (const [k, list] of tiles) {
    const ti = k % NT, tj = Math.floor(k / NT), X0 = x0 + ti * TS, Z0 = z0 + tj * TS;
    cnt.fill(0);
    for (const t of list) {
      const o = t * S;
      const ax = tri[o], ay = tri[o + 1], az = tri[o + 2], bx = tri[o + 3], by = tri[o + 4], bz = tri[o + 5], cx = tri[o + 6], cy = tri[o + 7], cz = tri[o + 8], key = tri[o + 9];
      const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(den) < 1e-9) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - X0) / res - 0.5)), i1 = Math.min(CN - 1, Math.floor((Math.max(ax, bx, cx) - X0) / res - 0.5));
      const j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - Z0) / res - 0.5)), j1 = Math.min(CN - 1, Math.floor((Math.max(az, bz, cz) - Z0) / res - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = X0 + (i + 0.5) * res, pz = Z0 + (j + 0.5) * res;
        const l1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / den, l2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / den, l3 = 1 - l1 - l2;
        if (l1 < 1e-3 || l2 < 1e-3 || l3 < 1e-3) continue; // 맞닿은 가장자리는 겹침이 아니다
        const y = l1 * ay + l2 * by + l3 * cy, c = j * CN + i, n = cnt[c];
        if (n >= MAXE) continue;
        hs[c * MAXE + n] = y; ks[c * MAXE + n] = key; ts[c * MAXE + n] = o; cnt[c] = n + 1;
      }
    }
    for (let c = 0; c < CN * CN; c++) {
      const n = cnt[c];
      if (!n) continue;
      samples++;
      const px = X0 + ((c % CN) + 0.5) * res, pz = Z0 + (Math.floor(c / CN) + 0.5) * res;
      const ground = hole(px, pz) ? -Infinity : HT(px, pz);
      let f = false, p = false;
      for (let a = 0; a < n; a++) {
        const ya = hs[c * MAXE + a], ka = ks[c * MAXE + a];
        if (!p && ya - ground < above) { p = true; poke++; note(px, pz, 'poke', ka); }
        for (let b = a + 1; b < n && !f; b++) {
          if (ks[c * MAXE + b] === ka) continue;
          const oa = ts[c * MAXE + a], ob = ts[c * MAXE + b];
          if (Math.abs(tri[oa + 10] - tri[ob + 10]) > 0.018 || Math.abs(tri[oa + 11] - tri[ob + 11]) > 0.018) continue; // 엇갈림
          if (Math.abs(hs[c * MAXE + b] - ya) < gap) { f = true; fight++; note(px, pz, 'fight', ka, ks[c * MAXE + b]); }
        }
      }
    }
  }
  const A = res * res;
  const list = (k) => [...blocks.values()].filter((B) => B[k]).sort((a, b) => b[k] - a[k]).slice(0, top)
    .map((B) => ({ x: B.x, z: B.z, fight: +(B.fight * A).toFixed(2), poke: +(B.poke * A).toFixed(2), what: [...B.what.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w) }));
  const worst = [...list('fight'), ...list('poke')];
  return {
    meshes, tris: nTri, coveredM2: Math.round(samples * A),
    fightM2: +(fight * A).toFixed(1), pokeM2: +(poke * A).toFixed(1), spots: blocks.size, worst,
  };
}
