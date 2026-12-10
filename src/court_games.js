// 코트 미니게임 둘: 테니스 랠리, 농구 자유투 내기. 단추 하나로 끝나지 않고 화면을 바꿔 직접 친다 (수강신청 PC 화면처럼 가림막 위 그림).
//  - 테니스 (아이디어 2026-12-08 "실외 테니스장(도서관 옆에잇는)에서 테니스 치는 거야. 방향키로 왓다갓다 하고 스페이스바로 공을 타이밍에 맞게 치는 거지"):
//    내 코트 뒤에서 본 원근 그림. 동기가 친 공이 내 코트에 한 번 튀어 올 때 ← → 로 공 앞에 가서 Space.
//    공 둘레 원이 줄어들다 공에 닿는 순간이 가장 좋은 때. 이르면 왼쪽(당겨 치기), 늦으면 오른쪽으로 간다. 3점 먼저 내면 끝
//  - 농구 자유투 (아이디어 2026-12-08 "농구장도 농구 하는 서브 퀘스트 (동기들이랑) 자유투 하는? 게이지 차고 타이밍 맞추면 들어가는"):
//    공을 위로 밀었다 놓아 던진다 (민 길이가 힘, 기울기가 좌우. flick.js, docs/game_proposals_1209.md A10). 한 바퀴에 나 → 동기 둘, 다섯 바퀴
// 크기: 테니스 단식 폭 8.23m, 복식 10.97m, 길이 23.77m, 서비스 라인은 네트에서 6.40m (ITF). 농구 자유투 라인에서 림 가운데 4.225m, 림 높이 3.05m, 지름 45cm (FIBA)
import { CAST } from './story_freshman.js';
import { aimer } from './flick.js';

const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const GRAV = 9.8;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const short = (id) => { const n = CAST[id]?.name || id || '동기'; return n.length >= 3 ? n.slice(-2) : n; }; // 동기가 아니면 받은 이름 그대로 (동아리 활동의 '선배'·'동기', story_club.js)

// 같이 할 동기: 친한 순 (당구 내기와 같은 무리)
export function courtMates(s, n) {
  const B = s.bonds || {};
  return ['harin', 'kjunho', 'taehun', 'jungin', 'junsang', 'yeojun'].filter((id) => CAST[id]).sort((a, b) => (B[b] || 0) - (B[a] || 0)).slice(0, n);
}

// ---------------------------------------------------------------- 공통: 화면, 입력, 반복
function openScreen(title, hint, padHTML, touch) {
  const root = document.createElement('div');
  root.id = 'mg';
  root.innerHTML = `<canvas></canvas><div class="mg-top"><b>${title}</b><span>${hint}</span><button class="mg-x" title="그만하기">✕</button></div>${touch ? `<div class="mg-pad">${padHTML}</div>` : ''}`;
  document.body.appendChild(root);
  const cv = root.querySelector('canvas'), c = cv.getContext('2d');
  const fit = () => { const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); window.addEventListener('resize', fit);
  return { root, c, close: () => { window.removeEventListener('resize', fit); root.remove(); } };
}

