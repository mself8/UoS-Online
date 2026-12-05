// 축구, 족구, 농구 하는 학생들 (사용자 2026-12-04: "축구장에서 축구하는 아이들, 족구하는 아이들도 넣어줘. 농구장에서 농구하는 아이들도 넣어주고").
// 대운동장 인조잔디에서 7 대 7 축구(골키퍼 포함), 서쪽 족구장에서 4 대 4 족구, 농구장마다 3 대 3 / 2 대 2 반코트 농구.
// 사람은 tennis.js 처럼 한 명씩 (makeCharacter). 낮(7시~21시)에, 카메라가 가까울 때만 움직인다. 공은 간단한 규칙으로 오간다:
//   축구: 공 가진 사람이 상대 골대 쪽으로 몰고 가다 같은 편에게 차 주거나 골대가 가까우면 슛. 같은 편은 공을 따라 자리를 옮기고,
//         상대 편에서 공에 가장 가까운 사람이 달려든다. 골이 들어가면 넣은 편이 팔을 들고, 진 편이 가운데서 다시 시작.
//   족구: 공이 네트를 넘어오면 땅에 한 번 튄 뒤 받는 사람이 띄우고, 네트 앞 사람이 뛰어올라 넘겨 찬다. 몇 번 오가면 네트에 걸리거나 놓치고 서브부터.
//   농구: 공 가진 사람이 드리블하다 패스하거나 슛. 들어가거나 수비가 리바운드를 잡으면 공격과 수비가 바뀐다.
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { randomLook } from './figure.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const NEAR = 260; // 이 거리 안의 경기장만 움직이고 그린다
const ACT = { kick: 0.45, pop: 0.4, spike: 0.6, shoot: 0.7, pass: 0.35, throw: 0.6, catch: 0.5, cheer: 1.8 };

