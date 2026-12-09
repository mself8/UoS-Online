// 트로이카 (docs/구현계획.md B '트로이카', 4단계 5월): 경희대·한국외대·서울시립대, 회기 세 학교가 함께하는 밤 행사.
//   회기역 앞 거리(세트)에 세 학교 학생들이 과잠 색으로 섞여 있다 → 다른 학교 새내기와 인사 → 세 학교 응원 대결(박자 맞추기) → 가을 역동전 이야기 → 셋이 함께 사진.
//   역동전(가을 세 학교 체육 교류전)은 트로이카 행사의 한 부분이라 따로 행사를 만들지 않고 이 장에서 이야기로만 알린다 (2026-12-09)
// 언제: 정한 날·시각 없이 주 퀘스트 '트로이카' 차례가 되면 회기역에 가서 (사용자 2026-12-07: "조건을 시간이 아니라 장소로만"). 장면은 저녁 7시 반
// 다들 과잠 (사용자 2026-12-07 "트로이카는 다들 과잠 입는 거로"): 시립대는 실제 시안 모양(gwajam.js: 남색 몸판·흰 소매·등판 UNIVERSITY OF SEOUL),
//   다른 학교는 그 학교 색 몸판 + 흰 소매 + 등판 학교 이름 글씨(gwajam.js OTHER)이고 학교 상징(로고)은 그리지 않는다. 마지막 사진은 등판이 보이게 뒤돌아서 찍는다
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex } from './set_hall.js';
import { randomLook } from './figure.js';
import { takePhoto } from './photo.js';
import { person, faceTo } from './story_mt.js';
import { gauge } from './meetup.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
export const TROIKA = { hour: 19 };
const JACKET = { uos: '#202a52', khu: '#8b1e2d', hufs: '#22325e' }; // 과잠 몸판 색 (시립대는 시안의 남색, 경희대는 어림, 외대도 남색: 사용자 2026-12-09 "외대 과잠도 네이비 계열")
const KHU = '경희대 새내기', HUFS = '외대 새내기';

