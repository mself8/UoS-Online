// 군대·복학·학생예비군 (docs/구현계획.md A '군대와 복학, 학생예비군', 7단계)
//   근거 (조사 파일 /workspace/uos-online-research/info/student_info.md):
//   9-1 입영휴학은 입영통지서를 내면 언제든 (신입생도). 9-3 휴학이 끝나는 학기의 복학 기간에 신청하지 않으면 제적.
//   10-2 학생예비군: 1년에 8시간 기본훈련. 1차 여름방학, 2차 9~10월, 3차 11월. 3차까지 무단 불참하면 고발될 수 있다.
//        금곡 예비군훈련장(남양주). 07:40 대강당 앞 학교 버스, 개별로 가면 08:50까지. 전입신고는 연대가 일괄 처리. 훈련 날 결석은 공결.
//   복무 1년 6개월 (육군 18개월) → 방학 사이에 세 학기를 건너뛰고 그다음 학기에 복학한다.
//   게임 값: 2차 = 복학한 2학기 5주차 수요일, 3차 = 10주차 수요일. 개별 이동 택시비 32,000원
import * as THREE from 'three';
import { Boxes } from './set_hall.js';
import { CAST } from './story_freshman.js';
import { person, faceTo, ridges } from './story_mt.js';
import { gauge } from './meetup.js';
import { dateOfDay, SEASONS, seasonSetting, setSeasonSetting } from './season.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = (o) => new THREE.MeshLambertMaterial(o);
const TERM = 112;
export const DRILL = { bus: 7 + 40 / 60, self: 8 + 50 / 60, taxi: 32000, hours: 8 };
const ROAD = [[-404, -43.5], [-480, -58]]; // 정문 앞 서울시립대로 (OSM): 버스가 학교를 떠나는 길
const SEE = [[-407.4, -37.6], [-408.6, -38.0], [-409.8, -38.3], [-411.0, -38.6]]; // 정문 옆 인도: 배웅하는 동기들

const md = (day) => { const d = dateOfDay(day); return `${d.month}월 ${d.date}일`; };
export const drillOf = (g) => { const a = g.s.army; return a?.drill && !a.drill.done && !a.drill.gaveUp ? a.drill : null; };

// 방학 메뉴(story_end.js)에 붙는 단추
export function armyButtons(g, after) {
  const s = g.s, a = s.army, out = [];
  if (!a) out.push({ label: '🪖 입대하기 (입영휴학)', sub: '1년 6개월 · 세 학기 뒤 복학', onClick: () => confirmEnlist(g, after) });
  const dr = drillOf(g);
  if (dr && dr.round === 1 && g.term % 2 === 0) out.push({ label: '🪖 학생예비군 1차 훈련', sub: '여름방학 · 금곡 예비군훈련장 8시간', onClick: async () => { await runDrill(g, {}); after(); } });
  return out;
}

function confirmEnlist(g, after) {
  g.modal('🪖 입대', `<p>입영통지서가 나왔어요. 학교에 입영휴학을 내고 입대할까요?</p>
    <p class="muted small">· 입영휴학은 입영통지서를 내면 언제든 돼요 (신입생도).<br>· 육군 1년 6개월 → 세 학기를 쉬고 그다음 학기에 복학해요.<br>· 복학 기간에 복학 신청을 안 하면 제적돼요.</p>`, [
    { label: '입영휴학 내고 입대하기', cls: 'primary nokey', onClick: () => runEnlist(g) },
    { label: '아직은 아니야', onClick: () => after() },
  ]);
}

