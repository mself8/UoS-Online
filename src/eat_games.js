// 불판·가게 작은 놀이 (docs/game_proposals_1209.md A1 · C1~C6 · §6 공용 부품, 사용자 2026-12-10 "다 괜찮은 듯 적용해줘")
//  - grill(el, opts): 불판 여러 점 굽기. 고기가 1.5초 간격으로 올라가 점마다 다른 빠르기로 익는다. 아랫면이 노릇할 때 눌러 뒤집고,
//    두 면이 다 노릇하면 한 번 더 눌러 접시로. 19 삼겹살·종강총회(meetup.js), MT 목살(story_mt.js), 동네 고깃집(playDiner)
//  - playDiner(S, f, x): 맛집 '먹기 3번' 자리의 가게 놀이 상자 (facility.js runDiner). 메뉴 이름과 가게 종류(f.type·f.kind)로 고른다.
//    술집 = 맥주 따르기(C4), 카페 = 자리 잡기 + 진동벨(C5), 국물·면 = 양념 간 맞추기(C1), 비비기·말기(C2), 돈가스·피자 = 끌어 썰기(C3),
//    고깃집 = 불판, 나머지 = 먹기 한 번 + 한 줄(C6)
//  - seatBell(S, opts): 카페 자리 잡기 + 진동벨 번호 (runDiner 카페, 교내 카페 runCafe)
// 지킬 것 (제안서 §2): 시간 제한 없음 · 마우스·터치는 pointer 이벤트 하나 · 놀이 칸 touch-action: none · 단추 44px 이상 · 키보드 대체 ·
//   Esc·✕ 로 언제든 그만 · 실패해도 대사·경험치만 달라짐 · 새 그림·소리 파일 없이 DOM·CSS 만 (모양은 style.css '가게·불판 작은 놀이').
//   가게 화면(S, facility.js openScene) 안 놀이는 S.show 셋째 인자로 키를 받고, ✕·Esc 는 가게 화면이 맡는다.
//   시험 창에서 볼 수 있게 놀이 상태를 window.__mg 에 둔다 (court_games.js 와 같은 쓰임)
import { wait } from './cine.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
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

// ------------------------------------------------------------------ 가게 놀이 상자 (C, facility.js runDiner 의 '먹기 3번' 자리)
// 메뉴 이름을 먼저 본다 (돈가스집의 냉모밀, 고깃집의 라면처럼 가게 종류와 다른 메뉴). 그다음 가게 종류 (제안서 5-2 묶음). 둘 다 아니면 먹기 한 번
const BY_DISH = [[/와인|파스타|뇨끼|에이드|쫄면/, 'mix'], [/피자|카츠|까스|가스/, 'cut'], [/국수|라면|모밀|소바|우동|짬뽕|찌개/, 'soup']];
const BY_KIND = [[/고기|정육|양갈비|곱창|주꾸미/, 'grill'], [/국밥|국수|우동|순대|찌개|마라/, 'soup'], [/한식|백반|중식|파스타|제육|카레|도시락|떡볶이/, 'mix'], [/돈가스|돈카츠|피자/, 'cut']];
// x: 고른 메뉴 { name, price, icon }. 돌려주는 값 { line(대사 한 줄), xp(놀이 잘하면 10, 했으면 5, 먹기 한 번은 0), tag(잘했을 때 알림 말) }. 가게 화면을 나가면 null
export async function playDiner(S, f, x, { touch = false } = {}) {
  const kind = f.type === 'cafe' ? 'bell' : f.type === 'bar' ? (/와인/.test(f.name + x.name) ? 'mix' : 'pour') // 와인집은 잔 돌리기 (파스타면 포크로 말기)
    : (BY_DISH.find(([re]) => re.test(x.name)) || BY_KIND.find(([re]) => re.test(f.kind || '')) || [0, 'bite'])[1];
  const r = await GAMES[kind](S, f, x, touch);
  if (!r || S.over) return null;
  return { line: r.line, xp: kind === 'bite' ? 0 : r.good ? 10 : 5, tag: r.good ? r.tag : '' };
}

