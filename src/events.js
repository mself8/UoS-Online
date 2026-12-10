// RPG 놀거리 (사용자 2026-12-05: "RPG 모드에서 사용자들이 즐길수 있는 이벤트들 아이템들을 많이 만들어서", "이루매 같은 시립대 마스코트도 활용해주고")
//   이루매 숨바꼭질: 하루에 한 곳(IRUMAE_STICKERS 의 장소 12곳 중)에 숨는다. 찾으면 그 장소 스티커, 모은 장수만큼 선물
//   분실물: 하루 세 개, 반짝이는 물건을 주워 대학본부 분실물 센터에 맡기면 사례
//   하루 캠퍼스 행사: 푸드트럭, 버스킹, 플리마켓, 깜짝 퀴즈, 시험 기간 간식 나눔, 개교기념일(5월 1일), 대동제(5월 18~20일, 2026년 일정),
//   동아리 박람회(학기 둘째 주 평일, 천막 여러 동, 동아리 가입 혜택), 벚꽃 주말(벚꽃 철 주말)
// 날짜마다 같은 결과가 나오게 날짜로 씨앗을 정한다 (다시 불러와도 그날 이루매 자리, 행사가 같다)
import * as THREE from 'three';
import { Irumae, outfitOf, OUTFIT_LABEL } from './mascot.js';
import { dateOfDay, seasonState, seasonOf } from './season.js';
import { makeCharacter, animateWalk } from './player.js';
import { randomLook } from './figure.js';
import { roadW } from './landscape.js';
import { pointInPoly } from './world.js';
import { ss, wait } from './cine.js';
import { sfx } from './sfx.js';
import { IRUMAE_STICKERS, IRUMAE_GIFTS, IRUMAE_HELLO, CAMPUS_EVENTS, CLUBS, CLUB_BRANCHES, CLUB_PERKS, BUSKING_LINES, FESTIVAL_LINES, FESTIVAL_NIGHT_LINES, ITEMS, QUIZ, MAIN_QUESTS } from './content.js';