// ------------------------------------------------------------ 사람과 몸짓
function athlete(group, r, o = {}) {
  const look = { ...randomLook(r), bag: null, outer: 0, tee: true, shorts: true, skirt: false, season: 'summer', ...o };
  const ch = makeCharacter(look);
  group.add(ch.root);
  return { ch, u: 0, v: 0, tu: 0, tv: 0, sp: 0, fu: 1, fv: 0, ph: r() * 6, act: null, actT: 0, yaw: 0, look: null, drib: 0 };
}
function act(p, kind) { p.act = kind; p.actT = 0; }
// 목표(tu, tv)로 speed m/s 까지. 움직인 방향을 앞(fu, fv)으로
function step(p, dt, speed) {
  const du = p.tu - p.u, dv = p.tv - p.v, d = Math.hypot(du, dv), s = Math.min(d, speed * dt);
  if (d > 1e-3) { p.u += du / d * s; p.v += dv / d * s; if (s > 0.02 * dt) { p.fu = du / d; p.fv = dv / d; } }
  p.sp = lerp(p.sp, dt > 0 ? s / dt : 0, Math.min(1, dt * 8));
}
// 몸짓: 달리기 (속도에 따라), 서서 기다리기, 동작 (차기, 띄우기, 뛰어 차기, 슛, 패스, 던지기, 받기, 기뻐하기)
function pose(p, dt, f, world, extra = {}) {
  const ch = p.ch, run = p.sp;
  p.ph += dt * (run > 0.3 ? 4 + run * 1.5 : 1.5);
  const sn = Math.sin(p.ph), cs = Math.cos(p.ph);
  const A = run > 0.3 ? Math.min(0.85, 0.25 + run * 0.11) : 0, B = A * 1.6;
  let lL = A * sn, lR = -A * sn, kL = 0.05 + B * Math.max(0, -cs), kR = 0.05 + B * Math.max(0, cs);
  let aL = -A * sn * 0.9 - (run > 2.5 ? 0.3 : 0), aR = A * sn * 0.9 - (run > 2.5 ? 0.3 : 0), zL = -0.08, zR = 0.08;
  let lift = run > 0.3 ? Math.abs(cs) * 0.05 : 0;
  if (run <= 0.3) { lL = lR = -0.16; kL = kR = 0.32; lift = -0.035; aL = aR = -0.18; }
  if (extra.ready) { lL = lR = -0.35; kL = kR = 0.7; lift = -0.12; zL = -0.55; zR = 0.55; aL = aR = -0.5; } // 골키퍼 자세
  if (extra.drib) { aR = -0.55 + 0.3 * Math.sin(p.drib); zR = 0.25; }
  if (p.act) {
    p.actT += dt;
    const k = p.actT / ACT[p.act];
    if (k >= 1) p.act = null;
    else if (p.act === 'kick') { // 오른발을 뒤로 당겼다가 앞으로
      if (k < 0.4) { lR = lerp(0, 0.75, ease(k / 0.4)); kR = 0.95; } else { const t = ease((k - 0.4) / 0.6); lR = lerp(0.75, -1.2, t); kR = lerp(0.95, 0.1, t); }
      lL = -0.1; kL = 0.25; aL = -0.7; zL = -0.6; aR = 0.3; zR = 0.4; lift = -0.03;
    } else if (p.act === 'pop') { // 발 안쪽으로 살짝 띄우기
      const t = Math.sin(Math.PI * k); lR = -0.9 * t; kR = 0.2 + 0.7 * t; aL = -0.4; zL = -0.6; zR = 0.6;
    } else if (p.act === 'spike') { // 뛰어올라 높이 차기 (족구 공격)
      const t = Math.sin(Math.PI * k); lift = 0.55 * t; lR = -2.0 * t; kR = 0.15; lL = 0.35 * t; kL = 0.6 * t; aL = -0.6; zL = -1.0 * t; zR = 1.0 * t; aR = 0.2;
    } else if (p.act === 'shoot') { // 뛰어오르며 두 팔을 머리 위로
      const t = Math.sin(Math.PI * k); lift = 0.42 * t; aL = aR = lerp(-1.6, -2.9, Math.min(1, k * 2)); lL = lR = -0.25 * t; kL = kR = 0.5 * (1 - t);
    } else if (p.act === 'pass') { // 가슴 패스
      aL = aR = lerp(-1.0, -1.5, Math.sin(Math.PI * k)); zL = -0.2; zR = 0.2;
    } else if (p.act === 'throw') { // 머리 위에서 던지기 (드로인, 골키퍼)
      aL = aR = k < 0.5 ? lerp(-1.5, -3.0, ease(k / 0.5)) : lerp(-3.0, -1.2, ease((k - 0.5) / 0.5));
    } else if (p.act === 'catch') { // 팔을 앞으로 뻗어 받기
      aL = aR = -1.45; zL = -0.1; zR = 0.1; lL = lR = -0.3; kL = kR = 0.6; lift = -0.1;
    } else if (p.act === 'cheer') { // 두 팔을 들고 콩콩
      aL = aR = -2.8; zL = -0.35; zR = 0.35; lift = Math.abs(Math.sin(k * Math.PI * 4)) * 0.18;
    }
  }
  // 얼굴: 움직이면 가는 쪽, 서 있으면 look(공) 쪽
  let du = p.fu, dv = p.fv;
  if (run <= 0.6 && p.look) { const a = p.look[0] - p.u, b = p.look[1] - p.v; if (Math.hypot(a, b) > 0.3) { du = a; dv = b; } }
  const want = Math.atan2(f.ux * du + f.vx * dv, f.uz * du + f.vz * dv);
  p.yaw += angDiff(want, p.yaw) * Math.min(1, dt * 9);
  const x = f.cx + f.ux * p.u + f.vx * p.v, z = f.cz + f.uz * p.u + f.vz * p.v;
  ch.root.position.set(x, world.groundAt(x, z) + lift, z);
  ch.root.rotation.y = p.yaw;
  ch.legL.rotation.set(lL, 0, -0.04); ch.legR.rotation.set(lR, 0, 0.04);
  ch.kneeL.rotation.x = kL; ch.kneeR.rotation.x = kR;
  ch.armL.rotation.set(aL, 0, zL); ch.armR.rotation.set(aR, 0, zR);
}
// 공의 포물선 비행: a, b = [u, v, h], hgt = 가운데에서 더 오르는 높이, T 초
const flight = (a, b, hgt, T, then) => ({ a, b, hgt, T: Math.max(0.15, T), t: 0, then });
function flyAt(F) {
  const t = Math.min(1, F.t / F.T);
  return [lerp(F.a[0], F.b[0], t), lerp(F.a[1], F.b[1], t), lerp(F.a[2], F.b[2], t) + 4 * F.hgt * t * (1 - t)];
}