// 고깃집: 불판 네 점
async function grillShop(S, f, x, touch) {
  S.show('<div class="eat-grill"></div>');
  S.say('사장님', `${esc(x.name)} 올려 드릴게요. 노릇해지면 뒤집어 주세요!`);
  const r = await grill(S.$('.eat-grill'), { n: 4, touch });
  if (r.quit || S.over) return null;
  const good = r.good >= r.n - 1;
  return { good, line: good ? '노릇노릇. 굽는 솜씨가 좋다는 말을 들었다' : r.good ? '몇 점은 탔지만 맛있다' : '조금 탔다… 그래도 맛있다', tag: '고기 굽기 장인' };
}

// C4 맥주 따르기 (술집): 누르고 있는 동안 잔이 찬다. 잔을 기울이면 거품이 덜 생긴다. 선까지 채우고 거품이 3할쯤이면 황금 비율, 넘치면 '앗, 넘쳤다'. 그다음 짠
function pour(S, f, x, touch) {
  return new Promise((resolve) => {
    let beer = 0, foam = 0, tilt = false, on = false, spill = false, fin = false, raf = 0, last = performance.now();
    // 술집 31곳은 무엇을 시키든 맥주 한 잔을 따른다 (제안서 C4). 시킨 게 음식(공사판 닭백숙 등)이면 잔에는 '맥주 한 잔'이라 쓴다 (감사 2026-12-10)
    const beerMenu = /맥주|生맥|뿅맥|비어/.test(x.name);
    S.show(`<div class="pour"><div class="pour-tap"></div><i class="pour-stream"></i><div class="pour-glass"><i class="beer"></i><i class="foam"></i><b></b></div>
        <p class="pour-side"><span>${esc(beerMenu ? x.icon : '🍺')}</span> ${esc(beerMenu ? x.name : '맥주 한 잔')}</p></div>
      <div class="fc-row"><button type="button" class="pour-hold">🍺 따르기${touch ? '' : ' (Space)'}</button><button type="button" class="pour-tilt" data-act="tilt">↘ 잔 기울이기${touch ? '' : ' (T)'}</button><button class="go" data-act="clink" disabled>🍻 짠!</button></div>`,
    { tilt: () => setTilt(!tilt), clink: () => end() },
    (e, down) => {
      if (e.key === ' ') { if (!down) hold(false); else if (!e.repeat) hold(true); return true; }
      if (e.code === 'KeyT') { if (down && !e.repeat) setTilt(!tilt); return true; }
      return false;
    });
    S.say('사장님', `${esc(x.name)} 나왔습니다~${beerMenu ? '' : ' 맥주는 직접 따라 드세요!'} <span class="fc-note">맥주는 <b>따르기</b>를 누르고 있으면 차요. 잔을 기울이면 거품이 덜 생겨요. 선까지 채우고 거품은 3할쯤!</span>`);
    const root = S.$('.pour'), glass = S.$('.pour-glass'), beerEl = glass.children[0], foamEl = glass.children[1], btn = S.$('.pour-hold'), tiltB = S.$('.pour-tilt'), go = S.$('[data-act="clink"]');
    const unhook = hook({ name: 'pour', get beer() { return beer; }, get foam() { return foam; }, get tilt() { return tilt; }, get spill() { return spill; }, hold: (v) => hold(v), setTilt: (v) => setTilt(v), end: () => end() });
    const hold = (v) => { if (fin || spill) v = false; if (on === v) return; on = v; root.classList.toggle('on', v); btn.classList.toggle('on', v); };
    const setTilt = (v) => { if (fin) return; tilt = v; glass.classList.toggle('tilt', v); tiltB.classList.toggle('on', v); };
    const draw = () => {
      beerEl.style.height = `${beer * 100}%`; foamEl.style.bottom = `${beer * 100}%`; foamEl.style.height = `${foam * 100}%`;
      go.disabled = !spill && beer + foam < 0.3;
    };
    const step = (now) => {
      if (fin) return;
      if (S.over) { fin = true; unhook(); resolve(null); return; }
      const dt = frameDt(now, last);
      last = now;
      if (on) {
        const v = dt * 0.2, fr = tilt ? 0.1 : 0.5; // 1초에 잔의 2할. 기울이면 거품 1할, 세우면 5할
        beer += v * (1 - fr); foam += v * fr;
        if (beer + foam >= 1) { foam = 1 - beer; spill = true; hold(false); root.classList.add('spill'); btn.disabled = true; S.say('', '앗, 넘쳤다! 이제 <b>짠!</b>'); }
        draw();
      }
      raf = requestAnimationFrame(step);
    };
    const end = async () => {
      if (fin) return;
      hold(false); fin = true; cancelAnimationFrame(raf); unhook();
      const tot = beer + foam, r = foam / Math.max(0.01, tot), good = !spill && tot >= 0.84 && r >= 0.18 && r <= 0.42;
      const line = spill ? '앗, 넘쳤다… 그래도 짠!' : tot < 0.84 ? '조금 덜 찼지만 짠!' : r > 0.42 ? '거품이 반이다 ㅋㅋ 그래도 짠!' : r < 0.18 ? '거품이 하나도 없네. 그래도 짠!' : '황금 비율! 짠!';
      btn.disabled = tiltB.disabled = go.disabled = true;
      glass.classList.add('clink');
      S.say('', line);
      await wait(700);
      resolve(S.over ? null : { good, line, tag: '맥주 황금 비율' });
    };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); hold(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, () => hold(false));
    btn.addEventListener('contextmenu', (e) => e.preventDefault()); // 폰에서 길게 누르면 뜨는 메뉴
    draw();
    raf = requestAnimationFrame(step);
  });
}

