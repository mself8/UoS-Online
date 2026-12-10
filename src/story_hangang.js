// 수업 째고 한강 (docs/구현계획.md B '수업 째고 한강', 3단계 4월): 벚꽃 철 단톡방 번개 "오후 수업 째고 한강 갈 사람?" → 콜 →
//   오후 3시 회기역 → 뚝섬한강공원 (돗자리, 배달존에서 치킨 받기, 한강 라면, 강 건너 야경) → 밤 9시 반 회기역.
//   그동안 있던 수업은 결석이 된다 (출석이 수업의 3/4보다 적으면 F, exam.js).
// 언제: 봄 학기 6주차 수요일 (게임 날짜 4월 8일, 서울 벚꽃 철) 낮에 단톡방 초대 (chat.js). 한 학기에 한 번
// 출처
//   한강공원은 배달 오토바이가 공원 안으로 못 들어와서, 정해진 '배달존'에서 음식을 받는다. 뚝섬은 뚝섬 나들목 앞·안내센터 앞 등 (서울시 미디어허브, 한강사업본부 2026)
//   뚝섬한강공원 앞 7호선 역 이름은 '자양(뚝섬한강공원)'. 회기에서 경의중앙선으로 상봉, 7호선으로 갈아타 약 30분 (어림)
//   강 건너는 청담동. 7호선 전철은 청담대교 아래층으로 한강을 건넌다
//   1인 계산(치킨·라면 N빵)은 게임 값 (어림)
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { takePhoto } from './photo.js';
import { person, faceTo } from './story_mt.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const won = (n) => `₩${Math.round(n).toLocaleString('ko-KR')}`;
const lam = (o) => new THREE.MeshLambertMaterial(o);
export const HANGANG = { week: 6, wd: 2, hour: 15, cost: 9000, place: 'hoegi' };
export const hangangDay = (term) => term * 112 + (HANGANG.week - 1) * 7 + HANGANG.wd;

