// 전농체전 축구 (docs/구현계획.md C '전농체전 축구', 4단계 5월): 체육회가 여는 학과 대항 체육대회 (조사 파일 student_info.md 18-2).
//   봄 학기 10주차 목요일 오후 2시, 대운동장. 우리 과 축구팀 막내로 뛴다. 8강 → 4강 → 결승(스포츠과학과).
//   경기마다 공격 몇 번: 동료가 뛰어들 때 패스 → 골키퍼 반대쪽으로 슛, 두 번 타이밍. 결승은 이야기상 아깝게 진다 (내가 넣어도 막판에 뒤집힌다).
//   경기는 진짜 캠퍼스 운동장에서 (7대7로 줄여 그린다). 날짜·시각은 찾지 못해 정한 게임 값이다
import * as THREE from 'three';
import { COLLEGES, deptOf } from './content.js';
import { CAST } from './story_freshman.js';
import { randomLook } from './figure.js';
import { person, faceTo } from './story_mt.js';
import { gauge } from './meetup.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = (o) => new THREE.MeshLambertMaterial(o);
const TERM = 112;
export const JEONNONG = { week: 10, wd: 3, hour: 14 };
export const jeonnongDay = (day) => { let t = Math.floor(day / TERM); if (t % 2) t++; let d = t * TERM + (JEONNONG.week - 1) * 7 + JEONNONG.wd; if (day > d) d += 2 * TERM; return d; };
// 운동장 좌표 (stadium.js 와 같은 값): 잔디 가운데, 긴 축 v (골대는 v = ±45 근처)
const A = (3.9 * Math.PI) / 180, F = { cx: -248.6, cz: -249.0, ux: Math.cos(A), uz: -Math.sin(A), vx: Math.sin(A), vz: Math.cos(A) };
const W2 = (u, v) => [F.cx + F.ux * u + F.vx * v, F.cz + F.uz * u + F.vz * v];
const FINAL = '스포츠과학과';
const ro = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 && c % 28 !== 8 ? '으로' : '로'; };

// 우리 과·상대 과 사람들 (색 조끼). 공, 골대 둘
function buildMatch(g, mine, theirs, myLook) {
  const grp = new THREE.Group(); grp.name = '전농체전 운동장 (선수들)';
  const at = (u, v) => { const [x, z] = W2(u, v); return V(x, g.world.groundAt(x, z), z); };
  let r0 = 17; const r = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  const kit = (l, c) => ({ ...l, shirt: c, outer: 0, inner: c, skirt: false, pants: '#1b1f27', bag: null });
  const place = (ch, u, v) => { ch.root.position.copy(at(u, v)); grp.add(ch.root); return ch; };
  const goalZ = 44; // 우리는 -v 쪽 골대를 향해 공격
  const us = [[0, 10], [-12, 4], [12, 4], [-6, -8], [6, -8], [0, -20]].map(([u, v]) => place(person(kit(randomLook(r), mine), {}), u, v));
  const me = place(person(kit(myLook, mine), {}), -4, -2);
  const keeperThem = place(person(kit(randomLook(r), '#f2c14e'), {}), 0, -goalZ + 1);
  const them = [[0, -12], [-10, -18], [10, -18], [-5, -30], [5, -30], [0, 0]].map(([u, v]) => place(person(kit(randomLook(r), theirs), {}), u, v));
  for (const ch of [...us, me]) faceTo(ch, ...W2(0, -goalZ));
  for (const ch of [...them, keeperThem]) faceTo(ch, ...W2(0, goalZ));
  // 골대 (흰 틀 + 그물 비침)
  for (const s of [-1, 1]) {
    const gb = new THREE.Group(), white = lam({ color: '#f4f4f0' });
    for (const du of [-3.66, 3.66]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.44, 0.12), white); p.position.set(du, 1.22, 0); gb.add(p); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(7.44, 0.12, 0.12), white); bar.position.set(0, 2.44, 0); gb.add(bar);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 2.4), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); net.position.set(0, 1.2, s * 1.2); gb.add(net);
    gb.position.copy(at(0, s * (goalZ + 1.2))); gb.rotation.y = -A + (s > 0 ? Math.PI : 0); grp.add(gb);
  }
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), lam({ color: '#f6f6f2', flatShading: true }));
  grp.add(ball);
  return { group: grp, at, us, me, them, keeperThem, ball, goalZ };
}
function roll(D, ball, a, b, ms, h = 0) { return D.tween(ms, (k) => { ball.position.lerpVectors(a, b, k); ball.position.y += 0.12 + Math.sin(k * Math.PI) * h; ball.rotation.x += 0.3; }, (k) => 1 - (1 - k) ** 2); }

