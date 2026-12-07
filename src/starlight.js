// 음악관 앞 밤 풍경: 잔디 계단(노천극장)에 둘러앉아 술과 야식을 먹는 무리, 그리고 '별빛 영화제' 야외 상영.
// 자리: music.js 의 잔디 계단(가운데 C, 반지름 25.3~43.2m, 방위 9~91°)과 하늘못 물가 나무 무대 데크(반지름 6.5~14.3m).
//   스크린(에어스크린)은 데크 위 못 쪽 난간 앞(반지름 7.6m)에서 잔디 계단 쪽을 보고 서고, 관객은 잔디 계단에 앉는다. 방위 50.6° 는 층층 물길이라 비운다.
// 시간: 모임은 밤 7시~새벽 2시, 영화제는 밤 7시 반~10시 반(상영 8~10시).
// 상영작: 영화 '비긴 어게인'(2013)의 이어폰 분배기로 음악을 나눠 들으며 밤거리를 걷는 장면을 우리 캐릭터로 다시 그린 것.
//   영화 영상·음악·포스터는 쓰지 않는다. 스크린 속 장면은 따로 만든 작은 3D 장면을 렌더 타깃으로 찍어 붙인다.
import * as THREE from 'three';
import { makeCharacter, animateWalk } from './player.js';
import { randomLook } from './figure.js';

const R2 = Math.PI / 180;
const C = [192.5, -64.0];
const at = (r, deg) => [C[0] + Math.cos(deg * R2) * r, C[1] + Math.sin(deg * R2) * r];
const TREAD = (k) => 25.3 + (k + 0.5) * (43.2 - 25.3) / 6; // 잔디 계단 k 번째 단 가운데 반지름
const CHAN = 50.6;
const SCREEN = { r: 7.6, deg: 52, w: 9, h: 4.9, lift: 0.8 }; // lift: 데크 위 화면 밑 높이 (2026 블로그 사진: 에어스크린 밑 틀이 무릎께)
const PICNICS = [
  { r: 20.6, deg: 27, n: 4, rot: 0.3 },
  { r: 21.2, deg: 76, n: 4, rot: -0.5 },
  { r: TREAD(3), deg: 22, n: 3, rot: 1.1 },
];
const inShow = (h) => h >= 19.5 && h < 22.5;
const inMovie = (h) => h >= 20 && h < 22;
const inPicnic = (h) => h >= 19 || h < 2;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const mesh = (geo, color, basic = false) => new THREE.Mesh(geo, basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }));
// text: 글자가 있으면 글꼴(Pretendard)을 다 받은 뒤 한 번 더 그린다
function canvasTex(w, h, draw, text = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (text) document.fonts?.ready.then(() => { x.clearRect(0, 0, w, h); draw(x, w, h); t.needsUpdate = true; });
  return t;
}
const FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';

// 땅에 앉은 자세. pose 0: 무릎 세우기, 1: 다리 뻗기. 엉덩이가 땅 위 0.12m 에 오게 몸을 내린다 (엉덩이 관절 높이 0.9)
function sit(ch, pose) {
  const [leg, knee] = pose === 0 ? [-2.2, 1.42] : [-1.5, 0.1];
  ch.legL.rotation.x = ch.legR.rotation.x = leg;
  ch.kneeL.rotation.x = ch.kneeR.rotation.x = knee;
  ch.armL.rotation.x = ch.armR.rotation.x = pose === 0 ? -0.75 : -0.35;
}
function seated(look, x, z, y, face, pose) {
  const ch = makeCharacter({ ...look, bag: null, shadows: false });
  ch.root.position.set(x, y - 0.78, z);
  ch.root.rotation.y = face;
  sit(ch, pose);
  ch.pose = pose;
  return ch;
}

