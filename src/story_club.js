// 학생회관 과방·동아리방 (사용자 2026-12-09 피드백 아이디어 '동아리·학생회'의 동방 가 보기·학생회 면접, '장소'의 시험 기간 과방 밤샘)
//   학생회관 메뉴 '🚪 과방·동아리방 들르기' → 동아리방 / 학생회 면접 / (시험 기간 밤) 과방 밤샘. 서브 퀘스트로 오면 그 장면을 바로 (game.sideArrive)
//   - 동아리방: 든 동아리의 방 (content.js CLUBS 방 번호). 동아리가 없으면 보드게임 동아리 AVALON 이 구경시켜 준다
//   - 학생회 면접: 과방에서 우리 과 학생회 집행부 면접 (지원 동기 → 맞는 국). 한 번
//   - 과방 밤샘: 시험 주간 밤 8시~새벽 3시, 동기들과 과방에서 아침까지 → 다음 날 시험 준비 +25% (exam.js 도서관 밤샘과 같은 기록)
//   - 동아리 활동: 든 동아리 분과마다 활동 하나, 하루 한 번 (아래 '동아리 활동')
//   분위기(공강 때 쉬는 소파, 동방 대청소, 동방으로 시킨 택배 분실, 신입생 학생회 면접)는 에브리타임 자유게시판 글을 읽고 정함 (원문은 옮기지 않음)
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { CLUBS, QUIZ } from './content.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { person, faceTo } from './story_mt.js';
import { buildRoom } from './story_bday.js';
import { examWeek } from './events.js';
import { randomLook } from './figure.js';
import { takePhoto } from './photo.js';
import { wait } from './cine.js';
import { gauge } from './meetup.js';
import { QUIZ_TOPIC, quizTopic } from './quiz_topics.js';
import { runVolley } from './story_volley.js';
import { runTennis, runFreeThrow } from './court_games.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const RZ = 3.4; // story_bday.js 과방 세트 (문은 +z, 안쪽 벽 -z)

// 학생회관 단추 (game.actionButton 'rooms')
export function roomsAction(g, P, a) {
  const s = g.s;
  return { label: a.label, sub: '동아리방 · 동아리 활동 · 학생회 면접 · 시험 기간 밤샘', guide: ['clubroom', 'clubact', 'council', 'gwabang'], disabled: g.cineOpen,
    onClick: () => {
      if (s.sideOn === 'clubroom' && s.side?.clubroom == null) return runClubRoom(g);
      if (s.sideOn === 'council' && s.side?.council == null) return runCouncil(g);
      if (s.sideOn === 'clubact' && s.side?.clubact == null) { // 서브 퀘스트 '동아리 활동': 할 수 있으면 바로. 밖에서 과제 중이면 창을 띄우지 않고 알림만 (줍깅하다 학생회관을 지날 때)
        if (TASK) return g.toast(`${TASK.icon} ${TASK.name} 하는 중이에요`);
        if (actState(g).open) return runClubAct(g);
      }
      roomsMenu(g);
    } };
}
function roomsMenu(g) {
  const s = g.s, h = g.hour, wake = h < 6 ? g.day : g.day + 1, exam = examWeek(wake), night = h >= 20 || h < 3, did = s.flags.gwabang === wake, club = g.fun.club(), act = actState(g);
  g.modal('🚪 과방·동아리방', '<p class="muted small">학생회관에는 과방과 동아리방이 모여 있어요. 동아리방은 주로 지하층과 3층에 있고, 몇 곳은 미래관·건설공학관 지하에 있어요.</p>', [
    { label: '🎲 동아리방 가 보기', sub: club ? `${club.name} · ${club.room}` : '동아리가 없으면 보드게임 동아리가 구경시켜 줘요', type: 'clubroom', onClick: () => runClubRoom(g) },
    { label: `${act.A?.icon || '🎯'} 동아리 활동`, sub: !club ? '자주터 동아리 박람회에서 동아리에 들면 할 수 있어요' : TASK ? `${TASK.name} 하는 중이에요` : act.did ? '오늘 활동은 끝났어요 · 내일 또 해요' : `${act.A.name} · ${act.A.sub}`,
      type: 'clubact', disabled: !act.open, onClick: () => runClubAct(g) },
    { label: '🗳️ 학생회 면접 (과방)', sub: s.flags.council ? `집행부 ${s.flags.council.team} 합격!` : '우리 과 학생회 집행부 면접', type: 'council', disabled: !!s.flags.council, onClick: () => runCouncil(g) },
    { label: '🌙 과방에서 밤샘 (시험 기간)', sub: !exam ? '시험 기간 밤에만 해요' : did ? '오늘 밤은 이미 새웠어요' : night ? '동기들과 아침까지 · 다음 날 시험 준비 +25%' : '밤 8시부터 할 수 있어요',
      type: 'gwabang', disabled: !exam || !night || did, onClick: () => runGwabang(g) },
    { label: '닫기' },
  ]);
}

// 장면 공통: 자막 말하기·고르기, 세트를 내 자리 400m 위에 두고 시작
function kit(g) {
  const st = g.story;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.bond) st.bond(o.bond); if (o.lines) await say(o.lines); return o; };
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z);
  return { say, choose, base, W: (v) => v.clone().add(base) };
}
// 이름이 없는 사람 (동아리 선배, 학생회장): 이름으로 정한 무작위 생김새. 박물관 학예사·대동제 준비도 쓴다 (story_trace.js, story_festprep.js)
export function stranger(seed, at) {
  let k = seed;
  const r = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  return person({ ...randomLook(r), bag: null }, at);
}
// 친한 동기 셋 (밤샘). 동기 명단은 chat.js GROUP 과 같다
const MATES = ['harin', 'jungin', 'dakyung', 'junseo', 'seyeon', 'kjunho', 'junsang', 'yeojun', 'taehun', 'jeongbeom', 'jiwoo', 'seongju', 'janghyun', 'seohyun'];
const crewOf = (g) => { const B = g.s.bonds || {}; return MATES.map((id) => [id, (B[id] || 0) + Math.random()]).sort((a, b) => b[1] - a[1]).slice(0, 3).map((o) => o[0]); };

