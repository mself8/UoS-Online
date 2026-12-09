// 종강 (docs/구현계획.md C '종강', 5단계 6월): 마지막 기말고사 → 포털 성적 조회 → 종강총회(번개 자리, meetup.js) → 빈 캠퍼스 노을 → 방학 고르기
//   성적 이의신청 (D): 포털에서 교수님께 성적 확인 메일을 문장 고르기로 쓴다. 정중하면 답장이 오고, 점수가 빠진 게 있으면 고쳐 준다
//     (학교 안내: 정정은 교수 착오·누락일 때만, 정정 기간 안에. 학생이 내는 서식은 못 찾아 메일로 그렸다 — 조사 파일 5-3, 20장 4번)
//   재수강·계절학기 (D): C+ 이하 과목은 재수강할 수 있고 처음 성적은 지워진다, 상한 없음 (6-1). 계절수업은 기말 다음 날부터 약 4주,
//     최대 6학점·학점당 7만 원 (6-2·6-3, 학점교류생 안내 기준이라 게임 값). 1학년은 글쓰기 필수를 계절로 못 듣는다
// 방학은 게임 날짜에 없어서(학기 112일이 바로 이어진다) 시간표의 '방학 보내기'에서 고른 일을 장면으로 보고 다음 학기 첫날로 간다
import { gradeOfTotal, runExam } from './exam.js';
import { CAST } from './story_freshman.js';
import { runBeach } from './story_beach.js';
import { runHome } from './story_home.js';
import { runConvJob } from './story_conv.js';
import { armyButtons } from './story_army.js';
import { internButtons, runIntern } from './uoslife.js';
import { dateOfDay } from './season.js';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
export const RETAKE = new Set(['C+', 'C0', 'D+', 'D0', 'F']);
export const SEASON = { maxCr: 6, fee: 70000 };
const summer = (term) => term % 2 === 0; // 봄 학기가 끝나면 여름방학

// 이번 학기 과목이 다 끝났나 (기말고사를 다 봤다)
export const termDone = (g) => { const L = g.s.tt.list; return L.length > 0 && L.every((e) => e.done); };
// 재수강할 수 있는 과목: 지금까지 성적 중 C+ 이하, 아직 다시 듣지 않은 것 (과목번호마다 마지막 성적)
export function retakeList(g) {
  const last = new Map();
  for (const h of g.s.tt.hist) if (!h.re) last.set(h.code, h);
  return [...last.values()].filter((h) => RETAKE.has(h.grade));
}

// ------------------------------------------------------------ 포털 성적 조회
export function openPortal(g, { onClose } = {}) {
  g.emit?.('action', { type: 'portal' }); // 주 퀘스트 '기말고사와 종강'
  const s = g.s, L = s.tt.list.filter((e) => e.done);
  const gc = L.reduce((a, e) => a + e.cr, 0), gp = L.reduce((a, e) => a + e.gpts * e.cr, 0), gpa = gc ? gp / gc : 0;
  const nF = L.filter((e) => e.grade === 'F').length, warn = L.length && (gpa < 1.75 || nF >= 3);
  const got = L.filter((e) => e.grade !== 'F').reduce((a, e) => a + e.cr, 0);
  const mailed = s.mail?.term === g.term;
  const rows = L.map((e) => `<tr><td>${esc(e.name)}</td><td>${e.cr}</td><td><b class="pt-g ${e.grade === 'F' ? 'bad' : /^A/.test(e.grade) ? 'good' : ''}">${e.grade}</b></td><td>${RETAKE.has(e.grade) ? '<span class="tag req">재수강 가능</span>' : ''}${e.fixed ? '<span class="tag">정정</span>' : ''}</td></tr>`).join('');
  const html = `<div class="pt-head"><b>UOS 포털</b><span>학사 · 성적 · 학기별 성적 조회</span></div>
    <p class="muted small">${esc(g.termText())} · ${esc(s.dept)} · ${esc(s.name)}</p>
    <table class="pt-tab"><tr><th>교과목명</th><th>학점</th><th>성적</th><th></th></tr>${rows}</table>
    <div class="pt-sum"><div><span>신청</span><b>${gc}학점</b></div><div><span>취득</span><b>${got}학점</b></div><div><span>평점평균</span><b>${gpa.toFixed(2)} / 4.5</b></div></div>
    ${warn ? `<p class="pt-warn">⚠️ 학사경고 대상이에요 (한 학기 평점 1.75 미만이거나 F 3과목 이상). 다음 학기 교내장학을 신청할 수 없어요.</p>` : ''}
    <p class="muted small">· 성적 정정은 교수님 착오나 누락일 때만, 정정 기간 안에 돼요. 궁금하면 교수님께 정중하게 메일로 여쭤봐요.<br>· C+ 이하 과목은 다음 학기 수강신청이나 방학 계절학기에서 재수강할 수 있어요. 다시 들으면 처음 성적은 지워져요.</p>`;
  const btns = [];
  // 성적 정정 기간 (docs/아이디어.md "성적 공시 기간 안에 정중하게 성적 확인 메일"): 마지막 기말을 본 날부터 3일 (게임 값)
  const until = (s.tt.finDay ?? g.day) + 3, over = g.day > until, D = dateOfDay(until), due = `${D.month}/${D.date}`;
  if (L.length) btns.push({ label: '✉️ 교수님께 성적 확인 메일', sub: mailed ? '이번 학기엔 이미 보냈어요' : over ? `성적 정정 기간(${due}까지)이 지났어요` : `성적 정정 기간 ${due}까지 · 한 학기에 한 번`, disabled: mailed || over, onClick: () => pickMail(g, onClose) });
  btns.push({ label: '닫기', cls: 'primary next', onClick: () => onClose?.() });
  g.modal('🖥️ 포털 성적 조회', html, btns, { wide: true });
}

