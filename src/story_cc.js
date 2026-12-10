// 씨씨 (docs/구현계획.md B '씨씨', 4단계 5월): 가방(Tab)에서 마음에 드는 동기를 고른다 (6장 2번 "고르게 하자").
//   그 사람과 친한 정도(s.bonds)가 3·5·7이 될 때마다 개인 메시지로 만나자는 연락이 온다 → 그 시각 그 장소에서 E → 짧은 장면.
//   1) 점심 학생회관 학식 (둘이 마주 앉아) 2) 밤 중앙도서관 열람실 (옆자리에서 건네는 쪽지, 1인칭)
//   3) 밤 하늘못 (진짜 캠퍼스, 밤 9시 반): "배봉탕에서 맥주 먹을래?" → 사귀기 또는 친구로.
// '배봉탕'은 학생들이 하늘못을 부르는 별명 (1장 도우미 선배 대사)
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { randomLook } from './figure.js';
import { takePhoto } from './photo.js';
import { person, faceTo } from './story_mt.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
export const wa = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '과' : '와'; }; // 받침 있으면 '과'
// need = 친한 정도, place = content.js 장소, hour = 만나는 시각 (한 시간 전부터 한 시간 반 뒤까지)
export const CC_STEPS = [
  { need: 3, place: 'sc', hour: 12.5, name: '학생회관 학식', dm: '{when} 점심 같이 먹을래? 12시 반 학생회관 학식 ㅎㅎ' },
  { need: 5, place: 'lib', hour: 20, name: '중앙도서관 열람실', dm: '{when} 저녁 8시에 중도 올 거야? 옆자리 맡아 둘게' },
  { need: 7, place: 'pond', hour: 21.5, name: '밤 하늘못', dm: '{when} 밤 9시 반에 하늘못에서 잠깐 볼 수 있어? 할 말 있어' },
];
// 고를 수 있는 사람: 생김새가 정해진 동기 (선배 빼고)
export const ccPeople = () => Object.keys(CAST).filter((id) => id !== 'senior' && CAST[id].look);

// 가방의 '마음에 드는 사람' 창
export function openCC(g) {
  const s = g.s, B = s.bonds || {};
  const list = ccPeople().sort((a, b) => (B[b] || 0) - (B[a] || 0));
  const cur = s.cc?.id;
  g.modal('💘 마음에 드는 사람', `<p class="muted small">고른 사람과 친해질수록(💛 3·5·7) 개인 메시지로 만나자는 연락이 와요. ${s.cc?.end ? '이미 마음을 전했어요.' : cur ? `지금: ${CAST[cur].name}` : ''}</p>`,
    list.map((id) => ({ label: `${CAST[id].name} ${'💛'.repeat(Math.min(5, B[id] || 0)) || '·'}`, sub: id === cur ? '지금 마음에 둔 사람' : CAST[id].intro, disabled: !!s.cc?.end || id === cur,
      onClick: () => { s.cc = { id, seen: 0, want: null }; g.toast(`💘 ${CAST[id].name}에게 마음이 간다…`, 'good'); ccCheck(g); g.save(); } }))
      .concat(cur && !s.cc.end ? [{ label: '마음 접기', cls: 'nokey', onClick: () => { s.cc = null; g.toast('마음을 접었어요'); g.save(); } }] : []), { wide: true });
}