// ------------------------------------------------------------ 동아리방
function clubSet(club) {
  const grp = new THREE.Group(); grp.name = `${club.name} 동아리방 (세트)`;
  const B = Boxes(), RX = 2.8, RZ2 = 2.6, H = 2.5;
  B.box(RX * 2, 0.1, RZ2 * 2, 0, -0.05, 0, '#8f8a80');
  for (const [w, d, x, z] of [[RX * 2, 0.1, 0, -RZ2], [RX * 2, 0.1, 0, RZ2], [0.1, RZ2 * 2, -RX, 0], [0.1, RZ2 * 2, RX, 0]]) B.box(w, H, d, x, H / 2, z, '#e6e1d6');
  // 낡은 소파, 낮은 탁자 (보드게임 상자·과자), 사물함, 선반
  B.box(2.0, 0.42, 0.8, -0.3, 0.21, -RZ2 + 0.5, '#7a3b34'); B.box(2.0, 0.5, 0.18, -0.3, 0.62, -RZ2 + 0.18, '#6c332d');
  for (const sx of [-1, 1]) B.box(0.18, 0.55, 0.8, -0.3 + sx * 1.0, 0.3, -RZ2 + 0.5, '#6c332d');
  B.box(1.1, 0.05, 0.6, -0.3, 0.4, -RZ2 + 1.55, '#b98a5a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.05, 0.38, 0.05, -0.3 + sx * 0.5, 0.19, -RZ2 + 1.55 + sz * 0.25, '#7a5a38');
  B.box(0.34, 0.07, 0.24, -0.45, 0.46, -RZ2 + 1.5, '#2f6fb3'); B.box(0.22, 0.05, 0.16, -0.05, 0.45, -RZ2 + 1.62, '#e0a030'); B.box(0.12, 0.1, 0.06, 0.1, 0.48, -RZ2 + 1.45, '#d83a3a');
  for (let i = 0; i < 5; i++) B.box(0.45, 1.8, 0.45, RX - 0.3, 0.9, -RZ2 + 0.6 + i * 0.48, ['#8a9aa8', '#9aa8b4'][i % 2]);
  B.box(1.6, 0.04, 0.3, -RX + 0.2 + 0.8, 1.5, -RZ2 + 0.2, '#7a5a38');
  // 분과마다 소품: 공연 = 기타·앰프, 체육 = 공 바구니, 나머지 = 책·보드게임 더미
  if (club.branch === 'perform') { B.box(0.5, 0.6, 0.35, -RX + 0.5, 0.3, 0.2, '#222'); B.box(0.1, 0.9, 0.32, -RX + 0.45, 0.5, -0.6, '#a0522d', 0.3); B.box(0.04, 0.5, 0.05, -RX + 0.45, 1.15, -0.6, '#3a2a1a', 0.3); }
  else if (club.branch === 'sports') { B.box(0.6, 0.5, 0.45, -RX + 0.5, 0.25, 0.2, '#3a4a3a'); for (let i = 0; i < 3; i++) B.add(new THREE.SphereGeometry(0.11, 12, 8).translate(-RX + 0.38 + i * 0.13, 0.6, 0.2), ['#f2f2f2', '#e8a33a', '#3a6fd8'][i]); }
  else for (let i = 0; i < 6; i++) B.box(0.36, 0.07, 0.26, -RX + 0.9 + (i % 2) * 0.04, 1.56 + i * 0.075, -RZ2 + 0.2, ['#2f6fb3', '#c0563a', '#3f7f4a', '#e0b43c', '#7a4fa0', '#d6569a'][i]);
  grp.add(B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
  // 벽에 동아리 현수막, 게시판 쪽지, 천장 등
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshLambertMaterial({ map: canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = '#1d3a6b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd34d'; x.textAlign = 'center';
    x.font = `900 96px ${FONT}`; x.fillText(`${club.icon} ${club.name}`, w / 2, 120); x.font = `600 46px ${FONT}`; x.fillStyle = '#fff'; x.fillText(club.kind, w / 2, 205);
  }) }));
  banner.position.set(-0.3, 1.95, -RZ2 + 0.06); grp.add(banner);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), new THREE.MeshLambertMaterial({ map: canvasTex(416, 256, (x, w, h) => {
    x.fillStyle = '#b88a5a'; x.fillRect(0, 0, w, h);
    [['#fff3a8', '금요일 동방 대청소'], ['#ffd1dc', '택배는 동방 말고 집으로!'], ['#c9e8ff', '마지막 사람 불 끄기'], ['#d8f5c8', '이번 학기 정기 모임']].forEach(([c, t], i) => {
      x.fillStyle = c; x.fillRect(12 + (i % 2) * 202, 12 + Math.floor(i / 2) * 120, 190, 106); x.fillStyle = '#333'; x.font = `600 19px ${FONT}`; x.fillText(t, 22 + (i % 2) * 202, 70 + Math.floor(i / 2) * 120);
    });
  }) }));
  board.position.set(-RX + 0.06, 1.55, 1.2); board.rotation.y = Math.PI / 2; grp.add(board);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ2 * 2), new THREE.MeshBasicMaterial({ color: '#d9d5cc' })); // 천장: 위에서 오는 햇빛만 받으면 시커멓다
  ceil.position.y = H; ceil.rotation.x = Math.PI / 2; grp.add(ceil);
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ color: '#fbfcff', toneMapped: false }));
  lamp.position.set(0, H - 0.01, 0); lamp.rotation.x = Math.PI / 2; grp.add(lamp);
  return { grp, RZ2 };
}
export async function runClubRoom(g) {
  const D = g.cine, s = g.s, mine = g.fun.club(), club = mine || CLUBS.find((c) => c.id === 'avalon'), first = s.flags.clubroom == null;
  if (D.playing) return;
  const { say, choose, base, W } = kit(g), S1 = '동아리 선배', S2 = mine ? '동아리 동기' : '동아리 회원';
  D.begin({ hour: 12.5 });
  await D.fade(true, { ms: 600 });
  const { grp, RZ2 } = clubSet(club);
  grp.position.copy(base);
  const a = stranger(club.name.length * 131 + 7, { x: -0.8, y: SIT_DROP, z: -RZ2 + 0.5, bag: null }); sit(a); faceTo(a, 0, 3); grp.add(a.root);
  const b = stranger(club.name.length * 71 + 3, { x: 0.3, y: SIT_DROP, z: -RZ2 + 0.5, bag: null }); sit(b); faceTo(b, 0, 3); b.armL.rotation.x = b.armR.rotation.x = -1.1; grp.add(b.root);
  const me = person(s.look, { x: -1.55, z: -RZ2 + 1.9, bag: null }); faceTo(me, -0.3, -RZ2 + 0.6); grp.add(me.root); // 카메라와 소파 사이를 막지 않게 왼쪽에
  D.setPiece(grp, { hideWorld: true });
  g.player.obj.visible = false;
  D.frame((t) => W(V(1.6 + Math.sin(t * 0.2) * 0.1, 1.55, RZ2 - 0.5)), W(V(-0.35, 0.95, -RZ2 + 0.9)));
  await D.fade(false, { ms: 900 });
  await D.caption(`${club.icon} ${club.name} 동아리방`, { sub: `${club.room} · ${club.kind}`, ms: 2000 });
  if (mine) await say([{ who: S1, text: '오, 왔네! 동방 처음이지? 비밀번호는 단톡방 공지에 있어 ㅋㅋ' }, { who: S1, text: '공강 때 와서 쉬어도 돼. 소파는 먼저 눕는 사람이 임자야.' }]);
  else await say([{ who: S1, text: `어? 구경 왔어요? 들어와요! 여기가 ${club.name} 동방이에요.` }, { who: S1, text: '가입 안 해도 공강 때 놀러 와도 돼요. 보드게임은 다 꺼내 써요.' }]);
  await say([{ who: S2, text: '아 그리고 택배는 동방으로 시키지 마… 지난번에 하나 없어졌어 ㅠ' }, { who: S1, text: '이번 주 금요일엔 동방 대청소! 빠지면 다음 주 청소 당번 ㅋㅋ' }]);
  const o = await choose([{ label: '🎲 보드게임 한 판', k: 'game' }, { label: '😴 소파에서 잠깐 쉬기', k: 'nap' }, { label: '🍜 컵라면 같이 먹기', k: 'ramen' }]);
  if (o.k === 'game') {
    await D.caption('(보드게임 한 판…)', { ms: 1400 });
    const win = Math.random() < 0.5;
    await say([win ? { who: S2, text: '처음인데 이겼다고?! 고인물 될 재능 있다 ㅋㅋ' } : { who: S1, text: 'ㅋㅋㅋ 처음엔 다 져. 다음 판엔 봐줄게!' }]);
  } else if (o.k === 'nap') {
    await D.blink({ times: 2, hold: 500 });
    await say([{ who: S1, text: '…잘 잤어? 30분 지났어 ㅋㅋ 다음 수업 안 늦었지?' }]);
  } else await say([{ who: S2, text: '동방 컵라면은 공용이야. 다 먹으면 채워 놓기!' }, { who: 'me', text: '(학식보다 맛있는 것 같다…)' }]);
  if (!mine) await say([{ who: S1, text: '마음에 들면 학기 초 동아리 박람회 천막에서 가입해요!' }]);
  await D.fade(true, { ms: 700 });
  D.end();
  g.advance(o.k === 'nap' ? 40 : 60);
  s.flags.clubroom = g.day;
  if (first) g.gainXP(15);
  g.toast(`${club.icon} ${club.name} 동방에 다녀왔어요${first ? ' · 경험치 +15' : ''}`, 'good');
  g.emit('action', { type: 'clubroom' }); // D.end 바로 뒤에: 화면이 밝아지는 동안 서브 퀘스트가 아직 열려 있으면 학생회관 원(sideTick)이 장면을 또 연다
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 700 });
}

