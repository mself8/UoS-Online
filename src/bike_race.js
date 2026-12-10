// 따릉이 경주 (사용자 2026-12-10 아이디어.md "자전거 경주" 넣어줘): 정보기술관 따릉이 정류장에서 동기와 박물관 앞 정류장까지 (약 300m).
//   두 정류장은 지도 자료(campus.json pois)에 있는 실제 따릉이 대여소. 길은 게임 길 자료(OSM 길)에서 계단을 뺀 길찾기(route.js Router)로 찾는다
//   (미디어관 북쪽 → 대강당·자연과학관 사이 → 21세기관 남쪽 → 건설공학관 별관·자작마루 사이 → 박물관 앞).
//   그 길 위 50m 마다 선 고리를 차례로 지나간다 (금색 = 다음 고리, 바닥에 파란 길). 동기(가장 친한 동기, court_games.js courtMates)는 같은 길을 정해진 빠르기로 달린다.
//   셋 세고 출발, 마지막 고리(박물관 앞 정류장)를 지나면 결과 한 줄과 경험치. 동기가 들어오고 1분 안에 못 오면 끝. 위 가운데 칸에 포기 단추 (후문던전과 같은 칸)
//   서브 퀘스트 '따릉이 경주'(content.js)는 정류장 앞 원에 들어서면 바로 시작한다 (game.js sideArrive → 'bikerace' 단추)
import * as THREE from 'three';
import { Router, RouteLine, ROUTE_FILL, COST } from './route.js';
import { makeCharacter, animateWalk, RIDE_LIFT } from './player.js';
import { makeBike } from './figure.js';
import { CAST } from './story_freshman.js';
import { courtMates } from './court_games.js';
import { sfx } from './sfx.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const iga = (w) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가');
const clock = (t) => { const d = Math.round(t * 10), m = Math.floor(d / 600); return `${m}:${((d % 600) / 10).toFixed(1).padStart(4, '0')}`; };
const talk = async (st, lines) => { $('st-sub').classList.remove('hidden'); for (const [who, text] of lines) await st.say(who, text); $('st-sub').classList.add('hidden'); };
// 출발·도착 정류장 (campus.json 이름), 안 타고 왔으면 빌리는 1시간권 (game.js bikeMenu 와 같은 값)
export const RACE = { from: '서울시립대 정보기술관', to: '시립대학교 박물관 앞', fare: 1000 };
// 고리 간격(m), 고리를 지났다고 치는 거리(m), 동기 빠르기(m/s: 내 따릉이 14.3 보다 조금 빠르고 Shift 20.8 보다 느리다 = Shift 로 달려야 이긴다, player.js SPEED),
// 동기가 들어온 뒤 기다리는 초, 동기가 길 오른쪽으로 비켜 달리는 거리(m)
const GAP = 50, PASS = 3.5, MATE_SPEED = 15, LATE = 60, SIDE = 0.9;
let R = null, router = null;
export const raceOn = () => !!R;

// 길 점들을 거리로 짚는다: pos(d) = 출발에서 d m 간 자리, dir(d) = 가는 쪽 (3m 앞을 봐서 꺾이는 곳에서 휙 돌지 않게)
function track(pts) {
  const P = [pts[0]];
  for (const q of pts) if (Math.hypot(q[0] - P.at(-1)[0], q[1] - P.at(-1)[1]) > 0.3) P.push(q);
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = cum.at(-1);
  const pos = (d) => {
    d = Math.min(L, Math.max(0, d));
    let i = 1;
    while (i < P.length - 1 && cum[i] < d) i++;
    const a = P[i - 1], b = P[i], t = (d - cum[i - 1]) / (cum[i] - cum[i - 1]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const dir = (d) => { const u = Math.min(d, L - 3), [x0, z0] = pos(u), [x1, z1] = pos(u + 3); return Math.atan2(x1 - x0, z1 - z0); };
  return { P, L, pos, dir };
}
// 고리: 50m 마다 (끝 25m 안은 건너뛰고) + 도착 정류장. 길 쪽을 보고 서서 지나갈 수 있게, 아래 끝이 땅 위 10cm
function buildRings(g, T) {
  const ds = [];
  for (let d = GAP; d < T.L - GAP / 2; d += GAP) ds.push(d);
  ds.push(T.L);
  const geo = new THREE.TorusGeometry(2.2, 0.13, 8, 40);
  const mats = [new THREE.MeshBasicMaterial({ color: '#ffc83d' }), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 })];
  const cps = ds.map((d) => {
    const [x, z] = T.pos(d), m = new THREE.Mesh(geo, mats[1]);
    m.position.set(x, g.world.groundAt(x, z) + 2.3, z); m.rotation.y = T.dir(d);
    return { x, z, d, m };
  });
  return { cps, mats };
}
// 다음 고리만 금색, 지난 고리는 숨긴다
const mark = () => R.K.cps.forEach((c, i) => { c.m.visible = i >= R.next; c.m.material = R.K.mats[i === R.next ? 0 : 1]; });
// 동기: 지금 간 거리(R.ud) 자리, 길 오른쪽. 내 따릉이와 같게 몸을 안장 높이만큼 올린다 (player.js)
function put(g, dt, speed) {
  const [x, z] = R.T.pos(R.ud), h = R.T.dir(R.ud), px = x - Math.cos(h) * SIDE, pz = z + Math.sin(h) * SIDE, root = R.M.ch.root;
  root.position.set(px, g.world.groundAt(px, pz) + RIDE_LIFT, pz); root.rotation.y = h;
  animateWalk(R.M.ch, speed, dt, true);
}
// 둘을 앞에서 본다 (앞이 막혔으면 뒤에서)
function twoShot(g, cx, cz, h) {
  const k = [1, -1].find((s) => !g.world.isBlocked(cx + Math.sin(h) * 6.5 * s, cz + Math.cos(h) * 6.5 * s, 0.3)) || 1;
  const ex = cx + Math.sin(h) * 6.5 * k, ez = cz + Math.cos(h) * 6.5 * k, y = g.world.groundAt(cx, cz);
  g.cine.frame(V(ex, Math.max(y, g.world.groundAt(ex, ez)) + 2.2, ez), V(cx, y + 1.2, cz));
}
// 고리·동기·바닥 길·위 칸을 치운다. 따릉이 도형·사람 재질은 여럿이 같이 쓴다 (player.js setLook 과 같게 도형만 버린다)
function clear(g) {
  R.on = false; R.hud?.remove();
  g.scene.remove(R.grp); g.scene.remove(R.line.mesh);
  R.M.ch.root.remove(R.M.bike);
  R.grp.traverse((o) => o.geometry?.dispose?.());
  R.K.mats.forEach((m) => m.dispose());
  R.line.mesh.geometry.dispose(); R.line.mat.dispose(); R.line.tex.dispose();
  R = null;
}

