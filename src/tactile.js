// 횡단보도 진입부 점자블록 (docs/보수공사.md '도로, 인도, 계단 디테일').
// 근거: 서울시는 보도 정비 때 횡단보도 턱을 1cm 로 낮추고(경사석) 진입부에 노란 점자블록을 둔다
//   (서울시 미디어허브 '20㎝→1㎝ 보도블록 걸릴 턱이 없네', 서울시 보도공사 설계 시공 매뉴얼 ver2.0).
// 게임: paths.js 가 긋는 횡단보도 가운데 경계석이 있는 차도(큰길, 캠퍼스 차도)의 양 끝 인도에, 경계석 바로 뒤
//   횡단보도 폭만큼 30cm 점형블록 두 줄. 줄 수와 띄우는 거리는 표준도를 못 봐서 어림이다.
// 경계석은 보행로가 지나는 자리에서 이미 끊겨 있다 (paths.js) = 턱 낮춤.
import * as THREE from 'three';
import { meshHeight } from './paths.js';

const BLOCK = 0.3, ROWS = 2, CURB_W = 0.18, GAP = 0.05;
// OSM 이 점자블록 없음(tactile_paving=no)으로 적은 횡단보도 점 (highway=crossing, 2025-01 입력. © OpenStreetMap contributors, ODbL):
// 이 점이 걸친 횡단보도에는 양 끝 모두 두지 않는다 (사용자 2026-12-09 "웅 다 반영해줘": 지도 디테일 제안 #12).
// 정문 관리소 앞 4876336554 (kerb=flush), 서울시립대로 정문 앞 12390427153, (-309.9, -138.0) 8720148713.
// 3274321860 (-275.5, -85.3) 은 tactile_paving=incorrect (블록은 있으나 잘못 깔림)라 그대로 둔다
const NO_TACTILE = [[-359.3, -24.8], [-411.8, -46.0], [-309.9, -138.0]];
const LIFT = 0.066; // 보도 판석(0.06)보다 위, 차도(0.075)보다 아래 (paths.js LIFT)

// 점형블록 한 장 (30cm): 노란 바탕에 6 x 6 둥근 돌기, 돌기 위는 밝게 아래는 그늘
function dotTexture() {
  const N = 96, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#c99d22'; g.fillRect(0, 0, N, N);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, N, 2); g.fillRect(0, 0, 2, N); // 블록 사이 줄눈
  const s = N / 6;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const x = (i + 0.5) * s + 1, y = (j + 0.5) * s + 1;
    g.fillStyle = 'rgba(70,50,0,.35)'; g.beginPath(); g.arc(x + 1.2, y + 1.2, s * 0.3, 0, Math.PI * 2); g.fill();
    const gr = g.createRadialGradient(x - 1.5, y - 1.5, 0.5, x, y, s * 0.3);
    gr.addColorStop(0, '#f1cf62'); gr.addColorStop(1, '#d5a92a');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, s * 0.28, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

export const TAC_STATS = {}; // 시험용: 횡단보도 수, 경계석 있는 것, 놓은 띠
// zebra: paths.js 횡단보도 { x, z, dx(차 방향), dz, half(횡단보도 폭의 절반), w(차도 폭), curb }
// walkOn(x, z): 보도·보행 광장 위인가, carOn(x, z): 차도 위인가, snowU: 눈 덮임 (world.js SEASON_U.uSnow)
export function buildTactile(zebra, terrain, { walkOn, carOn, snowU }, opts = {}) {
  const H = meshHeight(terrain), pos = [], uv = [];
  let strips = 0, curbed = 0;
  for (const c of zebra) {
    if (!c.curb) continue;
    curbed++;
    const nx = -c.dz, nz = c.dx; // 차도를 가로지르는 방향
    if (NO_TACTILE.some(([px, pz]) => Math.abs((px - c.x) * c.dx + (pz - c.z) * c.dz) < c.half + 2 && Math.abs((px - c.x) * nx + (pz - c.z) * nz) < c.w / 2 + 2)) continue;
    for (const side of [-1, 1]) {
      // 횡단보도 가운데에서 양쪽으로, 두 줄 모두 보도인 데까지만 반듯하게 (보행로가 횡단보도보다 좁으면 그 폭만큼).
      // 4장(1.2m)이 안 되면 두지 않는다 (잔디 가, 주차장)
      const at = (s, r) => { const o = side * (c.w / 2 + CURB_W + GAP + BLOCK * (r + 0.5)); return [c.x + c.dx * s + nx * o, c.z + c.dz * s + nz * o]; };
      const ok = (s) => { for (let r = 0; r < ROWS; r++) { const [x, z] = at(s, r); if (!walkOn(x, z) || carOn(x, z)) return false; } return true; };
      const n = Math.floor((2 * c.half) / BLOCK), s0 = -(n - 1) * BLOCK / 2; // 칸 가운데 자리: s0 + k * BLOCK
      let k0 = Math.floor((n - 1) / 2), k1 = k0;
      if (!ok(s0 + k0 * BLOCK)) continue;
      while (k0 > 0 && ok(s0 + (k0 - 1) * BLOCK)) k0--;
      while (k1 < n - 1 && ok(s0 + (k1 + 1) * BLOCK)) k1++;
      if (k1 - k0 + 1 < 4) continue;
      const cells = [];
      for (let k = k0; k <= k1; k++) for (let r = 0; r < ROWS; r++) cells.push(at(s0 + k * BLOCK, r));
      strips++;
      for (const [x, z] of cells) {
        const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
          const px = x + (c.dx * a + nx * b) * BLOCK / 2, pz = z + (c.dz * a + nz * b) * BLOCK / 2;
          return [px, H(px, pz) + LIFT, pz, (a + 1) / 2, (b + 1) / 2];
        });
        for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(q[k][0], q[k][1], q[k][2]); uv.push(q[k][3], q[k][4]); }
      }
    }
  }
  Object.assign(TAC_STATS, { zebra: zebra.length, curbed, strips, blocks: pos.length / 18 });
  const group = new THREE.Group();
  if (!pos.length) return { group, strips };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: dotTexture(), roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  // 눈 오는 날에는 길(paths.js)처럼 하얗게 덮인다
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnow = snowU || { value: 0 };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.95), uSnow * 0.4);');
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = !!opts.shadows; mesh.name = '점자블록';
  group.add(mesh);
  return { group, strips };
}