// ------------------------------------------------------------ 축구
class Soccer {
  constructor(f, group, r) {
    this.f = f; this.r = r;
    const KIT = [{ shirt: '#f2f2ee', pants: '#1f2a44', keeper: '#2f9e5a' }, { shirt: '#f2c14e', pants: '#1f1f22', keeper: '#3a3d44' }];
    const FORM = [[-0.6, -0.35], [-0.6, 0.35], [-0.2, -0.55], [-0.2, 0], [-0.2, 0.55], [0.25, 0]];
    this.players = [];
    for (const t of [0, 1]) {
      const d = t ? -1 : 1, K = KIT[t];
      const kp = athlete(group, r, { shirt: K.keeper, pants: '#1f1f22' });
      Object.assign(kp, { team: t, d, keeper: true, hu: -d * (f.hu - 1.2), hv: 0 });
      this.players.push(kp);
      for (const [a, b] of FORM) {
        const p = athlete(group, r, { shirt: K.shirt, pants: K.pants });
        Object.assign(p, { team: t, d, keeper: false, hu: d * a * f.hu, hv: b * f.hv * d });
        this.players.push(p);
      }
    }
    for (const p of this.players) { p.u = p.tu = p.hu * 0.8; p.v = p.tv = p.hv; }
    this.B = { u: 0, v: 0, h: 0.11, vu: 0, vv: 0, vh: 0, owner: null, kicker: null, cool: 0, hold: 0, holdMax: 2 };
    this.restart = { team: 0, keeper: false }; // 공을 먼저 만질 수 있는 편 (시작, 드로인, 골킥)
    this.pause = 0; this.after = null;
  }
  kick(p, tu, tv, speed, loft, to = null) {
    const B = this.B, du = tu - B.u, dv = tv - B.v, d = Math.hypot(du, dv) || 1;
    B.owner = null; B.vu = du / d * speed; B.vv = dv / d * speed; B.vh = loft; B.kicker = p; B.cool = 0.35;
    B.to = to; B.steal = this.r() < 0.22; // 빠르게 지나가는 공을 상대가 끊는 건 가끔만
    p.fu = du / d; p.fv = dv / d;
    act(p, p.keeper && loft > 3 && this.r() < 0.5 ? 'throw' : B.throwIn ? 'throw' : 'kick');
    B.throwIn = false;
  }
  decide(p) { // 공 가진 사람: 슛, 패스
    const B = this.B, f = this.f, r = this.r, goalU = p.d * f.hu;
    const toGoal = Math.hypot(goalU - B.u, B.v);
    if (!p.keeper && toGoal < 24 && r() < 0.7) { this.kick(p, goalU + p.d, (r() * 2 - 1) * 3.4, 17 + r() * 5, 1 + r() * (toGoal > 14 ? 4.5 : 2.5)); return; }
    const mates = this.players.filter((q) => q.team === p.team && q !== p && !q.keeper);
    let best = null, bs = -1e9;
    const opps = this.players.filter((q) => q.team !== p.team);
    for (const q of mates) {
      const d = Math.hypot(q.u - B.u, q.v - B.v);
      let sc = (q.u - B.u) * p.d * 0.6 - Math.abs(d - 14) * 0.5 + r() * 8;
      for (const o of opps) { // 길목에 상대가 있으면 피한다
        const t = clamp(((o.u - B.u) * (q.u - B.u) + (o.v - B.v) * (q.v - B.v)) / (d * d || 1), 0, 1);
        if (Math.hypot(B.u + (q.u - B.u) * t - o.u, B.v + (q.v - B.v) * t - o.v) < 2.2) sc -= 12;
      }
      if (sc > bs) { bs = sc; best = q; }
    }
    if (!best) return;
    const lu = best.u + (best.tu - best.u) * 0.4, lv = best.v + (best.tv - best.v) * 0.4, d = Math.hypot(lu - B.u, lv - B.v);
    this.kick(p, lu, lv, clamp(d * 0.75 + 5, 8, 17), d > 22 || p.keeper ? 4 + r() * 2.5 : r() < 0.2 ? 2 : 0.4, best);
  }
  update(dt, world) {
    const f = this.f, B = this.B, r = this.r, P = this.players;
    if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0 && this.after) { const a = this.after; this.after = null; a(); } }
    B.cool -= dt;
    // 공
    if (B.owner) {
      const p = B.owner;
      B.u = p.u + p.fu * 0.55; B.v = p.v + p.fv * 0.55; B.h = 0.11; B.vu = B.vv = B.vh = 0;
      if (p.keeper && B.hold < 1.0) B.h = 1.0; // 골키퍼는 손에 든다
      B.hold += dt;
      const opp = P.some((q) => q.team !== p.team && Math.hypot(q.u - p.u, q.v - p.v) < 1.5);
      if (this.pause <= 0 && (B.hold > B.holdMax || (opp && B.hold > 1.0 && !p.keeper))) this.decide(p);
    } else {
      B.u += B.vu * dt; B.v += B.vv * dt; B.h += B.vh * dt; B.vh -= 9.8 * dt;
      if (B.h <= 0.11) { B.h = 0.11; B.vh = B.vh < -1.5 ? -B.vh * 0.5 : 0; }
      const fr = Math.exp(-(B.h <= 0.12 ? 0.9 : 0.1) * dt); B.vu *= fr; B.vv *= fr;
    }
    // 줄 밖
    if (!B.owner && this.pause <= 0) {
      if (Math.abs(B.u) > f.hu + 0.3) {
        const end = Math.sign(B.u), goal = Math.abs(B.v) < 3.66 && B.h < 2.44;
        const scorer = goal ? (end > 0 ? 0 : 1) : null, defend = end > 0 ? 1 : 0;
        if (goal) for (const p of P) if (p.team === scorer && !p.keeper) act(p, 'cheer');
        B.vu = B.vv = 0; B.vh = 0;
        this.pause = goal ? 3 : 1.2;
        this.after = () => {
          if (goal) { B.u = 0; B.v = 0; this.restart = { team: defend, keeper: false }; }
          else { B.u = end * (f.hu - 5); B.v = 0; this.restart = { team: defend, keeper: true }; }
          B.h = 0.11; B.vu = B.vv = B.vh = 0;
        };
      } else if (Math.abs(B.v) > f.hv + 0.4) {
        const side = Math.sign(B.v), team = B.kicker ? 1 - B.kicker.team : 0;
        B.vu = B.vv = B.vh = 0; this.pause = 0.8;
        this.after = () => { B.v = side * (f.hv - 0.3); B.h = 0.11; B.throwIn = true; this.restart = { team, keeper: false }; };
      }
    }
    // 공 잡기
    if (!B.owner && this.pause <= 0) {
      let got = null, gd = 1e9;
      for (const p of P) {
        if (p === B.kicker && B.cool > 0) continue;
        if (B.kicker && p.team !== B.kicker.team && !p.keeper && !B.steal && Math.hypot(B.vu, B.vv) > 5) continue; // 빠른 공은 대개 지나간다
        if (this.restart && (p.team !== this.restart.team || (p.keeper && !this.restart.keeper))) continue;
        const d = Math.hypot(p.u - B.u, p.v - B.v);
        const own = Math.abs(B.u - p.hu) < 14 && Math.abs(B.v) < 9;
        const reach = p.keeper && own ? 1.3 : 0.8, hi = p.keeper && own ? 2.5 : 1.0;
        if (d < reach && B.h < hi && d < gd) { got = p; gd = d; }
      }
      if (got) {
        B.owner = got; B.hold = 0; B.holdMax = got.keeper ? 1.2 + r() : this.restart ? 0.7 : 0.8 + r() * 2.6;
        if (got.keeper && !this.restart) act(got, 'catch');
        this.restart = null;
      }
    }
    // 자리 잡기
    const own = B.owner ? B.owner.team : -1, fut = [B.u + B.vu * 0.35, B.v + B.vv * 0.35];
    const chaser = [0, 1].map((t) => {
      if (own === t) return null;
      if (this.restart && this.restart.team !== t) return null;
      let best = null, bd = 1e9;
      for (const p of P) if (p.team === t && (!p.keeper || (this.restart && this.restart.keeper))) { const d = Math.hypot(p.u - fut[0], p.v - fut[1]); if (d < bd) { bd = d; best = p; } }
      return best;
    });
    for (const p of P) {
      let speed = 3.2;
      if (B.owner === p) { // 몰고 가기
        p.tu = p.keeper ? p.u : clamp(p.u + p.d * 3, -f.hu + 1, f.hu - 1); p.tv = p.keeper ? p.v : clamp(p.v * 0.96 + Math.sin(p.ph * 0.13) * 1.5, -f.hv + 2, f.hv - 2); speed = 4.4;
      } else if (chaser[p.team] === p) { p.tu = fut[0]; p.tv = fut[1]; speed = this.restart ? 3.5 : 5.8; }
      else if (p.keeper) { p.tu = p.hu; p.tv = clamp(B.v * 0.25, -3, 3); speed = 3; }
      else {
        const att = own === p.team ? p.d * 0.14 * f.hu : own >= 0 ? -p.d * 0.06 * f.hu : 0;
        p.tu = clamp(p.hu + B.u * 0.55 + att, -f.hu + 2, f.hu - 2); p.tv = clamp(p.hv + B.v * 0.35, -f.hv + 1.5, f.hv - 1.5);
        if (Math.hypot(p.tu - p.u, p.tv - p.v) < 1.2) { p.tu = p.u; p.tv = p.v; }
      }
      p.look = [B.u, B.v];
      step(p, dt, speed);
      pose(p, dt, f, world, { ready: p.keeper && B.owner !== p && Math.abs(B.u - p.hu) < 30 });
    }
    const x = f.cx + f.ux * B.u + f.vx * B.v, z = f.cz + f.uz * B.u + f.vz * B.v;
    this.ball.position.set(x, world.groundAt(x, z) + B.h, z);
    if (!B.owner) this.ball.rotation.x += (Math.hypot(B.vu, B.vv) / 0.11) * dt;
  }
}

