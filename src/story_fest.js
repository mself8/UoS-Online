// 축제 마지막 밤 (docs/구현계획.md C '축제(대강당 앞 무대)', 4단계 5월): 대동제(5월 18~20일, 낮 무대도 같은 자리 — events.js FEST_STAGE)에
//   특설무대를 하나 더 세운다. 마지막 날 밤 9시 초대 가수 공연: 무대 조명, 관객 떼, 불꽃.
//   무대는 대강당이 아니라 대강당과 21세기관 사이, 자연과학관 앞에 선다 (사용자 2026-12-09). 광장 남쪽 끝에서 자연과학관을 등지고 북쪽(광장)을 본다
//   정한 날·시각 없이 주 퀘스트 '대동제 마지막 밤' 차례가 되면 자연과학관 앞에 가서 (사용자 2026-12-07: "조건을 시간이 아니라 장소로만")
//   초대 가수는 프로미스나인 (사용자 2026-12-10, 비와이에서 바꿈). 지금 5명: 송하영·박지원·이나경·이채영·백지헌 (2025년 3월 어센드 이적 기사)
//   이름은 포스터·자막·대사에만 쓰고 노래·가사는 넣지 않는다
// 세트는 그 광장을 밤으로 (하늘은 그대로 두고 캠퍼스는 숨긴다). 무대 크기·조명은 어림
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex } from './set_hall.js';
import { randomLook } from './figure.js';
import { takePhoto } from './photo.js';
import { person, faceTo } from './story_mt.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
export const FEST = { hour: 21, star: '프로미스나인' };

