// 시설 안 화면 (아이디어 2026-12-08: "퀘스트는 다 버튼 누르고 끝나는 게 아니라 … 프린트 카페 가기, 편의점 가기 … 버튼 누르면
//   거기에 해당하는 화면으로 전환 후 직접 프린트 하는 걸로 … 학식 먹기도 학관 식당 들어가기 … A, B, C 코너 결제하는 방향으로").
// 장소 단추를 누르면 화면이 어두워졌다가 그 시설 안으로 들어간다. 단계마다 직접 누르고, 결제는 카드를 리더기에 대야 끝난다.
// 바탕 사진은 학교 누리집 사진(© 서울시립대학교, data/places)만 쓴다. 학생식당 안은 학교 사진이 없어(블로그 사진뿐) 그림으로 그렸다:
//   조사 /workspace/uos-online-research/photos/sources.md §13 — 회색 띠 위 큰 'A' 'B' 글자, 줄 서는 차단봉, 흰·나무 상판 4인 테이블과 분홍 의자,
//   라면 코너는 검은 쟁반에 스테인리스 그릇, 백반은 칸 나뉜 흰 식판.
// 값·시간·효과는 원래 단추와 같고, 결과를 game.js·uoslife.js 가 받아 적용한다.
// 나가기(✕·Esc): 결제 전이면 아무 일도 없고, 결제 뒤면 남은 단계를 건너뛰고 산 것을 받는다 (S.paid).
import { wait } from './cine.js';
import { ITEMS } from './content.js';
import { MEALS, fmtH, mealEnergy } from './dining.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = (n) => `${n.toLocaleString('ko-KR')}원`;
let cur = null; // 한 번에 하나만

// 화면 하나 열기. run(S) 가 S.end(결과) 를 부르면 닫힌다 (✕·Esc 는 결제 전 null, 결제 뒤 S.paid)
async function openScene(g, { title, theme, photo, credit }, run) {
  if (cur) return null;
  cur = true;
  const D = g.cine;
  document.exitPointerLock?.();
  D.begin({ bars: false });
  await D.fade(true, { ms: 450 });
  const root = document.createElement('div');
  root.id = 'fc'; root.className = `fc-${theme}`;
  const touch = !!g.input?.isTouch;
  root.innerHTML = `<div class="fc-bg"${photo ? ` style="background-image:url('${photo}')"` : ''}></div>
    <div class="fc-top"><b>${esc(title)}</b><span class="fc-dots"></span>${touch ? '' : '<small>Enter 다음 · Esc 나가기</small>'}<button class="fc-x" title="나가기">✕</button></div>
    <div class="fc-main"></div><div class="fc-say"></div>${credit ? `<div class="fc-credit">${esc(credit)}</div>` : ''}`;
  document.body.appendChild(root);
  g.overlayOpen = true;
  const main = root.querySelector('.fc-main'), sayEl = root.querySelector('.fc-say'), dotsEl = root.querySelector('.fc-dots');
  return new Promise((resolve) => {
    let on = {}, over = false;
    const end = async (res) => {
      if (over) return;
      over = true;
      window.removeEventListener('keydown', onKey, true);
      root.classList.add('out');
      await wait(280);
      root.remove(); cur = null; g.overlayOpen = false;
      D.end();
      D.fade(false, { ms: 500 });
      resolve(res);
    };
    const S = {
      g, paid: null, end,
      show(html, handlers = {}) { main.innerHTML = html; on = handlers; main.scrollTop = 0; },
      say(who, text) { sayEl.innerHTML = text ? `${who ? `<b>${esc(who)}</b>` : ''}<span>${text}</span>` : ''; sayEl.classList.toggle('on', !!text); },
      dots(i, n) { dotsEl.innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join(''); },
      $: (sel) => main.querySelector(sel),
      get over() { return over; },
    };
    main.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled || over) return;
      on[b.dataset.act]?.(b.dataset.arg, b);
    });
    root.querySelector('.fc-x').onclick = () => end(S.paid);
    // 게임은 키를 못 받게 (keyup 은 그대로 보내 눌린 키가 남지 않게). Enter·Space = 노란 단추
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); end(S.paid); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); main.querySelector('.go:not(:disabled)')?.click(); }
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    run(S);
  });
}