// C5 자리 잡기 + 진동벨 (카페): 자리표 12칸(사람·가방·빈자리, 콘센트 🔌). 가방 자리는 "자리 있어요~". 앉으면 바리스타가 번호를 부른다.
//   비슷한 번호(47 ↔ 74, 41)가 섞여 나오고, 내 번호일 때만 '받으러 가기'. 틀리면 "47번 아니세요?" 하고 다시 앉는다. 놓치면 다시 부른다.
//   hot: 따뜻한 음료면 true, 아이스면 false (놓쳤을 때 한 줄), 모르면 null. 돌려주는 값 { good(빈 콘센트 자리 + 한 번에 받기), plug(콘센트 자리, 카공이 쓴다), line, tag }
export function seatBell(S, { touch = false, hot = null } = {}) {
  return new Promise((resolve) => {
    const seats = shuffle([...Array(4).fill('person'), ...Array(3).fill('bag'), ...Array(5).fill('')]).map((who) => ({ who, plug: false }));
    pick(seats.filter((s) => !s.who)).plug = true; // 빈 콘센트 자리는 꼭 하나 있게
    for (const s of shuffle(seats.filter((q) => !q.plug)).slice(0, 3)) s.plug = true;
    const FACE = ['🧑‍💻', '👩‍💻', '🧑‍🎓', '👨‍💻'];
    let cur = 0, plug = false, wrong = 0, missed = 0, call = 0, mine = 0, fin = false;
    const st = { name: 'bell', seats, get mine() { return mine; }, get call() { return call; }, sit: (i) => sit(i), go: () => take() };
    const unhook = hook(st);
    const cell = (i) => S.$('.seat-grid')?.children[i];
    S.show(`<div class="seats"><div class="seat-bar">☕ 카운터</div><div class="seat-grid">${seats.map((s, i) => `<button type="button" class="seat${s.who ? ` ${s.who}` : ''}${!touch && !i ? ' cur' : ''}" data-act="seat" data-arg="${i}">
        <span>${s.who === 'person' ? FACE[i % FACE.length] : s.who === 'bag' ? '👜' : '🪑'}</span>${s.plug ? '<i>🔌</i>' : ''}</button>`).join('')}</div><div class="seat-win">창가</div></div>`,
    { seat: (i) => sit(+i) },
    (e, down) => {
      if (!down) return false;
      const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key];
      if (mv) { cell(cur)?.classList.remove('cur'); cur = (cur + mv + 12) % 12; cell(cur)?.classList.add('cur'); return true; }
      if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) sit(cur); return true; }
      return false;
    });
    S.say('', `어디에 앉을까요? 빈자리, 🔌 콘센트가 있으면 더 좋아요${touch ? '' : ' (방향키로 고르고 Enter)'}`);
    const sit = (i) => {
      const s = seats[i];
      if (fin || mine || !s) return;
      if (s.who === 'person') { S.say('', '이미 사람이 앉아 있어요'); return; }
      if (s.who === 'bag') { cell(i)?.classList.add('no'); S.say('옆자리 손님', '아, 여기 자리 있어요~'); return; }
      plug = s.plug;
      bell();
    };
    // 내 번호 ab (두 자리, 두 숫자가 다르다). 비슷한 번호: 자리 바꾼 ba, 앞자리 같은 수, 뒷자리 같은 수, ±1
    const bell = () => {
      const a = 1 + Math.floor(Math.random() * 9);
      let b = a;
      while (b === a) b = 1 + Math.floor(Math.random() * 9);
      mine = a * 10 + b;
      const swap = b * 10 + a, like = [...new Set([a * 10 + (b % 9) + 1, ((a % 9) + 1) * 10 + b, mine + 1, mine - 1])].filter((v) => v !== mine && v !== swap && v > 9 && v < 100);
      S.show(`<div class="bell"><div class="bell-board"><small>호출 번호</small><b>--</b></div><div class="bell-pad"><b>${mine}</b><span>진동벨</span></div><p>${plug ? '🔌 콘센트 자리에 앉았어요' : '🪑 자리에 앉았어요'}</p></div>
        <div class="fc-row"><button class="go" data-act="go">🔔 받으러 가기</button></div>`, { go: () => take() });
      S.say('', `내 진동벨은 <b>${mine}</b>번. 바리스타가 내 번호를 부르면 받으러 가요`);
      calls(shuffle([swap, ...shuffle(like).slice(0, 1 + Math.floor(Math.random() * 2))]), like);
    };
    const calls = async (first, like) => {
      const board = S.$('.bell-board');
      for (let round = 0; !fin && !S.over; round++) {
        for (const no of [...(round ? shuffle(like.slice()).slice(0, 1 + (round % 2)) : first), mine]) {
          await wait(round || no !== first[0] ? 700 : 1500);
          if (fin || S.over) return;
          call = no; board.lastChild.textContent = no; board.classList.add('on');
          S.say('바리스타', no === mine && round ? `${no}번 고객님~ ${no}번 고객님!` : `${no}번 고객님~`);
          await wait(2300);
          if (fin || S.over) return;
          call = 0; board.classList.remove('on');
        }
        missed++; // 내 번호를 그냥 지나쳤다 → 다시 부른다
      }
    };
    const take = () => {
      if (fin || !mine) return;
      if (call !== mine) {
        wrong++;
        const pad = S.$('.bell-pad');
        pad.classList.remove('no'); void pad.offsetWidth; pad.classList.add('no');
        S.say('바리스타', call ? `${mine}번 아니세요? 지금은 ${call}번 불렀어요~` : `${mine}번 고객님, 아직 만들고 있어요~`);
        return;
      }
      fin = true; unhook();
      const late = missed ? (hot === true ? '조금 식었다' : hot === false ? '얼음이 조금 녹았다' : '조금 늦게 받았다') : '';
      const line = [plug ? '콘센트 자리 득템!' : '', wrong ? '번호를 잘못 봐서 한 번 더 다녀왔다' : late || '번호 듣자마자 받았다'].filter(Boolean).join(' ');
      resolve({ good: plug && !wrong, plug, line, tag: '콘센트 자리 득템' });
    };
  });
}

