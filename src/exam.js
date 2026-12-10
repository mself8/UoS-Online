// 중간·기말고사 (구현계획 D '중간고사', 12-07 결정: 성적은 기말고사 뒤에 나온다).
// 학기 16주(게임 112일): 8주차 중간고사, 16주차 기말고사, 나머지 주는 수업. 시험은 그 과목 수업 시간에 그 강의실에서 본다.
//   2026학년도 학사달력: 기말고사 6/16~6/22, 12/15~12/21 (조사 파일 student_info.md 1장). 중간고사는 달력에 없고 과목마다 정해서 8주차로 둔다.
// 성적 = 출석 20 + 수업 퀴즈 10 + 중간 35 + 기말 35 (100점). 출석이 수업일수의 3/4 미만이면 F (2025 학교 안내)
// 시험 점수 = 문제 70% + 준비 30% (출석률, 시험 전 7일 동안 공부한 횟수, 전날 밤샘)
// 장면: 강의실 세트 1인칭 → 책상 위 시험지 → 문제 풀기(시간 제한) → 답안지 제출
//   강의실 모양은 학교 블로그 2026-11 사진(/workspace/uos-online-research/photos/lecture-rooms 01·02):
//   나무 마루, 밝은 나무 긴 책상 줄, 앞벽 초록 칠판 3면과 가운데 내림 스크린, 천장 빔프로젝터, 위 모서리 큰 TV 2대, 흰 교탁, 옆벽 회색 빗금 판, 앞 양쪽 문과 초록 비상구 등
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { randomLook } from './figure.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { QUIZ } from './content.js';
import { quizTopic, QUIZ_TOPIC } from './quiz_topics.js';
import { gradeOf, LATE } from './timetable.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TERM = 112;
export const EXAM = { mid: { name: '중간고사', week: 8 }, fin: { name: '기말고사', week: 16 } };
const QN = 5, SECS = 100; // 문제 수, 제한 시간(초)

// 그날이 시험 주인가: 'mid' | 'fin' | null
export function examOf(day) {
  const w = Math.floor((day % TERM) / 7) + 1;
  return w === EXAM.mid.week ? 'mid' : w === EXAM.fin.week ? 'fin' : null;
}
// 지금까지 열린 수업 수 (시험 주 빼고, 수강신청한 날부터)
export function heldOf(e, day, minute) {
  const t0 = Math.floor(day / TERM) * TERM;
  let n = 0;
  for (let d = Math.max(t0, e.since ?? t0); d <= day; d++) {
    if (examOf(d)) continue;
    for (const x of e.days) if (x.d === d % 7 && (d < day || x.s + LATE < minute)) n++;
  }
  return n;
}
export const attRate = (e, held) => (held ? Math.min(1, e.att / held) : 1);
// 100점 만점 총점과 성적
export function totalOf(e, held) {
  const quiz = e.att ? e.pts / (e.att * 3) : 0;
  return 20 * attRate(e, held) + 10 * quiz + 0.35 * (e.mid || 0) + 0.35 * (e.fin || 0);
}
// 학점 등급표 (2026 학점관리): A+ 96~100, A0 91~95, B+ 86~90 … D0 61~65, 60점 이하 F
export function gradeOfTotal(total) {
  if (total < 61) return { grade: 'F', pts: 0 };
  const [grade, pts] = gradeOf(Math.min(4.5, 1 + (total - 61) * 0.1));
  return { grade, pts };
}
export function gradeOfCourse(e, held) {
  const total = totalOf(e, held);
  if (attRate(e, held) < 0.75) return { total, grade: 'F', pts: 0, why: '출석 미달' };
  return { total, ...gradeOfTotal(total), why: '' };
}
// 정송윤 선배가 물려준 그 과목 교재가 가방에 있나 (서브 퀘스트 '선배한테 교재 받기', story_book.js)
const hasBook = (s, e) => !!s.inv.oldbook && s.flags.book?.code === e.code;
// 시험 준비 정도 (0~1). 물려받은 교재가 그 과목이면 +10% (사용자 2026-12-10 아이디어 "선배한테 강의 교재 혹은 책 받기")
export function prepOf(g, e, held) {
  const s = g.s, day = g.day;
  const studied = (s.studyLog || []).filter((d) => d >= day - 7 && d <= day).length;
  const night = s.allnight === day ? 0.25 : 0;
  return Math.min(1, 0.5 * attRate(e, held) + 0.5 * Math.min(1, studied / 3) + night + (hasBook(s, e) ? 0.1 : 0));
}

