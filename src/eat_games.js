// 불판 여러 점 굽기 (docs/game_proposals_1209.md A1 · §6 공용 부품, 사용자 2026-12-10 "다 괜찮은 듯 적용해줘")
//  - grill(el, opts): 고기가 1.5초 간격으로 올라가 점마다 다른 빠르기로 익는다. 아랫면이 노릇할 때 눌러 뒤집고,
//    두 면이 다 노릇하면 한 번 더 눌러 접시로. 19 삼겹살·종강총회(meetup.js), MT 목살(story_mt.js)
// 지킬 것 (제안서 §2): 시간 제한 없음 · 마우스·터치는 pointer 이벤트 하나 · 놀이 칸 touch-action: none · 단추 44px 이상 · 키보드 대체 ·
//   Esc·✕ 로 언제든 그만 · 실패해도 대사만 달라짐 · 새 그림·소리 파일 없이 DOM·CSS 만 (모양은 style.css '불판 여러 점 굽기').
//   시험 창에서 볼 수 있게 놀이 상태를 window.__mg 에 둔다 (court_games.js 와 같은 쓰임)

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const hook = (o) => { window.__mg = o; return () => { if (window.__mg === o) window.__mg = null; }; };
const frameDt = (now, last) => Math.max(0, Math.min(0.1, (now - last) / 1000)); // 멈췄다 돌아와도 한 번에 0.1초까지만