// ------------------------------------------------------------ 학생회 면접 (과방)
const TEAMS = [
  { label: '과 행사를 직접 만들어 보고 싶어요', team: '기획국', who: '부학생회장', text: '좋다~ 그럼 기획국이 딱이겠네요. MT랑 축제 기획!' },
  { label: '동기·선배들을 많이 알고 싶어요', team: '대외협력국', who: '학생회장', text: '솔직해서 좋네요 ㅋㅋ 사람 만나는 건 대외협력국이에요.' },
  { label: '포스터·카드뉴스 만드는 게 좋아요', team: '홍보국', who: '부학생회장', text: '홍보국 와야겠다! 우리 과 SNS 맡아 줘요.' },
  { label: '간식 사업 같은 걸 해 보고 싶어요', team: '복지국', who: '학생회장', text: '시험 기간 간식 나눔이 복지국 일이에요. 딱이네요!' },
];
export async function runCouncil(g) {
  const D = g.cine, s = g.s;
  if (D.playing || s.flags.council) return;
  const { say, choose, base, W } = kit(g);
  D.begin({ hour: 12.5 });
  await D.fade(true, { ms: 600 });
  const R = buildRoom(null, [['#fff3a8', '집행부 면접 중 🤫'], ['#c9e8ff', '기획국 · 홍보국'], ['#ffd1dc', '복지국 · 대외협력국'], ['#d8f5c8', '면접 대기는 복도에서']]);
  R.group.position.copy(base);
  const p1 = stranger(4111, { x: -0.55, y: SIT_DROP, z: -RZ + 0.5, bag: null }); sit(p1); faceTo(p1, 0, RZ); put(R, p1);
  const p2 = stranger(9203, { x: 0.55, y: SIT_DROP, z: -RZ + 0.5, bag: null }); sit(p2); faceTo(p2, 0, RZ); put(R, p2);
  const me = person(s.look, { x: 0, z: -RZ + 2.5, bag: null }); faceTo(me, 0, -RZ); put(R, me);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  D.frame((t) => W(V(0.75 + Math.sin(t * 0.2) * 0.08, 1.62, -RZ + 3.35)), W(V(0, 0.95, -RZ + 0.6)));
  await D.fade(false, { ms: 900 });
  await D.caption('학생회 집행부 면접', { sub: `${g.deptName()} 학생회 · 학생회관 과방`, ms: 2000 });
  await say([{ who: '학생회장', text: '어서 와요! 긴장 안 해도 돼요. 면접이라기보다 얘기 나누는 자리예요.' },
    { who: '부학생회장', text: '먼저 자기소개 짧게 부탁해요!' }, { who: 'me', text: `안녕하세요, 26학번 ${s.name}입니다!` },
    { who: '학생회장', text: '학생회는 왜 해 보고 싶어요?' }]);
  const t = await choose(TEAMS.map((o) => ({ ...o })));
  await say([{ who: t.who, text: t.text }, { who: '부학생회장', text: '마지막 질문! 행사 전날엔 밤늦게까지 준비할 때도 있는데 괜찮아요?' }]);
  await choose([{ label: '네, 할 수 있어요!', lines: [{ who: '학생회장', text: '든든하다 ㅋㅋ 대신 무리는 금지!' }] },
    { label: '수업이랑 겹치면 조금 걱정돼요', lines: [{ who: '학생회장', text: '솔직하게 말해 줘서 고마워요. 수업이 먼저예요. 시간 맞춰 나눠서 하면 돼요.' }] }]);
  await say([{ who: '학생회장', text: '수고했어요! 결과는… 사실 지금 말해 줄게요.' }, { who: '부학생회장', text: `합격! ${t.team}에서 같이 해 봐요 🎉` }]);
  await D.fade(true, { ms: 700 });
  D.end();
  g.advance(40);
  s.flags.council = { team: t.team, day: g.day };
  g.toast(`🗳️ 학생회 집행부 ${t.team} 합격!`, 'gold');
  g.emit('action', { type: 'council' }); // D.end 바로 뒤에 (runClubRoom 과 같은 까닭)
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 700 });
}
const put = (R, ch) => R.group.add(ch.root);

