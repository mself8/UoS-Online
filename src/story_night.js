// ○○인의 밤 (아이디어.md "**인의 밤 컨텐츠 (학과 이름 공간정보면, 공간인의 밤)", 사용자 2026-12-10 "넣어줘"): 과 학생회가 2학기에 여는 한 해 마무리 밤 행사.
//   서브 퀘스트 '우리 과의 밤': 2학기에 자작마루 소강당에 가면 (game.sideArrive) → 학생회장 사회 → 무대 둘 (동기 둘의 장기자랑 춤, 선배 밴드. 노래·가사는 자막으로만)
//   → 새내기상 (나, 2학년부터는 열정상) → 다 같이 무대에서 단체 사진. 2학기 11월 중순에 방장이 단톡방에 알린다 (chat.js)
//   이름: 학과 학생회 소개 페이지·학과 소식에서 확인한 이름 (2026-12-10): 행정인·국제관계인·세무인·화공인(2024-11-17 21세기관 국제회의장)·토목인·영문인(11월)·국문인(6월)·
//   중문인·생명인·도시인·도사인·공간인의 밤. 규칙과 다른 것만 NIGHT 에 두고, 나머지는 규칙 (학과·학부를 떼고, 끝의 과학·공학도 뗀다)
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { randomLook } from './figure.js';
import { person, faceTo } from './story_mt.js';
import { takePhoto } from './photo.js';
import { dateOfDay } from './season.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);

// 규칙으로는 다르게 나오는 이름 (융합응용화학과·자유전공학부는 규칙이 '학'·'공학'을 잘못 자르므로 게임에서 정한 값)
const NIGHT = { 화학공학과: '화공', 영어영문학과: '영문', 국어국문학과: '국문', 중국어문화학과: '중문', 도시사회학과: '도사', 공간정보공학과: '공간', 융합응용화학과: '융합응용화학', 자유전공학부: '자유전공' };
export function nightName(dept) {
  let n = NIGHT[dept];
  if (!n) {
    n = String(dept || '').replace(/\(.*\)$/, '').replace(/[과부]$/, '').replace(/(공학|과학|학)$/, ''); // 토목공학과 → 토목, 생명과학과 → 생명, 건축학부(건축학) → 건축
    if (n.length === 1) n += '학'; // 철학과 → 철학, 수학과 → 수학
  }
  return n ? `${n}인의 밤` : '우리 과의 밤';
}

// ------------------------------------------------------------ 세트: 자작마루 소강당 (무대는 -z, 객석은 +z 쪽 다섯 줄). 크기는 어림
const STAGE = 0.8, ROWZ = (i) => -3 + i * 1.1, SEATX = (j) => -4.9 + j * 0.7;
function buildHall(title, sub) {
  const grp = new THREE.Group(); grp.name = '자작마루 소강당 (○○인의 밤 세트)';
  const B = Boxes(), H = 6;
  B.box(14, 0.1, 18, 0, -0.05, -1, '#6b5845');
  B.box(14, H, 0.2, 0, H / 2, -10, '#3a2f2a'); B.box(14, H, 0.2, 0, H / 2, 8, '#d8cbb8');
  for (const sx of [-1, 1]) { B.box(0.2, H, 18, sx * 7, H / 2, -1, '#d8cbb8'); B.box(0.9, H, 0.5, sx * 6.3, H / 2, -6.2, '#7a1f2b'); } // 옆벽, 무대 양옆 막
  B.box(14, 0.2, 18, 0, H, -1, '#2b2522');
  B.box(12, STAGE, 4, 0, STAGE / 2, -8, '#8a6a48'); // 무대 (윗면 0.8, 앞 끝 z -6)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 15; j++) { // 객석 의자: 앉으면 엉덩이가 앉는 판 위에 온다
    B.box(0.5, 0.06, 0.45, SEATX(j), 0.44, ROWZ(i), '#5a3d2b'); B.box(0.5, 0.5, 0.06, SEATX(j), 0.72, ROWZ(i) + 0.24, '#5a3d2b');
  }
  grp.add(B.mesh(lam({ vertexColors: true })));
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 234, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#1d2a5a'); gr.addColorStop(1, '#5a2a6b'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffd34d'; x.textAlign = 'center'; x.font = `900 92px ${FONT}`; x.fillText(title, w / 2, 112, w - 40);
    x.fillStyle = '#fff'; x.font = `600 44px ${FONT}`; x.fillText(sub, w / 2, 190, w - 40);
  }), toneMapped: false }));
  banner.position.set(0, 3.4, -9.88); grp.add(banner);
  // 무대 조명: 색 빔 셋 (덧셈 섞기 원뿔)
  const beams = ['#ff8fd8', '#8fd8ff', '#ffd36b'].map((c, i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5, 16, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    cone.geometry.translate(0, -2.5, 0);
    const pivot = new THREE.Group(); pivot.position.set(-3 + i * 3, 5.6, -7.6); pivot.add(cone); grp.add(pivot);
    return pivot;
  });
  // 마이크 스탠드 (사회자 자리, 밴드 보컬 자리)
  const mic = lam({ color: '#2a2a2a' });
  const mics = [-4.2, 0].map((x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6), mic); m.position.set(x, STAGE + 0.75, -6.75); grp.add(m); return m; });
  return { grp, beams, mics };
}
// 앉히기·세우기 (sit 은 set_hall.js). 무대에 세우면 무대 높이에, 객석(+z 쪽)을 본다
const seat = (ch, x, z) => { ch.root.position.set(x, SIT_DROP, z); sit(ch); faceTo(ch, x, -10); };
const standOn = (ch, x, z) => {
  ch.legL.rotation.x = ch.legR.rotation.x = 0; ch.kneeL.rotation.x = ch.kneeR.rotation.x = 0; ch.armL.rotation.x = ch.armR.rotation.x = 0;
  ch.root.position.set(x, STAGE, z); ch.root.rotation.set(0, 0, 0); faceTo(ch, x, 10);
};

