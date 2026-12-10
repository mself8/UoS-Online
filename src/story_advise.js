// 수업 장면 둘 (사용자 2026-12-09 피드백 아이디어 '수업'):
//   1) 수업 중 졸다가 교수님 박수: 수업 퀴즈 앞에 가끔 꾸벅 졸고, 교수님이 박수로 깨운다 (game.lecture). 하루 한 번까지
//   2) 학업설계상담: 평일 낮 우리 학과 교수님께 말을 걸면 (professors.js talk) 연구실에서 졸업 계획을 상담한다. 1학년 1·2학기에 한 번씩
//   졸업 요건·복수전공·전과 조건은 조사 파일 student_info.md 11-1, 11-2, 8-1, 8-2.
//   상담이 1학년 두 학기 패스·논패스이고 담당 교수님이 일정을 알린다는 것은 에브리타임 자유게시판 글 (2026-12 읽음, 원문은 옮기지 않음)
import * as THREE from 'three';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { person, faceTo } from './story_mt.js';
import { lookOf } from './professors.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

// ------------------------------------------------------------ 1) 졸다가 박수
const DOZE = [
  ['거기 창가 학생~ 꿈에서도 제 수업 듣고 있었어요? 자, 다 같이 기지개 한 번!', '(강의실에 웃음이 번진다)'],
  ['뒤에서 꾸벅꾸벅하는 학생! 지금 하는 거 시험에 나와요~', '(옆자리 학생이 쿡쿡 웃는다)'],
  ['다들 졸리죠? 저도 졸려요. 박수 한 번 치고 갑시다!', '(다 같이 짝짝짝. 잠이 확 깬다)'],
];
// 졸 확률: 보통 12%, 1교시(10시 전)·점심 뒤(13~15시) 30%, 밤샘하고 온 날 60%. 하루 한 번까지
export function dozes(g) {
  const s = g.s, h = g.hour;
  if (s.flags.dozeDay === g.day) return false;
  return Math.random() < (s.allnight === g.day ? 0.6 : h < 10 || (h >= 13 && h < 15) ? 0.3 : 0.12);
}
// 꾸벅꾸벅 → (잠깐 뒤) 짝! 짝! 창이 흔들리고 교수님 한마디 → 단추를 누르면 next (수업 퀴즈)
export function doze(g, title, next) {
  const s = g.s, [line, after] = DOZE[(s.stats?.lectures || 0) % DOZE.length];
  s.flags.dozeDay = g.day;
  g.modal(title, '<div class="quiz-q">교수님 목소리가 자장가처럼 들린다…</div><p style="text-align:center;font-size:34px;margin:10px 0">💤</p><p class="muted small" style="text-align:center">꾸벅… 꾸벅…</p>', [], { noClose: true });
  setTimeout(() => {
    g.modal(title, `<p style="text-align:center;font-size:34px;margin:6px 0">👏 짝! 짝!</p><p><span class="speaker">교수님</span>${esc(line)}</p><p class="muted small">${esc(after)}</p>`,
      [{ label: '(벌떡) 넵!', cls: 'primary next', keep: true, onClick: () => next() }], { noClose: true });
    $('modal').querySelector('.modal-box')?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' }], { duration: 380 });
  }, 1900);
}

// ------------------------------------------------------------ 2) 학업설계상담
// 이 교수님과 상담할 수 있나: 1학년(첫 두 학기)에 학기마다 한 번. 우리 학과 교수님만 (자유전공학부처럼 학과 교수님 명단이 없으면 아무 교수님)
export function adviseOpen(g, n, profs) {
  const s = g.s, mine = g.deptName();
  if (g.term >= 2 || s.flags.advise?.[g.term] != null) return false;
  return n.dept === mine || !profs.depts.some((D) => D.dept === mine);
}