const eul = (w) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를'); // 받침 따라 을/를
const won = (n) => `₩${Math.round(n).toLocaleString('ko-KR')}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOST = Object.keys(ITEMS).filter((k) => ITEMS[k].lost);
const LOST_PER_DAY = 3;
const CAR = /^(primary|secondary|tertiary|trunk|residential|service|unclassified|living_street|busway)(_link)?$/;
const WALK = /^(footway|pedestrian|path|steps|cycleway)$/;
function segP(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
  return [Math.hypot(x - ax - dx * t, z - az - dz * t), ax + dx * t, az + dz * t];
}
const segD = (x, z, a, b) => segP(x, z, a, b)[0];
const bbox = (pts, o) => {
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  return { pts, ...o, minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs) };
};
// 행사 소품 크기 (가운데에서 가장 먼 모서리까지, m): 무대·트럭이 길에 걸치지 않게 이 원 둘레를 본다
const PROP_R = { cart: 3.4, stage: 3.0, festival: 5.4, tent: 2.2 };
// 대동제 무대: 대강당과 21세기관 사이, 자연과학관 앞마당 가운데 길에 자연과학관을 등지고 선다. 관객은 그 앞 학생회관 쪽 길에 선다 (사용자 2026-12-09 "우리가 무대를 보는 곳은 학관쪽이야")
//   (사용자 2026-12-09 "대강당이랑 21세기관 사이? 자연과학관 앞? 에서 무대 설치해서 해"; 자리는 무대 원 5.4m·앞 관객 11m 가 비고 평평한 곳을 재서 골랐다)
const FEST_STAGE = { at: [-23, 26], face: [-23, 0] };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pickR = (r, a) => a[Math.floor(r() * a.length)];

// 시험 기간: 학기 8주차(중간고사), 15~16주차(기말고사)
export function examWeek(day) { const w = Math.floor((day % 112) / 7); return w === 7 || w >= 14; }

// 달력상 대동제 (5월 18~20일, 2026년 일정)
export const festDate = (d) => d.month === 5 && d.date >= 18 && d.date <= 20;
// 그날 행사. 눈 오는 날은 바깥에 오래 서 있는 공연·장터를 쉬고, 평일 푸드트럭(따뜻한 먹을거리)과 퀴즈 천막만 연다 (주말은 쉼)
// 대동제는 주 퀘스트 '대동제 마지막 밤' 차례면 날짜와 상관없이 연다 (사용자 2026-12-10 "퀘스트가 주지 시간이 주가 아니니까 퀘스트에 맞게 시간 바꾸면 될 듯").
//   그 해에 퀘스트로 축제를 했으면 (s.flags.festYear, game.js completeQuest) 달력상 축제일에는 다시 열지 않는다
export function eventOf(day, snowing = false, s = null) {
  const d = dateOfDay(day), wd = day % 7;
  if (MAIN_QUESTS[s?.quest]?.id === 'fest') return 'festival';
  if (d.month === 5 && d.date === 1) return 'founding';
  if (festDate(d) && s?.flags?.festYear !== d.year) return 'festival';
  if (examWeek(day) && wd < 5) return 'snack';
  if (wd >= 5 && seasonOf(d.month, d.date) === 'blossom') return 'blossom';
  const r = rng(day * 131 + 7);
  if (snowing) return wd >= 5 ? null : pickR(r, ['foodtruck', 'quiz', 'foodtruck']);
  return pickR(r, wd >= 5 ? ['busking', 'flea'] : ['foodtruck', 'busking', 'flea', 'quiz', 'foodtruck']);
}

// ------------------------------------------------------------ 소품 (모두 앞이 +z)
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; }

// 푸드트럭: 옆 창(+z 쪽)을 열고 차양을 내민 작은 트럭
function foodTruck(color) {
  const g = new THREE.Group();
  const body = M(color), white = M('#f4f2ec'), dark = M('#26292e'), glass = M('#9fc3d6', { roughness: 0.2, metalness: 0.3 });
  g.add(box(3.4, 2.1, 2.1, body, -0.55, 1.55, 0));          // 짐칸 (주방)
  g.add(box(1.5, 1.5, 2.0, white, 1.9, 1.25, 0));           // 운전석
  g.add(box(0.05, 0.7, 1.7, glass, 2.66, 1.55, 0));         // 앞유리
  g.add(box(2.0, 0.9, 0.06, dark, -0.6, 1.75, 1.03));       // 열린 판매 창
  g.add(box(2.2, 0.08, 0.5, white, -0.6, 1.28, 1.25));      // 창 아래 선반
  const aw = box(2.4, 0.05, 1.0, M('#f7d34a'), -0.6, 2.42, 1.42); aw.rotation.x = 0.28; g.add(aw); // 차양
  g.add(box(3.6, 0.3, 2.15, dark, 0.15, 0.5, 0));           // 바닥틀
  const wheel = new THREE.CylinderGeometry(0.36, 0.36, 0.25, 14).rotateX(Math.PI / 2);
  for (const [x, z] of [[-1.5, 0.95], [-1.5, -0.95], [1.9, 0.95], [1.9, -0.95]]) { const w = new THREE.Mesh(wheel, dark); w.position.set(x, 0.36, z); g.add(w); }
  const sign = box(0.9, 1.1, 0.05, M('#2b2b2b'), 1.2, 0.75, 1.6); sign.rotation.x = -0.12; g.add(sign); // 메뉴 입간판
  g.add(box(0.8, 0.06, 0.02, white, 1.2, 1.05, 1.64), box(0.6, 0.05, 0.02, white, 1.2, 0.85, 1.65), box(0.7, 0.05, 0.02, white, 1.2, 0.65, 1.66));
  addLights(g, [-1.6, -1.1, -0.6, -0.1, 0.4].map((x) => [x, 2.22, 1.86, 0.07]), [[-0.6, 0.04, 2.7, 4.5, 3.2]]); // 차양 끝 전구 줄
  return g;
}
// 밤 불빛: 전구(밤에 빛남)와 바닥 빛 웅덩이. setNight 가 userData.lights 를 켠다
let glowTex = null;
function lightTex() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,226,170,1)'); gr.addColorStop(0.5, 'rgba(255,210,150,0.35)'); gr.addColorStop(1, 'rgba(255,200,140,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}
// 하루가 바뀌어 장면에서 뺀 분실물·행사 소품의 도형·재질·그림을 버린다 (안 버리면 그래픽 메모리에 하루 수십 개씩 쌓인다).
// 소품마다 같이 쓰는 빛 무늬(glowTex)와 여럿이 쓰는 재질(userData.shared)은 남긴다
function drop(o) {
  const seen = new Set();
  o.traverse((m) => {
    m.geometry?.dispose();
    for (const mt of [].concat(m.material || [])) {
      if (seen.has(mt) || mt.userData.shared) continue;
      seen.add(mt); if (mt.map && mt.map !== glowTex) mt.map.dispose(); mt.dispose();
    }
  });
}
function addLights(g, bulbs, pools) {
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffd88a', emissiveIntensity: 0, roughness: 0.3 });
  const pool = new THREE.MeshBasicMaterial({ map: lightTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const [x, y, z, r = 0.09] of bulbs) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), bulb); m.position.set(x, y, z); g.add(m); }
  const pm = [];
  for (const [x, y, z, w, d = w] of pools) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pool); m.position.set(x, y, z); m.renderOrder = 2; m.visible = false; g.add(m); pm.push(m); }
  g.userData.lights = { bulb, pool, pm };
}

// 버스킹 무대: 낮은 단, 뒤 현수막 틀, 스피커 둘, 마이크. 밤에는 위 틀에 전구 줄과 앞 바닥 빛
function stage(color, big = false) {
  const g = new THREE.Group(), s = big ? 1.8 : 1;
  const deck = M('#3a3d42'), black = M('#18191b'), metal = M('#9aa0a6', { metalness: 0.6, roughness: 0.4 });
  g.add(box(5 * s, 0.5, 3.2 * s, deck, 0, 0.25, 0));
  for (const x of [-2.4 * s, 2.4 * s]) g.add(box(0.12, 3.2 * s, 0.12, metal, x, 1.6 * s + 0.4, -1.5 * s));
  g.add(box(4.9 * s, 0.14, 0.14, metal, 0, 3.2 * s + 0.45, -1.5 * s));
  g.add(box(4.6 * s, 1.0 * s, 0.04, M(color), 0, 2.6 * s + 0.4, -1.5 * s)); // 현수막
  for (const x of [-2.9 * s, 2.9 * s]) {
    g.add(box(0.12, 1.3, 0.12, metal, x, 0.65, 0.6 * s));
    g.add(box(0.6, 0.9, 0.5, black, x, 1.75, 0.6 * s));
  }
  g.add(box(0.03, 1.4, 0.03, metal, 0.4, 1.2, 0.6 * s), box(0.3, 0.03, 0.3, metal, 0.4, 0.52, 0.6 * s));
  const n = big ? 11 : 7, bulbs = [];
  for (let i = 0; i < n; i++) bulbs.push([(-2.3 + (4.6 * i) / (n - 1)) * s, 3.2 * s + 0.33, -1.5 * s + 0.1]);
  addLights(g, bulbs, [[0, 0.52, 0, 5.4 * s, 3.6 * s], [0, 0.04, 2.2 * s + 1.2, 7 * s, 4.5 * s]]);
  // 밤 조명 빛줄기: 위 틀 양 끝에서 무대 가운데(공연자)로 비스듬히 내리는 옅은 원뿔
  const beam = new THREE.MeshBasicMaterial({ color: '#ffe6b8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const top = new THREE.Vector3(0, 3.2 * s + 0.3, -1.5 * s), beams = [];
  for (const x of big ? [-2.2, 0, 2.2] : [-2.0, 2.0]) {
    const a = new THREE.Vector3(x * s, top.y, top.z), b = new THREE.Vector3(x * s * 0.3, 0.5, 0.2 * s), L = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, L, 16, 1, true).translate(0, -L / 2, 0), beam);
    m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize());
    m.visible = false; m.renderOrder = 3; g.add(m); beams.push(m);
  }
  g.userData.lights.beam = beam; g.userData.lights.pm.push(...beams);
  return g;
}
// 밤 무대 위 공연자: 무대 조명을 받은 것처럼 제 색으로 조금 빛나게 (모든 사람이 함께 쓰는 재질을 공연자만 바꿔 쓴다)
export const PERF_GLOW = { value: 0 };
let perfMat = null;
export function performerMat(base) {
  if (perfMat) return perfMat;
  perfMat = base.clone();
  perfMat.userData.shared = true; // 여럿이 같이 쓴다: 세트·소품을 치울 때 버리지 않는다 (cine.js)
  perfMat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = PERF_GLOW;
    sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uGlow;');
  };
  perfMat.customProgramCacheKey = () => 'performer-glow';
  return perfMat;
}
// 대동제 밤 불꽃: 무대 뒤 하늘로 불씨가 올라가 둥글게 터지고, 천천히 떨어지며 사라진다 (1 ~ 2.5초마다 하나)
let dotTex = null;
function fireDot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  return (dotTex = new THREE.CanvasTexture(c));
}
const FW_COLORS = ['#ff3355', '#ffc53d', '#2ee88f', '#38b6ff', '#ff2da0', '#ffe9c4', '#b45cff', '#ff8a00'];
class Fireworks {
  constructor(parent) { this.g = new THREE.Group(); this.g.name = '대동제 불꽃'; parent.add(this.g); this.list = []; this.wait = 0.5; }
  points(n, color, size, c2 = null) { // c2: 알갱이 셋에 하나는 둘째 색
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const A = new THREE.Color(color), B = new THREE.Color(c2 || color), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) (i % 3 === 2 ? B : A).toArray(col, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ vertexColors: true, size, map: fireDot(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    p.frustumCulled = false; this.g.add(p); return p;
  }
  burst(o, color) {
    sfx.playAt('boom', o[0], o[1], o[2]); // 펑 (sfx.js: 멀수록 작고 늦게)
    const n = 220, p = this.points(n, color, 2.2, FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)]), vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { // 공 껍질 위 고른 방향, 빠르기는 조금씩 다르게
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = 22 + Math.random() * 5;
      vel[i * 3] = Math.cos(a) * r * sp; vel[i * 3 + 1] = u * sp; vel[i * 3 + 2] = Math.sin(a) * r * sp;
    }
    this.list.push({ p, vel, o, t: 0, life: 2.6 });
  }
  update(dt, src) { // src: {x, y, z, rot} 이면 새로 쏘고, null 이면 하늘에 남은 것만 마저 탄다
    if (src && (this.wait -= dt) <= 0) {
      this.wait = this.rush ? 0.4 + Math.random() * 0.7 : 0.9 + Math.random() * 1.6; // rush: '공연 보기' 동안 더 자주 (watchFireworks)
      const lx = (Math.random() * 2 - 1) * 20, lz = -15 - Math.random() * 22, c = Math.cos(src.rot), sn = Math.sin(src.rot);
      const x = src.x + lx * c + lz * sn, z = src.z - lx * sn + lz * c, top = src.y + 42 + Math.random() * 18;
      this.list.push({ p: this.points(1, '#ffe2a8', 0.9), o: [x, src.y + 2, z], top, t: 0, life: 1.1, color: FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)] });
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i], A = f.p.geometry.attributes.position, P = A.array;
      f.t += dt;
      if (f.t >= f.life) {
        if (f.top) this.burst([f.o[0], f.top, f.o[2]], f.color);
        this.g.remove(f.p); f.p.geometry.dispose(); f.p.material.dispose(); this.list.splice(i, 1);
        continue;
      }
      if (f.top) { const k = f.t / f.life; P[0] = f.o[0]; P[1] = f.o[1] + (f.top - f.o[1]) * (1 - (1 - k) * (1 - k)); P[2] = f.o[2]; } // 올라가며 느려진다
      else {
        const d = (1 - Math.exp(-1.7 * f.t)) / 1.7, fall = 2.2 * f.t * f.t, n = P.length / 3;
        for (let j = 0; j < n; j++) { P[j * 3] = f.o[0] + f.vel[j * 3] * d; P[j * 3 + 1] = f.o[1] + f.vel[j * 3 + 1] * d - fall; P[j * 3 + 2] = f.o[2] + f.vel[j * 3 + 2] * d; }
        const k = f.t / f.life; f.p.material.opacity = 1 - k * k; f.p.material.size = 2.2 * (1 - 0.45 * k);
      }
      A.needsUpdate = true;
    }
  }
}
// 동아리 천막 앞 이름 판 (천막 색 바탕에 흰 글씨)
function nameBoard(text, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 72;
  const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 512, 72);
  x.fillStyle = '#ffffff'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 38);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.42), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
  m.position.set(0, 2.1, 1.515);
  return m;
}
// 접이식 천막 부스: 다리 넷, 네모뿔 지붕, 흰 천 덮은 탁자. label 이 있으면 앞에 이름 판
export function tent(color, label = null) {
  const g = new THREE.Group();
  const leg = M('#d8dadc', { metalness: 0.5, roughness: 0.4 }), roof = M(color, { side: THREE.DoubleSide }), cloth = M('#f6f6f2');
  for (const [x, z] of [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]]) g.add(box(0.06, 2.3, 0.06, leg, x, 1.15, z));
  const top = new THREE.Mesh(new THREE.ConeGeometry(2.12, 0.8, 4, 1, true).rotateY(Math.PI / 4), roof);
  top.position.y = 2.7; top.castShadow = true; g.add(top);
  for (const [x, z, w, d] of [[0, 1.48, 3.0, 0.03], [0, -1.48, 3.0, 0.03], [1.48, 0, 0.03, 3.0], [-1.48, 0, 0.03, 3.0]]) g.add(box(w, 0.25, d, roof, x, 2.18, z));
  g.add(box(2.0, 0.75, 0.75, cloth, 0, 0.375, 0.9));
  g.add(box(0.5, 0.25, 0.35, M('#e8b04a'), -0.5, 0.88, 0.9), box(0.4, 0.2, 0.3, M('#7fb3e0'), 0.4, 0.86, 0.85));
  g.add(box(0.015, 0.25, 0.015, leg, 0, 2.17, 0)); // 지붕 가운데에 매단 등
  addLights(g, [[0, 2.0, 0, 0.12]], [[0, 0.79, 0.9, 2.4, 1.2], [0, 0.04, 1.6, 5, 4]]);
  if (label) g.add(nameBoard(label, color));
  return g;
}

// 분실물: 작은 물건 + 위에 도는 반짝이
function lostMesh(id) {
  const g = new THREE.Group();
  const add = (geo, c, y = 0.03) => { const m = new THREE.Mesh(geo, M(c)); m.position.y = y; g.add(m); return m; };
  if (id === 'lost_wallet') add(new THREE.BoxGeometry(0.11, 0.025, 0.09), '#5a3a26', 0.014);
  else if (id === 'lost_buds') add(new THREE.BoxGeometry(0.06, 0.03, 0.05), '#f4f4f4', 0.016);
  else if (id === 'lost_umbrella') { const m = add(new THREE.CylinderGeometry(0.035, 0.02, 0.85, 8).rotateZ(Math.PI / 2), '#24365e', 0.04); m.rotation.y = 0.6; }
  else if (id === 'lost_case') add(new THREE.BoxGeometry(0.2, 0.05, 0.07), '#d9577a', 0.026);
  else if (id === 'lost_mouse') add(new THREE.SphereGeometry(0.04, 10, 6).scale(0.8, 0.45, 1.3), '#55595e', 0.018);
  else add(new THREE.BoxGeometry(0.085, 0.006, 0.054), '#2aa198', 0.004);
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  spark.position.y = 0.55; g.add(spark);
  g.userData.spark = spark;
  return g;
}

// 행사 시간 글: 하루 종일 여는 행사(동아리 박람회)는 '하루 종일'
const hoursText = (def) => (def.allDay ? '하루 종일' : `${def.hours[0]}~${def.hours[1]}시`);

export class Fun {
  constructor(game) {
    this.g = game;
    this.group = new THREE.Group();
    this.group.name = 'RPG 놀거리';
    this.group.visible = false;
    game.scene.add(this.group);
    this.irumae = new Irumae(game.world, 1.15);
    this.group.add(this.irumae.group);
    this.lost = [];
    this.lostGroup = new THREE.Group();
    this.group.add(this.lostGroup);
    this.ev = null;      // 오늘 행사 { key, def, P, x, z, obj }
    this.hidePlace = null;
    this.day = -1;
    this.t = 0;
    // 차도 (소품, 이루매, 분실물을 차도 위에 두지 않는다): 길 가운데 선에서 큰길 12m, 2차선 길 8m, 골목·교내 차도 3.5m
    this.cars = game.data.roads.filter((r) => CAR.test(r.t) && !r.area && r.pts.length > 1).map((r) => bbox(r.pts, { w: /^primary/.test(r.t) ? 12 : /^secondary/.test(r.t) ? 8 : 3.5 }));
    // 걷는 길 (보도, 벽돌 길, 계단): 행사 소품은 길을 막지 않고 길 옆에 서서 길 쪽을 본다
    this.walks = game.data.roads.filter((r) => WALK.test(r.t) && !r.area && r.pts.length > 1).map((r) => bbox(r.pts, { hw: (roadW(r) || 2) / 2 }));
    // 포장된 마당 (OSM 광장 면, 포장 면): 푸드트럭은 잔디가 아니라 이 위에 선다
    this.plazas = [...game.data.roads.filter((r) => r.area && r.t === 'pedestrian' && r.pts.length > 2), ...game.data.areas.filter((a) => a.t === 'area:paved')].map((r) => bbox(r.pts, {}));
    this.watchers = new THREE.Group(); // 행사 구경꾼
    this.group.add(this.watchers);
  }
  // 가장 가까운 걷는 길 가장자리까지 거리 (길 안이면 음수)와 길 가운데 선 위 가장 가까운 점. R 안에 길이 없으면 null
  walkNear(x, z, R) {
    let best = null;
    for (const w of this.walks) {
      const m = w.hw + R;
      if (x < w.minx - m || x > w.maxx + m || z < w.minz - m || z > w.maxz + m) continue;
      for (let i = 1; i < w.pts.length; i++) {
        const [d, px, pz] = segP(x, z, w.pts[i - 1], w.pts[i]);
        if (d - w.hw < R && (!best || d - w.hw < best.d)) best = { d: d - w.hw, x: px, z: pz };
      }
    }
    return best;
  }
  nearCar(x, z, pad) {
    for (const c of this.cars) {
      const m = c.w + pad;
      if (x < c.minx - m || x > c.maxx + m || z < c.minz - m || z > c.maxz + m) continue;
      for (let i = 1; i < c.pts.length; i++) if (segD(x, z, c.pts[i - 1], c.pts[i]) < m) return true;
    }
    return false;
  }
  // 축구장, 농구장, 족구장 (경기하는 학생들이 뛰는 곳) 안인가
  onPitch(x, z, pad) {
    for (const f of this.g.world.sports || []) {
      const dx = x - f.cx, dz = z - f.cz;
      if (Math.abs(dx * f.ux + dz * f.uz) < f.hu + pad && Math.abs(dx * f.vx + dz * f.vz) < f.hv + pad) return true;
    }
    return false;
  }
  get s() { return this.g.s; }
  get F() {
    return (this.s.fun ||= { stickers: {}, gifts: [], found: -1, lost: { day: -1, got: [] }, returned: 0, ev: { day: -1, done: {} }, focus: 0, hug: -1 });
  }

  // 놓을 자리: 장소 둘레에서 발자국 네 귀와 가운데가 막히지 않고 평평한 곳
  spotNear(P, minR, maxR, ang, half = 0) {
    const w = this.g.world, t = w.terrain;
    const [sx, sz] = P.spot;
    for (let r = minR; r <= maxR; r += 1.5) {
      for (let k = 0; k < 20; k++) {
        const a = ang + (k / 20) * Math.PI * 2;
        const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
        if (!t.inBounds(x, z, 10) || w.isBlocked(x, z, half ? half + 0.5 : 1.0) || this.nearCar(x, z, half) || w.nearTree?.(x, z, half ? half + 0.3 : 0.4)) continue;
        if (this.onPitch(x, z, 2 + half)) continue;
        if (P.b && this.g.placeDist(P, x, z) > 8) continue;
        if (half) {
          const hs = [[0, 0], [half, half], [-half, half], [half, -half], [-half, -half]].map(([dx, dz]) => (w.isBlocked(x + dx, z + dz, 0.6) ? NaN : w.groundAt(x + dx, z + dz)));
          if (hs.some(Number.isNaN) || Math.max(...hs) - Math.min(...hs) > 0.45) continue;
        }
        return [x, z];
      }
    }
    return null;
  }
  onPlaza(x, z) { return this.plazas.some((a) => x >= a.minx && x <= a.maxx && z >= a.minz && z <= a.maxz && pointInPoly(x, z, a.pts)); }
  // 행사 소품 자리: 지름 2R 원 안이 막히지 않고 평평하며 걷는 길에 걸치지 않고, 길이 원 가장자리 6m 안에 있는 곳.
  // 소품 앞(+z: 판매 창, 무대 앞)은 그 길 쪽을 본다 (사람이 오는 쪽).
  // paved: 원 전체가 포장 마당 위 (푸드트럭). 마당 위라면 길이 15m 안에만 있어도 되고, 없으면 face 는 null (부르는 쪽이 정함)
  // avoid: [x, z, r] (또는 그런 원 여러 개) 와 겹치지 않게 (건물 정문 앞을 막지 않게, 먼저 놓은 천막과 떨어지게)
  propSpot(P, minR, maxR, ang, R, { pitchOk = false, paved = false, avoid = null } = {}) {
    const w = this.g.world, t = w.terrain;
    const [sx, sz] = P.spot, av = !avoid ? [] : Array.isArray(avoid[0]) ? avoid : [avoid];
    const ring = [[0, 0]];
    for (let k = 0; k < 8; k++) ring.push([Math.cos(k * Math.PI / 4) * R, Math.sin(k * Math.PI / 4) * R]);
    for (let r = minR; r <= maxR; r += 1.5) {
      for (let k = 0; k < 20; k++) {
        const a = ang + (k / 20) * Math.PI * 2;
        const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
        if (!t.inBounds(x, z, 10) || w.isBlocked(x, z, R + 0.3) || this.nearCar(x, z, R) || w.nearTree?.(x, z, R + 0.2)) continue;
        if (!pitchOk && this.onPitch(x, z, 2 + R)) continue;
        if (P.b && this.g.placeDist(P, x, z) > 8) continue;
        if (av.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < R + ar)) continue;
        if (w.seats?.some((q) => Math.hypot(x - q.x, z - q.z) < R + 1.2)) continue; // 벤치, 선베드 위에 천막·수레를 세우지 않는다
        if (paved && !ring.every(([dx, dz]) => this.onPlaza(x + dx, z + dz))) continue;
        const hs = ring.map(([dx, dz]) => (w.isBlocked(x + dx, z + dz, 0.4) ? NaN : w.groundAt(x + dx, z + dz)));
        if (hs.some(Number.isNaN) || Math.max(...hs) - Math.min(...hs) > 0.45) continue;
        if (ring.some(([dx, dz]) => (this.walkNear(x + dx, z + dz, 0.3)?.d ?? 1) < 0.3)) continue;
        const near = this.walkNear(x, z, R + (paved ? 15 : 6));
        if (!near && !paved) continue;
        return { x, z, face: near && [near.x, near.z] };
      }
    }
    return null;
  }

  // 새 날: 이루매 자리, 분실물, 행사
  // 오늘 행사를 다시 고른다 ('동아리 가입하기'가 막 시작돼 박람회가 필요할 때). 같은 날이라 분실물·이루매 자리는 그대로
  reroll() { this.day = null; this.roll(false); }
  roll(announce = true) {
    if (!this.s) return;
    const day = this.g.day;
    this.group.visible = true;
    if (this.day === day) return;
    this.day = day;
    const F = this.F, r = rng(day * 7919 + 13);
    // 이루매: 아직 못 찾은 스티커 장소를 더 자주 고른다
    const all = IRUMAE_STICKERS.filter((st) => this.g.placeById[st.place]);
    const fresh = all.filter((st) => !F.stickers[st.place]);
    const st = fresh.length && r() < 0.75 ? pickR(r, fresh) : pickR(r, all);
    this.hide = st;
    const P = this.g.placeById[st.place];
    this.hidePlace = P;
    const at = this.spotNear(P, 5, 22, r() * Math.PI * 2) || this.spotNear(P, 22, 45, r() * Math.PI * 2) || P.spot;
    this.irumae.place(at[0], at[1], r() * Math.PI * 2);
    const outfit = outfitOf(seasonState(day).season, examWeek(day) && day % 7 < 5); // 계절 옷, 시험 기간 평일엔 필승 머리띠
    this.irumae.dress(outfit);
    if (F.found === day) this.irumae.cheer();
    // 분실물
    if (F.lost.day !== day) F.lost = { day, got: [] };
    for (const l of this.lost) { this.lostGroup.remove(l.obj); drop(l.obj); }
    this.lost = [];
    const homes = this.g.places.filter((p) => p.stamp && p.id !== 'peak' && p.id !== 'gate');
    for (let i = 0; i < LOST_PER_DAY; i++) {
      const Q = pickR(r, homes), id = pickR(r, LOST);
      const sp = this.spotNear(Q, 3, 26, r() * Math.PI * 2);
      if (!sp) continue;
      const obj = lostMesh(id);
      obj.position.set(sp[0], this.g.world.groundAt(sp[0], sp[1]) + 0.02, sp[1]);
      obj.rotation.y = r() * Math.PI * 2;
      obj.visible = !F.lost.got.includes(i);
      this.lostGroup.add(obj);
      this.lost.push({ i, id, x: sp[0], z: sp[1], obj, P: Q });
    }
    // 동아리 박람회: 날짜·퀘스트와 상관없이 자주터에 늘 선다 (사용자 2026-12-07 "동아리 부스는 계속 유지"). 한 번 세우면 그대로
    if (!this.fair) this.fair = this.fairTents('clubfair', CAMPUS_EVENTS.clubfair, this.g.placeById.jajuteo, rng(20261207), 1);
    const fairAvoid = (this.fair?.tents || []).map((t) => [t.x, t.z, PROP_R.tent + 1]);
    // 행사
    if (this.ev) { this.group.remove(this.ev.obj); drop(this.ev.obj); }
    this.clearWatchers(this.ev);
    this.ev = null;
    if (F.ev.day !== day) F.ev = { day, done: {} };
    const snowing = seasonState(day).snowing;
    const key = eventOf(day, snowing, this.s);
    const def = CAMPUS_EVENTS[key];
    const EP = def && this.g.placeById[def.places ? pickR(r, def.places) : def.place];
    if (EP && def.prop === 'tents') this.ev = this.fairTents(key, def, EP, r, day, fairAvoid);
    else if (EP && def.trucks) this.ev = this.truckRow(key, def, EP, day);
    else if (EP) {
      const half = def.prop === 'stage' ? (key === 'festival' ? 5 : 3) : 2.2;
      // 건물 행사는 정문 앞마당에서, 마당 행사는 마당 둘레에서 찾는다. 앞(+z, 판매 창, 무대 앞)은 옆 걷는 길 쪽 (사람이 오는 쪽).
      // 그런 자리가 없으면 예전처럼 정문 쪽, 마당 가운데 쪽을 본다. 대동제 무대는 정한 자리 (FEST_STAGE)
      const ent = EP.b && this.g.world.entrances?.find((o) => o.main && [].concat(EP.b).includes(o.name));
      const Q = ent ? { ...EP, spot: [ent.x + ent.nx * 10, ent.z + ent.nz * 10] } : EP, a0 = r() * Math.PI * 2, R = PROP_R[key === 'festival' ? 'festival' : def.prop];
      let face = ent ? [ent.x, ent.z] : EP.spot;
      let sp = key === 'festival' ? null : this.propSpot(Q, ent ? 0 : 6, 30, a0, R, { paved: def.prop === 'cart', avoid: [...(ent ? [[ent.x, ent.z, 4]] : []), ...fairAvoid] });
      if (sp) { face = sp.face || face; sp = [sp.x, sp.z]; }
      else if (key === 'festival') { sp = FEST_STAGE.at; face = FEST_STAGE.face; }
      else sp = ent ? this.spotNear(Q, 0, 30, a0, half) : this.spotNear(EP, 8, 30, a0, half);
      if (sp) {
        const obj = def.prop === 'cart' ? foodTruck(def.color) : def.prop === 'stage' ? stage(def.color, key === 'festival') : tent(def.color);
        obj.position.set(sp[0], this.g.world.groundAt(sp[0], sp[1]), sp[1]);
        obj.rotation.y = Math.atan2(face[0] - sp[0], face[1] - sp[1]);
        obj.visible = false;
        this.group.add(obj);
        this.ev = { key, def, P: EP, x: sp[0], z: sp[1], obj, seed: day, news: def.news.replace('{at}', EP.name) };
      }
    }
    this.lightProp();
    this.onEventLabel?.(this.ev ? `${this.ev.def.icon} ${this.ev.def.name}` : '');
    if (announce) {
      // 창·장면·화면 덮개가 다 걷힌 채로 1.5초가 지나야 알린다 (집에서 자고 오면 소식이 아침 등교 창 뒤에 떠서 안 보였다.
      //   장면이 끝나고 등교 창이 열리기까지 0.9초 틈이 있어 1.5초를 기다린다). 아무것도 안 가리면 예전처럼 1.6초·3초 뒤. 그사이 날이 또 바뀌면 버린다
      const g = this.g, busy = () => g.modalOpen || g.cineOpen || document.getElementById('st-fade')?.classList.contains('on');
      const say = (ms, text, cls) => { let calm = 0; const t = () => { if (this.day !== day) return; calm = busy() ? 0 : calm + 1; if (calm >= 4) g.toast(text, cls); else setTimeout(t, 500); }; setTimeout(t, ms); };
      if (this.ev) say(100, `📣 ${this.ev.news} (${hoursText(this.ev.def)})`, 'gold');
      else if (snowing) say(100, '❄️ 눈이 와서 오늘 바깥 행사는 쉬어요');
      if (F.found !== day) say(1500, `🦅 소문: 오늘 이루매가 ${P.name} 근처에 숨었대요${outfit ? ` (${eul(OUTFIT_LABEL[outfit])} 했대요)` : ''}`);
    }
  }
  // 천막 여러 동 (동아리 박람회는 분과마다, 플리마켓은 def.stalls 마다 한 동). 첫 천막은 마당 둘레, 나머지는 그 곁(16m 안)에서 서로 떨어지게, 저마다 옆 길 쪽을 본다
  fairTents(key, def, EP, r, day, avoid = []) {
    const w = this.g.world, g = new THREE.Group(), out = [], a0 = r() * Math.PI * 2, R = PROP_R.tent;
    for (const c of def.stalls === 'branches' ? CLUB_BRANCHES : def.stalls) {
      const Q = out.length ? { ...EP, spot: [out[0].x, out[0].z] } : EP;
      const sp = this.propSpot(Q, out.length ? 4 : 6, out.length ? 16 : 30, a0 + out.length * 1.3, R, { avoid: [...avoid, ...out.map((t) => [t.x, t.z, R + 0.8])] });
      if (!sp) continue;
      const face = sp.face || EP.spot, obj = tent(c.color, c.name);
      obj.position.set(sp.x, w.groundAt(sp.x, sp.z), sp.z);
      obj.rotation.y = Math.atan2(face[0] - sp.x, face[1] - sp.z);
      g.add(obj);
      out.push({ x: sp.x, z: sp.z, rot: obj.rotation.y, club: c });
    }
    if (out.length < 2) return null;
    g.visible = false;
    this.group.add(g);
    return { key, def, P: EP, x: out[0].x, z: out[0].z, obj: g, tents: out, seed: day, news: def.news };
  }
  // 푸드트럭 줄 (사용자 2026-12-07 "푸드트럭은 창공관, 인문학관 사이 중앙로에 … 한 트럭 3개 정도"): def.at 을 가운데로 중앙로(캠퍼스 대로) 위에
  //   길 따라 나란히, 판매 창(+z)은 인문학관 쪽. 트럭마다 파는 것이 다르다 (def.trucks)
  truckRow(key, def, EP, day) {
    const w = this.g.world, [cx, cz] = def.at, R = PROP_R.cart, g = new THREE.Group(), out = [], n = def.trucks.length, gap = 7.5;
    const ok = (x, z) => !w.isBlocked(x, z, R + 0.3) && !w.nearTree?.(x, z, R + 0.2) && this.onPlaza(x, z)
      && [[R, 0], [-R, 0], [0, 1.3], [0, -1.3]].every(([dx, dz]) => this.onPlaza(x + dx, z + dz) && Math.abs(w.groundAt(x + dx, z + dz) - w.groundAt(x, z)) < 0.45);
    def.trucks.forEach((T, i) => {
      const x0 = cx + (i - (n - 1) / 2) * gap;
      let sp = null;
      for (let d = 0; d <= 3 && !sp; d += 0.5) for (const [dx, dz] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (!sp && ok(x0 + dx, cz + dz) && out.every((o) => Math.abs(o.x - x0 - dx) > 6)) sp = [x0 + dx, cz + dz];
      if (!sp) return;
      const obj = foodTruck(T.color);
      obj.position.set(sp[0], w.groundAt(sp[0], sp[1]), sp[1]);
      g.add(obj);
      out.push({ x: sp[0], z: sp[1], rot: 0, truck: T });
    });
    if (!out.length) return null;
    g.visible = false;
    this.group.add(g);
    const mid = out[Math.floor(out.length / 2)];
    return { key, def, P: EP, x: mid.x, z: mid.z, obj: g, tents: out, seed: day, news: def.news };
  }
  evOpen() { const e = this.ev; if (!e) return false; const h = this.g.hour; return h >= e.def.hours[0] && h < e.def.hours[1]; }
  // 밤 정도 (main.js lighting 의 win, 0 낮 ~ 1 밤): 행사 소품 전구와 바닥 빛
  setNight(win) { this.night = win; this.lightProp(); }
  lightProp() {
    const k = Math.max(0, Math.min(1, ((this.night || 0) - 0.15) / 0.5));
    for (const e of [this.ev, this.fair]) {
      if (!e || e.litK === k) continue;
      e.litK = k;
      e.obj.traverse((o) => {
        const L = o.userData.lights;
        if (!L) return;
        L.bulb.emissiveIntensity = k * 2.2; L.pool.opacity = k * 0.55;
        if (L.beam) L.beam.opacity = k * 0.07;
        for (const m of L.pm) m.visible = k > 0.02;
      });
    }
    PERF_GLOW.value = k * 0.5;
  }

  // ---------------------------------------------------------- 구경꾼: 행사가 열린 동안 소품 앞에 모인 사람 (가까이 갈 때 만든다)
  // 구경꾼은 행사마다 (e.people, e.wg). e 가 없으면 아무것도 안 한다
  clearWatchers(e) {
    if (!e?.wg) return;
    for (const p of e.people || []) p.ch.root.traverse((m) => m.isMesh && m.geometry.dispose());
    this.watchers.remove(e.wg);
    e.people = null; e.wg = null;
  }
  // 소품 기준 자리 [x, z, 보는 곳 x, z, 몸짓] (소품 앞이 +z)
  watcherSpots(e, r, A) {
    const out = [], arc = (n, cz, r0, r1, spread, fz, act) => {
      for (let i = 0; i < n; i++) {
        const a = (r() * 2 - 1) * spread, d = r0 + Math.sqrt(r()) * (r1 - r0);
        out.push([Math.sin(a) * d * 1.15, cz + Math.cos(a) * d, 0, fz, act]);
      }
    };
    if (e.tents && e.def.prop !== 'cart') { out.push([0, -0.35, 0, 3, 'sell'], [-0.6, 2.0, -0.3, 0.9, 'browse']); if (r() < 0.6) out.push([0.7, 2.2, 0.4, 0.9, 'browse']); if (r() < 0.3) out.push([1.9, 2.8, 0.6, 0.9, 'wait']); }
    else if (e.key === 'festival') { arc(26, 2.9, 3, 12, 0.85, 0.5, 'cheer'); out.push([-2.2, 0, 0, 9, 'play', 0.5], [0.4, 0.6, 0, 9, 'sing', 0.5], [2.4, -0.2, 0, 9, 'play', 0.5]); }
    else if (e.def.prop === 'stage') { arc(9, 1.6, 2.0, 4.8, 0.75, 0.4, 'cheer'); out.push([0.4, 0.15, 0.4, 6, 'play', 0.5]); }
    else if (e.def.prop === 'cart') out.push([-0.6, 2.2, -0.6, 1, 'wait'], [-1.7, 2.75, -0.6, 1, 'wait'], [-2.75, 3.2, -0.9, 1, 'wait'], [2.3, 3.7, 3.1, 3.1, 'eat'], [3.1, 3.1, 2.3, 3.7, 'eat']);
    else out.push([-0.7, 2.0, -0.3, 0.9, 'browse'], [0.6, 2.1, 0.4, 0.9, 'browse'], [1.8, 2.7, 0.6, 0.9, 'wait'], [0, -0.35, 0, 3, 'sell']);
    return out;
  }
  makeWatchers(e) {
    const r = rng(e.seed * 977 + 5), w = this.g.world, season = seasonState(this.g.day).season;
    e.people = []; e.wg = new THREE.Group(); this.watchers.add(e.wg);
    for (const A of e.tents || [{ x: e.x, z: e.z, rot: e.obj.rotation.y }]) this.watchersAt(e, A, r, season);
  }
  watchersAt(e, A, r, season) {
    const w = this.g.world, th = A.rot, c = Math.cos(th), sn = Math.sin(th);
    const y0 = w.groundAt(A.x, A.z), W = (lx, lz) => [A.x + lx * c + lz * sn, A.z - lx * sn + lz * c];
    for (const [lx, lz, fx, fz, act, up = 0] of this.watcherSpots(e, r, A)) {
      const [x, z] = W(lx, lz), [tx, tz] = W(fx, fz);
      if (!up) { // 땅에 선 사람: 막힌 곳, 물, 차도, 경기장, 소품 바닥과 높이가 크게 다른 곳은 건너뛴다
        if (w.isBlocked(x, z, 0.3) || w.nearTree?.(x, z, 0.3) || this.nearCar(x, z, 0.3) || this.onPitch(x, z, 0) || Math.abs(w.groundAt(x, z) - y0) > 1.2) continue;
        if (act === 'cheer' && Math.hypot(lx, lz) < PROP_R[e.key === 'festival' ? 'festival' : 'stage'] + 0.4) continue;
      }
      const look = { ...randomLook(r), season, bag: act === 'play' || act === 'sing' || act === 'sell' ? null : undefined };
      const ch = makeCharacter(look);
      if (up) ch.root.traverse((m) => { if (m.isMesh) m.material = performerMat(m.material); });
      ch.root.position.set(x, up ? y0 + up : w.groundAt(x, z), z);
      ch.root.rotation.y = Math.atan2(tx - x, tz - z);
      animateWalk(ch, 0, 0);
      e.wg.add(ch.root);
      e.people.push({ ch, act, ph: r() * 6, yaw: ch.root.rotation.y, beat: 0.8 + r() * 0.5 });
    }
  }
  updateWatchers(dt, open) {
    const P = this.g.player.pos, list = [];
    for (const [e, on] of [[this.ev, open], [this.fair, true]]) {
      if (!e) continue;
      const near = on && this.evDist(P.x, P.z, e) < 140;
      if (e.wg) e.wg.visible = near;
      if (!near) continue;
      if (!e.people) this.makeWatchers(e);
      list.push(...e.people);
    }
    const t = this.t;
    for (const p of list) {
      const ch = p.ch, k = t * p.beat + p.ph;
      ch.legL.rotation.x = ch.legR.rotation.x = 0; ch.kneeL.rotation.x = ch.kneeR.rotation.x = 0.04;
      ch.armL.rotation.z = ch.armR.rotation.z = 0; ch.body.position.y = 0;
      if (p.act === 'cheer') { // 박자에 맞춰 들썩이고, 가끔 두 팔을 머리 위로
        ch.body.position.y = Math.max(0, Math.sin(k * 5)) * 0.04;
        const up = Math.sin(k * 0.7) > 0.6;
        ch.armL.rotation.x = up ? -2.7 + Math.sin(k * 10) * 0.2 : -0.15; ch.armR.rotation.x = up ? -2.7 - Math.sin(k * 10) * 0.2 : -0.15;
      } else if (p.act === 'play') { // 기타 치듯 오른팔을 흔들고 왼팔은 앞으로
        ch.armL.rotation.x = -0.9; ch.armL.rotation.z = 0.5; ch.armR.rotation.x = -0.6 + Math.sin(k * 9) * 0.25;
        ch.body.position.y = Math.max(0, Math.sin(k * 4)) * 0.02;
      } else if (p.act === 'sing') { // 마이크를 든 손, 다른 팔은 가끔 위로
        ch.armR.rotation.x = -1.9; ch.armL.rotation.x = Math.sin(k * 0.9) > 0.3 ? -2.4 : -0.2;
      } else if (p.act === 'eat') { // 먹는 손을 입으로
        ch.armR.rotation.x = Math.sin(k * 1.3) > 0 ? -1.9 : -0.6; ch.armL.rotation.x = -0.6;
      } else if (p.act === 'browse' || p.act === 'sell') { // 탁자 위 물건을 집어 본다
        ch.armR.rotation.x = Math.sin(k * 0.8) > 0.2 ? -0.9 : -0.1; ch.armL.rotation.x = -0.1;
        ch.root.rotation.y = p.yaw + Math.sin(k * 0.4) * 0.25;
      } else { ch.armL.rotation.x = ch.armR.rotation.x = -0.05; ch.root.rotation.y = p.yaw + Math.sin(k * 0.3) * 0.2; } // 기다리며 두리번
    }
  }

  update(dt) {
    if (!this.s || !this.group.visible) return;
    this.t += dt;
    this.irumae.update(dt, this.g.player.pos);
    for (const l of this.lost) {
      if (!l.obj.visible) continue;
      const sp = l.obj.userData.spark;
      sp.rotation.y += dt * 2.5;
      sp.position.y = 0.5 + Math.sin(this.t * 3 + l.i) * 0.08;
      sp.material.opacity = 0.55 + Math.sin(this.t * 5 + l.i * 2) * 0.3;
    }
    const open = this.evOpen();
    if (this.ev) this.ev.obj.visible = open;
    if (this.fair) this.fair.obj.visible = true;
    this.updateWatchers(dt, open);
    // 대동제 밤 (어두워진 뒤 무대가 열린 동안) 무대 뒤 하늘에 불꽃
    const fire = open && this.ev.key === 'festival' && (this.night || 0) > 0.45;
    if (fire || this.fw?.list.length) {
      this.fw ||= new Fireworks(this.group);
      const e = this.ev;
      this.fw.update(dt, fire ? { x: e.x, y: this.g.world.groundAt(e.x, e.z), z: e.z, rot: e.obj.rotation.y } : null);
    }
    // 불꽃 아래(무대 90m 안)에선 하늘을 더 올려다볼 수 있게 한다 (player.js FollowCam.minPitch). 보통 한계로는 불꽃이 화면 위로 벗어난다
    const P = this.g.player.pos, under = fire && Math.hypot(P.x - this.ev.x, P.z - this.ev.z) < 90;
    this.g.cam.minPitch = under ? -0.6 : -0.15;
    if (under && this.fwTip !== this.day) { this.fwTip = this.day; this.g.toast(this.g.input.isTouch ? '🎆 불꽃놀이! 화면을 위로 밀면 하늘을 올려다봐요' : '🎆 불꽃놀이! 마우스를 위로 올리면 하늘을 올려다봐요'); }
  }
  hideAll() {
    this.g.cam.minPitch = -0.15;
    this.group.visible = false; this.day = -1;
    this.clearWatchers(this.ev); this.clearWatchers(this.fair);
  }

  // 행사 소품까지 거리 (천막 여러 동이면 가장 가까운 것)
  evDist(x, z, e = this.ev) { return e ? Math.min(...(e.tents || [e]).map((t) => Math.hypot(t.x - x, t.z - z))) : Infinity; }
  club() { return CLUBS.find((c) => c.id === this.F.club) || null; }
  buff() { return this.club()?.buff; } // 동아리 혜택 종류 (CLUB_PERKS)
  // 상호작용 후보 (game.checkZones)
  offers(x, z, offer) {
    if (!this.s) return;
    const im = this.irumae;
    if (im.group.visible) offer(Math.hypot(im.x - x, im.z - z), 2.6, { kind: 'fun', ref: { type: 'irumae' }, text: this.F.found === this.day ? '이루매에게 인사하기' : '앗, 이루매다!' });
    for (const l of this.lost) if (l.obj.visible) offer(Math.hypot(l.x - x, l.z - z), 1.8, { kind: 'fun', ref: { type: 'lost', l }, text: `${ITEMS[l.id].name.replace('주운 ', '')} 줍기` });
    // 행사 소품 5m 안이면 그 둘레 장소(자주터, 건물)보다 먼저 (장소는 2m 로 친다): 1.5m 로 친다
    if (this.ev && this.evOpen()) { const d = this.evDist(x, z); if (d < 5) offer(Math.min(d, 1.5), 5, { kind: 'fun', ref: { type: 'event', x, z }, text: `${this.ev.def.icon} ${this.ev.def.name}` }); }
    if (this.fair) { const d = this.evDist(x, z, this.fair); if (d < 5) offer(Math.min(d, 1.5), 5, { kind: 'fun', ref: { type: 'event', fair: true, x, z }, text: `${this.fair.def.icon} ${this.fair.def.name}` }); }
  }
  interact(ref) {
    if (ref.type === 'irumae') this.foundIrumae();
    else if (ref.type === 'lost') this.pickLost(ref.l);
    else if (ref.type === 'event') { // 박람회는 가장 가까운 천막의 분과부터, 푸드트럭은 가장 가까운 트럭 메뉴
      const e = this.menuEv = ref.fair ? this.fair : this.ev;
      const t = e.tents?.reduce((a, b) => (Math.hypot(a.x - ref.x, a.z - ref.z) < Math.hypot(b.x - ref.x, b.z - ref.z) ? a : b));
      this.menuTruck = t?.truck || null;
      this.eventMenu(e.key === 'clubfair' ? t?.club.id : undefined);
    }
  }

  // ---------------------------------------------------------- 이루매
  foundIrumae() {
    const g = this.g, s = this.s, F = this.F, st = this.hide;
    this.irumae.cheer();
    if (F.found === this.day) { g.toast(`🦅 ${IRUMAE_HELLO[Math.floor(Math.random() * IRUMAE_HELLO.length)]}`); return; }
    F.found = this.day;
    const fresh = !F.stickers[st.place];
    if (fresh) F.stickers[st.place] = this.day + 1;
    const n = Object.keys(F.stickers).length, xp = (fresh ? 40 : 15) + (this.buff() === 'photo' ? 20 : 0);
    let html = `<div class="irumae-find"><div class="ico">${st.icon}</div><p><span class="speaker">이루매</span>${esc(st.line)}</p></div>`;
    html += fresh ? `<p style="text-align:center">스티커 획득! <b>${esc(st.name)}</b> (${n}/${IRUMAE_STICKERS.length}) · 경험치 +${xp}</p>`
      : `<p style="text-align:center" class="muted">이미 가진 스티커예요. 경험치 +${xp}</p>`;
    const gifts = IRUMAE_GIFTS.filter((gf) => n >= gf.n && !F.gifts.includes(gf.n));
    for (const gf of gifts) {
      F.gifts.push(gf.n);
      s.inv[gf.item] = (s.inv[gf.item] || 0) + 1;
      html += `<p class="gift">🎁 ${esc(gf.text)} (${ITEMS[gf.item].icon} ${esc(ITEMS[gf.item].name)})</p>`;
    }
    html += '<p class="muted small">이루매는 서울시립대 상징 동물 장산곶매의 어린 매예요. 내일은 또 다른 곳에 숨어요. 스티커는 도장판(B)에서 볼 수 있어요.</p>';
    g.modal('🦅 이루매를 찾았다!', html, [{ label: '또 만나!', cls: 'primary next' }]);
    g.gainXP(xp);
    g.emit('action', { type: 'irumae', place: st.place });
    g.save();
  }
  // 도장판 아래 스티커 도감
  stickerHTML() {
    const F = this.F, n = Object.keys(F.stickers).length;
    const cells = IRUMAE_STICKERS.map((st) => {
      const P = this.g.placeById[st.place];
      return `<div class="stamp ${F.stickers[st.place] ? 'got' : ''}"><div class="ico">${F.stickers[st.place] ? st.icon : '🦅'}</div>${F.stickers[st.place] ? esc(st.name) : `??? <span class="muted">${esc(P?.name || '')}</span>`}</div>`;
    }).join('');
    const next = IRUMAE_GIFTS.find((gf) => !F.gifts.includes(gf.n));
    return `<p style="margin-top:16px"><b>이루매 스티커</b> <span class="muted small">${n}/${IRUMAE_STICKERS.length}${next ? ` · ${next.n}장이면 ${ITEMS[next.item].name}` : ''}</span></p><div class="grid">${cells}</div>`;
  }

  // ---------------------------------------------------------- 분실물
  pickLost(l) {
    const s = this.s, it = ITEMS[l.id];
    l.obj.visible = false;
    this.F.lost.got.push(l.i);
    s.inv[l.id] = (s.inv[l.id] || 0) + 1;
    this.g.toast(`${it.icon} ${it.name.replace('주운 ', '')}을(를) 주웠다. 대학본부 분실물 센터에 맡겨 주세요`, 'good');
    this.g.save();
  }
  lostHeld() { return LOST.reduce((n, id) => n + (this.s.inv[id] || 0), 0); }
  lostButton() {
    const s = this.s, n = this.lostHeld();
    return { label: '분실물 센터에 맡기기', sub: n ? `주운 물건 ${n}개 · 하나에 ${won(3000)}, 경험치 ${this.buff() === 'volunteer' ? `40 (${this.club().name})` : 20}` : '주운 물건이 없어요. 반짝이는 물건을 찾아보세요', disabled: !n, onClick: () => {
      const names = [];
      for (const id of LOST) if (s.inv[id]) { names.push(`${ITEMS[id].icon}×${s.inv[id]}`); s.inv[id] = 0; }
      this.F.returned += n; s.money += 3000 * n; this.g.gainXP((this.buff() === 'volunteer' ? 40 : 20) * n);
      this.g.toast(`🙏 ${names.join(' ')} 맡김. 주인에게 연락이 갔어요! ${won(3000 * n)} 사례`, 'gold');
      // 10개를 돌려주면 업적 '착한 시립대생' (achievements.js)
      this.g.emit('action', { type: 'lostfound', place: 'hq' });
      this.g.save();
    } };
  }

  // ---------------------------------------------------------- 하루 행사
  eventMenu(branch) {
    const g = this.g, s = this.s, e = this.menuEv || this.ev, def = e.def, done = this.F.ev.done;
    const buy = (m) => ({ label: `${m.icon} ${m.name}`, sub: won(m.price), disabled: s.money < m.price, onClick: () => {
      s.money -= m.price; g.advance(10);
      g.toast(`${m.icon} ${m.name} 냠냠!`);
    } });
    // 밴드 동아리면 공연 보기 경험치 2배
    const watch = (lines, xp0, min, xp = xp0 * (this.buff() === 'band' ? 2 : 1)) => ({ label: '공연 보기', sub: done.watch ? `${min}분 · 오늘은 이미 봤어요` : `${min}분 · 경험치 +${xp}`, onClick: async () => {
      if (e.key === 'festival' && (this.night || 0) > 0.45) await this.watchFireworks(e, () => g.advance(min)); // 대동제 밤: 무대와 불꽃을 비춘다
      else g.advance(min);
      if (!done.watch) { done.watch = true; g.gainXP(xp); }
      g.toast(lines[Math.floor(Math.random() * lines.length)].replace('{at}', e.P.name));
      g.emit('action', { type: 'event', place: e.P.id });
    } });
    const btns = [];
    let body = `<p>${esc(e.news)}</p><p class="muted small">📍 ${esc(e.P.name)} · ${hoursText(def)} · 가진 돈 ${won(s.money)}</p>`;
    if (e.key === 'foodtruck') { const T = this.menuTruck; if (T) body = `<p><b>${esc(T.name)} 트럭</b></p>` + body; btns.push(...(T?.menu || def.menu).map(buy)); }
    else if (e.key === 'festival') {
      btns.push(watch((this.night || 0) > 0.45 ? FESTIVAL_NIGHT_LINES : FESTIVAL_LINES, 30, 60), ...def.menu.map(buy));
      btns.push({ label: '🎟️ 손목밴드 받기', sub: s.inv.fest ? '이미 받았어요' : '대동제 기념품', disabled: !!s.inv.fest, onClick: () => { s.inv.fest = 1; g.toast('🎟️ 대동제 손목밴드를 찼다!', 'good'); } });
    } else if (e.key === 'busking') btns.push(watch(BUSKING_LINES, 20, 30));
    else if (e.key === 'flea') {
      body += '<p class="muted small">선배들이 쓰던 물건을 싸게 팔아요.</p>';
      btns.push(...def.sell.map((o) => ({ label: `${ITEMS[o.id].icon} ${ITEMS[o.id].name}`, sub: won(o.price), disabled: s.money < o.price, keep: true, onClick: () => {
        s.money -= o.price; s.inv[o.id] = (s.inv[o.id] || 0) + 1; g.toast(`${ITEMS[o.id].name}을(를) 싸게 샀다!`); this.eventMenu();
      } })));
    } else if (e.key === 'quiz') {
      btns.push({ label: '퀴즈 풀기', sub: done.quiz ? '오늘은 이미 풀었어요' : `맞히면 ${won(this.buff() === 'coding' ? 10000 : 5000)}${this.buff() === 'coding' ? ` (${this.club().name})` : ''}, 경험치 +20`, disabled: !!done.quiz, keep: true, onClick: () => this.quiz() });
    } else if (e.key === 'snack') {
      btns.push({ label: '간식 받기', sub: done.snack ? '오늘은 이미 받았어요' : '하루 한 번, 공짜', disabled: !!done.snack, onClick: () => {
        done.snack = true;
        const id = def.gift[Math.floor(Math.random() * def.gift.length)];
        s.inv[id] = (s.inv[id] || 0) + 1;
        g.toast(`${ITEMS[id].icon} ${ITEMS[id].name}을(를) 받았다. 시험 잘 봐요!`, 'good');
      } });
    } else if (e.key === 'clubfair') {
      const mine = this.club(), B = CLUB_BRANCHES.find((b) => b.id === branch);
      body += `<p class="muted small">시립대 중앙동아리 ${CLUBS.length}곳이 분과마다 천막을 냈어요. 한 곳에 들면 혜택이 있어요 (다음 학기 박람회 때 바꿀 수 있어요).${mine ? ` 지금: ${mine.icon} ${esc(mine.name)}` : ''}</p>`;
      if (!B) btns.push(...CLUB_BRANCHES.map((b) => ({ label: `${b.icon} ${b.name} · ${CLUBS.filter((c) => c.branch === b.id).length}곳`, sub: CLUB_PERKS[b.buff], keep: true, onClick: () => this.eventMenu(b.id) })));
      else {
        body += `<p class="small"><b>${B.icon} ${B.name}</b> · 혜택: ${esc(CLUB_PERKS[B.buff])}</p>`;
        btns.push({ label: '← 다른 분과 보기', keep: true, onClick: () => this.eventMenu() });
      }
      if (B) btns.push(...CLUBS.filter((c) => c.branch === B.id).map((c) => ({ label: `${c.icon} ${c.name}`, sub: this.F.club === c.id ? `가입한 동아리 · ${c.kind}` : `${c.kind}${c.buff !== B.buff ? ` · ${c.perk}` : ''}`, disabled: this.F.club === c.id, onClick: () => {
        const first = !this.F.club;
        this.F.club = c.id; this.F.clubDay = this.day;
        if (first) g.gainXP(30);
        const line = c.line || `동아리방은 ${c.room}이에요. 놀러 오세요!`;
        g.toast(`${c.icon} ${c.name}에 ${first ? '가입했다' : '옮겼다'}! "${line}"${first ? ' · 경험치 +30' : ''}`, 'good');
        g.emit('action', { type: 'club', place: e.P.id });
        g.save();
      } })));
    } else if (e.key === 'blossom') {
      btns.push(...def.menu.map(buy));
      btns.push({ label: '📸 벚꽃 아래 사진 찍기', sub: done.photo ? '오늘은 이미 찍었어요' : '하루 한 번 · 경험치 +15', disabled: !!done.photo, onClick: () => {
        done.photo = true; g.gainXP(15); g.advance(10);
        const firstPic = !s.inv.blossom_photo;
        s.inv.blossom_photo = (s.inv.blossom_photo || 0) + 1;
        g.toast(firstPic ? '📸 찰칵! 분홍 꽃잎 아래 인생 사진 한 장. 🖼️ 벚꽃 사진을 가방에 넣었다' : '📸 찰칵! 올해 벚꽃도 예쁘다', 'good');
      } });
    } else if (e.key === 'founding') {
      btns.push({ label: '🍡 개교기념 떡 받기', sub: done.tteok ? '오늘은 이미 받았어요' : '하루 한 번', disabled: !!done.tteok, onClick: () => { done.tteok = true; s.inv.tteok = (s.inv.tteok || 0) + 1; g.toast('🍡 개교기념 떡을 받았다. 학교 생일 축하해!', 'good'); } });
      btns.push({ label: '🎖️ 기념 배지 받기', sub: s.inv.badge ? '이미 받았어요' : '1918년 5월 1일 개교', disabled: !!s.inv.badge, onClick: () => { s.inv.badge = 1; g.gainXP(20); g.toast('🎖️ 개교기념 배지를 받았다!', 'gold'); } });
    }
    g.modal(`${def.icon} ${def.name}`, body, btns);
  }
  // 대동제 밤 '공연 보기': 관객 맨 뒤에서 무대를 보다가 고개를 들어 무대 뒤 하늘의 불꽃을 본다.
  //   무대 앞에선 불꽃이 40~60도 위에서 터져, 따라가는 카메라로는 끝까지 올려다봐도 화면 위로 벗어난다. inside: 화면이 검을 때 할 일 (본 시간 넘기기)
  async watchFireworks(e, inside) {
    const g = this.g, D = g.cine;
    if (D.playing) { inside(); return; }
    const r = e.obj.rotation.y, fx = Math.sin(r), fz = Math.cos(r), y0 = g.world.groundAt(e.x, e.z); // 무대 앞(소품 +z) 방향
    const at = (fwd, up) => new THREE.Vector3(e.x + fx * fwd, y0 + up, e.z + fz * fwd);
    D.begin();
    await D.fade(true, { ms: 350 });
    this.fw ||= new Fireworks(this.group);
    this.fw.rush = true;
    const cam = g.cam.camera, stage = at(0, 2.6), sky = at(-24, 30), look = new THREE.Vector3(), t0 = performance.now();
    // 무대 앞 17m (구경꾼 뒤) 눈높이에서 조금씩 다가가며, 2.7초부터 2.6초 동안 무대에서 하늘로 고개를 든다
    D.shot(() => {
      const t = (performance.now() - t0) / 1000, d = 17 - Math.min(t, 10) * 0.12;
      const x = e.x + fx * d + fz * 1.2, z = e.z + fz * d - fx * 1.2;
      cam.position.set(x, g.world.groundAt(x, z) + 1.9, z);
      cam.lookAt(look.lerpVectors(stage, sky, ss(2.7, 5.3, t)));
    });
    await D.fade(false, { ms: 700 });
    await wait(8800);
    await D.fade(true, { ms: 800 });
    this.fw.rush = false;
    inside();
    D.end();
    await D.fade(false, { ms: 700 });
  }
  quiz() {
    const g = this.g, s = this.s, q = QUIZ.uos[Math.floor(Math.random() * QUIZ.uos.length)], prize = this.buff() === 'coding' ? 10000 : 5000;
    this.F.ev.done.quiz = true;
    const order = q.a.map((t, i) => ({ t, ok: i === q.c })).sort(() => Math.random() - 0.5);
    g.modal('❓ 이루매 깜짝 퀴즈', `<p><span class="speaker">이루매</span>시립대 문제 하나! 맞히면 상금이 있매!</p><div class="quiz-q">${esc(q.q)}</div>`, order.map((o, i) => ({
      label: `${i + 1}. ${o.t}`, keep: true, onClick: (btn) => {
        btn.classList.add(o.ok ? 'correct' : 'wrong');
        if (o.ok) { s.money += prize; g.gainXP(20); }
        setTimeout(() => { g.forceCloseModal(); g.toast(o.ok ? `🎉 정답! 상금 ${won(prize)}` : `아쉬워요. 정답은 "${q.a[q.c]}"`, o.ok ? 'gold' : ''); g.refreshHUD(); }, 800);
      },
    })), { noClose: true });
  }

  // HUD 할 일 아래 오늘 소식 두 줄
  // 길 안내 대상: 오늘 행사 자리, 이루매 소문 장소 (못 찾은 날만). 지도 검색, 큰 지도에서 쓴다
  eventDest() {
    const e = this.ev;
    if (!e || !this.group.visible) return null;
    return { name: `${e.def.name} (오늘 행사)`, icon: e.def.icon, x: e.x, z: e.z, kind: 'event', short: e.def.name, label: `${e.def.name} ${hoursText(e.def)}`, open: this.evOpen() };
  }
  irumaeDest() {
    const P = this.hidePlace;
    if (!P || !this.group.visible || this.F.found === this.day) return null;
    const d = this.g.dests?.find((q) => q.name === P.name);
    return { ...(d || { x: P.spot[0], z: P.spot[1] }), name: `${P.name} (이루매 소문)`, icon: '🦅', kind: 'irumae', short: P.name, at: P.spot };
  }
  fairDest() { const e = this.fair; return e && this.group.visible ? { name: `${e.def.name} (자주터)`, icon: e.def.icon, x: e.x, z: e.z, kind: 'event', short: e.def.name, label: e.def.name, open: true } : null; }
  mapDests() { return [this.eventDest(), this.fairDest(), this.irumaeDest()].filter(Boolean); }
  // 작은 지도에 행사 자리
  miniMarks() { return [this.ev && this.evOpen() && this.ev, this.fair].filter(Boolean).map((e) => ({ x: e.x, z: e.z, icon: e.def.icon })); }
  irumaeLabelPos() { const im = this.irumae; return im.group.visible && this.group.visible ? [im.x, this.g.world.groundAt(im.x, im.z) + 1.9, im.z] : [1e9, 0, 1e9]; }
  eventLabelPos() { const e = this.ev; return e && this.group.visible && this.evOpen() ? [e.x, this.g.world.groundAt(e.x, e.z) + (e.def.prop === 'stage' ? 5.5 : 3.6), e.z] : [1e9, 0, 1e9]; }
}