// ------------------------------------------------------------------ 불판 여러 점 굽기 (A1)
// 아랫면 익은 정도 d 의 색: 0 생고기 → 0.5 노릇 → 0.8 진한 갈색 → 1 탐. 0.5~0.8 이 노릇
const LO = 0.5, HI = 0.8;
const MEAT = [[0, 233, 163, 160], [0.3, 226, 168, 138], [0.5, 215, 154, 85], [0.65, 192, 124, 58], [0.8, 142, 84, 38], [0.95, 60, 42, 30], [1.2, 36, 25, 18]];
function meatColor(d) {
  let i = 1;
  while (i < MEAT.length - 1 && d > MEAT[i][0]) i++;
  const A = MEAT[i - 1], B = MEAT[i], k = Math.max(0, Math.min(1, (d - A[0]) / (B[0] - A[0])));
  let s = '#';
  for (let j = 1; j < 4; j++) s += Math.round(A[j] + (B[j] - A[j]) * k).toString(16).padStart(2, '0');
  return s;
}
// el: 그릴 상자. panel = 이야기 장면의 #mt-game (제목·✕ 를 그리고 Esc 를 받고, 끝나면 숨긴다). 가게 화면 안에서는 가게 화면이 ✕·Esc 를 맡는다.
// onColor(i, 색): 3D 고기에 같은 색을 칠한다. 돌려주는 값 { n, good(두 면 다 노릇), burnt, plated, quit }
export function grill(el, { n = 4, title = '고기 굽기', touch = false, panel = false, onColor = null } = {}) {
  const T = 6.5, GAP = 1.5; // 빠르기 1 이면 생고기 → 탐 6.5초. 1.5초마다 한 점씩 올린다
  const POS = n <= 3 ? [[19, 50], [50, 50], [81, 50]] : [[29, 29], [71, 29], [29, 71], [71, 71]];
  const P = Array.from({ length: Math.min(n, 4) }, (_, i) => ({ i, st: 'wait', at: 0.3 + i * GAP, k: rnd(0.8, 1.25), d: [0, 0], side: 0, col: '', up: '' }));
  n = P.length;
  el.innerHTML = `<div class="grill-box">${panel ? `<div class="grill-head"><b>${esc(title)}</b><button type="button" class="grill-x" title="그만하기">✕</button></div>` : ''}
    <div class="grill"><div class="grill-pan${n <= 3 ? ' n3' : ''}">${P.map((p) => `<button type="button" class="gp" data-i="${p.i}" style="left:${POS[p.i][0]}%;top:${POS[p.i][1]}%"><i class="gp-up"></i>${touch ? '' : `<kbd>${p.i + 1}</kbd>`}<em>접시로</em></button>`).join('')}</div>
      <div class="grill-plate"><div class="gpl"></div><span>접시 0/${n}</span></div></div>
    <small class="grill-hint">${touch ? '고기를 눌러 뒤집어요' : `고기를 누르거나 1~${n} 키로 뒤집어요`}. 아랫면이 노릇할 때 뒤집고, 두 면이 다 노릇하면 한 번 더 눌러 접시로</small></div>`;
  el.classList.remove('hidden');
  const pan = el.querySelector('.grill-pan'), plate = el.querySelector('.gpl'), cnt = el.querySelector('.grill-plate span');
  P.forEach((p) => { p.el = pan.children[p.i]; });
  return new Promise((done) => {
    const res = { n, good: 0, burnt: 0, plated: 0, quit: false };
    let t = 0, last = performance.now(), raf = 0, over = false;
    // 아랫면 색 = 고기 색 (3D 고기도 같은 색), 왼쪽 위 점 = 윗면 색. 노릇하면 노란 테, 타면 연기, 두 면 다 익으면 '접시로'
    const paint = (p) => {
      const c = meatColor(Math.round(p.d[p.side] * 64) / 64), up = meatColor(Math.round(p.d[1 - p.side] * 64) / 64);
      if (c !== p.col) { p.col = c; p.el.style.backgroundColor = c; onColor?.(p.i, c); }
      if (up !== p.up) { p.up = up; p.el.firstChild.style.background = up; }
      const d = p.d[p.side], ready = p.d[0] >= LO && p.d[1] >= LO;
      p.el.classList.toggle('ready', ready);
      p.el.classList.toggle('ok', !ready && d >= LO && d <= HI);
      p.el.classList.toggle('burn', d > HI);
    };
    const tap = (i) => {
      const p = P[i];
      if (over || !p || p.st !== 'on') return;
      if (p.d[0] >= LO && p.d[1] >= LO) { // 두 면 다 익었다 → 접시로
        const worst = Math.max(p.d[0], p.d[1]), ok = worst <= HI;
        p.st = 'plate'; res.plated++;
        if (ok) res.good++; else res.burnt++;
        p.el.classList.add('gone');
        plate.insertAdjacentHTML('beforeend', `<i class="${ok ? '' : 'burn'}" style="background:${meatColor(worst)}"></i>`);
        cnt.textContent = `접시 ${res.plated}/${n}`;
        onColor?.(p.i, meatColor(worst));
        if (res.plated >= n) setTimeout(() => finish(false), 500);
        return;
      }
      p.side = 1 - p.side; // 뒤집기: 위로 올라간 면은 더 익지 않는다
      p.el.classList.remove('flip'); void p.el.offsetWidth; p.el.classList.add('flip');
      paint(p);
    };
    const key = (e) => {
      if (panel && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(true); return; }
      if (/^[1-9]$/.test(e.key) && +e.key <= n) { e.preventDefault(); if (panel) e.stopImmediatePropagation(); if (!e.repeat) tap(+e.key - 1); }
      else if (panel && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); } // 굽는 동안 대사 넘기기 키가 쌓이지 않게
    };
    const unhook = hook({ name: 'grill', P, LO, HI, res, tap, get t() { return t; } });
    const finish = (quit) => {
      if (over) return;
      over = true; res.quit = quit;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', key, true);
      unhook();
      if (panel) el.classList.add('hidden');
      done(res);
    };
    const step = (now) => {
      if (over) return;
      if (!el.isConnected) { finish(true); return; } // 가게 화면을 나갔다
      const dt = frameDt(now, last);
      last = now; t += dt;
      for (const p of P) {
        if (p.st === 'wait' && t >= p.at) { p.st = 'on'; p.el.classList.add('on'); }
        if (p.st !== 'on') continue;
        p.d[p.side] = Math.min(1.2, p.d[p.side] + (dt * p.k) / T);
        paint(p);
      }
      raf = requestAnimationFrame(step);
    };
    pan.addEventListener('pointerdown', (e) => { const b = e.target.closest('.gp'); if (!b) return; e.preventDefault(); tap(+b.dataset.i); });
    el.querySelector('.grill-x')?.addEventListener('click', () => finish(true));
    addEventListener('keydown', key, true);
    raf = requestAnimationFrame(step);
  });
}
