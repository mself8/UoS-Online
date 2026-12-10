// 대동제 준비 (서브 퀘스트 festprep, 사용자 2026-12-06 아이디어 "1,2,3 다 좋아", 2026-12-10 "넣어줘"):
//   자주터 동아리 박람회 천막(events.js fairTents, 분과마다 한 동) 가운데 내 동아리 분과 천막이 우리 부스.
//   1) 부스의 동아리 선배가 동방(content.js CLUBS 방 번호의 건물)에 있는 물건 셋을 시간 안에 따릉이로 날라 달라고 한다.
//      위 가운데 남은 시간·포기 (후문던전 uoslife.js startDungeon 과 같은 .dg-hud). 못 하면 바로 다시 하거나, 나중에 부스에 다시 가면 또 한다
//   2) 음악관 앞 잔디 계단에서 합주하는 공연팀(공연분과 락 밴드 동아리)을 찾아 부스 공연을 부탁한다
//   3) 부스에 알린다. 밤 무대와 불꽃은 주 퀘스트 '대동제 마지막 밤'(story_fest.js)이라 "밤 9시 자연과학관 앞에서 보자"로 끝내고, 이미 봤으면 고맙다는 말로
//   날짜·시각 조건 없이 동아리에 든 뒤 언제든 (사용자 2026-12-07 "시간 조건 있는 것들 걍 없애줘"). 노래 제목·가사는 넣지 않는다
import * as THREE from 'three';
import { CLUBS, MAIN_QUESTS, SIDE_QUESTS } from './content.js';
import { faceTo } from './story_mt.js';
import { stranger } from './story_club.js';
import { sit, SIT_DROP } from './set_hall.js';
import { talkShot } from './story_trace.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = (color) => new THREE.MeshLambertMaterial({ color });
const say = async (g, lines) => { $('st-sub').classList.remove('hidden'); await g.story.runLines(lines); $('st-sub').classList.add('hidden'); };
const choose = async (g, opts) => { $('st-sub').classList.remove('hidden'); const o = await g.story.ask(opts); $('st-sub').classList.add('hidden'); if (o.lines) await say(g, o.lines); return o; };
const S1 = '동아리 선배';
const ITEMS = ['접이식 테이블', '의자 묶음', '아이스박스'];
const quest = () => SIDE_QUESTS.find((o) => o.id === 'festprep');
let RUN = null, tried = false; // 물건 나르는 중 · 이번 판에 한 번 해 봤다 (다시 오면 선배 말이 짧다)

// 우리 부스 = 박람회 천막 가운데 내 동아리 분과 천막 (앞 +z 가 탁자 쪽, events.js watchersAt 와 같은 좌표). 없으면 자주터 자리.
//   drop = 물건 내려놓는 탁자 앞. 선배는 천막 옆(다른 천막과 먼 쪽), 나는 그 앞 2.2m. 막혀 있으면 탁자 앞에 선배, 나는 내 자리
function booth(g) {
  const W = g.world, fair = g.fun.fair, T = fair?.tents.find((t) => t.club.id === g.fun.club()?.branch);
  if (!T) { const sp = g.placeById.jajuteo.spot; return { drop: sp, sen: sp, me: null }; }
  const c = Math.cos(T.rot), sn = Math.sin(T.rot), at = (lx, lz) => [T.x + lx * c + lz * sn, T.z - lx * sn + lz * c];
  const room = (p) => Math.min(...fair.tents.filter((t) => t !== T).map((t) => Math.hypot(t.x - p[0], t.z - p[1])));
  const pick = [-2.5, 2.5].map((lx) => ({ sen: at(lx, 1.0), me: at(lx, 3.2) })).filter((o) => !W.isBlocked(...o.sen, 0.4) && !W.isBlocked(...o.me, 0.4))
    .sort((a, b) => room(b.sen) - room(a.sen))[0];
  return { drop: at(0, 2.4), ...(pick || { sen: at(0, 2.2), me: null }) };
}
// 부스 앞에서 선배와 말하기: 화면을 덮고 선배를 세우고 나를 옮긴 뒤 내 어깨 너머로. 고른 것을 돌려준다
async function boothTalk(g, lines, options = null, caption = null) {
  const D = g.cine, W = g.world, club = g.fun.club(), B = booth(g);
  D.begin({});
  await D.fade(true, { ms: 500 });
  const [sx, sz] = B.sen, [px, pz] = B.me || [g.player.pos.x, g.player.pos.z];
  const sen = stranger(club.name.length * 131 + 7, { x: sx, y: W.groundAt(sx, sz), z: sz }); faceTo(sen, px, pz); // 동방 장면(story_club.js)의 선배와 같은 얼굴
  const grp = new THREE.Group(); grp.name = '대동제 준비 · 동아리 선배 (세트)'; grp.add(sen.root);
  D.setPiece(grp);
  if (B.me) g.player.place(px, pz, Math.atan2(sx - px, sz - pz));
  D.frame(...talkShot(g, V(sx, W.groundAt(sx, sz) + 1.5, sz), V(g.player.pos.x, g.player.pos.y + 1.5, g.player.pos.z)));
  await D.fade(false, { ms: 700 });
  if (caption) await D.caption(caption[0], { sub: caption[1], ms: 1800 });
  await say(g, lines);
  const o = options ? await choose(g, options) : null;
  await D.fade(true, { ms: 500 });
  D.end();
  await D.fade(false, { ms: 500 });
  return o;
}