// 카드 결제: 단말기에 '카드 대기'를 눌러야 끝난다. 돈은 결과를 받은 쪽이 뺀다
function pay(S, total, { what = '', by = '카드' } = {}) {
  return new Promise((done) => {
    S.show(`<div class="fc-pos"><div class="pos-scr"><small>${esc(what)}</small><b>${won(total)}</b><span>카드를 리더기에 대 주세요</span></div>
      <div class="pos-slot"></div><button class="go pos-card" data-act="tap"><span class="chip"></span>💳 ${esc(by)} 대기</button>
      <p class="fc-note">가진 돈 ${won(S.g.s.money)}</p></div>`, {
      tap: async (_, b) => {
        b.disabled = true; b.classList.add('in');
        const scr = S.$('.pos-scr');
        await wait(520);
        if (S.over) return;
        scr.innerHTML = `<small>${esc(what)}</small><b>삑!</b><span>결제 완료 · ${won(total)}</span>`; scr.classList.add('ok');
        await wait(650);
        if (!S.over) done();
      },
    });
  });
}

const letter = (c) => (/^([A-Z])\s*코너/.exec(c) || [])[1] || c.slice(0, 1);

// ------------------------------------------------------------------ 학생식당 (식권 발매기 → 배식구 → 자리)
const CAF_PHOTO = { sc1: '학생회관', sc2: '학생회관', irum: '100주년 기념관' };
export function runCafeteria(g, P, r) {
  const s = g.s, st = g.dining.status(r, g.day, g.hour);
  const corners = [];
  for (const c of st.open) { let k = corners.find((x) => x.c === c.c); if (!k) corners.push(k = { c: c.c, items: [] }); k.items.push(c); }
  const all = [...new Set(MEALS.flatMap((m) => (st.day?.meals[m] || []).map((c) => c.c)))].sort();
  const later = (name) => { for (const m of MEALS) for (const c of st.day?.meals[m] || []) if (c.c === name && c.t && c.t[0] > g.hour) return `${m} ${fmtH(c.t[0])}부터`; return '오늘은 끝'; };
  const meal = st.open[0]?.meal;
  const photo = { sc1: 'data/places/studenthall.jpg', sc2: 'data/places/studenthall.jpg', irum: 'data/places/centennial.jpg' }[r.id];
  return openScene(g, { title: `🍚 ${r.name}`, theme: 'caf', photo, credit: photo ? `바탕 사진: ${CAF_PHOTO[r.id]} · 서울시립대학교` : '' }, (S) => {
    let pick = null, sel = 0;
    const N = 5;
    const boards = () => {
      S.dots(0, N);
      S.show(`<div class="caf-hall"><div class="caf-band">${all.map((name) => {
        const k = corners.find((x) => x.c === name), main = k?.items.filter((c) => c.p >= 1000) || [];
        return `<button class="caf-board${k ? '' : ' shut'}" data-act="corner" data-arg="${esc(name)}" ${k ? '' : 'disabled'}><span class="L">${esc(letter(name))}</span>
          <b>${esc(name)}</b><small>${k ? esc((main.length ? main : k.items).slice(0, 2).map((c) => c.menu[0]).join(' · ')) : esc(later(name))}</small>
          <em>${k ? esc(priceText(k.items)) : '준비 중'}</em></button>`;
      }).join('') || '<div class="caf-closed">오늘은 쉬어요</div>'}</div>
        <div class="caf-counter"><i></i><i></i><i></i></div><div class="caf-poles"><i></i><i></i><i></i><i></i></div></div>
        <div class="fc-row">${corners.length ? '' : `<button data-act="out">나가기</button>`}<button data-act="week">📅 이번 주 식단</button></div>`, {
        corner: (name) => { pick = corners.find((x) => x.c === name); sel = Math.max(0, pick.items.findIndex((c) => c.p >= 2000 && c.p <= s.money)); kiosk(); },
        week: () => S.end({ week: true }), out: () => S.end(null),
      });
      S.say('', corners.length ? `${esc(meal)} 시간이에요. 코너 간판을 보고 골라요. 먼저 <b>식권 발매기</b>에서 식권을 사요` : st.weekend ? '주말에는 문을 닫아요' : `지금은 영업 시간이 아니에요${st.next ? ` · ${esc(st.next.meal)} ${fmtH(st.next.t[0])}부터` : ''}`);
    };
    const kiosk = () => {
      S.dots(1, N);
      const it = pick.items;
      S.show(`<div class="fc-kiosk"><div class="kio-head">식권 발매기 · ${esc(r.short)} <span>${esc(pick.c)}</span></div>
        <div class="kio-list">${it.map((c, i) => `<button class="kio-item${i === sel ? ' on' : ''}" data-act="sel" data-arg="${i}" ${c.p > s.money ? 'disabled' : ''}>
          <b>${esc(c.menu[0])}</b><small>${esc(c.menu.slice(1, 5).join(', '))}${c.kcal ? ` · ${c.kcal}kcal` : ''}</small><span>${won(c.p)}</span></button>`).join('')}</div>
        <div class="kio-foot"><button data-act="back">← 코너</button><span>합계 <b>${won(it[sel].p)}</b></span><button class="go" data-act="buy" ${it[sel].p > s.money ? 'disabled' : ''}>💳 결제하기</button></div></div>`, {
        sel: (i) => { sel = +i; kiosk(); }, back: boards,
        buy: async () => {
          const c = it[sel];
          S.dots(2, N); S.say('', '카드를 대면 식권이 나와요');
          await pay(S, c.p, { what: `${r.short} ${pick.c} · ${c.menu[0]}` });
          if (S.over) return;
          const res = { item: c, energy: mealEnergy(c) };
          S.paid = res;
          ticket(c, res);
        },
      });
      S.say('', `${esc(pick.c)} 메뉴예요. 고르고 결제해요`);
    };
    const ticket = (c, res) => {
      const no = 100 + ((g.day * 53 + Math.floor(g.minuteOfDay)) % 900);
      S.show(`<div class="caf-ticket"><small>서울시립대학교 ${esc(r.short)}</small><span class="L">${esc(letter(pick.c))}</span><b>${esc(c.menu[0])}</b><em>${won(c.p)}</em><i>No. ${no}</i></div>
        <div class="fc-row"><button class="go" data-act="give">🎫 ${esc(pick.c)} 배식구에 식권 내기</button></div>`, { give: () => tray(c, res) });
      S.say('', '식권이 나왔어요. 코너 배식구에 내면 받아요');
    };
    const tray = (c, res) => {
      S.dots(3, N);
      const noodle = /라면|우동|국수|면/.test(c.menu[0]) && c.p < 4500, dish = c.menu.filter((m) => !/;|국산|원산지/.test(m)).slice(0, 6);
      S.show(`<div class="caf-serve"><div class="caf-tray ${noodle ? 'black' : 'white'}">${dish.map((m, i) => `<div class="dish d${i}" style="animation-delay:${i * 0.22}s"><span>${esc(m)}</span></div>`).join('')}</div></div>
        <div class="fc-row"><button class="go" data-act="sit">🪑 자리에 앉기</button></div>`, { sit: () => eat(c, res) });
      S.say('배식 직원', `${esc(c.menu[0])} 나왔어요~ 맛있게 드세요!`);
    };
    const eat = (c, res) => {
      S.dots(4, N);
      let n = 0;
      const draw = () => {
        S.show(`<div class="caf-table"><div class="caf-chairs"><i></i><i></i></div><div class="caf-tray mini ${n >= 3 ? 'empty' : ''}" style="--left:${1 - n / 3}"><span>${n >= 3 ? '싹싹 비웠다' : esc(c.menu[0])}</span></div></div>
          <div class="fc-row">${n < 3 ? `<button class="go" data-act="bite">🥄 먹기 (${n}/3)</button>` : '<button class="go" data-act="done">🙏 잘 먹었습니다</button>'}</div>`,
        { bite: () => { n++; draw(); }, done: () => S.end(res) });
      };
      draw();
      S.say('', '흰 상판 테이블에 분홍 의자. 창가 자리가 비었어요');
    };
    boards();
  });
}
function priceText(items) {
  const ps = items.map((c) => c.p).filter((p) => p >= 1000);
  if (!ps.length) return won(Math.min(...items.map((c) => c.p)));
  const lo = Math.min(...ps), hi = Math.max(...ps);
  return lo === hi ? won(lo) : `${won(lo)}~`;
}

