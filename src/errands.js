// 교내 심부름 2 (구현계획 E '교내 주요 시설 심부름'): 무인 증명서 발급기, 우편취급국, 학생서비스센터 장학 창구.
// 조사(/workspace/uos-online-research/info/campus_errands.md, 2026-12-07):
//   무인 증명서 발급기: 학생회관 2층 학생서비스센터 앞, 미래관 1층 로비. 24시간. 국·영문 한 통 600원, 카드·휴대폰 결제 (학교 안내, 2026-11-10)
//   서울시립대학교우편취급국: 자연과학관 1층, 평일 09~18시. 보통 편지 500원, 등기 2,900원(2026-07-01 고시), 창구 소포(3kg·80cm 이하) 2,700원 (인터넷우체국 요금표)
//   학생서비스센터·장학팀: 학생회관 2층 (학생이 서류를 내러 가장 많이 가는 곳)
// 발급기 화면은 좌석 발권기(kiosk.js)와 같은 #ks 틀을 쓴다.
import { wait } from './cine.js';
import { DEPT_OFFICES } from './professors_data.js';

const $ = (id) => document.getElementById(id);
const won = (n) => `₩${n.toLocaleString('ko-KR')}`;
const CERTS = [
  { id: 'enroll', name: '재학증명서', lang: '국문' }, { id: 'enrollE', name: '재학증명서', lang: '영문' },
  { id: 'grade', name: '성적증명서', lang: '국문' }, { id: 'gradeE', name: '성적증명서', lang: '영문' },
];
export const CERT_FEE = 600;
export const POST = [
  { id: 'letter', icon: '✉️', name: '보통 편지', price: 500, desc: '규격 편지 한 통' },
  { id: 'reg', icon: '📮', name: '등기 편지', price: 2900, desc: '보통 500원 + 등기 2,400원. 받는 사람 서명까지 확인' },
  { id: 'parcel', icon: '📦', name: '소포', price: 2700, desc: '3kg·80cm 이하 창구 일반소포' },
];
export const postOpen = (g) => g.mainTurn('post') || (g.weekday < 5 && g.hour >= 9 && g.hour < 18); // 주 퀘스트 차례면 언제든 (game.mainTurn)

// 무인 증명서 발급기
export function openCert(g, where) {
  const s = g.s;
  if (openCert.on) return;
  openCert.on = true; g.overlayOpen = true;
  let root = $('ks');
  if (!root) { document.body.insertAdjacentHTML('beforeend', '<div id="ks" class="hidden"></div>'); root = $('ks'); }
  root.classList.remove('hidden');
  const st = { step: 'card', pick: null, n: 1 };
  const screen = () => {
    const c = CERTS.find((x) => x.id === st.pick);
    if (st.step === 'card') return `<h3>증명서 자동발급기 <small>${where}</small></h3><div class="ks-card"><div class="ks-qr"></div><p>학생증(모바일 학생증 QR)을<br>아래 리더에 대 주세요.</p></div>
      <button class="big" data-card="1">📱 모바일 학생증 대기</button><p class="ks-note">24시간 · 국문·영문 한 통 ${won(CERT_FEE)} · 카드·휴대폰 결제</p>`;
    if (st.step === 'pick') return `<h3>발급할 증명서 <small>${s.name} · ${s.sid}</small></h3><div class="ks-rooms">${CERTS.map((x) => `<button data-pick="${x.id}"${x.id.startsWith('enroll') && g.mainTurn('cert') ? ' class="guide-main"' : ''}><b>${x.name}</b><small>${x.lang}</small><span>${won(CERT_FEE)}</span></button>`).join('')}</div>`;
    if (st.step === 'count') return `<h3>${c.name} (${c.lang}) <small>부수를 고르세요</small></h3><div class="ks-rooms">${[1, 2, 3].map((n) => `<button data-n="${n}" ${s.money < CERT_FEE * n ? 'disabled' : ''}><b>${n}부</b><small>${n === 1 ? '장학 서류 한 곳' : '여러 곳에 낼 때'}</small><span>${won(CERT_FEE * n)}</span></button>`).join('')}</div>
      <div class="ks-row" style="margin-top:12px"><button data-back="1" class="gray">이전</button></div>`;
    if (st.step === 'pay') return `<h3>결제 <small>${c.name} ${st.n}부</small></h3><div class="ks-card"><div class="ks-qr" style="background:linear-gradient(135deg,#1d4f91,#5aa0e6)"></div><p>카드를 투입구에 꽂거나<br>휴대폰을 리더에 대 주세요.<br><b>${won(CERT_FEE * st.n)}</b></p></div><button class="big" data-pay="1">💳 결제하기</button>`;
    if (st.step === 'print') return '<h3>발급 중…</h3><div class="ks-card"><p>🖨️ 증명서를 인쇄하고 있어요.<br>위조 방지 무늬를 찍는 중…</p></div>';
    return `<h3>발급 완료</h3><div class="ks-ticket"><b>${c.name} (${c.lang}) ${st.n}부</b><span>아래 출력구에서 꺼내 가세요. 발급번호는 인터넷으로 진위 확인을 할 수 있어요.</span></div>
      <button class="big" data-close="1">확인</button>`;
  };
  const render = () => { root.innerHTML = `<div class="ks-box"><div class="ks-top">UOS · 증명서 자동발급기</div><div class="ks-scr">${screen()}</div><div class="ks-reader"></div><button class="ks-x" data-close="1">✕ 닫기 (Esc)</button></div>`; };
  const close = () => {
    root.classList.add('hidden'); root.removeEventListener('click', click); removeEventListener('keydown', key, true);
    openCert.on = false; g.overlayOpen = false; g.refreshHUD(); g.save();
  };
  const click = async (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.close) return close();
    if (d.card) st.step = 'pick';
    else if (d.pick) { st.pick = d.pick; st.step = 'count'; }
    else if (d.n) { st.n = +d.n; st.step = 'pay'; }
    else if (d.back) st.step = 'pick';
    else if (d.pay) {
      st.step = 'print'; render();
      await wait(1300);
      s.money -= CERT_FEE * st.n;
      const key = st.pick.startsWith('grade') ? 'certGrade' : 'cert';
      s.inv[key] = (s.inv[key] || 0) + st.n;
      g.advance(5); s.flags.cert = true;
      g.emit('action', { type: 'cert', what: st.pick });
      st.step = 'done';
    }
    render();
  };
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (e.key === 'Enter' || e.key === ' ') { const b = root.querySelector('button.big'); if (b) { e.preventDefault(); b.click(); } }
    e.stopImmediatePropagation();
  };
  root.addEventListener('click', click);
  addEventListener('keydown', key, true);
  render();
}