// ------------------------------------------------------------ 버스 안 (창가 자리). 그룹의 +z 가 창 쪽
function busFrame() {
  const grp = new THREE.Group(); grp.name = '버스 안 (군대·예비군 세트)';
  const B = Boxes(), L = 9;
  for (const s of [-1, 1]) {
    const z = s * 1.15, c = s > 0 ? '#d9dde2' : '#c7ccd2';
    B.box(L, 0.9, 0.08, 0, 0.45, z, c); B.box(L, 0.45, 0.08, 0, 2.13, z, c); // 창 아래 벽, 창 위 벽 (창은 0.9~1.9m)
    for (let x = -L / 2; x <= L / 2 + 1e-6; x += 1.8) B.box(0.12, 1.0, 0.1, x, 1.4, z, '#b9bfc6'); // 창 기둥 (눈 앞 x=0 은 비운다)
    B.box(L, 0.05, 0.16, 0, 0.91, z - s * 0.06, '#9aa1a9'); // 창턱
  }
  B.box(L, 0.06, 2.3, 0, -0.03, 0, '#50565d');
  B.box(L - 1, 0.03, 0.18, 0, 2.33, 0, '#fbfdff'); // 천장 불
  // 좌석: 맞은편 줄과, 내 자리 앞뒤로 멀리 (내 자리 둘레는 비워 창을 가리지 않게)
  for (const x of [-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7]) for (const z of [0.62, -0.62]) {
    if (z > 0 && Math.abs(x) < 1.5) continue;
    B.box(0.5, 0.1, 0.9, x + 0.15, 0.45, z, '#34466b'); B.box(0.1, 0.75, 0.9, x - 0.1, 0.82, z, '#34466b'); B.box(0.12, 0.08, 0.9, x - 0.1, 1.22, z, '#d6d9de');
  }
  grp.add(B.mesh(lam({ vertexColors: true })));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d4d7db' })); ceil.position.y = 2.36; grp.add(ceil); // 천장 (빛을 받는 재질이면 까맣다)
  return grp;
}
// 버스가 길(ROAD)을 따라 k(0→1) 만큼 간 자리. 그룹을 옮기고 눈 자리를 돌려준다
function busAt(g, bus, k, side) {
  const [[x0, z0], [x1, z1]] = ROAD, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, y = g.world.groundAt(x, z) + 1.0;
  bus.position.set(x, y, z); bus.lookAt(x + side[0], y, z + side[1]);
  return bus.localToWorld(V(0, 1.42, 0.78)); // 창 가까이 앉은 눈
}
const sideOf = () => { const [[x0, z0], [x1, z1]] = ROAD, l = Math.hypot(x1 - x0, z1 - z0); return [(z1 - z0) / l, -(x1 - x0) / l]; }; // 길의 남쪽 법선 (정문 인도 쪽)

