// 면마다 사진에 맞춘 창과 벽 그림 (building_overrides 의 blank, windows, mural).
//   blank   'all' 또는 ['S', 'W', ...]: 그 방향 면은 1층 위를 창 없는 민벽으로 (world.js 가 민벽 띠로 그린다)
//   windows 바깥에서 면을 볼 때 왼쪽 끝 0 ~ 오른쪽 끝 1 로 자리를 잡는 낱개 창. 두 가지로 적는다
//           { face, x0, x1, y0, y1 }: 창 하나, x 는 면 비율, y 는 1층 바닥 위 높이(m)
//           { face, from, to, cols, floors, w, h }: from~to 를 cols 칸으로 나눠 floors(1층 = 0) 마다 w x h(m) 창
//   mural   [{ face, from, to, y0, y1, kind: 'hawk' | 'text', lines, align }]: 흰 칠 그림. y0/y1 은 1층 바닥 위 높이(m)
//           hawk 는 hawk.js 의 윤곽(사진을 정면으로 펴서 딴 것), text 는 글줄마다 상자 너비에 맞춰 쓴다
import * as THREE from 'three';
import { HAWK, HAWK_ASPECT } from './hawk.js';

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

const PAINT = '#f1eee8';
const KO_FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';

// 매: 다각형 꼭짓점 사이 가운데를 지나는 2차 곡선으로 매끈하게 채운다
function hawkCanvas() {
  const W = 1024, H = Math.round(W / HAWK_ASPECT);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = PAINT;
  g.beginPath();
  for (const poly of HAWK.split('|')) {
    const p = poly.split(' ').map((v) => { const [x, y] = v.split(','); return [x * W / 1000, y * H / 1000]; });
    const n = p.length;
    if (n < 3) continue;
    const mid = (i) => { const a = p[i % n], b = p[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    g.moveTo(...mid(0));
    for (let i = 1; i <= n; i++) { const q = p[i % n], m = mid(i); g.quadraticCurveTo(q[0], q[1], m[0], m[1]); }
    g.closePath();
  }
  g.fill('evenodd');
  return c;
}

// 글자: 글자 높이를 줄 간격의 1/1.36 으로 (사진), 가장 긴 줄이 상자 너비를 꽉 채우게 가로로 맞춘다
function textCanvas(lines, aspect, align = 'left') {
  const W = 2048, H = Math.max(64, Math.round(W / aspect));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = PAINT; g.textBaseline = 'alphabetic';
  const cap = H / (1 + (lines.length - 1) * 1.36), pitch = cap * 1.36;
  const font = (px) => `600 ${px}px "Helvetica Neue", Helvetica, Arial, ${KO_FONT}`;
  g.font = font(100);
  const ink = (t) => { const m = g.measureText(t); return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; };
  const m0 = ink(lines[0]);
  const px = 100 * cap / Math.max(1, m0.a + m0.d);
  g.font = font(px);
  const ms = lines.map(ink);
  const sx = W / Math.max(...ms.map((m) => m.l + m.r));
  g.save(); g.scale(sx, 1);
  lines.forEach((t, i) => {
    const m = ms[i], w = m.l + m.r;
    const x = align === 'right' ? W / sx - w + m.l : align === 'center' ? (W / sx - w) / 2 + m.l : m.l;
    g.fillText(t, x, i * pitch + m.a);
  });
  g.restore();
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
  const win = (W, s0, s1, ya, yb) => {
    group.add(plane(W, null, s0 - 0.08, s1 + 0.08, ya - 0.08, yb + 0.08, 0.02, frameM));
    group.add(plane(W, null, s0, s1, ya, yb, 0.035, glassM));
  };
  for (const w of b.windows || []) {
    const W = wallOf(pts, w.face);
    if (!W) continue;
    if (w.y0 !== undefined) { win(W, W.len * w.x0, W.len * w.x1, base + w.y0, base + w.y1); continue; }
    for (let k = 0; k < (w.cols || 1); k++) {
      const s = W.len * (w.from + (w.to - w.from) * (k + 0.5) / (w.cols || 1));
      for (const f of w.floors) {
        const ya = base + f * fh + (fh - w.h) * 0.55, yb = ya + w.h;
        win(W, s - w.w / 2, s + w.w / 2, ya, yb);
      }
    }
  }
  for (const m of b.mural || []) {
    const W = wallOf(pts, m.face);
    if (!W) continue;
    const cv = m.kind === 'text' ? textCanvas(m.lines || [''], W.len * (m.to - m.from) / (m.y1 - m.y0), m.align) : hawkCanvas();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, roughness: 0.8, depthWrite: false });
    group.add(plane(W, null, W.len * m.from, W.len * m.to, base + m.y0, base + m.y1, 0.04, mat));
  }
  return group;
}