// ------------------------------------------------------------ 강의실 세트
// 학생은 -z 쪽 칠판을 본다. 원점 = 방 가운데 바닥. kind 가 시험(mid·fin)이 아니면 그 글을 칠판에 쓰고 수업 자리로 (팀플 발표, story_team.js)
export const RW = 5.6, RD = 6.2, RH = 3.0;
const ROW_Z = (i) => -2.6 + i * 1.05; // 줄마다 책상 앞 가장자리
export function buildRoom(course, kind, me, seed) {
  const grp = new THREE.Group();
  const exam = !!EXAM[kind];
  grp.name = exam ? '강의실 시험 (세트)' : '강의실 (세트)';
  const B = Boxes();
  // 벽·천장 (마루와 옆벽 무늬는 그림)
  B.box(RW * 2, RH, 0.1, 0, RH / 2, -RD, '#eceae4'); B.box(RW * 2, RH, 0.1, 0, RH / 2, RD, '#e6e3dc');
  // 칠판 셋 (가운데 넓게), 분필 받침
  B.box(1.55, 1.15, 0.05, -2.95, 1.55, -RD + 0.08, '#c9c5bb'); B.box(1.45, 1.05, 0.03, -2.95, 1.55, -RD + 0.11, '#2f5a43');
  B.box(1.55, 1.15, 0.05, 2.95, 1.55, -RD + 0.08, '#c9c5bb'); B.box(1.45, 1.05, 0.03, 2.95, 1.55, -RD + 0.11, '#2f5a43');
  B.box(3.9, 1.15, 0.05, 0, 1.55, -RD + 0.08, '#c9c5bb');
  B.box(9.4, 0.04, 0.12, 0, 0.95, -RD + 0.14, '#b9b4aa');
  // 말아 올린 스크린, 천장 빔프로젝터
  B.box(3.2, 0.12, 0.12, 0, RH - 0.16, -RD + 0.25, '#f2f0ea');
  B.box(0.42, 0.14, 0.34, 0, RH - 0.22, -1.6, '#e9e7e1'); B.box(0.05, 0.16, 0.05, 0, RH - 0.08, -1.6, '#9a9a9a');
  // 앞 양쪽 문, 초록 비상구 등
  for (const sx of [-1, 1]) {
    B.box(1.0, 2.2, 0.06, sx * 4.6, 1.1, -RD + 0.07, '#9aa1a8'); B.box(0.04, 0.3, 0.06, sx * 4.25, 1.05, -RD + 0.12, '#d6d8da');
    B.box(0.36, 0.2, 0.06, sx * 4.6, 2.42, -RD + 0.1, '#1f9a55');
  }
  // 위 모서리 TV 둘 (조금 안쪽을 본다)
  for (const sx of [-1, 1]) B.box(1.5, 0.88, 0.07, sx * (RW - 0.95), RH - 0.62, -RD + 0.55, '#16181c', -sx * 0.5);
  // 교탁 (흰 상자, 파란 띠), 교수 의자
  B.box(0.75, 1.1, 0.55, 2.2, 0.55, -RD + 1.3, '#f1f1ee'); B.box(0.76, 0.08, 0.56, 2.2, 0.85, -RD + 1.3, '#2d5ea8');
  B.box(1.5, 0.05, 0.65, 3.4, 0.74, -RD + 1.2, '#d8d2c6'); B.box(0.5, 0.5, 0.5, 3.4, 0.25, -RD + 1.75, '#2b2b30');
  // 책상 줄: 가운데 통로를 둔 두 덩어리, 고정 긴 책상(밝은 나무 윗판, 앞 가림판) + 나무 의자
  const seats = [];
  for (let i = 0; i < 6; i++) {
    const z = ROW_Z(i);
    for (const sx of [-1, 1]) {
      const cx = sx * 2.55, L = 3.9;
      B.box(L, 0.04, 0.5, cx, 0.74, z + 0.25, '#ddb985'); B.box(L, 0.42, 0.03, cx, 0.5, z + 0.02, '#c79d68');
      B.box(0.05, 0.72, 0.46, cx - L / 2 + 0.05, 0.36, z + 0.25, '#8a6a48'); B.box(0.05, 0.72, 0.46, cx + L / 2 - 0.05, 0.36, z + 0.25, '#8a6a48');
      for (let k = 0; k < 4; k++) {
        const x = cx - L / 2 + 0.5 + k * 0.97;
        B.box(0.44, 0.04, 0.42, x, 0.45, z + 0.78, '#d0a060'); B.box(0.44, 0.42, 0.04, x, 0.7, z + 1.0, '#c7955a');
        seats.push({ x, z: z + 0.78, i, sx, k });
      }
    }
  }
  grp.add(B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#3a3833' })));
  // 마루 (나무 판 그림)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW * 2, RD * 2), new THREE.MeshLambertMaterial({ emissive: '#2a1d12', map: canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#8a5a35'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 4; c++) {
      const off = (r % 2) * 64, l = 26 + ((r * 7 + c * 13) % 9) * 3;
      x.fillStyle = `hsl(26, ${42 + (r * 3 + c) % 8}%, ${l}%)`; x.fillRect(c * 128 + off - 64, r * 32 + 1, 126, 30);
    }
  }) }));
  floor.material.map.wrapS = floor.material.map.wrapT = THREE.RepeatWrapping; floor.material.map.repeat.set(3, 3);
  floor.rotation.x = -Math.PI / 2; grp.add(floor);
  // 옆벽: 흰 바탕에 회색 빗금 판 (사진 왼쪽 벽)
  const sideTex = canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = '#e9e8e4'; x.fillRect(0, 0, w, h);
    for (let i = -2; i < 9; i++) { x.fillStyle = i % 3 === 0 ? '#9aa3b0' : i % 3 === 1 ? '#c4c9d1' : '#dfe1e5'; x.beginPath(); x.moveTo(i * 130, h); x.lineTo(i * 130 + 70, 0); x.lineTo(i * 130 + 160, 0); x.lineTo(i * 130 + 90, h); x.fill(); }
  });
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(RD * 2, RH), new THREE.MeshLambertMaterial({ map: sideTex, emissive: '#2c2c2c' }));
    m.position.set(sx * RW, RH / 2, 0); m.rotation.y = -sx * Math.PI / 2; grp.add(m);
  }
  // 천장: 흰 텍스 판 격자 + 형광등
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RW * 2, RD * 2), new THREE.MeshBasicMaterial({ color: '#c9c7c1', map: canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#f1efe9'; x.fillRect(0, 0, w, h); x.strokeStyle = '#cfccc4'; x.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); }
  }), toneMapped: false }));
  ceil.position.y = RH - 0.01; ceil.rotation.x = Math.PI / 2; grp.add(ceil);
  const lamp = new THREE.MeshBasicMaterial({ color: '#fffdf6', toneMapped: false });
  for (const lx of [-3.2, 0, 3.2]) for (const lz of [-3.6, -0.8, 2.0, 4.6]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.3), lamp); m.position.set(lx, RH - 0.03, lz); grp.add(m); }
  // 가운데 칠판 글씨, TV 화면
  const kname = exam ? EXAM[kind].name : kind;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.05), new THREE.MeshLambertMaterial({ emissive: '#1d3a2b', map: canvasTex(1024, 284, (x, w, h) => {
    x.fillStyle = '#2f5a43'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 40; i++) x.fillRect((i * 173) % w, (i * 61) % h, 90, 6);
    x.fillStyle = '#f4f1e6'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 76px ${FONT}`; x.fillText(kname, w / 2, h * 0.3);
    x.font = `500 40px ${FONT}`; x.fillText(course.length > 18 ? `${course.slice(0, 17)}…` : course, w / 2, h * 0.6);
    x.font = `400 32px ${FONT}`; x.fillStyle = '#e9e2a8'; x.fillText(exam ? '휴대폰은 가방에 · 시험 시간 75분' : '조별 발표 · 한 조 10분', w / 2, h * 0.84);
  }) }));
  board.position.set(0, 1.55, -RD + 0.115); grp.add(board);
  const tvTex = canvasTex(384, 224, (x, w, h) => {
    x.fillStyle = '#123a73'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 40px ${FONT}`; x.fillText(kname, w / 2, exam ? h * 0.34 : h * 0.42); x.font = `400 22px ${FONT}`;
    if (exam) { x.fillText('부정행위 금지', w / 2, h * 0.6); x.fillText('휴대폰 OFF · AI 안경 금지', w / 2, h * 0.78); } // AI 안경: 사용자 2026-12-09
    else x.fillText(course.slice(0, 14), w / 2, h * 0.7);
  });
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.78), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false }));
    m.position.set(sx * (RW - 0.95) + Math.sin(-sx * 0.5) * 0.04, RH - 0.62, -RD + 0.55 + Math.cos(-sx * 0.5) * 0.04); m.rotation.y = -sx * 0.5; grp.add(m);
  }
  // 내 자리: 4번째 줄 오른쪽 덩어리 둘째 칸. 책상 위 시험지·답안지·펜·학생증
  const mine = seats.find((o) => o.i === 3 && o.sx === 1 && o.k === 1);
  if (exam) {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), new THREE.MeshLambertMaterial({ emissive: '#5a5852', map: canvasTex(360, 504, (x, w, h) => {
      x.fillStyle = '#fbfaf5'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1b1b'; x.textAlign = 'center';
      x.font = `700 22px ${FONT}`; x.fillText(`${kname} 문제지`, w / 2, 40);
      x.font = `500 15px ${FONT}`; x.fillText(course.length > 20 ? `${course.slice(0, 19)}…` : course, w / 2, 66);
      x.strokeStyle = '#333'; x.lineWidth = 1.5; x.strokeRect(20, 84, w - 40, 34);
      x.textAlign = 'left'; x.font = `400 13px ${FONT}`; x.fillText(`학번 ${me.sid}   이름 ${me.name}`, 30, 106);
      for (let i = 0; i < QN; i++) {
        const y = 150 + i * 70; x.font = `600 14px ${FONT}`; x.fillText(`${i + 1}.`, 24, y);
        x.fillStyle = '#8a8a8a'; for (let l = 0; l < 2; l++) x.fillRect(46, y - 6 + l * 18, w - 80 - l * 60, 3);
        x.fillStyle = '#1b1b1b';
      }
    }) }));
    paper.rotation.x = -Math.PI / 2; paper.position.set(mine.x - 0.05, 0.763, mine.z - 0.4); paper.rotation.z = 0.06; grp.add(paper);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.3), new THREE.MeshLambertMaterial({ color: '#f3f0e6', emissive: '#4a4842' }));
    sheet.rotation.x = -Math.PI / 2; sheet.rotation.z = -0.12; sheet.position.set(mine.x + 0.25, 0.762, mine.z - 0.42); grp.add(sheet);
    const B2 = Boxes();
    B2.box(0.012, 0.012, 0.15, mine.x + 0.2, 0.775, mine.z - 0.33, '#1d3f8a', 0.4); // 펜
    B2.box(0.085, 0.004, 0.054, mine.x - 0.32, 0.768, mine.z - 0.42, '#e8eef6'); // 학생증
    grp.add(B2.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#333' })));
  }
  // 다른 학생: 시험이면 한 칸씩 띄어 앉아 고개 숙이고 쓴다. 수업이면 붙어 앉아 앞을 본다
  let r0 = seed >>> 0 || 7;
  const r = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  const people = [];
  for (const o of seats) {
    if (o === mine || (exam ? (o.k + o.i) % 2 === 1 || r() < 0.18 : r() < 0.3)) continue;
    const ch = makeCharacter({ ...randomLook(r), bag: null, shadows: false });
    ch.root.position.set(o.x, SIT_DROP, o.z); ch.root.rotation.y = Math.PI; sit(ch);
    if (exam) { ch.armL.rotation.x = ch.armR.rotation.x = -1.25; ch.body.rotation.x = 0.22; } else ch.armL.rotation.x = ch.armR.rotation.x = -0.85;
    grp.add(ch.root); people.push(ch);
  }
  // 감독하는 교수님 (앞에서 천천히 오간다)
  const prof = makeCharacter({ shirt: '#4b5a70', pants: '#2d3440', hair: '#3a3a3a', hairStyle: 0, outer: 2, inner: '#f2f2f0', shoe: '#3a2a20', bag: null, shadows: false });
  prof.root.position.set(-1.5, 0, -RD + 1.9); grp.add(prof.root);
  return { group: grp, mine, prof, people };
}