// ------------------------------------------------------------ 입대 → 1년 6개월 → 복학
export async function runEnlist(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const B = s.bonds || {};
  const ids = Object.keys(CAST).filter((id) => id !== 'senior' && CAST[id].look).sort((a, b) => (B[b] || 0) - (B[a] || 0)).slice(0, 4);
  g.player.setRiding(false);
  D.begin({ hour: 9.2 });
  await D.fade(true);
  // 정문 옆 인도에 동기들, 길 위에 버스
  const grp = new THREE.Group(); grp.name = '입대 날 (세트)';
  const side = sideOf(), bus = busFrame(); bus.visible = false; grp.add(bus);
  const crew = ids.map((id, i) => { const [x, z] = SEE[i]; const ch = person(CAST[id].look, { x, y: g.world.groundAt(x, z), z, bag: null }); grp.add(ch.root); return ch; });
  D.setPiece(grp);
  g.player.obj.visible = false;
  const mid = V(-409.2, g.world.groundAt(-409.2, -38.1) + 1.5, -38.1);
  for (const ch of crew) faceTo(ch, -414.5, -40.6);
  // 1. 버스 앞에서 인사 (동기들을 본다)
  // 길 서쪽에서 동쪽(정문)을 본다: 앞에 동기들, 뒤에 학교 정문
  const eye0 = V(-414.5, g.world.groundAt(-414.5, -40.6) + 1.65, -40.6), gateLook = V(-403, g.world.groundAt(-403, -36.5) + 1.3, -36.5);
  D.frame(eye0, gateLook);
  await D.fade(false, { ms: 1000 });
  await D.caption('입대 날', { sub: `${md(g.day)} · 정문 앞`, ms: 2200 });
  const [a, b, c] = ids;
  await say([
    { who: a, text: '진짜 가는구나… 몸 건강히만 와.' },
    { who: b || a, text: '편지 쓸게! 아니 인편 쓸게!' },
    { who: c || a, text: '휴가 나오면 무조건 연락해. 회기에서 보자.' },
    { who: 'me', text: '(웃으며 손을 흔들고 버스에 올랐다.)' },
  ]);
  // 2. 창가 자리: 버스가 떠나고 동기들이 멀어진다
  await D.fade(true, { ms: 500 });
  let k = 0;
  bus.visible = true;
  D.frame(() => busAt(g, bus, k, side), mid);
  D.tick = (dt) => { const t = performance.now() / 1000; crew.forEach((ch, i) => { ch.armR.rotation.x = -2.7; ch.armR.rotation.z = Math.sin(t * 7 + i) * 0.35; faceTo(ch, bus.position.x, bus.position.z); }); };
  await D.fade(false, { ms: 600 });
  await wait(1200);
  await D.tween(9000, (v) => { k = v; }, (v) => v * v);
  await D.fade(true, { ms: 1200 });
  D.tick = null;
  // 3. 1년 6개월: 계절이 흐르는 캠퍼스
  const Q = g.placeById.pond, tx = Q.spot[0], tz = Q.spot[1], ty = g.world.groundAt(tx, tz);
  D.setPiece(new THREE.Group());
  let ang = 0;
  D.frame(() => V(tx + Math.sin(ang) * 38, ty + 16, tz + Math.cos(ang) * 38), V(tx, ty + 2, tz));
  const keep = seasonSetting(), order = ['summer', 'autumn', 'foliage', 'late', 'snow', 'early', 'blossom', 'spring', 'summer', 'autumn', 'foliage', 'winter'];
  const startAt = g.term % 2 === 0 ? 0 : 4; // 여름방학에 가면 여름부터, 겨울방학이면 겨울부터
  const seq = [...order.slice(startAt), ...order.slice(0, startAt)].slice(0, 9);
  await D.caption('1년 6개월 뒤', { sub: '육군 18개월', ms: 0 });
  await D.fade(false, { ms: 900 });
  try {
    for (const [i, se] of seq.entries()) {
      setSeasonSetting(se);
      await D.tween(1100, (v) => { g.viewHour = (8 + (i + v) * 9) % 24; ang = (i + v) * 0.35; }, (v) => v);
    }
  } finally { setSeasonSetting(keep); }
  await D.hideCaption();
  await D.fade(true, { ms: 900 });
  D.end();
  // 세 학기를 건너뛴다 (closeTerm 이 지난 학기를 정리한다). 복학 신청 뒤 그 학기 첫날 아침
  const out = g.term, back = out + 4;
  s.army = { out, back, applied: false };
  g.advance(back * TERM * 1440 - 7 * 1440 + 10 * 60 - s.t); // 복학 신청 기간 (개강 한 주 전)
  s.army.prev = s.tt.prev; // 입대 전 마지막 학기 성적 (학점 제한·장학에 쓴다)
  await D.fade(false, { ms: 600 });
  g.refreshHUD();
  applyReturn(g);
}
// 복학 신청 (이루넷). 놓치면 제적이라 닫을 수 없다
function applyReturn(g) {
  const s = g.s, a = s.army;
  g.modal('🎖️ 전역', `<p>무사히 전역했어요. 1년 6개월 수고했어요!</p>
    <div class="pt-head"><b>이루넷</b><span>학적 · 복학 신청</span></div>
    <p class="small">${g.termText(a.back)} 복학 신청 기간이에요. 휴학이 끝나는 학기의 복학 기간에 신청하지 않으면 <b>제적</b>돼요.</p>`, [
    { label: '복학 신청하기', cls: 'primary', onClick: () => {
      a.applied = true;
      g.nextTerm();
      if (!s.tt.prev && a.prev) s.tt.prev = a.prev;
      delete a.prev;
      // 예비군: 2학기 복학이면 2차(9~10월), 1학기 복학이면 여름방학 1차
      a.drill = a.back % 2 === 1 ? { round: 2, day: a.back * TERM + 4 * 7 + 2 } : { round: 1, day: null };
      syncDrillAction(g); g.save(); g.refreshHUD();
      g.modal('🏫 복학', `<p>${g.termText()} 복학! 다시 캠퍼스로 돌아왔어요.</p>
        <p class="muted small">이제 학생예비군이에요. 예비군 전입신고는 대학직장예비군연대가 한꺼번에 해 줘서 따로 안 해도 돼요.<br>${a.drill.day != null ? `기본훈련(8시간)은 ${md(a.drill.day)}. 07:40 대강당 앞에서 학교 버스가 떠나요.` : '기본훈련(8시간) 1차는 여름방학이에요.'}</p>`, [{ label: '확인', cls: 'primary next' }]);
      g.chat?.dm?.('dakyung', '복학 축하해!! 🎉 이번 학기 같이 다니자. 밥 한번 먹어!');
    } },
  ], { noClose: true });
}