// ------------------------------------------------------------ 이야기
export async function runNight(g) {
  const D = g.cine, st = g.story, s = g.s, dept = g.deptName(), night = nightName(dept);
  if (D.playing) return;
  if (g.term % 2 !== 1) { g.toast(`🌙 ${night}은 2학기 행사예요. 2학기에 와 주세요`); return; }
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.bond) st.bond(o.bond); if (o.lines) await say(o.lines); return o; };
  const B0 = s.bonds || {}, [A, B, C] = ['harin', 'jungin', 'dakyung', 'seyeon', 'seohyun'].filter((id) => CAST[id]).sort((a, b) => (B0[b] || 0) - (B0[a] || 0)).slice(0, 3);
  const nm = (id) => CAST[id].name.slice(-2), award = g.term < 2 ? '새내기상' : '열정상';
  D.begin({ hour: 12.5 });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const { grp, beams, mics } = buildHall(`${dateOfDay(g.day).year} ${night}`, `${dept} 학생회`);
  grp.position.copy(base);
  // 객석: 나(둘째 줄 가운데)와 친한 동기 셋, 나머지는 과 사람들 (이름 없이)
  const mine = { [A]: 6, [B]: 8, [C]: 9 }, crew = {}; // 둘째 줄 몇 번째 자리 (나는 7)
  for (const id of [A, B, C]) { const ch = person(CAST[id].look, { bag: null }); seat(ch, SEATX(mine[id]), ROWZ(1)); grp.add(ch.root); crew[id] = ch; }
  const crowd = [];
  let k0 = 11;
  const r = () => { k0 = (k0 * 16807) % 2147483647; return k0 / 2147483647; };
  for (let i = 0; i < 5; i++) for (let j = 0; j < 15; j++) {
    if ((i <= 1 && j >= 6 && j <= 9) || r() < 0.55) continue; // 내 줄 우리 자리, 앞줄 가운데(무대가 가리지 않게)는 비운다
    const ch = person({ ...randomLook(r), bag: null }); seat(ch, SEATX(j), ROWZ(i)); grp.add(ch.root); crowd.push(ch);
  }
  const host = person({ ...randomLook(r), bag: null }); standOn(host, -4.2, -7); faceTo(host, 0, 2); grp.add(host.root);
  const band = [-1.2, 0, 1.2].map((x) => { const ch = person({ ...randomLook(r), bag: null }); ch.root.visible = false; standOn(ch, x, -7.3); grp.add(ch.root); return ch; });
  const guitar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.08), lam({ color: '#b5452e' })); guitar.position.set(0.05, 1.0, 0.2); guitar.rotation.z = 0.5; band[0].body.add(guitar);
  D.setPiece(grp, { hideWorld: true });
  g.player.obj.visible = false;
  let tt = 0, act = 0, clap = false;
  const setClap = (on) => { clap = on; if (!on) for (const ch of crowd) ch.armL.rotation.x = ch.armR.rotation.x = -0.5; }; // 박수가 끝나면 팔을 무릎으로
  D.tick = (dt) => {
    tt += dt;
    beams.forEach((b, i) => { b.rotation.z = Math.sin(tt * (0.7 + i * 0.2) + i) * 0.35; b.rotation.x = 0.25 + Math.sin(tt * 0.5 + i * 2) * 0.2; });
    if (act === 1) [crew[B], crew[C]].forEach((ch, i) => { ch.root.position.y = STAGE + Math.max(0, Math.sin(tt * 6 + i)) * 0.12; ch.armL.rotation.x = -1.2 - Math.sin(tt * 6) * 0.9; ch.armR.rotation.x = -1.2 + Math.sin(tt * 6) * 0.9; ch.root.rotation.y = Math.sin(tt * 3) * 0.4; });
    if (act === 2) band.forEach((ch, i) => { ch.root.rotation.z = Math.sin(tt * 5 + i) * 0.05; });
    if (clap) for (const ch of crowd) ch.armL.rotation.x = ch.armR.rotation.x = -1.1 - Math.abs(Math.sin(tt * 9 + ch.root.position.x)) * 0.3;
  };
  // 객석 뒤에서 무대로
  D.frame((t) => W(V(Math.sin(t * 0.15) * 1.5, 3.2, 6.5 - Math.min(2, t * 0.2))), W(V(0, 1.6, -8)));
  await D.fade(false, { ms: 1200 });
  await D.caption(night, { sub: `${dept} 학생회 · 자작마루 소강당 · 저녁 7시`, ms: 2400 });
  await say([{ who: '학생회장', text: `${night}에 오신 여러분, 환영합니다! 올 한 해 다들 고생 많으셨어요!` }]);
  // 1인칭: 내 자리 (둘째 줄 가운데). 고개를 돌리면 동기들
  D.firstPerson(W(V(SEATX(7), 1.25, ROWZ(1) - 0.05)), { yaw: Math.PI, pitch: 0.1, look: true, yawR: 1.2, pitchR: [-0.3, 0.5] });
  await say([{ who: A, text: '오 시작한다! 근데 첫 무대가 누구야?' }]);
  // 무대 1: 동기 둘의 장기자랑 (B·C 가 무대로)
  await D.fade(true, { ms: 400 });
  standOn(crew[B], -0.8, -7.2); standOn(crew[C], 0.8, -7.2); act = 1;
  await D.fade(false, { ms: 400 });
  await say([{ who: '학생회장', text: `첫 무대는 ${nm(B)}, ${nm(C)} 학생의 장기자랑입니다! 큰 박수 부탁드려요~` }]);
  setClap(true); D.shake(0.15);
  await D.caption('(장기자랑 · 댄스 무대)', { sub: '객석이 들썩여요', ms: 2000 });
  setClap(false); D.shake(0);
  await say([{ who: A, text: '와 쟤네 언제 연습한 거야?! 완전 아이돌인데 ㅋㅋㅋ' }]);
  await choose([{ label: '(같이 소리 지른다) 잘한다~!!', bond: { [B]: 1, [C]: 1 } }, { label: '(휴대폰으로 무대를 찍는다)' }]);
  // 무대 2: 선배 밴드 (B·C 는 자리로)
  await D.fade(true, { ms: 500 });
  act = 2; seat(crew[B], SEATX(8), ROWZ(1)); seat(crew[C], SEATX(9), ROWZ(1));
  for (const ch of band) ch.root.visible = true;
  await D.fade(false, { ms: 500 });
  await say([{ who: '학생회장', text: '다음은 과 밴드 선배들의 무대입니다!' }]);
  setClap(true); D.shake(0.2);
  await D.caption('(선배 밴드 공연 · 함성)', { sub: '노래 한 곡이 끝나고 앙코르까지', ms: 2600 });
  setClap(false); D.shake(0);
  await say([{ who: B, text: '(숨을 고르며) 하… 떨려 죽는 줄 ㅋㅋ 근데 선배들 진짜 잘한다!' }]);
  // 시상: 올해의 새내기상 → 나
  act = 0;
  await say([{ who: '학생회장', text: `이제 시상식입니다! 올해의 ${award}은…` }]);
  await D.caption('(두구두구두구)', { ms: 1400 });
  await say([{ who: '학생회장', text: `${s.name} 학생! 무대로 나와 주세요!` }, { who: A, text: '헐 너야?! 빨리 나가 ㅋㅋㅋ' }]);
  await D.fade(true, { ms: 500 });
  D.fp = null; mics[1].visible = false; // 밴드 마이크는 치운다 (둘 사이를 가리지 않게)
  for (const ch of band) ch.root.visible = false;
  const me = person(s.look, { bag: null }); standOn(me, -0.5, -7); faceTo(me, 0.7, -6.2); grp.add(me.root); // 상 주고받기: 서로 보되 반쯤 객석 쪽으로
  standOn(host, 0.7, -7.1); faceTo(host, -0.5, -6.2);
  const cert = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.02), lam({ color: '#fbf6e9' })); cert.position.set(0, -0.62, 0.1); me.armR.add(cert); me.armR.rotation.x = -1.1; // 상장
  D.frame(W(V(0.1, 2.3, -3.4)), W(V(0.1, 2.2, -7)));
  await D.fade(false, { ms: 500 });
  setClap(true);
  await say([{ who: '학생회장', text: `한 해 동안 과 행사마다 와 줘서 고마워요. ${award} 축하해요!` }]);
  setClap(false);
  await choose([
    { label: '감사합니다! 내년엔 제가 짝선배 할게요 ㅎㅎ', lines: [{ who: '학생회장', text: '오~ 벌써 짝후배 생긴 것 같은데요? ㅋㅋ' }] },
    { label: '(울컥) …다 동기들 덕분이에요!', bond: { [A]: 1, [B]: 1, [C]: 1 }, lines: [{ who: C, text: '야 울지 마 ㅋㅋㅋ 우리도 울컥하잖아' }] },
    { label: '혹시… 상금도 있나요? ㅋㅋ', lines: [{ who: '학생회장', text: '상금 대신 학생회 간식 한 봉지요 ㅋㅋ 이따 받아 가요!' }] },
  ]);
  // 단체 사진: 다 같이 무대 위로, 객석(사진기)을 보고 손을 든다
  await say([{ who: '학생회장', text: '마지막으로 다 같이 무대에 올라와서 단체 사진 찍을게요!' }]);
  await D.fade(true, { ms: 600 });
  me.armR.remove(cert); me.body.add(cert); cert.position.set(0, 1.15, 0.2); cert.rotation.set(0, 0, 0); // 상장은 가슴 앞에
  // 앞줄 다섯은 0.6m 간격, 뒷줄 밴드 셋 (세로 휴대폰 화면에도 거의 다 들어오게 좁게). 사진에 펼침막이 다 나오게 조금 멀리서
  [[me, 0, -6.8], [crew[A], -0.6, -6.9], [crew[B], 0.6, -6.9], [crew[C], 1.2, -7.0], [host, -1.2, -7.0], [band[0], -0.9, -7.6], [band[1], 0, -7.6], [band[2], 0.9, -7.6]].forEach(([ch, x, z]) => { standOn(ch, x, z); ch.armR.rotation.x = -2.7; ch.root.visible = true; });
  me.armL.rotation.x = -2.7; me.armR.rotation.x = -0.3; // 나는 왼손만 들고, 상장은 가슴 앞에
  D.frame(W(V(0, 2.3, -1.8)), W(V(0, 2.4, -7.2)));
  await D.fade(false, { ms: 600 });
  await wait(1200);
  await takePhoto(g, `🌙 ${night}`);
  await D.fade(true, { ms: 1000 });
  D.end();
  g.advance(Math.max(60, 22 * 60 - Math.floor(g.minuteOfDay)));
  g.toast(`🌙 ${night} 끝! ${award}을 받았어요`, 'gold');
  g.emit('action', { type: 'deptnight' }); // D.end 바로 뒤에: 화면이 밝아지는 동안 자작마루 원(sideTick)이 장면을 또 열지 않게
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 800 });
}