// 친해졌으면 만나자는 연락 (개인 메시지 + 휴대폰 알림). 시각이 지났으면 다음 날로
export function ccCheck(g) {
  const s = g.s, c = s.cc;
  if (!c || c.end || c.want || !s.chat) return;
  const step = CC_STEPS[c.seen];
  if (!step || (s.bonds?.[c.id] || 0) < step.need) return;
  const late = g.hour > step.hour - 1.5;
  c.want = { day: g.day + (late ? 1 : 0) };
  const text = step.dm.replace('{when}', late ? '내일' : '오늘');
  g.chat.dm(c.id, text);
  g.story.phone?.({ from: c.id, text, head: '개인 메시지', ms: 6000 });
  if (s.sideOn === 'cc') { const d = g.sideDest({ id: 'cc' }); if (d) g.setDest(d); } // 서브 퀘스트를 수락했으면 만날 곳으로 파란 길
}
// 만날 장소 앞 (game.checkZones). 놓쳤으면 다음 날 같은 시각으로 미룬다
export function ccZone(g) {
  const s = g.s, c = s.cc;
  if (!c || c.end) return null;
  if (!c.want) { ccCheck(g); return null; }
  const step = CC_STEPS[c.seen], h = g.hour, any = s.sideOn === 'cc'; // 서브 퀘스트 '씨씨'를 수락했으면 아무 때나 (runCC 가 약속 시각으로 넘긴다)
  if (!any && (g.day > c.want.day || (g.day === c.want.day && h > step.hour + 1.5))) { c.want.day = g.day + (h > step.hour - 1 ? 1 : 0); g.chat.dm(c.id, `${step.name}에서 못 봤네 ㅠ ${c.want.day === g.day ? '오늘' : '내일'} 같은 시간 어때?`); return null; }
  if (!any && (g.day !== c.want.day || h < step.hour - 1)) return null;
  const P = g.placeById[step.place], p = g.player.pos;
  if (!P || Math.hypot(P.spot[0] - p.x, P.spot[1] - p.z) > 9) return null;
  return { kind: 'cc', text: `💘 ${CAST[c.id].name} 만나기 (${step.name})` };
}