// ------------------------------------------------------------ 세트: 회기역 앞 거리 (길은 x 방향, 가게는 양옆 z = ±7)
function signTex(text, bg, fg) {
  return canvasTex(512, 128, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `800 64px ${FONT}`; x.textAlign = 'center'; x.fillText(text, w / 2, 88); });
}
function buildStreet(look, mates, dept) {
  const grp = new THREE.Group(); grp.name = '회기역 앞 거리 (트로이카 세트)';
  const B = Boxes();
  B.box(200, 0.1, 40, 0, -0.05, 0, '#55565a'); // 길
  for (const s of [-1, 1]) B.box(200, 0.16, 3, 0, 0.03, s * 5.5, '#8d8a84'); // 인도
  const pal = ['#a39a8a', '#8f8a84', '#b3a48e', '#7d828a', '#9a8f7d'];
  const signs = [['파전·막걸리', '#3b2a1f', '#ffe3a3'], ['치킨 호프', '#b0322b', '#fff'], ['노래방', '#2b1f4f', '#ff9bf0'], ['24시 국밥', '#1f3b2b', '#d6ffb0'], ['포차', '#4f1f1f', '#ffd34d'], ['PC방', '#0f2f4f', '#9fe8ff']];
  const signsM = [];
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const x = -45 + i * 10, h = 8 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 2.5;
    B.box(9.4, h, 6, x, h / 2, s * 10, pal[(i + (s > 0 ? 2 : 0)) % pal.length]);
    B.box(9.4, 2.6, 0.1, x, 1.3, s * 6.95, '#2a2d33'); // 1층 가게 유리
    const [t, bg, fg] = signs[(i + (s > 0 ? 3 : 0)) % signs.length];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshBasicMaterial({ map: signTex(t, bg, fg), toneMapped: false }));
    m.position.set(x, 3.4, s * 6.9); m.rotation.y = s > 0 ? Math.PI : 0; grp.add(m); signsM.push(m);
  }
  // 회기역 (거리 동쪽 끝), 고가 철길
  B.box(22, 9, 10, 52, 4.5, 0, '#9aa3ab'); B.box(80, 1.4, 8, 52, 10.5, 0, '#7f8890');
  grp.add(B.mesh(lam({ vertexColors: true })));
  const st = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshBasicMaterial({ map: signTex('회기역 Hoegi', '#1d3a6b', '#ffffff'), toneMapped: false }));
  st.position.set(40.95, 7, 0); st.rotation.y = -Math.PI / 2; grp.add(st);
  // 길 위 행사 현수막, 줄 전구
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.4), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 120, (x, w, h) => {
    x.fillStyle = '#16202a'; x.fillRect(0, 0, w, h);
    [[JACKET.khu, '경희대'], [JACKET.hufs, '한국외대'], [JACKET.uos, '서울시립대']].forEach(([c, t], i) => { x.fillStyle = c; x.fillRect(20 + i * 230, 22, 210, 76); x.fillStyle = '#fff'; x.font = `800 40px ${FONT}`; x.textAlign = 'center'; x.fillText(t, 125 + i * 230, 74); });
    x.fillStyle = '#ffd34d'; x.font = `900 56px ${FONT}`; x.fillText('TROIKA', 870, 80);
  }), toneMapped: false, side: THREE.DoubleSide }));
  ban.position.set(10, 5.2, 0); ban.rotation.y = Math.PI / 2; grp.add(ban);
  const bulb = new THREE.MeshBasicMaterial({ color: '#ffe6a8', toneMapped: false });
  for (let x = -40; x <= 38; x += 1.6) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), bulb); b.position.set(x, 4.6 - Math.abs(Math.sin(x * 0.4)) * 0.4, s * 6.6); grp.add(b); }
  // 사람: 세 학교 학생 떼 (과잠 색)
  let r0 = 21; const r = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  const jk = (l, c, gwajam) => ({ ...l, shirt: c, bag: null, gwajam });
  const DEPTS = [null, '경영학부', '컴퓨터과학부']; // 군중 등판 글씨는 세 가지만 (그림 하나가 512×512라 휴대폰 메모리를 아낀다). null = Since 1918
  const crowd = [];
  for (let i = 0; i < 70; i++) {
    const x = -30 + r() * 60, z = -4.6 + r() * 9.2;
    if (Math.abs(x) < 3 && Math.abs(z) < 2.5) continue;
    const c = [JACKET.uos, JACKET.khu, JACKET.hufs][i % 3];
    const ch = person(jk(randomLook(r), c, { uos: c === JACKET.uos, school: c === JACKET.khu ? 'khu' : c === JACKET.hufs ? 'hufs' : null, lite: true, dept: DEPTS[Math.floor(i / 3) % DEPTS.length] }), { x, z, bag: null }); ch.root.rotation.y = r() * Math.PI * 2; grp.add(ch.root); crowd.push(ch);
  }
  // 나와 동기들, 다른 학교 새내기 둘 (가운데)
  const me = person(jk(look, JACKET.uos, { dept }), { x: 0, z: 0.9, bag: null }); // 동기들도 같은 과 과잠
  const fr = mates.map((id, i) => person(jk(CAST[id].look, JACKET.uos, { dept }), { x: -1.0 + i * 0.4, z: 1.6 - i * 0.2, bag: null }));
  const khu = person(jk(randomLook(r), JACKET.khu, { uos: false, school: 'khu' }), { x: 1.1, z: -0.6, bag: null }), hufs = person(jk(randomLook(r), JACKET.hufs, { uos: false, school: 'hufs' }), { x: -0.9, z: -0.8, bag: null });
  for (const ch of [me, ...fr, khu, hufs]) { faceTo(ch, 0, 0); grp.add(ch.root); }
  return { group: grp, me, fr, khu, hufs, crowd, signsM };
}