// ------------------------------------------------------------------ 복사실 (PC 에 USB → 인쇄 설정 → 카운터 결제 → 출력)
// 쪽당 값: 흑백은 원래 단추 값(10쪽 500원 = 쪽당 50원), 컬러 300원 (중앙도서관 무인 복합기 값, placeinfo.js 복사점 카드)
export function runPrint(g, P, a) {
  const s = g.s, PAGES = 10, per = { mono: Math.round(a.price / PAGES), color: 300 };
  return openScene(g, { title: '🖨️ 복사실 (학생회관 지하 1층 B120)', theme: 'print', photo: 'data/places/print.jpg', credit: '바탕 사진: 복사점 · 서울시립대학교' }, (S) => {
    const N = 4, o = { color: 'mono', duplex: false };
    const files = [['📄', '전공과제_보고서_최종.pdf', `${PAGES}쪽`, 1], ['🖼️', '축제_단체사진.jpg', '사진', 0], ['📝', '자기소개서_진짜최종(3).hwp', '2쪽', 0]];
    const desk = (msg) => {
      S.dots(0, N);
      S.show(`<div class="pc-mon"><div class="pc-bar">이동식 디스크 (E:) <span>USB</span></div><div class="pc-files">${files.map(([ic, n, k, ok], i) => `<button class="pc-file" data-act="file" data-arg="${i}"><span>${ic}</span><b>${esc(n)}</b><small>${k}</small></button>`).join('')}</div>
        ${msg ? `<p class="pc-msg">${msg}</p>` : ''}</div>`, { file: (i) => (files[i][3] ? dialog() : desk('이건 오늘 뽑을 게 아니에요. 과제 파일을 찾아요')) });
      S.say('', '복사실 PC 에 USB 를 꽂았어요. 뽑을 과제 파일을 눌러요');
    };
    const total = () => per[o.color] * PAGES;
    const dialog = () => {
      S.dots(1, N);
      S.show(`<div class="pc-mon"><div class="pc-bar">인쇄 · 전공과제_보고서_최종.pdf</div><div class="pc-dlg">
        <div class="pc-prev"><i></i><i></i><i></i></div>
        <div class="pc-opts"><label>색상</label><div class="seg"><button data-act="color" data-arg="mono" class="${o.color === 'mono' ? 'on' : ''}">흑백 · 쪽당 ${per.mono}원</button><button data-act="color" data-arg="color" class="${o.color === 'color' ? 'on' : ''}" ${per.color * PAGES > s.money ? 'disabled' : ''}>컬러 · 쪽당 ${per.color}원</button></div>
          <label>면</label><div class="seg"><button data-act="dup" data-arg="0" class="${o.duplex ? '' : 'on'}">단면</button><button data-act="dup" data-arg="1" class="${o.duplex ? 'on' : ''}">양면 (종이 ${PAGES / 2}장)</button></div>
          <label>쪽</label><div class="pc-val">1–${PAGES} (${PAGES}쪽) · 1부</div>
          <div class="pc-sum">합계 <b>${won(total())}</b></div>
          <button class="go" data-act="print" ${total() > s.money ? 'disabled' : ''}>🖨️ 인쇄</button></div></div></div>`, {
        color: (v) => { o.color = v; dialog(); }, dup: (v) => { o.duplex = v === '1'; dialog(); },
        print: async () => {
          S.dots(2, N); S.say('복사실 직원', `과제 출력이요? ${won(total())}입니다~`);
          await pay(S, total(), { what: `${o.color === 'mono' ? '흑백' : '컬러'} ${PAGES}쪽${o.duplex ? ' 양면' : ''}` });
          if (S.over) return;
          S.paid = { cost: total(), color: o.color === 'color', duplex: o.duplex };
          printer();
        },
      });
      S.say('', '색상과 면을 고르고 인쇄를 눌러요');
    };
    const printer = async () => {
      S.dots(3, N);
      const sheets = o.duplex ? PAGES / 2 : PAGES;
      S.show(`<div class="prn"><div class="prn-body"><div class="prn-led"></div><div class="prn-out"></div></div><div class="prn-count">0 / ${sheets}장</div></div>
        <div class="fc-row"><button class="go" data-act="take" disabled>📄 출력물 챙기기</button></div>`, { take: () => S.end(S.paid) });
      S.say('', '위이잉… 출력 중');
      const out = S.$('.prn-out'), cnt = S.$('.prn-count');
      for (let i = 1; i <= sheets && !S.over; i++) {
        out.insertAdjacentHTML('beforeend', `<i class="${o.color === 'color' ? 'c' : ''}" style="--k:${i}"></i>`);
        cnt.textContent = `${i} / ${sheets}장`;
        await wait(170);
      }
      if (S.over) return;
      S.$('[data-act="take"]').disabled = false;
      S.say('', '아직 따끈따끈한 출력물. 스테이플러는 카운터 옆에 있어요');
    };
    desk();
  });
}

