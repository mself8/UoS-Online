// 회기역 1·2번 출구 에스컬레이터 (사용자 2026-12-08 "에스컬레이터도 구현해 줬으면 좋겠어 1출 2출").
// 자리: OSM subway_entrance 1번 (-166,-755)·2번 (-94,-735) 가까이, 역 건물(OSM 328800337, 선로 위 역사) 벽을 따라 오른다.
//   2번 = 남쪽 벽. 빵샘제빵소 앞 횡단보도를 건너 올라온 골목 끝에서 서쪽으로 오른다 (사용자 "횡단보도 건너면 바로 그 골목이 회기역 가는 길").
//   1번 = 북쪽 벽 (회기로 쪽). 동쪽으로 오른다.
// 생김새·크기는 게임 값: 벽 쪽 계단 한 줄 + 바깥쪽 오르는 에스컬레이터 한 줄, 위 층계참과 유리문, 아래 출구 번호 안내판.
// 덮개는 사진대로 (Commons "Korail-Hoegi-station-entrance-1/2-20191023", 2019, CC BY-SA 4.0): 오르는 길을 바깥쪽 유리벽(검은 살대 격자)과
//   밝은 회베이지 금속 지붕이 통째로 감싼다. 지붕은 벽 쪽이 높고 바깥 가로 둥글게 떨어지며, 그 아래 가에 밝은 띠가 길게 붙는다.
//   아래 끝에는 덮개보다 크고 높은 아치 지붕(바깥으로 열린 반원 틀, 두 기둥)이 붙어 길에서 그 밑으로 들어간다. 에스컬레이터 줄에 서 있으면 위로 실어 나른다 (belt → player.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const EXITS = [
  { no: 2, w0: [-67.6, -750.1], w1: [-107.6, -724.1], s0: 24.0, board: -8, bay: [-3.8, -19.8] }, // 벽 꼭짓점 두 개 (오르는 쪽으로), 아래 끝이 w0 에서 몇 m
  { no: 1, w0: [-157.8, -746.9], w1: [-133.6, -762.1], s0: 1.5 },
];
const RISE = 3.6, FLAT0 = 1.0, RUN = RISE / Math.tan(Math.PI / 6), LAND = 1.8, LEN = FLAT0 + RUN + LAND; // 30° 기울기
const STAIR = [0, 2.1], DIV = [2.1, 2.3], ESC = [2.3, 3.4], OUT = 3.6; // 벽에서 바깥쪽으로 (m)
const SPEED = 0.6, STEP = 0.4, MOVE0 = 0.5, MOVE1 = FLAT0 + RUN + 0.6; // 디딤판이 움직이는 구간 (v)
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// 출구 번호: 노란 네모 안 검은 숫자 + 역 이름
const signTex = (no) => canvasTex(512, 160, (x, w, h) => {
  x.fillStyle = '#1d3b6e'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#f7c600'; x.fillRect(18, 18, h - 36, h - 36);
  x.fillStyle = '#111'; x.font = `900 100px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(no), 18 + (h - 36) / 2, h / 2 + 6);
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `800 62px ${FONT}`; x.fillText('회기역', h + 8, h / 2 - 16);
  x.font = `600 30px ${FONT}`; x.fillStyle = '#cfe0ff'; x.fillText(`Hoegi · ${no}번 출구`, h + 10, h / 2 + 38);
});
// 역 이름 간판 (Commons "Korail-Hoegi-station-entrance-2-20191023-112402", 2019): 2번 출구 계단 오른쪽 (오르는 쪽 반대, 계단 아래 끝에서 8m 남짓),
//   1층 트인 기둥칸 위 벽 꼭대기. 짙은 초록 판에 흰 글씨 "회기역 / Hoegi Station | 回基驛 / (경희대앞)", 그 뒤 연한 회청색 받침판.
//   초록 판 윗부분은 벽 꼭대기 위로 솟는다. 받침판 아래쪽의 코레일 표지는 넣지 않았다
const boardTex = () => canvasTex(1024, 330, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1d3f3a'); g.addColorStop(0.5, '#2a5a52'); g.addColorStop(1, '#1b3a35'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#c9d2cf'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10);
  x.fillStyle = '#f4f6f4'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `800 120px ${FONT}`; x.fillText('회 기 역', w / 2, 92);
  x.fillRect(w / 2 - 300, 162, 600, 4);
  x.font = `700 62px ${FONT}`; x.fillText('Hoegi Station | 回基驛', w / 2, 212);
  x.font = `700 56px ${FONT}`; x.fillText('(경희대앞)', w / 2, 284);
});
// 2번 출구 옆 1층 트인 기둥칸 (같은 사진 112252·112402): 계단 아래 끝 아치 바로 옆부터 굵은 네모 기둥 셋이 받친 1층 통로가 길 쪽으로 트여 있고,
//   안은 어둡다 (천장 형광등 줄, 안쪽 벽 아래 유리문·창 줄). 벽 앞에 안쪽 모습을 그린 판을 붙이고 기둥을 세운다 (안으로 걸어 들어가지는 못한다)
const BAYH = 3.0;
const bayTex = (len) => canvasTex(1024, 200, (x, w, h) => {
  const c = x.createLinearGradient(0, 0, 0, h * 0.22); c.addColorStop(0, '#24272b'); c.addColorStop(1, '#34383d'); x.fillStyle = c; x.fillRect(0, 0, w, h * 0.22);
  x.fillStyle = '#e9f1f5'; const n = Math.round(len / 2.2);
  for (let i = 0; i < n; i++) { const cx = (i + 0.5) * w / n; x.fillRect(cx - 22, h * 0.07, 44, 4); x.fillRect(cx - 16, h * 0.16, 32, 3); }
  const b = x.createLinearGradient(0, h * 0.22, 0, h * 0.82); b.addColorStop(0, '#1a1d21'); b.addColorStop(1, '#2c3136'); x.fillStyle = b; x.fillRect(0, h * 0.22, w, h * 0.6);
  x.fillStyle = '#2a4f86'; x.fillRect(w * 0.58, h * 0.33, w * 0.12, h * 0.07); // 안쪽 파란 안내판
  const m = Math.round(len / 1.4);
  for (let i = 0; i < m; i++) { const x0 = i * w / m; x.fillStyle = '#56707e'; x.fillRect(x0 + 4, h * 0.48, w / m - 8, h * 0.32); x.fillStyle = 'rgba(210,230,240,.25)'; x.fillRect(x0 + 6, h * 0.5, 6, h * 0.28); }
  x.fillStyle = '#8f979c'; x.fillRect(0, h * 0.46, w, 3);
  const f = x.createLinearGradient(0, h * 0.82, 0, h); f.addColorStop(0, '#5d6062'); f.addColorStop(1, '#8a8c8c'); x.fillStyle = f; x.fillRect(0, h * 0.82, w, h * 0.18);
});
const doorTex = () => canvasTex(256, 320, (x, w, h) => {
  x.fillStyle = '#5d6670'; x.fillRect(0, 0, w, h);
  for (const x0 of [10, w / 2 + 4]) { const g = x.createLinearGradient(x0, 0, x0 + w / 2 - 14, h); g.addColorStop(0, '#2c3c48'); g.addColorStop(1, '#4b6474'); x.fillStyle = g; x.fillRect(x0, 10, w / 2 - 14, h - 14); }
  x.fillStyle = '#c9ced4'; x.fillRect(w / 2 - 22, h * 0.45, 8, 60); x.fillRect(w / 2 + 14, h * 0.45, 8, 60); // 손잡이
  x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(20, 20, 18, h - 40); x.fillRect(w / 2 + 14, 20, 18, h - 40);
});

export function buildEscalators(terrain, opts = {}) {
  const group = new THREE.Group(), surfaces = [], colliders = [], belts = [], steps = [];
  const M = {
    stone: new THREE.MeshStandardMaterial({ color: '#b9b6ae', roughness: 0.85 }),
    steel: new THREE.MeshStandardMaterial({ color: '#a3a9b0', roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: 0.6, side: THREE.DoubleSide }),
    step: new THREE.MeshStandardMaterial({ color: '#4a4e55', roughness: 0.45, metalness: 0.6 }),
    lip: new THREE.MeshStandardMaterial({ color: '#f2c200', roughness: 0.6 }),
    rail: new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.4, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: '#b9d0da', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
    shell: new THREE.MeshStandardMaterial({ color: '#d3cec2', roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }), // 덮개·아치 지붕
    arch: new THREE.MeshStandardMaterial({ color: '#bdbab2', roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }), // 아치 틀
    frame: new THREE.MeshStandardMaterial({ color: '#4f555b', roughness: 0.45, metalness: 0.5 }), // 유리벽 살대
  };
  const shadow = (m) => { m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; return m; };
  for (const X of EXITS) {
    const L = Math.hypot(X.w1[0] - X.w0[0], X.w1[1] - X.w0[1]);
    const t = [(X.w1[0] - X.w0[0]) / L, (X.w1[1] - X.w0[1]) / L], o = [t[1], -t[0]]; // 오르는 쪽, 벽 바깥쪽
    const O = [X.w0[0] + t[0] * X.s0, X.w0[1] + t[1] * X.s0];
    const P = (u, v) => [O[0] + o[0] * u + t[0] * v, O[1] + o[1] * u + t[1] * v];
    let g = Infinity;
    for (const v of [0, LEN / 2, LEN]) for (const u of [0, OUT]) g = Math.min(g, terrain.heightAt(...P(u, v)));
    const h = (v) => g + Math.min(1, Math.max(0, (v - FLAT0) / RUN)) * RISE;
    // 모둠 틀: x = 바깥쪽(u), y = 위, z = 오르는 쪽(v), 원점 = 아래 끝 벽 쪽 모서리 땅
    const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(o[0], 0, o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(t[0], 0, t[1]));
    basis.setPosition(O[0], g, O[1]);
    const local = new THREE.Group(); local.matrixAutoUpdate = false; local.matrix.copy(basis); local.name = `회기역 ${X.no}번 출구`; group.add(local);
    const yl = (v) => h(v) - g; // 모둠 안 높이
    const parts = { stone: [], steel: [], dark: [], rail: [], glass: [], shell: [], arch: [], frame: [] };
    const box = (k, u0, u1, y0, y1, v0, v1) => { const b = new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0); b.translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2); parts[k].push(b); };
    // 옆으로 선 판 (u 한 자리, v 마디마다 아래 y0(v) ~ 위 y1(v))
    const VS = [0, FLAT0, FLAT0 + RUN, LEN];
    const side = (k, u, vs, y0, y1) => {
      const pos = [];
      for (let i = 0; i < vs.length - 1; i++) {
        const a = vs[i], b = vs[i + 1];
        pos.push(u, y0(a), a, u, y0(b), b, u, y1(b), b, u, y0(a), a, u, y1(b), b, u, y1(a), a);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      parts[k].push(geo);
    };
    const top = (k, u0, u1, vs, y) => {
      const pos = [];
      for (let i = 0; i < vs.length - 1; i++) { const a = vs[i], b = vs[i + 1]; pos.push(u0, y(a), a, u1, y(a), a, u1, y(b), b, u0, y(a), a, u1, y(b), b, u0, y(b), b); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      parts[k].push(geo);
    };
    // 계단 (벽 쪽): 단마다 덩어리, 아래 평지 판, 위 끝은 층계참까지
    const n = Math.round(RISE / 0.165), run = RUN / n;
    box('stone', STAIR[0], STAIR[1], -0.1, 0.03, 0, FLAT0);
    for (let k = 0; k < n; k++) box('stone', STAIR[0], STAIR[1], -0.1, RISE * (k + 1) / n, FLAT0 + k * run, FLAT0 + (k + 1) * run);
    box('stone', STAIR[0], STAIR[1], -0.1, RISE, FLAT0 + RUN, MOVE1);
    box('stone', 0, OUT, -0.1, RISE, MOVE1, LEN); // 층계참
    // 에스컬레이터 밑 (어두운 속), 칸막이 턱, 바깥 스테인리스 옆판과 윗턱, 아래·위 빗살판
    const vm = [MOVE0, FLAT0, FLAT0 + RUN, MOVE1];
    top('dark', ESC[0], ESC[1], vm, (v) => yl(v) - 0.28);
    const VD = [0, FLAT0, FLAT0 + RUN, MOVE1];
    side('steel', DIV[0], VD, () => -0.1, (v) => yl(v) + 0.06); side('steel', DIV[1], VD, () => -0.1, (v) => yl(v) + 0.06);
    top('steel', DIV[0], DIV[1], VD, (v) => yl(v) + 0.06);
    side('steel', ESC[1], VS, () => -0.1, (v) => yl(v) + 0.06); side('steel', OUT, VS, () => -0.1, (v) => yl(v) + 0.06);
    top('steel', ESC[1], OUT, VS, (v) => yl(v) + 0.06);
    box('steel', ESC[0], ESC[1], 0.03, 0.06, 0, MOVE0 + 0.05);
    // 유리 난간 (에스컬레이터 양옆)과 검은 손잡이, 계단 벽 쪽 손잡이
    const VG = [0.25, FLAT0, FLAT0 + RUN, MOVE1 + 0.2];
    for (const u of [DIV[1] - 0.04, ESC[1] + 0.04]) side('glass', u, VG, (v) => yl(v) + 0.08, (v) => yl(v) + 0.95);
    const tube = (u, dy, vs) => {
      const path = new THREE.CurvePath();
      for (let i = 0; i < vs.length - 1; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(u, yl(vs[i]) + dy, vs[i]), new THREE.Vector3(u, yl(vs[i + 1]) + dy, vs[i + 1])));
      parts.rail.push(new THREE.TubeGeometry(path, 24, 0.045, 6));
    };
    tube(DIV[1] - 0.04, 0.98, VG); tube(ESC[1] + 0.04, 0.98, VG); tube(0.12, 0.9, [0.3, FLAT0, FLAT0 + RUN, MOVE1]);
    // 층계참 끝 유리 난간
    const endG = new THREE.PlaneGeometry(OUT, 0.95); endG.translate(OUT / 2, RISE + 0.5, LEN - 0.05); parts.glass.push(endG);
    box('rail', 0, OUT, RISE + 0.96, RISE + 1.04, LEN - 0.09, LEN - 0.01);
    // 격자 면: f(i / nu, j / nv) → [u, y, v]
    const surf = (k, nu, nv, f) => {
      const pos = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = f(i / nu, j / nv), b = f((i + 1) / nu, j / nv), c = f((i + 1) / nu, (j + 1) / nv), d = f(i / nu, (j + 1) / nv);
        pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      parts[k].push(geo);
    };
    // 아래 끝 아치 지붕: 벽에서 바깥으로 UA 까지, 벽을 따라 VA0 ~ VA1, 반타원 (기둥 위 YS 에서 RISE_A 만큼 솟음)
    const VA0 = -3.0, VA1 = FLAT0 + 0.4, UA = OUT + 0.9, YS = 2.7, RISE_A = 1.0, VC = (VA0 + VA1) / 2, HW = (VA1 - VA0) / 2;
    const ell = (th, dw, dh) => [VC - (HW + dw) * Math.cos(th), YS + (RISE_A + dh) * Math.sin(th)]; // → [v, y]
    surf('shell', 1, 16, (a, b) => { const [v, y] = ell(Math.PI * b, 0, 0); return [UA * a, y, v]; });
    surf('arch', 1, 16, (a, b) => { const [v, y] = ell(Math.PI * b, 0.25, 0.28); return [UA - 0.35 + 0.35 * a, y, v]; }); // 틀 바깥 면
    for (const u of [UA, UA - 0.35]) surf('arch', 1, 16, (a, b) => { const [v, y] = ell(Math.PI * b, 0.25 * a, 0.28 * a); return [u, y, v]; }); // 틀 앞·뒤 면
    for (const v of [VA0 + 0.1, VA1 - 0.1]) { const c = new THREE.CylinderGeometry(0.18, 0.18, YS + 0.3, 10, 1, true); c.translate(UA - 0.2, (YS - 0.3) / 2, v); parts.arch.push(c); } // 뚜껑 없이 땅속 0.3m 부터
    // 덮개: 아치 옆에서부터 오르는 길을 따라. 지붕 가 높이 roofY, 벽 쪽이 RR 만큼 높고 바깥 가로 사분 타원을 그리며 떨어진다
    const U0 = -0.05, U1 = OUT + 0.15, RR = 0.8, BAND = 0.32;
    const roofY = (v) => Math.max(yl(v), yl(v + 0.8)) + 2.4, VR = [VA1 - 0.5, FLAT0 + RUN - 0.8, LEN];
    const vAt = (b) => b < 0.5 ? VR[0] + (VR[1] - VR[0]) * b * 2 : VR[1] + (VR[2] - VR[1]) * (b - 0.5) * 2; // 꺾이는 자리를 마디에 맞춘다
    surf('shell', 8, 2, (a, b) => { const u = U0 + (U1 - U0) * a, v = vAt(b); return [u, roofY(v) + RR * Math.sqrt(Math.max(0, 1 - a * a)), v]; });
    side('shell', U1, VR, (v) => roofY(v) - BAND, roofY); // 지붕 아래 밝은 띠
    // 바깥쪽 유리벽과 살대 (세로 1.3m 마다, 가운데 가로 살 하나), 위 끝 유리 막이
    const UG = OUT + 0.1, VW = [VA1, FLAT0 + RUN, LEN], gb = (v) => yl(v) + 0.06, gt = (v) => roofY(v) - BAND;
    side('glass', UG, VW, gb, gt);
    const nm = Math.ceil((LEN - VA1) / 1.3);
    for (let k = 0; k <= nm; k++) { const v = VA1 + (LEN - VA1) * k / nm; box('frame', UG - 0.04, UG + 0.04, gb(v) - 0.06, gt(v), v - 0.04, v + 0.04); }
    side('frame', UG + 0.045, VW, (v) => (gb(v) + gt(v)) / 2 - 0.04, (v) => (gb(v) + gt(v)) / 2 + 0.04);
    const endTop = roofY(LEN) - BAND, endG2 = new THREE.PlaneGeometry(OUT, endTop - (RISE + 1.04)); endG2.translate(OUT / 2, (endTop + RISE + 1.04) / 2, LEN - 0.05); parts.glass.push(endG2);
    for (const [k, arr] of Object.entries(parts)) {
      if (!arr.length) continue;
      const m = new THREE.Mesh(mergeGeometries(arr.map((a) => { const b = a.index ? a.toNonIndexed() : a; b.deleteAttribute('uv'); if (!b.attributes.normal) b.computeVertexNormals(); return b; })), M[k]);
      m.name = `${X.no}번 출구 ${k}`;
      if (k !== 'glass') shadow(m);
      local.add(m);
    }
    // 움직이는 디딤판 (회색 판 + 앞 가 노란 줄)
    const N = Math.ceil((MOVE1 - MOVE0) / STEP);
    const stepGeo = new THREE.BoxGeometry(ESC[1] - ESC[0] - 0.06, 0.3, STEP - 0.02), lipGeo = new THREE.BoxGeometry(ESC[1] - ESC[0] - 0.06, 0.012, 0.05);
    const st = new THREE.InstancedMesh(stepGeo, M.step, N), lp = new THREE.InstancedMesh(lipGeo, M.lip, N);
    st.name = `${X.no}번 출구 디딤판`; lp.name = `${X.no}번 출구 디딤판 노란 줄`;
    for (const im of [st, lp]) { im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; local.add(im); }
    steps.push({ st, lp, N, uc: (ESC[0] + ESC[1]) / 2, yl, c: [O[0] + t[0] * LEN / 2, O[1] + t[1] * LEN / 2] });
    // 문과 간판 (층계참 옆 역 벽), 아래 끝 출구 번호 안내판
    const vd = MOVE1 + (LEN - MOVE1) / 2;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.2), new THREE.MeshStandardMaterial({ map: doorTex(), roughness: 0.3 }));
    door.rotation.y = Math.PI / 2; door.position.set(0.03, RISE + 1.1, vd); local.add(door);
    const sm = new THREE.MeshBasicMaterial({ map: signTex(X.no), toneMapped: false });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6), sm);
    sign.rotation.y = Math.PI / 2; sign.position.set(0.04, RISE + 2.55, vd); local.add(sign);
    if (X.board !== undefined) { // 역 이름 간판 (벽 위, v = X.board)
      const gb = terrain.heightAt(...P(0, X.board)) - g;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.0, 5.8), new THREE.MeshStandardMaterial({ color: '#a9b7c3', roughness: 0.5, metalness: 0.2 }));
      back.position.set(0.15, gb + 5.6, X.board); back.name = '회기역 이름 간판 받침'; local.add(shadow(back));
      const bd = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 5.0), [M.dark, M.dark, M.dark, M.dark, M.dark, M.dark]);
      bd.position.set(0.4, gb + 6.3, X.board); local.add(shadow(bd));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(4.96, 1.58), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.55 }));
      face.rotation.y = Math.PI / 2; face.position.set(0.505, gb + 6.3, X.board); face.name = '회기역 이름 간판'; local.add(face);
    }
    if (X.bay) { // 1층 트인 기둥칸 (v = bay[0] ~ bay[1])
      const [b0, b1] = X.bay, len = b0 - b1, vc = (b0 + b1) / 2, yc = terrain.heightAt(...P(0, vc)) - g;
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(len, BAYH + 0.5), new THREE.MeshBasicMaterial({ map: bayTex(len) }));
      inner.rotation.y = Math.PI / 2; inner.position.set(0.04, yc + (BAYH - 0.5) / 2, vc); inner.name = '회기역 1층 트인 기둥칸 안'; local.add(inner);
      const pil = [];
      const quad4 = (u0, u1, v0, v1, y0, y1) => { // 뚜껑 없는 네모 기둥 (옆 네 면)
        const pos = [], q = (a, b) => pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
        q([u1, v0], [u1, v1]); q([u1, v1], [u0, v1]); q([u0, v1], [u0, v0]); q([u0, v0], [u1, v0]);
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); pil.push(geo);
      };
      for (const v of [b0, vc, b1]) { const y = terrain.heightAt(...P(0.3, v)) - g; quad4(-0.1, 0.6, v - 0.45, v + 0.45, y - 0.4, yc + BAYH + 0.05); }
      quad4(-0.05, 0.3, b1 - 0.45, b0 + 0.45, yc + BAYH - 0.35, yc + BAYH + 0.05); // 기둥 위 보
      const pm = new THREE.Mesh(mergeGeometries(pil), new THREE.MeshStandardMaterial({ color: '#c4c2bb', roughness: 0.8, side: THREE.DoubleSide }));
      pm.name = '회기역 1층 기둥'; local.add(shadow(pm));
    }
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.1), M.rail); pole.position.set(OUT + 0.5, 1.15, -0.7); local.add(shadow(pole));
    for (const [rot, dz] of [[Math.PI, -0.06], [0, 0.06]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.41), sm); p.rotation.y = rot; p.position.set(OUT + 0.5, 2.15, -0.7 + dz); local.add(p);
    }
    // 걸을 수 있는 면: 아래 평지, 비탈, 층계참 (판 틀: u 바깥쪽, v 오르는 쪽)
    const e = { x: O[0], z: O[1], tx: o[0], tz: o[1], nx: t[0], nz: t[1] };
    const bounds = (u0, u1, v0, v1) => { const c = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], xs = c.map((p) => p[0]), zs = c.map((p) => p[1]); return { minx: Math.min(...xs) - 0.5, maxx: Math.max(...xs) + 0.5, minz: Math.min(...zs) - 0.5, maxz: Math.max(...zs) + 0.5 }; };
    surfaces.push({ e, u0: 0, u1: OUT, v0: -0.01, v1: FLAT0, y: g + 0.04, ...bounds(0, OUT, 0, FLAT0) });
    surfaces.push({ e, u0: 0, u1: OUT, v0: FLAT0, v1: FLAT0 + RUN, y: g + 0.04, y1: g + RISE + 0.01, ...bounds(0, OUT, FLAT0, FLAT0 + RUN) });
    surfaces.push({ e, u0: 0, u1: OUT, v0: FLAT0 + RUN, v1: LEN, y: g + RISE + 0.01, ...bounds(0, OUT, FLAT0 + RUN, LEN) });
    // 얇은 벽: 바깥 옆판, 칸막이, 층계참 끝 (옆이나 밑에서 비탈로 올라서지 못하게)
    const wall = (pts) => { const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); colliders.push({ pts, minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs), top: g + RISE + 1.1, name: `회기역 ${X.no}번 출구` }); };
    wall([P(ESC[1] + 0.02, 0.2), P(OUT + 0.1, 0.2), P(OUT + 0.1, LEN + 0.1), P(ESC[1] + 0.02, LEN + 0.1)]);
    wall([P(DIV[0] + 0.03, 0.2), P(DIV[1] - 0.03, 0.2), P(DIV[1] - 0.03, MOVE1), P(DIV[0] + 0.03, MOVE1)]);
    wall([P(-0.2, LEN - 0.1), P(OUT, LEN - 0.1), P(OUT, LEN + 0.2), P(-0.2, LEN + 0.2)]);
    if (X.bay) for (const v of [X.bay[0], (X.bay[0] + X.bay[1]) / 2, X.bay[1]]) wall([P(-0.1, v - 0.45), P(0.6, v - 0.45), P(0.6, v + 0.45), P(-0.1, v + 0.45)]); // 1층 기둥
    for (const v of [-2.9, FLAT0 + 0.3]) wall([P(OUT + 0.55, v - 0.15), P(OUT + 0.85, v - 0.15), P(OUT + 0.85, v + 0.15), P(OUT + 0.55, v + 0.15)]); // 아치 기둥
    belts.push({ e, h, v: [t[0] * SPEED, t[1] * SPEED] });
  }

  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4();
  return {
    group, surfaces, colliders,
    // 디딤판을 위로 흘려 보낸다 (가까이 있을 때만)
    update(time, who) {
      for (const S of steps) {
        if (who && Math.hypot(who.x - S.c[0], who.z - S.c[1]) > 160) continue;
        for (let i = 0; i < S.N; i++) {
          const v = MOVE0 + ((i * STEP + time * SPEED) % (MOVE1 - MOVE0)), y = S.yl(v);
          m4.makeTranslation(S.uc, y - 0.15, v); S.st.setMatrixAt(i, m4);
          m5.makeTranslation(S.uc, y + 0.006, v - STEP / 2 + 0.04); S.lp.setMatrixAt(i, m5);
        }
        S.st.instanceMatrix.needsUpdate = true; S.lp.instanceMatrix.needsUpdate = true;
      }
    },
    // 에스컬레이터 줄에 서 있으면 실려 가는 속도 [x, z] (아니면 null)
    belt(x, z, y) {
      for (const B of belts) {
        const dx = x - B.e.x, dz = z - B.e.z, u = dx * B.e.tx + dz * B.e.tz, v = dx * B.e.nx + dz * B.e.nz;
        if (u < ESC[0] || u > ESC[1] || v < MOVE0 - 0.2 || v > MOVE1) continue;
        if (Math.abs(y - B.h(v)) < 0.4) return B.v;
      }
      return null;
    },
  };
}