// ------------------------------------------------------------ 세트 1: 학식 (둘이 마주 앉은 긴 탁자)
function trayTex() {
  return canvasTex(256, 192, (x, w, h) => {
    x.fillStyle = '#c9ced3'; x.fillRect(0, 0, w, h);
    const bowl = (cx, cy, r, c) => { x.fillStyle = '#f4f2ee'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r * 0.8, 0, 7); x.fill(); };
    bowl(60, 130, 40, '#faf8f2'); bowl(160, 130, 40, '#c46a2f'); bowl(48, 45, 26, '#e9b13d'); bowl(128, 45, 26, '#5f9a3a'); bowl(206, 45, 26, '#b5462f');
  });
}
function buildCafeteria(meLook, youLook) {
  const grp = new THREE.Group(); grp.name = '학생회관 학식 (씨씨 세트)';
  const B = Boxes();
  B.box(16, 0.1, 12, 0, -0.05, 0, '#cfc9bd');
  B.box(16, 3.2, 0.1, 0, 1.6, -6, '#efe9dd'); B.box(0.1, 3.2, 12, -8, 1.6, 0, '#efe9dd');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { const x = -4 + k * 6, z = -3 + r * 2.6; B.box(3.6, 0.05, 0.8, x, 0.74, z, '#e8e2d6'); for (const s of [-1, 1]) B.box(3.6, 0.06, 0.36, x, 0.45, z + s * 0.62, '#7a8a9a'); }
  B.box(4, 1.0, 0.7, -6, 0.5, -5.5, '#b9bfc4'); B.box(4, 0.6, 0.05, -6, 1.6, -5.82, '#2a2f36'); // 배식대, 메뉴판
  grp.add(B.mesh(lam({ vertexColors: true })));
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.55), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(1024, 148, (x, w, h) => { x.fillStyle = '#1f2833'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd34d'; x.font = `700 64px ${FONT}`; x.fillText('오늘의 학식  A 5,000 · B 6,000', 30, 96); }) }));
  menu.position.set(-6, 1.6, -5.79); grp.add(menu);
  const lamp = new THREE.MeshBasicMaterial({ color: '#fbfcff', toneMapped: false });
  for (const x of [-4, 2]) for (const z of [-3, 0, 3]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.3), lamp); m.position.set(x, 3.15, z); grp.add(m); }
  // 둘이 앉는 자리: 가운데 줄 오른쪽 탁자 (나는 남쪽, 상대는 북쪽)
  const T = V(2, 0.74, -0.4);
  const tray = trayTex();
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), lam({ map: tray })); m.rotation.x = -Math.PI / 2; m.position.set(T.x, 0.77, T.z + s * 0.2); grp.add(m); }
  const me = person(meLook, { x: T.x, y: SIT_DROP, z: T.z + 0.62, bag: null }); faceTo(me, T.x, T.z - 1); sit(me);
  const you = person(youLook, { x: T.x, y: SIT_DROP, z: T.z - 0.62, bag: null }); faceTo(you, T.x, T.z + 1); sit(you);
  for (const ch of [me, you]) { ch.armL.rotation.x = ch.armR.rotation.x = -1.1; grp.add(ch.root); }
  let r0 = 5; const r = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  for (let i = 0; i < 9; i++) { const x = -5.5 + r() * 9, z = -3.6 + Math.floor(r() * 3) * 2.6 + (r() > 0.5 ? 0.62 : -0.62); if (Math.hypot(x - T.x, z - T.z) < 1.6) continue; const ch = person(randomLook(r), { x, y: SIT_DROP, z, bag: null }); faceTo(ch, x, z > -0.4 ? -9 : 9); sit(ch); ch.armL.rotation.x = ch.armR.rotation.x = -1.1; grp.add(ch.root); }
  return { group: grp, T, me, you };
}
// 세트 2: 도서관 열람실 (긴 책상, 칸막이, 스탠드)
function noteTex(text) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#ffe98a'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(0, 0, w, 26);
    x.fillStyle = '#2b2b2b'; x.font = `500 26px ${FONT}`;
    text.split('\n').forEach((l, i) => x.fillText(l, 18, 70 + i * 38));
  });
}
function buildReading(youLook, note) {
  const grp = new THREE.Group(); grp.name = '중앙도서관 열람실 (씨씨 세트)';
  const B = Boxes();
  B.box(14, 0.1, 10, 0, -0.05, 0, '#8a8f96');
  B.box(14, 3, 0.1, 0, 1.5, -5, '#e6e2d8');
  for (let r = 0; r < 4; r++) { const z = -3 + r * 1.6; B.box(8, 0.04, 0.8, 0, 0.74, z, '#d8c3a0'); for (let k = -3; k <= 3; k++) B.box(0.02, 0.35, 0.8, k * 1.15 + 0.575, 0.93, z, '#c4ae8a'); B.box(8, 0.35, 0.02, 0, 0.93, z - 0.4, '#c4ae8a'); }
  grp.add(B.mesh(lam({ vertexColors: true })));
  // 내 자리: 둘째 줄 가운데 (책·노트), 옆자리 상대
  const Z = -1.4, X = 0;
  const desk = Boxes();
  desk.box(0.21, 0.03, 0.29, X - 0.1, 0.77, Z + 0.05, '#2f5a8a', 0.2); desk.box(0.3, 0.005, 0.22, X + 0.15, 0.765, Z + 0.1, '#fbfaf5', -0.1);
  desk.box(0.04, 0.3, 0.04, X - 0.42, 0.9, Z - 0.25, '#333'); desk.box(0.2, 0.05, 0.1, X - 0.36, 1.05, Z - 0.2, '#333');
  grp.add(desk.mesh(lam({ vertexColors: true })));
  const lampL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.01, 0.06), new THREE.MeshBasicMaterial({ color: '#fff4d6', toneMapped: false })); lampL.position.set(X - 0.34, 1.02, Z - 0.2); grp.add(lampL);
  const you = person(youLook, { x: X + 1.15, y: SIT_DROP, z: Z + 0.55, bag: null }); you.root.rotation.y = Math.PI; sit(you); you.armL.rotation.x = you.armR.rotation.x = -1.2; grp.add(you.root);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), lam({ map: noteTex(note) })); paper.rotation.x = -Math.PI / 2; paper.position.set(X + 0.9, 0.768, Z + 0.1); grp.add(paper);
  const lamp = new THREE.MeshBasicMaterial({ color: '#fbfcff', toneMapped: false });
  for (const x of [-4, 0, 4]) for (const z of [-3, 0, 3]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.3), lamp); m.position.set(x, 2.95, z); grp.add(m); }
  return { group: grp, you, paper, eye: V(X, 1.18, Z + 0.55) };
}