// ------------------------------------------------------------ 예비군 문자 (chat.daily 에서 하루 한 번)
const WHO = '대학직장예비군연대';
const text = (g, t) => g.story.phone?.({ from: WHO, text: t, ms: 7000 });
export function drillNotices(g, d) {
  const dr = drillOf(g);
  if (!dr) return;
  // 여름방학 1차를 안 받고 2학기가 됐으면 2차(5주차 수요일)로
  if (dr.round === 1 && g.term % 2 === 1) { dr.round = 2; dr.day = g.term * TERM + 4 * 7 + 2; }
  if (dr.day == null) return;
  if (d === dr.day - 3) text(g, `[학생예비군 ${dr.round}차 기본훈련] ${md(dr.day)} 8시간, 금곡 예비군훈련장. 07:40 대강당 앞 학교 버스 출발 (개별 이동은 08:50까지 도착). 빠진 수업은 훈련 확인서로 이루넷에서 출석인정을 신청해요.`);
  else if (d === dr.day - 1) text(g, '내일 예비군 훈련! 07:40 대강당 앞 학교 버스예요. 일찍 자요.');
  else if (d === dr.day) text(g, '오늘 예비군 훈련! 07:40 대강당 앞 학교 버스 출발.');
  else if (d > dr.day) { // 못 갔다: 3차(10주차 수요일)로, 3차도 못 가면 끝
    if (dr.round < 3) {
      dr.round = 3; dr.day = Math.floor(d / TERM) * TERM + 9 * 7 + 2;
      if (dr.day <= d) dr.day = (Math.floor(d / TERM) + 1) * TERM + 9 * 7 + 2;
      text(g, `기본훈련 불참으로 3차(${md(dr.day)})에 다시 배정됐어요. 3차까지 무단 불참하면 고발될 수 있어요.`);
    } else { dr.gaveUp = true; text(g, '3차 기본훈련에도 불참했어요. 예비군법에 따라 고발될 수 있어요.'); }
  }
  syncDrillAction(g);
}
// 대강당 장소에 '예비군 버스' 행동을 훈련이 잡혀 있을 때만 둔다
const BUS_ACT = { type: 'drillbus', label: '🪖 예비군 학교 버스 타기 (07:40)' };
export function syncDrillAction(g) {
  const P = g.placeById?.hall;
  if (!P) return;
  const on = !!drillOf(g)?.day, i = P.actions.findIndex((a) => a.type === 'drillbus');
  if (on && i < 0) P.actions.push(BUS_ACT); else if (!on && i >= 0) P.actions.splice(i, 1);
}

// 대강당 앞 단추 (game.actionButton)
export function drillAction(g, P, a) {
  const dr = drillOf(g), h = g.hour;
  if (!dr || dr.day == null) return { label: a.label, sub: '복학한 학생예비군만 · 훈련 날 아침', disabled: true };
  if (g.day !== dr.day) return { label: a.label, sub: `${dr.round}차 훈련: ${md(dr.day)} 07:40`, disabled: true };
  if (h < 6.5) return { label: a.label, sub: '06:30부터 버스가 기다려요', disabled: true };
  if (h <= DRILL.bus) return { label: '🪖 예비군 학교 버스 타기', sub: `07:40 출발 · 금곡 예비군훈련장 · 8시간`, onClick: () => runDrill(g, {}) };
  if (h < DRILL.self - 0.5) return { label: '🚕 버스를 놓쳤다! 택시로 금곡까지', sub: `08:50까지 도착 · ${DRILL.taxi.toLocaleString('ko-KR')}원`, disabled: g.s.money < DRILL.taxi, onClick: () => { g.s.money -= DRILL.taxi; runDrill(g, { taxi: true }); } };
  return { label: a.label, sub: '오늘 훈련 시간에 늦었어요', disabled: true };
}

