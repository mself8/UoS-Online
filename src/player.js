// 캐릭터 모양, 조작, 카메라, 충돌
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { pointInPoly, closestOnPoly } from './world.js';
import { figureParts, paletteOf, bake, JOINT, makeBike } from './figure.js';
import { wearGwajam, SLEEVE } from './gwajam.js';

export { makeBike };

// 사람 하나 (플레이어, 이름 있는 인물). 몸통은 한 덩어리, 팔과 다리(허벅지, 무릎 아래)만 따로 움직인다.
// o: shirt, pants, hair, skin, bag(색, null이면 없음), hairStyle(0~5), outer(0 없음, 1 후드, 2 겉옷), inner, shoe, skirt, sling,
//    gwajam(과잠: { dept, uos, lite } → gwajam.js, 몸판은 shirt 색)
const charMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
charMat.userData.shared = true; // 모든 사람이 같이 쓴다: 세트·소품을 치울 때 버리지 않는다 (cine.js)
let HQ = null;
export function makeCharacter(o = {}) {
  const P = (HQ ||= figureParts(1));
  const look = { ...o, bag: o.bag === undefined ? '#20262e' : o.bag };
  const gj = look.gwajam && (look.gwajam === true ? {} : look.gwajam);
  if (gj) { look.outer = 2; look.inner = look.shirt; } // 과잠: 깃 선 겉옷, 앞섶은 몸판 색 (닫힌 똑딱단추)
  const pal = paletteOf(look, o.season), palArm = gj ? paletteOf({ ...look, shirt: gj.sleeve || SLEEVE }, o.season) : pal; // 과잠 소매는 흰 가죽
  const root = new THREE.Group();
  const geos = [P.core, P.hair[look.hairStyle ?? 0] || P.hair[0]];
  if (look.outer === 1) geos.push(P.hood); else if (look.outer === 2) geos.push(P.jacket);
  if (look.skirt) geos.push(P.skirt);
  if (look.bag) geos.push(look.sling ? P.sling : P.pack);
  const body = new THREE.Mesh(bake(mergeGeometries(geos.map((g) => g.clone())), pal), charMat);
  root.add(body);
  const limb = (geo, x, y, parent, p = pal) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    pivot.add(new THREE.Mesh(bake(geo.clone(), p), charMat));
    parent.add(pivot);
    return pivot;
  };
  const J = JOINT;
  const legL = limb(P.thigh, -J.hipX, J.hipY, root), legR = limb(P.thigh, J.hipX, J.hipY, root);
  const kneeL = limb(P.shin, 0, -J.thigh, legL), kneeR = limb(P.shin, 0, -J.thigh, legR);
  const armL = limb(P.armL, -J.armX, J.armY, root, palArm), armR = limb(P.armR, J.armX, J.armY, root, palArm);
  root.traverse((m) => { if (m.isMesh) m.castShadow = !!o.shadows; });
  const ch = { root, legL, legR, kneeL, kneeR, armL, armR, body, phase: 0 };
  if (gj) wearGwajam(ch, look.shirt, gj);
  return ch;
}

// 벽 너머 비침 (사용자 2026-12: "방향 전환하거나 할 때 건물 땜에 내 캐릭터 안 보이는 경우가 있음"): 내 캐릭터 윗몸(몸통, 팔)을
// 한 번 더 그리되, 앞에 다른 것이 있는 자리에서만 보이게 한다 (깊이가 '더 멀 때만' 통과). 캐릭터보다 먼저, 건물보다 뒤에 그려야
// 제 팔다리가 몸통을 가리는 곳에는 안 생긴다. 다리는 빼서 땅에 살짝 묻힌 발이 비치지 않게 한다
const XRAY = new THREE.MeshBasicMaterial({ color: '#9ad1ff', depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false });
function addXray(ch) {
  ch.root.traverse((m) => { if (m.isMesh) m.renderOrder = 11; });
  for (const part of [ch.body, ch.armL.children[0], ch.armR.children[0]]) {
    const x = new THREE.Mesh(part.geometry, XRAY);
    x.name = '벽 너머 비침'; x.renderOrder = 10; x.castShadow = false; x.userData.noGroundCheck = true;
    part.add(x);
  }
}