// ------------------------------------------------------------ 성적 확인 메일 (이의신청)
function pickMail(g, onClose) {
  const L = g.s.tt.list.filter((e) => e.done);
  g.modal('✉️ 어느 과목 교수님께 쓸까요?', '<p class="muted small">점수를 다시 확인해 달라고 부탁하는 메일이에요. 성적을 올려 달라는 말은 안 돼요.</p>',
    [...L.map((e) => ({ label: `${e.name} · ${e.grade}`, onClick: () => writeMail(g, e, onClose) })), { label: '그만두기', onClick: () => openPortal(g, { onClose }) }]);
}
function writeMail(g, e, onClose) {
  const s = g.s;
  const PARTS = [
    ['첫인사', [[`안녕하세요 교수님, ${e.name} 수강생 ${s.dept} ${s.sid || ''} ${s.name}입니다.`, 1], [`교수님 저 ${s.name}인데요`, 0], ['성적 보고 연락드려요', 0]]],
    ['본문', [['성적을 확인하다가 출석이나 과제 점수에 제가 놓친 부분이 있는지 여쭤보고 싶어 메일 드립니다.', 1], ['제가 열심히 했는데 이 성적은 좀 너무하신 것 같아요.', 0], ['장학금 때문에 그러는데 한 단계만 올려 주시면 안 될까요? ㅠㅠ', 0]]],
    ['끝인사', [[`바쁘신 와중에 읽어 주셔서 감사합니다. ${s.name} 올림`, 1], ['답장 기다릴게요!', 0], ['빨리 답 주세요.', 0]]],
  ];
  const picked = [];
  const step = () => {
    const i = picked.length;
    if (i === PARTS.length) return send();
    const [head, opts] = PARTS[i];
    const draft = picked.map((p) => `<p>${esc(p[0])}</p>`).join('');
    g.modal(`✉️ 메일 쓰기 · ${head} (${i + 1}/3)`, `<div class="mail"><div class="mail-to">받는 사람: ${esc(e.name)} 담당 교수님</div>${draft || '<p class="muted small">문장을 하나씩 골라 메일을 써요</p>'}</div>`,
      [...opts].sort(() => Math.random() - 0.5).map((o) => ({ label: o[0], keep: true, onClick: () => { picked.push(o); step(); } })), { noClose: true });
  };
  const send = () => {
    const polite = picked.reduce((a, p) => a + p[1], 0);
    s.mail = { term: g.term, code: e.code, polite };
    g.modal('✉️ 보냈어요', `<div class="mail"><div class="mail-to">받는 사람: ${esc(e.name)} 담당 교수님</div>${picked.map((p) => `<p>${esc(p[0])}</p>`).join('')}</div><p class="muted small">답장을 기다려 봐요.</p>`,
      [{ label: '확인', cls: 'primary next', onClick: () => onClose?.() }]);
    setTimeout(() => reply(g, e, polite), 6000);
  };
  step();
}
function reply(g, e, polite) {
  const s = g.s, from = '교수님';
  // 점수가 빠져 있었나: 과목·학기마다 정해진 값 (열에 셋). A+는 더 오를 데가 없다
  let h = 0; for (const ch of `${e.code}${g.term}`) h = (h * 31 + ch.charCodeAt(0)) % 1000;
  const missed = polite === 3 && h % 10 < 3 && e.grade !== 'A+' && e.grade !== 'F';
  let text;
  if (missed) {
    const { grade, pts } = gradeOfTotal(Math.min(100, (e.total || 0) + 5));
    const old = e.gpts;
    if (pts > old) {
      s.gp += (pts - old) * e.cr; e.grade = grade; e.gpts = pts; e.fixed = true;
      const hh = [...s.tt.hist].reverse().find((x) => x.code === e.code && !x.re); if (hh) hh.grade = grade;
      text = `${s.name} 학생, 메일 고마워요. 확인해 보니 과제 점수 하나가 빠져 있었네요. 정정 기간에 ${grade}로 바로잡았습니다.`;
    } else text = `${s.name} 학생, 정중한 메일 고마워요. 다시 확인했는데 점수 입력에는 문제가 없습니다. 다음 학기도 응원해요.`;
  } else if (polite === 3) text = `${s.name} 학생, 정중한 메일 고마워요. 다시 확인했는데 점수 입력에는 문제가 없습니다. 다음 학기도 응원해요.`;
  else if (polite === 2) text = '확인했습니다. 성적에는 이상이 없습니다.';
  else text = '성적 기준은 강의계획서에 있습니다. 메일은 소속과 이름을 밝히고 정중하게 써 주세요.';
  g.story.phone({ from, text: `[${e.name}] ${text}`, ms: 9000 });
  if (missed) { g.toast(`📈 ${e.name} 성적 정정: ${e.grade}`, 'gold'); g.save(); }
}

