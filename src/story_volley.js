// 동아리 배구 (docs/구현계획.md C '동아리 배구', 4단계 5월): 중앙 배구 동아리 JUMP(학생회관 B110호, 동아리 박람회에 이미 있다)에 들면
//   수요일 저녁 100주년기념관 체육관에서 정기 운동. 리시브 → 토스(세터) → 스파이크 세 번 타이밍을 맞히는 랠리 세 번.
// 출처: 100주년기념관 체육관 = 농구·배구·배드민턴 경기 시설, 주중 09:00~21:00 (학교 누리집 스포츠건강진흥원 체육시설 안내)
//   JUMP 정기 운동 요일은 찾지 못해 수요일 저녁 7시로 정한 게임 값이다
import * as THREE from 'three';
import { Boxes, canvasTex } from './set_hall.js';
import { randomLook } from './figure.js';
import { person, faceTo } from './story_mt.js';
import { gauge } from './meetup.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
export const VOLLEY = { club: 'jump', wd: 2, hour: 19 }; // 수요일 19시 (18시 반부터 21시 전까지)

// ------------------------------------------------------------ 세트: 100주년기념관 체육관 (배구 코트 18×9m, 네트는 z=0, 우리 편 +z)
function buildGym(look) {
  const grp = new THREE.Group(); grp.name = '100주년기념관 체육관 (배구 세트)';
  const B = Boxes(), GW = 17, GD = 22, GH = 11;
  B.box(GW * 2, 0.1, GD * 2, 0, -0.05, 0, '#c99a62');
  for (const [w, d, x, z] of [[GW * 2, 0.2, 0, -GD], [GW * 2, 0.2, 0, GD], [0.2, GD * 2, -GW, 0], [0.2, GD * 2, GW, 0]]) B.box(w, GH, d, x, GH / 2, z, '#e7e3da');
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) B.box(1.0, 0.45 + i * 0.45, GD * 1.6, sx * (GW - 1.2 - i * 0.9), (0.45 + i * 0.45) / 2, 0, i % 2 ? '#2d5ea8' : '#3a6cb8'); // 양옆 접이식 관중석
  for (let x = -GW + 2; x < GW; x += 4) B.box(0.35, 0.6, GD * 2, x, GH - 0.3, 0, '#9aa3ab'); // 천장 트러스
  // 네트 기둥, 네트 위 흰 띠, 심판대
  for (const sx of [-1, 1]) B.box(0.12, 2.6, 0.12, sx * 5.2, 1.3, 0, '#d0d3d6');
  B.box(10.4, 0.07, 0.03, 0, 2.43, 0, '#f4f4f0'); B.box(10.4, 0.04, 0.03, 0, 1.43, 0, '#f4f4f0');
  B.box(0.8, 1.6, 0.8, -6.2, 0.8, 0, '#8a8f96');
  grp.add(B.mesh(lam({ vertexColors: true })));
  // 코트 줄 (그림), 네트 그물 (그림, 비침)
  const court = new THREE.Mesh(new THREE.PlaneGeometry(11, 20).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ transparent: true, map: canvasTex(440, 800, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(46,110,180,.55)'; x.fillRect(20, 40, 400, 720);
    x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(20, 40, 400, 720); x.beginPath(); x.moveTo(20, 400); x.lineTo(420, 400); x.moveTo(20, 280); x.lineTo(420, 280); x.moveTo(20, 520); x.lineTo(420, 520); x.stroke();
  }) }));
  court.position.y = 0.01; grp.add(court);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.0), new THREE.MeshLambertMaterial({ transparent: true, side: THREE.DoubleSide, map: canvasTex(512, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.strokeStyle = '#1b1b1b'; x.lineWidth = 2; for (let i = 0; i <= w; i += 10) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j <= h; j += 10) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
  }) }));
  net.position.set(0, 1.93, 0); grp.add(net);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.4), new THREE.MeshLambertMaterial({ map: canvasTex(1024, 180, (x, w, h) => { x.fillStyle = '#16325c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd34d'; x.font = `900 96px ${FONT}`; x.textAlign = 'center'; x.fillText('UOS JUMP 🏐', w / 2, 128); }) }));
  banner.position.set(0, 6.5, -GD + 0.12); grp.add(banner);
  const lampM = new THREE.MeshBasicMaterial({ color: '#fffbea', toneMapped: false });
  for (let x = -12; x <= 12; x += 6) for (let z = -16; z <= 16; z += 8) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 1.2), lampM); l.position.set(x, GH - 0.7, z); grp.add(l); }
  // 사람: 나(우리 편 뒤), 세터, 우리 편 넷, 상대 편 여섯. 같은 동아리 티(남색)
  let r0 = 9; const r = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  const shirt = (l, c) => ({ ...l, shirt: c, outer: 0, inner: c, skirt: false, pants: '#1b1f27', bag: null });
  const me = person(shirt(look, '#16325c'), { x: 0, z: 6.5, bag: null }); faceTo(me, 0, -9); grp.add(me.root);
  const setter = person(shirt(randomLook(r), '#16325c'), { x: 1.2, z: 1.0, bag: null }); faceTo(setter, 0, 6); grp.add(setter.root);
  const ours = [[-3.2, 3.2], [3.2, 3.2], [-3.2, 6.8], [3.2, 6.8]].map(([x, z]) => { const ch = person(shirt(randomLook(r), '#16325c'), { x, z, bag: null }); faceTo(ch, 0, -9); grp.add(ch.root); return ch; });
  const them = [[-3, -2.5], [0, -2.5], [3, -2.5], [-3, -6.5], [0, -6.8], [3, -6.5]].map(([x, z]) => { const ch = person(shirt(randomLook(r), '#a33a3a'), { x, z, bag: null }); faceTo(ch, 0, 9); grp.add(ch.root); return ch; });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), lam({ map: canvasTex(128, 64, (x, w, h) => { x.fillStyle = '#f4f1e6'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f6fb3'; x.fillRect(0, 0, w, h / 3); x.fillStyle = '#ffd34d'; x.fillRect(0, h * 2 / 3, w, h / 3); }) }));
  grp.add(ball);
  return { group: grp, me, setter, ours, them, ball };
}
// 공을 a → b 로 높이 h 만큼 포물선으로 ms 동안
function arc(D, ball, a, b, h, ms) {
  return D.tween(ms, (k) => { ball.position.lerpVectors(a, b, k); ball.position.y += Math.sin(k * Math.PI) * h; ball.rotation.x += 0.2; }, (k) => k);
}

export async function runVolley(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  g.player.setRiding(false);
  D.begin({ hour: 12.5 }); // 실내 체육관: 밝은 조명
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildGym(s.look); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  const cam = V(0, 0, 0), look = V(0, 0, 0);
  const setCam = (p, l) => { cam.copy(W(p)); look.copy(W(l)); };
  setCam(V(4.5, 3.2, 12.5), V(0, 1.4, 0));
  D.frame(() => cam, () => look);
  await D.fade(false, { ms: 900 });
  await D.caption('100주년기념관 체육관', { sub: `${g.timeText()} · JUMP 정기 운동`, ms: 2200 });
  await say([{ who: 'JUMP 주장', text: '자 스트레칭 끝! 오늘은 6대6 미니 게임. 신입은 리시브부터 해 보자.' }]);
  const touch = g.input.isTouch, hint = (w) => `${w} · ${touch ? '바늘이 초록 칸에 올 때 화면을 누르세요' : '초록 칸에서 Space · Enter · E'}`;
  let pts = 0;
  for (let rally = 0; rally < 3; rally++) {
    const me = R.me.root.position, setter = R.setter.root.position;
    me.set(0, 0, 6.5); faceTo(R.me, 0, -9);
    // 상대 서브가 넘어온다
    setCam(V(2.2, 2.4, 10.5), V(0, 1.2, 2));
    R.ball.position.set(0, 2.6, -8.5);
    await arc(D, R.ball, V(0, 2.6, -8.5), V(0, 0.9, 6.2), 3.2, 1300);
    const p1 = await gauge({ title: `랠리 ${rally + 1}/3 · 리시브`, hint: hint('팔을 모아 받기'), ms: 1500, zone: [0.45, 0.72], left: '빠름', mid: '딱', right: '늦음' });
    if (!(p1 >= 0.45 && p1 <= 0.72)) { await arc(D, R.ball, R.ball.position.clone(), V(1.5, 0.1, 9.5), 0.6, 500); g.toast('😵 리시브 실수! 공이 뒤로 튀었어요'); await wait(700); continue; }
    await arc(D, R.ball, R.ball.position.clone(), V(setter.x, 2.3, setter.z), 2.6, 1100);
    // 세터가 올려 준다: 나는 공격 자리로 뛰어든다
    setCam(V(-3.5, 2.6, 7.5), V(0, 2.2, 0));
    D.tween(800, (k) => me.lerpVectors(V(0, 0, 6.5), V(-2.2, 0, 2.6), k));
    const p2 = await gauge({ title: '토스에 맞춰 도움닫기', hint: hint('세 걸음 박자'), ms: 1400, zone: [0.38, 0.66], left: '일찍', mid: '박자', right: '늦게' });
    if (!(p2 >= 0.38 && p2 <= 0.66)) { await arc(D, R.ball, R.ball.position.clone(), V(-1.0, 0.1, 1.8), 1.6, 800); g.toast('😅 박자가 안 맞아 공을 놓쳤어요'); await wait(700); continue; }
    await arc(D, R.ball, R.ball.position.clone(), V(-2.2, 2.9, 1.1), 1.4, 900);
    // 스파이크: 몸이 뜬다
    setCam(V(-5.5, 2.0, 2.0), V(-1.5, 2.6, -1));
    D.tween(500, (k) => { me.y = Math.sin(k * Math.PI) * 0.8; });
    R.me.armR.rotation.x = -2.9;
    const p3 = await gauge({ title: '스파이크!', hint: hint('가장 높은 곳에서'), ms: 1100, zone: [0.5, 0.68], left: '낮음', mid: '최고점', right: '떨어짐' });
    R.me.armR.rotation.x = 0; me.y = 0;
    const ok = p3 >= 0.5 && p3 <= 0.68;
    if (ok) { pts++; await arc(D, R.ball, R.ball.position.clone(), V(1.8, 0.1, -5.5), 0.3, 350); D.shake(0.6); await wait(250); D.shake(0); g.toast('💥 스파이크 득점!', 'good'); }
    else { await arc(D, R.ball, R.ball.position.clone(), V(-2.0, 1.2, -0.05), 0.2, 300); await arc(D, R.ball, R.ball.position.clone(), V(-2.0, 0.1, 0.6), 0.2, 400); g.toast('🧱 네트에 걸렸어요'); }
    await wait(800);
  }
  setCam(V(0, 3.0, 11), V(0, 1.2, 2));
  for (const ch of [R.me, ...R.ours, R.setter]) ch.armL.rotation.x = ch.armR.rotation.x = -2.6;
  await say([pts >= 2 ? { who: 'JUMP 주장', text: `오 신입 공격 좋은데? 오늘 ${pts}점! 다음 주 서울시민리그 연습에도 와.` } : pts === 1 ? { who: 'JUMP 주장', text: '첫 득점 축하! 리시브만 조금 더 연습하자.' } : { who: 'JUMP 주장', text: '괜찮아, 다들 처음엔 공 맞히기도 힘들어. 다음 주에 또 보자!' }]);
  await D.fade(true, { ms: 800 });
  g.advance(120);
  s.energy = Math.max(0, s.energy - 20);
  s.maxEnergy = Math.min(180, s.maxEnergy + (pts >= 2 ? 1 : 0)); // 웰니스 운동과 같은 상한
  D.end();
  await D.fade(false, { ms: 600 });
  g.gainXP(g.boost ? g.boost(20 + pts * 10) : 20 + pts * 10);
  g.toast(`🏐 정기 운동 끝! 스파이크 ${pts}/3${pts >= 2 ? ' · 최대 체력 +1' : ''}`, 'gold');
  return pts;
}