// C1 양념 간 맞추기 (국물·면): 짠맛·매운맛 막대 둘. 양념을 넣을 때마다 오르는 양이 조금씩 다르다. '오늘 내 입맛' 칸에 둘 다 들면 딱 좋다
const SEASON = [[/마라/, '간장', '마라 소스'], [/우동|소바|모밀/, '쯔유', '시치미'], [/국밥|순대|해장국|갈비탕|도가니탕/, '새우젓', '다대기'], [/찌개|전골/, '소금', '고춧가루']]; // 그 밖(국수·칼국수·라면·짬뽕) 양념장·청양고추
const MOODS = [['오늘은 칼칼하게', [0.35, 0.55], [0.6, 0.8]], ['오늘은 슴슴하게', [0.25, 0.45], [0.2, 0.4]], ['오늘은 간간하게', [0.55, 0.75], [0.3, 0.5]], ['오늘은 얼큰하게', [0.5, 0.7], [0.5, 0.7]]];
function season(S, f, x, touch) {
  const [, A, B] = SEASON.find(([re]) => re.test(`${x.name} ${f.kind}`)) || [0, '양념장', '청양고추'];
  const [mood, ...Z] = pick(MOODS), v = [rnd(0.08, 0.18), rnd(0.03, 0.12)];
  return new Promise((resolve) => {
    let fin = false;
    S.show(`<div class="sz"><div class="sz-bowl"><i></i><span>${esc(x.icon)}</span></div><p class="sz-mood">오늘 내 입맛 · <b>${mood}</b></p>
        ${['짠맛', '매운맛'].map((n, j) => `<div class="sz-row"><span>${n}</span><div class="sz-bar"><i style="left:${Z[j][0] * 100}%;width:${(Z[j][1] - Z[j][0]) * 100}%"></i><b></b></div></div>`).join('')}</div>
      <div class="fc-row"><button data-act="add" data-arg="0">🧂 ${A}${touch ? '' : ' (1)'}</button><button data-act="add" data-arg="1">🌶️ ${B}${touch ? '' : ' (2)'}</button><button class="go" data-act="eat">🥄 먹기</button></div>`,
    { add: (j) => add(+j), eat: () => eat() },
    (e, down) => { if (down && (e.key === '1' || e.key === '2')) { if (!e.repeat) add(+e.key - 1); return true; } return false; });
    S.say('', `${esc(A)}·${esc(B)}로 간을 맞춰요. 두 막대가 다 노란 칸에 들면 딱 내 입맛. 넘치면 짜요`);
    const bars = [...S.$('.sz').querySelectorAll('.sz-bar b')], soup = S.$('.sz-bowl i');
    const unhook = hook({ name: 'season', v, Z, add: (j) => add(j), eat: () => eat() });
    const draw = () => {
      v.forEach((a, j) => { bars[j].style.width = `${a * 100}%`; });
      const k = 1 - v[0] * 0.25, p = v[1]; // 짤수록 진하고, 매울수록 빨갛다
      soup.style.background = `rgb(${Math.round((236 - 31 * p) * k)},${Math.round((214 - 144 * p) * k)},${Math.round((170 - 135 * p) * k)})`;
    };
    const add = (j) => { if (fin || S.over) return; v[j] = Math.min(1, v[j] + rnd(0.07, 0.15)); draw(); };
    const eat = () => {
      if (fin || S.over) return;
      fin = true; unhook();
      const over = v.map((a, j) => a > Z[j][1]), good = v.every((a, j) => a >= Z[j][0] && a <= Z[j][1]);
      const line = good ? '딱 내 입맛! 싹 비웠다' : over[0] && over[1] ? '짜고 맵다… 물 두 컵' : over[0] ? '짜다… 물 한 컵' : over[1] ? '맵다… 물 한 컵' : '조금 밍밍하지만 맛있다';
      resolve({ good, line, tag: '딱 내 입맛' });
    };
    draw();
  });
}

