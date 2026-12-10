// 캠퍼스를 오가는 사람들(population.js 의 가상 학생, 교수, 교직원), 고양이, 이름 있는 인물
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { makeCharacter } from './player.js';
import { rng, pointInPoly } from './world.js';
import { figureParts, paletteOf, paletteMaterial, NSLOT, JOINT } from './figure.js';
import { stayAt } from './population.js';
import { roadW } from './landscape.js';
import { crossesFence } from './fences.js';

const WALKWAY = new Set(['footway', 'pedestrian', 'service', 'steps', 'living_street']);
const CAR = new Set(['service', 'living_street']); // 차도: 사람은 가운데 대신 길가(인도 쪽)로 걷는다 (사용자 2026-12)
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const SEEN_R2 = 60 * 60, SEEN_KEEP = 8; // 60 m 안에서 본 사람은 8초 동안 지우지 않는다
const LATE = 12; // 출발하고 게임 시간으로 12분이 지나도 못 닿았으면, 안 보일 때 들어간 것으로 친다

// 인스턴스 행렬: 위치(x,y,z), 방향(c,s = cos,sin), 크기 k, X축 회전 a, 관절 위치(px,py,pz)
function setM(e, o, c, s, k, x, y, z, a, px, py, pz) {
  const ca = Math.cos(a), sa = Math.sin(a);
  e[o] = c * k; e[o + 1] = 0; e[o + 2] = -s * k; e[o + 3] = 0;
  e[o + 4] = s * sa * k; e[o + 5] = ca * k; e[o + 6] = c * sa * k; e[o + 7] = 0;
  e[o + 8] = s * ca * k; e[o + 9] = -sa * k; e[o + 10] = c * ca * k; e[o + 11] = 0;
  e[o + 12] = x + k * (c * px + s * pz); e[o + 13] = y + k * py; e[o + 14] = z + k * (-s * px + c * pz); e[o + 15] = 1;
}

// 캠퍼스 사람들. 사람마다 그날 일정(population.js)이 있고, 머무는 건물이 바뀔 때 그 건물 문에서 나와
// 다음 건물 문까지 길 그래프의 최단 경로로 걷는다. 건물 안에 있을 땐 보이지 않는다.
// 사람은 문에서 나타나고 문(또는 캠퍼스 가장자리)으로 들어갈 때만 사라진다. 화면 안이나 방금 본 사람은 지우지 않는다.
// 게임 시계(현실 1초 = 게임 1분)가 걷는 속도보다 훨씬 빨라서, 문이 안 보이는 곳에서 출발하는 사람은
// 경로 위 안 보이는 곳에서 걷기 시작하고, 늦어진 사람은 안 보일 때 건물에 든 것으로 친다.
export class Crowd {
  constructor(world, data, o = {}) {
    this.world = world;
    this.pop = o.population || null;
    this.low = !!o.low;
    this.cap = o.count ?? 300; // 동시에 걷는 사람 (일행 포함)
    this.maxD = o.low ? 150 : 230;
    this.maxD2 = this.maxD ** 2;
    this.group = new THREE.Group();
    this.r = rng(77);
    this.graph(data);
    this.outlines = new Map();
    for (const b of data.buildings) if (b.name && b.campus && b.pts) { if (!this.outlines.has(b.name)) this.outlines.set(b.name, []); this.outlines.get(b.name).push(b.pts); }
    this.makeDoors(o.gate);
    this.trees = new Map();
    this.warm = [...new Set(this.doors.map((d) => d.node))];
    this.all = []; this.leaders = [];
    const byId = new Map();
    for (const P of this.pop ? this.pop.people : []) byId.set(P.id, this.person(P));
    for (const n of this.all) {
      const L = n.P.lead === null || n.P.lead === undefined ? null : byId.get(n.P.lead);
      if (L && !L.lead && L.fol.length < 2) { n.lead = L; n.slot = L.fol.length; L.fol.push(n); } else this.leaders.push(n);
    }
    this.max = Math.max(1, this.all.length);
    this.buildMeshes();
    this.season = '';
    this.setSeason('blossom');
    this.active = 0; this.drawn = 0; this.now = 0;
    this.extT = null; this.vT = 0; this.base = { day: 0, wd: 0 };
    this.events = []; this.ev = 0; this.evDay = null; this.evTerm = null;
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sph = new THREE.Sphere(new THREE.Vector3(), 1.3);
    this.cam = new THREE.Vector3();
  }
  person(P) {
    const r = rng(1000 + P.id), staff = P.kind === 'prof' || P.kind === 'staff';
    const p = { i: this.all.length, P, look: P.look, lead: null, fol: [], slot: 0, on: false, jog: false,
      k: (P.gender === '남' ? 0.97 : 0.91) + r() * 0.08, speed: staff ? 0.95 + r() * 0.3 : 1.0 + r() * 0.5, side: 0.2 + r() * 1.1, sn: 0,
      x: 0, y: 0, z: 0, hd: 0, ph: r() * 6.28, mv: 0, t: 0, len: 1, u: -1, end: null, dest: null, tree: null,
      ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, mode: 'walk', prevMode: 'walk', timer: 0, pauseT: 0, pose: 0, face: 0, vis: false, tt: r() * 10,
      where: null, door: null, doorOf: undefined, stay: null, plan: null, tripT: 0, lost: false, seenAt: -1e9, gvis: false, talkT: 0, talkFace: 0, outDoor: null };
    p.outDoor = this.outDoorFor(P);
    this.all.push(p);
    return p;
  }