// ------------------------------------------------------------ 세트: 자연과학관 앞 광장, 무대는 -z 쪽 (자연과학관을 등진다). 관객이 무대를 보면 왼쪽(-x) 대강당, 오른쪽(+x) 21세기관
function posterTex(w, h) {
  return canvasTex(w, h, (x, W, H) => {
    const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2b0f4f'); gr.addColorStop(1, '#b23a8a');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 30; i++) { x.beginPath(); x.arc((i * 97) % W, (i * 53) % H, 6 + (i % 5) * 4, 0, 7); x.fill(); }
    x.fillStyle = '#ffd34d'; x.font = `900 ${Math.round(H * 0.16)}px ${FONT}`; x.textAlign = 'center'; x.fillText('2026 대동제', W / 2, H * 0.3);
    x.fillStyle = '#fff'; x.font = `800 ${Math.round(H * 0.11)}px ${FONT}`; x.fillText('LAST NIGHT', W / 2, H * 0.5);
    x.font = `900 ${Math.round(H * 0.2)}px ${FONT}`; x.fillText(FEST.star, W / 2, H * 0.76, W * 0.92); // 여섯 글자라 좁은 현수막에선 줄여서 넣는다
    x.font = `500 ${Math.round(H * 0.06)}px ${FONT}`; x.fillStyle = '#e9d7ff'; x.fillText('자연과학관 앞 특설무대 · 오후 9시', W / 2, H * 0.92);
  });
}
function buildStage(look, mates) {
  const grp = new THREE.Group(); grp.name = '자연과학관 앞 축제 무대 (세트)';
  const B = Boxes();
  B.box(120, 0.1, 120, 0, -0.05, 0, '#6f6c66'); // 광장 돌바닥
  // 무대 뒤 자연과학관 (붉은 벽돌 5층, 높이 19m · 서쪽 끝에 둥근 탑), 양옆 대강당·21세기관 윤곽, 무대
  B.box(64, 19, 14, 0, 9.5, -31, '#7e4436'); B.box(66, 1.0, 15, 0, 19.3, -31, '#5a3a2e');
  B.box(18, 12, 36, -29, 6, -6, '#6c5446'); B.box(16, 20, 44, 28, 10, -6, '#7d8790');
  B.box(14, 1.4, 7, 0, 0.7, -12, '#1b1d22'); // 무대 바닥
  for (const sx of [-1, 1]) { B.box(0.4, 9, 0.4, sx * 7.4, 4.5, -15.2, '#3a3d44'); B.box(0.4, 9, 0.4, sx * 7.4, 4.5, -8.8, '#3a3d44'); B.box(1.6, 3.2, 1.4, sx * 9.2, 1.6, -9.4, '#111'); }
  B.box(15.2, 0.5, 0.5, 0, 9, -15.2, '#3a3d44'); B.box(15.2, 0.5, 0.5, 0, 9, -8.8, '#3a3d44');
  B.box(3, 1.2, 1, 0, 0.6, 6, '#2a2d33'); // 음향 부스
  grp.add(B.mesh(lam({ vertexColors: true })));
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 21, 20), lam({ color: '#7e4436' })); tower.position.set(15, 10.5, -23.5); grp.add(tower);
  // 무대 뒤 LED 화면 (포스터), 양옆 세로 현수막
  const led = new THREE.Mesh(new THREE.PlaneGeometry(12, 6.75), new THREE.MeshBasicMaterial({ map: posterTex(1024, 576), toneMapped: false }));
  led.position.set(0, 5.4, -15.0); grp.add(led);
  for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 7), new THREE.MeshBasicMaterial({ map: posterTex(256, 800), toneMapped: false })); b.position.set(sx * 11, 6, -16.9); grp.add(b); }
  // 무대 조명: 색 빔 (투명 원뿔), 움직인다
  const beams = [];
  for (let i = 0; i < 6; i++) {
    const c = ['#ff4fd8', '#4fd8ff', '#ffd34d', '#7cff6b', '#ff6b4f', '#b48cff'][i];
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 16, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    cone.geometry.translate(0, -7, 0);
    const pivot = new THREE.Group(); pivot.position.set(-6.5 + i * 2.6, 9, -12); pivot.add(cone); grp.add(pivot); beams.push(pivot);
  }
  // 프로미스나인 다섯 명: 무대 가운데 한 줄 (가운데가 조금 앞). 흰 윗옷·연보라 치마로 맞춘 무대 의상, 머리 모양만 다르게
  const members = [[1, '#2a1f1a'], [3, '#3a2a20'], [1, '#141210'], [2, '#4a3426'], [1, '#2e2420']].map(([hairStyle, hair], i) => {
    const ch = person({ skin: '#f3cfae', hair, hairStyle, shirt: '#f6f4f0', pants: '#c8b6ea', skirt: true, outer: 0, tee: true, shoe: '#f2f2f0', bag: null }, { x: -4 + i * 2, y: 1.4, z: -11.2 + Math.abs(i - 2) * 0.4, bag: null });
    grp.add(ch.root); return ch;
  });
  // 관객 떼: 무대 앞에 빽빽이, 응원봉 불빛
  const crowd = [], glow = new THREE.MeshBasicMaterial({ color: '#9fe8ff', toneMapped: false });
  let r0 = 3; const r = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  for (let i = 0; i < 90; i++) {
    const x = -11 + r() * 22, z = -6.5 + r() * 15;
    if (Math.abs(x) < 1.6 && z > 3 && z < 6) continue; // 내 자리
    const ch = person(randomLook(r), { x, z, bag: null }); faceTo(ch, 0, -12); grp.add(ch.root); crowd.push(ch);
    if (r() < 0.35) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.25, 6), glow); st.position.set(0.25, 1.9, 0); ch.root.add(st); }
  }
  // 나와 동기들: 무대 정면 가운데쯤
  const me = person(look, { x: 0, z: 4.2, bag: null }); faceTo(me, 0, -12); grp.add(me.root);
  const friends = mates.map((id, i) => { const ch = person(CAST[id].look, { x: [-0.8, 0.8, 1.6][i], z: 4.4 + (i === 2 ? 0.3 : 0), bag: null }); faceTo(ch, 0, -12); grp.add(ch.root); return ch; });
  return { group: grp, beams, crowd, members, me, friends, led };
}
// 불꽃: 무대 뒤 하늘로 터지는 점 무리 (덧셈 섞기 점)
function firework(grp, at, color) {
  const n = 160, pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1), sp = 7 + Math.random() * 3; vel.push(V(Math.sin(b) * Math.cos(a) * sp, Math.cos(b) * sp, Math.sin(b) * Math.sin(a) * sp)); pos.set([at.x, at.y, at.z], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size: 0.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const pts = new THREE.Points(geo, mat); grp.add(pts);
  return { pts, vel, t: 0 };
}