// 1) 부스: 선배의 부탁 → 물건 나르기
async function intro(g) {
  const s = g.s, club = g.fun.club();
  const lines = tried ? [{ who: S1, text: '아깝다! 이번엔 될 거야. 다시 해 볼래?' }] : [
    { who: S1, text: `${s.name}! 마침 잘 왔다. 이번 대동제 때 우리 ${club.name} 부스 하는 거 알지?` },
    { who: S1, text: `동방(${club.room})에 접이식 테이블, 의자 묶음, 아이스박스가 있어. 그걸 여기 부스까지 날라야 해.` },
    { who: S1, text: '따릉이 한 대 빌려 놨어. 시간 안에 세 번 왔다 갔다 해 줄래?' }];
  const o = await boothTalk(g, lines, [{ label: '🚲 바로 시작!', go: true, lines: [{ who: S1, text: '좋아, 출발!' }] },
    { label: '조금 있다가 할게요', lines: [{ who: S1, text: '그래, 준비되면 부스로 다시 와!' }] }], tried ? null : [`🎪 ${club.name} 부스`, '자주터 · 대동제 준비']);
  if (o?.go) startRun(g);
}
// 물건 나르기: 동방 문 앞 ↔ 부스 탁자 앞을 세 번. 4m 안에 들면 싣고·내린다. 다른 장면이 열린 동안은 시간이 멈춘다
function startRun(g) {
  const s = g.s, club = g.fun.club(), had = g.player.riding;
  if (RUN || !club) return;
  const drop = booth(g).drop, pick = (g.placeOfBuilding(club.room.split(' ')[0]) || g.placeById.sc).spot, where = `동방 (${club.room})`;
  RUN = { k: 0, carry: false }; tried = true;
  if (!had) g.player.setRiding(true); // 선배가 빌려 둔 따릉이 (끝나면 선배가 반납)
  const aim = (p, name) => { g.dest = { name, short: name, x: p[0], z: p[1], side: 'festprep' }; g.waypoint = [p[0], p[1]]; g.routeTimer = 0; g.updateRoute(); g.refreshHUD(); }; // setDest 에서 알림만 뺐다
  aim(pick, where);
  // 제한 시간: 지금 자리 → 동방 길 + 동방 ↔ 부스 길 다섯 번을 따릉이(초속 14m)보다 느린 초속 11m로 달린 시간 + 20초, 10초 단위로 올림
  //   (다시 도전은 실패한 자리에서 바로 시작하니 첫 길은 지금 자리에서 잰다)
  const far = (a, b) => g.router?.route(a[0], a[1], [b])?.len || Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.4;
  const len = (g.route?.len || far([g.player.pos.x, g.player.pos.z], pick)) + 5 * far(drop, pick), LIMIT = Math.ceil((len / 11 + 20) / 10) * 10;
  const hud = document.createElement('div'); hud.id = 'fp-hud'; hud.className = 'dg-hud'; hud.innerHTML = '<span></span><button type="button">포기</button>'; document.body.appendChild(hud);
  const txt = hud.firstChild;
  let left = LIMIT, last = performance.now();
  const end = (ok, quit = false) => {
    if (!RUN) return;
    clearInterval(iv); hud.remove();
    const got = RUN.k; RUN = null;
    if (g.dest?.side === 'festprep') g.clearDest();
    if (!had) g.player.setRiding(false);
    if (!g.running || g.s !== s) return; // 처음 화면으로 나갔다
    if (ok) s.flags.festprep = 1;
    g.save();
    if (ok) { g.toast(`🎪 부스 물건 셋을 다 날랐어요! (${Math.round(LIMIT - left)}초)`, 'gold'); setTimeout(() => afterRun(g), 600); }
    else if (quit) g.toast('🏳️ 물건 나르기를 그만뒀어요. 자주터 부스에 다시 가면 또 할 수 있어요');
    else g.modal('⌛ 시간 초과', `<p>시간이 다 됐어요. 물건 ${ITEMS.length}개 가운데 ${got}개를 날랐어요.</p><p class="muted small">다시 도전하면 지금 자리에서 바로 시작해요. 나중에 하려면 자주터 부스에 다시 가요.</p>`,
      [{ label: '🚲 다시 도전', cls: 'primary', onClick: () => startRun(g) }, { label: '다음에 할게요' }]);
  };
  hud.lastChild.onclick = () => end(false, true);
  const iv = setInterval(() => {
    if (!g.running || g.s !== s || s.sideOn !== 'festprep') return end(false, true); // 퀘스트를 그만뒀거나 처음 화면으로
    const now = performance.now(), dt = (now - last) / 1000; last = now;
    if (g.cineOpen) return;
    left -= dt;
    const p = g.player.pos, goal = RUN.carry ? drop : pick;
    if (Math.hypot(p.x - goal[0], p.z - goal[1]) < 4) {
      if (!RUN.carry) { RUN.carry = true; g.toast(`📦 ${ITEMS[RUN.k]} 실었어요 → 부스로!`); aim(drop, `${club.name} 부스`); }
      else if (++RUN.k >= ITEMS.length) return end(true);
      else { RUN.carry = false; g.toast(`📦 ${RUN.k}/${ITEMS.length} 내려놨어요 → 다시 동방으로`); aim(pick, where); }
    }
    txt.innerHTML = `🚲 부스 물건 나르기 · <b>${ITEMS[RUN.k]}</b> ${RUN.carry ? '→ 부스로' : '가지러 동방으로'} (${RUN.k + 1}/${ITEMS.length}) · ${Math.max(0, Math.ceil(left))}초`;
    if (left <= 0) end(false);
  }, 250);
  g.toast(`🚲 선배가 빌려 둔 따릉이로 출발! ${LIMIT}초 안에 동방 물건 셋을 부스로 날라요`, 'gold');
}
// 다 날랐으면 부스에서 선배가 공연팀을 찾아 달라고 한다 (창·장면이 열려 있으면 닫힐 때까지 기다린다)
async function afterRun(g) {
  if (!g.running || g.s.sideOn !== 'festprep' || g.s.flags.festprep !== 1) return;
  if (g.cine.playing || g.modalOpen) { setTimeout(() => afterRun(g), 800); return; }
  const crew = crewOf(g.fun.club());
  await boothTalk(g, [{ who: S1, text: '와, 벌써 다 왔네! 고마워!' },
    { who: S1, text: `부스 공연은 ${crew.name} 팀이 해 주기로 했는데, 아까부터 연락이 안 돼…` },
    { who: S1, text: '음악관 앞 잔디 계단에서 합주한다던데, 가서 공연 잊지 말라고 전해 줄래?' },
    { who: 'me', text: '네, 다녀올게요!' }]);
  const d = g.sideDest(quest());
  if (d) g.setDest(d);
}

