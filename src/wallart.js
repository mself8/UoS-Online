// 면마다 사진에 맞춘 창과 벽 그림 (building_overrides 의 blank, windows, mural).
//   blank   'all' 또는 ['S', 'W', ...]: 그 방향 면은 1층 위를 창 없는 민벽으로 (world.js 가 민벽 띠로 그린다)
//   windows [{ face, from, to, cols, floors, w, h }]: 민벽 위에 낱개 창. from/to 는 바깥에서 면을 볼 때 왼쪽 끝 0 ~ 오른쪽 끝 1,
//           floors 는 층 번호(1층 = 0) 목록, w/h 는 창 크기(m)
//   mural   [{ face, from, to, y0, y1, kind: 'eagle' | 'text', lines }]: 흰 그림 판. y0/y1 은 1층 바닥 위 높이(m)
// 그림은 사진을 따라 코드로 그린 단순한 선 그림이다 (사진 파일은 쓰지 않는다).
import * as THREE from 'three';

const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0], NE: [0.7071, -0.7071], NW: [-0.7071, -0.7071], SE: [0.7071, 0.7071], SW: [-0.7071, 0.7071] };
export function faceMatch(spec, nx, nz) {
  if (!spec) return false;
  if (spec === 'all') return true;
  return spec.some((f) => { const d = DIRS[f]; return d && nx * d[0] + nz * d[1] > 0.64; });
}

// 방향에 맞는 가장 긴 벽: 바깥에서 볼 때 왼쪽 끝 L, 오른쪽 끝 R, 바깥 법선 n
function wallOf(pts, face) {
  const d = DIRS[face];
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.5) continue;
    const nx = (z1 - z0) / len, nz = -(x1 - x0) / len;
    if (nx * d[0] + nz * d[1] < 0.64) continue;
    if (!best || len > best.len) best = { L: [x1, z1], R: [x0, z0], n: [nx, nz], len };
  }
  return best;
}

function eagleCanvas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.strokeStyle = '#f4f2ee'; g.fillStyle = '#f4f2ee'; g.lineCap = 'round'; g.lineJoin = 'round';
  // 위로 넓게 편 두 날개 (V 자): 깃털 선 여러 개가 어깨에서 위·바깥으로 휘어 끝이 갈라진다
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const t = k / 6;
      g.lineWidth = 13 - k;
      g.beginPath();
      g.moveTo(256 + s * 26, 290 - k * 4);
      g.bezierCurveTo(256 + s * (70 + t * 40), 250 - t * 30, 256 + s * (120 + t * 60), 150 - t * 40, 256 + s * (110 + t * 135), 20 + t * 150);
      g.stroke();
    }
  }
  // 몸통과 꼬리
  g.lineWidth = 14;
  g.beginPath(); g.moveTo(256, 300); g.lineTo(256, 420); g.stroke();
  for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(256, 410); g.lineTo(256 + s * 30, 480); g.stroke(); }
  // 머리와 부리 (아래를 본다)
  g.beginPath(); g.arc(256, 330, 30, 0, Math.PI * 2); g.lineWidth = 12; g.stroke();
  g.beginPath(); g.moveTo(240, 352); g.quadraticCurveTo(256, 390, 272, 352); g.closePath(); g.fill();
  return c;
}
function textCanvas(lines) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256 * lines.length;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f2ee'; g.textBaseline = 'middle';
  g.font = '600 150px "Helvetica Neue", Arial, sans-serif';
  lines.forEach((t, i) => g.fillText(t, 20, 128 + i * 256));
  return c;
}

// b: 건물, pts: 반시계로 맞춘 윤곽, base: 1층 바닥 높이, fh: 층 높이
export function buildWallArt(b, pts, base, fh, opts = {}) {
  const group = new THREE.Group();
  const glassM = new THREE.MeshStandardMaterial({ color: (b.facade && b.facade.glass && b.facade.glass[0]) || '#262e36', roughness: 0.2, metalness: 0.3 });
  const frameM = new THREE.MeshStandardMaterial({ color: '#3a3c3e', roughness: 0.6 });
  const plane = (W, w, x0, x1, ya, yb, off, mat) => {
    const t = [(W.R[0] - W.L[0]) / W.len, (W.R[1] - W.L[1]) / W.len];
    const P = (s, y) => [W.L[0] + t[0] * s + W.n[0] * off, y, W.L[1] + t[1] * s + W.n[1] * off];
    const g = new THREE.BufferGeometry();
    const a = P(x0, ya), bq = P(x1, ya), c = P(x1, yb), d = P(x0, yb);
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...bq, ...c, ...a, ...c, ...d], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = !!opts.shadows; return m;
  };
  for (const w of b.windows || []) {
    const W = wallOf(pts, w.face);
    if (!W) continue;
    for (let k = 0; k < (w.cols || 1); k++) {
      const s = W.len * (w.from + (w.to - w.from) * (k + 0.5) / (w.cols || 1));
      for (const f of w.floors) {
        const ya = base + f * fh + (fh - w.h) * 0.55, yb = ya + w.h;
        group.add(plane(W, null, s - w.w / 2 - 0.08, s + w.w / 2 + 0.08, ya - 0.08, yb + 0.08, 0.02, frameM));
        group.add(plane(W, null, s - w.w / 2, s + w.w / 2, ya, yb, 0.035, glassM));
      }
    }
  }
  for (const m of b.mural || []) {
    const W = wallOf(pts, m.face);
    if (!W) continue;
    const cv = m.kind === 'eagle' ? eagleCanvas() : textCanvas(m.lines || ['']);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, roughness: 0.8, depthWrite: false });
    group.add(plane(W, null, W.len * m.from, W.len * m.to, base + m.y0, base + m.y1, 0.04, mat));
  }
  return group;
}
