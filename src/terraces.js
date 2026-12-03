// 넓은 광장 계단: 국토지리정보원 1:5000 수치지형도의 계단 면(N3A_C0390000) 가운데, 등고선(5m 간격)으로 만든
// 지형에는 단차가 없어 그냥 비탈로 보이던 곳. 계단 아래쪽(남쪽) 땅을 낮추고 계단을 따로 짓는다.
// 5m 지형 격자로는 곧은 단을 깎을 수 없어서, 계단 띠가 격자 한 칸(북쪽 격자 줄 zl ~ 다음 줄) 안에 들어가게 두고
//   - 북쪽 줄은 그대로(윗단), 다음 줄부터 남쪽은 낮춘다 (높이차 D, 남쪽으로 12m 에 걸쳐 원래 땅으로)
//   - 그 사이 비탈진 칸은 윗단 끝 판(원래 땅 높이)과 계단 덩어리로 덮는다.
// 계단 단 수는 고정, 높이차는 띠 깊이에 비례(챌판:디딤판 ≈ 1:3)라 깊이가 얕아지는 쪽에선 단이 낮아진다.
import * as THREE from 'three';

export const TERRACE_STAIRS = [
  // 전농관 서쪽 앞 광장의 남쪽 끝 → 자작마루 쪽 길 (사용자 2026-12: 광장에서 자작마루로 가는 길 쪽에 단차가 있어 계단).
  // 수치지형도 37705063 계단 면 UFID …C03910000000000000167 (폭 2.2m): 위(북쪽) 선은 서쪽 z -21.2 에서 동쪽 -24 로 깊어지고,
  // 아래(남쪽) 선은 z -20.2 ~ -20.6. x -337.9 ~ -298.
  {
    name: '전농관 광장 계단',
    top: [[-337.9, -21.2], [-331.8, -21.4], [-322.8, -22.0], [-316.7, -22.7], [-298.0, -24.0]],
    bot: [[-337.9, -20.5], [-320.0, -20.6], [-300.9, -20.3], [-298.0, -20.2]],
    n: 8, rise: 0.3, fadeX: 8, fadeZ: 12,
  },
];

const lerpAt = (P, x) => {
  if (x <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [x0, z0] = P[i - 1], [x1, z1] = P[i]; return z0 + (z1 - z0) * (x - x0) / (x1 - x0); }
  return P[P.length - 1][1];
};
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// 지형 메시 전에: 아래쪽 땅을 낮추고 계단 단면(x 마다)을 정한다
export function planTerraces(data, terrain) {
  const out = [];
  const { step, z0, x0, nx, nz, h } = terrain;
  for (const S of TERRACE_STAIRS) {
    const xa = Math.max(S.top[0][0], S.bot[0][0]), xb = Math.min(S.top[S.top.length - 1][0], S.bot[S.bot.length - 1][0]);
    const zTopMin = Math.min(...S.top.map((p) => p[1])), zBotMax = Math.max(...S.bot.map((p) => p[1]));
    const zl = z0 + Math.floor((zTopMin - z0) / step) * step; // 윗단 격자 줄
    if (zBotMax >= zl + step) { console.warn('계단 띠가 격자 한 칸을 넘는다:', S.name); continue; }
    // x 자리: 1m 마다 + 꺾인 점
    const xs = new Set();
    for (let x = xa; x < xb; x += 1) xs.add(+x.toFixed(2));
    for (const p of [...S.top, ...S.bot]) if (p[0] > xa && p[0] < xb) xs.add(p[0]);
    xs.add(xb);
    const cols = [...xs].sort((a, b) => a - b).map((x) => {
      const zt = lerpAt(S.top, x), zb = lerpAt(S.bot, x);
      return { x, zt, zb, D: Math.max(0, zb - zt) * S.rise, yl: terrain.heightAt(x, zl), yt: terrain.heightAt(x, zt) };
    });
    const Dat = (x) => {
      const c = Math.min(xb, Math.max(xa, x));
      let k = 1; while (k < cols.length - 1 && cols[k].x < c) k++;
      const A = cols[k - 1], B = cols[k], t = B.x > A.x ? (c - A.x) / (B.x - A.x) : 0;
      const d = A.D + (B.D - A.D) * t, off = x < xa ? xa - x : x > xb ? x - xb : 0;
      return d * (1 - smooth(off / S.fadeX));
    };
    // 낮추기: 윗단 줄 다음 줄부터, x 는 양 끝에서 fadeX, z 는 아래 선 + 3m 뒤 fadeZ 에 걸쳐 원래 땅으로
    for (let j = 0; j < nz; j++) {
      const z = z0 + j * step;
      if (z <= zl + 1e-6 || z > zBotMax + 3 + S.fadeZ) continue;
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * step;
        if (x < xa - S.fadeX || x > xb + S.fadeX) continue;
        const zb = lerpAt(S.bot, Math.min(xb, Math.max(xa, x)));
        const w = 1 - smooth((z - zb - 3) / S.fadeZ);
        h[j * nx + i] -= Dat(x) * w;
      }
    }
    // 아래 끝 높이는 낮춘 땅에서 (계단 마지막 단이 땅과 만나게). 디딤판은 고른 챌판 높이로 두되,
    // 밑 땅(격자 한 칸에 걸친 비탈)보다 낮아지는 단은 그 땅 위로 올린다
    for (const c of cols) {
      c.yb = terrain.heightAt(c.x, c.zb + 0.02);
      c.ty = [];
      for (let k = 0; k < S.n; k++) {
        const za = c.zt + (c.zb - c.zt) * k / S.n, zb2 = c.zt + (c.zb - c.zt) * (k + 1) / S.n;
        const ground = Math.max(terrain.heightAt(c.x, za), terrain.heightAt(c.x, zb2));
        c.ty.push(Math.max(c.yt - (c.yt - c.yb) * (k + 1) / S.n, ground + 0.04));
      }
    }
    const pad = 1;
    const keep = [[xa - pad, zl - pad], [xb + pad, zl - pad], [xb + pad, zBotMax + pad], [xa - pad, zBotMax + pad]];
    out.push({ S, xa, xb, zl, cols, keep });
  }
  return out.length ? out : null;
}

