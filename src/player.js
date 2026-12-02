// 캐릭터 모양, 조작, 카메라, 충돌
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { pointInPoly, closestOnPoly } from './world.js';

const SKIN = ['#f1c9a5', '#e8b98f', '#d9a57a', '#c68c5f'];
const HAIR = ['#1d1a19', '#2e2420', '#4a3426', '#6b4a33', '#8a8a8a', '#3a2f5a'];

function colored(geo, color) {
  const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// 사람 하나. 몸통은 한 덩어리로 합치고 팔다리만 따로 움직인다.
export function makeCharacter(o = {}) {
  const shirt = o.shirt || '#3f7fd6', pants = o.pants || '#2d3440';
  const skin = o.skin || SKIN[0], hair = o.hair || HAIR[0], bag = o.bag ?? '#20262e';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const root = new THREE.Group();
  const bodyParts = [
    colored(new THREE.CapsuleGeometry(0.21, 0.42, 4, 10).translate(0, 1.16, 0), shirt),
    colored(new THREE.SphereGeometry(0.215, 16, 12).translate(0, 1.66, 0), skin),
    colored(new THREE.SphereGeometry(0.228, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 1.685, -0.012), hair),
    colored(new THREE.SphereGeometry(0.028, 6, 6).translate(-0.075, 1.68, 0.195), '#1a1a1a'),
    colored(new THREE.SphereGeometry(0.028, 6, 6).translate(0.075, 1.68, 0.195), '#1a1a1a'),
    colored(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8).translate(0, 1.43, 0), skin),
  ];
  if (bag) bodyParts.push(colored(new THREE.BoxGeometry(0.34, 0.42, 0.16).translate(0, 1.18, -0.25), bag));
  const body = new THREE.Mesh(mergeGeometries(bodyParts), mat);
  root.add(body);
  const limb = (len, r, color, x, y) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const m = new THREE.Mesh(colored(new THREE.CapsuleGeometry(r, len, 3, 8).translate(0, -len / 2 - r * 0.4, 0), color), mat);
    pivot.add(m);
    root.add(pivot);
    return pivot;
  };
  const legL = limb(0.5, 0.085, pants, -0.1, 0.82), legR = limb(0.5, 0.085, pants, 0.1, 0.82);
  const armL = limb(0.42, 0.065, shirt, -0.28, 1.36), armR = limb(0.42, 0.065, shirt, 0.28, 1.36);
  root.traverse((m) => { if (m.isMesh) { m.castShadow = !!o.shadows; } });
  return { root, legL, legR, armL, armR, body, phase: 0 };
}

export function animateWalk(ch, speed, dt, seated = false) {
  if (seated) {
    ch.legL.rotation.x = ch.legR.rotation.x = -1.2;
    ch.armL.rotation.x = ch.armR.rotation.x = -0.9;
    ch.body.position.y = 0;
    return;
  }
  const s = Math.min(speed / 4.5, 2);
  ch.phase += dt * (5 + speed * 1.4);
  const a = Math.sin(ch.phase) * 0.7 * Math.min(s, 1.2);
  ch.legL.rotation.x = a; ch.legR.rotation.x = -a;
  ch.armL.rotation.x = -a * 0.8; ch.armR.rotation.x = a * 0.8;
  ch.body.position.y = Math.abs(Math.cos(ch.phase)) * 0.04 * Math.min(s, 1);
}