// 2) 공연팀: 공연분과 락 밴드 동아리 (내가 Thrash AL 이면 ZEPHANIAH)
const crewOf = (club) => CLUBS.find((c) => c.id === (club?.id === 'band' ? 'zephaniah' : 'band'));
// 음악관 앞 잔디 계단(배봉탕 둘레 반원 계단): 가운데와 단 반지름은 story_jjajang.js C·TREAD 와 같다.
//   공연팀은 아랫단(반지름 29.8m, 짜장면 돗자리 자리 둘레)에서 계단 위쪽(바깥)을 보고, 카메라는 위쪽 단(38.7m)에서 내려다본다
const POND = [192.5, -64.0], onStep = (deg, r) => [POND[0] + Math.cos(deg * Math.PI / 180) * r, POND[1] + Math.sin(deg * Math.PI / 180) * r];
function instrument(kind) {
  const grp = new THREE.Group();
  if (kind === 'cajon') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.32), lam('#c89b5e')); m.position.y = 0.24; grp.add(m); } // 앉아서 치는 나무 상자
  else if (kind === 'vocal') { // 마이크 스탠드
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.45, 6), lam('#2a2d33')); pole.position.y = 0.725;
    const mic = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), lam('#5a5f66')); mic.position.y = 1.47;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12), lam('#2a2d33')); foot.position.y = 0.015;
    grp.add(pole, mic, foot); grp.position.z = 0.42;
  } else { // 기타·베이스: 몸통 + 목. 몸통은 줄 치는 팔(armR, +x) 쪽 배 앞, 목은 다른 팔(armL, -x) 쪽 위로 (아래 play 몸짓과 맞춤)
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.09), lam(kind === 'guitar' ? '#b5432f' : '#22252b'));
    const n = kind === 'bass' ? 0.8 : 0.6, neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, n, 0.03), lam('#3a2a1a')); neck.position.y = 0.22 + n / 2;
    grp.add(body, neck); grp.position.set(0.08, 0.98, 0.2); grp.rotation.z = 1.2;
  }
  return grp;
}
function bandSet(g, crew) {
  const W = g.world, grp = new THREE.Group(), people = [], kinds = ['guitar', 'vocal', 'bass', 'cajon'];
  grp.name = '대동제 준비 · 공연팀 (세트)';
  for (const deg of [28, 32, 36, 40, 44]) {
    if (people.length >= kinds.length) break;
    const [x, z] = onStep(deg, 29.8);
    if (W.isBlocked(x, z, 0.5)) continue; // 흰 공 조명 같은 것에 걸리면 건너뛴다 (가운데 물길 50.6°는 방위 범위 밖)
    const kind = kinds[people.length], y = W.groundAt(x, z);
    const ch = stranger(crew.name.length * 53 + people.length * 17 + 3, { x, y: kind === 'cajon' ? y + SIT_DROP : y, z });
    faceTo(ch, 2 * x - POND[0], 2 * z - POND[1]);
    if (kind === 'cajon') { sit(ch); const cj = instrument(kind); cj.position.set(x, y, z); grp.add(cj); }
    else ch.root.add(instrument(kind));
    grp.add(ch.root); people.push({ ch, kind, ph: people.length * 1.7 });
  }
  return { grp, people };
}
// 합주 몸짓 (events.js 공연자 'play'·'sing' 과 같은 팔)
function play(p, t) {
  const ch = p.ch, k = t + p.ph;
  if (p.kind === 'vocal') { ch.armR.rotation.x = -1.9; ch.armL.rotation.x = Math.sin(k * 0.9) > 0.3 ? -2.4 : -0.2; }
  else if (p.kind === 'cajon') { ch.armL.rotation.x = -0.4 - Math.max(0, Math.sin(k * 8)) * 0.3; ch.armR.rotation.x = -0.4 - Math.max(0, Math.sin(k * 8 + 1.6)) * 0.3; }
  else { ch.armL.rotation.x = -0.9; ch.armL.rotation.z = 0.5; ch.armR.rotation.x = -0.6 + Math.sin(k * 9) * 0.25; ch.body.position.y = Math.max(0, Math.sin(k * 4)) * 0.02; }
}
async function bandScene(g) {
  const D = g.cine, s = g.s, W = g.world, club = g.fun.club(), crew = crewOf(club), L = `${crew.name} 리더`;
  D.begin({});
  await D.fade(true, { ms: 600 });
  const B = bandSet(g, crew);
  D.setPiece(B.grp);
  const e = [36, 32, 40].map((d) => onStep(d, 38.7)).find(([x, z]) => !W.isBlocked(x, z, 0.3)) || onStep(36, 38.7), [lx, lz] = onStep(36, 29.8);
  g.player.obj.visible = false;
  D.frame(V(e[0], W.groundAt(e[0], e[1]) + 1.6, e[1]), V(lx, W.groundAt(lx, lz) + 1.1, lz));
  let t = 0;
  D.tick = (dt) => { t += dt; for (const p of B.people) play(p, t); };
  await D.fade(false, { ms: 800 });
  await D.caption(`${crew.icon} ${crew.name}`, { sub: '음악관 앞 잔디 계단 · 합주 연습', ms: 2000 });
  await say(g, [{ who: 'me', text: `혹시 ${crew.name} 맞아요? ${club.name} 부스 공연 때문에 왔어요!` },
    { who: L, text: '아 맞다, 부스 공연! 합주하다 시간 가는 줄 몰랐네 ㅋㅋ' },
    { who: L, text: '이 곡만 맞춰 보고 바로 갈게. 부스 앞에서 제대로 한 판 하자!' }]);
  const o = await choose(g, [{ label: '🎶 한 곡 듣고 갈게요', listen: true }, { label: '부스에 먼저 알릴게요!', lines: [{ who: L, text: '오케이, 금방 따라갈게!' }] }]);
  if (o.listen) { await D.caption('(합주 소리가 잔디 계단에 울려 퍼진다)', { ms: 2600 }); await say(g, [{ who: L, text: '어때, 괜찮지? 부스에서도 이렇게 할게!' }]); }
  await D.fade(true, { ms: 600 });
  s.flags.festprep = 2;
  D.end();
  g.advance(o.listen ? 30 : 15);
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 600 });
  const d = g.sideDest(quest()); // 부스로 돌아가는 파란 길
  if (d) g.setDest(d);
}

