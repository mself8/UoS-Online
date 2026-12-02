// 캠퍼스를 오가는 학생들, 고양이, 이름 있는 인물
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { makeCharacter } from './player.js';
import { rng, pointInPoly } from './world.js';
import { figureParts, randomLook, paletteOf, paletteMaterial, NSLOT, JOINT } from './figure.js';

const WALKWAY = new Set(['footway', 'pedestrian', 'service', 'steps', 'living_street']);
// 사람이 몰리는 건물 (이름은 OSM 그대로). 나머지 건물은 0.8
const HOT = { 학생회관: 3, 중앙도서관: 3, 대학본부: 2.6, 정보기술관: 1.4, '21세기관': 1.4, 미래관: 1.3, 자연과학관: 1.3, 창공관: 1.3, 인문학관: 1.2, 시대인재관: 1.2, '100주년 기념관': 1.2, 법학관: 1.1, 전농관: 1.1, 배봉관: 1.1, 과학기술관: 1.1 };
const FOOD = new Set(['학생회관', '자연과학관', '100주년 기념관']);
const DORM = /국제학사|생활관/;
const CLASS_STARTS = [540, 630, 720, 810, 900, 990, 1080]; // 시간표의 수업 시작 시각
const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// 시각별 붐비는 정도 (0~1): 아침에 늘고, 쉬는 시간과 점심에 몰리고, 밤엔 한산하다. 주말은 40%
export function crowdDensity(hour, wd) {
  const m = hour * 60;
  let d = 0.05 + 0.45 * ramp(390, 510, m) - 0.28 * ramp(1080, 1260, m) - 0.12 * ramp(1260, 1380, m);
  for (const s of CLASS_STARTS) { const x = (m - (s - 8)) / 10; d += 0.5 * Math.exp(-x * x); }
  const l = (m - 740) / 55; d += 0.28 * Math.exp(-l * l);
  if (wd >= 5) d *= 0.4;
  return Math.min(1, Math.max(0.04, d));
}

// 인스턴스 행렬: 위치(x,y,z), 방향(c,s = cos,sin), 크기 k, X축 회전 a, 관절 위치(px,py,pz)
function setM(e, o, c, s, k, x, y, z, a, px, py, pz) {
  const ca = Math.cos(a), sa = Math.sin(a);
  e[o] = c * k; e[o + 1] = 0; e[o + 2] = -s * k; e[o + 3] = 0;
  e[o + 4] = s * sa * k; e[o + 5] = ca * k; e[o + 6] = c * sa * k; e[o + 7] = 0;
  e[o + 8] = s * ca * k; e[o + 9] = -sa * k; e[o + 10] = c * ca * k; e[o + 11] = 0;
  e[o + 12] = x + k * (c * px + s * pz); e[o + 13] = y + k * py; e[o + 14] = z + k * (-s * px + c * pz); e[o + 15] = 1;
}

