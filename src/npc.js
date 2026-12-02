// 캠퍼스를 오가는 학생들, 고양이, 이름 있는 인물
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { makeCharacter, animateWalk } from './player.js';
import { rng, pointInPoly } from './world.js';

const SHIRTS = ['#e85d5d', '#3f7fd6', '#f2c14e', '#47b37a', '#8f6bd6', '#f08a4b', '#ececec', '#2b2f36', '#d65c9a', '#5ec4c9', '#9a7b5f'];
const PANTS = ['#2d3440', '#3b4a6b', '#5a4a3c', '#1f1f22', '#7d8794', '#c9b99a'];
const SKIN = ['#f1c9a5', '#e8b98f', '#d9a57a', '#c68c5f'];
const HAIR = ['#1d1a19', '#2e2420', '#4a3426', '#6b4a33', '#a0522d', '#3a2f5a'];

// 걸어 다니는 학생
export class Crowd {
  constructor(world, data, count, opts) {
    this.world = world;
    this.group = new THREE.Group();
    this.list = [];
    const r = rng(77);
    const lines = data.roads.filter((rd) => ['footway', 'pedestrian', 'service', 'steps'].includes(rd.t) && rd.pts.length >= 2
      && rd.pts.some(([x, z]) => pointInPoly(x, z, data.campus)));
    // 길 하나하나를 촘촘한 점으로
    const paths = lines.map((rd) => {
      const out = [];
      for (let i = 1; i < rd.pts.length; i++) {
        const [x0, z0] = rd.pts[i - 1], [x1, z1] = rd.pts[i];
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 4));
        for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]);
      }
      out.push(rd.pts[rd.pts.length - 1]);
      return out.filter(([x, z]) => !world.isBlocked(x, z, 0.4));
    }).filter((p) => p.length > 6);
    for (let i = 0; i < count && paths.length; i++) {
      const path = paths[Math.floor(r() * paths.length)];
      const ch = makeCharacter({
        shirt: SHIRTS[Math.floor(r() * SHIRTS.length)], pants: PANTS[Math.floor(r() * PANTS.length)],
        skin: SKIN[Math.floor(r() * SKIN.length)], hair: HAIR[Math.floor(r() * HAIR.length)],
        bag: r() < 0.6 ? ['#20262e', '#6b3b2b', '#2c4a6e', '#e3dccf'][Math.floor(r() * 4)] : null, shadows: false,
      });
      const s = 0.92 + r() * 0.14;
      ch.root.scale.setScalar(s);
      this.group.add(ch.root);
      this.list.push({ ch, path, i: Math.floor(r() * (path.length - 1)), dir: r() < 0.5 ? 1 : -1, t: 0, speed: 1.1 + r() * 0.6, side: (r() - 0.5) * 1.4, pause: 0 });
    }
  }
  update(dt, focus) {
    for (const n of this.list) {
      const { path } = n;
      const far = Math.abs(n.ch.root.position.x - focus.x) + Math.abs(n.ch.root.position.z - focus.z) > 260;
      n.ch.root.visible = !far;
      if (n.pause > 0) { n.pause -= dt; if (!far) animateWalk(n.ch, 0, dt); continue; }
      if (n.i + n.dir < 0 || n.i + n.dir >= path.length) { n.dir *= -1; n.pause = 1 + Math.random() * 4; continue; }
      const a = path[n.i], b = path[n.i + n.dir];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      n.t += (n.speed * dt) / L;
      if (n.t >= 1) { n.t = 0; n.i += n.dir; continue; }
      if (far) continue;
      const px = -(b[1] - a[1]) / L * n.side, pz = (b[0] - a[0]) / L * n.side;
      const x = a[0] + (b[0] - a[0]) * n.t + px, z = a[1] + (b[1] - a[1]) * n.t + pz;
      n.ch.root.position.set(x, this.world.terrain.heightAt(x, z), z);
      n.ch.root.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
      animateWalk(n.ch, n.speed, dt);
    }
  }
}