// C2 원 그려 비비기·말기: 그릇 안을 빙글빙글 끌면 섞인다 (색이 점점 하나로). 세 바퀴면 다. 1초에 두 바퀴 넘게 빨리 돌리면 튄다.
//   파스타는 포크로 말기, 와인은 잔 돌리기, 에이드는 빨대로 젓기 (같은 놀이, 이름·색만 다르다)
const MIX = [[/와인/, '잔 돌리기', ['#5e0b1c', '#7a1022', '#94203a'], '#7a1426', '향이 확 올라온다', '와인이 조금 튀었다…'],
  [/파스타|뇨끼/, '포크로 말기', ['#f1e0b0', '#e3bd72', '#c2412f', '#f6ead0'], '#e0b06a', '돌돌 잘 말았다', '소스가 옷에 튀었다…'],
  [/에이드/, '빨대로 젓기', ['#fff3a8', '#ffd84d', '#b7e36a'], '#f2e27a', '시원하게 잘 저었다', '음료가 조금 튀었다…']];
const MIX0 = [0, '비비기', ['#c8302c', '#f2c14e', '#4f8f3a', '#f4efe6', '#8a5a2a'], '#c0502e', '골고루 잘 비볐다', '옷에 양념이 튀었다…'];
function mix(S, f, x, touch) {
  const [, verb, cols, all, okLine, badLine] = MIX.find(([re]) => re.test(x.name)) || MIX0;
  const glass = verb === '잔 돌리기', TURN = Math.PI * 2, NEED = 3 * TURN, FAST = 2.2 * TURN;
  return new Promise((resolve) => {
    let acc = 0, rot = 0, w = 0, splash = 0, lastSplash = -9, keyDir = 0, fin = false, prev = null, raf = 0, last = performance.now();
    const grad = `conic-gradient(${cols.map((c, i) => `${c} ${(i / cols.length) * 100}% ${((i + 1) / cols.length) * 100}%`).join(', ')})`;
    S.show(`<div class="mix"><div class="mix-bowl${glass ? ' glass' : ''}"><i class="mix-in" style="background:${grad}"></i><i class="mix-all" style="background:${all}"></i><span>${glass ? '' : esc(x.icon)}</span></div>
      <div class="mix-bar"><i></i></div></div>`, {},
    (e, down) => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!d) return false;
      if (down) keyDir = d; else if (keyDir === d) keyDir = 0;
      return true;
    });
    const where = glass ? '잔' : '그릇';
    S.say('', `${verb}! ${touch ? '손가락으로' : '마우스로'} ${where} 안을 빙글빙글 세 바퀴${touch ? '' : ' (← → 누르고 있어도 돼요)'}. 너무 빠르면 튀어요`);
    const bowl = S.$('.mix-bowl'), inEl = S.$('.mix-in'), allEl = S.$('.mix-all'), bar = S.$('.mix-bar i');
    const unhook = hook({ name: 'mix', get done() { return acc / NEED; }, get splash() { return splash; }, turn: (da, dt) => turn(da, dt) });
    const draw = () => { const k = Math.min(1, acc / NEED); inEl.style.transform = `rotate(${rot}rad)`; allEl.style.opacity = (k * 0.92).toFixed(3); bar.style.width = `${k * 100}%`; };
    const splat = () => {
      for (let i = 0; i < 6; i++) {
        const d = document.createElement('i');
        d.className = 'mix-drop'; d.style.cssText = `--a:${i * 60 + rnd(0, 40)}deg;background:${cols[i % cols.length]}`;
        bowl.appendChild(d); setTimeout(() => d.remove(), 650);
      }
    };
    const turn = (da, dt) => {
      if (fin || S.over) return;
      acc += Math.abs(da); rot += da;
      w = w * 0.7 + 0.3 * (Math.abs(da) / Math.max(dt, 0.008)); // 돌리는 빠르기 (rad/초)
      const now = performance.now() / 1000;
      if (w > FAST && now - lastSplash > 0.9) { lastSplash = now; splash++; splat(); S.say('', '앗, 튄다! 천천히 돌려요'); }
      draw();
      if (acc >= NEED) finish();
    };
    const finish = async () => {
      fin = true; cancelAnimationFrame(raf); unhook();
      const line = splash ? badLine : okLine;
      S.say('', `다 됐다! ${line}`);
      await wait(600);
      resolve(S.over ? null : { good: !splash, line, tag: okLine });
    };
    const ang = (e) => { const r = bowl.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); return Math.hypot(dx, dy) < r.width * 0.08 ? null : Math.atan2(dy, dx); };
    bowl.addEventListener('pointerdown', (e) => { e.preventDefault(); bowl.setPointerCapture?.(e.pointerId); prev = { a: ang(e), t: e.timeStamp }; });
    bowl.addEventListener('pointermove', (e) => {
      if (!prev) return;
      const a = ang(e);
      if (a != null && prev.a != null) { let da = a - prev.a; da -= TURN * Math.round(da / TURN); turn(da, (e.timeStamp - prev.t) / 1000); }
      prev = { a, t: e.timeStamp };
    });
    for (const ev of ['pointerup', 'pointercancel']) bowl.addEventListener(ev, () => { prev = null; });
    const step = (now) => {
      if (fin || S.over) { unhook(); return; }
      const dt = frameDt(now, last);
      last = now;
      if (keyDir && dt) turn(keyDir * TURN * dt, dt); // 키로는 1초에 한 바퀴 (알맞은 빠르기)
      raf = requestAnimationFrame(step);
    };
    draw();
    raf = requestAnimationFrame(step);
  });
}