// 장소 단추 (game.js 'bikerace'): 출발 장면 → 3·2·1 → 경주 (raceTick) → 도착 장면 (finish)
export async function runRace(g, P) {
  const D = g.cine, s = g.s, pl = g.player;
  if (R || D.playing) return;
  const a = g.stations.find((o) => o.name === RACE.from), b = g.stations.find((o) => o.name === RACE.to);
  router ||= new Router(g.data, g.world, { ...COST, steps: 0 }); // 따릉이: 계단 없는 길만
  const r = a && b && router.route(a.x, a.z, [[b.x, b.z]]);
  if (!r) { g.toast('🚲 경주 길을 못 찾았어요'); return; }
  const T = track(r.pts), mate = courtMates(s, 1)[0], name = CAST[mate].name;
  if (!pl.riding) s.money -= RACE.fare;
  const M = { ch: makeCharacter({ ...CAST[mate].look, shadows: true }), bike: makeBike() };
  M.bike.position.y = -RIDE_LIFT; M.ch.root.add(M.bike);
  const K = buildRings(g, T), grp = new THREE.Group();
  grp.name = '따릉이 경주'; grp.add(M.ch.root); for (const c of K.cps) grp.add(c.m);
  R = { T, K, M, grp, mate, name, P, line: new RouteLine(g.scene, g.world, ROUTE_FILL.sub, 0.19), t: 0, ud: 0, mateT: null, next: 0, on: false };
  D.begin({ bars: false });
  await D.fade(true, { ms: 500 });
  g.clearDest(); // 서브 퀘스트 파란 길 대신 경주 길
  const h = T.dir(0), [x0, z0] = T.pos(0), y0 = g.world.groundAt(x0, z0);
  if (pl.seat) pl.standUp();
  pl.place(x0 + Math.cos(h) * SIDE, z0 - Math.sin(h) * SIDE, h); pl.speed = 0; // 나는 길 왼쪽, 동기는 오른쪽
  pl.setRiding(true); // 장면 동안에도 따릉이 위 (D.begin 이 내리게 한 것을 다시 태운다)
  g.scene.add(grp); R.line.set(T.P); mark(); put(g, 0, 0);
  twoShot(g, x0, z0, h);
  await D.fade(false, { ms: 600 });
  await D.caption('🚲 따릉이 경주', { sub: `정보기술관 정류장 → 박물관 앞 정류장 · 고리 ${K.cps.length}개`, ms: 1800 });
  await talk(g.story, [
    [mate, '왔어? 따릉이 경주 한 판 하자. 박물관 앞 정류장까지 먼저 가는 사람이 이기는 거야.'],
    ['me', '좋아. 길에 떠 있는 고리는 다 지나가야 되지?'],
    [mate, 'ㅇㅇ 하나라도 빼먹으면 무효! 셋 세면 출발한다.']]);
  const bx = x0 - Math.sin(h) * 6, bz = z0 - Math.cos(h) * 6; // 셋 셀 때는 뒤에서 갈 길을 본다 (뒤가 건물이면 그대로)
  if (!g.world.isBlocked(bx, bz, 0.3)) D.frame(V(bx, y0 + 2.6, bz), V(x0 + Math.sin(h) * 12, y0 + 1, z0 + Math.cos(h) * 12));
  for (const n of ['3', '2', '1']) { D.caption(n, { ms: 0 }); await wait(800); }
  D.caption('출발!', { ms: 0 }); sfx.play('bikebell');
  pl.heading = h;
  D.end();
  wait(700).then(() => D.hideCaption());
  const hud = R.hud = document.createElement('div');
  hud.id = 'race-hud'; hud.className = 'dg-hud'; hud.innerHTML = '<span></span><button type="button">포기</button>';
  document.body.appendChild(hud);
  hud.lastChild.onclick = () => { if (!R?.on) return; clear(g); g.toast('🏳️ 경주를 그만뒀어요. 다음에 다시 도전해요!'); };
  R.on = true;
  g.toast(`🚲 ${name}보다 먼저 박물관 앞 정류장으로! 금색 고리를 차례로 지나가요${g.input.isTouch ? '' : ' · Shift 를 누르면 세게 달려요'}`, 'gold');
}

