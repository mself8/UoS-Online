// 학생회관 과방·동아리방 (사용자 2026-12-09 피드백 아이디어 '동아리·학생회'의 동방 가 보기·학생회 면접, '장소'의 시험 기간 과방 밤샘)
//   학생회관 메뉴 '🚪 과방·동아리방 들르기' → 동아리방 / 학생회 면접 / (시험 기간 밤) 과방 밤샘. 서브 퀘스트로 오면 그 장면을 바로 (game.sideArrive)
//   - 동아리방: 든 동아리의 방 (content.js CLUBS 방 번호). 동아리가 없으면 보드게임 동아리 AVALON 이 구경시켜 준다
//   - 학생회 면접: 과방에서 우리 과 학생회 집행부 면접 (지원 동기 → 맞는 국). 한 번
//   - 과방 밤샘: 시험 주간 밤 8시~새벽 3시, 동기들과 과방에서 아침까지 → 다음 날 시험 준비 +25% (exam.js 도서관 밤샘과 같은 기록)
//   분위기(공강 때 쉬는 소파, 동방 대청소, 동방으로 시킨 택배 분실, 신입생 학생회 면접)는 에브리타임 자유게시판 글을 읽고 정함 (원문은 옮기지 않음)
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { CLUBS } from './content.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { person, faceTo } from './story_mt.js';
import { buildRoom } from './story_bday.js';
import { examWeek } from './events.js';
import { randomLook } from './figure.js';
import { takePhoto } from './photo.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const RZ = 3.4; // story_bday.js 과방 세트 (문은 +z, 안쪽 벽 -z)

// 학생회관 단추 (game.actionButton 'rooms')
export function roomsAction(g, P, a) {
  const s = g.s;
  return { label: a.label, sub: '동아리방 · 학생회 면접 · 시험 기간 밤샘', guide: ['clubroom', 'council', 'gwabang'], disabled: g.cineOpen,
    onClick: () => (s.sideOn === 'clubroom' && s.side?.clubroom == null ? runClubRoom(g) : s.sideOn === 'council' && s.side?.council == null ? runCouncil(g) : roomsMenu(g)) };
}
function roomsMenu(g) {
  const s = g.s, h = g.hour, wake = h < 6 ? g.day : g.day + 1, exam = examWeek(wake), night = h >= 20 || h < 3, did = s.flags.gwabang === wake, club = g.fun.club();
  g.modal('🚪 과방·동아리방', '<p class="muted small">학생회관에는 과방과 동아리방이 모여 있어요. 동아리방은 주로 지하층과 3층에 있고, 몇 곳은 미래관·건설공학관 지하에 있어요.</p>', [
    { label: '🎲 동아리방 가 보기', sub: club ? `${club.name} · ${club.room}` : '동아리가 없으면 보드게임 동아리가 구경시켜 줘요', type: 'clubroom', onClick: () => runClubRoom(g) },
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