let seed = 23;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ------------------------------------------------------------ 세트: 뚝섬한강공원 잔디밭. 강은 남쪽(+z), 강 건너 청담동
function buildPark(people) {
  const grp = new THREE.Group(); grp.name = '뚝섬한강공원 (한강 세트)';
  const B = Boxes();
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(900, 0.1, 120, 0, -0.05, -40, '#6f8a4a'); // 잔디
  B.box(900, 0.06, 4, 0, 0.0, 14, '#b8b0a2'); // 강변 자전거길·산책로
  B.box(900, 0.06, 1.2, 0, 0.01, 12.2, '#3f6fa8');
  B.box(900, 1.2, 3, 0, -0.6, 17.5, '#9a958a'); // 호안 계단
  // 벚나무 줄 (분홍 꽃 덩어리), 가로등
  for (let i = 0; i < 26; i++) {
    const x = -90 + i * 7 + rnd() * 2, z = -6 - rnd() * 3;
    B.add(new THREE.CylinderGeometry(0.12, 0.18, 2.6, 6).translate(x, 1.3, z), '#5a4636');
    for (let k = 0; k < 4; k++) B.add(new THREE.IcosahedronGeometry(1.3 + rnd() * 0.7, 1).translate(x + (rnd() - 0.5) * 2, 3.1 + rnd() * 0.9, z + (rnd() - 0.5) * 2), k % 3 ? '#f3c9d6' : '#e9b2c4');
  }
  for (let x = -80; x <= 80; x += 16) { B.box(0.12, 4.2, 0.12, x, 2.1, 11, '#3a3f44'); B.box(0.8, 0.12, 0.3, x + 0.3, 4.2, 11, '#3a3f44'); }
  grp.add(B.mesh(lam({ vertexColors: true })));
  const lampM = new THREE.MeshBasicMaterial({ color: '#fff1c8', toneMapped: false });
  for (let x = -80; x <= 80; x += 16) add(new THREE.BoxGeometry(0.6, 0.05, 0.22), lampM, x + 0.4, 4.13, 11).name = 'street lamp';
  // 한강 (폭 약 1km), 물결 반짝임
  const water = add(new THREE.PlaneGeometry(1600, 1000).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#3d6680', shininess: 80, specular: '#a9c4d6' }), 0, -0.9, 520);
  water.name = 'river';
  // 강 건너 청담동: 높은 건물 줄, 창 불빛 그림 (밤에 켜진다)
  const winTex = canvasTex(256, 512, (x, W, H) => {
    x.fillStyle = '#1b2230'; x.fillRect(0, 0, W, H);
    for (let r = 8; r < H; r += 18) for (let c = 8; c < W; c += 22) { x.fillStyle = Math.random() < 0.55 ? ['#ffd98a', '#fff0c8', '#cfe6ff'][Math.floor(Math.random() * 3)] : '#2a3446'; x.fillRect(c, r, 14, 10); }
  });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const dayM = lam({ color: '#9aa6b2' }), nightM = new THREE.MeshBasicMaterial({ map: winTex, color: '#000', toneMapped: false });
  const city = new THREE.Group(); city.name = 'skyline'; grp.add(city);
  for (let i = 0; i < 60; i++) {
    const w = 18 + rnd() * 30, h = 20 + rnd() * (i % 7 === 0 ? 140 : 70), d = 18 + rnd() * 20, x = -700 + i * 24 + rnd() * 10, z = 1040 + rnd() * 160;
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 30, uv.getY(k) * h / 40);
    const m = new THREE.Mesh(g, [dayM, dayM, dayM, dayM, nightM, nightM]); m.position.set(x, h / 2 - 0.9, z); city.add(m);
  }
  // 청담대교: 강을 가로지르는 두 층 다리 (위 차도, 아래 7호선), 교각
  const BB = Boxes(), BX = 120;
  BB.box(16, 1.2, 1060, BX, 14, 530, '#b9bcbf'); BB.box(12, 1.0, 1060, BX, 7.5, 530, '#a7abaf');
  for (let z = 30; z < 1060; z += 70) BB.box(10, 16, 4, BX, 6, z, '#9da1a5');
  for (const s of [-1, 1]) BB.box(0.2, 1.0, 1060, BX + s * 7.9, 15.1, 530, '#d0d3d6');
  grp.add(BB.mesh(lam({ vertexColors: true })));
  const train = new THREE.Group(); train.name = 'line7';
  const tB = Boxes();
  for (let k = 0; k < 6; k++) tB.box(3.0, 3.2, 19, 0, 0, -k * 20, '#e6e9ec');
  train.add(tB.mesh(lam({ vertexColors: true })));
  const tw = new THREE.MeshBasicMaterial({ color: '#fff4d6', toneMapped: false });
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(16, 0.9), tw); w.rotation.y = s * Math.PI / 2; w.position.set(s * 1.52, 0.4, -k * 20); train.add(w); }
  train.position.set(BX, 9.6, -200); grp.add(train);
  // 돗자리 (줄무늬 그림), 치킨 상자·라면 그릇은 나중에 보인다, 휴대용 등불
  const matT = canvasTex(256, 256, (x, W, H) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f1e6' : '#4f8fd6'; x.fillRect(0, i * H / 8, W, H / 8); } x.strokeStyle = '#2f5f9a'; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); });
  add(new THREE.PlaneGeometry(3.2, 2.6).rotateX(-Math.PI / 2), lam({ map: matT }), 0, 0.02, 0);
  const box = new THREE.Group(); box.name = 'chicken';
  const cb = Boxes();
  cb.box(0.42, 0.12, 0.42, 0, 0.06, 0, '#f2c14e'); cb.box(0.36, 0.02, 0.36, 0, 0.125, 0, '#c4772f');
  for (let i = 0; i < 9; i++) cb.add(new THREE.IcosahedronGeometry(0.05, 0).translate(-0.12 + (i % 3) * 0.12, 0.15, -0.12 + Math.floor(i / 3) * 0.12), '#b5651d');
  box.add(cb.mesh(lam({ vertexColors: true }))); box.position.set(0.15, 0.02, 0.1); box.visible = false; grp.add(box);
  const ramen = new THREE.Group(); ramen.name = 'ramen';
  for (const [x, z] of [[-0.55, -0.35], [0.6, -0.4]]) { const rb = Boxes(); rb.add(new THREE.CylinderGeometry(0.1, 0.07, 0.1, 14).translate(x, 0.07, z), '#f4f2ee'); rb.add(new THREE.CylinderGeometry(0.095, 0.095, 0.01, 14).translate(x, 0.12, z), '#c9772f'); ramen.add(rb.mesh(lam({ vertexColors: true }))); }
  ramen.visible = false; grp.add(ramen);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 10), new THREE.MeshBasicMaterial({ color: '#ffe0a0', toneMapped: false }), -1.2, 0.13, 0.9).name = 'lantern';
  // 사람: 돗자리 둘레에 앉아 강을 본다 (나는 가운데 뒤)
  const heads = {}, chars = {};
  const seats = [[0, -0.9], [-1.1, -0.4], [1.1, -0.4], [-0.9, 0.7], [0.9, 0.7]];
  people.forEach((p, i) => {
    const [x, z] = seats[i % seats.length];
    const ch = person(p.look, { x, y: SIT_DROP - 0.42, z, bag: null }); faceTo(ch, x * 0.3, 1.6);
    sit(ch); ch.armL.rotation.x = ch.armR.rotation.x = -0.6;
    grp.add(ch.root); heads[p.id] = V(x, 0.8, z); chars[p.id] = ch;
  });
  return { group: grp, heads, chars, box, ramen, train, city, nightM };
}

