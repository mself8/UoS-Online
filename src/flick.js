// 끌어 쏘기 도움 함수 (docs/game_proposals_1209.md §6): 당구(A9)·자유투(A10)·하늘못 동전(B1)이 같이 쓴다.
//   손가락·마우스로 끌었다 놓으면 방향과 힘이 한 번에 정해진다. 끈 길이가 힘, 끈 쪽이 방향.
//   pull: 당구처럼 뒤로 당긴 반대쪽으로 쏜다. 아니면 민 쪽으로 (위로 밀어 던지기)
//   키보드: ← → 방향, ↑ ↓ 힘, Space·Enter 쏘기, Esc 그만 (Esc·✕ 는 flick 이 받는다)
//   aim: 화면 위쪽이 0, 시계 방향이 + (라디안). lim 을 주면 ±lim 안에서만 돌고, 아래로 끌면 쏘지 않는다 (도로 내리면 취소)
//   power: 0 ~ 1. 화면 짧은 변의 40% 를 끌면 1

export function aimer({ pull = false, aim = 0, power = 0.5, lim = Math.PI } = {}) {
  const fit = (a) => (lim < Math.PI ? Math.max(-lim, Math.min(lim, a)) : Math.atan2(Math.sin(a), Math.cos(a)));
  const f = {
    aim: fit(aim), power, drag: null,
    // 누름: 첫 손가락·마우스(primary)면 늘 새로 끈다 (손 뗀 것을 놓쳐도 막히지 않게). 끄는 중 두 번째 손가락은 무시
    down(x, y, id = 0, primary = true) { if (!f.drag || primary) f.drag = { x0: x, y0: y, x, y, id, ok: false, len: Math.max(120, Math.min(innerWidth, innerHeight) * 0.4) }; },
    // 끄는 중: 12px 넘게 끌었으면 방향·힘을 바꾼다. 끄는 중이면 true (다시 그린다)
    move(x, y, id = 0) {
      const d = f.drag;
      if (!d || d.id !== id) return false;
      d.x = x; d.y = y;
      const s = pull ? -1 : 1, dx = (x - d.x0) * s, dy = (y - d.y0) * s, L = Math.hypot(dx, dy);
      d.ok = L >= 12 && (lim >= Math.PI || dy < 0);
      if (d.ok) { f.aim = fit(Math.atan2(dx, -dy)); f.power = Math.min(1, L / d.len); }
      return true;
    },
    // 손을 뗐다: 쏠 만큼 끌었으면 true
    up(id = 0) { const d = f.drag; if (!d || d.id !== id) return false; f.drag = null; return d.ok; },
    key(k) {
      if (k === 'left' || k === 'right') f.aim = fit(f.aim + (k === 'left' ? -0.035 : 0.035));
      else if (k === 'up' || k === 'down') f.power = Math.max(0.05, Math.min(1, f.power + (k === 'up' ? 0.05 : -0.05)));
      else return false;
      return true;
    },
  };
  return f;
}

// 3D 장면용: 화면 전체를 끄는 판으로 덮고 위에 제목·안내·힘 막대·✕ 를 둔다. onAim(f): 방향·힘이 바뀔 때마다 (장면 안 안내선)
// 쏘면 { aim, power }, Esc·✕ 면 null. 시험용: 기다리는 동안 window.__mg = f (f.shoot(), f.quit())
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
export function flick({ title, hint, onAim, ...opts }) {
  document.exitPointerLock?.();
  const f = aimer(opts), el = document.createElement('div');
  el.id = 'fl';
  el.innerHTML = `<div class="fl-top"><b>${title}</b><span>${hint}</span><i class="fl-pw"><i></i></i><button class="fl-x" title="그만하기">✕</button></div>`;
  document.body.appendChild(el);
  const bar = el.querySelector('.fl-pw i'), show = () => { bar.style.width = `${Math.round(f.power * 100)}%`; onAim?.(f); };
  return new Promise((done) => {
    let over = false;
    const end = (r) => { if (over) return; over = true; window.removeEventListener('keydown', kd, true); el.remove(); if (window.__mg === f) window.__mg = null; done(r); };
    f.shoot = () => end({ aim: f.aim, power: f.power });
    f.quit = () => end(null);
    const kd = (e) => {
      if (e.code === 'Escape') f.quit();
      else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) f.shoot(); }
      else if (f.key(KEYS[e.code])) show();
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', kd, true);
    el.querySelector('.fl-x').addEventListener('click', f.quit);
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('.fl-top')) return; el.setPointerCapture?.(e.pointerId); f.down(e.clientX, e.clientY, e.pointerId, e.isPrimary); });
    el.addEventListener('pointermove', (e) => { if (f.move(e.clientX, e.clientY, e.pointerId)) show(); });
    el.addEventListener('pointerup', (e) => { if (f.up(e.pointerId)) f.shoot(); });
    el.addEventListener('pointercancel', () => { f.drag = null; });
    window.__mg = f;
    show();
  });
}
