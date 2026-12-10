// 현수막 게시대 (사용자 2026-12: "대강당과 21세기관 사이 광장에는 현수막들을 거는 곳도 있어", "실제 위치로 확인된 것들만",
// "보통은 3단, 4단"). 근거: 서울시립대신문 2009.12.7 '현수막 게시대 운영' — "정문 앞, 대강당 앞, 21C관 앞(2개), 언무관 뒷길,
// 제1공학관 등 5개 지역에 6개". 사용자와 기사가 함께 확인한 광장의 셋만 둔다 (대강당 앞 하나, 21세기관 앞 둘).
// 광장 안 정확한 자리는 사진이 없어, 걷는 길을 막지 않는 광장 가장자리에서 광장 쪽을 보게 세운다
// (21세기관 1층 통로 z -15..-9 는 비킨다). 항공사진의 대강당 앞 막대 둘은 그림자가 짧은 낮은 화단, 벤치라 게시대가 아니다.
// 쇠기둥 둘 사이에 가로 현수막(폭 5.4m, 칸 높이 0.9m)을 3~4단으로, 양면. 현수막 글은 아래 TEXTS.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const FRAMES = [
  { at: [-29.6, -26.0], dir: [0, 1], tiers: 4 }, // 21세기관 앞 (광장 서쪽 가, 북쪽)
  { at: [-29.6, 3.0], dir: [0, 1], tiers: 4 },   // 21세기관 앞 (광장 서쪽 가, 남쪽)
  { at: [-7.8, -6.0], dir: [0, 1], tiers: 3 },   // 대강당 앞 (서쪽 현관 앞 벽돌 띠 북쪽 끝, 광장 쪽을 본다)
  // 정문 앞 (기사의 '정문 앞'): 2026-07 카카오 로드뷰 (-353.0, -16.9) 에서 본 정문 남쪽 동쪽 일방 길 서쪽의 큰 게시대, 파란 틀
  // (사용자 2026-12-09 "웅 다 반영해줘": 지도 디테일 제안 #24). 자리와 단 수는 사진 어림 (±3m). 길을 따라 서서 길(동쪽)을 본다
  { at: [-355.6, -13.0], dir: [0.6, 0.8], tiers: 4, color: '#2f5fa8', keep: true },
];
// 나무·가로등이 게시대 위에 서지 않게 (world.js keepOut): 길가에 선 것만 (광장 셋은 포장 위라 필요 없다)
export const BANNER_KEEP = FRAMES.filter((F) => F.keep).map(({ at: [x, z], dir: [dx, dz] }) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + dx * 3.1 * a - dz * 0.6 * b, z + dz * 3.1 * a + dx * 0.6 * b]));

// 현수막 글 (2026-12 요청: "거기에 동아리나 기타 정보"). 광장 칸이 11개(3+4+4)라 11장, 아래 banner() 의 (k * 7) % 11 로 한 번씩 걸린다 (정문 앞 넷은 되풀이).
// 동아리 모집: 학교 누리집 동아리 현황(이름, 소개, 동아리방). 색은 분과 색 (content.js CLUB_BRANCHES)
// 안내: 인향제 = 학교 누리집 축제 안내(매년 9월 경, 60여 개 동아리), 천원의 아침밥 = 동대문신문(2023 시작), 박람회·맛집 수첩 = 게임 안내
const TEXTS = [
  ['미지림 신입부원 모집 · 클래식 기타 동아리 · 학생회관 326호', '#2f6fb3', '#ffffff'],
  ['산악부 AMI 신입부원 모집 · 학생회관 339호', '#3f7f4a', '#ffffff'],
  ['동아리 박람회 · 자주터 · 언제든 가입해요', '#f2c14e', '#2b2f36'],
  ['UOStar 신입부원 모집 · 천체관측·천문학 동아리 · 학생회관 337호', '#c0563a', '#ffffff'],
  ['QUIPU 신입부원 모집 · IT 학술 동아리 · 학생회관 342호', '#5b4aa8', '#ffffff'],
  ['인향제 · 매년 9월, 60여 개 동아리가 여는 동아리 축제', '#ffffff', '#1f4f9a'],
  ['R.A.H 신입부원 모집 · 스트릿 댄스 동아리 · 학생회관 B109호', '#2f6fb3', '#f2c14e'],
  ['아마축구부 신입부원 모집 · 중앙 축구 동아리 · 미래관 B207호', '#3f7f4a', '#f2f2f0'],
  ['천원의 아침밥 · 학생회관 1층 학생식당', '#ffffff', '#c0392b'],
  ['하늘시 신입부원 모집 · 국궁 동아리 · 학생회관 341호', '#7e2a1c', '#f6e7c8'],
  ['동네 맛집·카페·술집 100여 곳 · 맛집 수첩을 채워 보세요 (도장판 B)', '#2b2f36', '#f2c14e'],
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
  const steel = new Map(), cloth = []; // 틀 색마다 쇠 도형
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
  let S = null;
  const post = (x, z, h, r = 0.06) => { const y = H(x, z); S.push(new THREE.BoxGeometry(r * 2, h, r * 2).translate(x, y + h / 2 - 0.05, z)); props.push({ x, z, r: r + 0.06, h: 1.2 }); return y; };
  const rail = (ax, az, bx, bz, y) => {
    const L = Math.hypot(bx - ax, bz - az);
    S.push(new THREE.BoxGeometry(L, 0.06, 0.06).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-(bz - az), bx - ax)).setPosition((ax + bx) / 2, y, (az + bz) / 2)));
  };
  for (const F of FRAMES) {
    const col = F.color || '#56606b';
    if (!steel.has(col)) steel.set(col, []);
    S = steel.get(col);
    const [x, z] = F.at, [dx, dz] = F.dir, w = 5.4, hw = w / 2 + 0.1, top = F.tiers + 1.3;
    const ya = post(x - dx * hw, z - dz * hw, top, 0.07), yb = post(x + dx * hw, z + dz * hw, top, 0.07), y0 = Math.min(ya, yb);
    for (let s = 0; s < F.tiers; s++) {
      const yc = y0 + 1.35 + s * 1.0;
      rail(x - dx * hw, z - dz * hw, x + dx * hw, z + dz * hw, yc + 0.5);
      banner(x, yc, z, dx, dz, w, 0.88);
    }
    rail(x - dx * hw, z - dz * hw, x + dx * hw, z + dz * hw, y0 + 1.35 - 0.5);
    S.push(new THREE.BoxGeometry(w + 0.5, 0.12, 0.2).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx)).setPosition(x, y0 + top, z))); // 갓
  }
  for (const [col, list] of steel) {
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: 0.4 }));
    m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; m.name = '게시대'; group.add(m);
  }
  if (cloth.length) {
    const m = new THREE.Mesh(mergeGeometries(cloth), new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.85 }));
    m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; m.name = '현수막'; group.add(m);
  }
  return { group, props };
}