// 세트: 교수님 연구실 (문은 +z). 책장 둘, 책상(모니터·서류), 마주 앉는 의자, 창. 1장 교수님 인사 장면(story_greet.js)도 쓴다
export function office(n) {
  const grp = new THREE.Group(); grp.name = '교수님 연구실 (학업설계상담 세트)';
  const B = Boxes(), RX = 2.3, RZ = 2.1, H = 2.7;
  B.box(RX * 2, 0.1, RZ * 2, 0, -0.05, 0, '#a89b8a');
  for (const [w, d, x, z] of [[RX * 2, 0.1, 0, -RZ], [RX * 2, 0.1, 0, RZ], [0.1, RZ * 2, -RX, 0], [0.1, RZ * 2, RX, 0]]) B.box(w, H, d, x, H / 2, z, '#ece8df');
  // 책장: 칸마다 색 다른 책
  let seed = n.name.length * 7 + 3;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const cx of [-1.25, 1.25]) {
    B.box(1.5, 2.2, 0.36, cx, 1.1, -RZ + 0.24, '#7a5a3e');
    for (let k = 0; k < 5; k++) {
      let x = cx - 0.66;
      while (x < cx + 0.62) { const w = 0.04 + r() * 0.05, h = 0.26 + r() * 0.1; B.box(w, h, 0.24, x + w / 2, 0.14 + k * 0.42 + h / 2, -RZ + 0.33, ['#2f4f7f', '#8a2f2f', '#d8c9a3', '#3f6f4f', '#5a4a6a', '#c97a2f'][Math.floor(r() * 6)]); x += w + 0.005; }
    }
  }
  // 책상과 서랍, 모니터, 서류 더미, 교수님 의자 (안쪽), 내 의자 (문 쪽)
  B.box(1.6, 0.05, 0.78, 0, 0.74, -0.95, '#8a6a4a'); B.box(0.45, 0.7, 0.7, 0.55, 0.36, -0.95, '#7a5a3e'); B.box(0.05, 0.7, 0.7, -0.75, 0.36, -0.95, '#7a5a3e');
  B.box(0.56, 0.34, 0.03, -0.55, 1.02, -1.2, '#1c1f24', 0.35); B.box(0.06, 0.18, 0.06, -0.55, 0.83, -1.2, '#2a2d33');
  B.box(0.3, 0.06, 0.22, 0.4, 0.8, -0.9, '#f4f2ec'); B.box(0.28, 0.04, 0.2, 0.42, 0.85, -0.88, '#e9e4d6');
  for (const [z, c] of [[-1.55, '#2c3340'], [-0.2, '#5a6270']]) { B.box(0.48, 0.06, 0.46, 0, 0.45, z, c); B.box(0.48, 0.55, 0.06, 0, 0.75, z + (z < -1 ? -0.22 : 0.22), c); B.box(0.05, 0.42, 0.05, 0, 0.21, z, '#222'); }
  grp.add(B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
  // 창 (왼쪽 벽, 낮 하늘), 천장 등, 책상 위 이름패
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.05), new THREE.MeshBasicMaterial({ color: '#cfe8ff' }));
  win.position.set(-RX + 0.06, 1.6, -0.4); win.rotation.y = Math.PI / 2; grp.add(win);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.MeshBasicMaterial({ color: '#dcd8cf' })); // 천장: 위에서 오는 햇빛만 받으면 시커멓다
  ceil.position.y = H; ceil.rotation.x = Math.PI / 2; grp.add(ceil);
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.3), new THREE.MeshBasicMaterial({ color: '#fbfcff', toneMapped: false }));
  lamp.position.set(0, H - 0.01, -0.4); lamp.rotation.x = Math.PI / 2; grp.add(lamp);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.08), new THREE.MeshLambertMaterial({ map: canvasTex(340, 80, (x, w, h) => {
    x.fillStyle = '#2b2118'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9d9a8'; x.textAlign = 'center'; x.font = `700 40px ${FONT}`; x.fillText(`교수 ${n.name}`, w / 2, 54);
  }) }));
  plate.position.set(-0.2, 0.81, -0.58); plate.rotation.x = -0.35; grp.add(plate);
  return grp;
}