export const RIDE_LIFT = 0.2; // 따릉이 안장 높이만큼 몸을 올린다
// 걷기·달리기·자전거·자전거 Shift 빠르기 (m/s). 사용자 2026-12-09 "1.3배 더 빠르게": 4.6·8·11·16 의 1.3배
const SPEED = { walk: 4.6 * 1.3, run: 8 * 1.3, bike: 11 * 1.3, bikeRun: 16 * 1.3 };
// 점프 (사용자 2026-12-10 "점프했을 때 지형지물이나 여러가지를 넘을 수 있게, 물론 점프가 더 높아야겠지"):
//   v 위 속도 (중력 20 에 정점 약 1.6m, 예전 6.2 는 1m), clear: 둘레 높은 쪽 땅에서 윗면까지 이만큼 이하인 물체만 넘거나 올라선다, drop: 3m 안 가장 낮은 땅에서 윗면까지 한계
const JUMP = { v: 8.2, clear: 1.5, drop: 2.2 };

export function animateWalk(ch, speed, dt, seated = false) {
  if (seated) { // 페달 밟기
    ch.phase += dt * Math.min(speed, 11) * 1.1;
    const s = Math.sin(ch.phase);
    ch.legL.rotation.x = -1.05 + 0.3 * s; ch.legR.rotation.x = -1.05 - 0.3 * s;
    ch.kneeL.rotation.x = 1.25 - 0.3 * s; ch.kneeR.rotation.x = 1.25 + 0.3 * s;
    ch.armL.rotation.x = ch.armR.rotation.x = -0.6;
    ch.body.position.y = 0;
    return;
  }
  const s = Math.min(speed / 4.6, 1.6), run = speed > 6;
  if (speed > 0.05) ch.phase += dt * (4 + speed * 1.3);
  const A = (run ? 0.8 : 0.5) * Math.min(s, 1.2), B = (run ? 1.3 : 0.7) * Math.min(s, 1);
  const sn = Math.sin(ch.phase), cs = Math.cos(ch.phase);
  ch.legL.rotation.x = A * sn; ch.legR.rotation.x = -A * sn;
  ch.kneeL.rotation.x = 0.04 + B * Math.max(0, -cs); ch.kneeR.rotation.x = 0.04 + B * Math.max(0, cs);
  ch.armL.rotation.x = -A * sn * 0.85; ch.armR.rotation.x = A * sn * 0.85;
  ch.body.position.y = Math.abs(cs) * 0.04 * Math.min(s, 1);
}