// ------------------------------------------------------------ 장면
export async function runCC(g) {
  const s = g.s, c = s.cc, step = CC_STEPS[c.seen], D = g.cine, st = g.story, Y = c.id, name = CAST[Y].name;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.bond) st.bond(o.bond); if (o.lines) await say(o.lines); return o; };
  // 서브 퀘스트 '씨씨'를 수락했으면 아무 때나 와도 만난다: 약속 시각이 아니면 다음 약속 시각까지 시계를 넘긴다 (사용자 2026-12-07 "2 예", 별빛 영화제처럼)
  const h0 = g.hour;
  if (s.sideOn === 'cc' && (h0 < step.hour - 1 || h0 > step.hour + 1.5)) {
    const dh = (step.hour - h0 + 24) % 24;
    g.advance(Math.round(dh * 60));
    g.toast(`⏩ 약속 시각(${g.timeText()})까지 기다렸어요`);
  }
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  if (c.seen === 0) {
    D.begin({ hour: 12.5 });
    await D.fade(true);
    const R = buildCafeteria(s.look, CAST[Y].look); R.group.position.copy(base);
    D.setPiece(R.group, { hideWorld: true }); g.player.obj.visible = false;
    D.frame((t) => W(V(R.T.x + 1.5 - Math.min(0.5, t * 0.05), 1.45, R.T.z + 0.2)), W(V(R.T.x, 1.0, R.T.z)));
    await D.fade(false, { ms: 900 });
    await D.caption('학생회관 학식', { sub: `${g.timeText()} · ${name}${wa(name)} 점심`, ms: 2000 });
    await say([{ who: Y, text: '여기! 자리 맡아 놨어.' }, { who: Y, text: '오늘 국 맛있대. 너 국 좋아하잖아.' }]);
    await choose([
      { label: '내가 국 좋아하는 거 기억해?', bond: { [Y]: 1 }, lines: [{ who: Y, text: '…그냥 눈에 띄더라 ㅎㅎ' }] },
      { label: '반찬 바꿔 먹을래?', bond: { [Y]: 1 }, lines: [{ who: Y, text: '좋아, 내 계란말이 줄게.' }] },
    ]);
    await say([{ who: Y, text: '다음에 또 같이 먹자. 혼자 먹으면 맛이 없어.' }]);
    await D.fade(true, { ms: 800 });
    g.advance(50);
  } else if (c.seen === 1) {
    D.begin({ hour: 12.5 });
    await D.fade(true);
    const note = '11시까지 하고\n같이 편의점 갈래?\n🙂';
    const R = buildReading(CAST[Y].look, note); R.group.position.copy(base);
    D.setPiece(R.group, { hideWorld: true });
    D.firstPerson(W(R.eye), { yaw: Math.PI, pitch: -0.6, look: true, yawR: 1.3, pitchR: [-0.9, 0.3] });
    await D.fade(false, { ms: 900 });
    await D.caption('중앙도서관 열람실', { sub: `${g.timeText()} · 옆자리 ${name}`, ms: 2000 });
    await say([{ who: 'me', text: '(…집중이 안 된다. 옆자리가 신경 쓰여서)' }]);
    // 쪽지가 책상 위로 미끄러져 온다
    const p0 = R.paper.position.clone(), p1 = V(0.12, 0.768, -1.25);
    await D.tween(1600, (k) => R.paper.position.lerpVectors(p0, p1, k));
    await D.moveEye(W(R.eye).add(V(0.05, -0.05, -0.2)), { yaw: Math.PI, pitch: -1.15, ms: 900 });
    await D.zoom(38, 700);
    await say([{ who: 'me', text: `(쪽지: "${note.replace(/\n/g, ' ')}")` }]);
    await D.zoom(50, 500);
    await choose([
      { label: '(쪽지에) 좋아 :)', bond: { [Y]: 1 }, lines: [{ who: Y, text: '(작게) ㅎㅎ 그럼 조금만 더 하자.' }] },
      { label: '(쪽지에) 오늘 진짜 열심히 하네 ㅋㅋ', bond: { [Y]: 1 }, lines: [{ who: Y, text: '(작게) 너 옆이라 그런가 ㅋㅋ' }] },
    ]);
    await D.fade(true, { ms: 800 });
    g.advance(90);
  } else {
    // 밤 하늘못: 진짜 캠퍼스. 둘이 물가에 서서 못을 본다
    const P = g.placeById.pond, sp = V(P.spot[0], 0, P.spot[1]), to = V(P.anchor[0] - sp.x, 0, P.anchor[1] - sp.z).normalize(), side = V(-to.z, 0, to.x);
    D.begin({ hour: 21.5, fog: [60, 520] });
    await D.fade(true);
    const gy = g.world.groundAt(sp.x, sp.z);
    const grp = new THREE.Group(); grp.name = '밤 하늘못 (씨씨 두 사람)';
    const at = (k, f = 0) => V(sp.x + side.x * k + to.x * f, gy, sp.z + side.z * k + to.z * f);
    const me = person(s.look, {}), you = person(CAST[Y].look, {});
    me.root.position.copy(at(-0.45)); you.root.position.copy(at(0.45));
    for (const ch of [me, you]) { faceTo(ch, sp.x + to.x * 10, sp.z + to.z * 10); grp.add(ch.root); }
    D.setPiece(grp);
    g.player.obj.visible = false;
    const look = at(0, 6).add(V(0, 1.2, 0));
    D.frame((t) => at(0.6, -4.2 + Math.min(1.6, t * 0.12)).add(V(0, 1.9 - Math.min(0.3, t * 0.02), 0)), look);
    await D.fade(false, { ms: 1400 });
    await D.caption('밤 하늘못', { sub: `${g.timeText()} · ${name}`, ms: 2200 });
    // 하늘못 나무다리 전설 (나무위키 하늘못 문단: 밤에 둘이 손잡고 건너면 사귄다는 소문, 사용자 2026-12-09 승인)
    await say([{ who: Y, text: '…밤에 오니까 진짜 예쁘다.' }, { who: Y, text: '그거 알아? 밤에 저 나무다리를 둘이 손잡고 건너면 사귀게 된대.' }, { who: Y, text: '있잖아.' }]);
    D.frame(at(-0.9, 1.3).add(V(0, 1.6, 0)), at(0.45, 0).add(V(0, 1.55, 0)));
    await wait(600);
    await say([{ who: Y, text: '배봉탕에서 맥주 먹을래? …나랑, 앞으로도.' }]);
    const o = await choose([
      { label: '좋아. 너랑이면.', end: 'couple' },
      { label: '(손을 내밀며) 우리도 저 다리 건너 볼래?', end: 'couple', lines: [{ who: Y, text: '…그 소문 진짜인지 확인해 보자. ㅎㅎ' }] },
      { label: '(웃으며) 맥주만?', end: 'couple', lines: [{ who: Y, text: '…아니. 너랑 있고 싶어서.' }] },
      { label: '우리 좋은 친구로 지내자', end: 'friend', lines: [{ who: Y, text: '…그래. 그래도 맥주는 마시자 ㅎㅎ' }] },
    ]);
    c.end = o.end;
    if (o.end === 'couple') {
      D.frame(at(0, -3.2).add(V(0, 1.5, 0)), at(0, 0).add(V(0, 1.2, 0)));
      faceTo(me, you.root.position.x, you.root.position.z); faceTo(you, me.root.position.x, me.root.position.z);
      await wait(900);
      await D.caption('🌙 우리, 사귀기로 했다', { sub: '시립대 공식 씨씨', ms: 2600 });
      for (const ch of [me, you]) { faceTo(ch, sp.x - to.x * 10, sp.z - to.z * 10); ch.armR.rotation.x = -2.6; }
      D.frame(at(0, -3.0).add(V(0, 1.45, 0)), at(0, 0).add(V(0, 1.2, 0)));
      await wait(900);
      await takePhoto(g, `💘 ${name}${wa(name)} 하늘못`);
    }
    await D.fade(true, { ms: 900 });
    g.advance(60);
  }
  c.seen++; c.want = null;
  D.end();
  await D.fade(false, { ms: 700 });
  g.gainXP(g.boost ? g.boost(20) : 20);
  if (c.end === 'couple') g.toast(`💘 ${name}${wa(name)} 사귀게 됐어요!`, 'gold');
  else if (c.end === 'friend') g.toast(`🍻 ${name}${wa(name)}는 좋은 친구로`, 'good');
  else g.toast(`💗 ${name}${wa(name)} 조금 더 가까워졌어요 (다음: 💛 ${CC_STEPS[c.seen].need})`, 'good bond');
  g.save();
}