// ------------------------------------------------------------ 시험 기간 과방 밤샘
export async function runGwabang(g) {
  const D = g.cine, s = g.s, [A, B, C] = crewOf(g), wake = g.minuteOfDay < 6 * 60 ? g.day : g.day + 1;
  if (D.playing) return;
  const { say, choose, base, W } = kit(g);
  D.begin({ hour: 12.5 });
  await D.fade(true, { ms: 600 });
  const R = buildRoom(null, [['#ffd1dc', '시험 기간 과방 24시간'], ['#fff3a8', '야식은 N빵 💸'], ['#c9e8ff', '조용히! 공부 중'], ['#d8f5c8', '기출은 단톡방에']]);
  R.group.position.copy(base);
  // 탁자 위 노트북·책·에너지 음료
  const P = Boxes();
  P.box(0.34, 0.02, 0.24, -0.3, 0.46, -RZ + 1.55, '#2a2d33'); P.box(0.34, 0.22, 0.02, -0.3, 0.57, -RZ + 1.44, '#3a3d44');
  P.box(0.22, 0.04, 0.3, 0.25, 0.47, -RZ + 1.62, '#2f6fb3'); P.box(0.2, 0.03, 0.28, 0.27, 0.505, -RZ + 1.6, '#f4f2ec');
  for (const [x, z] of [[0.48, -RZ + 1.42], [0.52, -RZ + 1.5]]) P.add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10).translate(x, 0.5, z), '#2fb36a');
  for (const x of [-0.85, 1.25]) P.box(0.42, 0.44, 0.42, x, 0.22, -RZ + 2.15, '#5a6b7a'); // 접이식 의자 (나와 동기 하나)
  R.group.add(P.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
  const ch = {};
  ch[A] = person(CAST[A].look, { x: -0.6, y: SIT_DROP, z: -RZ + 0.5, bag: null }); sit(ch[A]); faceTo(ch[A], 0, RZ);
  ch[B] = person(CAST[B].look, { x: 0.6, y: SIT_DROP, z: -RZ + 0.5, bag: null }); sit(ch[B]); faceTo(ch[B], 0, RZ);
  ch[C] = person(CAST[C].look, { x: 1.25, y: SIT_DROP, z: -RZ + 2.1, bag: null }); sit(ch[C]); faceTo(ch[C], 0, -RZ);
  for (const k of [A, B]) ch[k].armL.rotation.x = ch[k].armR.rotation.x = -1.1;
  const me = person(s.look, { x: -0.85, y: SIT_DROP, z: -RZ + 2.1, bag: null }); sit(me); faceTo(me, 0, -RZ);
  for (const o of [...Object.values(ch), me]) R.group.add(o.root);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  D.frame((t) => W(V(2.6 + Math.sin(t * 0.15) * 0.06, 2.35, -RZ + 3.0)), W(V(-0.25, 0.55, -RZ + 1.3))); // 문 쪽 높은 구석에서 탁자를 내려다본다
  await D.fade(false, { ms: 900 });
  await D.caption('시험 기간 · 학생회관 과방', { sub: `${g.timeText()} · 오늘은 다 같이 밤샘`, ms: 2000 });
  await say([{ who: A, text: '왔어? 여기 자리 있어! 오늘 다 같이 밤새기로 했어.' }, { who: B, text: '기출 단톡에 올려놨어. 다들 범위 어디까지 봤어?' }]);
  await choose([{ label: '같이 기출 풀자!', bond: { [B]: 1 }, lines: [{ who: C, text: '오 좋아. 서로 문제 내 주기 하자.' }] },
    { label: '나 아직 한 챕터도 못 봤어…', bond: { [A]: 1 }, lines: [{ who: A, text: '괜찮아, 지금부터 하면 돼. 내 요약본 보여 줄게.' }] }]);
  await D.caption('새벽 2시', { sub: '형광등 소리만 윙—', ms: 1600 });
  ch[C].root.rotation.z = 0.16; // 꾸벅
  await say([{ who: C, text: '(꾸벅…) 나 딱 10분만 잘게…' }, { who: B, text: '10분이 아침 되는 거 알지? ㅋㅋ' }]);
  const o = await choose([{ label: '깨워 줄게, 걱정 마', bond: { [C]: 1 }, study: true }, { label: '…나도 같이 잔다', study: false }]);
  if (!o.study) await D.blink({ times: 2, hold: 700 });
  await D.caption('아침 6시 반', { sub: o.study ? '창밖이 밝아 온다' : '…눈 떠 보니 아침', ms: 1600 });
  ch[C].root.rotation.z = 0;
  await say([o.study ? { who: A, text: '해 떴다… 우리 진짜 밤샜네 ㅋㅋ' } : { who: A, text: '야 일어나! 둘 다 아침까지 잤어 ㅋㅋㅋ' }, { who: B, text: '시험 끝나고 국밥 먹으러 가자! 인증샷 하나 찍고.' }]);
  await wait(400);
  await takePhoto(g, `과방 밤샘 · ${[A, B, C].map((id) => CAST[id].name.slice(-2)).join('·')}`);
  await D.fade(true, { ms: 800 });
  D.end();
  g.advance(wake * 1440 + 6 * 60 + 30 - s.t);
  s.flags.gwabang = wake;
  if (o.study) { s.allnight = wake; (s.studyLog ||= []).push(wake); if (s.studyLog.length > 20) s.studyLog.splice(0, s.studyLog.length - 20); }
  g.story.bond({ [A]: 1, [B]: 1, [C]: 1 });
  g.gainXP(20);
  g.toast(o.study ? '☕ 과방에서 밤새 공부했다! 오늘 시험이 있으면 준비 +25%' : '😴 과방에서 다 같이 잠들었다… 그래도 추억 하나', o.study ? 'good' : '');
  g.emit('action', { type: 'gwabang' });
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 800 });
}