// ------------------------------------------------------------ 시험지 화면 (문제 풀기)
function examSheet(title, course, qs) {
  return new Promise((done) => {
    let el = $('ex');
    if (!el) { $('story').insertAdjacentHTML('beforeend', '<div id="ex" class="hidden"></div>'); el = $('ex'); }
    let n = 0, right = 0, left = SECS, timer = 0, over = false;
    const picks = [];
    const draw = () => {
      const q = qs[n];
      el.innerHTML = `<div class="ex-paper">
        <div class="ex-head"><b>${esc(title)}</b><span>${esc(course)}</span><time class="${left <= 20 ? 'red' : ''}">⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</time></div>
        <div class="ex-dots">${qs.map((_, i) => `<i class="${i < n ? 'done' : i === n ? 'now' : ''}"></i>`).join('')}</div>
        <div class="ex-q"><em>${n + 1}.</em> ${esc(q.q)}</div>
        <div class="ex-a">${q.order.map((o, i) => `<button data-i="${i}"><kbd>${'①②③④'[i]}</kbd>${esc(o.t)}</button>`).join('')}</div>
        <p class="ex-foot">1~4 키 또는 눌러서 고르기 · 고른 답은 바꿀 수 없어요</p></div>`;
      el.querySelectorAll('.ex-a button').forEach((b) => { b.onclick = () => choose(+b.dataset.i); });
    };
    const finish = () => {
      if (over) return;
      over = true; clearInterval(timer); removeEventListener('keydown', key, true);
      el.classList.add('hidden'); el.innerHTML = '';
      done({ right, picks });
    };
    const choose = (i) => {
      if (over || picks.length > n) return;
      const ok = qs[n].order[i].ok;
      picks.push(i); if (ok) right++;
      el.querySelectorAll('.ex-a button')[i].classList.add('picked');
      setTimeout(() => { n++; if (n < qs.length) draw(); else finish(); }, 380);
    };
    const key = (ev) => {
      const k = '1234'.indexOf(ev.key);
      if (k >= 0 && k < qs[n]?.order.length) { ev.preventDefault(); ev.stopPropagation(); choose(k); }
    };
    addEventListener('keydown', key, true);
    timer = setInterval(() => { left--; const t = el.querySelector('time'); if (t) { t.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; t.classList.toggle('red', left <= 20); } if (left <= 0) finish(); }, 1000);
    el.classList.remove('hidden');
    draw();
  });
}

