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
import { MEALS, fmtH, isMeal } from './dining.js';
import { playDiner, seatBell } from './eat_games.js';
import { runHaksik } from './haksik.js';
import { shopBg } from './placeinfo.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = (n) => `${n.toLocaleString('ko-KR')}원`;
let cur = null; // 한 번에 하나만

// 화면 하나 열기. run(S) 가 S.end(결과) 를 부르면 닫힌다 (✕·Esc 는 결제 전 null, 결제 뒤 S.paid)
//   bg: 가게 사진 바탕 (placeinfo.js shopBg 의 미리 흐린 64px 사진, 사용자 2026-12-09). 늘려 깔고 CSS 흐림 없이 어둡게 덮는다 (밝은 편의점 화면은 밝게)
async function openScene(g, { title, theme, photo, credit, bg }, run) {
  if (cur) return null;
  cur = true;
  const D = g.cine;
  document.exitPointerLock?.();
  D.begin({ bars: false });
  await D.fade(true, { ms: 450 });
  const root = document.createElement('div');
  root.id = 'fc'; root.className = `fc-${theme}`;
  const touch = !!g.input?.isTouch;
  const veil = theme === 'cvs' ? 'rgba(246,248,250,.62), rgba(236,241,244,.84)' : 'rgba(14,16,22,.45), rgba(14,16,22,.7)';
  root.innerHTML = `<div class="fc-bg"${photo ? ` style="background-image:url('${photo}')"` : bg ? ` style="background:linear-gradient(${veil}), url('${bg}') center / cover;filter:none"` : ''}></div>
    <div class="fc-top"><b>${esc(title)}</b><span class="fc-dots"></span>${touch ? '' : '<small>Enter 다음 · Esc 나가기</small>'}<button class="fc-x" title="나가기">✕</button></div>
    <div class="fc-main"></div><div class="fc-say"></div>${credit ? `<div class="fc-credit">${esc(credit)}</div>` : ''}`;
  document.body.appendChild(root);
  g.overlayOpen = true;
  const main = root.querySelector('.fc-main'), sayEl = root.querySelector('.fc-say'), dotsEl = root.querySelector('.fc-dots');
  return new Promise((resolve) => {
    let on = {}, keyFn = null, over = false;
    const end = async (res) => {
      if (over) return;
      over = true;
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKeyUp, true);
      window.__mg = null; // 가게 놀이의 시험용 상태 (eat_games.js)
      root.classList.add('out');
      await wait(280);
      root.remove(); cur = null; g.overlayOpen = false;
      D.end();
      D.fade(false, { ms: 500 });
      resolve(res);
    };
    const S = {
      g, paid: null, end,
      // key(e, down): 이 화면에서 받을 키 (가게 놀이: 따르기 Space 누르고 있기, 1·2 양념, 방향키 …). 받았으면 true
      show(html, handlers = {}, key = null) { main.innerHTML = html; on = handlers; keyFn = key; main.scrollTop = 0; },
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
      else if (keyFn?.(e, true)) e.preventDefault();
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); main.querySelector('.go:not(:disabled)')?.click(); }
      e.stopPropagation();
    };
    const onKeyUp = (e) => { if (keyFn?.(e, false)) e.preventDefault(); };
    window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true);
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
// 식당 안 사진 (사용자 2026-12-09 "학식 바탕에 실제 사진", 감사 2026-12-10). 자연과학관 식당은 서울시립대신문 2023-03-02 기사 사진
//   (사용자 2026-12-10 "자과관 사진 없어? 서칭 ㄱㄱ", 학교 누리집·갤러리엔 안 사진이 없다. 얼굴은 모자이크)
const CAF_PHOTO = { sc1: ['data/places/cafeteria.jpg', '학생식당 · 서울시립대학교'], sc2: ['data/places/ankan.jpg', '아느칸 · 네이버 블로그 honestbread'], irum: ['data/places/irumlounge.jpg', '이룸라운지 · 서울시립대학교'],
  nat: ['data/places/natfood.jpg', '자연과학관 식당 · 서울시립대신문'] };
