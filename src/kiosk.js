// 중앙도서관 좌석 발권기 (구현계획 E: "중앙도서관 좌석 발권", 시험기간 도서관 "좌석 발권과 연장 규칙(시간 지나면 자리 반납)").
// 기계는 '화면 속 화면': 키오스크 틀 안에 화면만 크게. 학생증 대기 → 열람실 고르기 → 자리 고르기 → 배정표.
// 규칙은 중앙도서관 안내(2026 열람)를 따른다: 한 번 6시간, 3번 연장(최대 18시간), 게이트를 나가고 90분이 지나면 자동 반납.
// 열람실: 3층 0dB(집중열람실 500석)·0ZONE(공존열람실 388석) 06~24시(홀수일·짝수일로 번갈아 24시간), 노트북실 50석 24시간.
// 화면 모양과 자리 배치는 실제 기계·열람실을 본뜬 것이 아니라 게임 그림이다. 빈자리 수도 게임 값(시각·시험 기간에 따라)이다.
import { examWeek } from './events.js';

const $ = (id) => document.getElementById(id);
const hm = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const HOURS = 360, EXT = 3, AWAY = 90;
const ROOMS = [
  { id: '0dB', name: '0dB 집중열람실', floor: '3층', seats: 500, open: (h, day) => (h >= 6 && h < 24) || day % 2 === 1, hours: '06~24시 (홀수일은 24시간)', cols: 20 },
  { id: '0ZONE', name: '0ZONE 공존열람실', floor: '3층', seats: 388, open: (h, day) => (h >= 6 && h < 24) || day % 2 === 0, hours: '06~24시 (짝수일은 24시간)', cols: 20 },
  { id: 'nb', name: '노트북실', floor: '3층', seats: 50, open: () => true, hours: '24시간', cols: 10 },
];
const h32 = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

// 지금 차 있는 비율 (게임 값): 낮 2~5시에 가장 붐비고, 시험 기간엔 거의 꽉 찬다
function busy(g, room) {
  const h = g.minuteOfDay / 60, peak = Math.exp(-((h - 15) ** 2) / 18);
  const base = examWeek(g.day) ? 0.7 + 0.28 * peak : 0.15 + 0.55 * peak;
  return Math.min(0.99, base * (room.id === 'nb' ? 1.08 : 1));
}

export class Kiosk {
  constructor(game) { this.g = game; }
  // 지금 내 자리 (시간이 지났거나, 게이트를 나가고 90분이 지나면 반납)
  seat() {
    const g = this.g, L = g.s.libSeat;
    if (!L) return null;
    if (g.s.t >= L.until || (L.out != null && g.s.t - L.out > AWAY)) { g.s.libSeat = null; g.toast(`🪑 도서관 자리(${L.room} ${L.no}번)가 ${L.out != null && g.s.t - L.out > AWAY ? '자리를 비운 지 90분이 지나' : '시간이 다 돼'} 자동 반납됐어요`); return null; }
    return L;
  }
  // 도서관 근처를 떠나고 돌아온 때를 기록 (game.update 가 부른다, 1초에 한 번)
  update(dt) {
    const g = this.g, L = g.s.libSeat;
    if (!L || (this.acc = (this.acc || 0) + dt) < 1) return;
    this.acc = 0;
    const P = g.placeById.lib, p = g.player.pos, near = P?.spot && Math.hypot(P.spot[0] - p.x, P.spot[1] - p.z) < 60;
    if (near) L.out = null; else if (L.out == null) L.out = g.s.t;
    this.seat();
  }