// ------------------------------------------------------------ 족구
class Jokgu {
  constructor(f, group, r) {
    this.f = f; this.r = r;
    const HOME = [[5.6, -1.6], [5.6, 1.6], [2.4, -1.3], [2.4, 1.3]];
    this.players = [];
    for (const side of [-1, 1]) for (const [a, b] of HOME) {
      const p = athlete(group, r, {});
      Object.assign(p, { side, hu: side * a, hv: b, front: a < 4 });
      p.u = p.tu = p.hu; p.v = p.tv = p.hv;
      this.players.push(p);
    }
    this.F = null; this.wait = 1.5; this.serveSide = -1; this.n = 0; this.ballPos = [0, 0, 0.11];
  }
  team(side) { return this.players.filter((p) => p.side === side); }
  nearest(side, u, v, not) { let b = null, bd = 1e9; for (const p of this.team(side)) { if (p === not) continue; const d = Math.hypot(p.u - u, p.v - v); if (d < bd) { bd = d; b = p; } } return b; }
  // 네트 너머로: 받을 편 side 쪽 땅에 떨어진다
  over(p, from, side, fast) {
    const r = this.r, f = this.f;
    this.n++;
    for (const q of this.team(-side)) q.go = null; // 넘긴 편은 제자리로
    const miss = this.n > 2 && r() < 0.12 + this.n * 0.025;
    if (miss) { // 네트에 걸린다
      const v = clamp(from[1] + (r() - 0.5) * 2, -3, 3);
      this.F = flight(from, [-side * 0.15, v, 0.8], 0.5, 0.45, () => { this.F = flight([-side * 0.15, v, 0.8], [-side * 0.5, v, 0.11], 0.05, 0.35, () => this.point(side)); });
      return;
    }
    const tu = side * (1.5 + r() * 5.5), tv = (r() * 2 - 1) * 2.9, d = Math.hypot(tu - from[0], tv - from[1]);
    const recv = this.nearest(side, tu, tv);
    recv.go = [tu + side * 0.6, tv];
    this.F = flight(from, [tu, tv, 0.11], fast ? 0.9 + r() * 0.5 : 2.0 + r() * 1.2, d / (fast ? 13 : 8.5), () => this.bounce(recv, side, [tu, tv]));
  }
  bounce(recv, side, at) { // 한 번 튀고 받는 사람이 띄운다
    const r = this.r;
    if (r() < 0.08) { this.F = flight([...at, 0.11], [at[0] + side * 2.5, at[1] + (r() - 0.5) * 3, 0.11], 0.4, 0.7, () => this.point(-side)); return; }
    const to = [recv.u - side * 0.4, recv.v, 0.55];
    this.F = flight([...at, 0.11], to, 0.45, 0.5, () => {
      act(recv, 'pop');
      const att = this.team(side).filter((q) => q.front && q !== recv).sort((a, b) => Math.abs(a.v - to[1]) - Math.abs(b.v - to[1]))[0] || this.nearest(side, side * 1.6, 0, recv);
      const au = side * (1.3 + r() * 0.8), av = clamp(att.v + (r() - 0.5), -2.5, 2.5);
      att.go = [au + side * 0.5, av];
      this.F = flight(to, [au, av, 1.25], 1.4 + r() * 0.6, 0.95, () => { act(att, 'spike'); this.over(att, [au, av, 1.25], -side, true); });
    });
  }
  point(winSide) { this.F = null; this.wait = 2.5; this.serveSide = winSide; this.n = 0; for (const p of this.players) p.go = null; }
  update(dt, world) {
    const f = this.f, r = this.r;
    if (this.F) {
      const F = this.F; F.t += dt;
      this.ballPos = flyAt(F);
      if (F.t >= F.T) { this.F = null; F.then && F.then(); }
    } else if ((this.wait -= dt) <= 0) { // 서브: 뒤쪽 사람이 끝줄 뒤에서 공을 떨어뜨려 찬다
      const s = this.serveSide, sv = this.team(s).filter((p) => !p.front)[0];
      sv.go = [s * 7.9, 0.8];
      if (Math.hypot(sv.u - s * 7.9, sv.v - 0.8) < 0.3) {
        this.wait = 1e9;
        this.F = flight([sv.u - s * 0.5, sv.v, 1.1], [sv.u - s * 0.5, sv.v, 0.4], 0, 0.35, () => { act(sv, 'kick'); this.over(sv, [sv.u - s * 0.5, sv.v, 0.4], -s, false); sv.go = null; });
      } else this.ballPos = [sv.u - s * 0.4, sv.v, 1.0];
    }
    const [bu, bv] = this.ballPos;
    for (const p of this.players) {
      if (p.go) { p.tu = p.go[0]; p.tv = p.go[1]; } else { p.tu = p.hu; p.tv = p.hv; }
      p.look = [bu, bv];
      step(p, dt, p.go ? 4.5 : 2.2);
      if (p.go && !this.F && this.wait > 1e8) p.go = null;
      pose(p, dt, f, world);
    }
    const x = f.cx + f.ux * bu + f.vx * bv, z = f.cz + f.uz * bu + f.vz * bv;
    this.ball.position.set(x, world.groundAt(x, z) + this.ballPos[2], z);
  }
}