// ------------------------------------------------------------ 조작
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.joy = { x: 0, y: 0, active: false };
    this.look = { dx: 0, dy: 0 };
    this.zoom = 0;
    this.runToggle = false;
    this.pressed = new Set(); // 이번 프레임에 눌린 키
    this.enabled = true;
    this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    // 글자 키는 늘 키 자리(code)로 읽는다 (사용자 2026-12-07 "alt 누르면 방향키가 잘 안 먹는?"): 맥은 option 을 누르면 글자가 바뀌고(option+W = ∑),
    // 한글 입력 중에는 'ㅈ' 으로 온다. 예전에는 Alt 를 누를 때만 자리로 읽어서, W 를 누른 채 Alt 를 누르고 떼면 같은 키가 'ㅈ'·'w' 두 이름으로 남아
    // 저절로 걷거나(뗄 때 한 이름만 지움) 엇갈렸다. 뗄 때는 누를 때 적은 이름을 지운다
    const byCode = new Map();
    addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return; // 글 쓰는 칸 (피드백)
      const letter = /^Key[A-Z]$/.test(e.code), k = letter ? e.code.slice(3).toLowerCase() : e.key.toLowerCase();
      byCode.set(e.code, k);
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'alt', 'tab'].includes(k)) e.preventDefault(); // alt: 창 메뉴로 초점이 가지 않게, tab: 가방 (초점 옮기기 말고)
      if (e.altKey && letter) e.preventDefault(); // 윈도 크롬 Alt+D(주소창)·Alt+F(메뉴)가 게임 화면의 초점을 가져가 키가 안 먹지 않게
      // 게임 화면의 단추에 초점이 남아 있으면 엔터·스페이스가 그 단추를 다시 누른다. 게임이 받게 막는다 (창의 기본 단추·점프). 처음 화면은 그대로
      if ((k === 'enter' || k === ' ') && e.target.tagName === 'BUTTON' && !e.target.closest('#title')) e.preventDefault();
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(byCode.get(e.code) ?? e.key.toLowerCase()); byCode.delete(e.code);
      if (e.key === 'Alt') e.preventDefault();
    });
    addEventListener('blur', () => this.keys.clear());

    // 마우스 (배틀그라운드식, 사용자 2026-12-07 "방향은 마우스 움직임으로"): 게임 화면을 클릭하면 마우스가 화면에 잡혀서(pointer lock)
    //   움직이기만 해도 방향이 돈다. Esc 를 누르거나 창이 열리면 풀린다(game.js). 잡히지 않았을 때(이야기 1인칭 장면 등)는 끌어서 돌린다.
    //   오른쪽 단추를 누르고 있으면 어깨 너머로 당겨 본다(조준, FollowCam)
    this.locked = false; this.aim = false; this.lockOK = () => false; // lockOK: 지금 잡아도 되나 (game.js 가 정한다)
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      if (e.button === 2) { this.aim = true; return; }
      if (this.locked) return;
      if (this.lockOK()) { canvas.requestPointerLock()?.catch?.(() => {}); return; }
      drag = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (this.locked) { this.look.dx += e.movementX * 0.6; this.look.dy += e.movementY * 0.6; return; }
      if (!drag) return;
      this.look.dx += e.clientX - drag.x; this.look.dy += e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerup', (e) => { drag = null; if (e.button === 2) this.aim = false; });
    addEventListener('blur', () => { this.aim = false; });
    // 손 (game.js hand): 마우스는 잡힌 뒤 왼쪽 클릭, 터치는 카메라 쪽(오른쪽 반, 왼쪽 반은 조이스틱)을 끌지 않고 짧게 톡
    let tap0 = null;
    canvas.addEventListener('pointerdown', (e) => { tap0 = e.button === 0 && (e.pointerType === 'touch' ? e.clientX > innerWidth / 2 : this.locked) ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
    canvas.addEventListener('pointerup', (e) => { if (tap0 && Math.hypot(e.clientX - tap0.x, e.clientY - tap0.y) < 7 && performance.now() - tap0.t < 350) this.pressed.add('tap'); tap0 = null; });
    canvas.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });

    // 터치: 왼쪽 반은 조이스틱, 오른쪽 반은 카메라
    const stick = document.getElementById('stick'), knob = stick.querySelector('i');
    const touches = new Map();
    let pinch = null;
    canvas.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX < innerWidth * 0.45 && ![...touches.values()].some((v) => v.kind === 'joy')) {
          touches.set(t.identifier, { kind: 'joy', ox: t.clientX, oy: t.clientY });
          stick.style.left = `${t.clientX - 60}px`; stick.style.top = `${t.clientY - 60}px`; stick.style.bottom = 'auto';
          this.joy.active = true;
        } else {
          touches.set(t.identifier, { kind: 'look', x: t.clientX, y: t.clientY });
        }
      }
      const looks = [...e.touches].filter((t) => touches.get(t.identifier)?.kind === 'look');
      if (looks.length === 2) pinch = Math.hypot(looks[0].clientX - looks[1].clientX, looks[0].clientY - looks[1].clientY);
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      const looks = [...e.touches].filter((t) => touches.get(t.identifier)?.kind === 'look');
      if (looks.length === 2 && pinch) {
        const d = Math.hypot(looks[0].clientX - looks[1].clientX, looks[0].clientY - looks[1].clientY);
        this.zoom += (pinch - d) * 0.03; pinch = d;
      }
      for (const t of e.changedTouches) {
        const s = touches.get(t.identifier);
        if (!s) continue;
        if (s.kind === 'joy') {
          let dx = t.clientX - s.ox, dy = t.clientY - s.oy;
          const L = Math.hypot(dx, dy), M = 50;
          if (L > M) { dx *= M / L; dy *= M / L; }
          this.joy.x = dx / M; this.joy.y = dy / M;
          knob.style.transform = `translate(${dx}px, ${dy}px)`;
        } else if (looks.length < 2) {
          this.look.dx += (t.clientX - s.x) * 1.2; this.look.dy += (t.clientY - s.y) * 1.2;
          s.x = t.clientX; s.y = t.clientY;
        }
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        const s = touches.get(t.identifier);
        if (s?.kind === 'joy') {
          this.joy = { x: 0, y: 0, active: false };
          knob.style.transform = '';
          stick.style.left = '28px'; stick.style.top = 'auto'; stick.style.bottom = '36px';
        }
        touches.delete(t.identifier);
      }
      pinch = null;
    };
    canvas.addEventListener('touchend', end);
    canvas.addEventListener('touchcancel', end);
    const hold = (id, key) => {
      const el = document.getElementById(id);
      el.addEventListener('touchstart', (e) => { this.pressed.add(key); this.keys.add(key); e.preventDefault(); }, { passive: false });
      el.addEventListener('touchend', () => this.keys.delete(key));
      el.addEventListener('click', () => this.pressed.add(key));
    };
    hold('t-act', 'f');
    hold('t-jump', ' ');
    document.getElementById('t-run').addEventListener('click', (e) => {
      this.runToggle = !this.runToggle;
      e.currentTarget.classList.toggle('on', this.runToggle);
    });
  }
  move() {
    let x = 0, y = 0;
    if (this.keys.has('w') || this.keys.has('arrowup') || this.keys.has('ㅈ')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown') || this.keys.has('ㄴ')) y += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft') || this.keys.has('ㅁ')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright') || this.keys.has('ㅇ')) x += 1;
    if (this.joy.active) { x += this.joy.x; y += this.joy.y; }
    const L = Math.hypot(x, y);
    if (L > 1) { x /= L; y /= L; }
    return { x, y, run: this.keys.has('shift') || this.runToggle };
  }
  consume(k) { const had = this.pressed.has(k); this.pressed.delete(k); return had; }
  endFrame() { this.pressed.clear(); this.look.dx = this.look.dy = 0; this.zoom = 0; }
}