export async function runTroika(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.bond) st.bond(o.bond); if (o.lines) await say(o.lines); return o; };
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  const B0 = s.bonds || {}, mates = ['harin', 'jungin', 'seyeon', 'dakyung'].sort((a, b) => (B0[b] || 0) - (B0[a] || 0)).slice(0, 2);
  D.begin({ hour: 19.6, fog: [60, 400] });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildStreet(s.look, mates, g.deptName()); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true, keepSky: true });
  g.player.obj.visible = false;
  let tt = 0, cheer = false;
  D.tick = (dt) => { tt += dt; R.crowd.forEach((c, i) => { c.root.position.y = cheer ? Math.max(0, Math.sin(tt * 6 + i)) * 0.1 : 0; c.armR.rotation.x = cheer ? -2.5 - Math.sin(tt * 6 + i) * 0.3 : -0.2 + Math.sin(tt + i) * 0.1; }); };
  D.timeLapse(19.6, 20.4, 30000);
  D.frame((t) => W(V(-14 + t * 0.6, 4.5, 3.5)), W(V(4, 1.6, 0)));
  await D.fade(false, { ms: 1100 });
  await D.caption('트로이카 · 회기역 앞 거리', { sub: '경희대 · 한국외대 · 서울시립대, 회기 세 학교의 밤', ms: 2600 });
  D.frame((t) => W(V(2.6 - t * 0.05, 1.9, 3.2)), W(V(0, 1.4, 0)));
  await say([
    { who: mates[0], text: '와 과잠 봐. 빨간 건 경희대래. 외대는 우리처럼 남색이네!' },
    { who: KHU, text: '안녕하세요! 시립대죠? 저희도 26학번이에요 ㅎㅎ' },
    { who: HUFS, text: '회기에서 맨날 마주치는데 이렇게 같이 노는 건 처음이네요!' },
  ]);
  await choose([
    { label: '회기 맛집 서로 알려 줘요!', lines: [{ who: KHU, text: '파전골목은 아시죠? 그럼 경희대 쪽 국밥집 알려 드릴게요.' }] },
    { label: '시립대 하늘못 놀러 오세요', lines: [{ who: HUFS, text: '배봉탕이요? 소문 들었어요 ㅋㅋ 꼭 갈게요!' }] },
  ]);
  // 세 학교 응원 대결: 박자에 맞춰 세 번 외친다. 응원가는 제목만 (나무위키 응원단 문단: 가장 많이 부르는 곡, 2026-12-09)
  await say([{ who: '사회자', text: '자! 세 학교 응원 대결! 박자 맞춰서 크게 외쳐 주세요~ 시립대부터!' }, { who: mates[1], text: '우리 응원가 "시대의 이름으로" 박자로 가자!' }]);
  D.frame(W(V(0.4, 2.4, 5.6)), W(V(0, 1.4, -2)));
  cheer = true;
  let hit = 0;
  for (let i = 0; i < 3; i++) {
    const p = await gauge({ title: `응원 ${i + 1}/3 · "시립대!"`, hint: g.input.isTouch ? '바늘이 박자 칸에 올 때 화면을 누르세요' : '박자 칸에서 Space · Enter', ms: 1000, zone: [0.62, 0.8], left: '하나', mid: '둘', right: '셋!' });
    const ok = p >= 0.62 && p <= 0.8;
    if (ok) hit++;
    D.shake(ok ? 0.35 : 0); await wait(260); D.shake(0);
    g.toast(ok ? '📣 시립대!!!' : '😅 박자가 살짝 어긋났어요', ok ? 'good' : '');
    await wait(300);
  }
  cheer = false;
  await say([hit >= 2 ? { who: '사회자', text: '오~ 시립대 함성이 제일 컸습니다! 박수~' } : { who: '사회자', text: '세 학교 다 멋졌어요! 무승부~' }]);
  // 역동전 = 트로이카 행사의 한 부분 (나무위키 '역동전': 경희대·서울시립대·한국외대가 2019년부터 가을에 여는 체육 교류전, 축구·농구·e스포츠,
  //   폐막 때 세 학교 응원단 합동 공연. 같은 때 시립대 가을 축제 인향제). 게임의 트로이카는 5월이라 가을 이야기로만 한다 (2026-12-09)
  await say([
    { who: KHU, text: '가을엔 역동전에서 또 봐요! 세 학교가 축구, 농구, e스포츠로 겨루는 체육 교류전이에요.' },
    { who: HUFS, text: '2019년부터 해 왔대요. 마지막 날엔 세 학교 응원단이 같이 공연하고요!' },
    { who: mates[0], text: '그때 우리 학교는 인향제도 하잖아. 가을 회기는 진짜 시끌벅적하겠다!' },
  ]);
  // 세 학교가 함께 사진: 과잠은 등판 샷 (사용자 2026-12-07 "사진 찍는 것도 과잠 입고 찍는 걸로(등판 나오게)"). 한 줄로 서서 뒤돌아 손을 든다
  D.frame(W(V(0.4, 1.7, 4.6)), W(V(0, 1.3, 0.9)));
  await say([{ who: mates[1], text: '과잠 사진은 등판이지! 다들 뒤돌아~ 손 들고!' }]);
  [R.fr[0], R.khu, R.me, R.hufs, R.fr[1]].forEach((ch, i) => { // 경희대·나·외대가 가운데 (사용자 2026-12-09 "경희대 시립대 외대 사람이랑 찍으면 좋을 듯 등 보이게")
    ch.root.position.set(-1.6 + i * 0.8, 0, 0.9); faceTo(ch, -1.6 + i * 0.8, -9); ch.armR.rotation.x = -2.7; });
  for (const c of R.crowd) if (c.root.position.z > 1.3 && Math.abs(c.root.position.x) < 4.5) c.root.visible = false; // 사진기와 줄 사이에 선 사람은 비킨다
  D.frame(W(V(0, 1.55, 4.4)), W(V(0, 1.25, 0.9)));
  await wait(1000);
  await takePhoto(g, '🎉 트로이카 · 과잠 등판 샷');
  await D.fade(true, { ms: 900 });
  g.advance(Math.max(60, 22 * 60 - Math.floor(g.minuteOfDay)));
  D.end();
  await D.fade(false, { ms: 700 });
  st.bond(Object.fromEntries(mates.map((id) => [id, 1])));
  g.gainXP(g.boost ? g.boost(40 + hit * 5) : 40 + hit * 5);
  g.toast(`🎉 트로이카! 다른 학교 친구가 생겼어요${hit >= 2 ? ' · 응원 대결 1등' : ''}`, 'gold');
}