// ------------------------------------------------------------ 농구 (반코트)
class Basket {
  constructor(f, group, r, n, s) {
    this.f = f; this.r = r; this.n = n; this.s = s; this.H = s * f.rim;
    this.players = [];
    for (const t of [0, 1]) for (let i = 0; i < n; i++) {
      const p = athlete(group, r, t ? { shirt: r() < 0.5 ? '#2b2f36' : '#1f2a44' } : { shirt: r() < 0.5 ? '#ececec' : '#e85d5d' });
      Object.assign(p, { team: t, i });
      this.players.push(p);
    }
    this.off = 0; this.state = 'reset'; this.F = null; this.owner = null; this.hold = 0; this.holdMax = 2;
    for (const p of this.players) { const [u, v] = this.spot(p.i, p.team ? 4 : 6.5); p.u = p.tu = u; p.v = p.tv = v; }
    this.owner = this.players[0]; this.ballPos = [0, 0, 1];
  }
  spot(i, d) { // 바구니에서 d m, 각도는 사람 수에 따라
    const ang = this.n === 3 ? [-55, 0, 55][i] : [-35, 35][i], a = ang * Math.PI / 180;
    return [this.H - this.s * d * Math.cos(a), d * Math.sin(a)];
  }
  rimY(world) { const f = this.f, x = f.cx + f.ux * this.H, z = f.cz + f.uz * this.H; return world.groundAt(x, z) + 3.05; }
  hand(p) { return [p.u + p.fu * 0.35 - p.fv * 0.3, p.v + p.fv * 0.35 + p.fu * 0.3]; }
  swap() { this.off = 1 - this.off; this.state = 'reset'; }
  update(dt, world) {
    const f = this.f, r = this.r, H = this.H, s = this.s, P = this.players, rimH = this.rimY(world) - world.groundAt(f.cx + f.ux * H, f.cz + f.uz * H);
    const offense = P.filter((p) => p.team === this.off), defense = P.filter((p) => p.team !== this.off);
    if (this.F) {
      const F = this.F; F.t += dt; this.ballPos = flyAt(F);
      if (F.t >= F.T) { this.F = null; F.then && F.then(); }
    } else if (this.owner) {
      const p = this.owner; p.drib += dt * 7.5;
      const [hu, hv] = this.hand(p);
      this.ballPos = [hu, hv, 0.15 + 0.85 * Math.abs(Math.sin(p.drib))];
      if (this.state === 'reset') { // 3점 선 밖까지 몰고 나간다
        if (Math.hypot(p.u - (H - s * 7.4), p.v) < 1) { this.state = 'play'; this.hold = 0; this.holdMax = 1.2 + r() * 2; }
      } else if ((this.hold += dt) > this.holdMax) {
        const dist = Math.hypot(p.u - H, p.v);
        if (r() < (dist < 3 ? 0.8 : 0.35)) { // 슛
          act(p, 'shoot'); this.owner = null;
          const from = [p.u + p.fu * 0.2, p.v + p.fv * 0.2, 2.3], make = r() < Math.max(0.25, 0.6 - dist * 0.04);
          this.F = flight(from, [H - s * 0.1, 0, rimH + 0.15], 1.0 + dist * 0.12, 0.85 + dist * 0.05, () => {
            if (make) this.F = flight([H, 0, rimH], [H - s * 0.3, 0.2, 0.12], 0, 0.45, () => { this.F = flight([H - s * 0.3, 0.2, 0.12], [H - s * 1.2, 0.4, 0.12], 0.4, 0.5, () => { this.owner = this.nearestTo(defense, H - s * 1.2, 0.4); this.swap(); }); });
            else {
              const tu = H - s * (1 + r() * 3.5), tv = (r() * 2 - 1) * 3.5;
              this.F = flight([H, 0, rimH + 0.1], [tu, tv, 1.6], 1.0, 0.75, () => {
                const all = [...offense, ...defense], g = this.nearestTo(all, tu, tv);
                this.owner = g; this.hold = 0; this.holdMax = 0.8 + r() * 1.5;
                if (g.team !== this.off) this.swap();
              });
            }
          });
        } else { // 패스
          const q = offense.filter((o) => o !== p)[Math.floor(r() * (offense.length - 1))];
          act(p, 'pass'); this.owner = null;
          const [qu, qv] = this.hand(q), [pu, pv] = this.hand(p);
          this.F = flight([pu, pv, 1.3], [qu, qv, 1.3], 0.2, Math.max(0.3, Math.hypot(qu - pu, qv - pv) / 9), () => { this.owner = q; this.hold = 0; this.holdMax = 0.8 + r() * 2.2; });
        }
      }
    }
    // 자리
    for (const p of P) {
      let speed = 3;
      if (p.team === this.off) {
        if (this.owner === p) {
          if (this.state === 'reset') { p.tu = H - s * 7.4; p.tv = 0; }
          else if (Math.hypot(p.tu - p.u, p.tv - p.v) < 0.4) { const [u, v] = this.spot(p.i, 2.5 + r() * 4.5); p.tu = u; p.tv = v; } // 드리블 돌파, 옆으로
          speed = 3.4;
        } else if (!this.F || this.state !== 'play') { const [u, v] = this.spot(p.i, this.state === 'reset' ? 7.5 : 6.2); if (Math.hypot(p.tu - u, p.tv - v) > 1.8 || r() < dt * 0.4) { p.tu = u + (r() - 0.5) * 2; p.tv = v + (r() - 0.5) * 2; } }
      } else { // 수비: 맡은 사람과 바구니 사이
        const m = offense[p.i % offense.length], dx = H - m.u, dz = -m.v, d = Math.hypot(dx, dz) || 1;
        p.tu = m.u + dx / d * 1.2; p.tv = m.v + dz / d * 1.2; speed = 3.6;
      }
      p.look = this.owner && this.owner !== p ? [this.owner.u, this.owner.v] : [H, 0];
      step(p, dt, speed);
      pose(p, dt, f, world, { drib: this.owner === p && !this.F, ready: p.team !== this.off && p.sp < 0.6 });
    }
    const [bu, bv, bh] = this.ballPos, x = f.cx + f.ux * bu + f.vx * bv, z = f.cz + f.uz * bu + f.vz * bv;
    this.ball.position.set(x, world.groundAt(x, z) + bh, z);
  }
  nearestTo(list, u, v) { let b = list[0], bd = 1e9; for (const p of list) { const d = Math.hypot(p.u - u, p.v - v); if (d < bd) { bd = d; b = p; } } return b; }
}