// ------------------------------------------------------------ 동아리 활동 (사용자 2026-12-10 아이디어.md "동아리에 맞는 컨텐츠( 지금은 점프(배구)밖에 없어)")
//   동방 메뉴 '동아리 활동', 하루 한 번. 46곳마다가 아니라 분과마다 활동 하나이고, 말은 내 동아리 이름·종류(kind)로 바뀐다
//   - 공연분과 = 정기 공연 연습: 동방에서 호흡 맞추기 바늘(meetup.js gauge) 세 번
//   - 체육분과 = 정기 운동: 바늘 세 번. 놀이가 이미 있는 배구 JUMP·테니스 UOSTC·농구 SCUBA 는 그 놀이 (story_volley.js, court_games.js)
//   - 교양분과 = 사진 과제: 동방에서 듣고 나가 사진기로 캠퍼스 한 장 (photomode.js 가 찍을 때 clubShot 을 부른다)
//   - 학술인문·학술사회분과 = 정기 세미나: 동아리 분야 퀴즈 세 문제 (quiz_topics.js)
//   - 종교분과와 봉사 동아리(YES UOS·지실, buff volunteer) = 캠퍼스 줍깅: 동방에서 듣고 나가 캠퍼스 세 곳을 걸어서 들른다
//   경험치는 10 + 잘한 만큼 (10~25), 밖에서 하는 과제는 20. 배구는 story_volley.js 경험치 그대로. 처음 한 번은 서브 퀘스트 '동아리 활동'(content.js) 보상도
const ACTS = {
  perform: { icon: '🎵', name: '정기 공연 연습', sub: '1시간 · 호흡 맞추기 세 번' },
  sports: { icon: '💪', name: '정기 운동', sub: '1시간 · 타이밍 맞추기 세 번' },
  culture: { icon: '📷', name: '사진 과제', sub: '사진기로 캠퍼스 사진 한 장' },
  study: { icon: '📚', name: '정기 세미나', sub: '1시간 · 분야 퀴즈 세 문제' },
  serve: { icon: '🧤', name: '캠퍼스 줍깅', sub: '캠퍼스 세 곳을 걸으며 쓰레기 줍기' },
  // 체육분과 가운데 놀이가 이미 있는 곳 (동아리 id)
  jump: { icon: '🏐', name: '정기 운동', sub: '100주년기념관 체육관 · 6대6 미니 게임' },
  uostc: { icon: '🎾', name: '정기 운동', sub: '실외 테니스장 · 선배와 랠리, 3점 먼저' },
  scuba: { icon: '🏀', name: '정기 운동', sub: '농구장 · 선배·동기와 자유투 다섯 번씩' },
};
// 동방 장면의 선배(0)·동기(1)와 같은 겉모습 (stranger 와 같은 seed·난수). 자유투 화면에서 둘이 똑같아 보이지 않게
const crewLook = (club, i) => { let k = club.name.length * [131, 71][i] + [7, 3][i]; return randomLook(() => (k = (k * 16807) % 2147483647) / 2147483647); };
const actOf = (c) => (['jump', 'uostc', 'scuba'].includes(c.id) ? c.id : c.buff === 'volunteer' || c.branch === 'religion' ? 'serve' : c.branch === 'humanities' || c.branch === 'society' ? 'study' : c.branch);
// 지금 할 수 있는지. 배구는 100주년기념관 단추(game.js 'volley')와 하루 한 번을 같이 센다
function actState(g) {
  const s = g.s, club = g.fun.club(), k = club && actOf(club), did = s.flags.clubact === g.day || (k === 'jump' && s.flags.volley === g.day);
  return { club, k, A: k && ACTS[k], did, open: !!club && !did && !TASK };
}
// 끝: 오늘 몫 표시, 경험치, 알림, 서브 퀘스트. 장면이면 D.end 바로 뒤에 (runClubRoom 과 같은 까닭)
function actDone(g, msg, xp) {
  g.s.flags.clubact = g.day;
  g.gainXP(xp);
  g.toast(`${msg} · 경험치 +${xp}`, 'good');
  g.emit('action', { type: 'clubact' });
  g.refreshHUD(); g.save();
}
export async function runClubAct(g) {
  const D = g.cine, s = g.s, { club, k, A, open } = actState(g);
  if (D.playing || !open) return;
  if (k === 'jump') { // 배구 정기 운동 그대로 (경험치·알림도 story_volley.js). 체육관 단추와 같은 놀이라 서브 퀘스트 '동아리 배구'도 같이 센다
    s.flags.volley = s.flags.clubact = g.day;
    await runVolley(g);
    g.emit('action', { type: 'volley' }); g.emit('action', { type: 'clubact' }); g.refreshHUD(); g.save();
    return;
  }
  if (k === 'uostc' || k === 'scuba') { // 테니스 랠리·자유투 내기 (court_games.js): 상대는 동기 대신 이름 없는 동아리 선배·동기. ✕·Esc 로 그만두면 아무것도 바뀌지 않는다
    const ten = k === 'uostc', r = ten ? await runTennis(g, null, '선배') : await runFreeThrow(g, null, ['선배', '동기'], '동아리 사람들', { 선배: crewLook(club, 0), 동기: crewLook(club, 1) });
    if (!r) return;
    g.advance(60);
    actDone(g, ten ? `🎾 ${club.name} 정기 운동 끝! 선배와 랠리 ${r.score[0]}:${r.score[1]}` : `🏀 ${club.name} 정기 운동 끝! 자유투 ${r.made}/5`, 10 + (ten ? r.score[0] * 5 : r.made * 3));
    return;
  }
  if (k === 'culture' || k === 'serve') return outTask(g, club, k);
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>'); // 바늘 막대 (story_volley.js 와 같게)
  const n = await roomScene(g, club, `${club.icon} ${club.name} ${A.name}`, k !== 'study', (c) => (k === 'study' ? seminar(g, club, c) : drill(g, club, k, c)));
  g.advance(60);
  actDone(g, `${club.icon} ${club.name} ${A.name} 끝! ${k === 'study' ? '퀴즈' : k === 'perform' ? '호흡' : '타이밍'} ${n}/3`, 10 + n * 5);
  await D.fade(false, { ms: 700 });
}
// 동방 세트에서 한 장면 (runClubRoom 과 같은 방, 같은 얼굴의 선배·동기): stand 면 셋이 탁자 앞에 서고 (연습·운동), 아니면 선배·동기는 소파에 (세미나·과제 설명).
//   body({ say, choose, a, b, me }) 가 돌려준 값을 돌려준다. 화면이 어두운 채로 끝나니 부른 쪽이 밝힌다
async function roomScene(g, club, title, stand, body) {
  const D = g.cine, s = g.s, { say, choose, base, W } = kit(g);
  D.begin({ hour: 12.5 });
  await D.fade(true, { ms: 600 });
  const { grp, RZ2 } = clubSet(club);
  grp.position.copy(base);
  // 서면: 선배는 탁자 왼쪽, 동기는 오른쪽(사물함 앞), 나는 왼쪽 앞에서 셋이 가운데를 본다. 카메라는 문 쪽 조금 높은 데서 (현수막을 가리지 않게)
  const at = stand ? [[-1.55, -1.2], [1.25, -1.1]] : [[-0.8, -RZ2 + 0.5], [0.3, -RZ2 + 0.5]], mid = [-0.45, -0.5];
  const [a, b] = at.map(([x, z], i) => {
    const ch = stranger(club.name.length * [131, 71][i] + [7, 3][i], { x, y: stand ? 0 : SIT_DROP, z, bag: null });
    if (!stand) sit(ch);
    faceTo(ch, ...(stand ? mid : [0, 3])); grp.add(ch.root);
    return ch;
  });
  const me = person(s.look, stand ? { x: -1.0, z: 0.7, bag: null } : { x: -1.55, z: -RZ2 + 1.9, bag: null });
  faceTo(me, ...(stand ? mid : [-0.3, -RZ2 + 0.6])); grp.add(me.root);
  D.setPiece(grp, { hideWorld: true });
  g.player.obj.visible = false;
  if (stand) D.frame((t) => W(V(1.7 + Math.sin(t * 0.2) * 0.1, 1.75, RZ2 - 0.35)), W(V(-0.3, 1.05, -1.0)));
  else D.frame((t) => W(V(1.6 + Math.sin(t * 0.2) * 0.1, 1.55, RZ2 - 0.5)), W(V(-0.35, 0.95, -RZ2 + 0.9))); // runClubRoom 과 같은 자리
  await D.fade(false, { ms: 900 });
  await D.caption(title, { sub: `${club.room} · ${club.kind}`, ms: 2000 });
  const r = await body({ say, choose, a, b, me });
  await D.fade(true, { ms: 700 });
  D.end();
  return r;
}
// 공연 연습·운동: 바늘 세 번, 갈수록 초록 칸이 좁고 빠르다. 맞히면 셋이 팔을 올린다 (운동은 나도 뛰어오른다)
const DRILL = {
  perform: [['도입부', '첫 호흡 맞추기'], ['하이라이트', '다 같이 크게'], ['마무리', '끝까지 호흡 맞추기']],
  sports: [['준비 운동', '구령에 맞춰'], ['기본기', '자세 잡고 한 번에'], ['실전 연습', '실전처럼']],
};
async function drill(g, club, k, { say, a, b, me }) {
  const D = g.cine, perf = k === 'perform', S1 = '동아리 선배', S2 = '동아리 동기', touch = g.input.isTouch;
  const hint = (w) => `${w} · ${touch ? '바늘이 초록 칸에 올 때 화면을 누르세요' : '초록 칸에서 Space · Enter'}`;
  await say(perf ? [{ who: S1, text: `왔어? 오늘은 ${club.name} 정기 공연 순서대로 처음부터 끝까지 한 번 맞춰 보자.` }, { who: S2, text: '하이라이트에서 자꾸 어긋났는데… 오늘은 꼭 맞춰 보자!' }]
    : [{ who: S1, text: `자, ${club.name} 정기 운동 시작! 준비 운동하고 기본기, 마지막엔 실전처럼 한 번 해 보자.` }, { who: S2, text: '오늘 사람 많이 왔다! 다치지 않게 몸 잘 풀자.' }]);
  let n = 0;
  for (const [i, [t, w]] of DRILL[k].entries()) {
    const zone = [[0.4, 0.68], [0.44, 0.66], [0.47, 0.64]][i];
    const p = await gauge({ title: `${i + 1}/3 · ${t}`, hint: hint(w), ms: 1500 - i * 150, zone, left: '빠름', mid: '딱', right: '늦음' });
    const ok = p >= zone[0] && p <= zone[1];
    if (ok) n++;
    for (const ch of [a, b, me]) ch.armL.rotation.x = ch.armR.rotation.x = ok ? -2.6 : -0.4;
    if (ok && !perf) D.tween(450, (q) => { me.root.position.y = Math.sin(q * Math.PI) * 0.35; });
    g.toast(ok ? (perf ? '👏 딱 맞았어요!' : '💪 좋아요!') : p > 1 ? '⌛ 놓쳤어요' : '😅 살짝 어긋났어요', ok ? 'good' : '');
    await wait(700);
    for (const ch of [a, b, me]) ch.armL.rotation.x = ch.armR.rotation.x = 0;
    me.root.position.y = 0;
  }
  await say(perf ? [n === 3 ? { who: S1, text: '완벽해! 이대로면 정기 공연 날도 걱정 없겠다.' } : n ? { who: S1, text: '좋아, 거의 다 맞았어. 다음 연습 때 한 번 더 맞춰 보자!' } : { who: S1, text: '괜찮아, 처음엔 다 그래. 몇 번 맞춰 보면 금방 늘어!' }, { who: S2, text: '연습 끝! 다 같이 밥 먹으러 가자.' }]
    : [n === 3 ? { who: S1, text: '오, 폼 좋은데? 오늘 제일 열심히 했다!' } : n ? { who: S1, text: '좋아, 기본기만 조금 더 다지면 돼. 다음 운동 때 또 보자!' } : { who: S1, text: '괜찮아, 다들 처음엔 몸이 안 따라 줘. 꾸준히 나오면 늘어!' }, { who: S2, text: '아 벌써 근육통 올 것 같아 ㅋㅋ' }]);
  return n;
}
// 세미나: 동아리 분야 문제 세 개. 주제는 동아리 종류 낱말로 (quiz_topics.js quizTopic: 창업 → 경영, 증권 → 재무), 낱말로 못 고르는 곳은 FIELD
const FIELD = { gaia: 'env', coding: 'algo', zetin: 'circuit', uoslife: 'prog' }; // 야생조류 → 환경·생태, IT 학술 → 알고리즘, 마이크로 로봇 → 회로, 앱 개발 → 프로그래밍
async function seminar(g, club, { say, choose }) {
  const S1 = '동아리 선배', S2 = '동아리 동기', t = FIELD[club.id] || quizTopic(club.kind);
  const qs = [...(QUIZ_TOPIC[t] || QUIZ[t] || QUIZ.liberal)].sort(() => Math.random() - 0.5).slice(0, 3);
  await say([{ who: S1, text: `오늘 ${club.name} 세미나는 퀴즈로 복습! 세 문제 가운데 몇 개 맞히나 보자.` }]);
  let n = 0;
  for (const [i, q] of qs.entries()) {
    await say([{ who: S1, text: `${i + 1}번. ${q.q}` }]);
    const o = await choose(q.a.map((label, j) => ({ label, ok: j === q.c })).sort(() => Math.random() - 0.5));
    if (o.ok) n++;
    await say([o.ok ? { who: S2, text: '오, 정답!' } : { who: S1, text: `아깝다! 정답은 바로 "${q.a[q.c]}"!` }]);
  }
  await say([n === 3 ? { who: S1, text: '세 문제 다 맞혔네! 다음 세미나 발표는 너한테 맡겨도 되겠다 ㅋㅋ' } : n ? { who: S1, text: '좋아, 틀린 건 세미나 자료 다시 보면 돼.' } : { who: S1, text: '괜찮아, 이제 막 시작했잖아. 다음 세미나 때 같이 다시 보자!' }, { who: S2, text: '끝나고 학식 먹으러 갈 사람?' }]);
  return n;
}

