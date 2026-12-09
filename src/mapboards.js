// 캠퍼스 종합안내도: 정문 관리소 앞과 후문 골목 끝, 두 곳.
// 근거: OpenStreetMap (© OpenStreetMap contributors, ODbL) tourism=information, information=map 점 둘
//   12466697578 (정문 관리소 앞), 12466702778 (후문 시대인재관 북동쪽). 2025-01-01 입력.
// 모양은 카카오 로드뷰 2026-07 사진을 참고했다 (사진은 레포에 넣지 않는다).
//   정문: 혼자 서 있는 남색 틀. 위가 둥근 흰 판에 캠퍼스 지도와 범례가 있다. 폭 약 2.5m, 높이 약 2m.
//         로터리 남쪽 횡단보도(북북동)를 본다.
//   후문: 골목 끝 흰 돌벽에 지도판이 붙어 있다. 폭 약 2.6m. 골목(북쪽)을 본다.
// 판 그림은 게임 지도 자료(캠퍼스 경계, 건물, 길)로 그린다. 두 판이 그림 한 장을 같이 쓴다 (휴대폰 메모리).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight } from './paths.js';

const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
// at: 판 가운데, face: 판 앞면이 보는 쪽 (x, z), kind: stand(혼자 선 틀) / wall(돌벽에 붙은 판)
const BOARDS = [
  { at: [-366.5, -23.4], face: [0.468, -0.884], kind: 'stand' },
  { at: [128.2, -226.2], face: [0, -1], kind: 'wall' },
];
const SIZE = { stand: { w: 2.5, h: 2.1, d: 0.3 }, wall: { w: 2.9, h: 2.0, d: 0.45 } };
// 정문 안내도 바로 옆 CCTV 기둥: 같은 로드뷰 (2026-07)에서 돔 카메라 둘을 단 회색 기둥 (사용자 2026-12-09 "웅 다 반영해줘": 지도 디테일 제안 #24).
// 자리는 판 오른쪽(앞에서 볼 때) 2.45m 로 어림, 높이 5m 도 어림
const CCTV_AT = [-368.7, -24.5];

