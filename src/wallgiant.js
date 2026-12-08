// 창공관 벽 속의 거인 (docs/아이디어.md, 사용자 2026-12-07: "창공관에 벽을 손으로 부수면 거인이 벽속에 살고 있는 이스터에그").
// 창공관 남쪽 벽(동쪽 날개) 1층 창 아래에 실금이 하나 가 있다. 화면 가운데 점을 금에 맞추고 누르면(game.js hand) 손으로 두드리고,
// 세 번째에 벽 겉면이 크게(폭 6.4m, 높이 6m) 무너져 내리며 벽에 박힌 거대한 얼굴이 드러난다 (사용자 2026-12-08 "진격의 거인 장면처럼":
// 벽 속 거인 얼굴 장면의 구도만 따른다). 짧은 연출: 땅이 흔들리고, 감긴 눈이 천천히 떠서 나를 내려다보고, 카메라가 눈으로 다가간다.
// 눈은 캐릭터를 따라보며 가끔 깜빡인다. 멀리 가면 벽은 다시 메워진다.
// 생김새는 이 게임에서 새로 그린 것 (살갗 무늬, 호박색 눈동자, 눈두덩·콧등·뺨 덩어리). 원작 캐릭터 모습은 쓰지 않는다.
import * as THREE from 'three';
import { wait } from './cine.js';

const A = [148.8, -156.1], B = [115.1, -153.9]; // 창공관 바닥 윤곽의 남쪽 변 (campus.json)
const AT = 6.2;                                 // B 에서 A 쪽으로 몇 m (앞이 광장 가장자리)
const HOLE = { x: -0.6, y: 3.4, rx: 3.2, ry: 3.0 }; // 무너진 자리: 금(모둠 원점)에서 가운데까지, 반지름 (창공관 높이 15.2m)
const EYE = { x: -0.9, y: 3.55, r: 2.3 };        // 큰 눈 자리와 크기 배율 (기본 눈알 반지름 0.27m → 약 0.62m)
const REACH = 2.4;                              // 손 닿는 거리 (캐릭터에서 맞은 자리까지, 수평)

