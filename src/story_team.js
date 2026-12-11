// 팀플 (docs/구현계획.md D '팀플', 3단계 4월): 1장에서 짠 팀플 조(안준호, 채명석)에 한 명이 더 있다 (최현우, 늘 빠지는 조원).
//   1) 중앙도서관 3층 스터디룸 회의 (3~7주차): 또 안 온 현우를 어떻게 할지 고른다 → 역할표를 정하고 발표 날을 잡는다
//      회의 전에 스터디룸 예약 화면 (facility.js runStudyRoom, 사용자 2026-12-10 요청): 방·시간을 고르고 배석기 인증까지. 예약 시각에 모여 예약한 시간만큼 회의한다
//   2) 그 수업 강의실에 가면 바로 (2026-12-07부터 날·시각 상관없이): 강의실 앞 화면 옆에 서서 1인칭으로 발표. 떨려서 화면이 흔들리고, 숨을 고르는 타이밍 게임으로 가라앉힌다
//      → 교수님 질문 → 결과. 그 수업 요일에 발표하면 그 수업 출석으로 친다
// 출처: 중앙도서관 3층 스터디룸 (1장 대사, 학교 도서관 안내). 조별 기여도 평가는 많은 수업에서 쓰는 방식 (일반론)
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { MAIN_QUESTS } from './content.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { buildRoom, RD, examOf } from './exam.js';
import { person, faceTo } from './story_mt.js';
import { gauge } from './meetup.js';
import { wait } from './cine.js';
import { runStudyRoom } from './facility.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TERM = 112;
const RIDER = '최현우'; // 늘 빠지는 조원 (CAST 밖, 대사 이름만)
const RIDER_LOOK = { shirt: '#6b6f78', pants: '#2a2f38', hair: '#24201d', hairStyle: 1, outer: 0, inner: '#d8d8d4', bag: '#20262e' };
const MATES = ['junseo', 'harin'];
// 팀플 과목: 시간표의 첫 전공 과목 (없으면 첫 과목)
export const teamCourse = (s) => (s.tt?.list || []).find((o) => !o.done && o.cat === 'major') || (s.tt?.list || []).find((o) => !o.done);
export const termWeek = (day) => Math.floor((day % TERM) / 7) + 1;
// 회의 날 뒤 5일부터, 그 과목이 있고 시험 주가 아닌 첫날
function ptDayOf(e, day) {
  for (let d = day + 5; d < day + 21; d++) if (Math.floor(d / TERM) === Math.floor(day / TERM) && !examOf(d) && e.days.some((x) => x.d === d % 7)) return d;
  return null;
}
// 발표는 아무 날이나 그 강의실에 가면 한다 (사용자 2026-12-07 "강의실 가면 바로 발표하는 거로", game.js classButtons).
// 과목이 없어졌으면 (학기가 바뀜) 회의부터 다시 (game.js rollDaily)
export function reschedulePT(g) {
  const s = g.s, T = s.flags?.team;
  if (!T || T.done || (s.tt?.list || []).some((o) => o.name === T.course && !o.done)) return;
  s.flags.team = null; if (s.tours?.teampt) delete s.tours.teampt[0]; // 회의부터 다시 (퀘스트 칸도)
}
// 회의를 열 수 있나: { ok, why }
export function meetState(g) {
  const s = g.s, f = s.flags || {}, w = termWeek(g.day), e = teamCourse(s);
  if (f.team) return { ok: false, why: f.team.done ? '팀플 발표를 마쳤어요' : `발표: ${f.team.course} 강의실에 가면 바로 해요` };
  if (!f.teamRole && g.s.quest <= MAIN_QUESTS.findIndex((q) => q.id === 'story1')) return { ok: false, why: "1장 '팀플 조원 구하기'를 마치면 열려요" }; // 옛 저장은 역할이 이야기 기록에만 남아 지워졌다 → 1장을 마쳤으면 연다
  if (!e) return { ok: false, why: '시간표에 수업이 있어야 해요' };
  if ((w < 3 || w > 7) && g.mainQuest()?.id !== 'teampt') return { ok: false, why: '3~7주차에 모여요' }; // 주 퀘스트 '팀플' 차례면 언제든 (순서대로, 놓침 없이)
  if ((g.hour < 10 || g.hour >= 21) && g.mainQuest()?.id !== 'teampt') return { ok: false, why: '오전 10시~오후 9시에 모여요' };
  if (!ptDayOf(e, g.day)) return { ok: false, why: '이번 학기엔 발표할 수업 날이 남지 않았어요' };
  return { ok: true, e };
}