// ------------------------------------------------------------------ 편의점·서점·굿즈샵 (진열대 → 장바구니 → 계산대)
const SHOP_LOOK = {
  cvs: { title: '🏪 편의점', theme: 'cvs', clerk: '점원', hi: '어서 오세요~' },
  books: { title: '📚 학생회관 서점', theme: 'books', clerk: '서점 직원', hi: '천천히 둘러보세요' },
  goods: { title: '🧸 이루매 굿즈샵', theme: 'goods', clerk: '굿즈샵 직원', hi: '이루매 보러 오셨어요?', photo: 'data/places/irum.jpg', credit: '바탕 사진: 이루매 굿즈샵 · 서울시립대학교' },
};
export function runShop(g, P, shopId, list) {
  const s = g.s, L = SHOP_LOOK[shopId] || SHOP_LOOK.cvs;
  return openScene(g, { title: P?.name && shopId === 'cvs' ? `🏪 ${P.name}` : L.title, theme: L.theme, photo: L.photo, credit: L.credit }, (S) => {
    const N = 3, bag = {};
    const sum = () => Object.entries(bag).reduce((t, [id, n]) => t + list.find((x) => x.id === id).price * n, 0);
    const icon = (it) => ITEMS[it.id]?.icon || '🛍️';
    const shelf = (msg) => {
      S.dots(0, N);
      const t = sum(), cnt = Object.values(bag).reduce((a, b) => a + b, 0);
      S.show(`<div class="shelf">${list.map((it) => `<button class="sh-item" data-act="add" data-arg="${it.id}" ${t + it.price > s.money ? 'disabled' : ''}>
          <span class="ic">${icon(it)}</span><b>${esc(it.name)}</b><em>${won(it.price)}</em><small>${esc(it.desc)}</small>${bag[it.id] ? `<i>${bag[it.id]}</i>` : ''}</button>`).join('')}</div>
        <div class="basket"><span>🧺 ${cnt ? Object.entries(bag).map(([id, n]) => `${icon(list.find((x) => x.id === id))}×${n}`).join(' ') : '장바구니가 비었어요'}</span>
          <b>${won(t)}</b>${cnt ? '<button data-act="clear">비우기</button>' : ''}<button class="go" data-act="till" ${cnt ? '' : 'disabled'}>계산대로 →</button></div>`, {
        add: (id) => { bag[id] = (bag[id] || 0) + 1; shelf(); }, clear: () => { for (const k in bag) delete bag[k]; shelf(); }, till,
      });
      S.say(L.clerk, msg || `${L.hi} <span class="fc-note">물건을 누르면 장바구니에 담겨요 · 가진 돈 ${won(s.money)}</span>`);
    };
    const till = async () => {
      S.dots(1, N);
      const rows = Object.entries(bag).map(([id, n]) => ({ it: list.find((x) => x.id === id), n }));
      S.show(`<div class="till"><div class="till-scr">${rows.map(({ it, n }, i) => `<div class="tr r${i}"><span>${icon(it)} ${esc(it.name)}</span><span>×${n}</span><b>${won(it.price * n)}</b></div>`).join('')}
        <div class="tr sum"><span>합계</span><b>${won(sum())}</b></div></div><div class="till-scan"></div></div>`);
      S.say(L.clerk, '삑, 삑…');
      for (let i = 0; i < rows.length && !S.over; i++) { await wait(380); S.$(`.r${i}`)?.classList.add('on'); }
      await wait(420);
      if (S.over) return;
      const cost = sum();
      await pay(S, cost, { what: `${rows.length}가지 · ${L.title.replace(/^\S+\s/, '')}` });
      if (S.over) return;
      S.paid = { cost, items: { ...bag } };
      S.dots(2, N);
      S.show(`<div class="receipt"><b>영 수 증</b><small>${esc(P?.name || L.title)}</small>${rows.map(({ it, n }) => `<div><span>${esc(it.name)} ×${n}</span><span>${won(it.price * n)}</span></div>`).join('')}
        <div class="rc-sum"><span>합계</span><span>${won(cost)}</span></div><div><span>남은 돈</span><span>${won(s.money - cost)}</span></div></div>
        <div class="fc-row"><button class="go" data-act="take">🛍️ 챙기기</button></div>`, { take: () => S.end(S.paid) });
      S.say(L.clerk, '봉투 필요하세요? 감사합니다~');
    };
    shelf();
  });
}