// ------------------------------------------------------------ 종강: 빈 캠퍼스 노을 → 방학 고르기
export async function runTermEnd(g) {
  const D = g.cine, s = g.s;
  D.begin({ hour: 18.4 });
  await D.fade(true);
  const P = g.placeById.pond || g.placeById.hall, [cx, cz] = P.anchor || P.spot, y0 = g.world.groundAt(cx, cz);
  D.frame((t) => { const a = 2.2 + t * 0.05; return { x: cx + Math.cos(a) * 150, y: y0 + 70 - t * 0.6, z: cz + Math.sin(a) * 150 }; }, { x: cx, y: y0 + 8, z: cz });
  await D.fade(false, { ms: 1400 });
  D.timeLapse(18.4, 19.7, 9000);
  await D.caption(`${g.termText()} 종강`, { sub: '사람 빠진 캠퍼스에 해가 진다. 한 학기 수고했어요', ms: 4200 });
  await D.caption(summer(g.term) ? '여름방학' : '겨울방학', { sub: '방학에 무엇을 할까?', ms: 2600 });
  await D.fade(true, { ms: 900 });
  D.end();
  await D.fade(false, { ms: 600 });
  s.vac = { term: g.term, done: [] };
  openVacation(g);
}
// late: 방학을 건너뛰고 이미 다음 학기 (주 퀘스트 '방학 보내기'를 가방 → 학교생활에서 연다). 지난 방학으로 치고 개강 단추 대신 닫기
export function openVacation(g, { late = false } = {}) {
  const s = g.s, term = late ? g.term - 1 : g.term;
  if (s.vac?.term !== term) s.vac = { term, done: [] };
  const done = (k) => s.vac.done.includes(k), hot = summer(term);
  const run = (k, f) => async () => { s.vac.done.push(k); g.save(); await f(); g.refreshHUD(); g.save(); openVacation(g, { late }); };
  const re = retakeList(g);
  g.modal(`🏖️ ${hot ? '여름' : '겨울'}방학`, `<p>방학에 할 일을 골라요. 하나씩 장면으로 보고, 다 했으면 개강해요.</p><p class="muted small">가진 돈 ${won(s.money)}</p>`, [
    { label: '🌊 동기들과 을왕리 (바이킹·조개구이)', sub: done('beach') ? '다녀왔어요' : hot ? '1박 2일 · 회비 5만 원' : '여름방학에만', disabled: done('beach') || !hot || s.money < 50000, onClick: run('beach', () => runBeach(g)) },
    { label: '🏠 본가 평택 다녀오기', sub: done('home') ? '다녀왔어요' : '1호선 · 고등학교 친구들과 선생님', disabled: done('home'), onClick: run('home', () => runHome(g)) },
    { label: '📚 계절학기 (재수강·교양)', sub: done('season') ? '들었어요' : `최대 ${SEASON.maxCr}학점 · 학점당 ${won(SEASON.fee)}${re.length ? ` · 재수강 가능 ${re.length}과목` : ''}`, disabled: done('season'), onClick: () => openSeason(g, late) },
    { label: '🏪 GS25 방학 알바', sub: done('conv') ? '방학 내내 일했어요' : '휘경럭키점 · 주 2일 × 6주', disabled: done('conv'), onClick: run('conv', () => runConvJob(g, { vacation: true })) },
    ...internButtons(g, run('intern', () => runIntern(g)), done('intern')),
    ...armyButtons(g, () => openVacation(g, { late })),
    late ? { label: '닫기' } : { label: `🏫 개강하기`, sub: `${g.termText(term + 1)} 첫날 아침`, cls: 'primary nokey', onClick: () => g.nextTerm() }, // Enter 로 눌리지 않게 (QA 2026-12-09: 창이 뜨자마자 Enter 면 방학을 건너뛰었다)
  ]);
}