// ------------------------------------------------------------ 플레이어
export class Player {
  constructor(world, look, opts) {
    this.world = world;
    this.ch = makeCharacter({ ...look, shadows: opts.shadows });
    addXray(this.ch);
    this.obj = this.ch.root;
    this.bike = makeBike();
    this.bike.traverse((m) => { if (m.isMesh) m.renderOrder = 11; }); // 벽 너머 비침보다 뒤에 그린다 (자전거가 몸을 가리는 곳에 비침이 안 생기게)
    this.bike.visible = false;
    this.bike.position.y = -RIDE_LIFT;
    this.obj.add(this.bike);
    this.pos = new THREE.Vector3();
    this.vy = 0;
    this.heading = 0;
    this.speed = 0;
    this.onGround = true;
    this.riding = false;
    this.radius = 0.38;
    this.moved = 0; // 이번 프레임에 움직인 거리
  }
  place(x, z, heading = 0) {
    this.pos.set(x, this.world.groundAt ? this.world.groundAt(x, z) : this.world.terrain.heightAt(x, z), z);
    this.heading = heading;
    this.resolve();
    this.sync();
  }
  setLook(look) {
    const parent = this.obj.parent;
    const p = this.obj.position.clone(), r = this.obj.rotation.y;
    parent?.remove(this.obj);
    this.obj.remove(this.bike); // 따릉이 도형은 여럿이 같이 쓴다
    this.obj.traverse((m) => m.geometry?.dispose?.());
    this.ch = makeCharacter({ ...look, shadows: true });
    addXray(this.ch);
    this.obj = this.ch.root;
    this.obj.add(this.bike);
    this.obj.position.copy(p); this.obj.rotation.y = r;
    parent?.add(this.obj);
  }
  setRiding(on) {
    this.riding = on;
    this.bike.visible = on;
  }
  // 벤치에 앉기 (game.js): 앉는 판 가운데에서 조금 등받이 쪽, 판(바닥 + 0.48m)에 엉덩이. 움직이거나 점프하면 일어난다
  sitDown(seat) {
    const back = 0.08, top = seat.y + 0.48;
    this.seat = seat; this.speed = 0; this.vy = 0;
    if (this.riding) this.setRiding(false);
    this.pos.set(seat.x + Math.sin(seat.rot) * back, top + 0.05 - JOINT.hipY, seat.z + Math.cos(seat.rot) * back);
    this.heading = seat.rot + Math.PI; this.lift = 0;
    const c = this.ch;
    c.legL.rotation.x = c.legR.rotation.x = -Math.PI / 2; c.kneeL.rotation.x = c.kneeR.rotation.x = Math.PI / 2;
    c.armL.rotation.x = c.armR.rotation.x = -0.35; c.armL.rotation.z = c.armR.rotation.z = 0; c.body.position.y = 0;
    this.sync();
  }
  standUp() {
    const s = this.seat;
    if (!s) return;
    this.seat = null;
    const k = s.kind === 'chair' ? -0.6 : 0.75; // 앉는 쪽 앞으로 일어선다. 탁자 의자는 앞이 탁자라 뒤로
    this.pos.x = s.x - Math.sin(s.rot) * k; this.pos.z = s.z - Math.cos(s.rot) * k;
    this.pos.y = this.world.groundAt ? this.world.groundAt(this.pos.x, this.pos.z, s.y + 0.5) : s.y;
  }
  update(dt, input, camYaw) {
    if (this.seat) {
      const m = input.enabled ? input.move() : { x: 0, y: 0 };
      if (input.enabled && (Math.hypot(m.x, m.y) > 0.3 || input.consume(' '))) this.standUp();
      else { this.moved = 0; this.running = false; this.sync(); return; }
    }
    const mv = input.enabled ? input.move() : { x: 0, y: 0, run: false };
    // 걷는 방향은 늘 지금 카메라 방향 (배틀그라운드식: 마우스로 방향을 꺾는다, 사용자 2026-12-07). Alt 둘러보기 중엔 누를 때 방향 (FollowCam.moveYaw)
    const yaw = camYaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let dx = rx * mv.x - fx * mv.y, dz = rz * mv.x - fz * mv.y, run = mv.run;
    // 자동 길 따라가기 (game.js autoTick): 손으로 안 움직일 때만, 땅 위 방향. Shift 를 누른 것처럼 늘 뛴다 (사용자 2026-12-09 "자동으로 시프트 누른걸 디폴트로")
    if (Math.hypot(dx, dz) < 0.05 && this.auto) { dx = this.auto[0]; dz = this.auto[1]; run = true; } // 지도·단톡방을 보는 동안에도 (game.js update browse)
    const amt = Math.hypot(dx, dz);
    let target = 0;
    if (amt > 0.05) {
      dx /= amt; dz /= amt;
      // 자전거도 Shift 면 더 빠르게 (사용자 2026-12-07 "자전거도 시프트 누르면 더 빠르게")
      target = (this.riding ? (run ? SPEED.bikeRun : SPEED.bike) : run ? SPEED.run : SPEED.walk) * Math.min(amt, 1);
      const want = Math.atan2(dx, dz);
      let d = want - this.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * Math.min(1, dt * (this.riding ? 6 : 12));
    }
    this.speed += (target - this.speed) * Math.min(1, dt * (target > this.speed ? 8 : 10));
    const ox = this.pos.x, oz = this.pos.z;
    if (this.speed > 0.01) {
      const hx = Math.sin(this.heading), hz = Math.cos(this.heading);
      this.pos.x += hx * this.speed * dt;
      this.pos.z += hz * this.speed * dt;
    }
    const belt = this.onGround && this.world.belt?.(this.pos.x, this.pos.z, this.pos.y); // 회기역 에스컬레이터 (escalator.js)
    if (belt) { this.pos.x += belt[0] * dt; this.pos.z += belt[1] * dt; }
    this.resolve();
    const t = this.world.terrain;
    const m = 8;
    this.pos.x = Math.min(Math.max(this.pos.x, t.x0 + m), t.x0 + t.w - m);
    this.pos.z = Math.min(Math.max(this.pos.z, t.z0 + m), t.z0 + t.d - m);
    this.moved = Math.hypot(this.pos.x - ox, this.pos.z - oz);
    this.running = run && this.speed > 5 && !this.riding;

    // 점프와 중력
    let gy = this.world.groundAt ? this.world.groundAt(this.pos.x, this.pos.z, this.pos.y) : t.heightAt(this.pos.x, this.pos.z); // 출입구 단과 계단 위도 딛는다 (발 높이: 다리 판 밑 길에서는 판으로 올라가지 않게)
    gy = Math.max(gy, this.standTop()); // 점프로 올라선 낮은 물체 윗면 (벤치, 화단, 담, 차 지붕 …)
    if (input.enabled && input.consume(' ') && this.onGround && !this.riding) { this.vy = JUMP.v; this.onGround = false; }
    this.vy -= 20 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= gy) { this.pos.y = gy; this.vy = 0; this.onGround = true; }
    else if (this.onGround && this.pos.y - gy < 0.6) { this.pos.y = gy; this.vy = 0; } // 내리막 붙기
    else this.onGround = false;