// game.update 가 매 프레임 부른다. 창·장면이 열려 있으면 (게임 시계처럼) 둘 다 멈춘다
export function raceTick(g, dt) {
  if (!R?.on) return;
  const off = g.modalOpen || g.mapOpen || g.overlayOpen || g.cineOpen;
  R.hud.style.visibility = off ? 'hidden' : ''; // 멈춘 동안엔 경주 칸도 숨긴다 (열린 창의 제목을 덮었다)
  if (off) return;
  R.t += dt;
  const run = R.ud < R.T.L;
  if (run) {
    R.ud = Math.min(R.T.L, R.ud + MATE_SPEED * dt);
    if (R.ud >= R.T.L) { R.mateT = R.t; g.toast(`🚲 ${iga(R.name)} 먼저 들어왔어요! 1분 안에 박물관 앞까지 와요`); }
  }
  put(g, dt, run ? MATE_SPEED : 0);
  R.line.tick(dt);
  const p = g.player.pos, c = R.K.cps[R.next];
  if (Math.hypot(c.x - p.x, c.z - p.z) < PASS) {
    R.next++;
    if (R.next >= R.K.cps.length) { finish(g); return; }
    sfx.play('chime'); mark();
  }
  if (R.mateT != null && R.t > R.mateT + LATE) { clear(g); g.toast('⌛ 시간 초과! 경주는 다음에 다시 해요'); return; }
  const n = R.K.cps[R.next], mine = n.d - Math.hypot(n.x - p.x, n.z - p.z); // 내가 간 거리 (다음 고리까지 남은 거리로 어림)
  const txt = `🚲 따릉이 경주 · 고리 <b>${R.next}/${R.K.cps.length}</b> · ${clock(R.t)} · ${R.ud > mine ? `${iga(R.name)} 앞서요` : '내가 앞서요'}`;
  if (txt !== R.txt) R.hud.firstChild.innerHTML = R.txt = txt;
}

// 마지막 고리: 동기가 아직 달리는 중이면 남은 길을 그 빠르기로 쳐서 견준다. 둘이 나란히 선 장면에서 동기 한마디, 결과 한 줄과 경험치
async function finish(g) {
  const D = g.cine, { mate, name, P, T } = R, t = R.t, mt = R.mateT ?? t + (T.L - R.ud) / MATE_SPEED, win = t < mt, gap = Math.abs(mt - t);
  R.on = false; R.hud.remove(); sfx.play('chime');
  D.begin({ bars: false });
  await D.fade(true, { ms: 400 });
  const pl = g.player, p = pl.pos, h = T.dir(T.L), mx = p.x - Math.cos(h) * 1.8, mz = p.z + Math.sin(h) * 1.8, root = R.M.ch.root;
  pl.setRiding(true); pl.heading = h;
  root.position.set(mx, g.world.groundAt(mx, mz) + RIDE_LIFT, mz); root.rotation.y = h; animateWalk(R.M.ch, 0, 0, true);
  twoShot(g, (p.x + mx) / 2, (p.z + mz) / 2, h);
  await D.fade(false, { ms: 500 });
  await talk(g.story, [[mate, win ? '헉… 너 따릉이 선수야? 다음엔 진짜 안 봐준다!' : 'ㅋㅋ 내가 먼저 왔다! 다음에 또 붙자.']]);
  await D.fade(true, { ms: 400 });
  clear(g);
  D.end();
  await D.fade(false, { ms: 400 });
  g.story.bond({ [mate]: 1 });
  const xp = g.boost(win ? 40 : 20);
  g.gainXP(xp);
  g.toast(win ? `🏁 1등! ${clock(t)} · ${name}보다 ${gap.toFixed(1)}초 빨랐어요 · 경험치 +${xp}` : `🚲 2등으로 들어왔어요 · ${clock(t)} · ${name} 기록이 ${gap.toFixed(1)}초 빨랐어요 · 경험치 +${xp}`, win ? 'gold' : '');
  g.emit('action', { type: 'bikerace', place: P.id });
  g.refreshHUD(); g.save();
}