// 말하는 사람 비추기 (아무도 안 말하면 천천히 둘레를 돈다)
function talkCam(D, cam, S) {
  const cp = V(0, 0, 0), cl = V(0, 0, 0), tp = V(0, 0, 0), tl = V(0, 0, 0);
  let first = true;
  D.shot((dt, t) => {
    const h = S.focus && S.focus !== 'me' && S.heads[S.focus], C0 = S.center;
    if (S.fix) { tp.copy(S.fix[0]); tl.copy(S.fix[1]); }
    else if (h) {
      const d = V(h.x - C0.x, 0, h.z - C0.z); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize();
      tp.set(C0.x - d.x * 1.2 + d.z * 0.5, h.y + 0.12, C0.z - d.z * 1.2 - d.x * 0.5); tl.copy(h).add(V(0, -0.08, 0));
    } else { const a = 0.6 + t * 0.09; tp.set(C0.x + Math.sin(a) * S.r, C0.y + S.h, C0.z + Math.cos(a) * S.r); tl.copy(C0).add(V(0, 0.4, 0)); }
    // 카메라가 1m 넘게 옮겨 가야 하면 (둘레 ↔ 말하는 사람, 말하는 사람끼리, 사진 자리) 미끄러지지 않고 바로 자른다 (한강·총MT와 같은 고침, 사용자 2026-12-11 "그렇게 해줘")
    const k = first || cp.distanceTo(tp) > 1 ? 1 : 1 - Math.exp(-dt * 2.2);
    first = false;
    cp.lerp(tp, k); cl.lerp(tl, k); cam.position.copy(cp); cam.lookAt(cl);
  });
}
function talkers(g, S) {
  const st = g.story;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); for (const L of lines) { S.focus = L.who; await st.runLines([L]); } $('st-sub').classList.add('hidden'); S.focus = null; };
  const choose = async (opts) => {
    $('st-sub').classList.remove('hidden'); S.focus = 'me';
    const o = await st.ask(opts);
    $('st-sub').classList.add('hidden');
    if (o.bond) st.bond(o.bond);
    if (o.lines) await say(o.lines);
    return o;
  };
  return { say, choose };
}