// 우편취급국 창구 (자연과학관 1층)
export function openPost(g) {
  const s = g.s, open = postOpen(g);
  const body = `<p>서울시립대학교우편취급국 · 자연과학관 1층 · 평일 09~18시</p>${open ? '' : '<p class="muted">지금은 문을 닫았어요.</p>'}<p class="muted small">요금: 2026-07-01 고시(편지·등기), 인터넷우체국 요금표(소포)</p>`;
  g.modal('📮 우편취급국', body, POST.map((o) => ({
    label: `${o.icon} ${o.name}`, sub: `${won(o.price)} · ${o.desc}`, disabled: !open || s.money < o.price, guide: o.id === 'reg' ? ['post'] : null, // 퀘스트는 등기 (노란 테)
    onClick: () => {
      s.money -= o.price; g.advance(10);
      if (o.id === 'reg' && (s.inv.cert || 0) > 0) { s.inv.cert--; g.toast('📮 재학증명서를 등기로 부쳤어요. 등기번호로 배달을 확인할 수 있어요', 'good'); }
      else g.toast(`${o.icon} ${o.name}을 부쳤어요 (${won(o.price)})`, 'good');
      g.emit('action', { type: 'post', what: o.id });
      g.refreshHUD(); g.save();
    },
  })));
}

// 우리 학과 사무실 (사용자 2026-12-10 "과마다 학과 사무실이 다를텐데 그거 반영해서 넣어줘", docs/아이디어.md 심부름 장소 '학과사무실'):
//   학과마다 건물·호실이 다르다 (professors_data.js DEPT_OFFICES). 그 건물 F 창에 단추와 카드(placeinfo.js 'office:학과')가 생긴다 (game.deptButtons).
//   평일 09~18시, 점심 12~13시 쉼. 주 퀘스트 '새내기 행정 투어' 칸이 남았으면 언제든 (game.mainTurn)
export function officeOf(g) {
  const dept = g.deptName(), [place, where] = DEPT_OFFICES[dept];
  return { dept, place, where, key: `office:${dept}` };
}
export function officeAction(g, P, a) {
  const o = officeOf(g), h = g.hour, open = g.mainTurn('deptoffice') || (g.weekday < 5 && h >= 9 && h < 18 && !(h >= 12 && h < 13));
  return { label: a.label, sub: open ? `${o.where} · 학사 문의·서류 내기 · 10분` : '평일 09~18시 (점심 12~13시 쉼)', disabled: !open, onClick: () => {
    g.advance(10);
    g.toast(`📁 ${o.dept} 사무실(${o.where})에 들러 인사했어요. 장학금·복수전공 같은 학과 일은 여기서 물어봐요`, 'good');
    g.emit('action', { type: 'deptoffice', place: P.id }); // 주 퀘스트 '새내기 행정 투어'
    g.sendCard(o.key); // 정송윤 선배 개인톡 카드 (한 번)
    g.refreshHUD(); g.save();
  } };
}