// ------------------------------------------------------------------ 카페 (메뉴판 → 결제 → 진동벨 → 받기)
const CAFE_PHOTO = { irum: ['data/places/irum.jpg', 'cafe이룸'] };
export function runCafe(g, P, a) {
  const s = g.s, ph = CAFE_PHOTO[P.id], drink = a.drink || '커피';
  return openScene(g, { title: `☕ ${P.name}`, theme: 'cafe', photo: ph?.[0], credit: ph ? `바탕 사진: ${ph[1]} · 서울시립대학교` : '' }, (S) => {
    const N = 4, o = { hot: false, cup: !!s.inv.tumbler };
    const board = () => {
      S.dots(0, N);
      S.show(`<div class="menu-board"><h4>MENU</h4><div class="mb-row"><b>${esc(drink)}</b><span>${won(a.price)}</span></div>
        <div class="seg big"><button data-act="hot" data-arg="1" class="${o.hot ? 'on hot' : ''}">🔥 HOT</button><button data-act="hot" data-arg="0" class="${o.hot ? '' : 'on ice'}">🧊 ICE</button></div>
        ${s.inv.tumbler ? `<label class="mb-tum"><button data-act="cup" class="${o.cup ? 'on' : ''}">${o.cup ? '✅' : '⬜'} 시립대 텀블러에 담기 (−500원)</button></label>` : ''}
        <div class="mb-sum">${o.hot ? '따뜻한' : '아이스'} ${esc(drink)} · <b>${won(cost())}</b></div>
        <button class="go" data-act="order" ${cost() > s.money ? 'disabled' : ''}>주문하기</button></div>`, {
        hot: (v) => { o.hot = v === '1'; board(); }, cup: () => { o.cup = !o.cup; board(); },
        order: async () => {
          S.dots(1, N); S.say('바리스타', `${o.hot ? '따뜻한' : '아이스'} ${esc(drink)} 한 잔이요~`);
          await pay(S, cost(), { what: `${o.hot ? 'HOT' : 'ICE'} ${drink}${o.cup ? ' · 텀블러' : ''}` });
          if (S.over) return;
          S.paid = { cost: cost(), hot: o.hot };
          bell();
        },
      });
      S.say('바리스타', '주문 도와드릴게요!');
    };
    const cost = () => a.price - (o.cup ? 500 : 0); // 텀블러 할인 (원래 단추와 같게)
    const bell = async () => {
      S.dots(2, N);
      const no = 10 + ((g.day * 7 + Math.floor(g.minuteOfDay)) % 89);
      S.show(`<div class="bell"><div class="bell-pad"><b>${no}</b><span>진동벨</span></div><p>음료가 나오면 진동벨이 울려요</p></div>
        <div class="fc-row"><button class="go" data-act="go" disabled>🔔 받으러 가기</button></div>`, { go: pickup });
      S.say('', '자리에 앉아 기다려요…');
      await wait(1700);
      if (S.over) return;
      S.$('.bell-pad').classList.add('buzz'); S.$('[data-act="go"]').disabled = false;
      S.say('', '지이잉! 진동벨이 울려요');
    };
    const pickup = () => {
      S.dots(3, N);
      S.show(`<div class="pickup"><div class="cup ${o.hot ? 'hot' : 'ice'}${o.cup ? ' tum' : ''}"><i></i><i></i><i></i></div><p>${o.hot ? '따뜻한' : '아이스'} ${esc(drink)}</p></div>
        <div class="fc-row"><button class="go" data-act="take">☕ 받기</button></div>`, { take: () => S.end(S.paid) });
      S.say('바리스타', '주문하신 음료 나왔습니다~');
    };
    board();
  });
}