export class WallGiant {
  constructor(g) {
    this.g = g;
    const L = Math.hypot(A[0] - B[0], A[1] - B[1]);
    this.t = [(A[0] - B[0]) / L, (A[1] - B[1]) / L];   // 벽을 따라 (동쪽)
    this.n = [-this.t[1], this.t[0]];                    // 바깥 (남쪽)
    const cx = B[0] + this.t[0] * AT, cz = B[1] + this.t[1] * AT;
    const gy = g.world.groundAt(cx + this.n[0] * 0.6, cz + this.n[1] * 0.6);
    this.c = new THREE.Vector3(cx, gy + 0.62, cz);
    this.stage = 0; this.openT = 0; this.hinted = false;
    const grp = this.group = new THREE.Group();
    grp.name = '창공관 벽 속 거인';
    grp.position.set(cx + this.n[0] * 0.04, this.c.y, cz + this.n[1] * 0.04); // 벽 겉면은 바닥 윤곽선보다 4cm 앞 (건물 메시를 재어 봄)
    grp.rotation.y = Math.atan2(this.n[0], this.n[1]); // 모둠의 +z = 벽 바깥, +x = 벽을 따라
    g.scene.add(grp);

    // 금: 단계마다 그림을 바꾼다
    this.crackTex = [0, 1, 2].map((k) => crackTexture(k));
    this.crack = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.6), new THREE.MeshBasicMaterial({ map: this.crackTex[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.crack.position.z = 0.03;
    grp.add(this.crack);

    // 무너진 뒤: 어두운 구멍, 그 안을 채운 살갗(무늬), 큰 눈, 눈두덩, 눈 밑 살, 뺨, 콧등, 옆 눈자리 그늘, 가장자리 돌 조각과 철근
    const open = this.open = new THREE.Group(); open.visible = false; grp.add(open);
    const dark = new THREE.Mesh(new THREE.ShapeGeometry(jagged(HOLE.rx, HOLE.ry, 7)), new THREE.MeshBasicMaterial({ color: '#0f0a08', polygonOffset: true, polygonOffsetFactor: -3 }));
    dark.position.set(HOLE.x, HOLE.y, 0.1); open.add(dark); // 창틀보다 앞 (벽 겉면에서 10cm)
    const skinT = skinTexture();
    const skinM = new THREE.MeshStandardMaterial({ color: '#c08a6e', map: skinT, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -4 }), skinD = new THREE.MeshStandardMaterial({ color: '#9a644f', map: skinT, roughness: 0.82 });
    const skin = new THREE.Mesh(new THREE.ShapeGeometry(jagged(HOLE.rx * 0.95, HOLE.ry * 0.93, 11)), skinM);
    skin.geometry.computeBoundingBox(); { const bb = skin.geometry.boundingBox, uv = skin.geometry.attributes.uv, P = skin.geometry.attributes.position; for (let k = 0; k < P.count; k++) uv.setXY(k, (P.getX(k) - bb.min.x) / 3, (P.getY(k) - bb.min.y) / 3); }
    skin.position.set(HOLE.x, HOLE.y, 0.12); open.add(skin);
    const blob = (m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); open.add(o); return o; };
    // 덩어리는 납작하게 (살갗 위 굴곡): 앞으로 튀어나온 만큼(z 배율)을 작게
    blob(skinD, EYE.x + 0.05, EYE.y + 0.8, 0.06, 1.45, 0.36, 0.3);   // 눈두덩
    blob(skinD, EYE.x - 0.05, EYE.y - 0.62, 0.08, 0.95, 0.12, 0.16); // 눈 밑 주름
    blob(skinM, EYE.x - 0.2, EYE.y - 1.7, 0.04, 1.7, 1.0, 0.2);      // 뺨
    blob(skinM, EYE.x + 1.6, EYE.y - 0.8, 0.06, 0.72, 1.7, 0.26);    // 콧등
    blob(skinD, EYE.x + 2.15, EYE.y - 0.6, 0.04, 0.3, 1.4, 0.16);    // 콧등 옆 그늘
    blob(skinD, EYE.x + 2.95, EYE.y + 0.1, 0.04, 0.7, 0.5, 0.16);    // 옆 눈자리 (구멍 가에 반쯤 걸림)

    const eye = this.eye = new THREE.Group(); eye.position.set(EYE.x, EYE.y, -0.06); eye.scale.setScalar(EYE.r); open.add(eye);
    eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.27, 40, 20), new THREE.MeshStandardMaterial({ color: '#e6d9c6', roughness: 0.25 })));
    const look = this.look = new THREE.Group(); look.rotation.order = 'YXZ'; eye.add(look);
    const cap = (r, th, color, rough = 0.3) => { const geo = new THREE.SphereGeometry(r, 40, 6, 0, Math.PI * 2, 0, th); geo.rotateX(Math.PI / 2); return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough })); };
    look.add(cap(0.2715, 0.43, '#a8732c'), cap(0.273, 0.2, '#120c0a', 0.15));
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    glint.position.set(0.035, 0.04, 0.268); look.add(glint);
    // 윗눈꺼풀: 반구를 x 축으로 돌려 연다(-0.9)·감는다(π/2)
    const lidGeo = new THREE.SphereGeometry(0.285, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    this.lid = new THREE.Mesh(lidGeo, skinM); eye.add(this.lid);
    this.lidA = Math.PI / 2; this.blinkT = 3;

    const rimM = new THREE.MeshStandardMaterial({ color: '#8a3d2e', roughness: 0.9 }), rimG = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + Math.sin(i * 7.3) * 0.1, k = 1.0 + Math.sin(i * 3.1) * 0.05;
      const m = new THREE.Mesh(rimG, rimM);
      m.position.set(HOLE.x + Math.cos(a) * HOLE.rx * k, HOLE.y + Math.sin(a) * HOLE.ry * k, 0.16 + Math.abs(Math.sin(i * 5.7)) * 0.08);
      m.scale.set(0.22 + Math.abs(Math.sin(i * 2.3)) * 0.3, 0.12 + Math.abs(Math.cos(i * 1.7)) * 0.12, 0.14);
      m.rotation.set(Math.sin(i) * 0.4, Math.cos(i * 2) * 0.4, a + Math.sin(i * 4.1) * 0.6);
      open.add(m);
    }
    const rebarM = new THREE.MeshStandardMaterial({ color: '#3b2a22', roughness: 0.7, metalness: 0.4 });
    for (let i = 0; i < 9; i++) { // 끊어진 철근
      const a = i * 0.71 + 0.3, r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5 + (i % 3) * 0.25, 6), rebarM);
      r.position.set(HOLE.x + Math.cos(a) * HOLE.rx * 0.97, HOLE.y + Math.sin(a) * HOLE.ry * 0.97, 0.1);
      r.rotation.set(0.6 + (i % 2) * 0.5, 0, a + Math.PI / 2 + Math.sin(i * 3) * 0.5); open.add(r);
    }

    // 무너질 때 떨어지는 벽 조각 (세상 좌표), 먼지
    this.bits = [];
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(rimG, rimM); const k = 0.1 + (i % 5) * 0.06; m.scale.set(k * 1.6, k * 0.8, k); m.visible = false; m.castShadow = true; g.scene.add(m); this.bits.push({ m, v: new THREE.Vector3(), r: new THREE.Vector3(), rest: false, k }); }
    this.dust = [];
    const dTex = dustTexture();
    for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dTex, transparent: true, depthWrite: false, color: '#c9b8a6' })); s.visible = false; g.scene.add(s); this.dust.push({ s, t: 0, life: 0.8, big: 1, v: new THREE.Vector3() }); }
  }

  // 손으로 두드리기: 화면 가운데 줄(o, d)이 금 둘레 벽에 손 닿는 거리 안에서 닿았나
  poke(o, d, me) {
    const n = this.n, c = this.c;
    const den = d.x * n[0] + d.z * n[1];
    if (den > -0.05) return false;
    const k = ((c.x - o.x) * n[0] + (c.z - o.z) * n[1]) / den;
    if (k <= 0) return false;
    const px = o.x + d.x * k, py = o.y + d.y * k, pz = o.z + d.z * k;
    const u = (px - c.x) * this.t[0] + (pz - c.z) * this.t[1], v = py - c.y;
    const big = this.stage >= 3; // 무너진 뒤에는 드러난 얼굴 어디를 눌러도
    if (big ? Math.hypot((u - HOLE.x) / HOLE.rx, (v - HOLE.y) / HOLE.ry) > 1 : Math.abs(u) > 1.15 || v < -0.75 || v > 1.15) return false;
    if (Math.hypot(px - me.x, pz - me.z) > REACH) return false;
    if (this.stage >= 3) { this.puff(px, py, pz, 3); this.g.toast('👁️ 거인이 눈을 깜빡였다'); this.blinkT = 0; return true; }
    this.stage++;
    this.puff(px, py, pz, this.stage === 3 ? 6 : 4);
    if (this.stage < 3) {
      this.crack.material.map = this.crackTex[this.stage]; this.crack.material.needsUpdate = true;
      this.g.toast(this.stage === 1 ? '🧱 쿵! 금이 더 갔다' : '🧱 쿵! …벽 안에서 숨소리가 들린 것 같다');
    } else this.breakOpen();
    return true;
  }
  breakOpen() {
    const g = this.g, s = g.s;
    this.open.visible = true; this.openT = 0; this.lidA = Math.PI / 2; this.blinkT = 1.6; // 감은 채로 있다가 1.6초 뒤 뜬다
    for (const b of this.bits) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.9, u = HOLE.x + Math.cos(a) * HOLE.rx * r, v = HOLE.y + Math.sin(a) * HOLE.ry * r;
      b.m.position.set(this.c.x + this.t[0] * u + this.n[0] * 0.15, this.c.y + v, this.c.z + this.t[1] * u + this.n[1] * 0.15);
      const out = 0.8 + Math.random() * 2.2, side = (Math.random() * 2 - 1) * 1.0;
      b.v.set(this.n[0] * out + this.t[0] * side, Math.random() * 1.5, this.n[1] * out + this.t[1] * side);
      b.r.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      b.rest = false; b.m.visible = true;
    }
    // 먼지 구름: 구멍 여기저기서 크게, 오래
    for (let i = 0; i < this.dust.length; i++) {
      const p = this.dust[i], a = (i / this.dust.length) * Math.PI * 2, u = HOLE.x + Math.cos(a) * HOLE.rx * 0.7, v = HOLE.y + Math.sin(a) * HOLE.ry * 0.7 - 0.6;
      p.t = p.life = 2.2 + Math.random() * 1.2; p.big = 3.2; p.s.visible = true;
      p.s.position.set(this.c.x + this.t[0] * u + this.n[0] * 0.4, this.c.y + v, this.c.z + this.t[1] * u + this.n[1] * 0.4);
      p.v.set(this.n[0] * (0.8 + Math.random()) + this.t[0] * Math.cos(a) * 0.6, -0.2 + Math.random() * 0.5, this.n[1] * (0.8 + Math.random()) + this.t[1] * Math.cos(a) * 0.6);
    }
    this.reveal();
    const first = !s.flags.giant;
    s.flags.giant = g.day;
    g.toast('💥 벽이 무너졌다… 벽 속에 거인이 살고 있었다!', 'gold');
    if (first) setTimeout(() => g.gainXP(50), 900);
    setTimeout(() => { if (this.stage >= 3) g.toast('👁️ 거인과 눈이 마주쳤다'); }, 3600);
    g.save();
  }
  // 연출: 내 뒤에서 무너진 벽을 올려다보며 땅이 흔들리고, 눈이 뜨면 카메라가 눈으로 다가간다 (약 6초)
  async reveal() {
    const g = this.g, D = g.cine;
    if (!D || g.cineOpen) return;
    const cam = g.cam.camera, me = g.player.pos, n = this.n;
    const H = this.group.localToWorld(new THREE.Vector3(HOLE.x, HOLE.y, 0.3)), E = this.eye.getWorldPosition(new THREE.Vector3());
    const P0 = new THREE.Vector3(me.x + n[0] * 4.5, me.y + 1.2, me.z + n[1] * 4.5), P1 = new THREE.Vector3(E.x + n[0] * 3.4, E.y - 0.9, E.z + n[1] * 3.4);
    const cur = P0.clone(), look = H.clone();
    D.begin();
    D.shot(() => { cam.position.copy(cur); cam.lookAt(look); });
    D.shakeAmp = 5; D.tween(2200, (k) => { D.shakeAmp = 5 * (1 - k); }, (k) => k);
    await wait(2600);
    await D.tween(2600, (k) => { cur.lerpVectors(P0, P1, k); look.lerpVectors(H, E, k); });
    await wait(1400);
    D.shakeAmp = 0; D.end();
  }
  puff(x, y, z, n) {
    let k = 0;
    for (const p of this.dust) {
      if (k >= n) break;
      if (p.t > 0) continue;
      p.t = p.life = 0.8; p.big = 1; p.s.visible = true; p.s.position.set(x + this.n[0] * 0.1, y, z + this.n[1] * 0.1);
      p.v.set(this.n[0] * 0.6 + (Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 0.5, this.n[1] * 0.6 + (Math.random() - 0.5) * 0.8);
      k++;
    }
  }
  reset() {
    this.stage = 0; this.open.visible = false; this.hinted = false;
    this.crack.material.map = this.crackTex[0]; this.crack.material.needsUpdate = true;
    for (const b of this.bits) b.m.visible = false;
  }

  update(dt) {
    const g = this.g, me = g.player.pos;
    const dist = Math.hypot(me.x - this.c.x, me.z - this.c.z);
    this.group.visible = dist < 120;
    // 처음 다가오면 한 번 알려 준다
    if (!this.hinted && this.stage < 3 && dist < 4.5 && !g.modalOpen && !g.cineOpen) {
      this.hinted = true;
      g.toast(`🧱 창공관 벽에 금이 가 있다. 가운데 점을 금에 맞추고 ${g.input.isTouch ? '화면을 톡' : '클릭'}해 볼까?`);
    }
    for (const p of this.dust) {
      if (p.t <= 0) continue;
      p.t -= dt;
      p.s.position.addScaledVector(p.v, dt);
      const a = Math.max(0, p.t / p.life);
      p.s.scale.setScalar((0.25 + (1 - a) * 0.7) * p.big);
      p.s.material.opacity = a * 0.7;
      if (p.t <= 0) p.s.visible = false;
    }
    for (const b of this.bits) {
      if (!b.m.visible || b.rest) continue;
      b.v.y -= 9.8 * dt;
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += b.r.x * dt; b.m.rotation.y += b.r.y * dt; b.m.rotation.z += b.r.z * dt;
      const gy = g.world.groundAt(b.m.position.x, b.m.position.z) + 0.03;
      if (b.m.position.y <= gy) { b.m.position.y = gy; b.rest = true; b.m.rotation.x = 0; b.m.rotation.z = 0; }
    }
    if (this.stage < 3) return;
    this.openT += dt;
    // 멀리 가거나 오래 지나면 벽이 다시 메워진다 (다시 찾을 수 있게)
    if ((dist > 35 && this.openT > 20) || this.openT > 180) { this.reset(); return; }
    // 깜빡임: 감았다(π/2) 뜬다(-0.9)
    this.blinkT -= dt;
    let want = -0.9;
    if (this.blinkT < 0) { want = Math.PI / 2; if (this.blinkT < -0.16) this.blinkT = 2.5 + Math.random() * 3.5; }
    this.lidA += (want - this.lidA) * Math.min(1, dt * (want > 0 ? 30 : this.openT < 4 ? 2.5 : 18)); // 처음 뜰 때는 천천히
    this.lid.rotation.x = this.lidA;
    // 눈동자가 캐릭터 머리를 따라본다
    const v = new THREE.Vector3(me.x, me.y + 1.5, me.z);
    this.eye.worldToLocal(v);
    const yaw = THREE.MathUtils.clamp(Math.atan2(v.x, v.z), -0.5, 0.5), pitch = THREE.MathUtils.clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.75, 0.35); // 발밑의 나를 내려다본다
    const k = Math.min(1, dt * 4);
    this.look.rotation.y += (yaw - this.look.rotation.y) * k;
    this.look.rotation.x += (-pitch - this.look.rotation.x) * k;
  }
}