// 돗자리 가운데 야식: 치킨 상자, 피자 상자, 캔, 소주병, 과자 봉지, 작은 등
function snacks(r) {
  const g = new THREE.Group();
  const box = mesh(new THREE.BoxGeometry(0.34, 0.08, 0.3), '#efe2c6'); box.position.set(-0.12, 0.04, 0.05);
  g.add(box);
  for (let i = 0; i < 6; i++) { const b = mesh(new THREE.SphereGeometry(0.045, 8, 6), '#b9682c'); b.scale.set(1, 0.7, 1.5); b.position.set(-0.22 + (i % 3) * 0.1, 0.09, -0.02 + Math.floor(i / 3) * 0.12); b.rotation.y = r() * 3; g.add(b); }
  if (r() < 0.6) {
    const pz = mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), '#c9a46a'); pz.position.set(0.28, 0.02, -0.2); g.add(pz);
    const pie = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.015, 16), '#e2a748'); pie.position.set(0.28, 0.05, -0.2); g.add(pie);
  }
  const can = ['#d9d9d9', '#2a6fd1', '#c8302c', '#e8c547'];
  for (let i = 0; i < 4; i++) { const c = mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10), can[i]); c.position.set(0.2 + r() * 0.3 - 0.15, 0.06, 0.18 + r() * 0.15); g.add(c); }
  for (let i = 0; i < 2; i++) {
    const b = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 10), '#2f8f4e'); b.position.set(0.05 + i * 0.09, 0.08, -0.05); g.add(b);
    const n = mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.07, 8), '#2f8f4e'); n.position.set(0.05 + i * 0.09, 0.195, -0.05); g.add(n);
  }
  const bag = mesh(new THREE.BoxGeometry(0.2, 0.03, 0.26), '#f2c14e'); bag.position.set(-0.1, 0.015, -0.3); bag.rotation.y = 0.5; g.add(bag);
  const lamp = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.14, 10), '#ffd27a', true); lamp.position.set(0.0, 0.07, 0.32); g.add(lamp);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffcf7a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(1.3, 1.3, 1); halo.position.set(0, 0.12, 0.32); g.add(halo);
  return g;
}
let GLOW = null;
function glowTex() {
  return (GLOW ||= canvasTex(64, 64, (x, w) => { const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, w); }));
}
// 돗자리: 파랑·흰 줄무늬
const MAT_TEX = () => canvasTex(64, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f1f1ea' : ['#3f7fd6', '#d65c5c', '#47b37a'][0]; x.fillRect(i * 8, 0, 8, 64); } });

// ------------------------------------------------------------------ 스크린 속 영화
class Movie {
  constructor(low) {
    this.rt = new THREE.WebGLRenderTarget(low ? 384 : 512, low ? 208 : 280, { samples: low ? 0 : 4 });
    const S = this.scene = new THREE.Scene();
    S.background = new THREE.Color('#0c1633');
    S.fog = new THREE.Fog('#0c1633', 18, 70);
    this.cam = new THREE.PerspectiveCamera(38, this.rt.width / this.rt.height, 0.1, 200);
    S.add(new THREE.HemisphereLight('#9fb2ff', '#2a2438', 1.6));
    const key = new THREE.DirectionalLight('#ffd6a0', 2.2); key.position.set(3, 6, 5); S.add(key);
    const r = rng(11);
    // 거리: 길바닥, 길 건너 건물(불 켜진 창), 간판, 가로등. 사람은 제자리걸음, 거리가 뒤로 흐른다
    const ground = mesh(new THREE.PlaneGeometry(400, 30), '#2c3038'); ground.rotation.x = -Math.PI / 2; S.add(ground);
    const curb = mesh(new THREE.BoxGeometry(400, 0.12, 0.25), '#596070'); curb.position.set(0, 0.06, -3.2); S.add(curb);
    this.set = new THREE.Group(); S.add(this.set);
    const winTex = [0, 1, 2].map((v) => canvasTex(128, 256, (x, w, h) => {
      x.fillStyle = ['#1c2235', '#2a2230', '#1d2a2c'][v]; x.fillRect(0, 0, w, h);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) {
        const q = r(); x.fillStyle = q < 0.45 ? '#ffd88e' : q < 0.6 ? '#c4e2ff' : '#11151f';
        x.fillRect(8 + i * 20, 8 + j * 15.5, 12, 9);
      }
    }));
    const SIGN = ['#ff4fa3', '#3fd0ff', '#ffd23f', '#ff5a3c', '#8cff6a', '#b07cff'];
    this.L = 120;
    for (let x = -this.L / 2; x < this.L / 2;) {
      const w = 6 + r() * 7, h = 10 + r() * 26, d = 8;
      const t = winTex[Math.floor(r() * 3)].clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 7, h / 14); t.needsUpdate = true;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ map: t }));
      b.position.set(x + w / 2, h / 2, -10 - r() * 2); this.set.add(b);
      for (let k = 0, n = 1 + Math.floor(r() * 2); k < n; k++) {
        const s = mesh(new THREE.BoxGeometry(1.2 + r() * 2, 0.5 + r() * 0.9, 0.15), SIGN[Math.floor(r() * SIGN.length)], true);
        s.position.set(x + 1 + r() * (w - 2), 3 + r() * 5, b.position.z + d / 2 + 0.1); this.set.add(s);
      }
      x += w + 0.4;
    }
    for (let x = -this.L / 2; x < this.L / 2; x += 9) {
      const pole = mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6), '#22262e'); pole.position.set(x, 2.1, -2.6); this.set.add(pole);
      const head = mesh(new THREE.SphereGeometry(0.22, 10, 8), '#ffe2a8', true); head.position.set(x, 4.25, -2.6); this.set.add(head);
    }
    const moon = mesh(new THREE.SphereGeometry(3, 16, 12), '#fff3cf', true); moon.position.set(30, 48, -120); moon.material.fog = false; S.add(moon);
    // 두 사람: 여자(긴 머리, 낙타색 웃옷)와 남자(짧은 머리, 짙은 재킷)가 +x 로 나란히 걷는다
    this.her = makeCharacter({ skin: '#f1cfb4', hair: '#5a3a28', hairStyle: 1, shirt: '#c9a36a', pants: '#2d3a5c', inner: '#f2f2f0', shoe: '#f2f2f0', outer: 2, bag: null, tee: false });
    this.him = makeCharacter({ skin: '#e8c3a2', hair: '#2e2420', hairStyle: 0, shirt: '#3b4250', pants: '#1f1f22', inner: '#d9d9d9', shoe: '#1b1b1b', outer: 2, bag: null, tee: false });
    this.her.root.position.set(0, 0, 0.42); this.him.root.position.set(0, 0, -0.42);
    for (const c of [this.her, this.him]) { c.root.rotation.y = Math.PI / 2; S.add(c.root); }
    // 남자는 여자 쪽 손(armL)에 휴대폰을 들고, 분배기에서 나온 두 줄이 두 사람 귀로 간다
    const phone = mesh(new THREE.BoxGeometry(0.075, 0.14, 0.012), '#101318'); phone.position.set(-0.03, -0.6, 0.1); phone.rotation.x = -0.6;
    this.him.armL.add(phone);
    this.him.armL.rotation.x = -0.6;
    S.updateMatrixWorld(true);
    const p = phone.getWorldPosition(new THREE.Vector3()), split = p.clone().add(new THREE.Vector3(0, 0.12, 0.05));
    const wire = (ear) => {
      const mid = ear.clone().lerp(split, 0.5); mid.y -= 0.12;
      return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([ear, mid, split]), 24, 0.01, 5), new THREE.MeshBasicMaterial({ color: '#f4f4f4' }));
    };
    S.add(wire(new THREE.Vector3(0.02, 1.6, 0.42 - 0.09)), wire(new THREE.Vector3(0.02, 1.6, -0.42 + 0.09)));
    S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(split, p), 2, 0.008, 5), new THREE.MeshBasicMaterial({ color: '#f4f4f4' })));
    // 장면: 옆에서 따라가기 → 앞에서 둘 → 앞에서 걸어오는 모습 → 멀리서 거리와 함께
    this.shots = [
      { pos: [1.3, 1.4, 4.0], look: [0.2, 1.2, 0], dur: 6, drift: [0.12, 0, 0] },
      { pos: [2.1, 1.55, 1.9], look: [0, 1.45, 0], dur: 5, drift: [0, 0, -0.08] },
      { pos: [5.5, 1.5, 0.2], look: [0, 1.15, 0], dur: 5, drift: [-0.25, 0, 0] },
      { pos: [-1.5, 2.4, 7.5], look: [0.8, 1.7, -3], dur: 6, drift: [0.25, 0, 0] },
    ];
    this.t = 0; this.shot = 0; this.st = 0;
  }
  render(renderer, dt) {
    this.t += dt; this.st += dt;
    let s = this.shots[this.shot];
    if (this.st > s.dur) { this.st = 0; this.shot = (this.shot + 1) % this.shots.length; s = this.shots[this.shot]; }
    const v = 1.25;
    for (const o of this.set.children) { o.position.x -= v * dt; if (o.position.x < -this.L / 2 - 8) o.position.x += this.L; }
    animateWalk(this.her, v, dt); animateWalk(this.him, v, dt);
    this.him.armL.rotation.x = -0.6; // 휴대폰 든 손은 그대로
    // 음악에 맞춰 고개(몸)를 살짝 끄덕인다
    this.her.body.rotation.x = Math.max(0, Math.sin(this.t * 4.2)) * 0.04;
    this.him.body.rotation.x = Math.max(0, Math.sin(this.t * 4.2 + 0.4)) * 0.04;
    this.cam.position.set(s.pos[0] + s.drift[0] * this.st, s.pos[1] + s.drift[1] * this.st, s.pos[2] + s.drift[2] * this.st);
    this.cam.lookAt(s.look[0], s.look[1], s.look[2]);
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(this.rt);
    renderer.render(this.scene, this.cam);
    renderer.setRenderTarget(prev);
  }
}