// ------------------------------------------------------------ 세트: 중앙도서관 3층 스터디룸 (유리벽, 긴 탁자, 벽 TV, 화이트보드)
function roleTex(roles) {
  return canvasTex(768, 384, (x, W, H) => {
    x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1d3f8a'; x.font = `800 40px ${FONT}`; x.fillText('팀플 역할 · 마감', 28, 56);
    x.strokeStyle = '#1d3f8a'; x.lineWidth = 3; x.beginPath(); x.moveTo(28, 72); x.lineTo(W - 28, 72); x.stroke();
    x.font = `600 30px ${FONT}`;
    roles.forEach(([who, what, col], i) => { x.fillStyle = col || '#222'; x.fillText(`${who}`, 36, 126 + i * 58); x.fillStyle = '#333'; x.fillText(`— ${what}`, 220, 126 + i * 58); });
  });
}
function buildStudyRoom(people, roles) {
  const grp = new THREE.Group(); grp.name = '중앙도서관 스터디룸 (팀플 세트)';
  const B = Boxes(), W = 2.6, D = 2.2, H = 2.6;
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(14, 0.1, 12, 0, -0.05, 0, '#7c8590'); // 카펫 (방 밖 열람실까지)
  B.box(W * 2, 0.06, D * 2, 0, H + 0.03, 0, '#f4f4f2'); B.box(14, 0.06, 12, 0, H + 1.2, 0, '#e8e8e6');
  B.box(W * 2, H, 0.12, 0, H / 2, -D, '#e9e6df'); // 뒷벽 (TV, 화이트보드)
  for (const sx of [-1, 1]) B.box(0.08, H, 0.08, sx * W, H / 2, D, '#9aa3ab'); // 앞 유리벽 틀
  for (const sx of [-1, 1]) B.box(0.08, H, D * 2, sx * W, H / 2, 0, '#e3e0d9'); // 옆벽
  // 탁자와 의자 넷 (짝 맞춰 마주 봄)
  B.box(2.4, 0.05, 1.0, 0, 0.74, 0, '#e8e2d6'); for (const sx of [-1, 1]) B.box(0.06, 0.72, 0.8, sx * 1.1, 0.36, 0, '#9a9690');
  const chairs = [[-0.6, -0.85], [0.6, -0.85], [-0.6, 0.85], [0.6, 0.85]];
  for (const [x, z] of chairs) { B.box(0.46, 0.06, 0.46, x, 0.46, z, '#3b4a6b'); B.box(0.46, 0.5, 0.06, x, 0.74, z + Math.sign(z) * 0.22, '#3b4a6b'); B.box(0.05, 0.44, 0.05, x, 0.22, z, '#555'); }
  // 노트북 둘, 음료, 출력물
  for (const [x, z, r] of [[-0.6, -0.3, 0], [0.6, 0.3, Math.PI]]) { B.box(0.34, 0.02, 0.24, x, 0.775, z, '#bfc4c9', r); B.box(0.34, 0.22, 0.015, x, 0.89, z - Math.cos(r) * 0.12, '#2a2f36', r); }
  B.box(0.21, 0.005, 0.3, 0.1, 0.77, -0.1, '#fbfaf5', 0.3); B.box(0.21, 0.005, 0.3, -0.2, 0.772, 0.15, '#fbfaf5', -0.2);
  // 방 밖 열람실 책장 줄
  for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; B.box(1.8, 2.0, 0.4, x, 1.0, D + 2.6, '#8a6a48'); for (let r = 0; r < 4; r++) B.box(1.7, 0.36, 0.3, x, 0.3 + r * 0.48, D + 2.55, ['#7a3a3a', '#3a5a7a', '#5a6a3a', '#8a7a5a'][(i + r) % 4]); }
  grp.add(B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
  // 유리 (옅게 비친다)
  const glass = new THREE.MeshLambertMaterial({ color: '#cfe3ee', transparent: true, opacity: 0.18, depthWrite: false });
  add(new THREE.PlaneGeometry(W * 2, H), glass, 0, H / 2, D);
  // 벽 TV (노트북 화면을 띄움), 화이트보드 (역할표)
  const tvT = canvasTex(640, 360, (x, w, h) => {
    x.fillStyle = '#f5f7fb'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d3f8a'; x.fillRect(0, 0, w, 64);
    x.fillStyle = '#fff'; x.font = `700 32px ${FONT}`; x.fillText('발표 자료 v3 (최종_진짜최종)', 22, 44);
    x.fillStyle = '#c9d3e6'; for (let i = 0; i < 4; i++) x.fillRect(30, 100 + i * 56, 360 - i * 50, 22);
    x.fillStyle = '#4f8fd6'; for (let i = 0; i < 5; i++) { const bh = 40 + ((i * 37) % 90); x.fillRect(440 + i * 34, 320 - bh, 24, bh); }
  });
  add(new THREE.BoxGeometry(1.5, 0.88, 0.06), new THREE.MeshLambertMaterial({ color: '#16181c' }), -1.05, 1.6, -D + 0.1);
  add(new THREE.PlaneGeometry(1.42, 0.8), new THREE.MeshBasicMaterial({ map: tvT, toneMapped: false }), -1.05, 1.6, -D + 0.135);
  const board = add(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshLambertMaterial({ map: roleTex(roles), emissive: '#333' }), 1.15, 1.5, -D + 0.07);
  add(new THREE.BoxGeometry(1.0, 0.03, 0.4), new THREE.MeshBasicMaterial({ color: '#fbfcff', toneMapped: false }), 0, H - 0.01, 0);
  // 사람: 나는 앞줄 왼쪽, 조원은 마주 보고. 현우 자리는 비어 있다
  const heads = {}, chars = {};
  people.forEach((p, i) => {
    const [x, z] = chairs[i];
    const ch = person(p.look, { x, y: SIT_DROP, z, bag: null }); faceTo(ch, x, 0);
    sit(ch); ch.armL.rotation.x = ch.armR.rotation.x = -1.0;
    grp.add(ch.root); heads[p.id] = V(x, 1.18, z); chars[p.id] = ch;
  });
  return { group: grp, heads, chars, board, empty: chairs[people.length] };
}

