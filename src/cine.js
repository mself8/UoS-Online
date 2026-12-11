// 장면 연출기: 배봉산 야경(seoulview.js)에서 쓰던 페이드, 검은 띠, 시간·안개 바꾸기, 카메라 연출을 여러 장면이 같이 쓰게 묶었다.
// (사용자 2026-12: "줌인 줌아웃, 화면 전환, 꼭 3인칭이 아니어도 1인칭으로 … 다양하게 시도해줘")
//   시점   3인칭 연출(shot), 1인칭(firstPerson: 내 몸은 숨기고 끌기·방향키로 고개만 돌린다)
//   줌     zoom(fov) — 화각을 좁혀 다가가고 넓혀 물러난다
//   전환   fade(검정·흰색), flash(사진), blink(눈꺼풀), blur·shake(흐림·흔들림), timeLapse(시간 빨리 감기), caption(가운데 큰 글)
//   세트   setPiece(group) — 지도 밖 실내 세트를 연출 동안만 두고 end 에서 치운다 (메모리)
// 대사는 story.js 의 runLines 를 그대로 쓴다. end() 가 시간·안개·화각·내 몸·카메라를 모두 원래대로 돌린다.
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 묶음 안 도형·재질·그림을 버린다. 여럿이 같이 쓰는 재질(userData.shared, 사람 재질 등)과 빌려 온 도형(userData.keep)은 남긴다
export function disposeAll(o) {
  const seen = new Set();
  o.traverse((m) => {
    if (!m.userData.keep) m.geometry?.dispose();
    for (const mt of [].concat(m.material || [])) {
      if (seen.has(mt) || mt.userData.shared) continue;
      seen.add(mt); mt.map?.dispose(); mt.dispose();
    }
  });
}

export class Director {
  constructor(game) {
    this.g = game;
    const root = $('story');
    root.insertAdjacentHTML('beforeend', `
      <div id="st-fade"></div>
      <div id="cn-lids"><i class="top"></i><i class="bot"></i></div>
      <div id="cn-cap" class="hidden"><b></b><small></small></div>`);
    this.playing = false;
    this.tweens = [];
    this.shakeAmp = 0;
    this.t = 0;
  }

  // 연출 시작: 다른 창·목표 글·HUD 를 숨기고 지금 상태를 적어 둔다. hour·fog 를 주면 그동안 바꾼다
  begin({ bars = true, hour = null, fog = null } = {}) {
    const g = this.g, st = g.story, cam = g.cam.camera, f = g.scene?.fog;
    this.playing = true;
    this.saved = { hour: g.viewHour, fog: f && [f.near, f.far], fov: cam.fov, busy: st.busy }; // busy: 이야기 단계 안에서 부르면 끝나도 단계가 이어진다
    // 따릉이: 장면 동안만 내리고 끝나면 다시 태운다 (사용자 2026-12-08 "엠티 갈 때 따릉이 타고 왔는데 갔다 오고는 따릉이 없어져 있대")
    // 따릉이 내리기와 hour·fog 는 바로 어두워지면 화면이 다 덮인 뒤 (fade), 아니면 다음 프레임 (update) 에 한다 (cover).
    //   여기서 바로 바꾸면 어두워지는 동안 자전거가 먼저 사라지고 밤 캠퍼스가 한낮으로 번쩍였다 (사용자 2026-12-10 "한강 컨텐츠 화면 전환 오류", 12-11 번개·팀플 등 모든 장면)
    this.saved.riding = g.player.riding; this.later = { bike: g.player.riding, hour, fog, at: 'frame' };
    g.cineOpen = true; st.busy = true;
    st.hideGoal(); $('prompt')?.classList.add('hidden');
    if (bars) $('st-bars').classList.remove('off');
  }
  cover() {
    const L = this.later, g = this.g, f = g.scene?.fog;
    if (!L) return;
    this.later = null;
    if (L.bike) g.player.setRiding(false);
    if (L.hour != null) g.viewHour = L.hour;
    if (f && L.fog) [f.near, f.far] = L.fog;
  }
  // 연출 끝: 모두 원래대로. 따라가는 카메라는 내 캐릭터 뒤에서 다시 시작한다
  end() {
    const g = this.g, st = g.story, cam = g.cam.camera, f = g.scene?.fog, S = this.saved;
    st.scene = null; this.tick = null;
    this.tweens.length = 0; this.shakeAmp = 0; this.blur(0);
    g.viewHour = S.hour;
    if (f && S.fog) [f.near, f.far] = S.fog;
    if (cam.fov !== S.fov) { cam.fov = S.fov; cam.updateProjectionMatrix(); }
    g.player.obj.visible = true;
    this.later = null;
    if (S.riding) g.player.setRiding(true);
    this.clearSet();
    const h = g.player.heading, p = g.player.pos;
    g.cam.yaw = h + Math.PI; g.cam.pitch = 0.32; g.cam.cur = g.cam.dist;
    // 카메라를 바로 내 캐릭터 뒤로 (다음 프레임 전에 대사 카메라가 지금 자리에서 출발하면 실내 세트(400m 위)에서 내려온다)
    g.cam.target.set(p.x, p.y + 1.6, p.z); g.cam.update(0, { look: { dx: 0, dy: 0 }, zoom: 0 }, p);
    $('st-bars').classList.add('off');
    g.cineOpen = false; st.busy = S.busy; this.playing = false;
    if (st.active() && !S.busy) st.showGoal();
  }