  // ------------------------------------------------ 길 그래프
  graph(data) {
    const W = this.world, X = [], Z = [], adj = [], key = new Map(), exits = [], CW = []; // CW: 차도 위 점이면 차도 반폭
    const solid = (x, z) => { const c = W.isBlocked(x, z, 0.3); return !!c && !c.prop; };
    const inC = (x, z) => pointInPoly(x, z, data.campus);
    const add = (x, z) => { X.push(x); Z.push(z); adj.push([]); CW.push(0); return X.length - 1; };
    const link = (a, b) => { if (a !== b && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); } };
    for (const rd of data.roads) {
      if (rd.area || !WALKWAY.has(rd.t) || rd.pts.length < 2) continue;
      let prev = -1, prevIn = null;
      const half = CAR.has(rd.t) ? (roadW(rd) || 4.6) / 2 : 0, mark = (i) => { if (half > CW[i]) CW[i] = half; };
      for (const [x, z] of rd.pts) {
        const inside = inC(x, z);
        let id = -1;
        if (inside && !solid(x, z)) {
          const k = `${Math.round(x * 4)},${Math.round(z * 4)}`;
          id = key.get(k) ?? -1;
          if (id < 0) { id = add(x, z); key.set(k, id); }
          mark(id);
        }
        if (id >= 0 && prev >= 0) { // 5 m마다 점을 끼운다 (높이를 따라가게)
          const x0 = X[prev], z0 = Z[prev], n = Math.ceil(Math.hypot(X[id] - x0, Z[id] - z0) / 5);
          let a = prev, ok = true;
          for (let s = 1; s < n && ok; s++) {
            const px = x0 + (X[id] - x0) * s / n, pz = z0 + (Z[id] - z0) * s / n;
            if (solid(px, pz)) ok = false; else { const m = add(px, pz); mark(m); link(a, m); a = m; }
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
        if (solid((X[i] + X[j]) / 2, (Z[i] + Z[j]) / 2) || crossesFence(X[i], Z[i], X[j], Z[j])) continue;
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
    Object.assign(this, { X, Z, Y, adj, comp, big, nodes, near, solid, exits, CW, laneOf: new Map() });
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
  // 문: 건물 출입구(이름별), 정문, 캠퍼스 경계의 길 끝
  makeDoors(gate) {
    const W = this.world, doors = [], byName = new Map();
    for (const e of W.entrances || []) {
      if (e.deck) continue; // 구름다리 2층 문 (entrances.js): 사람은 땅 높이 문으로만 드나든다
      const x = e.x + e.nx * 1.2, z = e.z + e.nz * 1.2;
      if (this.solid(x, z)) continue;
      const n = this.nodeNear(x, z, 30);
      if (n < 0) continue;
      const d = { kind: 'door', name: e.name, main: !!e.main, x, z, y: W.groundAt(x, z), node: n, nx: e.nx, nz: e.nz };
      doors.push(d);
      if (e.name) { if (!byName.has(e.name)) byName.set(e.name, []); byName.get(e.name).push(d); }
    }
    this.gateDoor = null;
    if (gate) {
      const n = this.nodeNear(gate[0], gate[1], 50);
      if (n >= 0) doors.push(this.gateDoor = { kind: 'gate', name: '정문', x: gate[0], z: gate[1], y: W.groundAt(gate[0], gate[1]), node: n, nx: 0, nz: 0 });
    }
    const ex = [];
    this.exitDoors = [];
    for (const n of this.exits) {
      if (!this.big(n) || ex.some((m) => Math.hypot(this.X[m] - this.X[n], this.Z[m] - this.Z[n]) < 30)) continue;
      if (gate && Math.hypot(this.X[n] - gate[0], this.Z[n] - gate[1]) < 40) continue;
      ex.push(n);
      const d = { kind: 'exit', name: '', x: this.X[n], z: this.Z[n], y: this.Y[n], node: n, nx: 0, nz: 0 };
      doors.push(d); this.exitDoors.push(d);
    }
    this.doors = doors; this.byName = byName;
  }
  // 캠퍼스 밖과 오가는 곳: 정문 또는 사람마다 정해 둔 다른 출입구
  outDoorFor(P) {
    const E = this.exitDoors;
    if ((P.entry === 'gate' || !E.length) && this.gateDoor) return this.gateDoor;
    return E.length ? E[(P.id * 2654435761 >>> 3) % E.length] : null;
  }
  // 건물 이름 → 문들. 출입구 자료에 없는 건물은 윤곽에서 가장 가까운 길 위 점을 문으로 삼는다
  doorsOf(name) {
    let L = this.byName.get(name);
    if (L) return L;
    L = [];
    let best = -1, bd = 40;
    for (const pts of this.outlines.get(name) || []) {
      for (let i = 0; i < pts.length; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], ex = x1 - x0, ez = z1 - z0, l2 = ex * ex + ez * ez || 1;
        for (const [d, j] of this.near((x0 + x1) / 2, (z0 + z1) / 2, bd + Math.sqrt(l2) / 2)) {
          if (!this.big(j)) continue;
          const t = Math.max(0, Math.min(1, ((this.X[j] - x0) * ex + (this.Z[j] - z0) * ez) / l2));
          const dd = Math.hypot(this.X[j] - x0 - ex * t, this.Z[j] - z0 - ez * t);
          if (dd < bd) { bd = dd; best = j; }
          if (d > bd + Math.sqrt(l2)) break;
        }
      }
    }
    if (best >= 0) L.push({ kind: 'door', name, main: true, x: this.X[best], z: this.Z[best], y: this.Y[best], node: best, nx: 0, nz: 0 });
    this.byName.set(name, L);
    return L;
  }
  // 사람마다 그 건물에서 늘 쓰는 문 (열에 일곱은 주 출입구)
  doorFor(n, b) {
    if (b === null || b === undefined) return n.outDoor;
    const L = this.doorsOf(b);
    if (!L.length) return null;
    const h = (Math.imul(n.P.id + 1, 2654435761) ^ (b.charCodeAt(0) * 40503 + b.length * 97)) >>> 0;
    const mains = L.filter((d) => d.main);
    if (mains.length && h % 10 < 7) return mains[(h >>> 4) % mains.length];
    return L[(h >>> 8) % L.length];
  }
  // 목적지 하나로 가는 최단 경로 나무 (모든 점에서 다음 점)
  tree(src) {
    let t = this.trees.get(src);
    if (t) return t;
    const { X, Z, adj } = this, N = X.length, dist = new Float64Array(N).fill(Infinity), next = new Int32Array(N).fill(-1); // Float32 면 반올림 때문에 아직 유효한 점을 낡은 것으로 보고 건너뛴다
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

  // ------------------------------------------------ 시계와 일정
  // 바깥 시계(게임, 지도 모드, 타이틀)를 따라가는 시계. 바깥 시계가 멈춰 있으면 혼자 1초에 1분씩 간다
  clockOf(vT) {
    const day = Math.floor(vT / 1440), off = day - this.base.day;
    return { day, wd: (((this.base.wd + off) % 7) + 7) % 7, m: vT - day * 1440 };
  }
  // 하루치 이동 목록: 머무는 건물이 바뀔 때마다 [그날 분, 사람, 일정 번호]
  ensureDay(day, wd, term) {
    if (this.evDay === day && this.evTerm === term) return;
    this.evDay = day; this.evTerm = term;
    this.pop.forTerm(term);
    const E = [];
    for (const n of this.leaders) {
      const pl = this.pop.plan(n.P, day, wd);
      n.plan = pl;
      for (let i = 1; i < pl.length; i++) if (pl[i].b !== pl[i - 1].b) E.push([pl[i].from, n, i]);
    }
    E.sort((a, b) => a[0] - b[0]);
    this.events = E; this.ev = 0;
  }
  inView(x, y, z) {
    const dx = x - this.cam.x, dz = z - this.cam.z;
    if (dx * dx + dz * dz > this.maxD2) return false;
    this.sph.center.set(x, y + 0.9, z);
    return this.fr.intersectsSphere(this.sph);
  }
  // 시각이 크게 바뀌면(처음, 잠, 시간 건너뛰기, 지도 시각) 지금 일정대로 다시 놓는다
  reset(term) {
    for (const n of this.leaders) this.retire(n);
    const c = this.clockOf(this.vT);
    this.evDay = null;
    this.ensureDay(c.day, c.wd, term);
    const E = this.events;
    let lo = 0, hi = E.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (E[mid][0] <= c.m) lo = mid + 1; else hi = mid; }
    this.ev = lo;
    const L = this.leaders, off = Math.floor(this.r() * L.length);
    for (let k = 0; k < L.length; k++) {
      const n = L[(k + off) % L.length], pl = n.plan, st = stayAt(pl, c.m), i = pl.indexOf(st);
      n.where = st.b; n.stay = st; n.door = this.doorFor(n, st.b); n.doorOf = st.b; n.lost = false;
      if (i > 0 && c.m - st.from < LATE && pl[i - 1].b !== st.b) { // 막 출발한 사람은 길 위에
        const from = this.doorFor(n, pl[i - 1].b);
        if (from && n.door && from !== n.door && this.startTrip(n, from, n.door, true)) n.tripT = this.vT - (c.m - st.from);
      } else if (st.what === 'hang' && n.door && this.r() < 0.7 && this.active + 1 + n.fol.length <= this.cap) { // 건물 앞에서 친구와
        const p = this.spot(n.door);
        if (!p) continue;
        n.dest = n.door; n.tree = this.tree(n.door.node);
        this.wake(n);
        n.bx = p.x; n.bz = p.z; n.by = p.y;
        this.go(n, p.x, p.z, p.y, -1, 'stand');
        n.x = p.x; n.z = p.z; n.y = p.y; n.t = 1;
        this.stand(n);
        n.timer *= this.r();
      }
    }
  }
  // 일정이 바뀌는 때: 건물 안에 있었으면 문에서 나오고, 걷던 중이면 새 목적지로
  fire(n, stay) {
    const prevB = n.where;
    n.where = stay.b; n.stay = stay;
    const to = this.doorFor(n, stay.b);
    if (n.on) {
      if (to) this.redirect(n, to); else n.lost = true;
      n.door = to; n.doorOf = stay.b;
      return;
    }
    const from = n.door && n.doorOf === prevB ? n.door : this.doorFor(n, prevB);
    n.door = to; n.doorOf = stay.b;
    if (from && to && from !== to) this.startTrip(n, from, to, false);
  }
  // 걷기 시작: 문이 보이면 문에서 나오고, 안 보이면 경로 위 안 보이는 곳 아무 데서나 (mid: 다시 놓을 때)
  startTrip(n, from, to, mid) {
    if (this.active + 1 + n.fol.length > this.cap) return false;
    if (this.comp[from.node] !== this.comp[to.node] || !this.big(from.node)) return false;
    const tr = this.tree(to.node);
    if (from.node !== to.node && tr.next[from.node] < 0) return false;
    const path = [from.node];
    for (let u = from.node, g = 0; u !== to.node && g < 4000; g++) { u = tr.next[u]; if (u < 0) return false; path.push(u); }
    let k = -1;
    if (path.length > 1 && (mid || !this.inView(from.x, from.y, from.z))) {
      const cand = [];
      for (let i = 0; i < path.length - 1; i++) { const u = path[i]; if (!this.inView(this.X[u], this.Y[u], this.Z[u])) cand.push(i); }
      if (cand.length) k = cand[Math.floor(this.r() * cand.length)];
      else if (mid) k = Math.floor(this.r() * (path.length - 1));
    }
    n.dest = to; n.tree = tr; n.tripT = this.vT; n.lost = false;
    this.wake(n);
    if (k < 0) { // 문에서 나온다
      const j = this.jitter(from);
      n.bx = j.x; n.bz = j.z; n.by = j.y;
      n.x = j.x; n.z = j.z; n.y = j.y; n.hd = Math.atan2(this.X[from.node] - j.x, this.Z[from.node] - j.z);
      this.go(n, this.X[from.node], this.Z[from.node], this.Y[from.node], from.node, null);
    } else {
      const u = path[k], v = path[k + 1];
      n.bx = this.X[u]; n.bz = this.Z[u]; n.by = this.Y[u];
      this.go(n, this.X[v], this.Z[v], this.Y[v], v, null);
      n.t = this.r() * 0.9;
      n.hd = Math.atan2(this.X[v] - this.X[u], this.Z[v] - this.Z[u]);
      n.x = n.ax + (n.bx - n.ax) * n.t; n.z = n.az + (n.bz - n.az) * n.t; n.y = n.ay + (n.by - n.ay) * n.t;
    }
    for (const f of n.fol) f.on = false; // 일행은 follow() 가 옆자리에 놓는다
    return true;
  }
  // 걷거나 서 있던 사람의 목적지를 바꾼다
  redirect(n, to) {
    const standing = n.mode === 'stand' || (n.mode === 'pause' && n.prevMode === 'stand');
    let u = n.u;
    if (standing || u < 0) { // 문 앞에 서 있었거나 문으로 들어가던 중: 그 문 앞 길로 돌아간다
      u = n.dest.node;
      if (this.comp[u] !== this.comp[to.node]) { n.lost = true; return; }
      if (n.mode === 'pause') n.prevMode = 'walk'; else n.mode = 'walk';
      this.go(n, this.X[u], this.Z[u], this.Y[u], u, null);
    } else if (this.comp[u] !== this.comp[to.node]) { n.lost = true; return; }
    n.dest = to; n.tree = this.tree(to.node); n.tripT = this.vT; n.lost = false;
  }

  // ------------------------------------------------ 움직임
  go(n, bx, bz, by, u, end) { // 지금 끝점에서 다음 점으로
    n.road = n.u >= 0 && u >= 0 && !end ? this.lane(n.u, u) : 0;
    n.ax = n.bx; n.az = n.bz; n.ay = n.by;
    n.bx = bx; n.bz = bz; n.by = by; n.u = u; n.end = end;
    n.len = Math.max(0.05, Math.hypot(bx - n.ax, bz - n.az)); n.t = 0;
  }
  // 차도 위 한 토막(a → b)을 걸을 때 옆으로 비킬 거리: 오른쪽 길가 (차도 반폭 + 1.1m), 그쪽이 막혔으면 왼쪽, 둘 다 막혔으면 가운데
  lane(a, b) {
    const h = Math.min(this.CW[a], this.CW[b]);
    if (!h) return 0;
    const k = a * 1048576 + b;
    let o = this.laneOf.get(k);
    if (o !== undefined) return o;
    const dx = this.X[b] - this.X[a], dz = this.Z[b] - this.Z[a], L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L;
    // 길가 울타리(fences.js, 소품이라 solid 가 안 본다) 너머 길가는 고르지 않는다: 흔들림·몸까지 h + 2m 안에 울타리가 있으면 (울타리 뒤로 걷다 끝에서 뚫고 나오지 않게)
    const free = (sg) => [0.15, 0.5, 0.85].every((t) => {
      const x = this.X[a] + dx * t, z = this.Z[a] + dz * t;
      return !this.solid(x + rx * sg * (h + 1.1), z + rz * sg * (h + 1.1)) && !crossesFence(x, z, x + rx * sg * (h + 2), z + rz * sg * (h + 2));
    });
    o = free(1) ? h + 1.1 : free(-1) ? -(h + 1.1) : 0;
    this.laneOf.set(k, o);
    return o;
  }
  wake(n) {
    n.on = true; n.mode = 'walk'; n.sn = n.side; n.pauseT = 0;
    this.active += 1 + n.fol.length;
  }
  retire(n) {
    if (!n.on) return;
    n.on = false; n.vis = false; n.mode = 'walk';
    this.active -= 1 + n.fol.length;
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
      return this.retire(n); // 건물로 들어감 (또는 캠퍼스 밖으로)
    }
    const u = n.u;
    if (u === n.dest.node) return this.arrive(n);
    const v = n.tree.next[u];
    if (v < 0) { n.lost = true; n.mode = 'stand'; n.timer = 1e9; n.pose = 1; n.face = n.hd; n.mv = 0; return; } // 길을 잃으면 서서 휴대폰을 본다 (안 보일 때 사라진다)
    this.go(n, this.X[v], this.Z[v], this.Y[v], v, null);
  }
  // 문 앞에 닿으면 들어간다. 친구와 수다 떠는 일정이면 문 앞에 둘러선다
  arrive(n) {
    const d = n.dest;
    if (d.kind === 'door' && n.stay && n.stay.what === 'hang') {
      const p = this.spot(d);
      if (p) return this.go(n, p.x, p.z, p.y, -1, 'stand');
    }
    const j = this.jitter(d);
    this.go(n, j.x, j.z, j.y, -1, 'in');
  }
  stand(n) {
    n.mode = 'stand';
    const left = n.stay ? n.stay.to - this.clockOf(this.vT).m : 20;
    n.timer = Math.max(8, Math.min(90, left));
    n.pose = n.fol.length ? 2 : this.r() < 0.45 ? 1 : 0;
    n.face = this.r() * Math.PI * 2;
  }
  step(n, dt) {
    if (n.mode === 'pause') { // 말 거는 사람 쪽을 보고 멈춰 있다
      n.mv = 0;
      n.hd += angDiff(n.face, n.hd) * Math.min(1, dt * 5);
      if ((n.pauseT -= dt) > 0) return;
      n.mode = n.prevMode || 'walk';
      if (n.mode !== 'walk') return;
    }
    if (n.mode === 'stand') {
      n.mv = 0;
      n.hd += angDiff(n.face, n.hd) * Math.min(1, dt * 4);
      if ((n.timer -= dt) > 0) return;
      n.mode = 'walk'; // 다 기다렸으면 건물로 들어간다
      const j = this.jitter(n.dest);
      this.go(n, j.x, j.z, j.y, -1, 'in');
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
    const lane = n.end ? 0 : (n.road ? n.road + Math.sign(n.road) * (n.side - 0.7) * 0.4 : n.side) + 0.35 * Math.sin(n.tt * 0.23 + n.i); // 오른쪽으로 (차도에선 길가), 조금씩 흔들리며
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
    const standing = L.mode === 'stand' || (L.mode === 'pause' && L.prevMode === 'stand');
    if (standing) {
      const cx = L.x + Math.sin(L.face) * 0.6, cz = L.z + Math.cos(L.face) * 0.6;
      const a = L.face + Math.PI + (f.slot ? -2.1 : 2.1);
      tx = cx + Math.sin(a) * 0.6; tz = cz + Math.cos(a) * 0.6;
      want = Math.atan2(cx - tx, cz - tz);
    } else {
      const c = Math.cos(L.hd), s = Math.sin(L.hd), lx = f.slot ? 0.05 : -0.68, lz = f.slot ? -0.85 : -0.05;
      tx = L.x - c * lx + s * lz; tz = L.z + s * lx + c * lz;
      want = L.hd;
    }
    if (f.talkT > 0) { f.talkT -= dt; want = f.talkFace; }
    if (!f.on) { f.x = tx; f.z = tz; f.hd = want; }
    const ox = f.x, oz = f.z, j = standing ? 2.5 : 6;
    f.x += (tx - f.x) * Math.min(1, dt * j); f.z += (tz - f.z) * Math.min(1, dt * j);
    const moved = Math.hypot(f.x - ox, f.z - oz) / Math.max(dt, 1e-3);
    f.mv = standing ? (moved > 0.25 ? moved : 0) : L.mv;
    f.hd += angDiff(f.mv > 0.2 && standing ? Math.atan2(tx - ox, tz - oz) : want, f.hd) * Math.min(1, dt * 5);
    f.y = L.y; f.on = true;
    f.pose = 2; f.speed = L.speed;
  }
  // 말 걸기: 가장 가까이 보이는 사람
  nearest(x, z, R) {
    let best = null, bd = R;
    const test = (n) => { if (!n.vis) return; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } };
    for (const L of this.leaders) { if (!L.on) continue; test(L); for (const f of L.fol) test(f); }
    return best ? { n: best, d: bd } : null;
  }
  // 말 거는 동안 일행째 멈추고, 말 건 사람은 이쪽을 본다
  pause(n, px, pz, sec = 10) {
    const L = n.lead || n;
    if (!L.on) return;
    if (L.mode !== 'pause') { L.prevMode = L.mode; L.mode = 'pause'; }
    L.pauseT = Math.max(L.pauseT, sec);
    const face = Math.atan2(px - n.x, pz - n.z);
    if (n === L) L.face = face; else { n.talkT = sec; n.talkFace = face; }
  }
  // 사람이 지금 걷는 중인가 (소개 글에)
  walking(n) { const L = n.lead || n; return L.on && (L.mode === 'walk' || (L.mode === 'pause' && L.prevMode === 'walk')); }
  // 그 사람 일정의 날짜, 요일, 분
  clockNow() { return this.clockOf(this.vT); }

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
      return { m, e: m.instanceMatrix.array, pal: pal.array, attr: pal, n: 0, cap };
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
    const dx = p.x - cam.x, dz = p.z - cam.z, d2 = dx * dx + dz * dz;
    if (d2 > this.maxD2) return false;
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
    // 멀어지면 갑자기 사라지지 않게 마지막 15% 거리에서 작아지며 사라진다
    const fade = Math.min(1, (this.maxD - Math.sqrt(d2)) / (0.15 * this.maxD));
    const c = Math.cos(p.hd), s = Math.sin(p.hd), k = p.k * fade, x = p.x, y = p.y, z = p.z, yb = y + bob * fade, P = this.P;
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
    if (S && d2 < 4900) {
      const o = S.n++ * 16, e = S.e;
      e[o] = k; e[o + 5] = 1; e[o + 10] = k; e[o + 12] = x; e[o + 13] = y + 0.04; e[o + 14] = z; e[o + 15] = 1;
    }
    return true;
  }
  // clock: { hour, wd(0=월), t(게임 분, 지도·타이틀은 -1e6), term }
  update(dt, camera, clock) {
    if (!this.pop) return;
    this.now += dt;
    camera.updateMatrixWorld();
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert());
    this.fr.setFromProjectionMatrix(this.pm);
    this.cam.copy(camera.position);
    // 시계
    const day = clock.t > -1e5 ? Math.floor(clock.t / 1440) : 0, T = day * 1440 + clock.hour * 60, term = clock.term ?? 0;
    if (this.extT === null || Math.abs(T - this.extT) > 20) { this.base = { day, wd: clock.wd }; this.vT = T; this.reset(term); }
    else if (T !== this.extT) { this.base = { day, wd: clock.wd }; this.vT = T; }
    else { this.vT += dt; if (this.vT - T > 120) { this.vT = T; this.reset(term); } }
    this.extT = T;
    // 경로 나무는 미리 조금씩
    for (let g = 0; g < 2 && this.warm.length; g++) this.tree(this.warm.pop());
    // 그 사이 일정이 바뀐 사람들 (한 번에 너무 많으면 다음 프레임으로)
    const c = this.clockOf(this.vT);
    if (this.evDay !== c.day || this.evTerm !== term) this.ensureDay(c.day, c.wd, term);
    const E = this.events;
    for (let g = 0; this.ev < E.length && E[this.ev][0] <= c.m && g < 300; g++) { const [, n, i] = E[this.ev++]; this.fire(n, n.plan[i]); }
    // 늦었거나 길을 잃은 사람은 안 보이고 한동안 본 적도 없을 때만 건물에 든 것으로
    for (const n of this.leaders) {
      if (!n.on || n.gvis || this.now - n.seenAt < SEEN_KEEP) continue;
      if (n.lost || (n.mode === 'walk' && this.vT - n.tripT > LATE)) this.retire(n);
    }
    for (const n of this.leaders) if (n.on) this.step(n, dt);
    // 그리기
    for (const part of this.parts) part.n = 0;
    if (this.shadow) this.shadow.n = 0;
    const cam = this.cam;
    let drawn = 0;
    for (const n of this.leaders) {
      if (!n.on) { n.gvis = false; for (const f of n.fol) { f.on = false; f.vis = false; } continue; }
      n.vis = this.draw(n, cam, dt);
      let seen = n.vis && (n.x - cam.x) ** 2 + (n.z - cam.z) ** 2 < SEEN_R2, gvis = n.vis;
      drawn += n.vis;
      for (const f of n.fol) {
        this.follow(f, dt);
        f.vis = this.draw(f, cam, dt);
        drawn += f.vis;
        if (f.vis) { gvis = true; seen ||= (f.x - cam.x) ** 2 + (f.z - cam.z) ** 2 < SEEN_R2; }
      }
      n.gvis = gvis;
      if (seen) n.seenAt = this.now;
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
function makeCat(fur, patch, tail) { // tail: 꼬리 색 (없으면 patch, 인문이)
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
    col(new THREE.CylinderGeometry(0.025, 0.02, 0.32, 5).rotateX(-0.9).translate(0, 0.38, -0.3), tail || patch || fur),
  ];
  for (const [x, z] of [[-0.07, 0.14], [0.07, 0.14], [-0.07, -0.14], [0.07, -0.14]]) parts.push(col(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 5).translate(x, 0.08, z), fur));
  const m = new THREE.Mesh(mergeGeometries(parts), mat);
  m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}

// 두 발로 선 거인 고양이 (건공이 변신, Cats.giant): 키 약 2.5m. 팔·다리는 어깨·엉덩이를 축으로 흔든다. 얼굴은 +z
function makeGiantCat(fur, patch) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const col = (geo, c) => {
    const cc = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return geo;
  };
  const pc = patch || fur;
  const body = [
    col(new THREE.CapsuleGeometry(0.36, 0.72, 6, 14).translate(0, 1.22, 0), fur), // 몸통
    col(new THREE.SphereGeometry(0.3, 12, 10).scale(0.85, 1.15, 0.5).translate(0, 1.12, 0.2), pc), // 배
    col(new THREE.SphereGeometry(0.34, 14, 12).translate(0, 2.16, 0.04), fur), // 머리
    col(new THREE.SphereGeometry(0.13, 10, 8).scale(1.2, 0.8, 0.9).translate(0, 2.06, 0.3), pc), // 주둥이
    col(new THREE.ConeGeometry(0.11, 0.22, 4).translate(-0.18, 2.46, 0.02), fur), col(new THREE.ConeGeometry(0.11, 0.22, 4).translate(0.18, 2.46, 0.02), fur), // 귀
    col(new THREE.SphereGeometry(0.042, 8, 6).translate(-0.12, 2.21, 0.31), '#1a1a1a'), col(new THREE.SphereGeometry(0.042, 8, 6).translate(0.12, 2.21, 0.31), '#1a1a1a'), // 눈
    col(new THREE.SphereGeometry(0.03, 6, 5).translate(0, 2.1, 0.41), '#e58a8a'), // 코
    col(new THREE.CylinderGeometry(0.05, 0.04, 1.0, 6).rotateX(-0.5).translate(0, 0.9, -0.5), pc), // 꼬리 (위로 휘어)
  ];
  const root = new THREE.Group(), trunk = new THREE.Mesh(mergeGeometries(body), mat);
  trunk.castShadow = true; root.add(trunk);
  const limb = (r, len, x, y, c) => {
    const pv = new THREE.Group(); pv.position.set(x, y, 0);
    const m = new THREE.Mesh(mergeGeometries([col(new THREE.CylinderGeometry(r, r * 0.9, len, 7).translate(0, -len / 2, 0), c), col(new THREE.SphereGeometry(r * 1.25, 8, 6).scale(1, 0.7, 1.4).translate(0, -len, r * 0.4), pc)]), mat);
    m.castShadow = true; pv.add(m); root.add(pv);
    return pv;
  };
  const armL = limb(0.075, 0.6, -0.36, 1.72, fur), armR = limb(0.075, 0.6, 0.36, 1.72, fur);
  const legL = limb(0.1, 0.5, -0.17, 0.55, fur), legR = limb(0.1, 0.5, 0.17, 0.55, fur);
  armL.rotation.z = -0.25; armR.rotation.z = 0.25;
  return { root, trunk, armL, armR, legL, legR, mat };
}