export async function runJeonnong(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  const myDept = deptOf(s).name, others = COLLEGES.flatMap((c) => c.depts.map((d) => d.name)).filter((n) => n !== myDept && n !== FINAL).sort(() => Math.random() - 0.5);
  const finalOpp = myDept === FINAL ? others[2] : FINAL;
  const rounds = [['8강', others[0], 2], ['4강', others[1], 2], ['결승', finalOpp, 3]];
  const mates = ['harin', 'kjunho', 'taehun'].filter((id) => CAST[id]);
  g.player.setRiding(false);
  D.begin({ hour: 14.2 });
  await D.fade(true);
  const R = buildMatch(g, '#2f6fb3', '#c0392b', s.look);
  D.setPiece(R.group);
  g.player.obj.visible = false;
  const cam = V(0, 0, 0), look = V(0, 0, 0);
  const side = (u, v, h, lu, lv) => { cam.copy(R.at(u, v)).add(V(0, h, 0)); look.copy(R.at(lu, lv)).add(V(0, 1, 0)); };
  side(40, 0, 9, 0, -10);
  D.frame(() => cam, () => look);
  await D.fade(false, { ms: 900 });
  await D.caption('전농체전 · 학과 대항 축구', { sub: `${g.timeText()} · 대운동장 · ${myDept}`, ms: 2400 });
  await say([{ who: mates[0], text: '우리 과 축구팀 막내 투입! 긴장하지 말고 패스만 잘 받아.' }]);
  const hint = (w) => `${w} · ${g.input.isTouch ? '바늘이 초록 칸에 올 때 화면을 누르세요' : '초록 칸에서 Space · Enter · E'}`;
  const results = [];
  for (const [label, opp, tries] of rounds) {
    await D.caption(`${label} · ${myDept} vs ${opp}`, { sub: '', ms: 1800 });
    let mineG = 0;
    for (let k = 0; k < tries; k++) {
      // 중원에서 내가 공을 잡는다
      const me = R.me.root.position;
      me.copy(R.at(-4, -6));
      R.ball.position.copy(R.at(-3.6, -6.6));
      side(-30, -16, 7, -2, -26);
      const runner = R.us[1].root.position, r0 = R.at(-12, -14), r1 = R.at(-9, -30);
      runner.copy(r0);
      D.tween(1500, (q) => runner.lerpVectors(r0, r1, q));
      const p1 = await gauge({ title: `${label} 공격 ${k + 1}/${tries} · 패스`, hint: hint('동료가 수비 뒤로 뛰어들 때'), ms: 1500, zone: [0.5, 0.75], left: '일찍', mid: '지금', right: '늦게' });
      if (!(p1 >= 0.5 && p1 <= 0.75)) { await roll(D, R.ball, R.ball.position.clone(), R.at(-8, -18), 600); g.toast('🛑 패스가 끊겼어요'); await wait(500); continue; }
      await roll(D, R.ball, R.ball.position.clone(), R.at(-9, -30), 900);
      // 동료가 다시 내게: 골 앞에서 슛
      me.copy(R.at(2, -30));
      await roll(D, R.ball, R.ball.position.clone(), R.at(1.6, -31), 700);
      side(16, -38, 4, 0, -44);
      const p2 = await gauge({ title: '슛!', hint: hint('골키퍼가 반대쪽으로 쏠릴 때'), ms: 1300, zone: [0.56, 0.72], left: '정면', mid: '구석', right: '빗나감' });
      const ok = p2 >= 0.56 && p2 <= 0.72;
      R.keeperThem.root.position.copy(R.at(ok ? 2.5 : (p2 < 0.56 ? 0 : 4), -R.goalZ + 0.8));
      await roll(D, R.ball, R.ball.position.clone(), R.at(ok ? -2.8 : p2 < 0.56 ? 0 : 5.5, -R.goalZ - (ok ? 1.6 : 0.4)), 600, 0.8);
      if (ok) { mineG++; D.shake(0.5); await wait(300); D.shake(0); g.toast('⚽ 골!!', 'gold'); } else g.toast(p2 < 0.56 ? '🧤 골키퍼 정면…' : '💨 골대를 벗어났어요');
      await wait(700);
    }
    // 점수: 8강·4강은 이긴다(넣은 만큼 + 동료 골), 결승은 아깝게 진다
    const ours = label === '결승' ? Math.max(1, mineG) : Math.max(1, mineG) + (mineG ? 0 : 1), theirs = label === '결승' ? ours + 1 : Math.max(0, ours - 1);
    results.push([label, opp, ours, theirs]);
    side(0, 30, 14, 0, 0);
    if (label !== '결승') {
      for (const ch of [R.me, ...R.us]) ch.armL.rotation.x = ch.armR.rotation.x = -2.6;
      await D.caption(`${label} 승리 ${ours} : ${theirs}`, { sub: mineG ? `${s.name} ${mineG}골` : '동료 결승골', ms: 2000 });
      for (const ch of [R.me, ...R.us]) ch.armL.rotation.x = ch.armR.rotation.x = 0;
    }
  }
  // 결승: 막판 역전골 → 패배
  const [, opp, ours, theirs] = results[2];
  side(-14, 34, 5, 0, 44);
  R.ball.position.copy(R.at(-6, 30));
  await D.caption('후반 추가 시간', { sub: `${myDept} ${ours} : ${theirs - 1} ${opp}`, ms: 1600 });
  await roll(D, R.ball, R.ball.position.clone(), R.at(2.2, R.goalZ + 1.4), 800, 1.4);
  D.shake(0.4); await wait(300); D.shake(0);
  await D.caption(`결승 ${ours} : ${theirs} 준우승`, { sub: `${opp}${ro(opp)} 우승컵이 넘어갔다`, ms: 2400 });
  // 해 질 녘, 주저앉은 우리 과
  D.timeLapse(14.2, 18.4, 3500);
  for (const ch of [R.me, ...R.us]) { ch.body.rotation.x = 0.35; ch.armL.rotation.x = ch.armR.rotation.x = 0.2; }
  side(6, 6, 2.4, -4, -2);
  await wait(3600);
  await say([
    { who: 'me', text: '(…한 골만 더 넣었으면.)' },
    { who: mates[0], text: `야, 우리가 결승 간 거 처음이래. ${s.name} 골 진짜 멋있었어.` },
    { who: mates[1] || mates[0], text: '스포츠과학과 상대로 이 정도면 우리가 이긴 거지 ㅋㅋ' },
    { who: mates[2] || mates[0], text: '내년엔 우승하자. 오늘 뒤풀이는 내가 쏜다!' },
  ]);
  await D.fade(true, { ms: 900 });
  g.advance(Math.max(60, 18.5 * 60 - Math.floor(g.minuteOfDay)));
  s.energy = Math.max(0, s.energy - 30);
  D.end();
  await D.fade(false, { ms: 700 });
  st.bond(Object.fromEntries(mates.map((id) => [id, 1])));
  g.gainXP(g.boost ? g.boost(60) : 60);
  g.toast(`🥈 전농체전 준우승! ${results.map(([l, o, a, b]) => `${l} ${a}:${b}`).join(' · ')}`, 'gold');
  return results;
}