    // 길, 광장 포장은 지형보다 몇 cm 위에 그려져 있어 그만큼 올린다 (발, 바퀴가 묻히지 않게).
    // 따릉이는 앞뒤 바퀴 닿는 자리의 높이로 비탈을 따라 기울인다
    {
      const lift = this.world.paveLift || (() => 0), G = this.world.groundAt || ((x, z) => t.heightAt(x, z));
      let want = lift(this.pos.x, this.pos.z), pitch = 0;
      if (this.riding) {
        const hx = Math.sin(this.heading), hz = Math.cos(this.heading);
        const f = [this.pos.x + hx * 0.68, this.pos.z + hz * 0.68], b = [this.pos.x - hx * 0.38, this.pos.z - hz * 0.38];
        const yf = G(...f, this.pos.y) + lift(...f), yb = G(...b, this.pos.y) + lift(...b);
        pitch = Math.atan2(yf - yb, 1.06);
        want = Math.min(Math.max(yb + (yf - yb) * (0.38 / 1.06) - this.pos.y, -0.05), 0.3);
      }
      const k = Math.min(1, dt * 12);
      this.lift = (this.lift ?? want) + (want - (this.lift ?? want)) * k;
      this.pitch = (this.pitch ?? 0) + (pitch - (this.pitch ?? 0)) * k;
    }
    animateWalk(this.ch, this.onGround ? this.speed : 0, dt, this.riding);
    if (this.reachT > 0) { this.reachT -= dt; const k = Math.sin(Math.max(0, 1 - this.reachT / 0.4) * Math.PI); this.ch.armR.rotation.x = this.ch.armR.rotation.x * (1 - k) - 1.55 * k; } // 손 뻗기 (reachTo)
    if (!this.onGround) { const c = this.ch; c.legL.rotation.x = 0.5; c.legR.rotation.x = -0.4; c.kneeL.rotation.x = 0.3; c.kneeR.rotation.x = 0.7; }
    this.sync();
  }
  // 손 뻗기 (game.js hand): 그쪽으로 돌아서서 오른팔을 앞으로 0.4초
  reachTo(heading) {
    if (this.seat) return;
    this.heading = heading; this.reachT = 0.4;
  }
  sync() {
    this.obj.position.copy(this.pos);
    this.obj.position.y += (this.lift || 0) + (this.riding ? RIDE_LIFT : 0);
    this.bike.rotation.x = this.riding ? -(this.pitch || 0) : 0;
    this.obj.rotation.y = this.heading;
  }
  // 건물, 연못과 겹치면 밀어낸다
  // 점프로 넘거나 올라설 수 있는 물체의 윗면 높이 (아니면 Infinity). 물체마다 한 번 재서 c.jumpTop 에 둔다.
  //   둘레 땅(변을 따라 2m 마다, 바깥 0.6m)의 가장 높은 곳에서 윗면까지 JUMP.clear 이하이고(그쪽에서 넘을 수 있다), 바깥 0.6·1.5·3m의
  //   가장 낮은 땅에서 윗면까지 JUMP.drop 이하일 때만 (비탈은 괜찮고, 채광정·선큰·높은 계단 난간 너머 깊은 구덩이로 떨어져 갇히지 않게). 물, 머리 위 판 난간, 높이를 모르는 가는 기둥(world.js noJump)은 늘 막는다
  jumpTop(c) {
    if (c.jumpTop !== undefined) return c.jumpTop;
    let lo = Infinity, hi = -Infinity;
    const P = c.pts, W = this.world, g = (x, z) => (W.groundAt ? W.groundAt(x, z) : W.terrain.heightAt(x, z));
    const cx = (c.minx + c.maxx) / 2, cz = (c.minz + c.maxz) / 2, under = W.groundAt ? W.groundAt(cx, cz, Infinity) : W.terrain.heightAt(cx, cz); // 다리 판까지 친 바닥
    if (!c.water && c.bottom === undefined && !c.noJump && P?.length > 2 && c.top - under >= 0.1) { // 윗면이 바닥에 묻힌 것(다리 위 기둥 등 높이를 땅에서 잰 것)은 늘 막는다
      for (let i = 0; i < P.length; i++) {
        const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], L = Math.hypot(bx - ax, bz - az);
        if (L < 1e-6) continue;
        let nx = (bz - az) / L, nz = -(bx - ax) / L;
        if (pointInPoly((ax + bx) / 2 + nx * 0.05, (az + bz) / 2 + nz * 0.05, P)) { nx = -nx; nz = -nz; } // 바깥쪽
        const n = Math.max(1, Math.round(L / 2));
        for (let k = 0; k <= n; k++) {
          const f = k / n, x = ax + (bx - ax) * f, z = az + (bz - az) * f, y = g(x + nx * 0.6, z + nz * 0.6);
          hi = Math.max(hi, y);
          lo = Math.min(lo, y, g(x + nx * 1.5, z + nz * 1.5), g(x + nx * 3, z + nz * 3));
        }
      }
    }
    return (c.jumpTop = lo < Infinity && c.top - hi <= JUMP.clear && c.top - lo <= JUMP.drop ? c.top : Infinity);
  }
  // 발밑의 넘을 수 있는 물체 윗면 중 가장 높은 것 (발이 그 윗면 높이거나 위에 있을 때만)
  standTop() {
    const { x, y, z } = this.pos;
    let top = -Infinity;
    for (const c of this.world.grid.query(x, z, 0.5)) {
      if (x < c.minx || x > c.maxx || z < c.minz || z > c.maxz) continue;
      const t = this.jumpTop(c);
      if (t > top && y >= t - 0.05 && pointInPoly(x, z, c.pts)) top = t;
    }
    return top;
  }
  resolve() {
    const r = this.radius;
    for (let it = 0; it < 3; it++) {
      let pushed = false;
      for (const c of this.world.grid.query(this.pos.x, this.pos.z, r + 1)) {
        const { x, z } = this.pos;
        if (x < c.minx - r || x > c.maxx + r || z < c.minz - r || z > c.maxz + r) continue;
        if (c.bottom !== undefined && this.pos.y + 1.6 < c.bottom) continue; // 머리 위 다리 판 난간 벽 (판 밑을 지난다)
        if (this.pos.y >= this.jumpTop(c) - 0.02) continue; // 발이 낮은 물체 윗면보다 높다: 점프로 넘거나 그 위에 서 있다
        if (c.water && this.world.groundAt && this.world.groundAt(x, z) > c.level + 0.3) continue; // 다리 위 (수면보다 높은 판)
        const inside = pointInPoly(x, z, c.pts);
        const cp = closestOnPoly(x, z, c.pts);
        if (inside || cp.d < r) {
          let nx = x - cp.x, nz = z - cp.z, L = Math.hypot(nx, nz);
          if (inside) { nx = -nx; nz = -nz; }
          if (L < 1e-6) { nx = cp.nx; nz = cp.nz; L = Math.hypot(nx, nz) || 1; }
          this.pos.x = cp.x + (nx / L) * (r + 0.01);
          this.pos.z = cp.z + (nz / L) * (r + 0.01);
          pushed = true;
        }
      }
      if (!pushed) break;
    }
  }
}