export function makeBike() {
  const g = new THREE.Group();
  const tire = new THREE.MeshStandardMaterial({ color: '#1b1b1b', roughness: 0.9 });
  const frame = new THREE.MeshStandardMaterial({ color: '#2fa35b', roughness: 0.5, metalness: 0.3 });
  const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 18), tire);
  const w2 = w1.clone();
  w1.position.set(0, 0.36, 0.52); w2.position.set(0, 0.36, -0.52);
  w1.rotation.y = w2.rotation.y = Math.PI / 2;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.05), frame); bar.position.set(0, 0.72, 0);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.26), tire); seat.position.set(0, 0.92, -0.25);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), frame); post.position.set(0, 0.62, -0.3);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.05), frame); fork.position.set(0, 0.72, 0.5);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.04), tire); hb.position.set(0, 1.08, 0.46);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.26), frame); basket.position.set(0, 0.98, 0.7);
  g.add(w1, w2, bar, seat, post, fork, hb, basket);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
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
    addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());

    // 마우스로 카메라 돌리기
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      drag = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerType === 'touch') return;
      this.look.dx += e.clientX - drag.x; this.look.dy += e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerup', () => { drag = null; });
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
    hold('t-act', 'e');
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
    this.obj = this.ch.root;
    this.bike = makeBike();
    this.bike.visible = false;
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
    this.obj.traverse((m) => m.geometry?.dispose?.());
    this.ch = makeCharacter({ ...look, shadows: true });
    this.obj = this.ch.root;
    this.obj.add(this.bike);
    this.obj.position.copy(p); this.obj.rotation.y = r;
    parent?.add(this.obj);
  }
  setRiding(on) {
    this.riding = on;
    this.bike.visible = on;
  }
  update(dt, input, camYaw, energy) {
    const mv = input.enabled ? input.move() : { x: 0, y: 0, run: false };
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let dx = rx * mv.x - fx * mv.y, dz = rz * mv.x - fz * mv.y;
    const amt = Math.hypot(dx, dz);
    let target = 0;
    if (amt > 0.05) {
      dx /= amt; dz /= amt;
      target = (this.riding ? 11 : mv.run ? 8 : 4.6) * Math.min(amt, 1);
      if (energy <= 0 && !this.riding) target *= 0.55;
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
    this.resolve();
    const t = this.world.terrain;
    const m = 8;
    this.pos.x = Math.min(Math.max(this.pos.x, t.x0 + m), t.x0 + t.w - m);
    this.pos.z = Math.min(Math.max(this.pos.z, t.z0 + m), t.z0 + t.d - m);
    this.moved = Math.hypot(this.pos.x - ox, this.pos.z - oz);
    this.running = mv.run && this.speed > 5 && !this.riding;

    // 점프와 중력
    const gy = this.world.groundAt ? this.world.groundAt(this.pos.x, this.pos.z) : t.heightAt(this.pos.x, this.pos.z); // 출입구 단과 계단 위도 딛는다
    if (input.enabled && input.consume(' ') && this.onGround && !this.riding) { this.vy = 6.2; this.onGround = false; }
    this.vy -= 20 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= gy) { this.pos.y = gy; this.vy = 0; this.onGround = true; }
    else if (this.onGround && this.pos.y - gy < 0.6) { this.pos.y = gy; this.vy = 0; } // 내리막 붙기
    else this.onGround = false;

    animateWalk(this.ch, this.onGround ? this.speed : 0, dt, this.riding);
    if (!this.onGround) { this.ch.legL.rotation.x = 0.5; this.ch.legR.rotation.x = -0.3; }
    this.sync();
  }
  sync() {
    this.obj.position.copy(this.pos);
    if (this.riding) this.obj.position.y += 0.42;
    this.obj.rotation.y = this.heading;
  }
  // 건물, 연못과 겹치면 밀어낸다
  resolve() {
    const r = this.radius;
    for (let it = 0; it < 3; it++) {
      let pushed = false;
      for (const c of this.world.grid.query(this.pos.x, this.pos.z, r + 1)) {
        const { x, z } = this.pos;
        if (x < c.minx - r || x > c.maxx + r || z < c.minz - r || z > c.maxz + r) continue;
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
    this.dist = 9;
    this.cur = 9;
    this.target = new THREE.Vector3();
  }
  update(dt, input, focus) {
    this.yaw -= input.look.dx * 0.005;
    this.pitch = Math.min(1.25, Math.max(-0.15, this.pitch + input.look.dy * 0.004));
    this.dist = Math.min(40, Math.max(3, this.dist + input.zoom * 1.2));
    this.target.lerp(new THREE.Vector3(focus.x, focus.y + 1.6, focus.z), Math.min(1, dt * 12));
    // 카메라와 캐릭터 사이에 건물이 끼면 당긴다
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    let allowed = this.dist;
    for (let s = 1; s <= 14; s++) {
      const d = (this.dist * s) / 14;
      const x = this.target.x + dir.x * d, y = this.target.y + dir.y * d, z = this.target.z + dir.z * d;
      const c = this.world.isBlocked(x, z, 0.3);
      if ((c && !c.water && y < c.top + 0.5) || y < this.world.terrain.heightAt(x, z) + 0.4) { allowed = Math.max(1.2, d - 0.6); break; }
    }
    this.cur += (allowed - this.cur) * Math.min(1, dt * (allowed < this.cur ? 18 : 4));
    this.camera.position.copy(this.target).addScaledVector(dir, this.cur);
    this.camera.lookAt(this.target);
  }
}