// C3 끌어 썰기: 돈가스는 위에서 아래로 다섯 번 (조각 너비가 고를수록 좋다), 피자는 가운데를 지나게 네 번 끌어 여덟 조각. 고르면 '칼질 장인'
function cut(S, f, x, touch) {
  const pizza = /피자/.test(`${x.name} ${f.kind}`), NEED = pizza ? 4 : 5;
  return new Promise((resolve) => {
    const cuts = [];
    let gd = pizza ? 0 : 0.5, drag = null, fin = false;
    S.show(`<div class="cut"><div class="cut-board"><div class="cut-food ${pizza ? 'pizza' : 'katsu'}"><span class="cut-lines"></span>${touch ? '' : '<i class="cut-guide"></i>'}<i class="cut-trail"></i></div></div><p class="cut-n">0 / ${NEED}</p></div>`, {},
    (e, down) => {
      if (!down) return false;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const d = e.key === 'ArrowLeft' ? -1 : 1;
        gd = pizza ? (gd + d * (Math.PI / 60) + Math.PI) % Math.PI : Math.min(0.97, Math.max(0.03, gd + d * 0.02));
        guide(); return true;
      }
      if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) add(gd); return true; }
      return false;
    });
    S.say('', `${pizza ? '피자 가운데를 지나게 끝에서 끝까지 끌어 네 번 썰어요. 여덟 조각이 고르면 칼질 장인' : '돈가스를 위에서 아래로 끌어 다섯 번 썰어요. 조각 너비가 고를수록 좋아요'}${touch ? '' : ' (← → 로 칼 자리, Space 로 썰기)'}`);
    const board = S.$('.cut-board'), food = S.$('.cut-food'), lines = S.$('.cut-lines'), trail = S.$('.cut-trail'), gEl = S.$('.cut-guide'), cnt = S.$('.cut-n');
    const unhook = hook({ name: 'cut', pizza, cuts, cut: (v) => add(v) });
    const guide = () => { if (gEl) gEl.style.cssText = pizza ? `transform:translate(-50%,-50%) rotate(${gd}rad)` : `left:${gd * 100}%`; };
    const add = (v) => {
      if (fin || S.over) return;
      cuts.push(v);
      lines.insertAdjacentHTML('beforeend', pizza ? `<i style="transform:translate(-50%,-50%) rotate(${v}rad)"></i>` : `<i style="left:${v * 100}%"></i>`);
      cnt.textContent = `${cuts.length} / ${NEED}`;
      if (cuts.length >= NEED) finish();
    };
    const finish = async () => {
      fin = true; unhook();
      let gaps;
      if (pizza) { const a = cuts.map((t) => ((t % Math.PI) + Math.PI) % Math.PI).sort((p, q) => p - q); gaps = a.map((t, i) => (i < a.length - 1 ? a[i + 1] : a[0] + Math.PI) - t); }
      else { const xs = [0, ...cuts.slice().sort((p, q) => p - q), 1]; gaps = xs.slice(1).map((v, i) => v - xs[i]); }
      const good = Math.max(...gaps) / Math.max(0.005, Math.min(...gaps)) <= 1.6;
      const line = good ? '칼질 장인! 조각이 고르다' : '조각이 들쭉날쭉하지만 맛은 같다';
      S.say('', line);
      await wait(700);
      resolve(S.over ? null : { good, line, tag: '칼질 장인' });
    };
    // 끌기: 먹을 것 기준 0~1 자리. 돈가스는 세로로 6할 넘게 끌면 그 가운데 x 에서, 피자는 가운데(반지름 2할 안)를 지나고 지름의 6.5할 넘게 끌면 그 방향으로
    const rel = (e) => { const r = food.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const showTrail = () => {
      const r = food.getBoundingClientRect(), [ax, ay] = drag.a, [bx, by] = drag.b, dx = (bx - ax) * r.width, dy = (by - ay) * r.height;
      trail.style.cssText = `opacity:1;left:${ax * 100}%;top:${ay * 100}%;width:${Math.hypot(dx, dy)}px;transform:rotate(${Math.atan2(dy, dx)}rad)`;
    };
    const judge = ([ax, ay], [bx, by]) => {
      if (pizza) {
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), dist = len ? Math.abs(dx * (0.5 - ay) - dy * (0.5 - ax)) / len : 1;
        if (len >= 0.65 && dist <= 0.1) add(Math.atan2(dy, dx));
        else S.say('', '가운데를 지나게, 끝에서 끝까지 끌어요');
      } else if (Math.abs(by - ay) >= 0.6 && Math.abs(bx - ax) <= 0.35) add(Math.min(0.98, Math.max(0.02, (ax + bx) / 2)));
      else S.say('', '돈가스 위에서 아래로 끝까지 끌어요');
    };
    board.addEventListener('pointerdown', (e) => { if (fin) return; e.preventDefault(); board.setPointerCapture?.(e.pointerId); drag = { a: rel(e), b: rel(e) }; showTrail(); });
    board.addEventListener('pointermove', (e) => { if (!drag) return; drag.b = rel(e); showTrail(); });
    board.addEventListener('pointerup', (e) => { if (!drag) return; drag.b = rel(e); trail.style.opacity = 0; const d = drag; drag = null; judge(d.a, d.b); });
    board.addEventListener('pointercancel', () => { drag = null; trail.style.opacity = 0; });
    guide();
  });
}