export async function runFest(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.bond) st.bond(o.bond); if (o.lines) await say(o.lines); return o; };
  const B0 = s.bonds || {}, mates = ['harin', 'jungin', 'dakyung', 'seyeon', 'seohyun'].sort((a, b) => (B0[b] || 0) - (B0[a] || 0)).slice(0, 3);
  D.begin({ hour: 21, fog: [80, 600] });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildStage(s.look, mates); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true, keepSky: true });
  g.player.obj.visible = false;
  const fws = [];
  let tt = 0, live = false;
  D.tick = (dt) => {
    tt += dt;
    R.beams.forEach((b, i) => { b.rotation.z = Math.sin(tt * (0.8 + i * 0.13) + i) * 0.5; b.rotation.x = 0.35 + Math.sin(tt * 0.6 + i * 2) * 0.25; });
    if (live) { R.crowd.forEach((c, i) => { c.root.position.y = Math.max(0, Math.sin(tt * 7 + i)) * 0.12; c.armR.rotation.x = -2.4 - Math.sin(tt * 7 + i) * 0.4; }); R.members.forEach((m) => { m.root.position.y = 1.4 + Math.max(0, Math.sin(tt * 6)) * 0.1; m.root.rotation.y = Math.sin(tt * 3) * 0.25; m.armR.rotation.x = -1.6 - Math.sin(tt * 3) * 0.5; }); } // 다섯 명이 같은 박자로 춤
    for (let k = fws.length - 1; k >= 0; k--) {
      const f = fws[k], p = f.pts.geometry.attributes.position; f.t += dt;
      for (let i = 0; i < f.vel.length; i++) { f.vel[i].y -= 4.5 * dt; f.vel[i].multiplyScalar(1 - dt * 0.9); p.array[i * 3] += f.vel[i].x * dt; p.array[i * 3 + 1] += f.vel[i].y * dt; p.array[i * 3 + 2] += f.vel[i].z * dt; }
      p.needsUpdate = true; f.pts.material.opacity = Math.max(0, 1 - f.t / 2.4);
      if (f.t > 2.4) { R.group.remove(f.pts); f.pts.geometry.dispose(); f.pts.material.dispose(); fws.splice(k, 1); }
    }
  };
  // 관객 뒤에서 무대를 본다
  D.frame((t) => W(V(Math.sin(t * 0.1) * 2, 3.2, 12 - Math.min(3, t * 0.25))), W(V(0, 4, -12)));
  await D.fade(false, { ms: 1200 });
  await D.caption('대동제 마지막 밤', { sub: `자연과학관 앞 특설무대 · 초대 가수 ${FEST.star}`, ms: 2600 });
  await say([{ who: mates[0], text: '와 사람 진짜 많다… 여기 서 있자!' }, { who: mates[1], text: `${FEST.star} 진짜 온대! 포스터 봐 ㅋㅋ` },
    { who: mates[2], text: '지금 다섯 명이지? 하영, 지원, 나경, 채영, 지헌!' }]);
  // 공연 시작: 불이 꺼졌다 켜지고 함성
  await D.fade(true, { ms: 300 });
  live = true;
  await D.fade(false, { ms: 400 });
  D.shake(0.25);
  await D.caption('(공연 시작 · 함성)', { sub: `${FEST.star} 등장`, ms: 2200 });
  D.frame((t) => W(V(-3 + t * 0.3, 2.0, 2.0)), W(V(0, 2.6, -11.2)));
  await wait(3000);
  D.shake(0);
  // 1인칭으로 무대를 본다 (고개 돌리면 동기들)
  D.firstPerson(W(V(0, 1.62, 4.2)), { yaw: Math.PI, pitch: 0.12, look: true, yawR: 1.4, pitchR: [-0.3, 0.6] });
  await say([{ who: mates[2], text: '(함성 때문에 소리 지르며) 미쳤다!!! 대학 오길 잘했다!!!' }, { who: mates[0], text: '와… 이나경 진짜 예쁘다… 실물 무슨 일이야' }]);
  await choose([
    { label: '(같이 뛴다)', bond: Object.fromEntries(mates.map((id) => [id, 1])) },
    { label: '(휴대폰으로 무대를 찍는다)' },
  ]);
  // 앵콜 → 불꽃
  await D.caption('앵콜! 앵콜!', { sub: '마지막 곡이 끝나고', ms: 1800 });
  D.fp = null;
  D.frame((t) => W(V(0, 2.4, 9 + t * 0.1)), W(V(0, 22, -26)));
  for (let i = 0; i < 7; i++) {
    fws.push(firework(R.group, V(-14 + Math.random() * 28, 24 + Math.random() * 8, -30 + Math.random() * 6), ['#ffd34d', '#ff6bd5', '#6bd5ff', '#ffffff', '#9dff6b'][i % 5]));
    await wait(550);
  }
  await wait(1200);
  // 단체 사진: 불꽃을 등지고
  for (const ch of [R.me, ...R.friends]) { faceTo(ch, 0, 20); ch.armR.rotation.x = -2.7; }
  live = false;
  D.frame(W(V(0.4, 1.7, 7.4)), W(V(0.4, 2.2, 4.2)));
  fws.push(firework(R.group, V(0, 28, -28), '#ffd34d'));
  await wait(900);
  await takePhoto(g, '🎆 대동제 마지막 밤');
  await D.fade(true, { ms: 1000 });
  g.advance(Math.max(60, 23 * 60 - Math.floor(g.minuteOfDay)));
  D.end();
  await D.fade(false, { ms: 800 });
  g.gainXP(g.boost ? g.boost(50) : 50);
  g.toast('🎆 대동제 마지막 밤! 평생 기억날 것 같아요', 'gold');
}