  // 카메라 연출: fn(dt, t) 가 매 프레임 카메라를 놓는다 (t = 이 연출을 시작한 뒤 초)
  shot(fn) {
    let t = 0;
    this.g.story.scene = fn ? (dt) => fn(dt, (t += dt)) : null;
  }
  // 정한 자리에서 정한 곳을 본다. pos·look 이 함수면 매 프레임 t 로 부른다
  frame(pos, look) {
    const cam = this.g.cam.camera, P = new THREE.Vector3(), L = new THREE.Vector3();
    this.shot((dt, t) => {
      P.copy(typeof pos === 'function' ? pos(t) : pos); L.copy(typeof look === 'function' ? look(t) : look);
      cam.position.copy(P); cam.lookAt(L);
    });
  }
  // 1인칭: 눈 자리(pos)에서 yaw(북 기준 방향, 캐릭터 heading 과 같은 뜻)·pitch 로 본다. 내 몸은 숨긴다.
  // look 이면 마우스·손가락 끌기, 방향키·WASD·조이스틱으로 고개를 돌린다 (yawR·pitchR 범위 안에서)
  firstPerson(eye, { yaw = 0, pitch = 0, look = true, yawR = 1.4, pitchR = [-0.55, 0.7] } = {}) {
    const g = this.g, cam = g.cam.camera, inp = g.input, v = new THREE.Vector3();
    g.player.obj.visible = false;
    const fp = this.fp = { eye: eye.clone(), yaw, pitch, dy: 0, dp: 0, look, yawR, pitchR }; // 범위는 도중에 바꿀 수 있다
    this.shot((dt) => {
      if (fp.look) {
        const m = inp.move();
        fp.dy = Math.min(fp.yawR, Math.max(-fp.yawR, fp.dy - inp.look.dx * 0.004 - m.x * dt * 1.3));
        fp.dp = Math.min(fp.pitchR[1], Math.max(fp.pitchR[0], fp.dp - inp.look.dy * 0.003 - m.y * dt * 0.9));
      }
      const h = fp.yaw + fp.dy, p = fp.pitch + fp.dp;
      cam.position.copy(fp.eye);
      cam.lookAt(v.set(fp.eye.x + Math.sin(h) * Math.cos(p), fp.eye.y + Math.sin(p), fp.eye.z + Math.cos(h) * Math.cos(p)));
    });
    return fp;
  }
  // 1인칭 눈을 ms 동안 다른 자리·방향으로 옮긴다 (걸어가기, 앉기). 고개 돌린 것은 천천히 앞으로 돌아온다
  async moveEye(eye, { yaw, pitch, ms = 1500 } = {}) {
    const fp = this.fp, e0 = fp.eye.clone(), y0 = fp.yaw, p0 = fp.pitch, d0 = fp.dy, q0 = fp.dp;
    const dy = yaw == null ? 0 : Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0));
    await this.tween(ms, (k) => {
      fp.eye.lerpVectors(e0, eye, k);
      fp.yaw = y0 + dy * k; if (pitch != null) fp.pitch = p0 + (pitch - p0) * k;
      fp.dy = d0 * (1 - k); fp.dp = q0 * (1 - k);
    });
  }

  // ---------------------------------------------------------- 전환
  fade(on, { color = '#000', ms = 900 } = {}) {
    const el = $('st-fade');
    el.style.background = color; el.style.transitionDuration = `${ms}ms`;
    el.classList.toggle('on', on);
    if (on && this.later) this.later.at = 'fade'; // 다 덮인 뒤에 따릉이 내리기·시각 (begin)
    return wait(ms).then(() => { if (on && this.later?.at === 'fade') this.cover(); });
  }
  async flash() { await this.fade(true, { color: '#fff', ms: 70 }); await this.fade(false, { color: '#fff', ms: 650 }); }
  // 눈 깜빡임: 위아래 눈꺼풀이 닫혔다 열린다. hold 동안 감고 있는다
  async blink({ times = 1, hold = 120 } = {}) {
    const el = $('cn-lids');
    for (let i = 0; i < times; i++) { el.classList.add('shut'); await wait(260 + hold); el.classList.remove('shut'); await wait(320); }
  }
  blur(px) { const c = this.g.renderer?.domElement; if (c) c.style.filter = px ? `blur(${px}px)` : ''; }
  shake(amp) { this.shakeAmp = amp; }
  // 가운데 큰 글 ("2026년 3월 2일 월요일"). ms 뒤 사라진다. ms 가 0 이면 hideCaption 까지 둔다
  async caption(text, { sub = '', ms = 2600 } = {}) {
    const el = $('cn-cap');
    el.querySelector('b').textContent = text; el.querySelector('small').textContent = sub;
    el.classList.remove('hidden', 'out');
    if (!ms) return;
    await wait(ms);
    await this.hideCaption();
  }
  async hideCaption() { const el = $('cn-cap'); el.classList.add('out'); await wait(700); el.classList.add('hidden'); }
  // 하룻밤 넘기기 (집·본가에서 자고 아침, commute.js·uoslife.js): 화면을 덮고, 덮인 동안 fn(시간 넘기기)을 한 뒤 가운데 큰 글로 날짜를 보이고 걷는다
  async overnight(fn) {
    const g = this.g, d0 = g.day;
    this.begin({ bars: false });
    await this.fade(true, { ms: 900 });
    fn();
    await this.caption(g.day > d0 ? '다음 날 아침' : '아침', { sub: g.dateText(), ms: 1800 });
    this.end();
    await this.fade(false, { ms: 900 });
  }

  // ---------------------------------------------------------- 줌·시간
  zoom(fov, ms = 900) {
    const cam = this.g.cam.camera, f0 = cam.fov;
    return this.tween(ms, (k) => { cam.fov = f0 + (fov - f0) * k; cam.updateProjectionMatrix(); });
  }
  timeLapse(h0, h1, ms) { return this.tween(ms, (k) => { this.g.viewHour = (h0 + (h1 - h0) * k) % 24; }, (k) => k); }
  // ms 동안 fn(0→1). 기본은 부드럽게 출발·도착
  tween(ms, fn, ease = (k) => k * k * (3 - 2 * k)) {
    return new Promise((done) => this.tweens.push({ t: 0, ms, fn, ease, done }));
  }

  // ---------------------------------------------------------- 세트
  // 실내 세트는 연출 동안만 장면에 둔다. end(또는 clearSet)에서 도형·재질·그림을 모두 버린다
  // hideWorld: 막힌 실내 세트면 바깥 캠퍼스를 그리지 않는다 (안 보이는데 그리던 삼각형 수백만 개. 해·하늘빛은 그대로)
  // keepSky: 캠퍼스는 숨겨도 하늘(world.makeSky)은 그린다. 지도 밖 바깥 세트(승강장, 펜션 등)
  setPiece(obj, { hideWorld = false, keepSky = false } = {}) {
    this.clearSet(); this.set = obj; this.g.scene.add(obj);
    if (hideWorld) {
      this.hidden = this.g.scene.children.filter((c) => c !== obj && c.visible && !c.isLight && !c.isCamera && !(keepSky && c.material?.uniforms?.sunDir));
      for (const c of this.hidden) c.visible = false;
    }
    return obj;
  }
  clearSet() {
    for (const c of this.hidden || []) c.visible = true;
    this.hidden = null;
    const o = this.set;
    if (!o) return;
    this.set = null;
    o.parent?.remove(o);
    disposeAll(o);
  }

  // 매 프레임 (game.update 에서 story.update 다음): 진행 중 tween, 흔들림, 세트 안 움직임(tick)
  update(dt) {
    if (this.later?.at === 'frame') this.cover(); // 어두워지지 않고 시작한 장면은 바로 (begin)
    if (this.playing && this.tick) this.tick(dt);
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const w = this.tweens[i];
      w.t += dt * 1000;
      const k = Math.min(1, w.t / w.ms);
      w.fn(w.ease(k));
      if (k >= 1) { this.tweens.splice(i, 1); w.done(); }
    }
    if (this.playing && this.shakeAmp) {
      this.t += dt;
      const c = this.g.cam.camera, a = this.shakeAmp, t = this.t;
      c.position.x += Math.sin(t * 7.3) * a * 0.05; c.position.y += Math.sin(t * 9.1 + 1) * a * 0.04;
      c.rotation.z += Math.sin(t * 5.7 + 2) * a * 0.01;
    }
  }
}