  open() {
    const g = this.g, s = g.s;
    if (this.on) return;
    this.on = true; g.overlayOpen = true;
    let root = $('ks');
    if (!root) { document.body.insertAdjacentHTML('beforeend', '<div id="ks" class="hidden"></div>'); root = $('ks'); }
    root.classList.remove('hidden');
    const st = { step: s.libSeat ? 'mine' : 'card', room: null, pick: null };
    const h = g.minuteOfDay / 60;
    const taken = (room) => { // 자리마다 찼는지 (같은 날·같은 시각 칸이면 같은 그림)
      const k = busy(g, room), slot = `${g.day}:${Math.floor(g.minuteOfDay / 30)}:${room.id}`;
      return Array.from({ length: room.seats }, (_, i) => (h32(`${slot}:${i}`) % 1000) / 1000 < k);
    };
    const screen = () => {
      const L = this.seat();
      if (st.step === 'mine' && L) {
        return `<h3>내 좌석</h3><div class="ks-ticket"><b>${L.room} ${L.no}번</b><span>${hm(L.from)} ~ ${hm(L.until)} (남은 시간 ${Math.max(0, Math.floor((L.until - s.t) / 60))}시간 ${Math.max(0, Math.round((L.until - s.t) % 60))}분)</span><span>연장 ${L.ext}/${EXT}번</span></div>
          <p class="ks-note">연장하면 지금부터 다시 6시간. 게이트를 나가고 90분이 지나면 자동 반납돼요.</p>
          <div class="ks-row"><button data-ext="1" ${L.ext >= EXT ? 'disabled' : ''}>연장하기</button><button data-ret="1" class="gray">반납하기</button></div>`;
      }
      if (st.step === 'card' || (st.step === 'mine' && !L)) {
        return `<h3>중앙도서관 좌석 배정</h3><div class="ks-card"><div class="ks-qr"></div><p>학생증(모바일 학생증 QR)을<br>아래 리더기에 대 주세요</p></div>
          <button data-card="1" class="big">📇 학생증 대기</button>`;
      }
      if (st.step === 'room') {
        return `<h3>열람실을 고르세요</h3><div class="ks-rooms">${ROOMS.map((r) => {
          const open = r.open(h, g.day), free = open ? taken(r).filter((x) => !x).length : 0;
          return `<button data-room="${r.id}" ${open && free ? '' : 'disabled'}><b>${r.name}</b><small>${r.floor} · ${r.hours}</small><span class="${free < r.seats * 0.1 ? 'red' : ''}">${open ? `잔여 ${free} / ${r.seats}` : '지금은 닫혀 있어요'}</span></button>`;
        }).join('')}</div><p class="ks-note">이용 시간 6시간 · 연장 3번까지 (최대 18시간)</p>`;
      }
      if (st.step === 'map') {
        const r = ROOMS.find((x) => x.id === st.room), t = taken(r);
        return `<h3>${r.name} <small>빈자리를 눌러 고르세요</small></h3><div class="ks-map" style="grid-template-columns:repeat(${r.cols},1fr)">${t.map((x, i) =>
          `<button data-seat="${i + 1}" class="${x ? 'x' : ''}${st.pick === i + 1 ? ' on' : ''}" ${x ? 'disabled' : ''}>${i + 1}</button>`).join('')}</div>
          <div class="ks-row"><button data-back="1" class="gray">이전</button><button data-ok="1" ${st.pick ? '' : 'disabled'}>${st.pick ? `${st.pick}번 배정` : '자리를 고르세요'}</button></div>`;
      }
      return '';
    };
    const render = () => {
      root.innerHTML = `<div class="ks-box"><div class="ks-top">UOS LIBRARY · 좌석배정기</div><div class="ks-scr">${screen()}</div><div class="ks-reader"></div>
        <button class="ks-x" data-close="1">✕ 닫기 (Esc)</button></div>`;
    };
    const close = () => {
      root.classList.add('hidden'); root.removeEventListener('click', click); window.removeEventListener('keydown', key, true);
      this.on = false; g.overlayOpen = false; g.refreshHUD(); g.save();
    };
    const click = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const d = b.dataset;
      if (d.close) return close();
      if (d.card) st.step = 'room';
      else if (d.room) { st.room = d.room; st.pick = null; st.step = 'map'; }
      else if (d.seat) st.pick = +d.seat;
      else if (d.back) st.step = 'room';
      else if (d.ok) {
        const r = ROOMS.find((x) => x.id === st.room);
        s.libSeat = { room: r.name, no: st.pick, from: s.t, until: s.t + HOURS, ext: 0, out: null };
        g.toast(`🪑 ${r.name} ${st.pick}번 배정! ${hm(s.t + HOURS)}까지 · 공부하면 경험치 +10`, 'good');
        g.emit('action', { type: 'libseat' });
        st.step = 'mine';
      } else if (d.ext) { const L = this.seat(); if (L && L.ext < EXT) { L.ext++; L.until = s.t + HOURS; g.toast(`🪑 ${hm(L.until)}까지 연장했어요 (${L.ext}/${EXT})`); } }
      else if (d.ret) { s.libSeat = null; g.toast('🪑 자리를 반납했어요. 다음 사람을 위해 잘했어요!'); return close(); }
      render();
    };
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (e.key === 'Enter' || e.key === ' ') { const b = root.querySelector('button.big, [data-ok]:not([disabled])'); if (b) { e.preventDefault(); b.click(); } }
      e.stopImmediatePropagation();
    };
    root.addEventListener('click', click);
    window.addEventListener('keydown', key, true);
    render();
  }
}
