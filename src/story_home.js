// 본가 평택 (docs/구현계획.md A '본가 평택', 5단계 여름방학): 방학 고르기(story_end.js)에서 연다
//   회기역에서 1호선 창밖 (아파트 → 들판) → 평택 동네 세트 (분식집, 모교 교문, 놀이터) → 고등학교 친구 넷과 선생님
//   친구·선생님 이름은 아이디어.md (실명 사용은 6장 1번에서 괜찮다고 함). 대사는 지어낸 추억 없이 일반적인 말로 썼다
import * as THREE from 'three';
import { Boxes, canvasTex } from './set_hall.js';
import { randomLook } from './figure.js';
import { takePhoto } from './photo.js';
import { person, faceTo, buildTrain } from './story_mt.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
const FRIENDS = ['김성현', '김우석', '이승하', '진영민'], TEACHER = '김선호 선생님';

// 1호선 창밖: 아파트 단지가 이어지다 들판과 비닐하우스 (한 장을 가로로 흘린다)
function line1Tex() {
  const t = canvasTex(2048, 512, (x, W, H) => {
    const sky = x.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, '#8fc0ec'); sky.addColorStop(1, '#eef3f4');
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) { // 아파트 (왼쪽 반)
      const px = i * 58 + (i % 3) * 7, h = 150 + (i * 37) % 110, w = 44;
      x.fillStyle = ['#d9d6cf', '#c9ccd1', '#e3ddd2'][i % 3]; x.fillRect(px, 360 - h, w, h);
      x.fillStyle = 'rgba(70,90,110,.45)'; for (let yy = 360 - h + 8; yy < 352; yy += 12) for (let xx = px + 5; xx < px + w - 6; xx += 9) x.fillRect(xx, yy, 5, 5);
    }
    x.fillStyle = '#7aa04f'; x.fillRect(W * 0.52, 300, W * 0.48, 80); // 논 (오른쪽 반)
    for (let i = 0; i < 9; i++) { const px = W * 0.56 + i * 92; x.fillStyle = '#eef2ee'; x.beginPath(); x.ellipse(px, 330, 38, 18, 0, Math.PI, 0); x.fill(); } // 비닐하우스
    x.fillStyle = '#6e8f4a'; x.fillRect(0, 360, W, 40); x.fillStyle = '#5f6366'; x.fillRect(0, 400, W, H - 400); // 둑, 선로 옆
    for (let i = 0; i < 26; i++) { const px = (i / 26) * W + 10; x.fillStyle = '#4a4a44'; x.fillRect(px, 300, 4, 110); x.fillRect(px - 10, 304, 24, 3); } // 전철 기둥
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
function sign(text, bg, fg, w = 512, h = 128, size = 64) {
  return new THREE.MeshBasicMaterial({ map: canvasTex(w, h, (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = fg; x.font = `800 ${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 4); }), toneMapped: false });
}
// 평택 동네: 길(x 방향) 북쪽에 분식집·가게, 남쪽에 모교 교문과 놀이터
function buildTown(look) {
  const grp = new THREE.Group(); grp.name = '평택 고향 동네 (세트)';
  const B = Boxes();
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(300, 0.1, 300, 0, -0.05, 0, '#7d8a5c'); B.box(160, 0.06, 8, 0, 0.0, 0, '#5a5c60'); // 땅, 길
  for (const s of [-1, 1]) B.box(160, 0.15, 2.6, 0, 0.05, s * 5.3, '#a7a29a'); // 인도
  // 북쪽 가게 줄 (분식집 가운데)
  const shops = [['세탁', '#3f6fa0'], ['문구', '#4f8a3a'], ['분식', '#d2452f'], ['PC방', '#2b2f6a'], ['미용실', '#a0507a']];
  shops.forEach(([t, c], i) => {
    const x = -24 + i * 12;
    B.box(11, 7, 9, x, 3.5, -11.1, ['#e5dccb', '#d5d0c6', '#efe6d3'][i % 3]); B.box(10, 2.6, 0.1, x, 1.3, -6.55, '#30343a');
    add(new THREE.PlaneGeometry(8, 1.4), sign(t === '분식' ? '떡볶이 · 순대 · 튀김' : t, c, '#fff'), x, 3.4, -6.5);
  });
  B.box(4, 0.06, 1.6, 0, 0.75, -5.1, '#c9c3b5'); B.box(0.06, 0.75, 0.06, -1.8, 0.37, -5.1, '#777'); B.box(0.06, 0.75, 0.06, 1.8, 0.37, -5.1, '#777'); // 분식집 앞 테이블
  // 남쪽: 교문 (기둥 둘 + 글씨), 담장, 학교 건물
  for (const sx of [-1, 1]) { B.box(1.2, 3.2, 1.2, -12 + sx * 4, 1.6, 8.5, '#b9b2a6'); B.box(14, 1.8, 0.4, -12 + sx * 11, 0.9, 8.5, '#c7bfb2'); }
  B.box(40, 12, 14, -12, 6, 30, '#e2dccf'); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) B.box(2.6, 1.6, 0.1, -29 + i * 4.3, 3 + j * 3.4, 22.95, '#5b7790');
  add(new THREE.PlaneGeometry(3.2, 0.8), sign('고등학교', '#3a3d44', '#f2f2f0', 512, 128, 72), -16.0, 2.4, 7.88).rotation.y = Math.PI;
  // 놀이터 (교문 동쪽): 미끄럼틀, 그네
  B.box(20, 0.08, 14, 16, 0.02, 14, '#c9a97a'); // 모래
  B.box(2, 2, 2, 12, 1, 12, '#e8b13a'); B.box(1.2, 0.1, 4.4, 12, 1.0, 15.0, '#d2452f'); // 미끄럼틀
  for (const x of [18, 23]) { B.box(0.15, 2.6, 0.15, x, 1.3, 11, '#3f6fa0'); B.box(0.15, 2.6, 0.15, x, 1.3, 14, '#3f6fa0'); }
  B.box(5.3, 0.15, 0.15, 20.5, 2.6, 11, '#3f6fa0'); B.box(5.3, 0.15, 0.15, 20.5, 2.6, 14, '#3f6fa0');
  grp.add(B.mesh(lam({ vertexColors: true })));
  const swings = [];
  for (const z of [12, 13]) { const s = new THREE.Group(); s.position.set(20.5, 2.6, z); const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.25), lam({ color: '#222' })); seat.position.y = -2.0; s.add(seat); for (const dx of [-0.22, 0.22]) { const rope = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.0, 0.02), lam({ color: '#999' })); rope.position.set(dx, -1.0, 0); s.add(rope); } s.rotation.y = Math.PI / 2; grp.add(s); swings.push(s); }
  // 나무, 먼 아파트
  for (let i = 0; i < 14; i++) { const x = -60 + i * 9, z = i % 2 ? -18 : 20; const tr = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), lam({ color: '#4f7a3a' })); tr.position.set(x, 4, z + (i % 3) * 2); grp.add(tr); }
  for (let i = 0; i < 8; i++) { const h = 30 + (i % 3) * 8; const o = new THREE.Mesh(new THREE.BoxGeometry(14, h, 10), lam({ color: '#d8d4cc' })); o.position.set(-70 + i * 20, h / 2, -80); grp.add(o); }
  // 사람: 나, 친구 넷, 선생님
  let r0 = 77; const rr = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  const me = person({ ...look, bag: null }, { x: 0, z: -2.4, bag: null });
  const fr = FRIENDS.map((n, i) => person({ ...randomLook(rr), bag: null }, { x: [-1.4, -0.5, 0.6, 1.5][i], z: -4.2 + (i % 2) * 0.3, bag: null }));
  const tLook = { ...randomLook(rr), outer: 2, shirt: '#e9e7e1', inner: '#e9e7e1', pants: '#2a2d33', hair: '#2a2a2a', skirt: false, bag: null };
  const teacher = person(tLook, { x: -12, z: 10.5, bag: null });
  for (const ch of fr) faceTo(ch, 0, -2.4);
  faceTo(me, 0, -4.2); faceTo(teacher, -12, 0);
  for (const ch of [me, ...fr, teacher]) grp.add(ch.root);
  return { group: grp, me, fr, teacher, swings };
}

export async function runHome(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.lines) await say(o.lines); return o; };
  const [F1, F2, F3, F4] = FRIENDS;
  g.player.setRiding(false);
  D.begin({ hour: 13.5 });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  // 1. 1호선 (나 혼자, 맞은편엔 모르는 사람들)
  let r0 = 9; const rr = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  const T = buildTrain([0, 1, 2].map((i) => ({ id: `p${i}`, look: randomLook(rr) })), { tex: line1Tex(), seat: '#3b5f8f', name: '1호선 안 (평택 가는 길 세트)' });
  T.group.position.copy(base);
  D.setPiece(T.group, { hideWorld: true });
  g.player.obj.visible = false;
  const fp = D.firstPerson(W(V(0, 1.18, 1.0)), { yaw: Math.PI, pitch: -0.04, look: true, yawR: 1.2, pitchR: [-0.4, 0.4] });
  let tt = 0;
  D.tick = (dt) => { tt += dt; for (const t of T.scroll) t.offset.x += dt * 0.05; fp.eye.y = W(V(0, 1.18, 0)).y + Math.sin(tt * 9) * 0.004; };
  await D.fade(false, { ms: 900 });
  await D.caption('1호선 · 회기 → 평택', { sub: '약 두 시간. 창밖이 아파트에서 들판으로 바뀐다', ms: 2600 });
  st.phone({ from: F1, text: '평택역 도착하면 연락해! 다들 학교 앞 분식집에 모여 있음 ㅋㅋ', ms: 5000 });
  await wait(3600);
  await say([{ who: 'me', text: '(학기 중엔 정신없어서 한 번도 못 내려갔네.)' }]);
  await D.fade(true, { ms: 800 });
  // 2. 동네: 분식집 앞에서 친구 넷
  const R = buildTown(s.look); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true, keepSky: true });
  fp.look = false; D.fp = null;
  g.viewHour = 16.2;
  D.frame((t) => W(V(-6 + t * 0.2, 2.6, 5.5)), W(V(0, 1.2, -3.4)));
  let swing = false;
  D.tick = (dt) => { tt += dt; if (swing) R.swings.forEach((sw, i) => { sw.rotation.z = Math.sin(tt * 2.2 + i) * 0.45; }); };
  await D.fade(false, { ms: 1000 });
  await D.caption('평택 · 고향 동네', { sub: '모교 앞 분식집', ms: 2400 });
  D.frame(W(V(1.2, 1.7, -0.6)), W(V(0, 1.4, -4.1)));
  await say([
    { who: F1, text: `와 ${s.name} 왔다!! 서울 사람 다 됐네 ㅋㅋ` },
    { who: F2, text: '대학 생활 어때? 캠퍼스 넓어?' },
  ]);
  await choose([
    { label: '산 밑이라 오르막이 장난 아니야', lines: [{ who: F3, text: 'ㅋㅋㅋ 다리 튼튼해지겠다. 그래도 학교 예쁘더라, 사진 봤어.' }] },
    { label: '동기들이랑 매일 놀러 다녀', lines: [{ who: F4, text: '부럽다… 우리 학교는 과제만 하다 학기 끝났어 ㅠ' }] },
    { label: '시험이 생각보다 빡세더라', lines: [{ who: F3, text: '다 똑같구나 ㅋㅋ 그래도 방학이다! 떡볶이 먹자.' }] },
  ]);
  await say([{ who: F2, text: '여기 떡볶이 맛 그대로다. 이 맛에 내려오는 거지.' }]);
  // 3. 교문 앞: 선생님
  await D.fade(true, { ms: 600 });
  R.me.root.position.set(-12, 0, 6.6); R.fr.forEach((ch, i) => ch.root.position.set(-13.6 + i * 0.9, 0, 5.4 - (i % 2) * 0.4));
  faceTo(R.me, -12, 10.5); R.fr.forEach((ch) => faceTo(ch, -12, 10.5));
  R.teacher.root.position.set(-12, 0, 8.0); faceTo(R.teacher, -12, 6.6);
  D.frame(W(V(-14.2, 1.8, 4.6)), W(V(-12, 1.5, 7.6)));
  await D.fade(false, { ms: 700 });
  await say([
    { who: TEACHER, text: `어? ${s.name} 아니냐! 대학 가더니 얼굴이 좋아졌네.` },
    { who: TEACHER, text: '학교는 다닐 만하니? 수업은 따라갈 만하고?' },
  ]);
  await choose([
    { label: '네! 동기들도 좋고 재밌어요', lines: [{ who: TEACHER, text: '그래, 그게 제일이다. 사람 남는 게 대학이야.' }] },
    { label: '공부가 어렵긴 한데 해 볼 만해요', lines: [{ who: TEACHER, text: '처음엔 다 그래. 꾸준히만 하면 된다. 선생님은 걱정 안 한다.' }] },
  ]);
  await say([{ who: TEACHER, text: '다음엔 후배들한테 대학 이야기 좀 해 주러 와라. 다들 궁금해하더라.' }, { who: 'me', text: '네, 꼭 올게요!' }]);
  // 4. 놀이터 노을: 그네, 사진
  await D.fade(true, { ms: 700 });
  g.viewHour = 18.9;
  R.teacher.root.visible = false;
  R.me.root.position.set(19.5, 0, 9.3); R.fr.forEach((ch, i) => ch.root.position.set(17.6 + i * 1.0, 0, 9.0 + (i % 2) * 0.4));
  for (const ch of [R.me, ...R.fr]) { faceTo(ch, 19.5, 0); ch.armR.rotation.x = -2.7; }
  swing = true;
  D.frame((t) => W(V(19.6 + Math.sin(t * 0.2) * 0.6, 1.6, 4.2 + t * 0.05)), W(V(19.6, 1.4, 10)));
  await D.fade(false, { ms: 900 });
  await say([{ who: F4, text: '다음 방학에도 꼭 내려와. 이번엔 우리가 서울 놀러 갈게!' }]);
  await takePhoto(g, '🏠 평택 · 고향 친구들');
  await D.fade(true, { ms: 900 });
  await D.caption('며칠 뒤', { sub: '다시 서울로. 다음 학기도 힘내자', ms: 1800 });
  D.end();
  await D.fade(false, { ms: 700 });
  s.energy = s.maxEnergy;
  g.gainXP(g.boost ? g.boost(40) : 40);
  g.toast('🏠 평택 다녀왔어요! 체력이 가득 찼어요', 'gold');
}
