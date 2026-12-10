// 학과 교수님: 평일 낮(9~18시)에 학과 건물(professors_data.js, 학과 누리집 기준) 둘레를 걷는다.
// 학과마다 하루 두 분(내 학과는 세 분)이 나오고 날마다 바뀐다. 가까운 건물의 교수님만 그린다 (최대 MAX 명).
// 말을 걸면 이름·학과·연구 분야·연구실을 보여 주고, 인사하면 s.profs 에 적는다 (내 학과 교수님을 몇 분 알게 됐는지).
// 생김새는 이름으로 정한 무작위 모양이다 (실제 모습과 무관).
import * as THREE from 'three';
import { makeCharacter, animateWalk } from './player.js';
import { PROF_DEPTS } from './professors_data.js';
import { pointInPoly } from './world.js';
import { adviseOpen, runAdvise } from './story_advise.js';
import { portrait } from './portrait.js';

const SHOW_R = 140;   // 건물이 이 거리 안이면 그 학과 교수님을 그린다
const WALK = 1.05;    // 걷는 속도 (m/s)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
// 교수님 차림: 셔츠·니트에 재킷이나 코트, 짙은 바지 (학업설계상담 연구실 장면 story_advise.js 도 쓴다)
export function lookOf(name) {
  const r = rng(hash(name));
  return {
    skin: pick(r, ['#f1cfb4', '#e8c3a2', '#dcb08e', '#f3d6bf']),
    hair: pick(r, ['#141210', '#1d1a19', '#2e2420', '#3a2a20', '#6e6a66', '#8d8a86', '#a9a6a2']),
    hairStyle: pick(r, [0, 0, 0, 5, 5, 3, 1, 2]),
    shirt: pick(r, ['#1f2a44', '#2b2f36', '#3b4250', '#5a4a3a', '#6b6f78', '#7a2e3a', '#c9b48f', '#d9d2c3']),
    inner: pick(r, ['#f2f2f0', '#d9d9d9', '#8fb8de', '#f2f2f0']),
    pants: pick(r, ['#1f1f22', '#2d3a5c', '#3b3530', '#5a5f66']),
    shoe: pick(r, ['#1b1b1b', '#3b2a20', '#1b1b1b']),
    outer: r() < 0.75 ? 2 : 0, tee: false, skirt: false,
    bag: r() < 0.5 ? pick(r, ['#20262e', '#3b2a20', '#5a3a28']) : null, sling: true,
  };
}