// 나무·벤치·가로등이 판과 CCTV 기둥 위에 서지 않게 (world.js keepOut)
export const MAP_BOARD_KEEP = [...BOARDS.map(({ at: [x, z], kind }) => {
  const r = SIZE[kind].w / 2 + 0.6;
  return [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
}), [[CCTV_AT[0] - 0.6, CCTV_AT[1] - 0.6], [CCTV_AT[0] + 0.6, CCTV_AT[1] - 0.6], [CCTV_AT[0] + 0.6, CCTV_AT[1] + 0.6], [CCTV_AT[0] - 0.6, CCTV_AT[1] + 0.6]]];

// 지도 그림: 남색 바탕, 위가 둥근 흰 판, 제목, 지도(북쪽 위), 번호 범례
function mapTexture(data) {
  const W = 1024, Hc = 768, c = document.createElement('canvas'); c.width = W; c.height = Hc;
  const g = c.getContext('2d');
  g.fillStyle = '#22355e'; g.fillRect(0, 0, W, Hc);
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(36, Hc - 28); g.lineTo(36, 150); g.quadraticCurveTo(W / 2, 30, W - 36, 150); g.lineTo(W - 36, Hc - 28); g.closePath(); g.fill();
  g.fillStyle = '#22355e'; g.textBaseline = 'alphabetic'; g.textAlign = 'right';
  g.font = `800 44px ${FONT}`; g.fillText('종합안내도', W - 70, 150);
  g.font = `600 22px ${FONT}`; g.fillText('Campus Map', W - 70, 178);
  g.textAlign = 'left'; g.font = `800 30px ${FONT}`; g.fillText('서울시립대학교', 70, 160);
  // 지도 칸: 캠퍼스 경계 상자를 비율 그대로 맞춘다 (x 동쪽 = 오른쪽, z 남쪽 = 아래)
  const M = { x0: 70, y0: 196, x1: W - 70, y1: 520 };
  const cx = data.campus.map((p) => p[0]), cz = data.campus.map((p) => p[1]);
  const bx0 = Math.min(...cx), bx1 = Math.max(...cx), bz0 = Math.min(...cz), bz1 = Math.max(...cz);
  const s = Math.min((M.x1 - M.x0) / (bx1 - bx0), (M.y1 - M.y0) / (bz1 - bz0));
  const ox = M.x0 + ((M.x1 - M.x0) - (bx1 - bx0) * s) / 2, oy = M.y0 + ((M.y1 - M.y0) - (bz1 - bz0) * s) / 2;
  const P = ([x, z]) => [ox + (x - bx0) * s, oy + (z - bz0) * s];
  const poly = (pts) => { g.beginPath(); pts.forEach((p, i) => { const [u, v] = P(p); if (i) g.lineTo(u, v); else g.moveTo(u, v); }); g.closePath(); };
  g.fillStyle = '#eef2e8'; g.fillRect(M.x0, M.y0, M.x1 - M.x0, M.y1 - M.y0);
  poly(data.campus); g.fillStyle = '#cfe2bf'; g.fill(); g.strokeStyle = '#8fae7a'; g.lineWidth = 2; g.stroke();
  g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of data.roads) {
    if (r.area || r.hidden || r.pts.length < 2) continue;
    const w = { secondary: 5, tertiary: 4, residential: 3, service: 3, pedestrian: 3, footway: 1.6, steps: 1.6 }[r.t];
    if (!w) continue;
    g.lineWidth = w; g.beginPath(); r.pts.forEach((p, i) => { const [u, v] = P(p); if (i) g.lineTo(u, v); else g.moveTo(u, v); }); g.stroke();
  }
  // 건물: 캠퍼스 안 모든 건물을 분홍으로, 이름 있는 큰 건물(300㎡ 넘는 것)에 번호
  const named = new Map();
  for (const b of data.buildings) {
    if (!b.campus || b.pts.length < 3) continue;
    poly(b.pts); g.fillStyle = '#f2c5cf'; g.fill(); g.strokeStyle = '#c98f9c'; g.lineWidth = 1; g.stroke();
    if (b.name && (b.area || 0) > 300 && (!named.has(b.name) || named.get(b.name).area < b.area)) named.set(b.name, b);
  }
  const list = [...named.values()].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  g.textAlign = 'center'; g.textBaseline = 'middle';
  list.forEach((b, i) => {
    const [u, v] = P(b.c);
    g.fillStyle = '#22355e'; g.beginPath(); g.arc(u, v, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = `700 11px ${FONT}`; g.fillText(String(i + 1), u, v + 0.5);
  });
  // 범례: 번호와 건물 이름, 다섯 줄씩 세로로
  const L = { x0: 70, y0: 548, x1: W - 70, y1: Hc - 44 }, cols = 5, rows = Math.max(1, Math.ceil(list.length / cols));
  const cw = (L.x1 - L.x0) / cols, rh = Math.min(22, (L.y1 - L.y0) / rows);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `600 ${Math.floor(rh * 0.72)}px ${FONT}`;
  list.forEach((b, i) => {
    const col = Math.floor(i / rows), row = i % rows, x = L.x0 + col * cw, y = L.y0 + row * rh + rh / 2;
    g.fillStyle = '#22355e'; g.fillText(`${i + 1}  ${b.name}`, x, y);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildMapBoards(data, terrain, opts = {}) {
  const H = meshHeight(terrain), group = new THREE.Group(), props = [];
  const body = { stand: [], wall: [] }, frame = [], faces = [];
  for (const { at: [x, z], face: [fx, fz], kind } of BOARDS) {
    const S = SIZE[kind], rot = Math.atan2(fx, fz), ux = fz, uz = -fx; // 판 가로 방향 (앞에서 볼 때 오른쪽)
    let y0 = Infinity; // 비탈: 네 귀 가운데 가장 낮은 땅
    for (const a of [-1, 1]) for (const b of [-1, 1]) y0 = Math.min(y0, H(x + ux * a * S.w / 2 + fx * b * S.d / 2, z + uz * a * S.w / 2 + fz * b * S.d / 2));
    const place = (geo, dy, dz = 0) => { geo.translate(0, dy, dz); geo.rotateY(rot); geo.translate(x, y0, z); return geo; };
    body[kind].push(place(new THREE.BoxGeometry(S.w, S.h + 0.3, S.d), (S.h + 0.3) / 2 - 0.3)); // 땅속 0.3m 까지
    if (kind === 'stand') {
      faces.push(place(new THREE.PlaneGeometry(2.24, 1.68), 0.25 + 0.84, S.d / 2 + 0.006));
    } else {
      frame.push(place(new THREE.BoxGeometry(2.02, 1.54, 0.06), 0.4 + 0.71, S.d / 2 + 0.03));
      faces.push(place(new THREE.PlaneGeometry(1.9, 1.42), 0.4 + 0.71, S.d / 2 + 0.062)); // 그림 비율 4:3 그대로
    }
    for (const a of [-1, 0, 1]) props.push({ x: x + ux * a * (S.w / 2 - 0.4), z: z + uz * a * (S.w / 2 - 0.4), r: 0.4, h: S.h });
  }
  const add = (list, mat, name) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = !!opts.shadows; m.name = name; group.add(m); };
  add(body.stand, new THREE.MeshStandardMaterial({ color: '#22355e', roughness: 0.5, metalness: 0.2 }), '종합안내도 틀');
  add(body.wall, new THREE.MeshStandardMaterial({ color: '#e7e5de', roughness: 0.85 }), '종합안내도 돌벽');
  add(frame, new THREE.MeshStandardMaterial({ color: '#3a3d42', roughness: 0.5, metalness: 0.3 }), '종합안내도 판 테두리');
  add(faces, new THREE.MeshStandardMaterial({ map: mapTexture(data), roughness: 0.55 }), '종합안내도 지도');
  // CCTV 기둥: 회색 기둥 5m, 꼭대기 가로대 양 끝에 흰 집과 검은 반구 돔 카메라 둘 (한 도형, 꼭짓점 색)
  {
    const [x, z] = CCTV_AT, y = H(x, z), col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
    const parts = [col(new THREE.CylinderGeometry(0.06, 0.08, 5.0, 10).translate(0, 2.5, 0), '#80868c'), col(new THREE.BoxGeometry(0.9, 0.07, 0.07).translate(0, 4.85, 0), '#80868c')];
    for (const a of [-0.42, 0.42]) parts.push(col(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14).translate(a, 4.77, 0), '#eceae4'), col(new THREE.SphereGeometry(0.12, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(a, 4.72, 0), '#1b1d20'));
    const m = new THREE.Mesh(mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g; })).translate(x, y, z), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 }));
    m.castShadow = m.receiveShadow = !!opts.shadows; m.name = 'CCTV'; group.add(m);
    props.push({ x, z, r: 0.15 });
  }
  return { group, props };
}