// ------------------------------------------------------------------ 보건소 (접수 → 문진 → 약 → 침대)
const SYM = [
  { id: 'cold', label: '🤧 감기 기운', med: '종합감기약' },
  { id: 'head', label: '🤕 머리가 아파요', med: '진통제' },
  { id: 'muscle', label: '💪 근육통', med: '파스' },
  { id: 'stomach', label: '🤢 속이 안 좋아요', med: '소화제' },
];
export function runClinic(g, P, flu) {
  const s = g.s;
  return openScene(g, { title: '🏥 대학보건소 (학생회관 2층)', theme: 'clinic', photo: 'data/places/studenthall.jpg', credit: '바탕 사진: 학생회관 · 서울시립대학교' }, (S) => {
    const N = 4;
    const desk = () => {
      S.dots(0, N);
      S.show(`<div class="cl-desk"><div class="cl-sign">보건소 접수</div><button class="go" data-act="id">${s.inv.idcard ? '🪪 학생증 보여 주기' : '📱 모바일 학생증 QR 보여 주기'}</button></div>`, { id: ask });
      S.say('간호사', '어서 오세요. 학생증 보여 주시겠어요?');
    };
    const ask = () => {
      S.dots(1, N);
      S.show(`<div class="cl-form"><h4>문진표</h4><p>어디가 불편하세요?</p><div class="cl-opts">${SYM.map((x) => `<button data-act="sym" data-arg="${x.id}">${x.label}</button>`).join('')}</div></div>`, { sym: give });
      S.say('간호사', `${esc(s.name)} 학생, 확인됐어요. 어디가 불편해요?`);
    };
    const give = (id) => {
      const x = SYM.find((y) => y.id === id);
      S.dots(2, N);
      S.paid = { sym: x.id, med: x.med };
      S.show(`<div class="cl-meds"><div class="cl-pill">${x.id === 'muscle' ? '🩹' : '💊'}<b>${esc(x.med)}</b><small>무료</small></div>${flu ? '<div class="cl-pill hot">🌡️<b>38.4℃</b><small>열이 많이 나요</small></div>' : ''}</div>
        <div class="fc-row"><button class="go" data-act="bed">🛏️ 침대에서 잠깐 쉬었다 가기</button></div>`, { bed: rest });
      S.say('간호사', flu ? '열이 많이 나네요. 독감 같아요. 약 먹고 쉬었다가, 근처 병원에서 진단서를 꼭 받아요' : `${esc(x.med)} 드릴게요. 보건소 약은 다 무료예요`);
    };
    const rest = async () => {
      S.dots(3, N);
      S.show('<div class="cl-bed"><div class="bed"><i></i></div><p>30분 쉬는 중…</p></div>');
      S.say('', '커튼 뒤 침대에서 잠깐 눈을 붙였어요');
      await wait(1300);
      if (!S.over) S.end(S.paid);
    };
    desk();
  });
}