// 상담 장면 (n: professors.js 의 교수님). 끝나면 학기 기록, 서브 퀘스트 'advise' (game.emit)
export async function runAdvise(g, n) {
  const D = g.cine, st = g.story, s = g.s, T = `${n.name} 교수님`, term = g.term, gc = g.catalog.gradCredits(s);
  if (D.playing) return;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.lines) await say(o.lines); return o; };
  D.begin({ hour: 12.5 });
  await D.fade(true, { ms: 600 });
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const grp = office(n);
  grp.position.copy(base);
  const prof = person(lookOf(n.name), { x: 0, y: SIT_DROP, z: -1.55, bag: null }); sit(prof); faceTo(prof, 0, 2); prof.armL.rotation.x = prof.armR.rotation.x = -1.0; grp.add(prof.root);
  const me = person(s.look, { x: 0, y: SIT_DROP, z: -0.2, bag: null }); sit(me); faceTo(me, 0, -3); grp.add(me.root);
  D.setPiece(grp, { hideWorld: true });
  g.player.obj.visible = false;
  D.frame((t) => W(V(0.62 + Math.sin(t * 0.25) * 0.06, 1.38, 0.62)), W(V(0, 1.12, -1.5)));
  await D.fade(false, { ms: 900 });
  await D.caption(`학업설계상담 ${term ? 'II' : 'I'}`, { sub: `${T} 연구실${n.room ? ` · ${n.room}` : ''}`, ms: 2000 });
  await say([{ who: T, text: '어서 와요. 학업설계상담이죠? 1학년은 1학기, 2학기에 한 번씩 해요. 패스·논패스니까 편하게 얘기해요.' },
    { who: T, text: '하나 물어볼게요. 졸업하려면 몇 학점을 들어야 하는지 알아요?' }]);
  const o = await choose([{ label: `${gc}학점이요`, ok: true }, { label: `${gc - 10}학점이요?` }, { label: '…잘 모르겠어요' }].sort(() => Math.random() - 0.5));
  await say([o.ok ? { who: T, text: '오, 잘 알고 있네요.' } : { who: T, text: `우리 학과는 ${gc}학점이에요. 1학년 때 알아 두면 좋아요.` },
    { who: T, text: '그런데 학점만 채운다고 졸업하는 건 아니에요. 8학기 등록, 교양·전공 최저 학점, 그리고 평점 2.0 이상.' },
    // 상대평가 (사용자 2026-12-10 신입생 정보 "웅 좋다 넣어줘"): A 30%±5, B 40%±5 (수강생 15명 이하 강좌 빼고) https://www.uos.ac.kr/kor/html/uaInfo/result/record/record.do?identified=anonymous
    { who: T, text: '성적은 상대평가예요. A는 수강생의 30% 안팎, B는 40% 안팎이에요.' },
    // 학사경고 (사용자 2026-12-10 신입생 정보 "웅 좋다 넣어줘"): 한 학기 평점 1.75 미만이거나 F 3과목 이상이면 경고, 통산 4회 이상이면 학사제적 (학칙 제67조)
    //   https://www.uos.ac.kr/kor/html/uaInfo/graduate/expulsion/expulsion.do?identified=anonymous
    { who: T, text: '학사경고도 조심해요. 한 학기 평점이 1.75 미만이면 받고, 모두 합쳐 네 번이면 제적이에요.' },
    { who: T, text: '졸업자격인증도 있어요. 외국어 성적하고 사회봉사 30시간. 미루다가 4학년 때 급해지는 학생이 많아요.' },
    { who: T, text: '요즘 고민 있어요?' }]);
  await choose([
    { label: '전공이 저랑 맞는지 모르겠어요', lines: [{ who: T, text: '1학년 땐 다들 그래요. 전공 기초를 들어 보고 재밌던 과목을 적어 둬요.' },
      { who: T, text: '그래도 아니다 싶으면 전과도 있어요. 평점 2.5 이상에 교양필수·전공필수를 다 들어야 하니까 미리 챙겨요.' }] },
    { label: '복수전공도 해 보고 싶어요', lines: [{ who: T, text: '좋아요. 복수전공은 한 학기 이상 다니고 2학년부터 이루넷에서 신청해요.' },
      { who: T, text: '두 학과 졸업요건을 다 채워야 하니까 학기마다 들을 과목을 미리 짜 봐요.' }] },
    { label: '휴학이나 군대는 언제가 좋을까요?', lines: [{ who: T, text: '정답은 없어요. 언제 가느냐보다 그동안 뭘 할지가 더 중요해요.' },
      // 신입생 휴학 제한 (사용자 2026-12-10 신입생 정보 "웅 좋다 넣어줘"): 입학 뒤 2개 학기는 휴학 불가, 군 입영·29일 이상 질병 등은 예외 (학사내규)
      //   https://www.uos.ac.kr/kor/html/uaInfo/graduate/rest/rest.do?identified=anonymous , http://rule.uos.ac.kr/lmxsrv/law/lawFullContent.srv?SEQ=24&SEQ_HISTORY=2105
      { who: T, text: '다만 신입생은 첫 두 학기엔 휴학을 못 해요. 입대나 오래 아픈 경우만 예외예요.' },
      { who: T, text: '계획이 서면 다시 찾아와요. 같이 학기 순서를 맞춰 봐요.' }] },
  ]);
  await say([{ who: T, text: '이수 현황은 포털에서 학기마다 한 번씩 확인해요. 오늘 상담은 여기까지, 패스예요!' }, { who: 'me', text: '감사합니다!' }]);
  await D.fade(true, { ms: 700 });
  D.end();
  g.advance(30);
  (s.flags.advise ||= {})[term] = g.day;
  await D.fade(false, { ms: 700 });
  g.gainXP(20);
  g.toast(`📋 학업설계상담 ${term ? 'II' : 'I'} 패스! 경험치 +20`, 'gold');
  g.emit('action', { type: 'advise' });
  g.refreshHUD(); g.save();
}