// 3) 부스에 알리기: 대동제 마지막 밤(주 퀘스트)을 아직 안 봤으면 그리로 이어 준다
async function report(g) {
  const s = g.s, fi = MAIN_QUESTS.findIndex((q) => q.id === 'fest'), seen = s.did?.fest != null || s.quest > fi;
  await boothTalk(g, [{ who: S1, text: '물건도 다 왔고 공연팀도 온대? 역시 믿고 맡길 만하다!' },
    seen ? { who: S1, text: '덕분에 부스 준비 끝! 진짜 고마워. 다음 축제도 같이 하자.' } : { who: S1, text: '부스는 대동제 내내 열 거야. 마지막 밤엔 밤 9시 자연과학관 앞에서 보자!' },
    { who: 'me', text: seen ? '네, 다음에도 불러 주세요!' : '네, 그때 봬요!' }]);
  s.flags.festprep = 3; // 다음 퀘스트 확인(checkQuest)에서 서브 퀘스트 완료
  g.advance(10);
  g.refreshHUD(); g.save();
  if (!seen) setTimeout(() => g.toast('🎤 마지막 밤 무대와 불꽃은 주 퀘스트 \'대동제 마지막 밤\' 차례가 오면 자연과학관 앞에서 봐요', 'gold'), 1500);
}

// 서브 퀘스트 장소에 닿으면 (game.sideArrive): 지금 칸에 맞는 장면. 동아리가 없으면 박람회 천막으로 안내만
export function runFestPrep(g) {
  const k = g.s.flags.festprep || 0;
  if (RUN || g.cine.playing) return;
  if (!g.fun.club()) { g.toast('🎪 먼저 동아리에 들어요 · 자주터 동아리 박람회 천막에서 가입할 수 있어요', 'gold'); return; }
  if (k === 0) intro(g);
  else if (k === 1) bandScene(g);
  else if (k === 2) report(g);
}