// ------------------------------------------------------------ 시험 보기
// e: 시간표 과목, x: 이번 시간 칸, kind: 'mid' | 'fin'. 돌려주는 값: { score, right }
export async function runExam(g, e, x, kind) {
  const s = g.s, D = g.cine, st = g.story, K = EXAM[kind];
  const held = heldOf(e, g.day, g.minuteOfDay), prep = prepOf(g, e, held);
  const tp = quizTopic(e.name), pool = [...(QUIZ_TOPIC[tp] || QUIZ[tp] || QUIZ[e.subj] || QUIZ.liberal)].sort(() => Math.random() - 0.5); // 과목 이름에 맞는 세부 주제 (quiz_topics.js)
  for (const q of [...QUIZ.liberal].sort(() => Math.random() - 0.5)) if (pool.length < QN && !pool.includes(q)) pool.push(q);
  const qs = pool.slice(0, QN).map((q) => ({ ...q, order: q.a.map((t, i) => ({ t, ok: i === q.c })).sort(() => Math.random() - 0.5) }));
  D.begin({ hour: Math.max(9, Math.min(17, x.s / 60)) });
  await D.fade(true);
  const P = g.player.pos, O = V(P.x, P.y + 400, P.z);
  const R = buildRoom(e.name, kind, { sid: s.sid, name: s.name }, g.day * 31 + x.s);
  R.group.position.copy(O);
  D.setPiece(R.group, { hideWorld: true });
  const eye = (y, dz = 0) => O.clone().add(V(R.mine.x, y, R.mine.z + dz));
  const fp = D.firstPerson(eye(1.16), { yaw: Math.PI, pitch: -0.05, look: true, yawR: 1.1, pitchR: [-0.9, 0.5] });
  // 교수님이 앞에서 천천히 오간다
  let t = 0;
  D.tick = (dt) => { t += dt; const k = Math.sin(t * 0.35); R.prof.root.position.x = k * 2.6; R.prof.root.rotation.y = Math.cos(t * 0.35) > 0 ? Math.PI / 2 : -Math.PI / 2; R.prof.root.position.y = Math.abs(Math.sin(t * 2.2)) * 0.02; };
  await D.fade(false, { ms: 800 });
  await D.caption(`${e.name} ${K.name}`, { sub: `${g.timeText()} · ${e.b} ${e.room}`, ms: 2200 });
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  await say([{ who: '교수님', text: `자, ${K.name} 시작합니다. 휴대폰은 가방에 넣고, 시험지 뒤집으세요.` }]);
  // 시험지로 고개를 숙인다
  fp.look = false;
  await D.moveEye(eye(1.1, 0.05), { pitch: -0.72, ms: 900 });
  const { right } = await examSheet(`${g.termText()} ${K.name}`, e.name, qs);
  const raw = (right / QN) * 100, score = Math.round(0.7 * raw + 30 * prep);
  await D.moveEye(eye(1.16), { pitch: -0.05, ms: 800 });
  fp.look = true;
  await say([{ who: '교수님', text: '시간 다 됐습니다. 펜 내려놓고 답안지 뒤에서 앞으로 걷어 주세요.' },
    { who: 'me', text: right >= 4 ? '(생각보다 잘 본 것 같다!)' : right >= 2 ? '(반은 맞은 것 같은데…)' : '(망했다… 다음엔 꼭 공부해야지)' }]);
  await D.caption(`${K.name} ${score}점`, { sub: `문제 ${right}/${QN} 정답 · 준비 ${Math.round(prep * 100)}%${s.allnight === g.day ? ' (밤샘 보너스)' : ''}${hasBook(s, e) ? ' (물려받은 교재)' : ''}`, ms: 2400 });
  await D.fade(true, { ms: 500 });
  D.end();
  g.advance(Math.max(30, x.s + x.dur - Math.floor(g.minuteOfDay)));
  await D.fade(false, { ms: 600 });
  return { score, right };
}

