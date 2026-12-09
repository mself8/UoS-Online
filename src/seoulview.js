// 배봉산 정상 야경
// 1) SeoulNight: 밤이면 지형 바깥(world.js '바깥 땅')에 서울 불빛을 깔고, 지평선에 둘레 산 능선·도시 빛·남산타워·롯데월드타워를 세운다.
// 2) PeakView: 서브 퀘스트 '배봉산 정상'을 안 끝냈을 때 정상 표지 자리에 처음 닿으면(또는 '서울 내려다보기'를 누르면) 화면이 넘어가며 밤 서울을 보는 짧은 연출.
// 방위 근거(위경도 → 게임 좌표, x 동쪽·z 남쪽): 배봉산 정상(37.5776, 127.0663, 해발 108m)에서
//   N서울타워(37.5512, 126.9882, 꼭대기 해발 약 480m) 서남서 7.5km, 롯데월드타워(37.5126, 127.1025, 555m) 남남동 7.9km.
//   능선: 북한산(북서)·도봉산(북)·불암산(북동)·용마산과 아차산(동, 3~4km)·남한산성(남동)·관악산(남남서)·인왕산(서).
// 게임 지도는 학교 둘레 1.6km 뿐이라 먼 것은 카메라에서 3.3~3.9km 에 두고 정상에서 보이는 각도(높이)가 같게 줄였다.
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 밤 정도 0~1 (저녁 6시 반부터 켜지고 새벽 5시 반부터 꺼진다)
export const nightOf = (h) => (h >= 12 ? ss(18.6, 19.8, h) : 1 - ss(4.8, 6.0, h));

const NAMSAN = new THREE.Vector2(-0.921, 0.390); // 정상에서 본 방향 (x, z)
const LOTTE = new THREE.Vector2(0.406, 0.914);
// 능선 높이 (나침반 방위 도, 해발 기준 게임 높이 m, 반지름 3800m 에서)
const RIDGE = [[0, 280], [25, 250], [50, 265], [75, 330], [95, 380], [115, 300], [140, 190], [165, 150], [195, 205], [215, 150], [245, 135], [270, 185], [295, 230], [320, 300], [340, 285], [360, 280]];