// ------------------------------------------------------------ 계절학기
function openSeason(g, late = false) {
  const s = g.s, re = retakeList(g), year = g.catalog.yearOf(s);
  let off = [];
  try { off = g.offerCache(g.term).general.filter((c) => !g.passedCodes().has(c.code) && !(year === 1 && /글쓰기|비판적토론/.test(c.name))); } catch { off = []; }
  const gen = [...new Map(off.map((c) => [c.code, c])).values()].slice(0, 3);
  const pick = [];
  const cr = () => pick.reduce((a, c) => a + c.cr, 0);
  const show = () => {
    const opt = [...re.map((h) => ({ code: h.code, name: h.name, cr: h.cr, re: h })), ...gen.map((c) => ({ code: c.code, name: c.name, cr: c.cr, subj: c.subj }))];
    const fee = cr() * SEASON.fee;
    g.modal('📚 계절학기 수강신청', `<p>기말 다음 날부터 약 4주. 최대 ${SEASON.maxCr}학점, 학점당 ${won(SEASON.fee)}이에요.</p>
      <p class="muted small">재수강은 C+ 이하 과목만 돼요. 다시 받은 성적이 처음 성적을 대신해요 (상한 없음). 1학년은 글쓰기 필수를 계절로 못 들어요.</p>
      <p><b>${cr()}</b> / ${SEASON.maxCr}학점 · 수업료 <b>${won(fee)}</b> · 가진 돈 ${won(s.money)}</p>`, [
      ...opt.map((o) => { const on = pick.some((p) => p.code === o.code); return { label: `${on ? '✅' : '➕'} ${o.re ? '[재수강] ' : ''}${o.name}`, sub: `${o.cr}학점${o.re ? ` · 지난 성적 ${o.re.grade}` : ' · 교양'}`, keep: true,
        disabled: !on && cr() + o.cr > SEASON.maxCr, onClick: () => { if (on) pick.splice(pick.findIndex((p) => p.code === o.code), 1); else pick.push(o); show(); } }; }),
      { label: '신청하고 듣기', sub: pick.length ? `${pick.length}과목 · ${won(fee)}` : '과목을 골라요', cls: 'primary', disabled: !pick.length || s.money < fee, onClick: async () => {
        g.forceCloseModal(); // 닫기 없는 창이라 직접 닫는다 (안 닫으면 시험 중 Enter·Space 가 이 단추를 또 누른다)
        s.money -= fee; s.vac.done.push('season'); g.save();
        await runSeason(g, pick); g.refreshHUD(); g.save(); openVacation(g, { late });
      } },
      { label: '돌아가기', onClick: () => openVacation(g, { late }) },
    ], { noClose: true });
  };
  show();
}
async function runSeason(g, pick) {
  const s = g.s, out = [];
  for (const o of pick) {
    const e = { name: o.name, code: o.code, cr: o.cr, subj: o.subj || 'liberal', b: '21세기관', room: '계절학기 강의실', att: 0, pts: 0, days: [], since: g.day };
    const { score } = await runExam(g, e, { s: 10 * 60, dur: 75 }, 'fin');
    // 계절학기 4주: 출석은 다 했다고 치고, 수업 퀴즈는 보통, 시험은 방금 본 점수
    const { grade, pts } = gradeOfTotal(20 + 7 + 0.7 * score);
    if (o.re) dropOld(g, o.re);
    s.gp += pts * o.cr; s.gc += o.cr; if (grade !== 'F') s.credits += o.cr;
    s.tt.hist.push({ term: s.tt.term, code: o.code, name: o.name, cr: o.cr, grade, season: true, kind: o.re?.kind || '교선' });
    out.push([o, grade]);
  }
  g.modal('📚 계절학기 성적', `<table class="kv">${out.map(([o, gr]) => `<tr><th>${o.re ? '[재수강] ' : ''}${esc(o.name)}</th><td><b>${gr}</b>${o.re ? ` <small class="muted">(지난 ${o.re.grade} 지움)</small>` : ''}</td></tr>`).join('')}</table><p>지금까지 ${s.credits}학점.</p>`, [{ label: '확인', cls: 'primary next' }]);
  await new Promise((r) => { const iv = setInterval(() => { if (!g.modalOpen) { clearInterval(iv); r(); } }, 200); });
  g.gainXP(g.boost ? g.boost(30) : 30);
}
const gradePts = (gr) => ({ 'A+': 4.5, A0: 4.0, 'B+': 3.5, B0: 3.0, 'C+': 2.5, C0: 2.0, 'D+': 1.5, D0: 1.0 }[gr] || 0);
// 재수강: 처음 성적을 지운다 (평점·학점에서 빼고 기록엔 re 표시). 계절학기와 정규 학기 재수강이 같이 쓴다
export function dropOld(g, h) {
  const s = g.s; h.re = true;
  s.gp -= gradePts(h.grade) * h.cr; s.gc -= h.cr;
  if (h.grade !== 'F') s.credits -= h.cr;
}

