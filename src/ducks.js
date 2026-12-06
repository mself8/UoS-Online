// 하늘못(배봉탕) 오리: 청둥오리 수컷(초록 머리, 흰 목테, 밤색 가슴)과 암컷(얼룩 갈색) 여덟 마리.
// 짝이나 줄을 지어 천천히 헤엄치다 멈춰 쉬고, 가끔 꽁지를 들고 물속에 머리를 넣는다. 물가에서 2.5m, 돌섬·흰 원반(pond.js)·물 위 다리 판에서 떨어져 다닌다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { pointInPoly, closestOnPoly } from './world.js';

const ISLAND = { x: 195, z: -116.5, rx: 2.3 + 2.2, rz: 4.6 + 2.2 }; // pond.js 의 섬 + 여유
const FLOATS = [[186, -111], [182, -74]]; // pond.js 의 흰 원반 (반지름 0.56m)
const SHORE = 2.5;
// 무리: 앞장서는 오리 번호(-1 이면 혼자 다님)
const FLOCK = [
  { male: true, lead: -1 }, { male: false, lead: 0 },              // 짝
  { male: true, lead: -1 }, { male: false, lead: 2 },              // 짝
  { male: false, lead: -1 }, { male: true, lead: 4 }, { male: false, lead: 5 }, // 셋이 줄지어
  { male: true, lead: -1 },
];

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
// 오리 한 마리 도형 (머리가 +z, 물에 뜬 높이 0 기준)
function duckGeo(male) {
  const C = male
    ? { body: '#a3a19a', breast: '#6e3b26', tail: '#24262a', neck: '#1d5a34', head: '#176a3c', bill: '#d8c23a', wing: '#3b5fa8' }
    : { body: '#8c6c4a', breast: '#7d5e3f', tail: '#6b5238', neck: '#7a5c3e', head: '#6e5236', bill: '#d0862a', wing: '#3b5fa8' };
  const parts = [];
  const add = (g, color, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => {
    g = g.index ? g.toNonIndexed() : g;
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(sx, sy, sz)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  add(new THREE.SphereGeometry(1, 12, 8), C.body, 0, 0.06, 0, 0.16, 0.11, 0.28);
  add(new THREE.SphereGeometry(1, 10, 6), C.breast, 0, 0.08, 0.16, 0.13, 0.1, 0.12);
  add(new THREE.SphereGeometry(1, 8, 6), C.wing, 0, 0.1, -0.06, 0.165, 0.035, 0.08); // 날개 파란 띠
  add(new THREE.ConeGeometry(0.07, 0.16, 8), C.tail, 0, 0.1, -0.29, 1, 1, 1, -1.9);
  add(new THREE.CylinderGeometry(0.045, 0.06, 0.14, 8), C.neck, 0, 0.17, 0.21, 1, 1, 1, 0.25);
  if (male) add(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 10), '#f2f2ee', 0, 0.12, 0.19);
  add(new THREE.SphereGeometry(0.075, 10, 8), C.head, 0, 0.26, 0.24, 1, 0.95, 1.1);
  add(new THREE.BoxGeometry(0.045, 0.022, 0.085), C.bill, 0, 0.245, 0.33);
  return mergeGeometries(parts);
}

export class Ducks {
  constructor(world) {
    this.world = world;
    const pond = world.waters?.find((w) => w.name === '하늘못');
    this.group = new THREE.Group();
    if (!pond) { this.ducks = []; return; }
    this.pts = pond.pts; this.level = pond.level;
    const r = this.r = rng(7);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const males = FLOCK.filter((f) => f.male).length;
    this.mesh = {
      true: new THREE.InstancedMesh(duckGeo(true), mat, males),
      false: new THREE.InstancedMesh(duckGeo(false), mat, FLOCK.length - males),
    };
    for (const m of Object.values(this.mesh)) { m.castShadow = false; m.frustumCulled = false; this.group.add(m); }
    let cx = 0, cz = 0;
    for (const [x, z] of this.pts) { cx += x; cz += z; }
    this.center = [cx / this.pts.length, cz / this.pts.length];
    const slot = { true: 0, false: 0 };
    this.ducks = FLOCK.map((f, i) => {
      const s = f.lead < 0 ? this.pick() : null;
      return { ...f, i, slot: slot[f.male]++, x: s?.[0] ?? 0, z: s?.[1] ?? 0, h: r() * 6.28, tx: 0, tz: 0, wait: r() * 4, sp: 0, ph: r() * 6.28, dip: 0 };
    });
    // 따라가는 오리는 앞 오리 뒤에서 시작
    for (const d of this.ducks) if (d.lead >= 0) { const L = this.ducks[d.lead]; d.x = L.x - Math.sin(L.h) * 1.1; d.z = L.z - Math.cos(L.h) * 1.1; d.h = L.h; }
    this.tmp = new THREE.Object3D();
  }
  ok(x, z) {
    if (!pointInPoly(x, z, this.pts) || closestOnPoly(x, z, this.pts).d < SHORE) return false;
    const ix = (x - ISLAND.x) / ISLAND.rx, iz = (z - ISLAND.z) / ISLAND.rz;
    if (ix * ix + iz * iz < 1) return false;
    if (FLOATS.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 1.3)) return false;
    if (this.world.groundAt(x, z) > this.level + 0.02) return false; // 물 위 다리 판
    const hit = this.world.isBlocked(x, z, 0.4);
    return !hit || hit.water;
  }
  pick() {
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (const [x, z] of this.pts) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z); }
    for (let k = 0; k < 60; k++) {
      const x = minx + this.r() * (maxx - minx), z = minz + this.r() * (maxz - minz);
      if (this.ok(x, z)) return [x, z];
    }
    return this.center;
  }
  update(dt, camera) {
    if (!this.ducks.length) return;
    const near = Math.hypot(camera.position.x - this.center[0], camera.position.z - this.center[1]) < 320;
    this.group.visible = near;
    if (!near) return;
    this.t = (this.t || 0) + dt;
    for (const d of this.ducks) {
      let tx, tz, want;
      if (d.lead >= 0) { // 앞 오리 꽁무니를 따라간다
        const L = this.ducks[d.lead];
        tx = L.x - Math.sin(L.h) * 1.0; tz = L.z - Math.cos(L.h) * 1.0;
        const dist = Math.hypot(tx - d.x, tz - d.z);
        want = dist > 0.25 ? Math.min(0.55, dist * 0.8) : 0;
      } else {
        if (d.wait > 0) {
          d.wait -= dt; want = 0;
          if (d.dip <= 0 && this.r() < dt * 0.08) d.dip = 1.8; // 쉬는 동안 가끔 물속에 머리 넣기
          if (d.wait <= 0) { [d.tx, d.tz] = this.pick(); }
        } else {
          const dist = Math.hypot(d.tx - d.x, d.tz - d.z);
          want = dist < 0.6 ? 0 : Math.min(0.38, dist * 0.3);
          if (dist < 0.6) d.wait = 3 + this.r() * 9;
        }
        tx = d.tx; tz = d.tz;
      }
      if (want > 0) { // 방향을 천천히 돌린다
        const goal = Math.atan2(tx - d.x, tz - d.z);
        let da = goal - d.h; da = Math.atan2(Math.sin(da), Math.cos(da));
        d.h += Math.max(-1.4 * dt, Math.min(1.4 * dt, da));
      }
      d.sp += (want - d.sp) * Math.min(1, dt * 1.5);
      const nx = d.x + Math.sin(d.h) * d.sp * dt, nz = d.z + Math.cos(d.h) * d.sp * dt;
      if (this.ok(nx, nz)) { d.x = nx; d.z = nz; } else if (d.lead < 0) { d.wait = 0.5; d.sp = 0; }
      if (d.dip > 0) d.dip -= dt;
      const dip = d.dip > 0 ? Math.sin((1 - d.dip / 1.8) * Math.PI) : 0;
      const o = this.tmp;
      o.position.set(d.x, this.level + 0.01 + Math.sin(this.t * 1.7 + d.ph) * 0.012 - dip * 0.04, d.z);
      o.rotation.set(dip * 1.25, d.h, Math.sin(this.t * 1.3 + d.ph) * 0.04, 'YXZ');
      o.updateMatrix();
      this.mesh[d.male].setMatrixAt(d.slot, o.matrix);
    }
    for (const m of Object.values(this.mesh)) m.instanceMatrix.needsUpdate = true;
  }
}