const CARPET_VS = `varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
// 불빛: 11m 칸마다 창문·가로등 한 점, 190m 격자의 큰길(1.9km 마다 기울기가 바뀐다), 큰 무늬로 공원·산은 어둡게.
// 한 화소가 칸보다 커지면 점 대신 평균 밝기로 바꿔 멀리서 반짝이지 않게 한다.
const CARPET_FS = `uniform float uNight;
varying vec3 vW;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 p = vW.xz;
  float fp = max(length(fwidth(p)), 0.05);
  float dens = smoothstep(0.30, 0.62, n2(p / 900.0) * 0.6 + n2(p / 230.0) * 0.4);
  float a = (n2(p / 1900.0 + 3.7) - 0.5) * 1.8;
  vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
  vec2 g = abs(fract(q / 190.0) - 0.5) * 190.0;
  float rw = max(2.5, fp);
  float road = (1.0 - smoothstep(0.0, rw, min(g.x, g.y))) * min(1.0, 4.0 / rw) * (0.35 + 0.65 * dens);
  vec2 c = floor(p / 11.0);
  vec2 o = (c + 0.2 + 0.6 * vec2(h2(c + 3.1), h2(c + 7.7))) * 11.0;
  float r0 = max(0.9, fp * 0.7);
  float dotm = step(h2(c), dens * 0.8) * (1.0 - smoothstep(r0 * 0.4, r0, length(p - o))) * min(1.0, 1.6 / r0);
  float lights = mix(dotm, dens * 0.32, smoothstep(3.0, 14.0, fp));
  vec3 warm = vec3(1.0, 0.6, 0.27), white = vec3(0.86, 0.9, 1.0);
  vec3 col = road * warm * 0.9 + lights * mix(warm, white, h2(c + 1.3)) * 1.2;
  col *= uNight * exp(-distance(cameraPosition, vW) / 5200.0);
  gl_FragColor = vec4(col, 1.0);
}`;
// 지평선 위 도시 빛: 능선 높이(해발 게임 높이 150m)부터 위로 옅어진다. 도심(서남서)과 강남(남) 쪽이 더 밝다
const GLOW_VS = 'varying vec2 vUv; varying float vY; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }';
const GLOW_FS = `uniform float uNight;
varying vec2 vUv;
varying float vY;
void main() {
  float b = vUv.x * 6.2831853; // 북쪽에서 시계 반대 방향 (라디안): 도심(방위 247도) = 1.97, 강남(남쪽) = 3.14
  float dir = 0.5 + 0.5 * max(cos(b - 1.97), 0.0) + 0.3 * max(cos(b - 3.14), 0.0);
  float k = exp(-max(0.0, vY - 150.0) / 150.0) * dir * uNight;
  gl_FragColor = vec4(vec3(0.78, 0.5, 0.33) * k * 0.42, 1.0);
}`;

export class SeoulNight {
  constructor(world, scene) {
    this.night = -1;
    this.uNight = { value: 0 };
    // 불빛 판: 바깥 땅과 같은 모양을 더하기 섞기로 위에 덮는다
    const outer = world.scene.getObjectByName('바깥 땅');
    if (outer) {
      const m = new THREE.Mesh(outer.geometry, new THREE.ShaderMaterial({
        uniforms: { uNight: this.uNight }, vertexShader: CARPET_VS, fragmentShader: CARPET_FS,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }));
      outer.updateMatrixWorld(); m.matrixAutoUpdate = false; m.matrix.copy(outer.matrixWorld);
      m.renderOrder = 1; m.frustumCulled = false;
      this.carpet = m; scene.add(m);
      // 밤엔 바깥 땅 자체를 어둡게 해서 불빛이 드러나게
      this.outer = outer; this.outerColor = outer.material.color.clone();
    }
    // 지평선 (카메라를 따라다닌다: 아주 먼 것이라 시차는 무시)
    const H = this.horizon = new THREE.Group();
    const dark = new THREE.MeshBasicMaterial({ color: '#0a0f1c', fog: false, transparent: true });
    this.fades = [dark];
    // 능선: 방위마다 높이를 이어 붙인 띠
    const N = 360, R = 3800, pos = [], idx = [];
    const hAt = (deg) => { let i = 0; while (RIDGE[i + 1][0] < deg) i++; const [a0, y0] = RIDGE[i], [a1, y1] = RIDGE[i + 1]; return y0 + (y1 - y0) * ss(0, 1, (deg - a0) / (a1 - a0)); };
    for (let i = 0; i <= N; i++) {
      const deg = (i / N) * 360, b = deg * Math.PI / 180, x = Math.sin(b) * R, z = -Math.cos(b) * R;
      const y = hAt(deg) + 18 * Math.sin(deg * 0.37) + 9 * Math.sin(deg * 1.9 + 1) + 4 * Math.sin(deg * 7.3);
      pos.push(x, -80, z, x, y, z);
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx);
    const ridge = new THREE.Mesh(rg, dark); ridge.material.side = THREE.DoubleSide;
    H.add(ridge);
    // 도시 빛: 능선 뒤 원통 (uv.x 0 = 북쪽에서 시계 방향)
    const gg = new THREE.CylinderGeometry(3900, 3900, 520, 72, 1, true);
    const glow = new THREE.Mesh(gg, new THREE.ShaderMaterial({
      uniforms: { uNight: this.uNight }, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: GLOW_VS, fragmentShader: GLOW_FS,
    }));
    glow.position.y = 160; glow.rotation.y = Math.PI; // 원통 uv 시작(+z)을 북쪽(-z)으로
    H.add(glow);
    H.add(this.namsan(dark), this.lotte());
    H.traverse((o) => { o.frustumCulled = false; });
    H.visible = false;
    scene.add(H);
  }
  // 남산과 N서울타워 (정상 눈높이 91m 기준, 3300m 에서 같은 각도: 산마루 해발 262m → 155, 탑 꼭대기 480m → 255)
  namsan(dark) {
    const g = new THREE.Group(), d = NAMSAN, D = 3300;
    g.position.set(d.x * D, 0, d.y * D);
    g.rotation.y = Math.atan2(d.x, d.y);
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), dark);
    hill.scale.set(430, 150, 260); hill.position.y = 5;
    const lit = (c) => { const m = new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true }); this.fades.push(m); return m; };
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.5, 70, 10), lit('#9db3dc'));
    shaft.position.y = 155 + 35;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(13, 11, 12, 16), lit('#eaf3ff'));
    pod.position.y = 228;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 4, 16), lit('#7fb6ff'));
    ring.position.y = 237;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 20, 6), lit('#c9d6f0'));
    mast.position.y = 249;
    const red = new THREE.Mesh(new THREE.SphereGeometry(2.6, 8, 6), lit('#ff3b30'));
    red.position.y = 259;
    g.add(hill, shaft, pod, ring, mast, red);
    return g;
  }
  // 롯데월드타워 (3400m 에서 꼭대기 해발 555m → 295): 위로 가늘어지는 네모 기둥, 모서리 불빛, 밝은 머리
  lotte() {
    const g = new THREE.Group(), d = LOTTE, D = 3400;
    g.position.set(d.x * D, 0, d.y * D);
    const glass = new THREE.MeshBasicMaterial({ color: '#1b2640', fog: false, transparent: true });
    const geo = new THREE.CylinderGeometry(4, 26, 270, 4, 1);
    const body = new THREE.Mesh(geo, glass);
    body.rotation.y = Math.PI / 4; body.position.y = 135;
    const lm = new THREE.LineBasicMaterial({ color: '#cfe0ff', fog: false, transparent: true });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lm);
    edges.rotation.copy(body.rotation); edges.position.copy(body.position);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 5, 20, 4), new THREE.MeshBasicMaterial({ color: '#f4f8ff', fog: false, transparent: true }));
    crown.rotation.y = Math.PI / 4; crown.position.y = 280;
    const red = new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3b30', fog: false, transparent: true }));
    red.position.y = 292;
    this.fades.push(glass, lm, crown.material, red.material);
    g.add(body, edges, crown, red);
    return g;
  }
  update(hour, camera) {
    const n = nightOf(hour);
    this.uNight.value = n;
    if (this.carpet) this.carpet.visible = n > 0.01;
    if (this.outer && Math.abs(n - this.night) > 0.005) this.outer.material.color.copy(this.outerColor).multiplyScalar(1 - 0.75 * n);
    this.horizon.visible = n > 0.01;
    if (!this.horizon.visible) return;
    this.horizon.position.set(camera.position.x, 0, camera.position.z);
    if (Math.abs(n - this.night) > 0.005) { this.night = n; for (const m of this.fades) m.opacity = n; }
  }
}

// ------------------------------------------------------------------ 정상 연출
const LINES = [
  { who: 'me', text: '와… 서울이 다 보이네.' },
  { who: 'me', text: '대학 생활… 후회 없이 해 보자!!' },
];
const TRIGGER_R = 10; // 정상 표지에서 이 거리 안에 들어오면 시작

export class PeakView {
  constructor(game) { this.g = game; }
  // 서브 퀘스트 '배봉산 정상'을 아직 안 끝냈고 야경을 아직 안 봤으면
  pending() { const g = this.g; return !!g.s && g.s.side?.q7 == null && !g.s.flags.peakNight; }
  update() {
    const g = this.g;
    if (this.playing || !this.pending() || g.cineOpen || g.modalOpen || g.mapOpen || g.overlayOpen || g.story.busy) return;
    const P = g.placeById.peak, p = g.player.pos;
    if (P?.point && Math.hypot(p.x - P.point[0], p.z - P.point[1]) < TRIGGER_R) this.play();
  }
  // 정상 둘레 나무가 서울 쪽을 가린다 (사용자 2026-12-09 "서울이 다 내려다 보인다는데 앞에 나무때문에 안 보여"):
  //   연출 동안만 보는 쪽(남남동~서, 양옆 50° 더) R m 안 나무와 내 둘레 8m 안 나무를 치우고, 끝나면 그대로 되돌린다.
  //   화면이 검을 때 치우고 검을 때 되돌려서 사라지는 게 보이지 않는다. 돌려주는 함수 = 되돌리기
  clearView(x, z, a0, a1, R = 60) {
    const T = this.g.scene.getObjectByName('나무'), m = new THREE.Matrix4(), v = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0), undo = [];
    const mid = (a0 + a1) / 2, half = (a1 - a0) / 2 + 50 * Math.PI / 180;
    T?.traverse((o) => {
      if (!o.isInstancedMesh) return;
      const was = [];
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); v.setFromMatrixPosition(m);
        const dx = v.x - x, dz = v.z - z, d = Math.hypot(dx, dz), da = Math.atan2(dz, dx) - mid;
        if (d > R || (d > 8 && Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) > half)) continue;
        was.push([i, m.clone()]); o.setMatrixAt(i, zero);
      }
      if (was.length) { o.instanceMatrix.needsUpdate = true; undo.push([o, was]); }
    });
    return () => { for (const [o, was] of undo) { for (const [i, mm] of was) o.setMatrixAt(i, mm); o.instanceMatrix.needsUpdate = true; } };
  }
  // 연출 틀(페이드, 검은 띠, 시간·안개 되돌리기)은 cine.js 의 Director
  async play() {
    const g = this.g, st = g.story, D = g.cine, P = g.placeById.peak;
    this.playing = true;
    g.s.flags.peakNight = true;
    D.begin();
    await D.fade(true);
    // 정상 표지에서 서울 쪽을 본다. 카메라는 주인공 등 뒤 어깨 높이에서 2.5초 머문 뒤 나무 위로 올라가며
    // 남남동(롯데월드타워)에서 서남서(남산)로 돈다 (정상 둘레 나무가 낮은 눈높이의 서쪽 시야를 가린다)
    const [x, z] = P.point, y = g.world.groundAt(x, z);
    const a0 = 105 * Math.PI / 180, a1 = 168 * Math.PI / 180; // atan2(z, x): 남남동 → 서
    const dirAt = (a) => new THREE.Vector2(Math.cos(a), Math.sin(a));
    const undoTrees = this.clearView(x, z, a0, a1);
    g.player.place(x, z, Math.atan2(Math.cos(a0), Math.sin(a0)));
    g.viewHour = 21.5;
    const fog = g.scene?.fog;
    if (fog) { fog.near = 250; fog.far = 1800; } // 연출 중엔 멀리까지: 동네 건물 불빛이 보이게
    const cam = g.cam.camera, look = new THREE.Vector3();
    D.shot((dt, t) => {
      const e = ss(0, 1, t / 17), d = dirAt(a0 + (a1 - a0) * e), r = ss(2.5, 10.5, t);
      g.player.heading = Math.atan2(d.x, d.y);
      const back = 2.6 + r * 2.4, up = 1.9 + r * 9;
      cam.position.set(x - d.x * back - d.y * 1.0, y + up, z - d.y * back + d.x * 1.0);
      look.set(x + d.x * 600, y + 1.6 - 20 - r * 12, z + d.y * 600);
      cam.lookAt(look);
    });
    await wait(300);
    await D.fade(false);
    await wait(2600);
    $('st-sub').classList.remove('hidden');
    await st.runLines(LINES);
    $('st-sub').classList.add('hidden');
    await wait(1800);
    await D.fade(true);
    D.end(); undoTrees();
    await D.fade(false);
    this.playing = false;
    // 원래 '서울 내려다보기'와 같은 기록·보상 (퀘스트 완료)
    const a = P.actions.find((v) => v.type === 'view');
    g.actionButton(P, a).onClick();
  }
}