// 고양이
function makeCat(fur, patch) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const col = (geo, c) => {
    const cc = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return geo;
  };
  const parts = [
    col(new THREE.CapsuleGeometry(0.12, 0.3, 4, 8).rotateX(Math.PI / 2).translate(0, 0.24, 0), fur),
    col(new THREE.SphereGeometry(0.11, 10, 8).translate(0, 0.36, 0.22), patch || fur),
    col(new THREE.ConeGeometry(0.04, 0.08, 4).translate(-0.06, 0.47, 0.22), fur),
    col(new THREE.ConeGeometry(0.04, 0.08, 4).translate(0.06, 0.47, 0.22), fur),
    col(new THREE.SphereGeometry(0.015, 5, 5).translate(-0.04, 0.38, 0.32), '#1a1a1a'),
    col(new THREE.SphereGeometry(0.015, 5, 5).translate(0.04, 0.38, 0.32), '#1a1a1a'),
    col(new THREE.CylinderGeometry(0.025, 0.02, 0.32, 5).rotateX(-0.9).translate(0, 0.38, -0.3), patch || fur),
  ];
  for (const [x, z] of [[-0.07, 0.14], [0.07, 0.14], [-0.07, -0.14], [0.07, -0.14]]) parts.push(col(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 5).translate(x, 0.08, z), fur));
  const m = new THREE.Mesh(mergeGeometries(parts), mat);
  m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}

export class Cats {
  constructor(world, defs, spots) {
    this.world = world;
    this.group = new THREE.Group();
    this.list = defs.map((d, i) => {
      const home = spots[d.home] || [0, 0];
      const obj = makeCat(d.fur, d.patch);
      this.group.add(obj);
      const c = { ...d, obj, home, x: home[0], z: home[1], tx: home[0], tz: home[1], wait: Math.random() * 3, heading: 0 };
      this.relocate(c, true);
      return c;
    });
  }
  relocate(c, snap) {
    for (let k = 0; k < 12; k++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 14;
      const x = c.home[0] + Math.cos(a) * r, z = c.home[1] + Math.sin(a) * r;
      if (!this.world.isBlocked(x, z, 0.5)) { c.tx = x; c.tz = z; if (snap) { c.x = x; c.z = z; } return; }
    }
  }
  update(dt, focus) {
    for (const c of this.list) {
      const near = Math.hypot(c.x - focus.x, c.z - focus.z);
      if (near < 2.2) { // 사람이 오면 멈추고 쳐다본다
        const want = Math.atan2(focus.x - c.x, focus.z - c.z);
        c.heading += Math.atan2(Math.sin(want - c.heading), Math.cos(want - c.heading)) * Math.min(1, dt * 4);
      } else if (c.wait > 0) {
        c.wait -= dt;
      } else {
        const dx = c.tx - c.x, dz = c.tz - c.z, L = Math.hypot(dx, dz);
        if (L < 0.2) { c.wait = 2 + Math.random() * 6; this.relocate(c); }
        else {
          const sp = 0.9 * dt;
          c.x += (dx / L) * Math.min(sp, L); c.z += (dz / L) * Math.min(sp, L);
          c.heading = Math.atan2(dx, dz);
        }
      }
      c.obj.position.set(c.x, this.world.terrain.heightAt(c.x, c.z), c.z);
      c.obj.rotation.y = c.heading;
    }
  }
}

// 이름 있는 인물 (퀘스트, 대화)
export class People {
  constructor(world, defs) {
    this.world = world;
    this.group = new THREE.Group();
    this.list = defs.map((d) => {
      const ch = makeCharacter({ ...d.look, shadows: true });
      const [x, z] = d.at;
      ch.root.position.set(x, world.terrain.heightAt(x, z), z);
      ch.root.rotation.y = d.face ?? 0;
      this.group.add(ch.root);
      return { ...d, ch, x, z, base: d.face ?? 0, t: Math.random() * 6 };
    });
  }
  update(dt, focus) {
    for (const p of this.list) {
      p.t += dt;
      const d = Math.hypot(p.x - focus.x, p.z - focus.z);
      const want = d < 6 ? Math.atan2(focus.x - p.x, focus.z - p.z) : p.base;
      const r = p.ch.root;
      r.rotation.y += Math.atan2(Math.sin(want - r.rotation.y), Math.cos(want - r.rotation.y)) * Math.min(1, dt * 3);
      p.ch.armR.rotation.x = d < 6 ? -0.4 + Math.sin(p.t * 4) * 0.25 : Math.sin(p.t) * 0.05;
      p.ch.body.position.y = Math.sin(p.t * 1.6) * 0.012;
    }
  }
}