// 걸어 다니는 학생들. 길을 그래프로 만들고, 건물 출입구와 정문 사이를 최단 경로로 오간다.
// 시각에 따라 건물에서 나오고 들어가며 인원이 바뀐다. 몸은 부위별 InstancedMesh 한 벌로 그린다.
export class Crowd {
  constructor(world, data, o = {}) {
    this.world = world;
    this.max = o.count ?? 200;
    this.low = !!o.low;
    this.maxD2 = (o.low ? 150 : 230) ** 2;
    this.group = new THREE.Group();
    const r = (this.r = rng(77));
    this.graph(data);
    this.makeDoors(o.gate);
    this.trees = new Map();
    // 셋 중 하나쯤은 둘셋이 같이 다닌다
    this.leaders = []; this.all = [];
    while (this.all.length < this.max) {
      const L = this.person(r);
      this.leaders.push(L);
      const g = r() < 0.3 ? (r() < 0.7 ? 1 : 2) : 0;
      for (let k = 0; k < g && this.all.length < this.max; k++) { const f = this.person(r); f.lead = L; f.slot = k; L.fol.push(f); }
    }
    this.buildMeshes();
    this.season = '';
    this.setSeason('blossom');
    this.active = 0; this.target = 0; this.acc = 0; this.racc = 0; this.lastT = null; this.wKey = -1; this.cursor = 0; this.drawn = 0;
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sph = new THREE.Sphere(new THREE.Vector3(), 1.3);
  }
  person(r) {
    const look = randomLook(r), jog = r() < 0.035;
    if (jog) Object.assign(look, { bag: null, sling: false, skirt: false, outer: 0, tee: true, shorts: true, pants: '#1f1f22' });
    const p = { i: this.all.length, look, lead: null, fol: [], slot: 0, on: false, jog,
      k: 0.92 + r() * 0.13, speed: jog ? 2.6 + r() * 0.7 : 0.95 + r() * 0.5, side: 0.2 + r() * 1.1, sn: 0,
      x: 0, y: 0, z: 0, hd: 0, ph: r() * 6.28, mv: 0, t: 0, len: 1, u: -1, end: null, dest: null, tree: null,
      ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, mode: 'walk', timer: 0, pose: 0, face: 0, vis: false, tt: r() * 10 };
    this.all.push(p);
    return p;
  }