export class Cats {
  constructor(world, defs, spots) {
    this.world = world;
    this.group = new THREE.Group();
    this.list = defs.map((d, i) => {
      const home = spots[d.home] || [0, 0];
      const obj = makeCat(d.fur, d.patch, d.tail);
      if (d.scale) obj.scale.setScalar(d.scale);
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
  // 건공이 거인 변신 (아이디어 2026-12-08 "건공이 3번 쓰다듬으면 갑자기 사람 크기보다 커지고 사람처럼 이족보행 (개그 요소)"):
  //   쑥 커져 두 발로 서서 내 둘레를 약 25초 걸어 다니다가, 펑 하고 원래 고양이로 돌아온다
  giant(c) {
    if (c.giant) return;
    const G = makeGiantCat(c.fur, c.patch);
    G.root.position.set(c.x, this.world.terrain.heightAt(c.x, c.z), c.z);
    G.root.rotation.y = c.heading; G.root.scale.setScalar(0.15);
    this.group.add(G.root);
    c.obj.visible = false;
    c.giant = { G, t: 0, dur: 25, x: c.x, z: c.z, tx: c.x, tz: c.z, wait: 1.2, h: c.heading, walk: 0 };
  }
  giantTick(c, dt, focus) {
    const S = c.giant, G = S.G, W = this.world;
    S.t += dt;
    if (S.t > S.dur + 0.6) { // 끝: 원래 고양이로
      this.group.remove(G.root); G.root.traverse((m) => m.geometry?.dispose?.()); G.mat.dispose();
      c.x = S.x; c.z = S.z; c.heading = S.h; c.obj.visible = true; c.giant = null; c.wait = 3; c.tx = c.x; c.tz = c.z;
      c.onBack?.();
      return;
    }
    // 크기: 0.9초 동안 튀어 오르듯 커지고, 끝 0.6초에 쪼그라든다
    const u = Math.min(1, S.t / 0.9), back = Math.max(0, (S.t - S.dur) / 0.6);
    const k = back > 0 ? Math.max(0.12, 1 - back) : 0.15 + 0.85 * (1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2));
    G.root.scale.setScalar(k);
    let moving = false;
    if (S.t > 1 && back === 0) {
      if (S.wait > 0) S.wait -= dt;
      else {
        const dx = S.tx - S.x, dz = S.tz - S.z, L = Math.hypot(dx, dz);
        if (L < 0.3) { // 다음 걸음: 내 둘레 3~7m 안 빈 곳
          S.wait = 0.3 + Math.random() * 1.2;
          for (let i = 0; i < 12; i++) {
            const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 4, x = focus.x + Math.cos(a) * r, z = focus.z + Math.sin(a) * r;
            if (!W.isBlocked(x, z, 0.8)) { S.tx = x; S.tz = z; break; }
          }
        } else {
          const sp = Math.min(L, 1.6 * dt);
          S.x += (dx / L) * sp; S.z += (dz / L) * sp; moving = true;
          const want = Math.atan2(dx, dz);
          S.h += Math.atan2(Math.sin(want - S.h), Math.cos(want - S.h)) * Math.min(1, dt * 5);
        }
      }
      if (!moving && Math.hypot(focus.x - S.x, focus.z - S.z) < 9) { // 서 있을 땐 나를 본다
        const want = Math.atan2(focus.x - S.x, focus.z - S.z);
        S.h += Math.atan2(Math.sin(want - S.h), Math.cos(want - S.h)) * Math.min(1, dt * 3);
      }
    }
    S.walk = moving ? S.walk + dt * 7 : S.walk * Math.max(0, 1 - dt * 6);
    const sw = Math.sin(S.walk), amp = moving ? 0.55 : 0;
    G.legL.rotation.x = sw * amp; G.legR.rotation.x = -sw * amp;
    G.armL.rotation.x = -sw * amp * 0.8; G.armR.rotation.x = sw * amp * 0.8;
    if (!moving && back === 0 && S.t > 1) G.armR.rotation.x = -2.4 + Math.sin(S.t * 6) * 0.35; // 서 있으면 손 흔들기
    G.trunk.position.y = moving ? Math.abs(Math.cos(S.walk)) * 0.07 : 0;
    G.root.rotation.z = moving ? Math.sin(S.walk) * 0.06 : 0;
    G.root.position.set(S.x, W.terrain.heightAt(S.x, S.z), S.z);
    G.root.rotation.y = S.h;
    c.x = S.x; c.z = S.z; // F 안내가 거인을 따라가게
  }
  update(dt, focus) {
    for (const c of this.list) {
      if (c.giant) { this.giantTick(c, dt, focus); continue; }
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
      const d = p.fixed ? 1e9 : Math.hypot(p.x - focus.x, p.z - focus.z); // fixed: 연출 중 정한 방향 그대로 (사진 찍기 등)
      const want = d < 6 ? Math.atan2(focus.x - p.x, focus.z - p.z) : p.base;
      const r = p.ch.root;
      r.rotation.y += Math.atan2(Math.sin(want - r.rotation.y), Math.cos(want - r.rotation.y)) * Math.min(1, dt * 3);
      p.ch.armR.rotation.x = d < 6 ? -0.4 + Math.sin(p.t * 4) * 0.25 : Math.sin(p.t) * 0.05;
      p.ch.body.position.y = Math.sin(p.t * 1.6) * 0.012;
    }
  }
}