// ------------------------------------------------------------ 훈련장 세트: 산, 사격장, 막사. 원점은 사로 가운데, 표적은 -z 쪽
function buildRange(rr) {
  const grp = new THREE.Group(); grp.name = '금곡 예비군훈련장 (세트)';
  const B = Boxes();
  B.box(700, 0.1, 700, 0, -0.05, -120, '#7d7a55'); // 땅 (흙·마른 풀)
  B.box(40, 0.12, 8, 0, 0, 2, '#9d9a88'); // 사대
  for (let i = 0; i < 8; i++) { const x = -14 + i * 4; B.box(3.2, 0.7, 0.9, x, 0.35, -0.6, '#8a7a5a'); B.box(0.12, 1.6, 0.12, x - 1.9, 0.8, -0.2, '#e8e4da'); } // 모래주머니 사로, 사로 표지
  for (let i = 0; i < 12; i++) B.box(1.2, 4 + rr() * 2, 1.2, -60 + i * 10, 2.5, -130, '#4d5d3a'); // 표적 뒤 둑 나무
  B.box(140, 6, 8, 0, 3, -140, '#6b6b45'); // 표적 뒤 흙 둑
  B.box(18, 4.2, 8, 22, 2.1, 22, '#c9c4b2'); B.box(18.6, 0.4, 8.6, 22, 4.4, 22, '#6e7f66'); // 막사
  B.box(4, 2.4, 0.1, 14, 1.2, 17.95, '#8b8f93');
  B.box(0.2, 7, 0.2, -24, 3.5, 6, '#d6d8da'); // 깃대
  grp.add(B.mesh(lam({ vertexColors: true })));
  ridges(grp, { cx: 0, cz: -40, r0: 260, r1: 480, h0: 50, h1: 140, color: '#4a5e45', n: 30 });
  // 표적 (사람 윤곽 판): 100·200·250m
  const tgM = lam({ color: '#3d4a33' }), tg = [];
  for (const [i, d] of [[0, 100], [1, 200], [2, 250]].map(([i, d]) => [i, d])) {
    const pv = new THREE.Group(); pv.position.set(-2 + i * 2, 0, -d); grp.add(pv);
    const s = 1 + d / 140; // 멀어도 보이게 조금 크게
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, 0.9 * s, 0.05), tgM); body.position.y = 0.45 * s; pv.add(body);
    const head = new THREE.Mesh(new THREE.CircleGeometry(0.2 * s, 18), tgM); head.position.y = 1.08 * s; pv.add(head);
    tg.push(pv);
  }
  // 예비군들: 얼룩무늬 대신 국방색 상하의
  const look = (i) => ({ shirt: ['#5b6b3a', '#56633a', '#4f5c36'][i % 3], pants: '#4a5535', hair: '#1d1a19', hairStyle: 0, outer: 1, inner: '#3c4430', shoe: '#2a2620', bag: null, tee: false, shorts: false, skirt: false });
  const mates = [];
  for (let i = 0; i < 7; i++) { if (i === 3) continue; const ch = person(look(i), { x: -14 + i * 4, z: 0.6, bag: null }); faceTo(ch, -14 + i * 4, -50); ch.armL.rotation.x = ch.armR.rotation.x = -1.3; grp.add(ch.root); mates.push(ch); }
  const officer = person({ ...look(0), shirt: '#3f4a2c', outer: 0 }, { x: 6, z: 5.5, bag: null }); faceTo(officer, 0, 0); grp.add(officer.root);
  return { group: grp, tg, mates, officer };
}