  // ------------------------------------------------ 길 그래프
  graph(data) {
    const W = this.world, X = [], Z = [], adj = [], key = new Map(), exits = [];
    const solid = (x, z) => { const c = W.isBlocked(x, z, 0.3); return !!c && !c.prop; };
    const inC = (x, z) => pointInPoly(x, z, data.campus);
    const add = (x, z) => { X.push(x); Z.push(z); adj.push([]); return X.length - 1; };
    const link = (a, b) => { if (a !== b && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); } };
    for (const rd of data.roads) {
      if (rd.area || !WALKWAY.has(rd.t) || rd.pts.length < 2) continue;
      let prev = -1, prevIn = null;
      for (const [x, z] of rd.pts) {
        const inside = inC(x, z);
        let id = -1;
        if (inside && !solid(x, z)) {
          const k = `${Math.round(x * 4)},${Math.round(z * 4)}`;
          id = key.get(k) ?? -1;
          if (id < 0) { id = add(x, z); key.set(k, id); }
        }
        if (id >= 0 && prev >= 0) { // 5 m마다 점을 끼운다 (높이를 따라가게)
          const x0 = X[prev], z0 = Z[prev], n = Math.ceil(Math.hypot(X[id] - x0, Z[id] - z0) / 5);
          let a = prev, ok = true;
          for (let s = 1; s < n && ok; s++) {
            const px = x0 + (X[id] - x0) * s / n, pz = z0 + (Z[id] - z0) * s / n;
            if (solid(px, pz)) ok = false; else { const m = add(px, pz); link(a, m); a = m; }
          }
          if (ok) link(a, id);
        }
        if (prevIn !== null && inside !== prevIn) { if (id >= 0) exits.push(id); else if (prev >= 0) exits.push(prev); }
        prev = id; prevIn = inside;
      }
    }
    const N = X.length, cell = new Map(), C = 6;
    for (let i = 0; i < N; i++) { const k = `${Math.floor(X[i] / C)},${Math.floor(Z[i] / C)}`; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); }
    const near = (x, z, R) => {
      const out = [], q = Math.ceil(R / C), cx = Math.floor(x / C), cz = Math.floor(z / C);
      for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) {
        const L = cell.get(`${cx + a},${cz + b}`);
        if (L) for (const i of L) { const d = Math.hypot(X[i] - x, Z[i] - z); if (d <= R) out.push([d, i]); }
      }
      return out.sort((p, q2) => p[0] - q2[0]);
    };
    // 끊긴 끝점은 가까운 길에 잇는다
    for (let i = 0; i < N; i++) {
      if (adj[i].length > 1) continue;
      for (const [, j] of near(X[i], Z[i], 3.5)) {
        if (j === i || adj[i].includes(j) || adj[j].some((k) => adj[i].includes(k))) continue;
        if (solid((X[i] + X[j]) / 2, (Z[i] + Z[j]) / 2)) continue;
        link(i, j); break;
      }
    }
    const comp = new Int32Array(N).fill(-1), size = [];
    for (let s0 = 0; s0 < N; s0++) {
      if (comp[s0] >= 0) continue;
      const c = size.length, st = [s0]; let n = 0; comp[s0] = c;
      while (st.length) { const u = st.pop(); n++; for (const v of adj[u]) if (comp[v] < 0) { comp[v] = c; st.push(v); } }
      size.push(n);
    }
    const Y = new Float32Array(N);
    for (let i = 0; i < N; i++) Y[i] = W.groundAt(X[i], Z[i]);
    const big = (i) => size[comp[i]] >= 30;
    const nodes = [];
    for (let i = 0; i < N; i++) if (big(i)) nodes.push(i);
    Object.assign(this, { X, Z, Y, adj, comp, big, nodes, near, solid, exits });
  }
  clear(x0, z0, x1, z1) {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.2);
    for (let s = 1; s < n; s++) if (this.solid(x0 + (x1 - x0) * s / n, z0 + (z1 - z0) * s / n)) return false;
    return true;
  }
  nodeNear(x, z, R) {
    for (const [, i] of this.near(x, z, R)) if (this.big(i) && this.clear(x, z, this.X[i], this.Z[i])) return i;
    return -1;
  }
  // 오가는 곳: 건물 출입구, 정문, 캠퍼스 경계의 길 끝
  makeDoors(gate) {
    const W = this.world, doors = [];
    for (const e of W.entrances || []) {
      const x = e.x + e.nx * 1.2, z = e.z + e.nz * 1.2;
      if (this.solid(x, z)) continue;
      const n = this.nodeNear(x, z, 30);
      if (n < 0) continue;
      doors.push({ kind: 'door', name: e.name, x, z, y: W.groundAt(x, z), node: n, w: (HOT[e.name] || 0.8) * (e.main ? 1.2 : 0.8), nx: e.nx, nz: e.nz });
    }
    if (gate) {
      const n = this.nodeNear(gate[0], gate[1], 50);
      if (n >= 0) doors.push({ kind: 'gate', name: '정문', x: gate[0], z: gate[1], y: W.groundAt(gate[0], gate[1]), node: n, w: 2.6, nx: 0, nz: 0 });
    }
    const ex = [];
    for (const n of this.exits) {
      if (!this.big(n) || ex.some((m) => Math.hypot(this.X[m] - this.X[n], this.Z[m] - this.Z[n]) < 30)) continue;
      if (gate && Math.hypot(this.X[n] - gate[0], this.Z[n] - gate[1]) < 40) continue;
      ex.push(n);
      doors.push({ kind: 'exit', name: '', x: this.X[n], z: this.Z[n], y: this.Y[n], node: n, w: 0.5, nx: 0, nz: 0 });
    }
    this.doors = doors;
  }
  // 목적지 하나로 가는 최단 경로 나무 (모든 점에서 다음 점)
  tree(src) {
    let t = this.trees.get(src);
    if (t) return t;
    const { X, Z, adj } = this, N = X.length, dist = new Float32Array(N).fill(Infinity), next = new Int32Array(N).fill(-1);
    const hn = [], hd = [];
    const push = (n, d) => {
      let i = hn.length; hn.push(n); hd.push(d);
      while (i > 0) { const p = (i - 1) >> 1; if (hd[p] <= d) break; hn[i] = hn[p]; hd[i] = hd[p]; i = p; }
      hn[i] = n; hd[i] = d;
    };
    dist[src] = 0; push(src, 0);
    while (hn.length) {
      const u = hn[0], du = hd[0], ln = hn.pop(), ld = hd.pop(), L = hn.length;
      if (L) {
        let i = 0;
        for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && hd[c + 1] < hd[c]) c++; if (hd[c] >= ld) break; hn[i] = hn[c]; hd[i] = hd[c]; i = c; }
        hn[i] = ln; hd[i] = ld;
      }
      if (du > dist[u]) continue;
      for (const v of adj[u]) {
        const nd = du + Math.hypot(X[v] - X[u], Z[v] - Z[u]);
        if (nd < dist[v]) { dist[v] = nd; next[v] = u; push(v, nd); }
      }
    }
    t = { dist, next };
    this.trees.set(src, t);
    return t;
  }
  // 시각별 목적지 무게 (5분마다 새로)
  weights(hour, wd) {
    const key = Math.floor(hour * 12) + wd * 1000;
    if (key === this.wKey) return;
    this.wKey = key;
    const lunch = hour >= 11.3 && hour < 13.7, dinner = hour >= 17.3 && hour < 19, night = hour >= 21 || hour < 7;
    // 정문과 길 끝: 아침엔 들어오는 사람이, 저녁엔 나가는 사람이 많다
    const inbound = hour < 10 ? 2.2 : 1, outbound = hour >= 17 ? 2.2 : hour < 10 ? 0.5 : 1;
    this.w = this.doors.map((d) => {
      let w = d.w;
      if (FOOD.has(d.name) && (lunch || dinner)) w *= d.name === '학생회관' ? 3 : 1.8;
      if (DORM.test(d.name)) w *= night ? 4 : 0.8;
      else if (d.name === '중앙도서관') w *= hour >= 18 || wd >= 5 ? 2 : 1;
      else if (d.kind === 'door' && night) w *= 0.25;
      return w;
    });
    this.wFrom = this.w.map((w, i) => (this.doors[i].kind === 'door' ? w : w * inbound));
    this.wTo = this.w.map((w, i) => (this.doors[i].kind === 'door' ? w : w * outbound));
  }
  pickDoor(from, avoid, w = this.wTo) {
    const D = this.doors, ok = (d) => d !== avoid && (from < 0 || (d.node !== from && this.comp[d.node] === this.comp[from]));
    let sum = 0;
    for (let i = 0; i < D.length; i++) if (ok(D[i])) sum += w[i];
    let x = this.r() * sum;
    for (let i = 0; i < D.length; i++) if (ok(D[i])) { x -= w[i]; if (x <= 0) return D[i]; }
    return null;
  }

  // ------------------------------------------------ 움직임
  go(n, bx, bz, by, u, end) { // 지금 끝점에서 다음 점으로
    n.ax = n.bx; n.az = n.bz; n.ay = n.by;
    n.bx = bx; n.bz = bz; n.by = by; n.u = u; n.end = end;
    n.len = Math.max(0.05, Math.hypot(bx - n.ax, bz - n.az)); n.t = 0;
  }
  route(n, from, avoid) {
    const d = this.pickDoor(from, avoid);
    if (!d) return false;
    n.dest = d; n.tree = this.tree(d.node);
    return true;
  }
  wake(n) {
    n.on = true; n.mode = 'walk'; n.sn = n.side;
    this.active += 1 + n.fol.length;
  }
  retire(n) {
    if (!n.on) return;
    n.on = false; n.vis = false;
    this.active -= 1 + n.fol.length;
  }
  // 등장: 처음엔 길 위나 문 앞 곳곳에, 그다음부터는 건물이나 정문에서 나온다
  spawn(n, init) {
    const { X, Z, Y, r } = this;
    if (init && r() < 0.6) {
      const u = this.nodes[Math.floor(r() * this.nodes.length)];
      n.bx = X[u]; n.bz = Z[u]; n.by = Y[u]; n.u = u;
      if (!this.route(n, u, null)) return;
      this.wake(n);
      this.reach(n);
      n.t = r();
      return;
    }
    const d = this.pickDoor(-1, null, init ? this.wTo : this.wFrom);
    if (!d) return;
    if (init) { // 문 앞에서 머무는 중
      const p = this.spot(d);
      if (!p) return;
      n.bx = p.x; n.bz = p.z; n.by = p.y; n.dest = d;
      this.wake(n);
      this.go(n, p.x, p.z, p.y, -1, 'stand');
      n.x = p.x; n.z = p.z; n.y = p.y;
      this.stand(n);
      n.timer *= r();
      return;
    }
    const j = this.jitter(d);
    n.bx = j.x; n.bz = j.z; n.by = j.y;
    if (!this.route(n, d.node, d)) return;
    this.wake(n);
    n.x = j.x; n.z = j.z; n.y = j.y; n.hd = Math.atan2(X[d.node] - j.x, Z[d.node] - j.z);
    this.go(n, X[d.node], Z[d.node], Y[d.node], d.node, null);
  }
  // 문 앞 한 점 (문 폭 안에서, 정문과 길 끝은 반경 3 m 안에서)
  jitter(d) {
    const r = this.r, door = d.kind === 'door';
    for (let k = 0; k < 4; k++) {
      const a = (r() - 0.5) * 2.4, b = r() * Math.PI * 2, rr = r() * 3;
      const x = door ? d.x + d.nz * a : d.x + Math.cos(b) * rr, z = door ? d.z - d.nx * a : d.z + Math.sin(b) * rr;
      if (!this.solid(x, z)) return { x, z, y: this.world.groundAt(x, z) };
    }
    return { x: d.x, z: d.z, y: d.y };
  }
  spot(d) {
    const r = this.r;
    for (let k = 0; k < 8; k++) {
      const a = r() * Math.PI * 2, rr = 1.5 + r() * 5, door = d.kind === 'door'; // 정문은 길 위에서 기다린다
      const x = (door ? d.x + d.nx * 3 : this.X[d.node]) + Math.cos(a) * rr, z = (door ? d.z + d.nz * 3 : this.Z[d.node]) + Math.sin(a) * rr;
      if (!this.solid(x, z) && this.clear(this.X[d.node], this.Z[d.node], x, z)) return { x, z, y: this.world.groundAt(x, z) };
    }
    return null;
  }
  reach(n) {
    if (n.u < 0) {
      if (n.end === 'stand') return this.stand(n);
      return this.retire(n); // 건물로 들어감
    }
    const u = n.u;
    if (u === n.dest.node) return this.arrive(n);
    let v = n.tree.next[u];
    if (v < 0) {
      if (!this.route(n, u, n.dest)) return this.retire(n);
      v = n.tree.next[u];
      if (v < 0) return this.retire(n);
    }
    this.go(n, this.X[v], this.Z[v], this.Y[v], v, null);
  }
  arrive(n) {
    const d = n.dest;
    if (d.kind === 'exit') return this.retire(n);
    const pIn = this.active > this.target ? 0.85 : d.kind === 'gate' ? 0.55 : 0.4;
    const p = this.r() < pIn ? null : this.spot(d);
    if (p) this.go(n, p.x, p.z, p.y, -1, 'stand');
    else { const j = this.jitter(d); this.go(n, j.x, j.z, j.y, -1, 'in'); }
  }
  stand(n) {
    n.mode = 'stand';
    const hot = (HOT[n.dest.name] || 0) >= 2.5 || n.dest.kind === 'gate';
    n.timer = (5 + this.r() * 25) * (hot ? 1.8 : 1) * (n.jog ? 0.2 : 1);
    n.pose = n.fol.length ? 2 : this.r() < 0.45 ? 1 : 0;
    n.face = this.r() * Math.PI * 2;
  }
  step(n, dt) {
    if (n.mode === 'stand') {
      n.mv = 0;
      n.hd += angDiff(n.face, n.hd) * Math.min(1, dt * 4);
      if ((n.timer -= dt) > 0) return;
      n.mode = 'walk';
      const back = n.dest.node;
      if (!this.route(n, back, n.dest)) return this.retire(n);
      this.go(n, this.X[back], this.Z[back], this.Y[back], back, null);
    }
    const sp = n.speed * (n.fol.length ? 0.88 : 1);
    n.t += (sp * dt) / n.len;
    for (let g = 0; n.t >= 1 && g < 4; g++) {
      const over = (n.t - 1) * n.len;
      this.reach(n);
      if (!n.on || n.mode !== 'walk') return;
      n.t = over / n.len;
    }
    const t = Math.min(n.t, 1), tx = n.bx - n.ax, tz = n.bz - n.az;
    n.hd += angDiff(Math.atan2(tx, tz), n.hd) * Math.min(1, dt * 7);
    n.tt += dt;
    const lane = n.end ? 0 : n.side + 0.35 * Math.sin(n.tt * 0.23 + n.i); // 오른쪽으로, 조금씩 흔들리며
    n.sn += (lane - n.sn) * Math.min(1, dt * 1.5);
    n.x = n.ax + tx * t - Math.cos(n.hd) * n.sn;
    n.z = n.az + tz * t + Math.sin(n.hd) * n.sn;
    n.y = n.ay + (n.by - n.ay) * t;
    n.mv = sp;
  }
  // 일행: 걸을 땐 옆과 뒤에, 서 있을 땐 마주 보고 둘러선다
  follow(f, dt) {
    const L = f.lead;
    let tx, tz, want;
    if (L.mode === 'stand') {
      const cx = L.x + Math.sin(L.face) * 0.6, cz = L.z + Math.cos(L.face) * 0.6;
      const a = L.face + Math.PI + (f.slot ? -2.1 : 2.1);
      tx = cx + Math.sin(a) * 0.6; tz = cz + Math.cos(a) * 0.6;
      want = Math.atan2(cx - tx, cz - tz);
    } else {
      const c = Math.cos(L.hd), s = Math.sin(L.hd), lx = f.slot ? 0.05 : -0.68, lz = f.slot ? -0.85 : -0.05;
      tx = L.x - c * lx + s * lz; tz = L.z + s * lx + c * lz;
      want = L.hd;
    }
    if (!f.on) { f.x = tx; f.z = tz; f.hd = want; }
    const ox = f.x, oz = f.z, j = L.mode === 'stand' ? 2.5 : 6;
    f.x += (tx - f.x) * Math.min(1, dt * j); f.z += (tz - f.z) * Math.min(1, dt * j);
    const moved = Math.hypot(f.x - ox, f.z - oz) / Math.max(dt, 1e-3);
    f.mv = L.mode === 'stand' ? (moved > 0.25 ? moved : 0) : L.mv;
    f.hd += angDiff(f.mv > 0.2 && L.mode === 'stand' ? Math.atan2(tx - ox, tz - oz) : want, f.hd) * Math.min(1, dt * 5);
    f.y = L.y; f.on = true;
    f.pose = 2; f.speed = L.speed;
  }

  // ------------------------------------------------ 그리기
  buildMeshes() {
    const P = figureParts(0), N = this.max;
    const tex = new THREE.DataTexture(new Float32Array(NSLOT * N * 4), NSLOT, N, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    this.tex = tex;
    const mat = paletteMaterial(tex);
    const make = (geo, cap) => {
      cap = Math.max(1, cap);
      const pal = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
      pal.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aPal', pal);
      const m = new THREE.InstancedMesh(geo, mat, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; m.count = 0; m.receiveShadow = !this.low;
      this.group.add(m);
      return { m, e: m.instanceMatrix.array, pal: pal.array, attr: pal, n: 0 };
    };
    const cnt = (f) => this.all.filter((p) => f(p.look)).length;
    this.P = {
      core: make(P.core, N),
      hair: P.hair.map((g, h) => make(g, cnt((l) => l.hairStyle === h))),
      hood: make(P.hood, cnt((l) => l.outer === 1)), jacket: make(P.jacket, cnt((l) => l.outer === 2)),
      skirt: make(P.skirt, cnt((l) => l.skirt)), pack: make(P.pack, cnt((l) => l.bag && !l.sling)), sling: make(P.sling, cnt((l) => l.bag && l.sling)),
      armL: make(P.armL, N), armR: make(P.armR, N), thigh: make(P.thigh, N * 2), shin: make(P.shin, N * 2),
    };
    this.parts = [this.P.core, ...this.P.hair, this.P.hood, this.P.jacket, this.P.skirt, this.P.pack, this.P.sling, this.P.armL, this.P.armR, this.P.thigh, this.P.shin];
    if (!this.low) { // 발밑 그림자 (원판 하나를 인스턴스로)
      const cv = document.createElement('canvas'); cv.width = cv.height = 64;
      const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31);
      gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const sm = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), N);
      sm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      sm.frustumCulled = false; sm.count = 0; sm.renderOrder = 1;
      this.group.add(sm);
      this.shadow = { m: sm, e: sm.instanceMatrix.array, n: 0 };
    }
  }
  // 계절 따라 반소매, 반바지, 스타킹
  setSeason(season) {
    if (season === this.season) return;
    this.season = season;
    const a = this.tex.image.data;
    for (const p of this.all) {
      const pal = paletteOf(p.look, season);
      for (let s = 0; s < NSLOT; s++) { const o = (p.i * NSLOT + s) * 4; a[o] = pal[s].r; a[o + 1] = pal[s].g; a[o + 2] = pal[s].b; a[o + 3] = 1; }
    }
    this.tex.needsUpdate = true;
  }
  draw(p, cam, dt) {
    const dx = p.x - cam.x, dz = p.z - cam.z;
    if (dx * dx + dz * dz > this.maxD2) return false;
    this.sph.center.set(p.x, p.y + 0.9, p.z);
    if (!this.fr.intersectsSphere(this.sph)) return false;
    const J = JOINT, l = p.look;
    let thL = 0, thR = 0, knL = 0.03, knR = 0.03, arL = 0.02, arR = 0.02, bob = 0;
    p.tt += dt;
    if (p.mv > 0.15) {
      const run = p.mv > 2;
      p.ph += dt * (run ? 5 + p.mv * 1.3 : p.mv * 4.6);
      const A = run ? 0.8 : 0.42, B = run ? 1.3 : 0.65, sn = Math.sin(p.ph), cs = Math.cos(p.ph);
      thL = A * sn; thR = -A * sn;
      knL = 0.05 + B * Math.max(0, -cs); knR = 0.05 + B * Math.max(0, cs);
      arL = thR * (run ? 1 : 0.85) - (run ? 0.35 : 0); arR = thL * (run ? 1 : 0.85) - (run ? 0.35 : 0);
      bob = Math.abs(cs) * (run ? 0.06 : 0.03);
    } else if (p.pose === 1) { // 휴대폰 보기
      arR = -1.0; arL = -0.25;
    } else if (p.pose === 2) { // 이야기하며 손짓
      arR = -0.3 - 0.35 * Math.max(0, Math.sin(p.tt * 2.3)); arL = 0.03 * Math.sin(p.tt);
    } else {
      arL = 0.04 * Math.sin(p.tt * 0.9); arR = -0.04 * Math.sin(p.tt * 0.9);
    }
    const c = Math.cos(p.hd), s = Math.sin(p.hd), k = p.k, x = p.x, y = p.y, z = p.z, yb = y + bob, P = this.P;
    const put = (part, a, px, py, pz, yy) => { const i = part.n++; setM(part.e, i * 16, c, s, k, x, yy, z, a, px, py, pz); part.pal[i] = p.i; };
    put(P.core, 0, 0, 0, 0, yb);
    put(P.hair[l.hairStyle], 0, 0, 0, 0, yb);
    if (l.outer === 1) put(P.hood, 0, 0, 0, 0, yb); else if (l.outer === 2) put(P.jacket, 0, 0, 0, 0, yb);
    if (l.skirt) put(P.skirt, 0, 0, 0, 0, yb);
    if (l.bag) put(l.sling ? P.sling : P.pack, 0, 0, 0, 0, yb);
    put(P.armL, arL, -J.armX, J.armY, 0, yb);
    put(P.armR, arR, J.armX, J.armY, 0, yb);
    put(P.thigh, thL, -J.hipX, J.hipY, 0, y);
    put(P.thigh, thR, J.hipX, J.hipY, 0, y);
    put(P.shin, thL + knL, -J.hipX, J.hipY - J.thigh * Math.cos(thL), -J.thigh * Math.sin(thL), y);
    put(P.shin, thR + knR, J.hipX, J.hipY - J.thigh * Math.cos(thR), -J.thigh * Math.sin(thR), y);
    const S = this.shadow;
    if (S && dx * dx + dz * dz < 4900) {
      const o = S.n++ * 16, e = S.e;
      e[o] = k; e[o + 5] = 1; e[o + 10] = k; e[o + 12] = x; e[o + 13] = y + 0.04; e[o + 14] = z; e[o + 15] = 1;
    }
    return true;
  }
  idle() {
    const L = this.leaders;
    for (let k = 0; k < L.length; k++) {
      const n = L[(this.cursor + k) % L.length];
      if (!n.on) { this.cursor = (this.cursor + k + 1) % L.length; return n; }
    }
    return null;
  }
  // clock: { hour, wd(0=월), t(게임 분) }
  update(dt, camera, clock) {
    this.weights(clock.hour, clock.wd);
    this.target = Math.round(this.max * crowdDensity(clock.hour, clock.wd));
    // 처음, 또는 시간을 크게 건너뛰면 새로 채운다
    if (this.lastT === null || Math.abs(clock.t - this.lastT) > 20) {
      for (const n of this.leaders) this.retire(n);
      for (let g = 0; this.active < this.target && g < this.leaders.length; g++) { const n = this.idle(); if (!n) break; this.spawn(n, true); }
    }
    this.lastT = clock.t;
    // 모자라면 건물과 정문에서 나오고, 넘치면 화면 밖 사람부터 들어간다
    if (this.active < this.target) {
      this.acc += dt * Math.max(2, (this.target - this.active) * 0.7);
      while (this.acc >= 1 && this.active < this.target) { const n = this.idle(); if (!n) break; this.spawn(n, false); this.acc -= 1; }
    } else this.acc = 0;
    if (this.active > this.target + 3) {
      this.racc += dt * (this.active - this.target) * 0.4;
      for (let g = 0; this.racc >= 1 && g < 40; g++) {
        const n = this.leaders[Math.floor(this.r() * this.leaders.length)];
        if (n.on && !n.vis) { this.retire(n); this.racc -= 1; }
      }
    } else this.racc = 0;
    for (const n of this.leaders) if (n.on) this.step(n, dt);
    // 그리기
    camera.updateMatrixWorld();
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert());
    this.fr.setFromProjectionMatrix(this.pm);
    for (const part of this.parts) part.n = 0;
    if (this.shadow) this.shadow.n = 0;
    const cam = camera.position;
    let drawn = 0;
    for (const n of this.leaders) {
      if (!n.on) { for (const f of n.fol) f.on = false; continue; }
      n.vis = this.draw(n, cam, dt);
      drawn += n.vis;
      for (const f of n.fol) { this.follow(f, dt); drawn += this.draw(f, cam, dt); }
    }
    this.drawn = drawn;
    for (const part of this.parts) {
      part.m.count = part.n;
      const im = part.m.instanceMatrix;
      im.clearUpdateRanges(); im.addUpdateRange(0, part.n * 16); im.needsUpdate = true;
      part.attr.clearUpdateRanges(); part.attr.addUpdateRange(0, part.n); part.attr.needsUpdate = true;
    }
    if (this.shadow) {
      const S = this.shadow, im = S.m.instanceMatrix;
      S.m.count = S.n; im.clearUpdateRanges(); im.addUpdateRange(0, S.n * 16); im.needsUpdate = true;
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
      ch.root.position.set(x, world.groundAt(x, z), z);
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