// ------------------------------------------------------------ 1) 스터디룸 회의
// 돌려주는 값: 회의를 했으면 true. 예약 화면을 ✕·Esc 로 닫으면 회의 없이 false
export async function runTeamMeet(g, e) {
  const B = await runStudyRoom(g, { come: MATES.map((id) => CAST[id].name), away: RIDER }); // 현우는 단톡을 안 읽어 셋이 쓴다
  if (!B) return false;
  g.advance(B.wait); // 예약한 시각까지 기다렸다가 들어간다
  const D = g.cine, st = g.story, s = g.s, cam = g.cam.camera;
  const [J, H] = MATES, role = s.flags.teamRole || '자료 조사';
  const people = [{ id: 'me', look: s.look }, ...MATES.map((id) => ({ id, look: CAST[id].look }))];
  const S = { focus: null, fix: null, heads: {}, center: V(0, 0, 0), r: 2.0, h: 1.5 };
  const { say, choose } = talkers(g, S);
  D.begin({ hour: 12.5 }); // 닫힌 방: 밝은 형광등 (총MT 방·번개 세트와 같다)
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z);
  const roles0 = [[s.name, role, '#1d3f8a'], [CAST[J].name, role === '발표 자료' ? '자료 조사' : '발표 자료', '#2f8f6b'], [CAST[H].name, '보고서 정리', '#c9772f'], [RIDER, '???', '#b0b0b0']];
  const R = buildStudyRoom(people, roles0);
  R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  const W = (v) => v.clone().add(base);
  S.heads = Object.fromEntries(Object.entries(R.heads).map(([k, v]) => [k, W(v)]));
  S.center = W(V(0, 0.75, 0));
  talkCam(D, cam, S);
  await D.fade(false, { ms: 900 });
  await D.caption('중앙도서관 3층 · 스터디룸', { sub: `${e.name} 팀플 회의 · ${B.label}`, ms: 2200 });
  await say([
    { who: J, text: '다 왔지? …현우는?' },
    { who: H, text: '또 안 왔네. 단톡도 안 읽었어.' },
    { who: `${RIDER} (단톡)`, text: '죄송해요ㅠㅠ 오늘 알바가 갑자기 잡혀서… 다음엔 꼭 갈게요!' },
    { who: J, text: '이번이 세 번째야. 어떻게 할까?' },
  ]);
  const o = await choose([
    { label: '맡을 일과 마감일을 정해서 단톡에 올리자', rider: 'split', bond: { [J]: 1 }, lines: [
      { who: J, text: '좋아. 현우는 참고문헌 정리, 금요일 밤까지. 안 하면 그때 다시 얘기하자.' },
      { who: `${RIDER} (단톡)`, text: '넵!! 금요일까지 꼭 할게요 🙏' }] },
    { label: '교수님께 말씀드리자', rider: 'prof', bond: { [H]: 1 }, lines: [
      { who: H, text: '조별 평가 때 기여도 적는 칸이 있대. 그때 있는 그대로 쓰자.' },
      { who: J, text: '그래, 일단 우리 할 건 하고.' }] },
    { label: '그냥 우리끼리 하자', rider: 'self', bond: { [J]: 1, [H]: 1 }, lines: [
      { who: J, text: '…그래. 대신 우리가 좀 더 고생하자.' },
      { who: H, text: '오늘 밤까지 끝내 보자. 커피 내가 쏜다 ☕' }] },
  ]);
  const roles = [...roles0];
  roles[3] = [RIDER, o.rider === 'split' ? '참고문헌 정리 (금 마감)' : o.rider === 'prof' ? '(기여도 평가에 적기)' : '(우리가 나눠 맡음)', '#b0576f'];
  R.board.material.map.dispose(); R.board.material.map = roleTex(roles); R.board.material.needsUpdate = true;
  S.fix = [W(V(0.5, 1.45, 0.4)), W(V(1.15, 1.45, -2.2))];
  await wait(1800);
  S.fix = null;
  const d = ptDayOf(e, g.day);
  await say([
    { who: J, text: `발표는 ${e.name} 강의실(${e.b} ${e.room})에서 해. 준비되면 바로 가자! 각자 맡은 부분은 각자 발표하는 걸로!` },
    { who: 'me', text: `(${role} 맡은 거 잘 준비해야지…)` },
  ]);
  await D.fade(true, { ms: 800 });
  s.flags.team = { day: d, course: e.name, rider: o.rider };
  g.advance(B.hours * 60); // 예약한 시간만큼 (예전엔 늘 두 시간)
  D.end();
  await D.fade(false, { ms: 700 });
  g.gainXP(g.boost ? g.boost(25) : 25);
  g.toast(`👥 팀플 회의 끝! ${e.b} ${e.room}(${e.name} 강의실)에 가면 바로 발표해요`, 'gold');
  return true;
}