// ------------------------------------------------------------------ 21세기관 학생라운지 (자리 고르기 → 30분 쉬기)
export function runLounge(g, P) {
  return openScene(g, { title: '🛋️ 21세기관 학생라운지 (101호)', theme: 'lounge', photo: 'data/places/lounge.jpg', credit: '바탕 사진: 21세기관 학생라운지 · 서울시립대학교' }, (S) => {
    const SEATS = [['🛋️', '소파', '푹신한 소파에 기대 눈을 감았어요'], ['💻', '학생용 PC', '학생용 PC 로 학교 공지를 훑어봤어요'], ['🪟', '창가 자리', '창밖을 보며 멍하니 쉬었어요']];
    S.dots(0, 2);
    S.show(`<div class="lg-seats">${SEATS.map(([ic, n], i) => `<button data-act="seat" data-arg="${i}"><span>${ic}</span><b>${n}</b></button>`).join('')}</div>`, {
      seat: async (i) => {
        const [ic, n, line] = SEATS[i];
        S.paid = { seat: n, line };
        S.dots(1, 2);
        S.show(`<div class="lg-rest"><div class="clock"><i></i></div><p>${ic} ${esc(n)} · 30분</p></div><div class="fc-row"><button class="go" data-act="up" disabled>일어나기</button></div>`, { up: () => S.end(S.paid) });
        S.say('', esc(line));
        await wait(1400);
        if (!S.over) S.$('[data-act="up"]').disabled = false;
      },
    });
    S.say('', '공강 시간, 어디에 앉을까요?');
  });
}