export class Professors {
  constructor(game, world, scene, addLabel, { low = false, shadows = false } = {}) {
    this.g = game; this.world = world; this.addLabel = addLabel; this.shadows = shadows;
    this.max = low ? 12 : 24;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.depts = Object.entries(PROF_DEPTS).map(([dept, D]) => ({ dept, b: D.b, P: game.placeById[D.b], list: D.list.map(([name, field, room, title]) => ({ name, field, room, title, dept })) }))
      .filter((D) => D.P);
    this.cast = new Map(); // 이름|학과 → npc (한 번 만든 사람은 숨겼다 다시 쓴다)
    this.active = [];
    this.tick = 0;
  }
  // 오늘 나오는 분: 학과 명단을 날마다 n 명씩 돌아가며
  today(D, day, n) {
    const L = D.list;
    if (L.length <= n) return L;
    const s = (day * n) % L.length;
    return Array.from({ length: n }, (_, k) => L[(s + k) % L.length]);
  }
  npc(p, D) {
    const key = `${p.name}|${p.dept}`;
    let n = this.cast.get(key);
    if (n) return n;
    const ch = makeCharacter({ ...lookOf(p.name), shadows: this.shadows });
    ch.root.visible = false;
    this.group.add(ch.root);
    n = { ...p, key, D, ch, x: 0, z: 0, h: 0, tx: 0, tz: 0, wait: 0, sp: 0, on: false, r: rng(hash(key)) };
    n.label = this.addLabel(`${p.name} 교수`, 'npc', () => (n.on ? [n.x, this.world.groundAt(n.x, n.z) + 2.25, n.z] : [1e9, 0, 1e9]), 30);
    this.cast.set(key, n);
    return n;
  }
  // 교수님마다 건물 둘레의 자기 자리 하나: 건물 테두리 위 아무 점에서 바깥으로 2~5m.
  // 한 건물을 여러 학과가 같이 쓰면(21세기관 8개 학과) 건물 대표 지점 한 곳에 열 분 넘게 몰려서, 둘레에 흩어 놓는다
  homeOf(n) {
    const P = n.D.P, W = this.world, edges = [];
    let L = 0;
    for (const pts of P.polys) for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > 0.5) { edges.push([a, b, l, pts]); L += l; }
    }
    for (let t = 0; t < 30 && L; t++) {
      let u = n.r() * L, k = 0;
      while (k < edges.length - 1 && u > edges[k][2]) u -= edges[k++][2];
      const [a, b, l, pts] = edges[k], f = Math.min(1, u / l), d = 2 + n.r() * 3;
      const x0 = a[0] + (b[0] - a[0]) * f, z0 = a[1] + (b[1] - a[1]) * f;
      let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      if (pointInPoly(x0 + nx * 0.5, z0 + nz * 0.5, pts)) { nx = -nx; nz = -nz; } // 바깥쪽으로
      const x = x0 + nx * d, z = z0 + nz * d;
      if (!W.isBlocked(x, z, 0.6) && W.terrain.inBounds(x, z, 10)) return [x, z];
    }
    return this.g.offsetSpot(P, 2 + n.r() * 8, 16, n.r() * Math.PI * 2);
  }
  // 걸어갈 다음 자리: 자기 자리 6m 안
  spotNear(n) {
    n.home ||= this.homeOf(n);
    for (let t = 0; t < 8; t++) {
      const a = n.r() * Math.PI * 2, d = n.r() * 6, x = n.home[0] + Math.cos(a) * d, z = n.home[1] + Math.sin(a) * d;
      if (!this.world.isBlocked(x, z, 0.4)) return [x, z];
    }
    return n.home;
  }
  // 1초마다: 오늘·지금 나올 분을 고르고 가까운 순으로 MAX 명
  choose() {
    const g = this.g, p = g.player.pos, mine = g.deptName();
    const on = g.weekday < 5 && g.hour >= 9 && g.hour < 18;
    const want = [];
    if (on) for (const D of this.depts) {
      const d = Math.hypot(D.P.spot[0] - p.x, D.P.spot[1] - p.z);
      if (d > SHOW_R) continue;
      for (const q of this.today(D, g.day, D.dept === mine ? 3 : 2)) want.push([d, q, D]);
    }
    want.sort((a, b) => a[0] - b[0]);
    const next = new Set();
    for (const [, q, D] of want.slice(0, this.max)) {
      const n = this.npc(q, D);
      if (!n.on) { // 건물 둘레 아무 데서나 나타난다
        [n.x, n.z] = this.spotNear(n); [n.tx, n.tz] = this.spotNear(n);
        n.wait = n.r() * 4; n.on = true; n.ch.root.visible = true;
      }
      next.add(n);
    }
    for (const n of this.active) if (!next.has(n)) { n.on = false; n.ch.root.visible = false; }
    this.active = [...next];
  }
  update(dt) {
    if (!this.g.s) return;
    this.tick -= dt;
    if (this.tick <= 0) { this.tick = 1; this.choose(); }
    const W = this.world, p = this.g.player.pos, paused = this.g.modalOpen || this.g.cineOpen;
    for (const n of this.active) {
      const near = Math.hypot(p.x - n.x, p.z - n.z) < 2.6;
      let want = 0;
      if (near || paused) n.wait = Math.max(n.wait, 1.5);
      if (n.wait > 0) {
        n.wait -= dt;
        if (near) { const a = Math.atan2(p.x - n.x, p.z - n.z); n.h += Math.atan2(Math.sin(a - n.h), Math.cos(a - n.h)) * Math.min(1, dt * 4); }
      } else {
        const dx = n.tx - n.x, dz = n.tz - n.z, d = Math.hypot(dx, dz);
        if (d < 0.5) { n.wait = 2 + n.r() * 7; [n.tx, n.tz] = this.spotNear(n); }
        else {
          want = WALK;
          const a = Math.atan2(dx, dz);
          n.h += Math.atan2(Math.sin(a - n.h), Math.cos(a - n.h)) * Math.min(1, dt * 5);
        }
      }
      n.sp += (want - n.sp) * Math.min(1, dt * 4);
      if (n.sp > 0.02) {
        const nx = n.x + Math.sin(n.h) * n.sp * dt, nz = n.z + Math.cos(n.h) * n.sp * dt;
        const hit = W.isBlocked(nx, nz, 0.3);
        if (hit && !hit.water) { n.wait = 0.5 + n.r(); [n.tx, n.tz] = this.spotNear(n); n.sp = 0; } else { n.x = nx; n.z = nz; }
      }
      const r = n.ch.root;
      r.position.set(n.x, W.groundAt(n.x, n.z), n.z);
      r.rotation.y = n.h;
      animateWalk(n.ch, n.sp, dt);
    }
  }
  // 말 걸 수 있는 가장 가까운 분
  nearest(x, z, max) {
    let best = null, bd = max;
    for (const n of this.active) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } }
    return best ? { n: best, d: bd } : null;
  }
  talk(n) {
    const g = this.g, s = g.s, mine = n.dept === g.deptName();
    const met = (s.profs ||= {});
    const known = !!met[n.key];
    n.wait = Math.max(n.wait, 8);
    const D = this.depts.find((d) => d.dept === n.dept);
    const count = () => D.list.filter((q) => met[`${q.name}|${q.dept}`]).length;
    const rows = [
      `<b>${esc(n.dept)} 교수${n.title && n.title !== '교수' ? ` (${esc(n.title)})` : ''}</b>${mine ? ' · <span class="good">우리 학과</span>' : ''}`,
      n.field ? `<span class="muted">연구 분야</span> ${esc(n.field)}` : '',
      n.room ? `<span class="muted">연구실</span> ${esc(n.room)}` : '',
      mine ? `<span class="muted">우리 학과 교수님</span> ${count()} / ${D.list.length}분 알아요` : '',
    ].filter(Boolean);
    // 프로필 사진 (사용자 2026-12-10 "교수님들도 F 했을 때 프로필 사진이 보이면 좋을 듯"): 행인 카드(game.js passerMenu)처럼 게임 속 모습을 찍어 왼쪽에
    let face = '';
    try { face = g.renderer ? portrait(g.renderer, lookOf(n.name), `prof:${n.key}`) : ''; } catch (e) { console.warn('portrait', e); }
    const card = `<div class="pcard">${face ? `<img src="${face}" alt="${esc(n.name)} 교수">` : ''}<div class="pcard-info">${rows.map((r) => `<p>${r}</p>`).join('')}</div></div>`;
    g.modal(`${n.name} 교수`, `${card}<p class="muted small">학과 누리집 교수소개 기준 · 생김새는 게임에서 정한 모습이에요</p>`, [
      { label: known ? '인사하기' : '인사하고 이름 기억하기', sub: known ? '' : '경험치 +5', cls: 'primary', onClick: () => {
        if (!known) { met[n.key] = g.day; g.gainXP(5); }
        g.toast(`${n.name} 교수님: "반가워요. 궁금한 게 있으면 ${n.room ? '연구실로' : '언제든'} 찾아와요."`);
        if (!known && mine) g.toast(`🎓 우리 학과 교수님 ${count()} / ${D.list.length}분을 알게 됐어요`, 'good');
        g.emit('prof', { dept: n.dept, name: n.name, mine });
      } },
      // 학업설계상담 (사용자 2026-12-09 피드백 아이디어): 1학년 학기마다 한 번, 우리 학과 교수님 연구실에서 (story_advise.js)
      ...(adviseOpen(g, n, this) ? [{ label: '📋 학업설계상담 받기', sub: `1학년 ${g.term + 1}학기 · 졸업 계획 상담`, type: 'advise', onClick: () => runAdvise(g, n) }] : []),
    ]);
  }
}