// ------------------------------------------------------------ 3인칭 카메라
export class FollowCam {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.yaw = -Math.PI / 2; // 동쪽을 바라보게 (카메라는 서쪽 뒤에)
    this.pitch = 0.32;
    this.minPitch = -0.15; // 올려다보는 한계. 대동제 밤 불꽃 아래에선 events.js 가 더 내린다
    this.dist = 5.5; // 배틀그라운드식: 어깨 너머 가까이 (휠로 3~40m)
    this.cur = 5.5;
    this.target = new THREE.Vector3();
    this.fp = false; // 1인칭 (V, 사용자 2026-12-10 "1인칭 기능도 넣을까? 단축키 v 누르면 1인칭 되는"). 몸은 main.js 가 그릴 때만 숨긴다
    this.fpEye = new THREE.Vector3();
  }
  setFP(on) {
    if (on === this.fp) return;
    this.fp = on;
    if (on) { this.tpPitch = this.pitch; this.pitch = 0.06; this.free = null; } // 눈높이에서 거의 수평으로
    else { this.pitch = this.tpPitch ?? 0.32; this.cur = 0.6; this.free = null; } // 머리 뒤에서 제 거리로 물러난다
  }
  // 걷는 방향의 기준: Alt 둘러보기 중이면 누를 때의 방향 (main.js → Player.update)
  get moveYaw() { return this.free ? this.free.yaw : this.yaw; }
  update(dt, input, focus, eyeY) {
    // Alt 를 누르고 있는 동안 둘러보기 (사용자 2026-12-07, 배틀그라운드 자유 시점): 카메라만 돌고 걷는 방향은 그대로, 떼면 제자리로
    const alt = !!input.keys?.has('alt');
    if (alt) this.free ||= { yaw: this.yaw, pitch: this.pitch };
    this.yaw -= input.look.dx * 0.005;
    const lo = this.fp ? -1.35 : this.minPitch, p = Math.min(1.25, this.pitch + input.look.dy * 0.004); // 1인칭은 하늘까지 올려다본다
    this.pitch = p >= lo ? p : this.pitch < lo ? Math.max(p, this.pitch + (lo - this.pitch) * Math.min(1, dt * 3)) : lo; // 한계가 다시 오르면 끊지 않고 천천히 돌아온다
    if (!alt && this.free) {
      const d = Math.atan2(Math.sin(this.free.yaw - this.yaw), Math.cos(this.free.yaw - this.yaw)), k = Math.min(1, dt * 12); // 가까운 쪽으로 돈다
      this.yaw += d * k; this.pitch += (this.free.pitch - this.pitch) * k;
      if (Math.abs(d) < 0.01 && Math.abs(this.free.pitch - this.pitch) < 0.01) { this.yaw = this.free.yaw; this.pitch = this.free.pitch; this.free = null; }
    }
    this.dist = Math.min(40, Math.max(3, this.dist + input.zoom * 1.2));
    if (this.fp) { // 1인칭: 눈자리(main.js 가 몸 높이로 준다)에서 3인칭 카메라가 보던 쪽을 본다
      const e = this.fpEye.set(focus.x, eyeY ?? focus.y + 1.64, focus.z), cp = Math.cos(this.pitch);
      this.target.copy(e);
      this.camera.position.copy(e);
      this.camera.lookAt(e.x - Math.sin(this.yaw) * cp, e.y - Math.sin(this.pitch), e.z - Math.cos(this.yaw) * cp);
      return;
    }
    // 어깨 너머 (배틀그라운드식): 바라보는 점을 캐릭터 오른쪽 0.55m 로 옮겨 화면 가운데 점이 머리에 겹치지 않게. 오른쪽 단추(조준)면 2.4m 로 당긴다
    const sh = 0.55;
    this.target.lerp(new THREE.Vector3(focus.x + Math.cos(this.yaw) * sh, focus.y + 1.6, focus.z - Math.sin(this.yaw) * sh), Math.min(1, dt * 12));
    // 카메라와 캐릭터 사이에 건물이 끼면 당긴다
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    // 0.5m 마다 본다 (예전 14칸은 멀리 뺐을 때 3m 가까이 건너뛰어 얇은 벽을 놓쳤다)
    let allowed = input.aim ? Math.min(this.dist, 2.4) : this.dist;
    const n = Math.min(80, Math.ceil(allowed / 0.5)), far = allowed;
    for (let s = 1; s <= n; s++) {
      const d = (far * s) / n;
      const x = this.target.x + dir.x * d, y = this.target.y + dir.y * d, z = this.target.z + dir.z * d;
      const c = this.world.isBlocked(x, z, 0.3);
      if ((c && !c.water && y < c.top + 0.5) || y < this.world.terrain.heightAt(x, z) + 0.4) { allowed = Math.max(1.2, d - 0.6); break; }
    }
    this.cur += (allowed - this.cur) * Math.min(1, dt * (allowed < this.cur ? 18 : input.aim === false && this.cur < 2.6 ? 10 : 4));
    this.camera.position.copy(this.target).addScaledVector(dir, this.cur);
    this.camera.lookAt(this.target);
  }
}