// ------------------------------------------------------------------ 장학 창구 (서류 셋 내기 → 접수 도장)
export function runScholar(g, P) {
  return openScene(g, { title: '🎓 학생서비스센터 장학 창구', theme: 'office', photo: 'data/places/studenthall.jpg', credit: '바탕 사진: 학생회관 · 서울시립대학교' }, (S) => {
    const DOCS = [['📝', '장학금 신청서'], ['🧾', '재학증명서'], ['🏦', '본인 통장 사본']], given = new Set();
    const draw = () => {
      S.dots(given.size >= 3 ? 1 : 0, 2);
      S.show(`<div class="of-desk"><div class="of-docs">${DOCS.map(([ic, n], i) => `<button data-act="doc" data-arg="${i}" class="${given.has(i) ? 'in' : ''}" ${given.has(i) ? 'disabled' : ''}><span>${ic}</span><b>${n}</b></button>`).join('')}</div>
        <div class="of-tray">${given.size >= 3 ? '<span class="of-stamp">접수</span>' : ''}<small>창구 · 낸 서류 ${given.size} / 3</small></div></div>
        <div class="fc-row">${given.size >= 3 ? '<button class="go" data-act="done">🙇 감사합니다</button>' : ''}</div>`, {
        doc: (i) => { given.add(+i); draw(); if (given.size >= 3) { S.paid = { ok: true }; S.say('장학팀 직원', '서류 다 확인했어요. 결과는 문자로 알려 드려요'); } },
        done: () => S.end(S.paid),
      });
    };
    draw();
    S.say('장학팀 직원', '외부 장학금 신청이요? 서류 세 가지 주세요 (서류를 눌러 창구에 내요)');
  });
}