// ------------------------------------------------------------ 2) 발표 날
const SLIDES = (course, role) => [
  ['1. 조사 배경', `${course} 수업에서 배운 개념을\n우리 학교 사례에 적용해 봤습니다`],
  ['2. 조사 방법 · 결과', `설문 120명 · 공공데이터\n(${role} 담당 부분)`],
  ['3. 결론과 제안', '정리하면 세 가지입니다\n질문 받겠습니다'],
];
function slideTex(i, [title, body], course) {
  return canvasTex(1024, 576, (x, W, H) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1d3f8a'; x.fillRect(0, 0, W, 14); x.fillRect(0, H - 40, W, 40);
    x.fillStyle = '#16202a'; x.font = `800 60px ${FONT}`; x.fillText(title, 60, 120);
    x.fillStyle = '#4f8fd6'; x.fillRect(60, 144, 120, 6);
    x.fillStyle = '#333'; x.font = `500 40px ${FONT}`; body.split('\n').forEach((l, k) => x.fillText(l, 60, 240 + k * 64));
    if (i === 1) { x.fillStyle = '#4f8fd6'; for (let k = 0; k < 5; k++) { const bh = 60 + ((k * 53) % 150); x.fillRect(640 + k * 64, 480 - bh, 44, bh); } }
    x.fillStyle = '#fff'; x.font = `500 22px ${FONT}`; x.fillText(`${course} · ${i + 1}조`, 24, H - 12);
  });
}
// 돌려주는 값: { calm, qa, grade }
export async function runTeamPT(g, e, x) {
  const D = g.cine, st = g.story, s = g.s, cam = g.cam.camera, T = s.flags.team, role = s.flags.teamRole || '자료 조사';
  const S = { focus: null, fix: null, heads: {}, center: V(0, 0, 0), r: 3, h: 1.6 };
  const { say, choose } = talkers(g, S);
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  D.begin({ hour: Math.max(9, Math.min(17, x.s / 60)) });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, P0.y + 400, P0.z);
  const R = buildRoom(e.name, '팀 발표', { sid: s.sid, name: s.name }, g.day * 17 + x.s);
  R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true });
  const W = (v) => v.clone().add(base);
  S.center = W(V(0, 0.75, 0)); // 말하는 사람 비추는 카메라의 기준점 = 강의실 가운데 (빠져 있어 교수님·조원이 말할 때 카메라가 지도 원점으로 날아갔다. 사용자 2026-12-09 "팀플 발표할 때 화면 전환이 이상해")
  // 내려온 스크린 (가운데 칠판을 가린다)
  const slides = SLIDES(e.name, role);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9), new THREE.MeshBasicMaterial({ map: slideTex(0, slides[0], e.name), toneMapped: false }));
  scr.position.set(0, 1.72, -RD + 0.3); R.group.add(scr);
  // 우리 조: 나는 교탁 뒤, 조원들은 스크린 왼쪽에 선다. 현우는 '일 나누기'를 골랐을 때만 온다
  const team = [{ id: 'me', look: s.look }, ...MATES.map((id) => ({ id, look: CAST[id].look }))];
  if (T.rider === 'split') team.push({ id: RIDER, look: RIDER_LOOK });
  const spots = { me: [2.2, -RD + 0.75] }, chars = {};
  team.forEach((p, i) => {
    const [px, pz] = spots[p.id] || [-2.9 + (i - 1) * 0.7, -RD + 1.1];
    const ch = person(p.look, { x: px, z: pz, bag: null }); ch.root.rotation.y = 0; R.group.add(ch.root); chars[p.id] = ch;
    S.heads[p.id] = W(V(px, 1.6, pz));
  });
  R.prof.root.position.set(-4.4, 0, -RD + 3.1); faceTo(R.prof, 0, -RD + 0.5);
  S.heads['교수님'] = W(V(-4.4, 1.6, -RD + 3.1));
  // 처음: 교실 뒤에서 앞을 본다
  S.fix = [W(V(0.6, 2.0, 5.4)), W(V(0, 1.5, -RD + 0.5))];
  talkCam(D, cam, S);
  await D.fade(false, { ms: 900 });
  await D.caption(`${e.name} · 조별 발표`, { sub: `${g.timeText()} · ${e.b} ${e.room}`, ms: 2200 });
  S.fix = null;
  await say([{ who: '교수님', text: '다음 조 나와서 발표하세요.' }, { who: MATES[0], text: '(작게) 떨지 마, 연습한 대로만 하자.' }]);
  // 1인칭: 교탁 뒤에서 학생들을 본다. 떨려서 화면이 흔들린다
  chars.me.root.visible = false;
  D.firstPerson(W(V(2.2, 1.6, -RD + 0.75)), { yaw: -0.12, pitch: -0.12, look: true, yawR: 1.2, pitchR: [-0.5, 0.4] });
  let amp = 1.0, calm = 0;
  D.shake(amp); D.blur(0.6);
  for (let i = 0; i < 3; i++) {
    scr.material.map.dispose(); scr.material.map = slideTex(i, slides[i], e.name); scr.material.needsUpdate = true;
    await say([{ who: 'me', text: i === 0 ? '안녕하세요, 저희 조 발표 시작하겠습니다… (목소리가 떨린다)' : i === 1 ? `다음은 제가 맡은 ${role} 부분입니다.` : '마지막으로 정리하겠습니다.' }]);
    const p = await gauge({ title: `숨 고르기 ${i + 1}/3`, hint: g.input.isTouch ? '바늘이 초록 칸에 올 때 화면을 눌러 숨을 고르세요' : '바늘이 초록 칸에 올 때 Space · Enter', ms: 1900,
      zone: [0.42, 0.64], left: '급함', mid: '차분', right: '늘어짐' });
    const ok = p >= 0.42 && p <= 0.64;
    if (ok) { calm++; amp *= 0.45; } else amp = Math.min(1.4, amp + 0.2);
    D.shake(amp); D.blur(amp > 0.6 ? 0.6 : 0);
    g.toast(ok ? '😮‍💨 숨을 골랐다. 목소리가 안정됐어요' : '😰 말이 빨라졌다…', ok ? 'good' : '');
    await wait(500);
  }
  D.shake(0); D.blur(0);
  // 질문
  await say([{ who: '교수님', text: '설문 120명은 어떻게 모았나요? 대표성이 있나요?' }]);
  const q = await choose([
    { label: '학과·학년이 고르게 섞이게 나눠 모았습니다', good: true },
    { label: '…친구들한테 돌렸습니다', lines: [{ who: '교수님', text: '음, 그럼 한쪽으로 치우쳤을 수 있겠네요. 한계에 적어 두세요.' }] },
    { label: `그건 ${RIDER} 학생이 맡아서…`, lines: [{ who: '교수님', text: '조 발표는 조원 모두가 내용을 알고 있어야 합니다.' }] },
  ]);
  if (q.good) await say([{ who: '교수님', text: '좋네요. 방법을 잘 설명했어요.' }]);
  const pts = calm + (q.good ? 1 : 0) + (T.rider === 'split' ? 1 : T.rider === 'prof' ? 0.5 : 0.5);
  const grade = pts >= 4.5 ? 'A+' : pts >= 3.5 ? 'A' : pts >= 2.5 ? 'B+' : pts >= 1.5 ? 'B' : 'C+';
  await say([{ who: '교수님', text: '수고했습니다. 박수.' }]);
  // 끝: 뒤에서 본 우리 조, 박수
  D.fp = null; chars.me.root.visible = true;
  for (const ch of Object.values(chars)) ch.armR.rotation.x = -0.4;
  S.fix = [W(V(-0.4, 1.9, 4.6)), W(V(0, 1.4, -RD + 0.8))];
  talkCam(D, cam, S);
  await D.caption(`발표 평가 ${grade}`, { sub: `숨 고르기 ${calm}/3 · 질문 ${q.good ? '잘 답함' : '아쉬움'} · ${T.rider === 'split' ? '모두 제 몫을 함' : T.rider === 'prof' ? '기여도는 평가에 적음' : '셋이서 해냄'}`, ms: 2600 });
  await D.fade(true, { ms: 700 });
  T.done = true; T.grade = grade;
  if (x.d === g.weekday) { e.att++; e.last = `${g.day}:${x.s}`; } // 발표한 날 = 출석 (그 수업 요일일 때만: 주 퀘스트 차례면 아무 날이나 발표한다)
  D.end();
  g.advance(Math.max(30, Math.min(x.dur, x.s + x.dur - Math.floor(g.minuteOfDay)))); // 수업 중이면 끝날 때까지, 아니면 30분~수업 길이
  await D.fade(false, { ms: 600 });
  st.bond(Object.fromEntries(MATES.map((id) => [id, 1])));
  g.gainXP(g.boost ? g.boost(50) : 50);
  g.toast(`🎤 팀플 발표 끝! 평가 ${grade} · 출석 인정`, 'gold');
  return { calm, qa: !!q.good, grade };
}