// game: { key(name, down), step(dt), draw(c, W, H), done } → done 이 되면 끝. quit: ✕ 또는 Esc
function play(game, sc) {
  return new Promise((resolve) => {
    let last = performance.now(), over = false;
    const finish = (quit) => {
      if (over) return; over = true;
      window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true);
      if (window.__mg === game) window.__mg = null;
      sc.close(); resolve(quit ? null : game.result);
    };
    const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hit', Enter: 'hit', ...game.moreKeys }; // moreKeys: 놀이마다 더 받는 키 (자유투 ↑ ↓)
    const kd = (e) => { e.stopPropagation(); if (e.code === 'Escape') { e.preventDefault(); finish(true); return; } const k = map[e.code]; if (!k) return; e.preventDefault(); if (k === 'hit' && e.repeat) return; game.key(k, true); };
    const ku = (e) => { e.stopPropagation(); const k = map[e.code]; if (k) { e.preventDefault(); game.key(k, false); } };
    window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
    sc.root.querySelector('.mg-x').addEventListener('click', () => finish(true));
    for (const b of sc.root.querySelectorAll('.mg-pad [data-k]')) {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); game.key(k, true); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => game.key(k, false));
    }
    const cv = sc.root.querySelector('canvas');
    cv.addEventListener('pointerdown', (e) => { if (game.tapToGo?.()) game.key('hit', true); else if (game.pointer) { cv.setPointerCapture(e.pointerId); game.pointer('down', e.clientX, e.clientY, e.pointerId, e.isPrimary); } });
    for (const ev of ['pointermove', 'pointerup', 'pointercancel']) cv.addEventListener(ev, (e) => game.pointer?.(ev.slice(7), e.clientX, e.clientY, e.pointerId)); // 끌기 (자유투)
    game.finish = () => finish(false);
    window.__mg = game; // 시험용 (헤드리스는 화면 갱신이 느려 step 을 직접 부른다)
    const W = () => innerWidth, H = () => innerHeight;
    game.draw(sc.c, W(), H());
    const loop = (t) => {
      if (over) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      game.step(dt);
      game.draw(sc.c, W(), H());
      if (game.done) { finish(false); return; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}

// 원근: 카메라는 y = camY (뒤), 높이 camH. 땅 위 점 (x 옆, y 앞, h 높이) → 화면
function project(V, x, y, h = 0) { const dz = Math.max(0.4, y - V.camY), s = V.F / dz; return { x: V.cx + (x - (V.camX || 0)) * s, y: V.yh + (V.camH - h) * s, s }; }
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function groundQuad(c, V, x0, y0, x1, y1, fill) {
  const P = [project(V, x0, y0), project(V, x1, y0), project(V, x1, y1), project(V, x0, y1)];
  c.fillStyle = fill; c.beginPath(); c.moveTo(P[0].x, P[0].y); for (const p of P.slice(1)) c.lineTo(p.x, p.y); c.closePath(); c.fill();
}
function groundLine(c, V, x0, y0, x1, y1, w = 0.05, col = '#f4f6f2') {
  const a = project(V, x0, y0), b = project(V, x1, y1);
  c.strokeStyle = col; c.lineWidth = Math.max(1, w * (a.s + b.s) / 2); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
}
function sky(c, W, H, yh) {
  const g = c.createLinearGradient(0, 0, 0, yh);
  g.addColorStop(0, '#8fc3ec'); g.addColorStop(1, '#d9ecf7');
  c.fillStyle = g; c.fillRect(0, 0, W, yh + 2);
}
// 지평선 나무 줄 (같은 무늬가 늘 나오게 고정 난수)
function treeLine(c, W, yh, s, col = '#3f6b45', col2 = '#2f5536') {
  let h = 7;
  const r = () => ((h = (h * 16807) % 2147483647) / 2147483647);
  for (const [cc, k] of [[col2, 1.25], [col, 1]]) {
    c.fillStyle = cc; c.beginPath(); c.moveTo(0, yh + 2);
    for (let x = 0; x <= W + 40; x += 26 + r() * 22) c.quadraticCurveTo(x - 14, yh - (18 + r() * 34) * s * k, x, yh - (8 + r() * 10) * s);
    c.lineTo(W, yh + 2); c.closePath(); c.fill();
  }
}

// 사람 (서 있는 판 그림). back: 등을 보인다 (나). arm: 라켓 팔 각도 (0 = 아래로, + = 앞으로 휘두름). hold: 'racket' | 'ball' | null
function person(c, p, look, { back = false, arm = 0.35, hold = 'racket', run = 0, hand = 1, pose = null } = {}) {
  const L = { shirt: '#3f7fd6', pants: '#2a2f38', hair: '#1d1a19', skin: '#efc4a0', shoe: '#f2f2f0', ...(look || {}) };
  const s = p.s, x = p.x, y = p.y;
  const box = (cx0, top, w, h, col, r) => { c.fillStyle = col; rr(c, x + (cx0 - w / 2) * s, y - top * s, w * s, h * s, (r ?? 0.04) * s); c.fill(); };
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, y, 0.42 * s, 0.11 * s, 0, 0, Math.PI * 2); c.fill();
  const st = Math.sin(run) * 0.07;
  box(-0.11 + st, 0.88, 0.15, 0.84, L.pants); box(0.11 - st, 0.88, 0.15, 0.84, L.pants);
  box(-0.11 + st, 0.07, 0.19, 0.08, L.shoe, 0.03); box(0.11 - st, 0.07, 0.19, 0.08, L.shoe, 0.03);
  box(0, 1.47, 0.48, 0.66, L.shirt, 0.12);
  const side = (back ? 1 : -1) * hand; // 라켓 팔이 화면 어느 쪽인지 (오른손잡이)
  c.strokeStyle = L.shirt; c.lineCap = 'round'; c.lineWidth = 0.12 * s;
  if (pose) { // 자유투: 두 손으로 머리 위 공을 받친다 (shoot) / 던진 뒤 오른손을 뻗는다 (follow)
    const H2 = pose === 'shoot' ? [[-0.13, 1.98], [0.09, 1.9]] : [[-0.24, 1.7], [0.03, 2.3]];
    [-1, 1].forEach((sd, i) => { const [hx, hh] = H2[i]; c.strokeStyle = L.shirt; c.beginPath(); c.moveTo(x + sd * 0.27 * s, y - 1.36 * s); c.lineTo(x + hx * s, y - hh * s); c.stroke(); c.fillStyle = L.skin; c.beginPath(); c.arc(x + hx * s, y - hh * s, 0.055 * s, 0, Math.PI * 2); c.fill(); });
  } else {
    // 빈 팔
    c.beginPath(); c.moveTo(x - side * 0.27 * s, y - 1.36 * s); c.lineTo(x - side * 0.36 * s, y - 0.86 * s); c.stroke();
    // 라켓 팔: 어깨에서 a 방향으로
    const sx = x + side * 0.27 * s, sy = y - 1.36 * s, a = arm, ex = sx + side * Math.sin(a) * 0.56 * s, ey = sy + Math.cos(a) * 0.56 * s;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = L.skin; c.beginPath(); c.arc(ex, ey, 0.055 * s, 0, Math.PI * 2); c.fill();
    if (hold === 'racket') {
      const dx = side * Math.sin(a), dy = Math.cos(a), hx = ex + dx * 0.3 * s, hy = ey + dy * 0.3 * s;
      c.strokeStyle = '#2c2f36'; c.lineWidth = 0.035 * s; c.beginPath(); c.moveTo(ex, ey); c.lineTo(hx, hy); c.stroke();
      c.save(); c.translate(hx + dx * 0.15 * s, hy + dy * 0.15 * s); c.rotate(Math.atan2(dy, dx) - Math.PI / 2);
      c.fillStyle = 'rgba(240,240,230,.55)'; c.strokeStyle = '#c0392b'; c.lineWidth = 0.03 * s;
      c.beginPath(); c.ellipse(0, 0, 0.12 * s, 0.155 * s, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore();
    }
  }
  // 머리
  const hx0 = x, hy0 = y - 1.62 * s, hr = 0.135 * s;
  c.fillStyle = L.skin; c.fillRect(x - 0.05 * s, y - 1.5 * s, 0.1 * s, 0.06 * s);
  c.beginPath(); c.arc(hx0, hy0, hr, 0, Math.PI * 2); c.fill();
  c.fillStyle = L.hair; c.beginPath();
  if (back) c.arc(hx0, hy0 - hr * 0.08, hr * 1.04, 0, Math.PI * 2); else { c.arc(hx0, hy0 - hr * 0.1, hr * 1.04, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(hx0 + hr, hy0 - hr * 0.1); }
  c.fill();
  if (!back) { c.fillStyle = '#2a2420'; for (const e of [-1, 1]) { c.beginPath(); c.arc(hx0 + e * hr * 0.38, hy0 + hr * 0.1, Math.max(1, hr * 0.1), 0, Math.PI * 2); c.fill(); } }
}

// 큰 알림 글: 점수판 바로 밑 (코트 위 공과 사람을 가리지 않게)
function bigText(c, W, H, t, col, k = 1) {
  const fs = Math.round(Math.min(W, H) * 0.065), y = 58 + 64 + 12 + fs / 2;
  c.save(); c.globalAlpha = clamp(k, 0, 1); c.font = `800 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(t, W / 2, y); c.fillStyle = col; c.fillText(t, W / 2, y); c.restore();
}
function panel(c, W, H, lines, foot) {
  const w = Math.min(560, W * 0.9), lh = Math.max(22, Math.min(30, W / 26)), h = lh * (lines.length + 2.4), x = (W - w) / 2, y = H * 0.36 - h / 2;
  c.save(); c.fillStyle = 'rgba(14,18,26,.84)'; rr(c, x, y, w, h, 16); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((t, i) => { c.font = `${i === 0 ? 800 : 500} ${Math.round(lh * (i === 0 ? 0.95 : 0.66))}px ${FONT}`; c.fillStyle = i === 0 ? '#fff' : '#d6dde8'; c.fillText(t, W / 2, y + lh * (i + 1)); });
  c.font = `700 ${Math.round(lh * 0.66)}px ${FONT}`; c.fillStyle = '#f2c75c'; c.fillText(foot, W / 2, y + h - lh * 0.8);
  c.restore();
}
function scoreBoard(c, W, txt, sub, left = false) {
  c.save(); c.font = `800 ${Math.round(Math.min(30, W / 22))}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'top';
  const w = c.measureText(txt).width + 40, top = 58, cx = left ? 14 + w / 2 : W / 2;
  c.fillStyle = 'rgba(14,18,26,.72)'; rr(c, cx - w / 2, top, w, sub ? 64 : 44, 12); c.fill();
  c.fillStyle = '#fff'; c.fillText(txt, cx, top + 8);
  if (sub) { c.font = `600 ${Math.round(Math.min(17, W / 34))}px ${FONT}`; c.fillStyle = '#cfd8e6'; c.fillText(sub, cx, top + 40); }
  c.restore();
}

// ================================================================ 테니스
const HW = 4.115, DW = 5.485, LEN = 23.77, NET = 11.885, SVC = 6.4;
class Tennis {
  constructor({ mate, myLook, touch }) {
    this.mate = mate; this.touch = touch;
    this.me = { x: 0, y: -0.7, arm: 0.35, swing: 0, run: 0, look: myLook };
    this.op = { x: 0, y: LEN + 0.7, arm: 0.35, swing: 0, run: 0, look: CAST[mate]?.look };
    this.keys = { left: false, right: false };
    this.score = [0, 0]; this.rally = 0; this.ball = null; this.msg = null; this.state = 'intro'; this.wait = 0; this.t = 0; this.done = false; this.result = null;
  }
  tapToGo() { return this.state === 'intro' || this.state === 'end'; }
  key(k, down) {
    if (k === 'left' || k === 'right') { this.keys[k] = down; return; }
    if (!down) return;
    if (this.state === 'intro') { this.state = 'point'; this.wait = 0.6; return; }
    if (this.state === 'end') { this.done = true; this.finish?.(); return; } // 화면 갱신을 기다리지 않고 바로 닫는다
    if (this.state === 'play') this.swing();
  }
  say(text, col = '#fff') { this.msg = { text, col, t: 1.3 }; }
  // from 에서 (tx, ty) 에 떨어지게 T 초 동안 (한 번 튀고 계속 간다)
  launch(owner, fx, fy, fh, tx, ty, speed) {
    const T = Math.max(0.45, Math.hypot(tx - fx, ty - fy) / speed);
    this.ball = { owner, x: fx, y: fy, h: fh, vx: (tx - fx) / T, vy: (ty - fy) / T, vh: (-fh + 0.5 * GRAV * T * T) / T, bounced: false, land: [tx, ty], t: 0, swung: false };
  }
  serve() {
    this.rally = 0;
    const o = this.op; o.x = clamp(this.me.x * -0.3 + (Math.random() - 0.5) * 2, -2.5, 2.5); o.swing = 0.0001;
    this.launch('op', o.x, LEN - 0.2, 2.3, (Math.random() - 0.5) * 5.4, NET - SVC + 1.4 + Math.random() * 3.2, 13.5);
    this.state = 'play';
  }
  // 동기가 친다: 대개 내가 없는 쪽으로, 가끔은 일부러 실수 (아웃)
  opHit(q) {
    const o = this.op, b = this.ball, away = this.me.x > 0 ? -1 : 1;
    const err = Math.random() < 0.05 + q * 0.08 + Math.min(0.1, this.rally * 0.008);
    let tx = Math.random() < 0.6 ? away * (1.4 + Math.random() * 2.1) : (Math.random() - 0.5) * 6.4, ty = 3.6 + Math.random() * 4.8;
    if (err) { if (Math.random() < 0.5) tx = Math.sign(tx || 1) * (HW + 0.6 + Math.random()); else ty = -0.8 - Math.random() * 1.2; }
    o.swing = 0.0001;
    this.launch('op', b.x, b.y, Math.max(0.9, b.h), tx, ty, Math.min(20, 13.5 + this.rally * 0.6));
  }
  swing() {
    const m = this.me, b = this.ball;
    if (m.swing > 0) return;
    m.swing = 0.0001;
    if (!b || b.owner !== 'op' || !b.bounced || b.swung) return;
    const tau = (b.y - m.y) / -b.vy; // 공이 내 앞(내 y)에 닿기까지 남은 초
    if (tau > 0.24 || tau < -0.1) return; // 헛스윙
    const bx = b.x + b.vx * Math.max(0, tau);
    if (Math.abs(bx - (m.x + 0.35)) > 1.25) return; // 손이 안 닿는다
    b.swung = true;
    const perfect = tau >= 0 && tau <= 0.1, good = tau >= -0.05 && tau <= 0.17;
    const q = perfect ? 1 : good ? 0.6 : 0.3;
    const err = Math.random() < (perfect ? 0 : good ? 0.05 : 0.3);
    const dir = tau > 0.12 ? -1 : tau < 0.02 && !perfect ? 1 : this.op.x > 0 ? -1 : 1; // 이르면 왼쪽, 늦으면 오른쪽, 제때면 동기가 없는 쪽
    let tx = dir * (perfect ? 3.4 + Math.random() * 0.5 : 1.6 + Math.random() * 1.6), ty = 16.5 + Math.random() * 5;
    if (err) { if (Math.random() < 0.5) tx = dir * (HW + 0.5 + Math.random()); else ty = LEN + 0.8 + Math.random() * 1.5; }
    this.rally++;
    this.say(perfect ? '퍼펙트!' : good ? '나이스!' : '겨우 받았다', perfect ? '#ffd84a' : '#fff');
    this.launch('me', bx, m.y + 0.3, Math.max(0.9, b.h), tx, ty, perfect ? 23 : good ? 18 : 15);
    this.ball.q = q;
  }
  point(mine, text, col) {
    this.score[mine ? 0 : 1]++;
    this.say(text, col);
    this.state = 'point'; this.wait = 1.4; this.ball = null;
    if (Math.max(...this.score) >= 3) { this.state = 'end'; this.result = { win: this.score[0] > this.score[1], score: this.score.slice() }; }
  }
  step(dt) {
    this.t += dt;
    const m = this.me, o = this.op, b = this.ball;
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
    for (const p of [m, o]) { if (p.swing > 0) { p.swing += dt / 0.32; if (p.swing >= 1) p.swing = 0; } p.arm = p.swing > 0 ? lerp(-1.9, 1.5, Math.sin(p.swing * Math.PI / 2)) : 0.35; }
    const mv = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (this.state === 'play' || this.state === 'point') { m.x = clamp(m.x + mv * 7.2 * dt, -DW - 0.2, DW + 0.2); m.run = mv ? m.run + dt * 16 : 0; }
    if (this.state === 'point') { this.wait -= dt; if (this.wait <= 0) this.serve(); return; }
    if (this.state !== 'play' || !b) return;
    // 동기는 공이 갈 자리로 옆걸음 (친 뒤 0.22초 지나 움직인다: 반대쪽 구석 퍼펙트는 못 받을 수 있다)
    if (b.owner === 'me' && b.t > 0.3) {
      const tArr = (o.y - b.y) / Math.max(1, b.vy), want = clamp(b.x + b.vx * tArr, -DW - 1, DW + 1), d = want - o.x;
      o.x += clamp(d, -4.4 * dt, 4.4 * dt); o.run = Math.abs(d) > 0.05 ? o.run + dt * 16 : 0;
    } else if (b.owner === 'op') { o.x += clamp(-o.x * 0.5, -2 * dt, 2 * dt); o.run = 0; }
    b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vh -= GRAV * dt; b.h += b.vh * dt;
    if (b.h <= 0.033) {
      b.h = 0.033;
      if (!b.bounced) {
        b.bounced = true; b.vh = Math.abs(b.vh) * 0.68; b.vx *= 0.92; b.vy *= 0.88;
        const out = Math.abs(b.x) > HW + 0.03 || (b.owner === 'me' ? b.y > LEN + 0.03 || b.y < NET : b.y < -0.03 || b.y > NET);
        if (out) { this.point(b.owner === 'op', b.owner === 'op' ? '아웃! 내 점수' : '아웃…', b.owner === 'op' ? '#7ee08a' : '#ff8a7a'); return; }
      } else b.vh = Math.abs(b.vh) * 0.5;
    }
    if (b.owner === 'me' && b.bounced && b.y >= o.y - 0.4) {
      if (Math.abs(b.x - (o.x - 0.35)) < 1.2) this.opHit(b.q || 0.5);
      else { this.point(true, '득점!', '#7ee08a'); return; }
    }
    if (b.owner === 'op' && b.y < m.y - 1.6) { this.point(false, b.swung ? '헛스윙…' : '놓쳤다…', '#ff8a7a'); }
  }
  view(W, H) {
    const camY = -8.5, camH = clamp(4 * (H / W) / 0.62, 4, 16); // 세로 화면이면 높이 올려 코트를 길게 본다
    const F = Math.min((W < H ? 0.5 : 0.4) * W * -camY / DW, (0.8 - 0.16) * H * -camY / camH); // 넓은 화면은 복식 옆줄 밖 쫓아가도 화면 안
    return { camY, camH, F, cx: W / 2, yh: H * 0.8 - camH * F / -camY, camX: W < H ? this.me.x * 0.6 : 0 }; // 세로 화면: 카메라가 나를 따라 옆으로
  }
  draw(c, W, H) {
    const V = this.view(W, H), m = this.me, o = this.op, b = this.ball;
    c.clearRect(0, 0, W, H);
    sky(c, W, H, V.yh);
    treeLine(c, W, V.yh, Math.min(W, H) / 700);
    c.fillStyle = '#7d8f6b'; c.fillRect(0, V.yh, W, H - V.yh); // 코트 밖 풀밭
    groundQuad(c, V, -DW - 4, -7.5, DW + 4, LEN + 7, '#9b4f3d'); // 붉은 바깥 바닥
    groundQuad(c, V, -DW - 0.3, -0.3, DW + 0.3, LEN + 0.3, '#3e6e57'); // 초록 코트
    // 뒤 철망 울타리 (3.6m)
    { const a = project(V, -DW - 4, LEN + 7), d = project(V, DW + 4, LEN + 7), top = project(V, 0, LEN + 7, 3.6);
      c.fillStyle = 'rgba(40,52,48,.28)'; c.fillRect(a.x, top.y, d.x - a.x, a.y - top.y);
      c.strokeStyle = 'rgba(30,36,34,.35)'; c.lineWidth = 1; c.beginPath();
      for (let x = a.x; x <= d.x; x += 7) { c.moveTo(x, top.y); c.lineTo(x, a.y); }
      for (let y = top.y; y <= a.y; y += 7) { c.moveTo(a.x, y); c.lineTo(d.x, y); } c.stroke(); }
    // 선
    for (const x of [-DW, -HW, HW, DW]) groundLine(c, V, x, 0, x, LEN);
    for (const y of [0, LEN]) groundLine(c, V, -DW, y, DW, y, 0.08);
    for (const y of [NET - SVC, NET + SVC]) groundLine(c, V, -HW, y, HW, y);
    groundLine(c, V, 0, NET - SVC, 0, NET + SVC);
    groundLine(c, V, 0, 0, 0, 0.25); groundLine(c, V, 0, LEN - 0.25, 0, LEN);
    // 공이 떨어질 자리 (옅은 고리)
    if (b && !b.bounced && b.owner === 'op') { const p = project(V, b.land[0], b.land[1]); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x, p.y, 0.4 * p.s, 0.12 * p.s, 0, 0, Math.PI * 2); c.stroke(); }
    const far = b && b.y > NET;
    person(c, project(V, o.x, o.y), o.look, { arm: o.arm, run: o.run });
    if (far) this.drawBall(c, V, b);
    // 네트
    { const l = project(V, -DW - 0.9, NET), r = project(V, DW + 0.9, NET), lt = project(V, -DW - 0.9, NET, 1.07), mt = project(V, 0, NET, 0.914), rt = project(V, DW + 0.9, NET, 1.07);
      c.fillStyle = 'rgba(20,22,24,.55)'; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(lt.x, lt.y); c.lineTo(mt.x, mt.y); c.lineTo(rt.x, rt.y); c.lineTo(r.x, r.y); c.closePath(); c.fill();
      c.strokeStyle = '#f4f4ef'; c.lineWidth = Math.max(2, 0.06 * l.s); c.beginPath(); c.moveTo(lt.x, lt.y); c.lineTo(mt.x, mt.y); c.lineTo(rt.x, rt.y); c.stroke();
      c.strokeStyle = '#9aa1a8'; c.lineWidth = Math.max(2, 0.08 * l.s); c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(lt.x, lt.y); c.moveTo(r.x, r.y); c.lineTo(rt.x, rt.y); c.stroke(); }
    if (b && !far) this.drawBall(c, V, b);
    person(c, project(V, m.x, m.y), m.look, { back: true, arm: m.arm, run: m.run });
    scoreBoard(c, W, `나 ${this.score[0]} : ${this.score[1]} ${short(this.mate)}`, this.rally > 1 ? `랠리 ${this.rally}` : '3점 먼저');
    if (this.msg) bigText(c, W, H, this.msg.text, this.msg.col, this.msg.t / 0.4);
    const go = this.touch ? '화면을 누르면 시작' : 'Space 를 누르면 시작';
    if (this.state === 'intro') panel(c, W, H, [`🎾 ${CAST[this.mate]?.name || short(this.mate)}와 테니스 랠리`, this.touch ? '◀ ▶ 로 움직이고, 공이 한 번 튀어 올 때 🎾' : '← → (A D) 로 움직이고, 공이 한 번 튀어 올 때 Space',
      '공 둘레 노란 원이 공에 닿을 때 치면 퍼펙트', '이르면 왼쪽, 늦으면 오른쪽으로 날아가요 · 3점 먼저'], go);
    if (this.state === 'end') panel(c, W, H, [this.result.win ? `🎉 이겼다! ${this.score[0]} : ${this.score[1]}` : `😅 졌다… ${this.score[0]} : ${this.score[1]}`,
      this.result.win ? `${short(this.mate)}: "와 너 테니스 좀 치네?"` : `${short(this.mate)}: "다음엔 봐줄게 ㅋㅋ"`], this.touch ? '화면을 누르면 나가기' : 'Space 를 누르면 나가기');
  }
  drawBall(c, V, b) {
    const g = project(V, b.x, b.y), p = project(V, b.x, b.y, b.h), r = Math.max(3.5, 0.075 * p.s);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(g.x, g.y, r * 1.1, r * 0.4, 0, 0, Math.PI * 2); c.fill();
    // 칠 때 알림: 튄 공이 다가오면 노란 원이 줄어들다 공에 닿을 때가 퍼펙트
    if (b.owner === 'op' && b.bounced && !b.swung) {
      const tau = (b.y - this.me.y) / -b.vy;
      if (tau > -0.1 && tau < 0.75) { const k = clamp((tau - 0.05) / 0.7, 0, 1); c.strokeStyle = tau <= 0.1 && tau >= 0 ? '#ffe14a' : 'rgba(255,225,74,.85)'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, r + 4 + k * 60, 0, Math.PI * 2); c.stroke(); }
    }
    c.fillStyle = '#e6f04a'; c.strokeStyle = '#9aa52a'; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill(); c.stroke();
  }
}