// 시험 전날 밤샘 (구현계획 '시험 전날 밤샘 장면(도서관, 시간 빨리 감기)'): 밤의 중앙도서관 → 하늘이 빠르게 밝아진다
export async function runAllNight(g, P) {
  const s = g.s, D = g.cine;
  const [px, pz] = P.spot;
  const h0 = g.minuteOfDay / 60, wake = (g.minuteOfDay < 6 * 60 ? g.day : g.day + 1);
  D.begin({ hour: h0 });
  await D.fade(true, { ms: 600 });
  // 도서관 건물 가운데를 입구 쪽 하늘에서 내려다본다 (가까운 건물에 가리지 않게 높이 잡고 천천히 다가간다)
  const B = g.data.buildings.find((o) => o.campus && o.name === P.b);
  const cx = B ? B.pts.reduce((a, q) => a + q[0], 0) / B.pts.length : px, cz = B ? B.pts.reduce((a, q) => a + q[1], 0) / B.pts.length : pz;
  const bh = B?.h || 20, by = g.world.groundAt(cx, cz), L = Math.hypot(px - cx, pz - cz) || 1;
  const ux = (px - cx) / L, uz = (pz - cz) / L, look = V(cx, by + bh * 0.45, cz);
  const at = (r, y) => V(cx + ux * r, by + y, cz + uz * r);
  D.frame((tt) => at(70 - Math.min(18, tt * 2.2), bh + 34 - Math.min(8, tt)), look);
  await D.fade(false, { ms: 800 });
  await D.caption('시험 전날 밤 · 중앙도서관', { sub: '불 켜진 열람실, 한 장만 더…', ms: 2000 });
  await D.timeLapse(h0 < 6 ? h0 + 24 : h0, 30.2, 4200);
  await D.caption('어느새 아침…', { sub: '밤을 새웠다. 오늘 시험에 준비 +25%', ms: 1800 });
  await D.fade(true, { ms: 500 });
  D.end();
  g.advance(wake * 1440 + 6 * 60 + 10 - s.t);
  s.allnight = wake;
  (s.studyLog ||= []).push(wake); if (s.studyLog.length > 20) s.studyLog.splice(0, s.studyLog.length - 20);
  await D.fade(false, { ms: 600 });
  await wait(100);
}