export async function runCafeteria(g, P, r) {
  const s = g.s, st = g.dining.status(r, g.day, g.hour);
  const corners = [];
  for (const c of st.open) { let k = corners.find((x) => x.c === c.c); if (!k) corners.push(k = { c: c.c, items: [] }); k.items.push(c); }
  const all = [...new Set(MEALS.flatMap((m) => (st.day?.meals[m] || []).map((c) => c.c)))].sort();
  const later = (name) => { for (const m of MEALS) for (const c of st.day?.meals[m] || []) if (c.c === name && c.t && c.t[0] > g.hour) return `${m} ${fmtH(c.t[0])}부터`; return '오늘은 끝'; };
  const meal = st.open[0]?.meal;
  const [photo, credit] = CAF_PHOTO[r.id] || [];
  const res = await openScene(g, { title: `🍚 ${r.name}`, theme: 'caf', photo, credit: photo ? `바탕 사진: ${credit}` : '' }, (S) => {
    let pick = null, sel = 0;
    const N = 4; // 코너 → 발매기 → 결제 → 배식구 (자리에 앉으면 haksik.js 장면)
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
        corner: (name) => { pick = corners.find((x) => x.c === name); sel = Math.max(0, pick.items.findIndex((c) => isMeal(c) && c.p <= s.money)); kiosk(); },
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
          const res = { item: c };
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
        <div class="fc-row"><button class="go" data-act="sit">🪑 자리에 앉기</button></div>`, { sit: () => S.end({ ...res, sit: true }) });
      S.say('배식 직원', `${esc(c.menu[0])} 나왔어요~ 맛있게 드세요!`);
    };
    boards();
  });
  if (res?.sit) await runHaksik(g, P, r, res.item); // 자리에 앉으면 그 식당 세트에서 명석이와 마주 앉아 먹는 장면 (haksik.js). ✕·Esc 로 나가면 장면 없이 받는다
  return res;
}
function priceText(items) {
  const ps = items.map((c) => c.p).filter((p) => p >= 1000);
  if (!ps.length) return won(Math.min(...items.map((c) => c.p)));
  const lo = Math.min(...ps), hi = Math.max(...ps);
  return lo === hi ? won(lo) : `${won(lo)}~`;
}

// ------------------------------------------------------------------ 복사실 (PC 에 USB → 인쇄 설정 → 카운터 결제 → 출력)
// 쪽당 값: 흑백은 원래 단추 값(10쪽 500원 = 쪽당 50원), 컬러 300원 (중앙도서관 무인 복합기 값, placeinfo.js 복사점 카드)
// 출력하는 곳마다 다른 글, 장소 id → 글 (사용자 2026-12-10 "다 채워줘", 아이디어 '저렴하게 인쇄 가능한 교내 전산실·복사실').
//   중앙도서관 4층 #UOS(전자정보실)은 입구 자리배석시스템에서 자리를 받고, 직원 없이 무인 복합기 단말기에 교통카드·학생증을 댄다 (placeinfo.js libpc 카드).
//   전자정보실 사진은 없어 바탕은 같은 도서관의 좌석 키오스크 사진 (libseat 카드)
const PRINT_LOOK = {
  print: { title: '🖨️ 복사실 (학생회관 지하 1층 B120)', photo: 'data/places/print.jpg', credit: '바탕 사진: 복사점 · 서울시립대학교', pc: '복사실 PC 에 USB 를 꽂았어요', clerk: '복사실 직원', by: '카드' },
  lib: { title: '🖨️ #UOS 전자정보실 (중앙도서관 4층)', photo: 'data/places/libseat.jpg', credit: '바탕 사진: 중앙도서관 좌석 키오스크 · 서울시립대학교 중앙도서관', pc: '입구 발권기에서 자리를 받고 PC 에 USB 를 꽂았어요', by: '교통카드·학생증' },
};
export function runPrint(g, P, a) {
  const s = g.s, PAGES = 10, per = { mono: Math.round(a.price / PAGES), color: 300 }, L = PRINT_LOOK[P.id] || PRINT_LOOK.print;
  return openScene(g, { title: L.title, theme: 'print', photo: L.photo, credit: L.credit }, (S) => {
    const N = 4, o = { color: 'mono', duplex: false };
    const files = [['📄', '전공과제_보고서_최종.pdf', `${PAGES}쪽`, 1], ['🖼️', '축제_단체사진.jpg', '사진', 0], ['📝', '자기소개서_진짜최종(3).hwp', '2쪽', 0]];
    const desk = (msg) => {
      S.dots(0, N);
      S.show(`<div class="pc-mon"><div class="pc-bar">이동식 디스크 (E:) <span>USB</span></div><div class="pc-files">${files.map(([ic, n, k, ok], i) => `<button class="pc-file" data-act="file" data-arg="${i}"><span>${ic}</span><b>${esc(n)}</b><small>${k}</small></button>`).join('')}</div>
        ${msg ? `<p class="pc-msg">${msg}</p>` : ''}</div>`, { file: (i) => (files[i][3] ? dialog() : desk('이건 오늘 뽑을 게 아니에요. 과제 파일을 찾아요')) });
      S.say('', `${L.pc}. 뽑을 과제 파일을 눌러요`);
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
          S.dots(2, N); S.say(L.clerk, L.clerk ? `과제 출력이요? ${won(total())}입니다~` : `무인 복합기 단말기에 카드를 대면 ${won(total())}이 나가요`);
          await pay(S, total(), { what: `${o.color === 'mono' ? '흑백' : '컬러'} ${PAGES}쪽${o.duplex ? ' 양면' : ''}`, by: L.by });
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
      S.say('', `아직 따끈따끈한 출력물.${L.clerk ? ' 스테이플러는 카운터 옆에 있어요' : ''}`);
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
  const s = g.s, L = SHOP_LOOK[shopId] || SHOP_LOOK.cvs, sb = !L.photo && shopBg(P?.id);
  return openScene(g, { title: P?.name && shopId === 'cvs' ? `🏪 ${P.name}` : L.title, theme: L.theme, photo: L.photo, credit: L.credit || sb?.credit, bg: sb?.bg }, (S) => {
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
  const s = g.s, ph = CAFE_PHOTO[P.id], drink = a.drink || '커피', sb = !ph && shopBg(P.id);
  return openScene(g, { title: `☕ ${P.name}`, theme: 'cafe', photo: ph?.[0], credit: ph ? `바탕 사진: ${ph[1]} · 서울시립대학교` : sb?.credit || '', bg: sb?.bg }, (S) => {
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
    // 자리 잡기 + 진동벨 번호 부르기 (eat_games.js seatBell, 제안서 C5): 비슷한 번호 사이에서 내 번호일 때 받으러 간다
    const bell = async () => {
      S.dots(2, N);
      const r = await seatBell(S, { touch: !!g.input?.isTouch, hot: o.hot });
      if (!r || S.over) return;
      S.paid = { ...S.paid, xp: r.good ? 10 : 5 };
      pickup(r.line);
    };
    const pickup = (line) => {
      S.dots(3, N);
      S.show(`<div class="pickup"><div class="cup ${o.hot ? 'hot' : 'ice'}${o.cup ? ' tum' : ''}"><i></i><i></i><i></i></div><p>${o.hot ? '따뜻한' : '아이스'} ${esc(drink)}</p></div>
        <div class="fc-row"><button class="go" data-act="take">☕ 받기</button></div>`, { take: () => S.end(S.paid) });
      S.say('바리스타', `주문하신 음료 나왔습니다~ <span class="fc-note">${esc(line)}</span>`);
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
  { id: 'fever', label: '🌡️ 열이 펄펄 나요', med: '해열제' }, // 독감 → 동네 병원 진단서 (예전엔 체력이 바닥일 때만, 체력을 없애며 문진표로 옮김 2026-12-09)
];
export function runClinic(g, P) {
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
      const x = SYM.find((y) => y.id === id), flu = x.id === 'fever';
      S.dots(2, N);
      S.paid = { sym: x.id, med: x.med, flu };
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

// ------------------------------------------------------------------ IT Help Center (기기 고르기 → 포털 신청 → 학생증 → 받기)
// 학생회관 2층. 노트북 150대·태블릿 15대, 기간 30일 (노트북은 5번 연장해 최대 6개월, 태블릿은 최대 3개월).
//   포털 → IT서비스 신청 → "[학생용] 다기능사무기기 대여"를 신청하고 방문한다 (조사 파일 16-1, cis.uos.ac.kr IT 서비스 안내)
const IT_DEV = [
  { kind: 'laptop', icon: '💻', name: '노트북', n: 150, max: '5번 연장, 최대 6개월' },
  { kind: 'tablet', icon: '📱', name: '태블릿', n: 15, max: '최대 3개월' },
];
export function runITHelp(g, P, due, dueText) {
  const s = g.s;
  return openScene(g, { title: '💻 IT Help Center (학생회관 2층)', theme: 'ithelp', photo: 'data/places/studenthall.jpg', credit: '바탕 사진: 학생회관 · 서울시립대학교' }, (S) => {
    const N = 4;
    let D = null;
    const desk = () => {
      S.dots(0, N);
      S.show(`<div class="cl-desk"><div class="cl-sign">IT Help Center</div><div class="cl-opts">${IT_DEV.map((x) => `<button data-act="dev" data-arg="${x.kind}">${x.icon} ${x.name}<br><small>${x.n}대 · 30일</small></button>`).join('')}</div></div>`, { dev: portal });
      S.say('직원', '어서 오세요. 노트북이나 태블릿 빌리러 오셨어요? 30일 동안 빌려 드려요');
    };
    const portal = (kind) => {
      D = IT_DEV.find((x) => x.kind === kind);
      S.dots(1, N);
      S.show(`<div class="cl-form"><h4>📱 포털 · IT서비스 신청</h4><p class="it-path">포털 › IT서비스 신청 › [학생용] 다기능사무기기 대여</p>
        <dl class="it-rows"><dt>신청자</dt><dd>${esc(s.name)} (${esc(String(s.sid))})</dd><dt>기기</dt><dd>${D.icon} ${D.name}</dd><dt>기간</dt><dd>30일 · 반납 ${esc(dueText)}</dd><dt>연장</dt><dd>${D.max}</dd></dl>
        <div class="fc-row"><button class="go" data-act="apply">📝 신청하기</button></div></div>`, { apply: id });
      S.say('직원', '먼저 포털에서 대여 신청을 해 주셔야 해요. 휴대폰으로 바로 하셔도 돼요');
    };
    const id = () => {
      S.dots(2, N);
      S.show(`<div class="cl-desk"><div class="cl-sign">신청 확인</div><button class="go" data-act="id">${s.inv.idcard ? '🪪 학생증 보여 주기' : '📱 모바일 학생증 QR 보여 주기'}</button></div>`, { id: give });
      S.say('직원', '신청 들어왔네요. 학생증 확인할게요');
    };
    const give = () => {
      S.dots(3, N);
      S.paid = { kind: D.kind, name: D.name, icon: D.icon, due };
      S.show(`<div class="cl-meds"><div class="cl-pill">${D.icon}<b>${D.name}</b><small>반납 ${esc(dueText)}</small></div></div>
        <div class="fc-row"><button class="go" data-act="ok">받기</button></div>`, { ok: () => S.end(S.paid) });
      S.say('직원', `${D.name} 여기 있어요. 연장은 포털에서 하면 되고, 보조배터리도 여기서 빌리면 24시간 무료예요`);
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

// ------------------------------------------------------------------ 동네 맛집 (메뉴판 → 주문 → 먹기 → 계산). 카페는 먼저 결제하고 받는다
export function runDiner(g, P, f, dish) {
  const s = g.s, bar = f.type === 'bar', cafe = f.type === 'cafe', sb = shopBg(P?.id);
  return openScene(g, { title: `${f.icon} ${f.name}`, theme: bar ? 'bar' : cafe ? 'cafe' : 'diner', bg: sb?.bg, credit: sb?.credit }, (S) => {
    let sel = Math.max(0, f.menu.findIndex((m) => m.name === dish));
    const N = 3, m = () => f.menu[sel], ic = (x) => x.icon || f.icon;
    const menu = () => {
      S.dots(0, N);
      S.show(`<div class="menu-board diner"><h4>${esc(f.name)}</h4>${f.kind ? `<small class="mb-kind">${esc(f.kind)}${f.area ? ` · ${esc(f.area)}` : ''}</small>` : ''}
        ${f.menu.map((x, i) => `<button class="mb-item${i === sel ? ' on' : ''}" data-act="sel" data-arg="${i}" ${x.price > s.money ? 'disabled' : ''}><span>${ic(x)}</span><b>${esc(x.name)}</b><em>${won(x.price)}</em></button>`).join('')}
        <button class="go" data-act="order" ${m().price > s.money ? 'disabled' : ''}>주문하기</button></div>`, { sel: (i) => { sel = +i; menu(); }, order: () => (cafe ? payNow() : serve()) });
      S.say('사장님', `어서 오세요!${f.why ? ` <span class="fc-note">${esc(f.why)}</span>` : ''}`);
    };
    const payNow = async () => { S.dots(1, N); await pay(S, m().price, { what: m().name }); if (S.over) return; S.paid = { dish: m().name }; serve(); };
    // 먹기 자리: 가게 종류별 짧은 놀이 (eat_games.js playDiner, 제안서 C). 술집 따르기, 카페 자리·진동벨, 고깃집 불판, 국물 간 맞추기,
    //   비비기, 썰기, 나머지는 먹기 한 번. 결과는 대사 한 줄과 경험치 조금 (xp, game.js 가 준다)
    let xp = 0, tag = '';
    const serve = async () => {
      S.dots(cafe ? 2 : 1, N);
      const r = await playDiner(S, f, { ...m(), icon: ic(m()) }, { touch: !!g.input?.isTouch });
      if (!r || S.over) return;
      ({ xp, tag } = r);
      if (cafe) S.paid = { ...S.paid, xp, tag };
      S.show(`<div class="served${cafe ? '' : ' gone'}"><span>${ic(m())}</span><b>${esc(m().name)}</b></div>
        <div class="fc-row"><button class="go" data-act="next">${cafe ? '👋 잘 마셨습니다' : '💳 계산하러 가기'}</button></div>`, { next: () => (cafe ? S.end(S.paid) : payLater()) });
      S.say('', esc(r.line));
    };
    const payLater = async () => {
      S.dots(2, N); S.paid = { dish: m().name, xp, tag }; // 먹었으니 여기서 나가도 계산은 된다
      S.say('사장님', '맛있게 드셨어요?');
      await pay(S, m().price, { what: m().name });
      if (!S.over) S.end(S.paid);
    };
    menu();
  });
}

// ------------------------------------------------------------------ 운동 (웰니스센터: 학생증 태그 → 기구 고르기 → 초록 칸에서 박자 맞춰 8번 / 운동장: 트랙)
export function runWorkout(g, P) {
  const gym = P.id === 'wellness';
  return openScene(g, { title: gym ? '🏋️ 웰니스센터 피트니스룸' : '🏃 대운동장 트랙', theme: 'gym', photo: gym ? 'data/places/wellness.jpg' : 'data/places/field.jpg', credit: `바탕 사진: ${gym ? '웰니스센터' : '대운동장'} · 서울시립대학교` }, (S) => {
    const MOVES = gym ? [['🏃', '러닝머신', '발 구르기'], ['🏋️', '벤치프레스', '들어 올리기'], ['🦵', '스쿼트', '앉았다 일어나기'], ['🚴', '실내 자전거', '페달 밟기']] : [['🏃', '트랙 달리기 (400m)', '발 맞추기']];
    const N = gym ? 3 : 2;
    const gate = () => {
      S.dots(0, N);
      S.show(`<div class="cl-desk"><div class="cl-sign gym">웰니스센터 출입</div><button class="go" data-act="in">${g.s.inv.idcard ? '🪪 학생증 태그' : '📱 모바일 학생증 QR 태그'}</button></div>`, { in: choose });
      S.say('', '입구 게이트에 학생증을 대고 들어가요');
    };
    const choose = () => {
      S.dots(gym ? 1 : 0, N);
      S.show(`<div class="lg-seats">${MOVES.map(([ic, n], i) => `<button data-act="mv" data-arg="${i}"><span>${ic}</span><b>${n}</b></button>`).join('')}</div>`, { mv: (i) => rhythm(MOVES[i]) });
      S.say('', gym ? '오늘은 뭘 할까요?' : '트랙 한 바퀴 400m. 몸 풀고 달려 볼까요?');
    };
    const rhythm = (mv) => {
      S.dots(N - 1, N);
      const NEED = 8, t0 = performance.now();
      let ok = 0, miss = 0;
      const pos = () => { const p = ((performance.now() - t0) / 900) % 2; return p < 1 ? p : 2 - p; }; // 0 → 1 → 0, 한 번 가는 데 0.9초
      const good = () => { const p = pos(); return p > 0.38 && p < 0.62; };
      window.__fcRh = { pos, good }; // 시험용 (court_games 의 window.__mg 와 같은 쓰임)
      S.show(`<div class="rh"><div class="rh-ic">${mv[0]}</div><div class="rh-bar"><i></i><b></b></div><div class="rh-cnt">0 / ${NEED}</div></div>
        <div class="fc-row"><button class="go" data-act="rep">💪 ${esc(mv[2])}</button></div>`, {
        rep: () => {
          const hit = good(), icEl = S.$('.rh-ic');
          if (hit) ok++; else miss++;
          S.$('.rh-cnt').textContent = `${ok} / ${NEED}`;
          icEl.classList.remove('bump', 'shake'); void icEl.offsetWidth; icEl.classList.add(hit ? 'bump' : 'shake');
          S.say('', hit ? ['좋아요!', '한 번 더!', '자세 좋다', '호흡 유지!'][ok % 4] : '박자가 어긋났어요. 초록 칸에 왔을 때 눌러요');
          if (ok >= NEED) S.end({ move: mv[1], miss });
        },
      });
      S.say('', `막대가 <b>초록 칸</b>에 올 때 눌러요 (Space). ${NEED}번 성공하면 끝`);
      const loop = () => { const b = S.$('.rh-bar b'); if (S.over || !b) return; b.style.left = `${pos() * 100}%`; requestAnimationFrame(loop); };
      loop();
    };
    if (gym) gate(); else choose();
  });
}

// ------------------------------------------------------------------ 열람실 공부 (자리 → 2시간: 뜨는 알림 여섯 개. 딴짓은 치우고 중요한 알림은 확인)
// 제안서 A14: 딴짓 알림 사이에 중요한 알림(교수님 휴강 메일, 팀플 발표 순서)이 섞여 뜬다. 자리·순서는 매번 다르고 하나에 2.5초.
//   알림마다 '치우기'(알림을 누르기)와 '확인' 두 가지라서 보이는 대로 누르면 중요한 알림을 지우게 된다
const ST_BAD = [['🎮', '게임', '에너지가 꽉 찼어요! 지금 접속하세요'], ['🛍️', '쇼핑', '오늘만 90% 할인! 장바구니를 확인하세요'], ['🗣️', '옆자리', '(속닥속닥) 이따 뭐 먹을래?'], ['💬', '단톡방', '안 읽은 메시지 99+'], ['📺', '유튜브', '구독한 채널에 새 영상이 올라왔어요']];
const ST_IMP = [['📧', '교수님 메일', '[공지] 내일 수업은 휴강합니다'], ['👥', '팀플 단톡', '발표 순서가 바뀌었어요. 꼭 확인!']];
const ST_ROW = [[0, [0, 50, 100]], [50, [0, 100]], [100, [0, 50, 100]]]; // 가운데 시계 둘레 세 줄 (줄 y %, 그 줄의 x %). 가운데 줄은 시계 양옆만
// 알림 여섯 개 놀이 (열람실 공부와 카페 카공이 같이 쓴다). bad: 딴짓 알림, must: 중요한 알림 ([그림, 보낸 곳, 내용]). 끝나면 { focus, of }, 중간에 나가면 null
async function focusPops(S, touch, bad, must) {
  const sh = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  const list = sh([...sh(bad).slice(0, 4).map((x) => [...x, 0]), ...must.map((x) => [...x, 1])]); // [그림, 보낸 곳, 내용, 중요?]
  const at = list.map((_, k) => 0.7 + k * 1.6 + Math.random() * 0.4), LIFE = 2.5, total = at[at.length - 1] + LIFE + 0.3;
  const live = [], res = list.map(() => ''), rows = sh(ST_ROW); // 줄을 돌아가며 써서 잇따라 뜬 알림끼리 겹치지 않게
  let got = 0;
  S.show(`<div class="st-focus"><div class="clock"><i class="slow" style="animation-duration:${total}s"></i></div><div class="st-pops"></div><div class="st-prog"><i style="animation-duration:${total}s"></i></div></div>`,
    { pop: (k) => act(+k, 0), ok: (k) => act(+k, 1) },
    (e, down) => { if (!down || (e.key !== ' ' && e.key !== 'Enter')) return false; if (!e.repeat && live.length) act(live[0], e.key === 'Enter' ? 1 : 0); return true; });
  S.say('', `알림이 떠요. 딴짓은 눌러서 치우고, 중요한 알림은 <b>확인</b>${touch ? '' : ' (먼저 뜬 알림부터 Space 치우기 · Enter 확인)'}`);
  window.__mg = { name: 'study', list, live, res, act: (k, ok) => act(k, ok) }; // 시험용 (가게 화면이 닫히면 지운다)
  const pops = S.$('.st-pops');
  const mark = () => { for (const el of pops.querySelectorAll('.kb')) el.classList.remove('kb'); if (!touch && live.length) pops.querySelector(`.p${live[0]}`)?.classList.add('kb'); };
  const gone = (k, cls) => { const el = pops.querySelector(`.p${k}`); el?.classList.add('done', cls); setTimeout(() => el?.remove(), 700); live.splice(live.indexOf(k), 1); mark(); }; // 초록·빨강으로 잠깐 보이고 사라진다
  // ok: 1 = 확인, 0 = 치우기. 딴짓은 치우기, 중요한 알림은 확인이 맞다
  function act(k, ok) {
    if (S.over || res[k] || !live.includes(k)) return;
    const imp = list[k][3], right = ok === imp;
    res[k] = right ? 'ok' : ok ? 'open' : 'drop';
    if (right) got++;
    gone(k, right ? 'hit' : 'miss');
    S.say('', right ? (imp ? `확인! ${esc(list[k][1])} 내용을 메모해 뒀다` : ['치웠다. 다시 집중!', '좋아, 집중!', '휴대폰을 엎어 뒀다'][got % 3]) : imp ? `앗, ${esc(list[k][1])} 알림을 그냥 지웠다…` : `앗, ${esc(list[k][1])} 알림을 열어 버렸다…`);
  }
  const t0 = performance.now();
  for (let k = 0; k < list.length; k++) {
    await wait(Math.max(0, at[k] * 1000 - (performance.now() - t0)));
    if (S.over) return null;
    const [y, xs] = rows[k % 3], x = xs[Math.floor(Math.random() * xs.length)], [ic, who, text] = list[k];
    pops.insertAdjacentHTML('beforeend', `<div class="st-pop p${k}" style="left:${x}%;top:${y}%;translate:-${x}% -${y}%">
      <button type="button" class="sp-x" data-act="pop" data-arg="${k}"><span>${ic}</span><b>${esc(who)}</b><small>${esc(text)}</small></button><button type="button" class="sp-ok" data-act="ok" data-arg="${k}">확인</button></div>`);
    live.push(k); mark();
    setTimeout(() => { // 2.5초 안에 아무것도 안 하면 놓친다
      if (S.over || res[k]) return;
      res[k] = 'miss';
      gone(k, 'miss');
    }, LIFE * 1000);
  }
  await wait(LIFE * 1000 + 300);
  if (S.over) return null;
  const imps = list.map((x, k) => (x[3] ? k : -1)).filter((k) => k >= 0), lost = imps.filter((k) => res[k] !== 'ok');
  S.say('', got >= list.length ? '딴짓은 다 치우고, 중요한 알림도 다 챙겼다!' : lost.length ? `${lost.map((k) => esc(list[k][1])).join('·')} 알림을 놓쳤다… 나중에 다시 봐야지` : '딴짓에 조금 빠졌지만 중요한 알림은 챙겼다');
  await wait(1600);
  return S.over ? null : { focus: got, of: list.length };
}
export function runStudy(g, P) {
  const seat = g.kiosk?.seat?.(), touch = !!g.input?.isTouch;
  return openScene(g, { title: '📚 중앙도서관 열람실', theme: 'lib', photo: 'data/places/libseat.jpg', credit: '바탕 사진: 중앙도서관 · 서울시립대학교' }, (S) => {
    S.dots(0, 2);
    S.show(`<div class="st-desk"><div class="st-lamp"></div><span>📖</span><p>${seat ? `내 자리 ${esc(seat.room)} ${seat.no}번` : '빈자리에 앉았어요'}</p></div>
      <div class="fc-row"><button class="go" data-act="go">📖 공부 시작 (2시간)</button></div>`, { go: focus });
    S.say('', seat ? '발권한 내 자리예요 (경험치 +10)' : '좌석 발권기로 자리를 잡고 오면 경험치 +10');
    async function focus() {
      S.dots(1, 2);
      const r = await focusPops(S, touch, ST_BAD, ST_IMP);
      if (r) S.end(r);
    }
  });
}

// ------------------------------------------------------------------ 카공 (사용자 2026-12-10 아이디어.md "카페 카공" 넣어줘)
// 아이스 아메리카노 한 잔 → 자리 잡기·진동벨 (seatBell, 콘센트 자리) → 네 시간 공부 (열람실과 같은 알림 놀이, 카페 알림) → 얼음만 남은 컵.
//   결제 뒤에 나가면 커피값만 낸다 (S.paid)
const KG_BAD = [['🔔', '진동벨', '(옆 테이블 진동벨이 울려요) 내 번호는 아니에요'], ['🗣️', '옆 테이블', '(소곤소곤) 어제 소개팅 어땠어?'], ['🍰', '진열대', '오늘의 케이크: 딸기 생크림'], ['💬', '단톡방', '안 읽은 메시지 99+'], ['📺', '유튜브', '카공 브이로그 새 영상이 올라왔어요']];
const KG_IMP = [['📧', '교수님 메일', '[공지] 과제 마감이 하루 당겨졌어요'], ['👥', '팀플 단톡', '회의 자료 올렸어요. 오늘 꼭 확인!']];
export function runKagong(g, P, a) {
  const s = g.s, ph = CAFE_PHOTO[P.id], sb = !ph && shopBg(P.id), touch = !!g.input?.isTouch;
  return openScene(g, { title: `💻 카공 · ${P.name}`, theme: 'cafe', photo: ph?.[0], credit: ph ? `바탕 사진: ${ph[1]} · 서울시립대학교` : sb?.credit || '', bg: sb?.bg }, (S) => {
    const N = 4;
    S.dots(0, N);
    S.show(`<div class="menu-board"><h4>MENU</h4><div class="mb-row"><b>아이스 아메리카노</b><span>${won(a.price)}</span></div>
      <div class="mb-sum">카공 입장권 · <b>${won(a.price)}</b></div>
      <button class="go" data-act="order" ${a.price > s.money ? 'disabled' : ''}>주문하기</button></div>`, { order });
    S.say('', '카공의 시작은 아메리카노 한 잔이에요');
    async function order() {
      S.dots(1, N); S.say('바리스타', '아이스 아메리카노 한 잔이요~');
      await pay(S, a.price, { what: 'ICE 아메리카노' });
      if (S.over) return;
      S.paid = { cost: a.price };
      const r = await seatBell(S, { touch, hot: false });
      if (!r || S.over) return;
      S.paid.plug = r.plug;
      S.dots(2, N);
      S.show(`<div class="st-desk"><div class="st-lamp"></div><span>💻</span><p>${r.plug ? '🔌 충전기를 꽂고 노트북을 폈어요' : '🔋 배터리 23%… 콘센트가 없는 자리예요'}</p></div>
        <div class="fc-row"><button class="go" data-act="go">💻 카공 시작 (4시간)</button></div>`, { go: focus });
      S.say('', `${esc(r.line)}${r.plug ? ' (경험치 +10)' : ' · 배터리가 버텨 주면 좋겠어요'}`);
    }
    async function focus() {
      S.dots(3, N);
      const r = await focusPops(S, touch, KG_BAD, KG_IMP);
      if (!r) return;
      S.show(`<div class="st-desk"><div class="st-lamp"></div><span>🧊</span><p>아메리카노 한 잔으로 네 시간 버텼어요</p></div>
        <div class="fc-row"><button class="go" data-act="done">🎒 짐 챙겨 나가기</button></div>`, { done: () => S.end({ ...S.paid, ...r }) });
      S.say('', '컵에는 녹은 얼음만 남았어요. 바리스타와 눈이 마주쳤어요…');
    }
  });
}

// ------------------------------------------------------------------ 중앙도서관 스터디룸 예약 (방·시간 고르기 → 배석기에 학생증 → 확인증 → 입실)
// 팀플 회의 앞 단계 (사용자 2026-12-10 요청: 팀플 회의 전에 스터디룸 예약 화면). story_team.js runTeamMeet 이 부른다.
//   규칙은 중앙도서관 스터디룸 안내 https://library.uos.ac.kr/htmlmanager/service/5270 (2026-12-10 확인): '서울시립대 중앙도서관 좌석관리시스템' 앱으로
//   미리 예약, 06~24시, 1시간 단위·최대 4시간·7일 전부터, 방마다 최소 인원(4인실 2명·6인실 3명·8인실 4명), 시작 10분 전·후에 대표와 최소 인원이
//   자리배석기에 학생증을 찍어야 확정(안 찍으면 예약부도, 3번부터 30일 예약 금지), 취소는 시작 1시간 전까지, 3층 방은 확인증의 네 자리 비밀번호와 *로 연다.
//   3층 노트북실 옆에 4인실 4개·6인실 6개·8인실 3개. 화면 모양은 앱을 본뜨지 않은 게임 그림이다. 오늘 다음 정각부터 세 칸만 고르고, 다른 예약으로 찬 방은 없다고 친다.
// who = { come: 오는 조원 이름, away: 답이 없는 조원 }. 돌려주는 값 { room, hours, wait: 예약 시각까지 남은 분, label } (✕·Esc 면 null: 아무 일도 없다)
const SROOMS = [[4, 2, 4], [6, 3, 6], [8, 4, 3]]; // [몇 인실, 최소 인원, 방 수]
export function runStudyRoom(g, who) {
  const s = g.s, n = who.come.length + 1, touch = !!g.input?.isTouch; // n = 나까지 오는 사람
  const day0 = (t) => Math.floor(t / 1440) * 1440;
  let t1 = Math.ceil(s.t / 60) * 60; // 다음 정각
  if (t1 - day0(t1) < 360) t1 = day0(t1) + 360; // 06시 전이면 그날 06시부터 (스터디룸 06~24시)
  const starts = [t1, t1 + 60, t1 + 120].filter((t) => t - day0(t1) < 1440); // 24시 전에 시작하는 칸만
  const at = (t) => `${Math.floor(t / 1440) > g.day ? '내일 ' : ''}${fmtH((t - day0(t)) / 60)}`;
  return openScene(g, { title: '👥 중앙도서관 스터디룸 예약', theme: 'sroom', photo: 'data/places/studyroom.jpg', credit: '바탕 사진: 중앙도서관 스터디룸 · 서울시립대학교' }, (S) => {
    const N = 3, o = { room: 0, start: 0, hours: 2 }; // 처음 값: 4인실, 가장 이른 칸, 2시간 (예전 회의 길이)
    const okRooms = SROOMS.map((r, i) => i).filter((i) => SROOMS[i][1] <= n);
    const fits = (h) => starts[o.start] + h * 60 <= day0(t1) + 1440; // 24시까지 끝나야
    const label = () => `${SROOMS[o.room][0]}인실 ${at(starts[o.start])}~${fmtH((starts[o.start] + o.hours * 60 - day0(t1)) / 60)}`;
    // 키보드: ← → 시작, ↑ ↓ 방, 1~4 이용 시간, Enter 예약. Tab 으로 옮겨 간 단추는 Enter·Space 로 누른다
    const key = (e, down) => {
      if (!down) return false;
      const k = e.key, f = document.activeElement;
      if ((k === 'Enter' || k === ' ') && f?.dataset?.act && f.dataset.act !== 'book' && f.closest('#fc')) { f.click(); return true; }
      if (k === 'ArrowLeft' || k === 'ArrowRight') o.start = Math.max(0, Math.min(starts.length - 1, o.start + (k === 'ArrowRight' ? 1 : -1)));
      else if (k === 'ArrowUp' || k === 'ArrowDown') o.room = okRooms[(okRooms.indexOf(o.room) + (k === 'ArrowDown' ? 1 : okRooms.length - 1)) % okRooms.length];
      else if (/^[1-4]$/.test(k) && fits(+k)) o.hours = +k;
      else return false;
      form();
      return true;
    };
    const form = () => {
      const f = document.activeElement?.closest?.('#fc [data-arg]'), fa = f && `[data-act="${f.dataset.act}"][data-arg="${f.dataset.arg}"]`; // 다시 그린 뒤에도 Tab 으로 가 있던 단추에 그대로
      while (o.hours > 1 && !fits(o.hours)) o.hours--;
      S.dots(0, N);
      S.show(`<div class="cl-form sr-form"><h4>📱 스터디룸 예약</h4><p class="it-path">중앙도서관 좌석관리시스템 앱 · 포털 아이디로 로그인</p>
        <label>방</label><div class="cl-opts">${SROOMS.map(([k, min, cnt], i) => `<button data-act="room" data-arg="${i}" class="${o.room === i ? 'on' : ''}" ${min > n ? 'disabled' : ''}>${k}인실<small>최소 ${min}명 · 방 ${cnt}개</small></button>`).join('')}</div>
        <label>시작</label><div class="seg">${starts.map((t, i) => `<button data-act="start" data-arg="${i}" class="${o.start === i ? 'on' : ''}">${at(t)}</button>`).join('')}</div>
        <label>이용 시간</label><div class="seg">${[1, 2, 3, 4].map((h) => `<button data-act="hours" data-arg="${h}" class="${o.hours === h ? 'on' : ''}" ${fits(h) ? '' : 'disabled'}>${h}시간</button>`).join('')}</div>
        <dl class="it-rows"><dt>대표</dt><dd>${esc(s.name)}</dd><dt>같이 쓰는 사람</dt><dd>${who.come.map(esc).join(' · ')}</dd><dt>예약</dt><dd>3층 ${label()}</dd></dl>
        <p class="sr-note">1시간 단위, 최대 4시간 · 7일 전부터 예약 · 취소는 시작 1시간 전까지${touch ? '' : '<br>← → 시작 · ↑ ↓ 방 · 1~4 이용 시간 · Enter 예약'}</p>
        <div class="fc-row"><button class="go" data-act="book">예약하기</button></div></div>`, {
        room: (i) => { o.room = +i; form(); }, start: (i) => { o.start = +i; form(); }, hours: (h) => { o.hours = +h; form(); }, book: check,
      }, key);
      if (fa) S.$(fa)?.focus();
      S.say('', `단톡에서 ${esc(who.away)}만 답이 없어요. 나까지 ${n}명이 와요. 방과 시간을 골라 예약해요`);
    };
    const check = () => {
      S.dots(1, N);
      const ppl = [s.name, ...who.come];
      S.show(`<div class="cl-desk"><div class="cl-sign">3층 자리배석기</div><div class="sr-tags">${ppl.map((p, i) => `<span class="t${i}">🪪 ${esc(p)}</span>`).join('')}</div>
        <p class="sr-note">대표를 포함해 ${SROOMS[o.room][1]}명 이상이 학생증을 찍어야 확정돼요. 안 찍으면 노쇼, 3번이면 30일 동안 예약 못 해요</p>
        <button class="go" data-act="tag">🪪 학생증 찍기</button></div>`, {
        tag: async (_, b) => {
          b.disabled = true;
          for (let i = 0; i < ppl.length; i++) { await wait(260); if (S.over) return; S.$(`.t${i}`)?.classList.add('on'); }
          await wait(400);
          if (!S.over) ticket();
        },
      });
      S.say('', `${at(starts[o.start])} 시작이에요. 시작 10분 전·후에 배석기에 학생증을 찍어요`);
    };
    const ticket = () => {
      S.dots(2, N);
      const L = label(), pw = 1000 + Math.floor(Math.random() * 9000);
      S.show(`<div class="cl-meds"><div class="cl-pill sr-pill">🧾<b>3층 ${L}</b><small>비밀번호 ${pw} *</small></div></div>
        <div class="fc-row"><button class="go" data-act="in">🚪 비밀번호 누르고 들어가기</button></div>`, {
        in: () => S.end({ room: `${SROOMS[o.room][0]}인실`, hours: o.hours, wait: Math.max(0, starts[o.start] - s.t), label: L }),
      });
      S.say('', '확정! 확인증의 네 자리 비밀번호와 *를 문 번호판에 눌러요. 예약 시간 전엔 안 열려요');
    };
    form();
  });
}

// ------------------------------------------------------------------ C.C.C 붕어빵 (사용자 2026-12-10 아이디어.md "ccc 붕어빵" 넣어줘, 천막은 ccc_bungeo.js)
// 맛 고르기 → 굽는 동안 이야기 (전국 C.C.C 붕어빵 나눔: 무료, 굽는 5분 남짓 동안 이야기, 데일리굿뉴스 2023-03-08) → 머리부터? 꼬리부터? 한 입
const BG_TASTE = [['팥', '달달한 팥이 꼬리 끝까지 꽉 찼어요'], ['슈크림', '뜨거운 슈크림이 주르륵… 앗 뜨거!']];
export function runBungeo(g, P) {
  return openScene(g, { title: '🐟 C.C.C 붕어빵 나눔', theme: 'cafe', photo: 'data/places/studenthall.jpg', credit: '바탕 사진: 학생회관 · 서울시립대학교' }, (S) => {
    const N = 3;
    let pick = 0;
    const board = () => {
      S.dots(0, N);
      S.show(`<div class="menu-board"><h4>붕어빵</h4>${BG_TASTE.map(([n]) => `<div class="mb-row"><b>🐟 ${n} 붕어빵</b><span>무료</span></div>`).join('')}
        <div class="seg big">${BG_TASTE.map(([n], i) => `<button data-act="taste" data-arg="${i}" class="${pick === i ? 'on' : ''}">${n}</button>`).join('')}</div>
        <button class="go" data-act="get">🐟 하나 받기</button></div>`, { taste: (i) => { pick = +i; board(); }, get: bake });
    };
    board();
    S.say('C.C.C 동아리원', '날 추운데 붕어빵 하나 드시고 가세요! 돈은 안 받아요~');
    async function bake() {
      S.dots(1, N);
      S.show('<div class="st-desk"><div class="st-lamp"></div><span>🐟</span><p>붕어빵 틀에서 노릇노릇 익는 중…</p></div>');
      S.say('C.C.C 동아리원', '굽는 데 5분쯤 걸려요. 기다리는 동안 얘기 좀 해요!');
      await wait(2200);
      if (S.over) return;
      S.say('C.C.C 동아리원', '저희 C.C.C 동아리방은 학생회관 352호예요. 언제든 놀러 와요!');
      await wait(2200);
      if (S.over) return;
      S.dots(2, N);
      S.show(`<div class="st-desk"><div class="st-lamp"></div><span>🐟</span><p>따끈한 ${BG_TASTE[pick][0]} 붕어빵을 받았어요. 어디부터 먹을까요?</p></div>
        <div class="fc-row"><button class="go" data-act="eat" data-arg="1">머리부터</button><button data-act="eat" data-arg="0">꼬리부터</button></div>`, { eat });
      S.say('', '붕어빵은 머리부터 먹나요, 꼬리부터 먹나요?');
    }
    async function eat(h) {
      const head = h === '1';
      S.show(`<div class="st-desk"><div class="st-lamp"></div><span>😋</span><p>${head ? '머리부터 덥석!' : '꼬리부터 바삭!'}</p></div>`);
      S.say('', BG_TASTE[pick][1]);
      await wait(1800);
      if (!S.over) S.end({ taste: BG_TASTE[pick][0], head });
    }
  });
}

// ------------------------------------------------------------------ 서점 아르바이트 (카트의 책 여섯 권을 맞는 칸에 꽂기)
export function runBookJob(g, P) {
  return openScene(g, { title: '📚 학생회관 서점 아르바이트', theme: 'books' }, (S) => {
    const SH = [['전공', '#3d6fb6'], ['교양', '#3d9a6b'], ['수험·어학', '#c0703a']];
    const BOOKS = [['회계원리', 0], ['토익 보카', 2], ['철학의 이해', 1], ['미시경제학', 0], ['한국사능력검정', 2], ['글쓰기의 기초', 1]];
    const at = BOOKS.map(() => -1);
    let pick = -1;
    const draw = () => {
      const left = at.filter((v) => v < 0).length;
      S.dots(left ? 0 : 1, 2);
      S.show(`<div class="bk"><div class="bk-cart">${BOOKS.map(([n], i) => (at[i] >= 0 ? '' : `<button class="bk-book${i === pick ? ' on' : ''}" data-act="book" data-arg="${i}" style="--h:${(i * 47) % 360}">${esc(n)}</button>`)).join('') || '<span class="bk-empty">카트가 비었어요</span>'}</div>
        <div class="bk-shelves">${SH.map(([n, c], j) => `<button data-act="shelf" data-arg="${j}" style="--c:${c}"><b>${n}</b><span>${BOOKS.map(([bn], i) => (at[i] === j ? `<i>${esc(bn)}</i>` : '')).join('')}</span></button>`).join('')}</div></div>
        <div class="fc-row">${left ? '' : '<button class="go" data-act="done">💼 근무 끝 (2시간)</button>'}</div>`, {
        book: (i) => { pick = +i; draw(); S.say('서점 사장님', `<b>${esc(BOOKS[pick][0])}</b>, 어느 칸이지?`); },
        shelf: (j) => {
          if (pick < 0) { S.say('서점 사장님', '카트에서 책부터 골라요'); return; }
          if (BOOKS[pick][1] !== +j) { S.say('서점 사장님', `음… ${esc(BOOKS[pick][0])}는 그 칸이 아니야`); return; }
          at[pick] = +j; pick = -1; draw();
          S.say('서점 사장님', at.every((v) => v >= 0) ? '오늘 정리 끝! 수고했어' : '좋아, 다음 책');
        },
        done: () => S.end({ ok: true }),
      });
    };
    draw();
    S.say('서점 사장님', '새로 들어온 책 정리 좀 부탁해. 책을 누르고 맞는 칸을 눌러');
  });
}