// ------------------------------------------------------------ 모두
export class Sports {
  // frames: world.sports (courts.js 농구, 족구 / stadium.js 축구) { type, cx, cz, ux, uz, vx, vz, hu, hv, campus }
  constructor(world, frames = [], o = {}) {
    this.world = world;
    this.group = new THREE.Group(); this.group.name = '운동하는 학생';
    this.statics = new THREE.Group(); this.statics.name = '족구 네트';
    const balls = {
      soccer: [new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.5 })],
      jokgu: [new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: '#f2e9c9', roughness: 0.55 })],
      basketball: [new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: '#d8692a', roughness: 0.7 })],
    };
    this.games = [];
    let nb = 0;
    frames.filter((f) => f.campus).forEach((f, i) => {
      const r = rng(5381 + i * 7919), g = new THREE.Group();
      let G = null;
      if (f.type === 'soccer') G = new Soccer(f, g, r);
      else if (f.type === 'jokgu') { G = new Jokgu(f, g, r); this.net(f); }
      else if (f.type === 'basketball') { G = new Basket(f, g, r, nb % 2 ? 2 : 3, nb % 2 ? -1 : 1); nb++; }
      if (!G) return;
      G.ball = new THREE.Mesh(...balls[f.type]); G.ball.castShadow = true;
      g.add(G.ball);
      G.g = g;
      this.group.add(g);
      this.games.push(G);
    });
  }
  // 족구 네트: 가운데 줄 위 높이 1.1m, 옆줄 밖 기둥
  net(f) {
    const W = this.world, mat = new THREE.MeshStandardMaterial({ color: '#2a2d30', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
    const post = new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.5, metalness: 0.4 }), band = new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.6 });
    const half = f.hv + 0.5, y0 = W.groundAt(f.cx, f.cz), yaw = Math.atan2(f.vx, f.vz);
    const g = new THREE.Group(); g.position.set(f.cx, y0, f.cz); g.rotation.y = yaw - Math.PI / 2;
    const n = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, 0.7), mat); n.position.y = 0.75; g.add(n);
    const b = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.05, 0.02), band); b.position.y = 1.1; g.add(b);
    for (const k of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.2, 8), post); p.position.set(k * half, 0.6, 0); p.castShadow = true; g.add(p); }
    this.statics.add(g);
  }
  // 행사 무대가 선 경기장은 쉰다 (events.js 대동제 무대)
  pauseNear(x, z, r, on) { for (const G of this.games) if (Math.hypot(G.f.cx - x, G.f.cz - z) < Math.max(G.f.hu, G.f.hv) + r) G.off = on; }
  update(dt, cam, hour) {
    const day = hour === undefined || (hour >= 7 && hour < 21);
    if (this.group.visible !== day) this.group.visible = day;
    if (!day) return;
    dt = Math.min(dt, 0.1);
    for (const G of this.games) {
      const near = !G.off && (!cam || Math.hypot(cam.x - G.f.cx, cam.z - G.f.cz) < NEAR + G.f.hu);
      if (G.g.visible !== near) G.g.visible = near;
      if (near) G.update(dt, this.world);
    }
  }
}