// 밖에서 하는 과제 (사진 과제, 캠퍼스 줍깅): 동방에서 선배 말을 듣고 나가서 한다. 위 가운데 할 일·그만두기 (대동제 준비 story_festprep.js 와 같은 .dg-hud).
//   하는 동안은 동아리 활동 단추가 막히고, 끝내야 오늘 몫으로 센다 (그만두거나 새로 불러오면 다시 할 수 있다)
let TASK = null;
const LITTER = ['빈 페트병', '과자 봉지', '종이컵', '빈 캔', '전단지', '아이스크림 막대'];
const WALK = ['jajuteo', 'pond', 'deck', 'lawn']; // 줍깅에 들를 곳 후보 (학생회관에서 90~190m 바깥 쉼터): 셋을 골라 가까운 차례로. 그 장소 안(game.zoneOf)에 들면 줍는다
async function outTask(g, club, k) {
  const D = g.cine, s = g.s, A = ACTS[k], touch = g.input.isTouch, S1 = '동아리 선배', S2 = '동아리 동기', cam = touch ? '메뉴의 사진기' : 'C';
  const spots = [];
  if (k === 'serve') {
    const left = WALK.map((id) => g.placeById[id]).filter((P) => P?.spot).sort(() => Math.random() - 0.5).slice(0, 3);
    let [x, z] = [g.player.pos.x, g.player.pos.z];
    while (left.length) { left.sort((p, q) => Math.hypot(p.spot[0] - x, p.spot[1] - z) - Math.hypot(q.spot[0] - x, q.spot[1] - z)); const P = left.shift(); spots.push(P); [x, z] = P.spot; }
  }
  await roomScene(g, club, `${club.icon} ${club.name} ${A.name}`, false, ({ say }) => say(k === 'culture' ? [
    { who: S1, text: `이번 주 과제! 다음 학기 ${club.name} 모집 포스터에 쓸 캠퍼스 사진이 필요해.` },
    { who: S1, text: `사진기(${cam})로 캠퍼스에서 마음에 드는 곳 한 장 찍어서 단톡방에 올려 줘!` },
    { who: 'me', text: '네, 찍어 올게요!' }] : [
    { who: S1, text: '오늘은 다 같이 캠퍼스 줍깅! 장갑이랑 봉투 하나씩 챙겨.' },
    { who: S1, text: `너는 ${spots.map((P) => P.name).join(', ')} 쪽을 맡아 줘. 걸으면서 쓰레기 주우면 돼.` },
    { who: S2, text: '끝나면 동방에서 간식 먹자!' }]));
  g.advance(10);
  const T = TASK = { icon: A.icon, name: A.name, k, i: 0, dest: null };
  const hud = document.createElement('div'); hud.id = 'ca-hud'; hud.className = 'dg-hud'; hud.innerHTML = '<span></span><button type="button">그만두기</button>'; document.body.appendChild(hud);
  const draw = () => { hud.firstChild.innerHTML = k === 'culture' ? `📷 ${club.name} 사진 과제 · 사진기(<b>${cam}</b>)로 캠퍼스 한 장 찍기` : `🧤 캠퍼스 줍깅 · <b>${spots[T.i].name}</b>에서 줍기 (${T.i + 1}/${spots.length})`; };
  const aim = (P) => { // 파란 길 안내. setDest 에서 알림만 뺐다 (story_festprep.js 와 같다). side 가 있어야 파란 원이 장소 창을 열지 않는다
    const d = g.dests?.find((o) => o.name === P.name) || { name: P.name, x: P.spot[0], z: P.spot[1] };
    T.dest = g.dest = { ...d, short: P.name, side: 'clubact' }; g.waypoint = [d.x, d.z]; g.routeTimer = 0; g.updateRoute(); g.refreshHUD();
  };
  T.end = (ok) => {
    if (TASK !== T) return;
    clearInterval(iv); hud.remove(); TASK = null;
    if (T.dest && g.dest === T.dest) g.clearDest();
    if (!g.running || g.s !== s) return; // 처음 화면으로 나갔다
    if (ok) actDone(g, k === 'culture' ? `📷 ${club.name} 단톡방에 사진을 올렸어요. 선배: "구도 좋다 👍"` : `🧤 ${club.name} 캠퍼스 줍깅 끝! 봉투가 묵직해요`, 20);
    else { g.toast(`${A.icon} ${A.name} 그만! 동방에서 다시 시작할 수 있어요`); g.refreshHUD(); }
  };
  hud.lastChild.onclick = () => T.end(false);
  const iv = setInterval(() => {
    if (!g.running || g.s !== s) return T.end(false);
    if (k !== 'serve' || g.cineOpen || !g.zoneOf.get(spots[T.i].id)) return;
    g.toast(`🗑️ ${spots[T.i].name}에서 ${pick(LITTER)} 주웠어요 (${T.i + 1}/${spots.length})`);
    if (++T.i >= spots.length) return T.end(true);
    aim(spots[T.i]); draw();
  }, 250);
  draw();
  if (k === 'serve') aim(spots[0]);
  else g.toast(`📷 사진기(${cam})로 캠퍼스 한 장 찍으면 과제 끝!`);
  await D.fade(false, { ms: 700 });
}
// 사진기로 한 장 찍을 때마다 (photomode.js shoot): 사진 과제를 하는 중이면 끝
export function clubShot() { if (TASK?.k === 'culture') TASK.end(true); }