// 계단 덩어리와 윗단 끝 판. 걸을 수 있는 면(띠마다 네모)을 같이 돌려준다
export function buildTerraces(P, opts = {}) {
  const group = new THREE.Group(), surfaces = [];
  if (!P) return { group, surfaces };
  const lin = (c) => new THREE.Color(c);
  const stone = new THREE.MeshStandardMaterial({ color: lin('#c4c0b6'), roughness: 0.85 });
  const slab = new THREE.MeshStandardMaterial({ color: lin('#bdb8ae'), roughness: 0.9 });
  for (const T of P) {
    const { S, cols, zl } = T, n = S.n;
    const sp = [], ss = []; // 계단, 판 (위치 배열)
    const tri = (arr, a, b, c) => arr.push(...a, ...b, ...c);
    const quad = (arr, a, b, c, d) => { tri(arr, a, b, c); tri(arr, a, c, d); };
    // x 마다 단면: [z, y] 점들 (북 → 남). 판(윗단 끝) 다음에 n 단
    const prof = (c) => {
      const pts = [], base = Math.min(c.yb, c.yt - c.D) - 0.4;
      const dz = (c.zb - c.zt) / n;
      pts.push([c.zt, c.yt]);
      for (let k = 0; k < n; k++) {
        const y = c.ty[k], za = c.zt + dz * k, zb2 = c.zt + dz * (k + 1);
        pts.push([za, y], [zb2, y]); // 챌판 아래 끝, 디딤판 앞 끝
      }
      return { pts, base };
    };
    for (let i = 1; i < cols.length; i++) {
      const A = cols[i - 1], B = cols[i], pa = prof(A), pb = prof(B);
      // 윗단 끝 판: 원래 땅 높이 (북쪽 격자 줄 → 계단 위 끝), 살짝 띄움
      const L = 0.05;
      quad(ss, [A.x, A.yl + L, zl], [A.x, A.yt + L, A.zt], [B.x, B.yt + L, B.zt], [B.x, B.yl + L, zl]);
      // 계단: 단면 점을 이어 띠 (챌판은 세로, 디딤판은 가로)
      for (let k = 1; k < pa.pts.length; k++) {
        const [za0, ya0] = pa.pts[k - 1], [za1, ya1] = pa.pts[k], [zb0, yb0] = pb.pts[k - 1], [zb1, yb1] = pb.pts[k];
        quad(sp, [A.x, ya0 + L, za0], [A.x, ya1 + L, za1], [B.x, yb1 + L, zb1], [B.x, yb0 + L, zb0]);
      }
      // 맨 아래 단 앞면 (땅 밑까지)
      const [zaE, yaE] = pa.pts[pa.pts.length - 1], [zbE, ybE] = pb.pts[pb.pts.length - 1];
      quad(sp, [A.x, yaE + L, zaE], [A.x, pa.base, zaE], [B.x, pb.base, zbE], [B.x, ybE + L, zbE]);
      // 걸을 수 있는 면: 판(기운 면), 단마다
      const e = { x: A.x, z: 0, tx: 1, tz: 0, nx: 0, nz: 1 }, u1 = B.x - A.x;
      const box = (v0, v1) => ({ minx: A.x - 1, maxx: B.x + 1, minz: v0 - 1, maxz: v1 + 1 });
      const zt = Math.min(A.zt, B.zt), zb = Math.max(A.zb, B.zb);
      surfaces.push({ e, u0: 0, u1, v0: zl, v1: zt, y: (A.yl + B.yl) / 2 + L, y1: (A.yt + B.yt) / 2 + L, ...box(zl, zt) });
      for (let k = 0; k < n; k++) {
        const v0 = zt + (zb - zt) * k / n, v1 = zt + (zb - zt) * (k + 1) / n;
        surfaces.push({ e, u0: 0, u1, v0, v1, y: (A.ty[k] + B.ty[k]) / 2 + L, ...box(v0, v1) });
      }
    }
    // 양 끝 옆면 (단면 → 밑)
    for (const [c, s] of [[cols[0], -1], [cols[cols.length - 1], 1]]) {
      const p = prof(c);
      for (let k = 1; k < p.pts.length; k++) {
        const [z0_, y0] = p.pts[k - 1], [z1, y1] = p.pts[k];
        const q = [[c.x, y0 + 0.05, z0_], [c.x, y1 + 0.05, z1], [c.x, p.base, z1], [c.x, p.base, z0_]];
        if (s > 0) quad(sp, ...q); else quad(sp, q[0], q[3], q[2], q[1]);
      }
    }
    for (const [arr, mat, nm] of [[sp, stone, '계단'], [ss, slab, '윗단']]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.name = `${S.name} ${nm}`;
      m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows;
      group.add(m);
    }
  }
  return { group, surfaces };
}