// ================================================================ 농구 자유투
const RIM_Y = 4.225, RIM_H = 3.05, RIM_R = 0.225, BOARD_Y = 4.6, BASE_Y = 5.8, BALL_R = 0.12;
const REL = { x: -0.08, y: -0.05, h: 2.0 }; // 공을 놓는 자리 (던지는 사람 손 위)
class FreeThrow {
  constructor({ mates, myLook, touch, crew = '동기들', looks = {} }) {
    this.mates = mates; this.touch = touch; this.myLook = myLook; this.crew = crew; this.looks = looks; // crew: 안내·끝 글에 부르는 말, looks: 동기(CAST)가 아닌 사람의 겉모습
    this.order = ['me', ...mates]; this.made = Object.fromEntries(this.order.map((k) => [k, 0])); this.shots = Object.fromEntries(this.order.map((k) => [k, []]));
    this.round = 0; this.turn = 0; this.state = 'intro'; this.ball = null; this.msg = null; this.wait = 0; this.t = 0; this.net = 0; this.done = false; this.result = null;
    this.zone = [0.61, 0.73]; this.ok = [0.55, 0.79];
    this.fl = aimer({ lim: 0.6 }); // 내 차례: 공을 위로 밀었다 놓기 (flick.js). 키보드는 ← → 기울기, ↑ ↓ 힘
    this.moreKeys = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
  }
  tapToGo() { return this.state === 'intro' || this.state === 'end'; }
  mine() { return this.state === 'aim' && this.who() === 'me'; }
  key(k, down) {
    if (!down) return;
    if (this.mine() && k !== 'hit') { this.fl.key(k); return; }
    if (k !== 'hit') return;
    if (this.state === 'intro') { this.state = 'aim'; return; }
    if (this.state === 'end') { this.done = true; this.finish?.(); return; } // 화면 갱신을 기다리지 않고 바로 닫는다
    if (this.mine()) this.shoot(this.fl.power, this.fl.aim);
  }
  // 캔버스 끌기 (play 가 넘겨준다): 위로 밀었다 놓으면 던진다
  pointer(type, x, y, id, primary) {
    if (!this.mine()) { this.fl.drag = null; return; }
    if (type === 'down') this.fl.down(x, y, id, primary);
    else if (type === 'move') this.fl.move(x, y, id);
    else if (type === 'up') { if (this.fl.up(id)) this.shoot(this.fl.power, this.fl.aim); }
    else this.fl.drag = null;
  }
  who() { return this.order[this.turn]; }
  say(text, col = '#fff') { this.msg = { text, col, t: 1.2 }; }
  // 힘 p 로 던진다: 초록 칸 가운데면 깨끗이, 가장자리면 림 맞고 들어감, 노란 칸이면 림 맞고 튕김, 밖이면 에어볼 / 백보드
  // tilt: 내가 끌어 던진 기울기 (라디안). 좌우로 빗나간 만큼 힘이 어긋난 것처럼 나빠지고, 많이 기울면 옆으로 에어볼. 동기 공은 좌우가 무작위
  shoot(p, tilt = null) {
    const [z0, z1] = this.zone, mid = (z0 + z1) / 2, d = p - mid, half = (z1 - z0) / 2;
    const sx = (tilt || 0) * 1.2, wide = Math.abs(sx) >= 0.3, off = Math.hypot(d / half, sx / 0.18); // sx: 림 자리에서 좌우로 빗나간 m
    const kind = off <= 0.55 ? 'swish' : off <= 1 ? 'rimin' : (p >= this.ok[0] && p <= this.ok[1] && !wide) ? 'rimout' : d < 0 || wide ? 'short' : 'long';
    const lim = { swish: 0.05, rimin: 0.1, rimout: 0.15 }[kind] ?? 1;
    const side = tilt == null ? (Math.random() - 0.5) * (kind === 'swish' ? 0.04 : 0.16) : clamp(sx, -lim, lim);
    const ty = kind === 'short' ? RIM_Y - 0.9 - Math.random() * 0.4 : kind === 'long' ? BOARD_Y - 0.02 : kind === 'rimout' ? RIM_Y + (d < 0 ? -RIM_R : RIM_R) * 0.95 : kind === 'rimin' ? RIM_Y + (d < 0 ? -0.12 : 0.12) : RIM_Y;
    const th = kind === 'short' ? 0 : kind === 'long' ? RIM_H + 0.45 : RIM_H + (kind === 'swish' ? 0 : 0.02);
    const T = 1.05, fx = REL.x, fy = REL.y, fh = REL.h;
    const segs = [{ x: fx, y: fy, h: fh, vx: (side - fx) / T, vy: (ty - fy) / T, vh: (th - fh + 0.5 * GRAV * T * T) / T, T }];
    const at = (S, t) => ({ x: S.x + S.vx * t, y: S.y + S.vy * t, h: S.h + S.vh * t - 0.5 * GRAV * t * t, vh: S.vh - GRAV * t });
    const e = at(segs[0], T);
    if (kind === 'swish') segs.push({ x: e.x, y: e.y, h: e.h, vx: 0, vy: 0.05, vh: -2.2, T: 0.55, through: true });
    else if (kind === 'rimin') { segs.push({ x: e.x, y: e.y, h: e.h, vx: -e.x * 2, vy: (RIM_Y - e.y) / 0.42, vh: 1.6, T: 0.42 }); const f = at(segs[1], 0.42); segs.push({ x: f.x, y: f.y, h: f.h, vx: 0, vy: 0.02, vh: f.vh, T: 0.5, through: true }); }
    else if (kind === 'rimout') segs.push({ x: e.x, y: e.y, h: e.h, vx: (Math.random() < 0.5 ? -1 : 1) * 1.2, vy: d < 0 ? -2.0 : 1.2, vh: 2.6, T: 0.9 });
    else if (kind === 'long') segs.push({ x: e.x, y: e.y, h: e.h, vx: side * 2, vy: -2.6, vh: 0.4, T: 0.9 });
    else segs.push({ x: e.x, y: e.y, h: e.h, vx: 0, vy: 0.8, vh: 1.4, T: 0.5 });
    this.ball = { segs, i: 0, t: 0, kind };
    this.state = 'fly';
  }
  npcShot() { // 동기: 열에 여섯쯤 들어간다
    const r = Math.random(), [z0, z1] = this.zone, mid = (z0 + z1) / 2;
    const p = r < 0.6 ? mid + (Math.random() - 0.5) * (z1 - z0) * 0.9 : r < 0.85 ? (Math.random() < 0.5 ? this.ok[0] + 0.02 : this.ok[1] - 0.02) : Math.random() < 0.5 ? 0.3 : 0.95;
    this.shoot(p);
  }
  settle() {
    const k = this.who(), in_ = this.ball.kind === 'swish' || this.ball.kind === 'rimin';
    if (in_) this.made[k]++;
    this.shots[k].push(in_);
    const nm = k === 'me' ? '' : `${short(k)} `;
    this.say(in_ ? `${nm}${this.ball.kind === 'swish' ? '클린 슛!' : '림 맞고 쏙!'}` : `${nm}${this.ball.kind === 'rimout' ? '림 맞고 튕김' : this.ball.kind === 'short' ? '에어볼…' : '백보드 맞고 빗나감'}`, in_ ? '#7ee08a' : '#ff9a8a');
    this.ball = null; this.state = 'next'; this.wait = k === 'me' ? 1.1 : 0.8;
  }
  step(dt) {
    this.t += dt;
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
    this.net = Math.max(0, this.net - dt * 2.2);
    if (this.state === 'aim') {
      if (this.who() !== 'me') { this.wait -= dt; if (this.wait <= 0) this.npcShot(); }
    } else if (this.state === 'fly') {
      const B = this.ball, S = B.segs[B.i];
      B.t += dt * (this.who() === 'me' ? 1 : 1.35);
      if (S.through && B.t > 0.05) this.net = 1;
      if (B.t >= S.T) { B.t -= S.T; B.i++; if (B.i >= B.segs.length) this.settle(); }
    } else if (this.state === 'next') {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.turn++;
      if (this.turn >= this.order.length) { this.turn = 0; this.round++; }
      if (this.round >= 5) {
        const best = Math.max(...Object.values(this.made));
        this.result = { made: this.made.me, best: this.made.me === best && Object.values(this.made).filter((v) => v === best).length === 1, table: { ...this.made } };
        this.state = 'end'; return;
      }
      this.state = 'aim'; this.wait = 0.5;
    }
  }
  view(W, H) {
    const camY = -2.6, camH = 1.85, dz = RIM_Y - camY, F = Math.min(1.25 * H, 1.7 * W);
    const yh = H * 0.42 + (RIM_H - camH) * F / dz; // 림이 화면 높이 42% 자리 (던진 공 꼭대기가 화면 안)
    return { camY, camH, F, cx: W / 2, yh };
  }
  ballPos() {
    const B = this.ball; if (!B) return null;
    const S = B.segs[Math.min(B.i, B.segs.length - 1)], t = Math.min(B.t, S.T);
    return { x: S.x + S.vx * t, y: S.y + S.vy * t, h: Math.max(BALL_R, S.h + S.vh * t - 0.5 * GRAV * t * t) };
  }
  draw(c, W, H) {
    const V = this.view(W, H), who = this.who();
    c.clearRect(0, 0, W, H);
    sky(c, W, H, V.yh);
    treeLine(c, W, V.yh, Math.min(W, H) / 700, '#4c7a50', '#36603c');
    c.fillStyle = '#9ea3a8'; c.fillRect(0, V.yh, W, H - V.yh);
    groundQuad(c, V, -9, -6, 9, BASE_Y + 1.5, '#2d4f9c'); // 파란 코트 (운동장 옆 서쪽 코트 색)
    groundQuad(c, V, -2.45, 0, 2.45, BASE_Y, '#4a62a8'); // 페인트 존
    for (const x of [-2.45, 2.45]) groundLine(c, V, x, 0, x, BASE_Y);
    groundLine(c, V, -2.45, 0, 2.45, 0, 0.06); groundLine(c, V, -9, BASE_Y, 9, BASE_Y, 0.06);
    { c.strokeStyle = '#f4f6f2'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI, p = project(V, Math.cos(a) * 1.8, Math.sin(a) * -1.8); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } c.stroke(); }
    // 골대: 기둥, 팔, 백보드, 림, 그물
    const pole = project(V, 0, BASE_Y + 1.0), poleT = project(V, 0, BASE_Y + 1.0, 3.35);
    c.strokeStyle = '#5d6670'; c.lineWidth = Math.max(4, 0.16 * pole.s); c.beginPath(); c.moveTo(pole.x, pole.y); c.lineTo(poleT.x, poleT.y); c.stroke();
    const bl = project(V, -0.9, BOARD_Y, RIM_H + 0.95), br = project(V, 0.9, BOARD_Y, RIM_H - 0.15);
    c.fillStyle = 'rgba(250,252,255,.92)'; c.fillRect(bl.x, bl.y, br.x - bl.x, br.y - bl.y);
    c.strokeStyle = '#d2463a'; c.lineWidth = Math.max(2, 0.05 * bl.s); c.strokeRect(bl.x, bl.y, br.x - bl.x, br.y - bl.y);
    const il = project(V, -0.3, BOARD_Y, RIM_H + 0.45), ir = project(V, 0.3, BOARD_Y, RIM_H); c.strokeRect(il.x, il.y, ir.x - il.x, ir.y - il.y);
    const ball = this.ballPos(), behind = ball && ball.y > RIM_Y && ball.h > RIM_H - 0.3;
    const rc = project(V, 0, RIM_Y, RIM_H), rx = RIM_R * rc.s, ry = rx * 0.28;
    if (behind) this.drawBall(c, V, ball);
    // 그물 (공이 지나가면 흔들린다)
    { const sway = Math.sin(this.t * 30) * this.net * 0.05 * rc.s, bot = project(V, 0, RIM_Y, RIM_H - 0.42);
      c.strokeStyle = 'rgba(245,245,245,.9)'; c.lineWidth = 1.4; c.beginPath();
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10), x0 = rc.x + Math.cos(a) * rx, y0 = rc.y + Math.sin(a) * ry, x1 = bot.x + Math.cos(a) * rx * 0.55 + sway, y1 = bot.y + Math.sin(a) * ry * 0.55; c.moveTo(x0, y0); c.lineTo(x1, y1); }
      c.stroke(); }
    c.strokeStyle = '#f06a1d'; c.lineWidth = Math.max(3, 0.03 * rc.s); c.beginPath(); c.ellipse(rc.x, rc.y, rx, ry, 0, 0, Math.PI * 2); c.stroke();
    // 차례를 기다리는 둘은 골대 밑 양옆 (리바운드 자리), 던지는 사람은 자유투 라인에서 뒷모습
    const lookOf = (k) => (k === 'me' ? this.myLook : this.looks[k] || CAST[k]?.look);
    this.order.filter((k) => k !== who).forEach((k, i) => person(c, project(V, (i ? 1 : -1) * (W > H ? 2.1 : 1.25), 4.1), lookOf(k), { hold: null, arm: 0.2 })); // 세로 화면은 안쪽으로
    if (ball && !behind) this.drawBall(c, V, ball);
    person(c, project(V, 0, -0.3), lookOf(who), { back: true, pose: this.state === 'fly' || this.state === 'next' ? 'follow' : 'shoot' });
    if (this.state === 'aim' || this.state === 'intro') this.drawBall(c, V, REL);
    // 점수판
    const row = this.order.map((k) => `${k === 'me' ? '나' : short(k)} ${this.made[k]}`).join(' · ');
    scoreBoard(c, W, row, this.state === 'end' ? '' : `${Math.min(5, this.round + 1)}/5 바퀴 · ${who === 'me' ? '내 차례' : `${short(who)} 차례`}`, W > 700); // 넓은 화면은 왼쪽 위 (공이 지나는 가운데를 비운다)
    // 내 차례: 공에서 화살표 (길이 = 힘, 기울기 = 좌우). 끄는 손가락과 같은 길이·방향
    if (this.mine()) {
      const f = this.fl, b = project(V, REL.x, REL.y, REL.h), L = Math.max(120, Math.min(W, H) * 0.4) * f.power;
      const tx = b.x + Math.sin(f.aim) * L, ty = b.y - Math.cos(f.aim) * L, a = -Math.PI / 2 + f.aim;
      c.save(); c.strokeStyle = c.fillStyle = f.drag ? '#ffd34d' : 'rgba(255,211,77,.8)'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(tx, ty); c.stroke();
      c.beginPath(); c.moveTo(tx + Math.cos(a) * 12, ty + Math.sin(a) * 12); c.lineTo(tx + Math.cos(a + 2.4) * 14, ty + Math.sin(a + 2.4) * 14); c.lineTo(tx + Math.cos(a - 2.4) * 14, ty + Math.sin(a - 2.4) * 14); c.closePath(); c.fill();
      if (!f.drag) {
        const t = this.touch ? '공을 위로 밀었다 놓으세요' : '위로 끌었다 놓기 · ← → ↑ ↓ 후 Space';
        c.font = `700 ${Math.round(Math.min(18, W / 22))}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.6)';
        c.strokeText(t, W / 2, H - 40); c.fillStyle = '#fff'; c.fillText(t, W / 2, H - 40);
      }
      c.restore();
    }
    if (this.msg) bigText(c, W, H, this.msg.text, this.msg.col, this.msg.t / 0.4);
    const go = this.touch ? '화면을 누르면 시작' : 'Space 를 누르면 시작';
    if (this.state === 'intro') panel(c, W, H, [`🏀 ${this.crew}과 자유투 내기`, this.touch ? '공을 위로 밀었다 놓으면 던져요' : '공을 위로 끌었다 놓으면 던져요', '민 길이가 힘, 기울기가 좌우예요',
      ...(this.touch ? [] : ['키보드: ← → 기울기 · ↑ ↓ 힘 · Space 던지기']), `${this.mates.map(short).join(', ')}와 다섯 번씩, 많이 넣은 사람이 이겨요`], go);
    if (this.state === 'end') { const r = this.result; panel(c, W, H, [r.best ? `🏆 자유투 왕! ${r.made}/5` : `🏀 ${r.made}/5 넣었다`, row, r.best ? `${this.crew}: "오… 농구 좀 했네?"` : `${this.crew}: "다음 판 또 하자!"`], this.touch ? '화면을 누르면 나가기' : 'Space 를 누르면 나가기'); }
  }
  drawBall(c, V, b) {
    const p = project(V, b.x, b.y, b.h), r = Math.max(5, BALL_R * p.s);
    const g = c.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.2, p.x, p.y, r);
    g.addColorStop(0, '#f39a4a'); g.addColorStop(1, '#c2561c');
    c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(40,20,10,.7)'; c.lineWidth = Math.max(1, r * 0.08); c.beginPath(); c.moveTo(p.x - r, p.y); c.lineTo(p.x + r, p.y); c.moveTo(p.x, p.y - r); c.lineTo(p.x, p.y + r); c.stroke();
  }
}

// ================================================================ 게임 안에서 부르기
async function stage(g, make, title, hint, pad) {
  const D = g.cine;
  document.exitPointerLock?.();
  D.begin({ bars: false });
  await D.fade(true, { ms: 500 });
  const touch = !!g.input?.isTouch;
  const game = make(touch), sc = openScreen(title, touch ? '' : hint, pad, touch);
  const res = await play(game, sc);
  D.end();
  await D.fade(false, { ms: 600 });
  return res;
}

// mate·mates: 같이 할 사람 (기본은 친한 동기). 동아리 활동은 이름 없는 '선배'·'동기' (story_club.js)
export async function runTennis(g, P, mate = courtMates(g.s, 1)[0]) {
  const res = await stage(g, (touch) => new Tennis({ mate, myLook: g.s.look, touch }), '🎾 실외 테니스장', '← → 이동 · Space 치기 · Esc 그만',
    '<button data-k="left">◀</button><button data-k="hit" class="big">🎾 치기</button><button data-k="right">▶</button>');
  if (!res) return null;
  return { ...res, mate };
}

export async function runFreeThrow(g, P, mates = courtMates(g.s, 2), crew, looks) {
  const res = await stage(g, (touch) => new FreeThrow({ mates, myLook: g.s.look, touch, crew, looks }), '🏀 농구장 자유투', '위로 끌어 던지기 · ← → ↑ ↓ 조절 · Space 던지기 · Esc 그만', ''); // 휴대폰은 화면을 밀어 던진다 (단추 없음)
  if (!res) return null;
  return { ...res, mates };
}
