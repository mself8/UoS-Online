// 생일 (docs/구현계획.md B '생일', 4단계 5월): 새 게임에서 고른 내 생일 날, 명석이가 단톡방에서 "저녁에 학생회관 앞에서 잠깐 보자"고 부른다 (chat.js).
//   콜 → 저녁 7시 학생회관 앞에서 E → 깜깜한 과방 문을 연다 (1인칭) → 촛불 케이크가 다가온다 → 소원 빌기 → 촛불 끄기
//   → 불이 켜지고 박수 → 케이크에 얼굴 (생크림 화면, 얼굴에 크림) → 눈물 (얼굴 가까이, 화면 살짝 번짐) → 단체 사진.
// 생일 노래는 가사 없이 자막 '(생일 축하 노래)'로만 쓴다
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex } from './set_hall.js';
import { takePhoto } from './photo.js';
import { press } from './meetup.js';
import { person, faceTo } from './story_mt.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);

// ------------------------------------------------------------ 세트: 학생회관 과방 (문은 +z, 안쪽 벽 -z)
const RX = 3.2, RZ = 3.4, H = 2.6;
// name 이 있으면 생일 가랜드를 단다. 과방 장면(story_club.js 학생회 면접·시험 기간 밤샘)은 이름 없이, notes 로 게시판 쪽지를 바꾼다
export function buildRoom(name, notes) {
  const grp = new THREE.Group(); grp.name = name ? '학생회관 과방 (생일 세트)' : '학생회관 과방 (세트)';
  const B = Boxes();
  B.box(RX * 2, 0.1, RZ * 2, 0, -0.05, 0, '#b9b2a4');
  for (const [w, d, x, z] of [[RX * 2, 0.1, 0, -RZ], [0.1, RZ * 2, -RX, 0], [0.1, RZ * 2, RX, 0]]) B.box(w, H, d, x, H / 2, z, '#ece8de');
  for (const sx of [-1, 1]) B.box(RX - 0.55, H, 0.1, sx * (RX + 0.55) / 2, H / 2, RZ, '#ece8de'); // 문 양옆 벽
  B.box(1.1, H - 2.1, 0.1, 0, 2.1 + (H - 2.1) / 2, RZ, '#ece8de');
  B.box(RX * 2, 0.08, RZ * 2, 0, H + 0.04, 0, '#f6f4ee');
  // 소파 (안쪽 벽), 낮은 탁자, 사물함 줄, 게시판, 냉장고
  B.box(2.2, 0.42, 0.8, 0, 0.21, -RZ + 0.5, '#3b4a6b'); B.box(2.2, 0.5, 0.18, 0, 0.62, -RZ + 0.18, '#34425f');
  for (const sx of [-1, 1]) B.box(0.18, 0.55, 0.8, sx * 1.1, 0.3, -RZ + 0.5, '#34425f');
  B.box(1.2, 0.05, 0.6, 0, 0.42, -RZ + 1.6, '#c99a62'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.05, 0.4, 0.05, sx * 0.55, 0.2, -RZ + 1.6 + sz * 0.25, '#8a5a38');
  for (let i = 0; i < 6; i++) B.box(0.45, 1.8, 0.45, -RX + 0.3, 0.9, -RZ + 0.6 + i * 0.48, ['#8a9aa8', '#9aa8b4'][i % 2]);
  B.box(0.6, 1.5, 0.6, RX - 0.4, 0.75, -RZ + 0.5, '#e9ecee');
  grp.add(B.mesh(lam({ vertexColors: true })));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), lam({ map: canvasTex(512, 288, (x, w, h) => {
    x.fillStyle = '#b88a5a'; x.fillRect(0, 0, w, h);
    (notes || [['#fff3a8', '과방 청소 당번'], ['#c9e8ff', 'MT 회비 걷어요'], ['#ffd1dc', '시험 기간 과방 24시간'], ['#d8f5c8', '팀플 스터디룸 예약']]).forEach(([c, t], i) => { x.fillStyle = c; x.fillRect(18 + (i % 2) * 250, 18 + Math.floor(i / 2) * 135, 220, 110); x.fillStyle = '#333'; x.font = `600 22px ${FONT}`; x.fillText(t, 30 + (i % 2) * 250, 80 + Math.floor(i / 2) * 135); });
  }) }));
  board.position.set(RX - 0.06, 1.55, 0.4); board.rotation.y = -Math.PI / 2; grp.add(board);
  // 가랜드 (생일 축하 글자 깃발)
  if (name) {
    const flagT = canvasTex(1024, 128, (x, w, h) => {
      const t = `HAPPY BIRTHDAY ${name}`.split('');
      t.forEach((c, i) => { const px = 20 + i * (w - 40) / t.length; x.fillStyle = ['#ff8fab', '#ffd166', '#8ecae6', '#b5e48c'][i % 4]; x.beginPath(); x.moveTo(px, 10); x.lineTo(px + 50, 10); x.lineTo(px + 25, 110); x.fill(); x.fillStyle = '#333'; x.font = `800 36px ${FONT}`; x.textAlign = 'center'; x.fillText(c, px + 25, 52); });
    });
    const flags = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.55), new THREE.MeshLambertMaterial({ map: flagT, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide }));
    flags.position.set(0, 2.15, -RZ + 0.08); grp.add(flags);
  }
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.4), new THREE.MeshBasicMaterial({ color: '#fbfcff', toneMapped: false }));
  lamp.position.set(0, H - 0.01, 0); grp.add(lamp);
  return { group: grp, lamp };
}
// 촛불 케이크: 흰 생크림, 딸기, 초 셋, 불꽃 (따뜻한 점광원)
function buildCake() {
  const cake = new THREE.Group(); cake.name = 'cake';
  const B = Boxes();
  B.add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 24).translate(0, 0.06, 0), '#fbf6ee');
  B.add(new THREE.CylinderGeometry(0.21, 0.21, 0.015, 24).translate(0, 0.0, 0), '#e9e4da');
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; B.add(new THREE.SphereGeometry(0.022, 8, 6).translate(Math.sin(a) * 0.14, 0.135, Math.cos(a) * 0.14), '#e5484d'); }
  for (const [x, z] of [[-0.05, 0.02], [0.05, 0.03], [0, -0.05]]) B.add(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6).translate(x, 0.16, z), ['#8ecae6', '#ffd166', '#ff8fab'][Math.round((x + 0.05) * 20) % 3]);
  cake.add(B.mesh(lam({ vertexColors: true })));
  const flameM = new THREE.MeshBasicMaterial({ color: '#ffcf6a', toneMapped: false });
  const flames = [];
  for (const [x, z] of [[-0.05, 0.02], [0.05, 0.03], [0, -0.05]]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), flameM); f.scale.y = 1.9; f.position.set(x, 0.215, z); cake.add(f); flames.push(f); }
  const light = new THREE.PointLight('#ffb054', 2.2, 4.5, 1.6); light.position.set(0, 0.35, 0); cake.add(light);
  return { cake, flames, light };
}

