// 현수막 거는 곳 (사용자 2026-12: "학교 곳곳에 현수막을 설치하는 공간들이 있으니 만들어줘",
// "대강당과 21세기관 사이 광장에는 현수막들을 거는 곳도 있어 거기에 가상의 시립대학교 홍보 현수막들을 넣어줘").
// 1) 현수막 게시대: 쇠기둥 둘 사이에 가로 현수막 세 칸 (폭 5.4m, 칸 높이 0.9m), 양면.
//    대강당 서쪽 벽돌 띠의 둘은 V-World 위성사진의 동서로 놓인 5.5m 막대 그림자 (x -7.3..-1.5, z -2.5 / 9.5) 자리.
//    나머지(정문 안, 학생회관 남쪽 대로, 중앙도서관 앞, 대학본부 앞, 자연과학관 앞)는 near 에서 가장 가까운 길 가에 길과 나란히.
// 2) 광장 현수막 줄: 광장 가운데 나무줄 동쪽의 긴 선(위성사진, x -12.5, z -38..-14)을 따라 낮은 기둥 사이 현수막.
// 현수막 글은 모두 지어낸 학교 행사, 안내 문구.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const FRAMES = [
  { at: [-4.4, -2.5], dir: [1, 0] },
  { at: [-4.6, 9.5], dir: [1, 0] },
  { near: [-356, -60] },   // 정문 들어와 로터리 북쪽
  { near: [40, -113] },    // 학생회관 남쪽 대로
  { near: [226, -163] },   // 중앙도서관 앞
  { near: [-190, -127] },  // 대학본부 앞
  { near: [-16, 87] },     // 자연과학관 앞
];
const LINES = [{ a: [-12.4, -37.5], b: [-13.1, -14.5] }];

const TEXTS = [
  ['서울시립대학교 2027학년도 신입생 여러분을 환영합니다!', '#1f4f9a', '#ffffff'],
  ['제59회 대동제 「시대, 우리」 5.20(수) ~ 5.22(금) 대운동장', '#e07a2b', '#ffffff'],
  ['중앙도서관 시험기간 열람실 24시간 개방 12.8 ~ 12.19', '#ffffff', '#1f4f9a'],
  ['2026 UOS 취업박람회 · 11.12(목) 10시 ~ 17시 · 대강당', '#2f7d4a', '#ffffff'],
  ['총학생회 선거 투표 11.24 ~ 11.26 · 모바일 투표도 됩니다', '#6a3d9a', '#ffffff'],
  ['개교 108주년 기념 학술제 「도시를 묻다」 · 10.30 미래관', '#ffffff', '#c0392b'],
  ['UOS 버스킹 페스타 · 매주 금요일 18시 자주터', '#f2c14e', '#2b2f36'],
  ['학생상담센터 「마음 쉼표」 집단상담 참여자 모집', '#5ec4c9', '#1d3b4a'],
  ['교내 전 구역 금연 · 지정 흡연구역을 이용해 주세요', '#ffffff', '#2b2f36'],
  ['환경조각학과 야외조각전 · 10.6 ~ 10.31 캠퍼스 곳곳에서', '#2b2f36', '#f2c14e'],
  ['겨울방학 해외 단기연수 참가자 모집 · 국제교류과', '#1f4f9a', '#f2f2f0'],
  ['자전거는 지정 거치대에! 캠퍼스 안전 캠페인', '#c0392b', '#ffffff'],
  ['동아리연합회 가을 정기공연 · 11.20(금) 19시 대강당', '#2f7d4a', '#f2c14e'],
  ['도시과학대학 졸업작품전 · 12.1 ~ 12.5 미래관 갤러리', '#ffffff', '#2f7d4a'],
  ['수시모집 최초합격자 등록 안내 · 입학처 누리집 확인', '#1f4f9a', '#ffffff'],
  ['헌혈 버스가 옵니다 · 11.18(수) 학생회관 앞', '#c0392b', '#ffffff'],
];