// C6 나머지: 먹기 한 번 + 가게 종류별 한 줄 (놀이를 억지로 붙이지 않는다). 메뉴 이름을 먼저 보고, 없으면 가게 종류. 김밥 줄은 김밥을 먹을 때만
const BITE = [[/김밥/, '김밥은 꼬다리가 제일 맛있다', 1], [/초밥|스시/, '간장은 생선 쪽에 살짝'], [/치킨|닭강정|통닭/, '바삭할 때 먹어야 제맛'], [/맘스터치|햄버거|버거/, '종이째 꾹 눌러 한 입'],
  [/족발|보쌈/, '쌈 싸서 한 입 가득'], [/찜닭/, '당면부터 후루룩'], [/만두/, '간장에 콕 찍어서'], [/분식|떡볶이/, '떡볶이 국물에 콕 찍어서'], [/한정식/, '반찬이 줄줄이 나온다']];
function bite(S, f, x) {
  return new Promise((resolve) => {
    const tip = (BITE.find(([re]) => re.test(x.name)) || BITE.find(([re, , dish]) => !dish && re.test(f.kind || '')) || [0, '뜨거울 때 호호 불어서'])[1];
    S.show(`<div class="served"><span>${esc(x.icon)}</span><b>${esc(x.name)}</b></div><div class="fc-row"><button class="go" data-act="eat">🥄 먹기</button></div>`, { eat: () => resolve({ good: false, line: '싹싹 비웠다' }) });
    S.say('사장님', `${esc(x.name)} 나왔습니다~ <span class="fc-note">${esc(tip)}</span>`);
  });
}

const GAMES = { grill: grillShop, pour, bell: (S, f, x, touch) => seatBell(S, { touch }), soup: season, mix, cut, bite };