// ------------------------------------------------------------ 이야기
export async function runBirthday(g, inv) {
  const D = g.cine, st = g.story, s = g.s, cam = g.cam.camera;
  const [A, B, C] = inv.who;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.bond) st.bond(o.bond); if (o.lines) await say(o.lines); return o; };
  D.begin({ hour: 23 }); // 불 꺼진 방
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildRoom(s.name);
  R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true });
  R.lamp.visible = false;
  // 동기들: 안쪽에 둘러서 있다. 케이크는 명석(A)이 든다
  const crew = {};
  const spots = { [A]: [0, -RZ + 1.3], [B]: [-1.0, -RZ + 1.0], [C]: [1.0, -RZ + 1.0] };
  for (const id of inv.who) { const [x, z] = spots[id]; const ch = person(CAST[id].look, { x, z, bag: null }); faceTo(ch, 0, RZ); R.group.add(ch.root); crew[id] = ch; }
  const K = buildCake(); R.group.add(K.cake);
  const hold = () => { const p = crew[A].root.position; K.cake.position.set(p.x, 1.08, p.z + 0.32); };
  hold();
  crew[A].armL.rotation.x = crew[A].armR.rotation.x = -1.2;
  // 1인칭: 문을 열고 들어선다
  const eye = W(V(0, 1.6, RZ - 0.3));
  const fp = D.firstPerson(eye, { yaw: Math.PI, pitch: -0.08, look: true, yawR: 1.0, pitchR: [-0.5, 0.4] });
  let tt = 0;
  D.tick = (dt) => { tt += dt; for (const f of K.flames) f.scale.y = 1.7 + Math.sin(tt * 23 + f.position.x * 50) * 0.3; K.light.intensity = K.flames[0].visible ? 2.0 + Math.sin(tt * 17) * 0.25 : 0; hold(); };
  await D.fade(false, { ms: 1200 });
  await say([{ who: 'me', text: '(명석이가 과방에 뭘 두고 왔다더니… 왜 이렇게 깜깜하지?)' }]);
  // 케이크가 어둠 속에서 다가온다
  await D.caption('(생일 축하 노래)', { sub: '', ms: 0 });
  const a0 = crew[A].root.position.clone(), a1 = V(0, 0, RZ - 1.6); // 케이크와 명석이 얼굴이 한 화면에 들게 조금 떨어져 선다
  await D.tween(4200, (k) => { crew[A].root.position.lerpVectors(a0, a1, k); crew[A].root.position.y = Math.abs(Math.sin(k * 18)) * 0.03; });
  D.hideCaption();
  await D.moveEye(eye.clone().add(V(0, -0.05, 0)), { pitch: -0.3, ms: 900 });
  await say([{ who: A, text: `${s.name}, 생일 축하해!!` }, { who: B, text: '서프라이즈~!! 🎉 놀랐지?' }, { who: C, text: '빨리 소원 빌어! 초 녹는다 ㅋㅋ' }]);
  await choose([
    { label: '이번 학기 올 A+!', lines: [{ who: B, text: '그건 소원이 아니라 각오 아니야? ㅋㅋ' }] },
    { label: '우리 졸업할 때까지 친하게!', bond: { [A]: 1, [B]: 1, [C]: 1 }, lines: [{ who: A, text: '…야 그런 건 속으로 빌어야지 ㅠㅠ' }] },
    { label: '(조용히 눈을 감는다)' },
  ]);
  await D.blink({ hold: 900 });
  // 촛불 끄기: 한 번 누르면 후—
  const el = $('mt-game') || ($('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>'), $('mt-game'));
  el.innerHTML = `<b>촛불을 꺼요!</b><small>${g.input.isTouch ? '화면을 눌러 후—' : 'Space · Enter 로 후—'}</small>`;
  el.classList.remove('hidden');
  await new Promise((done) => { const off = press(() => { off(); done(); }); setTimeout(() => { off(); done(); }, 8000); });
  el.classList.add('hidden');
  for (const f of K.flames) f.visible = false;
  await wait(900);
  // 불이 켜지고 박수
  R.lamp.visible = true; g.viewHour = 12.5;
  await D.flash();
  for (const ch of Object.values(crew)) ch.armL.rotation.x = ch.armR.rotation.x = -1.4;
  crew[A].armL.rotation.x = crew[A].armR.rotation.x = -1.2;
  await say([{ who: B, text: '와아아 👏👏👏' }, { who: C, text: `${s.name} 스무 살(?) 축하해 ㅋㅋㅋ` }]);
  // 케이크에 얼굴 (아이디어.md "생일 컨텐츠에 케이크 얼굴에 맞기", 사용자 2026-12-10): B 가 몰래 뒤로 와서 머리를 꾹 민다
  //   → 1인칭 눈이 케이크로 훅 → 화면이 생크림으로 덮였다 걷힘 → 내 얼굴에 크림이 끝까지(단체 사진까지) 남는다
  await say([{ who: A, text: '자, 케이크 냄새 한번 맡아 봐 ㅋㅋ' }, { who: 'me', text: '(…다들 왜 웃지?)' }]);
  const b0 = crew[B].root.position.clone(), b1 = V(-0.45, 0, RZ - 0.05);
  await D.tween(1000, (k) => { crew[B].root.position.lerpVectors(b0, b1, k); crew[B].root.position.y = Math.abs(Math.sin(k * 12)) * 0.03; });
  await say([{ who: B, text: '하나, 둘, 셋!' }]);
  await D.moveEye(W(V(0, 1.32, RZ - 1.12)), { pitch: -1.1, ms: 260 });
  D.shake(0.2);
  const CREAM = 'radial-gradient(circle at 34% 40%, #ff8fab 0 3%, transparent 4%), radial-gradient(circle at 50% 52%, #fffdf8 40%, #efe3cc)'; // 생크림 (딸기 한 점)
  await D.fade(true, { color: CREAM, ms: 80 });
  // 크림에 덮인 동안 3인칭으로: 내 얼굴 가까이
  fp.look = false; D.fp = null;
  const me = person(s.look, { x: 0, z: RZ - 0.4, bag: null }); faceTo(me, 0, -RZ); R.group.add(me.root);
  const cream = Boxes(); // 얼굴(몸 메시의 머리, 앞은 +z)에 묻은 크림 덩이
  for (const [x, y, z, r, sx, sy, sz] of [[0, 1.61, 0.165, 0.1, 1.1, 0.8, 0.45], [-0.1, 1.64, 0.14, 0.06, 1, 1, 0.6], [0.1, 1.64, 0.14, 0.06, 1, 1, 0.6], [0.04, 1.76, 0.15, 0.045, 1, 1, 0.6], [0, 1.67, 0.2, 0.035, 1, 1, 1], [0.02, 1.5, 0.15, 0.04, 1, 1.3, 0.6]])
    cream.add(new THREE.SphereGeometry(r, 12, 8).scale(sx, sy, sz).translate(x, y, z), '#fffaf0');
  cream.add(new THREE.SphereGeometry(0.022, 8, 6).translate(0.12, 1.6, 0.17), '#e5484d'); // 볼에 붙은 딸기
  me.body.add(cream.mesh(lam({ vertexColors: true, emissive: '#5c574f' }))); // 얼굴 그늘에서도 하얀 생크림으로 보이게
  faceTo(crew[B], 0, 0); K.cake.scale.y = 0.7; // 케이크엔 얼굴 자국
  crew[A].root.position.set(0.95, 0, RZ - 1.85); faceTo(crew[A], 0, RZ); // 명석이는 케이크를 든 채 옆으로 (카메라 자리를 비운다)
  // 얼굴과 어깨가 같이 들게 한 걸음 떨어져서 (얼굴에 붙으면 크림 덩이만 화면에 가득했다)
  D.frame(W(V(0.32, 1.6, RZ - 1.45)), W(V(-0.1, 1.5, RZ - 0.4)));
  await D.caption('(퍽!)', { ms: 900 });
  D.shake(0);
  await D.fade(false, { color: CREAM, ms: 1400 });
  await say([{ who: C, text: 'ㅋㅋㅋㅋㅋ 얼굴 봐 진짜 ㅋㅋㅋ' }, { who: B, text: '생크림 팩 서비스야~ 피부 좋아진대 ㅋㅋ' }, { who: 'me', text: '(코에 생크림이 들어갔다…)' }]);
  // 눈물: 크림 묻은 얼굴 그대로, 화면이 살짝 번진다
  D.blur(1.4);
  await say([{ who: 'me', text: '(…눈물이 핑 돈다)' }, { who: 'me', text: '고마워, 진짜로.' }, { who: B, text: '야 우는 거야?? ㅋㅋㅋ 사진 찍자 사진!' }]);
  D.blur(0);
  // 단체 사진: 모두 문 쪽(사진기)을 본다
  me.root.position.set(0, 0, -RZ + 1.5); faceTo(me, 0, RZ);
  const line = [[A, -0.7], [B, 0.7], [C, 1.3]];
  for (const [id, x] of line) { crew[id].root.position.set(x, 0, -RZ + 1.5); faceTo(crew[id], 0, RZ); crew[id].armR.rotation.x = -2.7; crew[id].armL.rotation.x = -0.3; }
  K.cake.position.set(0, 0.46, -RZ + 1.75); D.tick = null;
  D.frame(W(V(0, 1.5, RZ - 0.9)), W(V(0.2, 1.1, -RZ + 1.5)));
  await wait(1300);
  await takePhoto(g, `🎂 ${s.name} 생일`);
  await D.fade(true, { ms: 900 });
  g.advance(90);
  D.end();
  await D.fade(false, { ms: 800 });
  st.bond(Object.fromEntries(inv.who.map((id) => [id, 1])));
  g.gainXP(g.boost ? g.boost(40) : 40);
  g.toast('🎂 최고의 생일!', 'gold');
  return { blackout: false, photo: true };
}