// 들쭉날쭉한 타원 (구멍·살갗 모양)
function jagged(rx, ry, seed) {
  const s = new THREE.Shape(), N = 22;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, k = 1 + Math.sin(i * 2.7 + seed) * 0.08 + Math.sin(i * 5.3 + seed * 2) * 0.06;
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

// 금 그림: 0 = 실금 하나, 1 = 몇 갈래, 2 = 구멍 모양으로 둘러 갈라짐
function crackTexture(stage) {
  const W = 512, H = 292, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const line = (x0, y0, a, len, w) => {
    const pts = [[x0, y0]];
    let px = x0, py = y0, dir = a;
    for (let l = 0; l < len; l += 9) { dir += (rnd() - 0.5) * 0.7; px += Math.cos(dir) * 9; py += Math.sin(dir) * 9; pts.push([px, py]); }
    for (const [col, off, lw] of [['rgba(255,235,215,0.35)', 1.2, w * 0.7], ['rgba(28,16,12,0.9)', 0, w]]) {
      x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.beginPath();
      pts.forEach(([a1, b1], i) => (i ? x.lineTo(a1 + off, b1 + off) : x.moveTo(a1 + off, b1 + off)));
      x.stroke();
    }
    return pts;
  };
  const cx = W / 2, cy = H / 2 + 10;
  const n = [2, 6, 11][stage], len = [70, 120, 170][stage], w = [1.6, 2.4, 3.2][stage];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.6;
    const pts = line(cx, cy, a, len * (0.6 + rnd() * 0.6), w);
    if (stage > 0 && pts.length > 5) { const [bx, by] = pts[Math.floor(pts.length / 2)]; line(bx, by, a + (rnd() - 0.5) * 1.6, len * 0.4, w * 0.7); } // 곁가지
  }
  if (stage === 2) { // 떨어져 나간 자리
    x.fillStyle = 'rgba(40,22,16,0.85)';
    x.beginPath(); x.ellipse(cx, cy, 30, 18, 0.2, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 살갗 무늬: 얼룩과 잔주름 (반복)
function skinTexture() {
  const W = 256, cv = document.createElement('canvas'); cv.width = cv.height = W;
  const x = cv.getContext('2d');
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  x.fillStyle = '#e8d2c4'; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 70; i++) { const gr = x.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, rnd() < 0.5 ? 'rgba(150,80,60,0.22)' : 'rgba(255,235,220,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(rnd() * W, rnd() * W); x.scale(10 + rnd() * 30, 8 + rnd() * 20); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore(); }
  x.strokeStyle = 'rgba(110,60,45,0.28)'; x.lineWidth = 1.2;
  for (let i = 0; i < 46; i++) { let px = rnd() * W, py = rnd() * W; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += 6 + rnd() * 8; py += (rnd() - 0.5) * 5; x.lineTo(px, py); } x.stroke(); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function dustTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}