// ------------------------------------------------------------ 이야기
export async function runHangang(g, inv) {
  const D = g.cine, st = g.story, s = g.s, cam = g.cam.camera;
  const [A, B, C] = inv.who;
  const people = [{ id: 'me', look: s.look }, ...inv.who.map((id) => ({ id, look: CAST[id].look }))];
  const S = { focus: null, fix: null, heads: {}, center: V(0, 0, 0) };
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); for (const L of lines) { S.focus = L.who; await st.runLines([L]); } $('st-sub').classList.add('hidden'); S.focus = null; };
  const choose = async (opts) => {
    $('st-sub').classList.remove('hidden'); S.focus = 'me';
    const o = await st.ask(opts);
    $('st-sub').classList.add('hidden');
    if (o.bond) st.bond(o.bond);
    if (o.lines) await say(o.lines);
    return o;
  };
  // 오늘 이 시간 동안 빠지는 수업 (지금부터 밤 9시 반 사이에 시작하는 것)
  const wd = g.day % 7, m0 = Math.floor(g.minuteOfDay), back = 21.5 * 60;
  const skipped = (s.tt?.list || []).filter((e) => !e.done && e.days.some((x) => x.d === wd && x.s + 15 >= m0 && x.s < back) && e.last !== `${g.day}:${e.days.find((x) => x.d === wd)?.s}`);
  D.begin();
  await D.fade(true);
  g.viewHour = 15.2; if (g.scene.fog) [g.scene.fog.near, g.scene.fog.far] = [200, 1500]; // 낮·안개는 화면이 다 덮인 뒤에 (begin 에 주면 어두워지는 동안 캠퍼스가 한낮으로 번쩍였다. 밤에 오면 특히, 사용자 2026-12-10 "아직 한강 컨텐츠 화면 전환 오류 많은 듯")
  await D.caption('회기역 → 자양(뚝섬한강공원)역', { sub: '경의중앙선 상봉 환승, 7호선 · 약 30분', ms: 2200 });
  const P0 = g.player.pos, R = buildPark(people), base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z);
  R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true, keepSky: true });
  g.player.obj.visible = false;
  const W = (v) => v.clone().add(base);
  S.heads = Object.fromEntries(Object.entries(R.heads).map(([k, v]) => [k, W(v)]));
  S.center = W(V(0, 0.4, 0));
  // 카메라: 말하는 사람을 비추고, 아니면 돗자리 뒤에서 강 쪽을 본다
  const cp = V(0, 0, 0), cl = V(0, 0, 0), tp = V(0, 0, 0), tl = V(0, 0, 0);
  let first = true;
  D.shot((dt, t) => {
    const h = S.focus && S.focus !== 'me' && S.heads[S.focus];
    if (S.fix) { tp.copy(S.fix[0]); tl.copy(S.fix[1]); }
    else if (h) { tp.set(base.x - (h.x - base.x) * 0.85, h.y + 0.35, base.z + 2.4); tl.copy(h); } // 말하는 사람을 돗자리 건너편 앞에서 (같은 쪽 앞에서 비추면 뒷줄 왼쪽 사람이 앞줄 사람에 가렸다, 사용자 2026-12-10 "아직 한강 컨텐츠 화면 전환 오류 많은 듯"). 장면 기준 좌표 (지도 좌표에 곱하면 수십 m 밖으로 빠졌다, 사용자 2026-12-07 "너무 크게 줌아웃")
    else { const a = Math.sin(t * 0.08) * 0.5; tp.set(base.x + Math.sin(a) * 4.2, base.y + 2.1, base.z - 4.0); tl.set(base.x + Math.sin(a) * 6, base.y + 1.2, base.z + 12); }
    // 카메라가 1m 넘게 옮겨 가야 하면 (돗자리 뒤 ↔ 말하는 사람 앞, 말하는 사람끼리, 야경 → 사람, 사진 자리) 미끄러지지 않고 바로 자른다.
    // 자리와 볼 곳을 같이 옮기면 카메라가 사람들 사이를 지나며 바닥·강을 잠깐 봤고, 단체 사진이 강 쪽으로 찍혔다 (사용자 2026-12-10 "아직 한강 컨텐츠 화면 전환 오류 많은 듯")
    const k = first || cp.distanceTo(tp) > 1 ? 1 : 1 - Math.exp(-dt * 2.2); first = false;
    cp.lerp(tp, k); cl.lerp(tl, k); cam.position.copy(cp); cam.lookAt(cl);
  });
  // 7호선이 가끔 다리를 건넌다. 해가 지면 강 건너 창에 불이 켜진다
  let tt = 0;
  D.tick = (dt) => {
    tt += dt; R.train.position.z = -200 + ((tt * 28) % 1500);
    const night = Math.min(1, Math.max(0, (g.viewHour - 18.6) / 1.2));
    R.nightM.color.setScalar(night);
  };
  await D.fade(false, { ms: 1100 });
  await D.caption('뚝섬한강공원', { sub: '벚꽃 아래 돗자리', ms: 2200 });
  await say([
    { who: A, text: '와… 날씨 미쳤다. 오길 진짜 잘했다.' },
    { who: B, text: '근데 우리 오후 수업 짼 거 출석 깎이는 거 알지? 출석이 3/4 안 되면 F래.' },
  ]);
  await choose([
    { label: '오늘 하루만! 다음부턴 꼭 들을게', bond: { [B]: 1 }, lines: [{ who: B, text: 'ㅋㅋ 그래, 오늘만이다.' }] },
    { label: '…지금이라도 돌아갈까?', bond: { [A]: 1 }, lines: [{ who: A, text: '이미 늦었어 ㅋㅋㅋ 즐기자!' }] },
  ]);
  // 배달: 한강공원은 오토바이가 못 들어와서 배달존에서 받는다
  await say([
    { who: C, text: '치킨 시켰어! 근데 한강공원은 오토바이가 못 들어와서 배달존에서 받아야 돼.' },
    { who: C, text: '뚝섬 나들목 앞 배달존. 같이 가자!' },
  ]);
  await D.fade(true, { ms: 600 });
  await D.caption('배달존', { sub: '"치킨 시키신 분~"', ms: 1600 });
  R.box.visible = true;
  g.viewHour = 17.6;
  D.timeLapse(17.6, 19.8, 16000);
  await D.fade(false, { ms: 700 });
  await say([{ who: A, text: '치킨 왔다!! 한강엔 역시 치킨이지.' }]);
  const o = await choose([{ label: '한강 라면도 먹자!', ramen: true }, { label: '치킨이면 충분해' }]);
  if (o.ramen) {
    await say([{ who: B, text: '편의점 즉석 라면 기계! 물 붓고 버튼 누르면 끓여 줘.' }]);
    R.ramen.visible = true;
    await say([{ who: 'me', text: '(후루룩) …한강에서 먹으니까 두 배로 맛있다.' }]);
  }
  await wait(1500);
  // 해 지고 강 건너 불빛
  S.fix = [W(V(0.4, 1.6, -3.2)), W(V(40, 30, 900))];
  await wait(5200);
  await say([{ who: C, text: '와 야경 봐… 강 건너 불 다 켜졌어.' }, { who: A, text: '저 다리 아래로 7호선 지나간다! 우리 저거 타고 왔잖아.' }]);
  S.fix = null;
  await say([{ who: B, text: '오늘 기념으로 사진!' }]);
  S.fix = [W(V(0, 2.2, 3.0)), W(V(0, 0.8, -0.2))]; // 선 사람 손높이에서 조금 내려다본다 (앉은 눈높이에서 찍으면 뒷줄 왼쪽 친구가 앞줄 친구에 가려 사진에 안 나왔다, 사용자 2026-12-10 "아직 한강 컨텐츠 화면 전환 오류 많은 듯")
  for (const ch of Object.values(R.chars)) faceTo(ch, 0, 3.0);
  for (const [id, ch] of Object.entries(R.chars)) if (id !== 'me') ch.armR.rotation.x = -2.7;
  await wait(1300);
  await takePhoto(g, `한강 · ${inv.who.map((id) => CAST[id].name.slice(-2)).join('·')}`);
  await D.fade(true, { ms: 900 }); // 단체 사진 자리 그대로 어두워진다 (S.fix 를 풀면 카메라가 돗자리 바닥을 지나 강 쪽으로 돌며 어두워졌다)
  // 끝: 밤 9시 반 회기역
  const home = g.placeById[HANGANG.place]?.spot || [P0.x, P0.z];
  g.advance(Math.max(60, Math.floor(s.t / 1440) * 1440 + back - s.t));
  g.player.place(home[0], home[1], g.player.heading);
  const cost = Math.min(s.money, HANGANG.cost);
  s.money -= cost;
  D.end();
  await D.fade(false, { ms: 900 });
  st.bond(Object.fromEntries(inv.who.map((id) => [id, 1])));
  g.gainXP(g.boost ? g.boost(30) : 30);
  g.toast(`🌸 한강 피크닉 끝! ${cost ? `${won(cost)} · ` : ''}경험치 +30`, 'gold');
  if (skipped.length) setTimeout(() => g.toast(`📕 오늘 ${skipped.map((e) => e.name).join(', ')} 수업은 결석이에요`), 1800);
  return { blackout: false, photo: true };
}