// 현수막 글 모음 (한 줄에 하나, 512px 넓이당 높이 85px: 5.4 x 0.9m 비율)
function atlas() {
  const W = 1024, RH = 170, c = document.createElement('canvas'); c.width = W; c.height = RH * TEXTS.length;
  const g = c.getContext('2d'), font = (px) => `bold ${px}px "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "Nanum Gothic", sans-serif`;
  TEXTS.forEach(([t, bg, fg], i) => {
    const y = i * RH;
    g.fillStyle = bg; g.fillRect(0, y, W, RH);
    g.strokeStyle = fg; g.globalAlpha = 0.5; g.lineWidth = 4; g.strokeRect(10, y + 10, W - 20, RH - 20); g.globalAlpha = 1;
    let px = 76; g.font = font(px);
    while (px > 30 && g.measureText(t).width > W - 70) { px -= 3; g.font = font(px); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, y + RH / 2 + 3);
    for (const x of [22, W - 22]) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(x, y + 22, 5, 0, Math.PI * 2); g.arc(x, y + RH - 22, 5, 0, Math.PI * 2); g.fill(); } // 끈 구멍
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildBanners(data, terrain, opts = {}) {
  const group = new THREE.Group(), props = [];
  const H = (x, z) => terrain.heightAt(x, z);
  const steel = [], cloth = [];
  let k = 0;
  const N = TEXTS.length;
  // 현수막 한 장: 가운데 (cx, y, cz), 가로 방향 (dx, dz), 폭 w, 높이 h, 양면 (뒷면은 글이 바로 읽히게 u 를 뒤집는다)
  const banner = (cx, y, cz, dx, dz, w, h) => {
    const i = (k++ * 7) % N, v0 = 1 - (i + 1) / N, v1 = 1 - i / N, nx = -dz, nz = dx;
    for (const side of [1, -1]) {
      const ox = nx * 0.012 * side, oz = nz * 0.012 * side, a = [cx - dx * w / 2 + ox, cz - dz * w / 2 + oz], b = [cx + dx * w / 2 + ox, cz + dz * w / 2 + oz];
      const P = side > 0 ? [[b, y - h / 2, 1, v0], [a, y - h / 2, 0, v0], [a, y + h / 2, 0, v1], [b, y + h / 2, 1, v1]] : [[a, y - h / 2, 1, v0], [b, y - h / 2, 0, v0], [b, y + h / 2, 0, v1], [a, y + h / 2, 1, v1]];
      // 앞면 법선이 n*side 쪽 (n 쪽에서 보면 a 가 왼쪽, b 가 오른쪽: 앞면은 u 0→1, 뒷면은 1→0)
      const pos = [], uv = [];
      for (const j of [0, 2, 1, 0, 3, 2]) { const [p, yy, u, v] = P[j]; pos.push(p[0], yy, p[1]); uv.push(u, v); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      cloth.push(g);
    }
  };
  const post = (x, z, h, r = 0.06) => { const y = H(x, z); steel.push(new THREE.BoxGeometry(r * 2, h, r * 2).translate(x, y + h / 2 - 0.05, z)); props.push({ x, z, r: r + 0.06, h: 1.2 }); return y; };
  const rail = (ax, az, bx, bz, y) => {
    const L = Math.hypot(bx - ax, bz - az);
    steel.push(new THREE.BoxGeometry(L, 0.06, 0.06).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-(bz - az), bx - ax)).setPosition((ax + bx) / 2, y, (az + bz) / 2)));
  };
  // 길 가 자리: near 에서 가장 가까운 길(차도, 보도) 가장자리 바깥 1.2m, 길과 나란히
  const W = { footway: 2.5, pedestrian: 4, path: 1.6, service: 4.6, residential: 6.5, tertiary: 10, unclassified: 6, living_street: 5 };
  const nearRoad = (tx, tz) => {
    let best = null;
    for (const r of data.roads) {
      if (r.area || !W[r.t] || r.hidden || r.pts.length < 2) continue;
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], ex = bx - ax, ez = bz - az, LL = ex * ex + ez * ez || 1e-9;
        const t = Math.max(0, Math.min(1, ((tx - ax) * ex + (tz - az) * ez) / LL)), px = ax + ex * t, pz = az + ez * t, d = Math.hypot(tx - px, tz - pz);
        if (!best || d < best.d) { const L = Math.sqrt(LL); best = { d, p: [px, pz], dir: [ex / L, ez / L], w: r.w || W[r.t] }; }
      }
    }
    return best;
  };
  for (const F of FRAMES) {
    let [x, z] = F.at || F.near, dir = F.dir;
    if (F.near) {
      const R = nearRoad(x, z);
      if (!R) continue;
      const nx = -R.dir[1], nz = R.dir[0], side = Math.sign((x - R.p[0]) * nx + (z - R.p[1]) * nz) || 1;
      x = R.p[0] + nx * side * (R.w / 2 + 1.2); z = R.p[1] + nz * side * (R.w / 2 + 1.2); dir = R.dir;
    }
    const [dx, dz] = dir, w = 5.4, hw = w / 2 + 0.1;
    const ya = post(x - dx * hw, z - dz * hw, 4.3, 0.07), yb = post(x + dx * hw, z + dz * hw, 4.3, 0.07), y0 = Math.min(ya, yb);
    for (let s = 0; s < 3; s++) {
      const yc = y0 + 1.35 + s * 1.0;
      rail(x - dx * hw, z - dz * hw, x + dx * hw, z + dz * hw, yc + 0.5);
      banner(x, yc, z, dx, dz, w, 0.88);
    }
    rail(x - dx * hw, z - dz * hw, x + dx * hw, z + dz * hw, y0 + 1.35 - 0.5);
    steel.push(new THREE.BoxGeometry(w + 0.5, 0.12, 0.2).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx)).setPosition(x, y0 + 4.3, z))); // 갓
  }
  for (const Ln of LINES) {
    const [ax, az] = Ln.a, [bx, bz] = Ln.b, L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, n = Math.max(1, Math.floor(L / 6));
    const seg = L / n;
    for (let s = 0; s <= n; s++) post(ax + dx * seg * s, az + dz * seg * s, 2.6, 0.045);
    for (let s = 0; s < n; s++) {
      const cx = ax + dx * seg * (s + 0.5), cz = az + dz * seg * (s + 0.5), y = Math.min(H(ax + dx * seg * s, az + dz * seg * s), H(ax + dx * seg * (s + 1), az + dz * seg * (s + 1)));
      banner(cx, y + 1.75, cz, dx, dz, seg - 0.5, Math.min(1.2, (seg - 0.5) / 6)); // 글 비율(6:1)대로
      rail(ax + dx * seg * s, az + dz * seg * s, ax + dx * seg * (s + 1), az + dz * seg * (s + 1), y + 2.42);
    }
  }
  if (steel.length) {
    const m = new THREE.Mesh(mergeGeometries(steel.map((g) => (g.index ? g.toNonIndexed() : g))), new THREE.MeshStandardMaterial({ color: '#56606b', roughness: 0.5, metalness: 0.4 }));
    m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; m.name = '게시대'; group.add(m);
  }
  if (cloth.length) {
    const m = new THREE.Mesh(mergeGeometries(cloth), new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.85 }));
    m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; m.name = '현수막'; group.add(m);
  }
  return { group, props };
}
