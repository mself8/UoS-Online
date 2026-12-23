// 처음 조작 익히기 (사용자 2026-12-09 "처음에 조작법 가이드도 더 구체적으로 해줘 하나하나 플레이하면서 직접 만져볼 수 있게? (맨 처음 퀘스트에 넣어도 좋을 듯)", "alt 키도 넣어줘").
// 프롤로그 첫 단계(대강당 앞 부스의 정송윤 선배에게 말 걸기) 동안 화면 위 카드가 조작을 하나씩 알려 주고, 해내면 ✅ 하고 다음으로 넘어간다.
// 순서: 걷기 → 마우스로 둘러보기 → Alt 둘러보기 → V 1인칭 → 달리기 → 점프 → 지도 → 길 자동 따라가기(선배에게) → F 로 선배에게 말 걸기.
// 휴대폰은 조이스틱·단추로 알려 주고 Alt·V 단계는 뺀다. 건너뛰기 단추가 있고, 끝내거나 건너뛰면 s.flags.tut 에 적어 다시 뜨지 않는다 (game.js update → tick)
const STEPS = [
  { id: 'walk', key: 'W A S D', text: 'W A S D 키로 걸어 보세요', touch: '화면 왼쪽을 끌어 걸어 보세요', need: 4 },
  { id: 'look', key: '마우스', text: '화면을 한 번 클릭하고 마우스를 움직여 방향을 바꿔 보세요 (Esc 를 누르면 마우스가 풀려요)', touch: '화면 오른쪽을 끌어 둘러보세요', need: 1.2 },
  { id: 'alt', key: 'Alt', text: 'Alt 를 누른 채 마우스를 움직이면 걷는 방향은 그대로 두고 둘러봐요 (맥은 option)', desk: true, need: 0.8 },
  { id: 'fp', key: 'V', text: 'V 를 누르면 1인칭으로 봐요. 한 번 더 눌러 돌아와 보세요', desk: true }, // 사용자 2026-12-10 "v키도 처음 튜토리얼에 넣어줘"
  { id: 'run', key: 'Shift', text: 'Shift 를 누른 채 걸으면 달려요', touch: '오른쪽 아래 [달리기]를 켜고 걸어 보세요', need: 1.2 },
  { id: 'jump', key: 'Space', text: 'Space 로 점프해 보세요', touch: '오른쪽 아래 [점프]를 눌러 보세요' },
  { id: 'map', key: 'M', text: 'M 으로 지도를 열고, 한 번 더 눌러 닫아 보세요', touch: '오른쪽 위 작은 지도를 눌러 지도를 열고, 다시 닫아 보세요' },
  { id: 'auto', key: 'G', text: 'G 를 누르면 노란 길을 따라 선배에게 자동으로 뛰어가요', touch: '오른쪽 둥근 메뉴 단추를 누르고 [길 따라가기]를 누르면 노란 길을 따라 선배에게 자동으로 뛰어가요' },
  { id: 'talk', key: 'F', text: '선배 앞에서 F 를 눌러 말을 걸어 보세요', touch: '선배 앞에서 오른쪽 아래 F 단추를 눌러 보세요' },
];
const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export class Tutorial {
  constructor(g) { this.g = g; this.i = -1; this.el = null; }
  get steps() { return this.g.input.isTouch ? STEPS.filter((x) => !x.desk) : STEPS; }
  tick(dt) {
    const g = this.g, s = g.s, st = g.story;
    if (!s || s.flags.tut != null) return;
    const step = st.step;
    // 프롤로그 첫 단계가 지났으면 (이어 하는 저장, 또는 먼저 선배에게 말을 걸었다) 끝
    if (st.ch.id !== 'ceremony' || (step && step.id !== 'welcome')) return this.i < 0 ? void (s.flags.tut = 0) : this.finish();
    const busy = g.cineOpen || g.modalOpen || st.busy || !!document.querySelector('.dg-hud'); // 시간 재는 칸(후문던전·대동제 준비·따릉이 경주)이 같은 자리에 뜨면 숨는다
    if (this.i < 0) { if (step && !busy) this.start(); return; }
    this.el.classList.toggle('hidden', busy);
    if (this.doneT > 0) { if ((this.doneT -= dt) <= 0) this.next(); return; }
    const S = this.steps[this.i], T = this.T, p = g.player, cam = g.cam, mv = g.input.move();
    if (S.id === 'walk' && g.input.enabled && Math.hypot(mv.x, mv.y) > 0.3 && !g.autoOn && p.moved < 5) T.v += p.moved;
    if (S.id === 'look' || S.id === 'alt') { const d = angle(cam.yaw, T.yaw); T.yaw = cam.yaw; if ((S.id === 'alt') === !!cam.free) T.v += d; }
    if (S.id === 'run' && p.running) T.v += dt;
    if (S.id === 'jump' && !p.onGround && p.vy > 0) T.v = 1;
    if (S.id === 'map') { if (g.mapOpen) T.open = true; else if (T.open) T.v = 1; }
    if (S.id === 'fp') { if (cam.fp) T.on = true; else if (T.on) T.v = 1; } // 켰다가 다시 끄면
    if (S.id === 'auto' && g.autoOn) T.v = 1;
    const prog = Math.min(1, T.v / (S.need || 1));
    this.el.querySelector('.tut-bar i').style.width = `${Math.round(prog * 100)}%`;
    if (prog >= 1) { this.doneT = 0.9; this.el.classList.add('done'); this.el.querySelector('.tut-t').textContent = '잘했어요!'; }
  }
  start() {
    const el = this.el = document.createElement('div');
    el.id = 'tut'; el.className = 'panel';
    el.innerHTML = '<div class="tut-top"><b>조작 익히기</b><span class="tut-n"></span><button class="tut-skip">건너뛰기</button></div><div class="tut-row"><kbd class="tut-k"></kbd><span class="tut-t"></span></div><div class="tut-bar"><i></i></div>';
    el.querySelector('.tut-skip').onclick = () => { this.g.s.flags.tut = 'skip'; this.close(); this.g.save(); };
    document.getElementById('hud').appendChild(el);
    this.i = -1; this.next();
  }
  next() {
    this.i++; this.doneT = 0;
    const L = this.steps, S = L[this.i];
    if (!S) return; // 마지막(말 걸기)은 선배와 이야기가 끝나 첫 단계가 넘어가면 tick 이 finish
    this.T = { v: 0, yaw: this.g.cam.yaw };
    const el = this.el, touch = this.g.input.isTouch;
    el.classList.remove('done');
    el.querySelector('.tut-n').textContent = `${this.i + 1} / ${L.length}`;
    el.querySelector('.tut-k').textContent = touch ? { walk: '왼쪽 끌기', look: '오른쪽 끌기', run: '달리기', jump: '점프', map: '지도', auto: '메뉴', talk: 'F' }[S.id] : S.key;
    el.querySelector('.tut-t').textContent = touch ? S.touch : S.text;
    el.querySelector('.tut-bar').classList.toggle('hidden', S.id === 'talk');
  }
  finish() {
    this.g.s.flags.tut = 1;
    this.close();
    this.g.toast(`🎮 조작 익히기 끝! ${this.g.input.isTouch ? '메뉴는 오른쪽 둥근 단추에' : '단축키는 화면 왼쪽 아래 줄에'} 늘 있어요`, 'good');
  }
  close() { this.el?.remove(); this.el = null; this.i = -1; }
}