// 종강총회 단톡 (마지막 기말고사를 본 날): 저녁 7시 전이면 오늘, 아니면 내일
export function jongInvite(g) {
  const c = g.chat?.c, s = g.s;
  if (!c || c.jong === g.term) return;
  c.jong = g.term;
  const today = g.minuteOfDay < 17.5 * 60, d = today ? g.day : g.day + 1, base = d * 1440;
  const B0 = s.bonds || {}, who = ['dakyung', ...['harin', 'jungin', 'seyeon', 'seohyun'].sort((a, b) => (B0[b] || 0) - (B0[a] || 0)).slice(0, 2)].filter((id) => CAST[id]);
  g.chat.queue(Math.max(s.t + 3, base + (today ? 0 : 10 * 60)), 'dakyung', `🎉 종강!!! ${today ? '오늘' : '내일'} 저녁 7시 19고깃집에서 종강총회 하자! 다들 와~`, { inv: { kind: 'jong', who, at: base + 19 * 60, main: g.mainQuest()?.id === 'termend' } });
}

// 주 퀘스트 '기말고사와 종강'인데 종강총회를 놓쳤으면 (game.js rollDaily) 그날 저녁 7시로 다시 부른다 (사용자 2026-12-07: 주 퀘스트는 놓침 없이)
export function jongAgain(g) {
  const c = g.chat?.c, s = g.s;
  if (!c || g.mainQuest()?.id !== 'termend' || s.did?.meet_jong != null || !(g.term > 0 || termDone(g)) || c.inv != null || c.q.some((e) => e.inv) || c.jongAgain === g.day) return;
  c.jongAgain = g.day;
  const base = g.day * 1440, B0 = s.bonds || {};
  const who = ['dakyung', ...['harin', 'jungin', 'seyeon', 'seohyun'].sort((a, b) => (B0[b] || 0) - (B0[a] || 0)).slice(0, 2)].filter((id) => CAST[id]);
  g.chat.queue(Math.max(s.t + 3, base + 10 * 60), 'dakyung', '🎉 종강총회 못 온 사람 많아서 오늘 저녁 7시 19고깃집에서 한 번 더! 이번엔 꼭 와~', { inv: { kind: 'jong', who, at: base + 19 * 60, main: true } });
}