export class Starlight {
  constructor(world, scene, { low = false } = {}) {
    this.world = world; this.scene = scene; this.low = low;
    this.built = false;
  }
  // 처음 보일 때 만든다 (낮에만 노는 사람은 만들 일이 없다)
  build() {
    this.built = true;
    const W = this.world, r = rng(23);
    const gy = (x, z) => W.groundAt(x, z);
    this.picnic = new THREE.Group(); this.show = new THREE.Group();
    this.people = [];
    // 모임: 돗자리 + 둘러앉은 사람 + 야식
    for (const G of PICNICS) {
      const [x, z] = at(G.r, G.deg), y = gy(x, z);
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), new THREE.MeshLambertMaterial({ map: MAT_TEX() }));
      mat.rotation.set(-Math.PI / 2, 0, G.rot); mat.position.set(x, y + 0.02, z); this.picnic.add(mat);
      const sn = snacks(r); sn.position.set(x, y + 0.03, z); sn.rotation.y = G.rot; this.picnic.add(sn);
      const n = this.low ? Math.min(3, G.n) : G.n;
      for (let i = 0; i < n; i++) {
        const a = G.rot + (i / n) * Math.PI * 2 + 0.4, px = x + Math.cos(a) * 0.95, pz = z + Math.sin(a) * 0.82;
        const ch = seated(randomLook(r), px, pz, y + 0.02, Math.atan2(x - px, z - pz), i % 2);
        if (i % 2 === 0) { // 캔 든 사람: 가끔 마신다
          const can = mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10), ['#2a6fd1', '#d9d9d9', '#c8302c'][i % 3]);
          can.position.set(0, -0.6, 0.12); ch.armR.add(can);
          ch.drink = 2 + r() * 6;
        }
        ch.sway = r() * 6;
        this.people.push(ch); this.picnic.add(ch.root);
      }
    }
    // 영화제: 스크린, 틀, 다리, 제목 띠, 영사기와 빛줄기, 관객
    const [sx, sz] = at(SCREEN.r, SCREEN.deg), n = [Math.cos(SCREEN.deg * R2), Math.sin(SCREEN.deg * R2)];
    const face = Math.atan2(n[0], n[1]), side = [n[1], -n[0]];
    const base = gy(sx, sz), cy = base + SCREEN.lift + SCREEN.h / 2;
    this.card = this.cardTex(false); this.endCard = this.cardTex(true);
    this.scr = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ map: this.card }));
    this.scr.position.set(sx, cy, sz); this.scr.rotation.y = face;
    const frame = mesh(new THREE.BoxGeometry(SCREEN.w + 0.4, SCREEN.h + 0.4, 0.14), '#16181d');
    frame.position.set(sx - n[0] * 0.09, cy, sz - n[1] * 0.09); frame.rotation.y = face;
    this.show.add(this.scr, frame);
    for (const s of [-1, 1]) {
      const px = sx + side[0] * s * (SCREEN.w / 2 + 0.1) - n[0] * 0.25, pz = sz + side[1] * s * (SCREEN.w / 2 + 0.1) - n[1] * 0.25, pb = gy(px, pz);
      const H = cy + SCREEN.h / 2 + 1.1 - pb;
      const post = mesh(new THREE.BoxGeometry(0.2, H, 0.2), '#3a3e46'); post.position.set(px, pb + H / 2, pz); this.show.add(post);
    }
    const title = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w * 0.8, 0.8), new THREE.MeshBasicMaterial({ map: this.titleTex(), transparent: true }));
    title.position.set(sx + n[0] * 0.02, cy + SCREEN.h / 2 + 0.65, sz + n[1] * 0.02); title.rotation.y = face;
    this.show.add(title);
    // 영사기: 관객 뒤 위쪽 단에서
    const [qx, qz] = at(TREAD(5) - 0.4, 46), qy = gy(qx, qz);
    const table = mesh(new THREE.BoxGeometry(0.7, 0.72, 0.5), '#5a4a3a'); table.position.set(qx, qy + 0.36, qz); table.rotation.y = face;
    const proj = mesh(new THREE.BoxGeometry(0.34, 0.16, 0.3), '#202227'); proj.position.set(qx, qy + 0.8, qz); proj.rotation.y = face;
    this.show.add(table, proj);
    const lens = new THREE.Vector3(qx - n[0] * 0.16, qy + 0.82, qz - n[1] * 0.16);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(sx + side[0] * a * SCREEN.w / 2 + n[0] * 0.05, cy + b * SCREEN.h / 2, sz + side[1] * a * SCREEN.w / 2 + n[1] * 0.05));
    const bp = [];
    for (let i = 0; i < 4; i++) { const A = corners[i], B = corners[(i + 1) % 4]; bp.push(lens.x, lens.y, lens.z, A.x, A.y, A.z, B.x, B.y, B.z); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
    this.beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: '#a9c2ff', transparent: true, opacity: 0.045, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.show.add(this.beam);
    // 관객: 잔디 계단 0~4단, 물길과 양 끝은 비운다
    const max = this.low ? 10 : 20;
    const seats = [];
    for (let k = 0; k < 5; k++) {
      const R = TREAD(k);
      for (let deg = 14; deg <= 88; deg += (1.25 / R) / R2) if (Math.abs(deg - CHAN) > 3.2 && r() < 0.42) seats.push([R, deg + (r() - 0.5) * 0.6]);
    }
    seats.sort(() => r() - 0.5);
    for (const [R, deg] of seats.slice(0, max)) {
      const [x, z] = at(R - 0.4, deg), y = gy(x, z);
      const ch = seated(randomLook(r), x, z, y, Math.atan2(sx - x, sz - z), r() < 0.6 ? 0 : 1);
      ch.sway = r() * 6; ch.watch = true;
      this.people.push(ch); this.show.add(ch.root);
    }
    this.picnic.visible = this.show.visible = false;
    this.scene.add(this.picnic, this.show);
    this.screenPos = new THREE.Vector3(sx, cy, sz); this.screenN = new THREE.Vector3(n[0], 0, n[1]);
  }
  titleTex() {
    const t = canvasTex(1024, 92, (x, w, h) => {
      x.fillStyle = 'rgba(10,14,30,.88)'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#f2c75c'; x.font = `800 52px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('★ 별빛 영화제 ★', w / 2, h / 2 + 2);
    }, true);
    return t;
  }
  // 상영 전·후 화면
  cardTex(end) {
    return canvasTex(512, 280, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1433'); g.addColorStop(1, '#1d2a55'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      const r = rng(5); x.fillStyle = '#fff';
      for (let i = 0; i < 70; i++) { x.globalAlpha = 0.3 + r() * 0.7; x.fillRect(r() * w, r() * h * 0.8, 1.6, 1.6); }
      x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = '#f2c75c'; x.font = `800 44px ${FONT}`; x.fillText('별빛 영화제', w / 2, h * 0.36);
      x.fillStyle = '#ffffff'; x.font = `600 24px ${FONT}`;
      x.fillText(end ? '오늘 상영은 끝났어요. 조심히 들어가세요!' : '오늘의 영화 〈비긴 어게인〉', w / 2, h * 0.6);
      if (!end) { x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `500 20px ${FONT}`; x.fillText('밤 8시 상영 · 음악관 앞 잔디 계단', w / 2, h * 0.76); }
    }, true);
  }
  update(dt, hour, camera, renderer) {
    const picnic = inPicnic(hour), show = inShow(hour);
    if (!picnic && !show) { if (this.built) this.picnic.visible = this.show.visible = false; return; }
    const near = Math.hypot(camera.position.x - C[0] - 20, camera.position.z - C[1] - 20) < 230;
    if (!near) { if (this.built) this.picnic.visible = this.show.visible = false; return; }
    if (!this.built) this.build();
    this.picnic.visible = picnic; this.show.visible = show;
    this.t = (this.t || 0) + dt;
    for (const ch of this.people) {
      if (!ch.root.parent?.visible) continue;
      ch.root.rotation.z = Math.sin(this.t * 0.7 + ch.sway) * (ch.watch ? 0.015 : 0.04);
      if (ch.drink != null) { // 캔을 들어 마시고 내려놓는다
        ch.drink -= dt;
        const k = ch.drink < 0 ? Math.sin(Math.min(1, -ch.drink / 1.6) * Math.PI) : 0;
        ch.armR.rotation.x = (ch.pose === 0 ? -0.75 : -0.35) * (1 - k) - 2.1 * k;
        ch.armR.rotation.z = 0.35 * k;
        if (ch.drink < -1.6) ch.drink = 5 + (ch.sway * 7.3) % 7;
      }
    }
    if (!show) return;
    const playing = inMovie(hour);
    this.beam.visible = playing;
    const mat = this.scr.material;
    if (!playing) { const card = hour < 20 ? this.card : this.endCard; if (mat.map !== card) { mat.map = card; mat.needsUpdate = true; } mat.color.setScalar(1); return; }
    // 스크린이 화면 쪽을 보고 가까울 때만 영화를 찍는다 (초당 20장)
    const toCam = camera.position.clone().sub(this.screenPos), d = toCam.length();
    if (d > 170 || toCam.dot(this.screenN) < 0) return;
    this.movie ||= new Movie(this.low);
    if (mat.map !== this.movie.rt.texture) { mat.map = this.movie.rt.texture; mat.needsUpdate = true; }
    this.acc = (this.acc || 0) + dt;
    if (this.acc >= 0.05) { this.movie.render(renderer, this.acc); this.acc = 0; }
    mat.color.setScalar(0.93 + Math.random() * 0.07); // 영사기 깜빡임
  }
}