export async function runDrill(g, { taxi = false } = {}) {
  const D = g.cine, st = g.story, s = g.s, dr = s.army.drill;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  const T0 = '교관';
  g.player.setRiding(false);
  D.begin({ hour: 7.7 });
  await D.fade(true);
  g.player.obj.visible = false;
  // 1. 버스 (또는 택시): 정문을 나서는 창밖
  const side = sideOf(), bus = busFrame(), grp0 = new THREE.Group(); grp0.add(bus); D.setPiece(grp0);
  let k = 0;
  const ahead = () => { const [[x0, z0], [x1, z1]] = ROAD; const x = x0 + (x1 - x0) * Math.min(1, k + 0.35), z = z0 + (z1 - z0) * Math.min(1, k + 0.35); return V(x + side[0] * 18, g.world.groundAt(x, z) + 3, z + side[1] * 18); };
  D.frame(() => busAt(g, bus, k, side), ahead);
  await D.fade(false, { ms: 700 });
  D.caption(taxi ? '택시로 금곡까지' : '학생예비군 기본훈련', { sub: taxi ? '08:50까지 도착해야 한다' : '07:40 대강당 앞 학교 버스 · 남양주 금곡', ms: 3000 });
  await D.tween(6000, (v) => { k = v; }, (v) => v);
  await D.fade(true, { ms: 900 });
  // 2. 훈련장
  let r0 = 77; const rr = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildRange(rr); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true, keepSky: true });
  g.viewHour = 9.5;
  D.frame(W(V(-8, 2.6, 12)), W(V(4, 1, -30)));
  await D.fade(false, { ms: 900 });
  await D.caption('금곡 예비군훈련장', { sub: '오늘 하루 8시간 · 09:00 입소', ms: 2400 });
  await say([
    { who: T0, text: '학생예비군 여러분, 반갑습니다. 오늘은 사격, 안보교육, 시가지 전투 순서로 진행합니다.' },
    { who: T0, text: '안전이 최우선입니다. 통제에 꼭 따라 주세요.' },
  ]);
  // 3. 사격: 표적 셋 (100·200·250m)
  const fp = D.firstPerson(W(V(-2, 0.95, 0.9)), { yaw: Math.PI, pitch: -0.02, look: false });
  let hit = 0;
  const fov0 = g.cam.camera.fov;
  for (const [i, d] of [100, 200, 250].entries()) {
    const zone = [[0.4, 0.6], [0.44, 0.58], [0.46, 0.56]][i];
    const aim = W(V(-2 + i * 2, 0.8 + d / 220, -d));
    await D.moveEye(W(V(-2, 0.95, 0.9)), { yaw: Math.atan2(aim.x - fp.eye.x, aim.z - fp.eye.z), pitch: Math.atan2(aim.y - fp.eye.y, Math.hypot(aim.x - fp.eye.x, aim.z - fp.eye.z)), ms: 700 });
    D.zoom([12, 7, 6][i], 500);
    const p = await gauge({ title: `사격 ${i + 1}/3 · ${d}m 표적`, hint: g.input.isTouch ? '조준선이 가운데 올 때 화면을 누르세요' : '조준선이 가운데 올 때 Space · Enter · E', ms: 1100, zone, left: '왼쪽', mid: '명중', right: '오른쪽',
      onMove: (v) => { fp.dy = (v - 0.5) * 0.06; } });
    const ok = p >= zone[0] && p <= zone[1];
    D.shake(0.06); await wait(160); D.shake(0);
    if (ok) { hit++; await D.tween(400, (v) => { R.tg[i].rotation.x = -v * 1.5; }); }
    g.toast(ok ? `🎯 ${d}m 명중!` : `💨 ${d}m 빗나감`, ok ? 'good' : '');
    await D.zoom(fov0, 400); fp.dy = 0;
    await wait(300);
  }
  await say([{ who: T0, text: hit === 3 ? '세 발 모두 명중! 오늘 사격 우수자입니다. 조기 퇴소 대상이에요.' : hit ? `${hit}발 명중, 수고했어요.` : '괜찮아요, 다음 훈련 때 다시 해 봅시다.' }]);
  // 4. 점심 · 안보교육 · 시가지 전투 (요약)
  await D.fade(true, { ms: 700 });
  D.frame(W(V(30, 3.4, 4)), W(V(18, 1.5, 22)));
  g.viewHour = 13;
  await D.fade(false, { ms: 700 });
  await D.caption('12:00 점심 · 13:00 안보교육 · 15:00 시가지 전투', { sub: '도시락 먹고, 졸음을 참고, 땀을 흘렸다', ms: 2600 });
  g.viewHour = 16.8;
  await D.caption(hit === 3 ? '15:30 조기 퇴소' : '17:00 퇴소', { sub: '훈련 끝! 빠진 수업은 이루넷에서 출석인정을 신청해요', ms: 2400 });
  await D.fade(true, { ms: 800 });
  D.end();
  // 결과: 시간 · 체력 · 공결 증빙(이루넷 출석인정 신청, uoslife.js) · 마일리지
  const endH = hit === 3 ? 16.5 : 18;
  const today = g.day;
  (s.proofs ||= []).push({ day: today, kind: 'drill', name: '예비군 훈련 확인서', end: endH });
  if (g.day === today) g.advance(Math.max(0, today * 1440 + endH * 60 - s.t));
  s.energy = Math.max(0, s.energy - 35);
  dr.done = true; dr.hit = hit; s.army.drills = (s.army.drills || 0) + 1;
  syncDrillAction(g);
  g.gainXP(g.boost ? g.boost(40 + hit * 10) : 40 + hit * 10);
  g.save(); g.refreshHUD();
  await D.fade(false, { ms: 600 });
  g.toast(`🪖 학생예비군 기본훈련 끝 · 사격 ${hit}/3${taxi ? ' · 택시비 3만 2천 원' : ''} · 📱학교생활 → 출석인정 신청`, 'gold');
}
