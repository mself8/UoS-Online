// 이야기 퀘스트: 여러 단계로 된 장(章), 대화 연출(위아래 검은 띠, 자막, 말하는 사람을 비추는 카메라),
// 장 시작·단계 완료·장 완료 화면, 휴대폰 메시지. 내용(인물, 단계, 대사)은 story_freshman.js(1장), story_bobyak.js(2장) 에 있다.
// 어느 장을 돌릴지는 지금 본 퀘스트의 goal.story 로 정한다. 진행 기록(s.story)은 지금 장 하나만 갖고, 새 장이 시작되면 새로 만든다.
// game.js 는 몇 군데에서 이 파일을 부른다: emit → onEvent, talkTo → talk, update → update, start → begin.
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { disposeAll } from './cine.js';
import { CAST, CHAPTER as FRESHMAN } from './story_freshman.js';
import { CHAPTER as BOBYAK } from './story_bobyak.js';
import { CHAPTER as CEREMONY } from './story_ceremony.js';

const CHAPTERS = { [CEREMONY.id]: CEREMONY, [FRESHMAN.id]: FRESHMAN, [BOBYAK.id]: BOBYAK };
// 받침 따라 과/와 (동기 관계 알림)
const gwa = (w) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '과' : '와');

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 목표 문구의 [강조] 를 색 글자로
const mark = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<b>$1</b>');
const plain = (s) => String(s).replace(/\[([^\]]+)\]/g, '$1');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPE_SPEED = 45; // 자막 글자 속도 (글자/초)

export class Story {
  constructor(game) {
    this.g = game;
    this.actors = new Map(); // id → people.list 항목 (x, z, ch, …)
    this.busy = false;       // 대화나 화면이 진행 중
    this.ff = false;         // 빨리 감기: 대사·고르기·카드를 기다리지 않는다 (개발자 모드, game.js devSkip)
    this.cine = null;        // 지금 대화: { line, shown, done, resolve, choice }
    this.shot = null;        // 카메라 목표 { pos, look }
    this.scene = null;       // 정해진 카메라 연출 함수 (dt) — 배봉산 야경(seoulview.js)처럼 사람을 비추지 않는 장면
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.buildDOM();
  }

  // ---------------------------------------------------------- 준비
  buildDOM() {
    if (!document.querySelector('link[href$="story.css"]')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = './src/story.css';
      document.head.appendChild(l);
    }
    const root = document.createElement('div');
    root.id = 'story';
    root.innerHTML = `
      <div id="st-bars" class="off"><i class="top"></i><i class="bot"></i></div>
      <div id="st-sub" class="hidden">
        <div class="st-line"><b id="st-name"></b><span id="st-text"></span></div>
        <div id="st-choices"></div>
        <div id="st-hint"><kbd>Space</kbd>다음</div>
      </div>
      <div id="st-card" class="hidden"></div>
      <div id="st-done" class="hidden"></div>
      <div id="st-goal" class="hidden"></div>
      <div id="st-phone" class="hidden"></div>
      <div id="st-end" class="hidden"></div>`;
    document.body.appendChild(root);
    $('st-sub').addEventListener('click', (e) => { if (!e.target.closest('button')) this.advance(); });
  }

  // main.js 가 인물(People)과 이름표가 생긴 뒤에 부른다
  attach(people, addLabel) {
    this.people = people;
    for (const [id, def] of Object.entries(CAST)) {
      let a = people.list.find((p) => p.id === id);
      if (!a) { // 이야기에만 나오는 인물: 처음엔 숨겨 둔다
        const ch = makeCharacter({ ...def.look, shadows: true });
        ch.root.visible = false;
        people.group.add(ch.root);
        a = { id, name: def.name, talk: [], ch, x: 1e9, z: 1e9, base: 0, t: Math.random() * 6, story: true };
        people.list.push(a);
        addLabel(def.name, 'npc', () => [a.x, this.g.world.terrain.heightAt(a.x, a.z) + 2.25, a.z], 45);
      }
      a.home = [a.x, a.z, a.base];
      this.actors.set(id, a);
    }
    this.label = (id) => [...document.querySelectorAll('#labels .lbl.npc')].find((el) => el.textContent === this.actors.get(id)?.name);
  }

  get ch() { return CHAPTERS[this.g.s && this.g.mainQuest()?.goal.story] || FRESHMAN; }
  get st() { return this.g.s.story; }
  get step() { return this.st?.ch === this.ch.id ? this.ch.steps[this.st.step] : undefined; }
  active() {
    const q = this.g.s && this.g.mainQuest();
    return !!(q && q.goal.story === this.ch.id && this.st && !this.st.done);
  }
  ensureState() {
    const s = this.g.s;
    if (s.story?.ch !== this.ch.id && CHAPTERS[this.g.mainQuest()?.goal.story]) s.story = null; // 새 장
    s.story ||= { ch: this.ch.id, step: 0, learned: [], flags: {}, started: false, done: false, walk0: 0, meals0: 0 };
  }

  // 게임 시작(새로 입학, 이어하기) 때
  begin() {
    if (!this.g.s) return false;
    this.ensureState();
    if (!this.active()) { this.placeCast(null); return false; }
    if (!this.st.started) {
      this.st.started = true;
      this.st.walk0 = this.g.s.stats.walk; this.st.meals0 = this.g.s.stats.meals;
      this.placeCast(this.step);
      this.stage();
      (this.ch.opening ? this.ch.opening(this.ctx()) : this.titleCard()).then(() => this.enterStep()); // opening: 장 첫 연출 (입학식)
    } else this.enterStep();
    return true;
  }

  // ---------------------------------------------------------- 인물 세우기
  spotOf(where, i) {
    const g = this.g;
    if (Array.isArray(where)) return where;
    if (where === 'college') { // 방금 수업 들은 건물 (없으면 내 학과 건물)
      const P = g.placeById[this.st.flags.classPlace] || g.placeById[this.st.flags.lastPlace];
      return P ? g.offsetSpot(P, 6, 11, 0.9 + i * 1.3) : null;
    }
    const P = g.placeById[where];
    return P ? g.offsetSpot(P, 6, 11, 0.4 + i * 1.3) : null;
  }
  placeCast(step) {
    let i = 0;
    for (const [id, a] of this.actors) {
      const where = step?.cast?.[id];
      const at = where ? this.spotOf(where, i++) : null;
      if (at) this.moveActor(a, at[0], at[1], at[2] ?? a.base, true); // [x, z, 바라보는 방향]
      else if (a.story) this.moveActor(a, 1e9, 1e9, 0, false);
      else this.moveActor(a, a.home[0], a.home[1], a.home[2], true);
    }
    this.refreshLabels();
  }
  moveActor(a, x, z, face, visible) {
    a.x = x; a.z = z; a.base = face ?? a.base;
    a.ch.root.visible = visible;
    if (visible) a.ch.root.position.set(x, this.g.world.groundAt(x, z), z);
  }
  // 장 소품 (입학식 부스 등): 장이 진행 중인 동안만 세운다. ch.stage(ctx) 는 THREE 묶음을 돌려준다
  stage() {
    if (this.stageOf === this.ch.id || !this.ch.stage || !this.active()) return;
    this.clearStage();
    this.stageOf = this.ch.id;
    this.stageObj = this.ch.stage(this.ctx());
    this.g.scene.add(this.stageObj);
  }
  clearStage() {
    const o = this.stageObj;
    this.stageObj = null; this.stageOf = null;
    if (!o) return;
    o.parent?.remove(o);
    disposeAll(o);
  }
  refreshLabels() {
    const t = this.step?.target, tgt = this.active() && typeof t === 'string' && t.startsWith('npc:') ? t.slice(4) : null; // 목표는 좌표 [x, z] 일 수도 있다
    for (const id of this.actors.keys()) this.label(id)?.classList.toggle('quest', id === tgt);
  }

  // ---------------------------------------------------------- 단계
  enterStep() {
    const step = this.step;
    if (!step) return this.finishChapter();
    this.placeCast(step);
    this.stage();
    this.showGoal();
    this.g.refreshHUD();
    if (step.phone && !this.st.flags[`phone_${step.id}`]) {
      this.st.flags[`phone_${step.id}`] = true;
      setTimeout(() => this.phone(step.phone), 900);
    }
    if (step.already?.(this.ctx())) this.finishStep(true); // 이미 해 둔 일 (예: 수강신청을 먼저 했다)
    this.g.save();
  }
  onEvent(ev, info) {
    if (!this.active() || this.busy) return;
    if (ev === 'action' && info?.place) this.st.flags.lastPlace = info.place;
    if (ev === 'action' && info?.type === 'class') this.st.flags.classPlace = info.place;
    const on = this.step?.on;
    if (on?.action && ev === 'action' && info?.type === on.action && (!on.place || info.place === on.place) && (!on.ok || on.ok(this.g))) this.finishStep(); // ok: 더 따질 조건 (첫 수강신청 9학점)
  }
  // 이야기 인물에게 말을 걸면 true (game.talkTo 가 기본 대사를 건너뛴다)
  talk(pp) {
    if (!this.active()) return pp.story; // 이야기가 끝난 뒤 이야기 인물은 숨어 있다
    if (this.busy) return true; // 대사·장면 중엔 F 로 다른 대화 창을 열지 않는다 (노란 원 자동 말 걸기와 같은 프레임에 F 가 들어오면 자막과 대화 창이 같이 떴다)
    const step = this.step, lines = step.talk?.[pp.id];
    if (lines) {
      this.play(lines, pp.id).then(() => { if (step.on?.talk === pp.id) this.finishStep(); });
      return true;
    }
    const idle = step.idle?.[pp.id] || CAST[pp.id]?.idle;
    if (idle && (pp.story || step.cast?.[pp.id])) { this.play([{ who: pp.id, text: idle }], pp.id); return true; }
    return false;
  }
  // quiet: 이미 해 둔 일이라 뒤 대사 없이 넘어간다
  async finishStep(quiet = false) {
    if (this.busy) return;
    const step = this.step;
    this.busy = true;
    this.hideGoal();
    await wait(400);
    await this.untilFree();
    if (step.cine && !quiet) await step.cine(this.ctx(), this); // 단계 연출 (사진 찍기, 입학식 …)
    if (step.after && !quiet) await this.play(step.after);
    if (step.bond) this.bond(step.bond);
    if (step.learn) this.st.learned.push(this.text(step.learn.text)); // 학과마다 다른 글은 (ctx) => 문자열 (1장 교수님 인사)
    if (step.reward?.xp) this.g.gainXP(step.reward.xp);
    step.done?.(this.ctx());
    this.st.step++;
    this.g.save();
    await this.doneCard(step);
    this.busy = false;
    this.enterStep();
  }

  // ---------------------------------------------------------- 대화 연출
  ctx() {
    const g = this.g, s = g.s;
    return { g, s, name: s.name, dept: g.deptName(), flags: this.st.flags };
  }
  text(t) { return typeof t === 'function' ? t(this.ctx()) : t; }

  // lines: [{ who, text }, { choice: [{ label, lines, set }] }, { phone }] / focus: 처음 비출 인물 id
  // 다른 창(식단표, 학생증, 시간표, 지도)이 닫힐 때까지 기다린다
  async untilFree() { while (this.g.modalOpen || this.g.mapOpen || this.g.overlayOpen) await wait(150); }
  async play(lines, focus) {
    const wasBusy = this.busy;
    this.busy = true;
    await this.untilFree();
    this.g.cineOpen = true;
    this.hideGoal();
    $('prompt').classList.add('hidden');
    this.camPos.copy(this.g.cam.camera.position);
    this.camLook.copy(this.g.cam.target);
    $('st-bars').classList.remove('off');
    await wait(250);
    $('st-sub').classList.remove('hidden');
    await this.runLines(lines, focus);
    $('st-sub').classList.add('hidden');
    $('st-bars').classList.add('off');
    this.endShot();
    await wait(300);
    this.g.cineOpen = false;
    this.busy = wasBusy;
    if (this.active() && !wasBusy) this.showGoal();
  }
  async runLines(lines, focus) {
    let last = focus;
    for (const L of lines) {
      if (L.if && !L.if(this.ctx())) continue;
      if (L.set) Object.assign(this.st.flags, L.set);
      if (L.bond) this.bond(L.bond);
      if (L.choice) {
        const opt = await this.ask(L.choice);
        if (opt.set) Object.assign(this.st.flags, opt.set);
        if (opt.set?.teamRole) this.g.s.flags.teamRole = opt.set.teamRole; // 팀플 역할은 장이 바뀌어도 남는다 (story_team.js meetState)
        if (opt.bond) this.bond(opt.bond);
        if (opt.lines) await this.runLines(opt.lines, last);
        continue;
      }
      if (L.phone) { this.phone(L.phone); continue; }
      const who = L.who || last;
      if (who !== 'me') last = who;
      this.frame(who === 'me' ? 'me' : who, last);
      await this.say(who, this.text(L.text));
    }
  }
  say(who, text) {
    if (this.ff) return Promise.resolve();
    const me = who === 'me', def = CAST[who];
    const sub = $('st-sub'), name = $('st-name');
    name.textContent = me ? this.g.s.name : def?.name || who || ''; // CAST 에 없는 화자는 이름 그대로 (사회자, 총장님 …)
    name.style.color = me ? '' : def?.tint || '';
    sub.classList.toggle('me', me);
    sub.classList.add('typing');
    sub.classList.remove('asking');
    if (!me && def && this.st && !this.st.flags[`met_${who}`]) { this.st.flags[`met_${who}`] = true; this.introCard(def); } // 이야기 밖(번개 모임)에서도 부른다
    $('st-choices').innerHTML = '';
    $('st-hint').classList.remove('hidden');
    return new Promise((resolve) => { this.cine = { text, shown: 0, resolve }; $('st-text').textContent = ''; });
  }
  ask(options) {
    if (this.ff) return Promise.resolve(options[0]);
    $('st-hint').classList.add('hidden');
    $('st-sub').classList.add('asking');
    const box = $('st-choices');
    box.innerHTML = '';
    return new Promise((resolve) => {
      options.forEach((o, i) => {
        const b = document.createElement('button');
        b.className = 'btn';
        b.innerHTML = `<kbd>${i + 1}</kbd>${esc(this.text(o.label))}`;
        b.onclick = () => { this.cine = null; box.innerHTML = ''; $('st-sub').classList.remove('asking'); resolve(o); };
        box.appendChild(b);
      });
      this.cine = { choice: options.length };
    });
  }
  advance() {
    if (this.endOK) { const f = this.endOK; this.endOK = null; return f(); } // 장 완료 화면의 계속하기
    const c = this.cine;
    if (!c || c.choice) return;
    if (c.shown < c.text.length) { c.shown = c.text.length; $('st-text').textContent = c.text; $('st-sub').classList.remove('typing'); return; }
    this.cine = null;
    c.resolve();
  }

  // 카메라: 말하는 사람을 듣는 사람 어깨 너머로 비춘다. 'me' 면 반대로
  frame(who, other) {
    const p = this.g.player.pos, a = this.actors.get(who === 'me' ? other : who);
    if (!a || a.x > 1e8) { this.shot = null; return; }
    const ah = new THREE.Vector3(a.x, this.g.world.groundAt(a.x, a.z) + 1.5, a.z);
    const ph = new THREE.Vector3(p.x, p.y + 1.5, p.z);
    const [spk, lis] = who === 'me' ? [ph, ah] : [ah, ph];
    // 듣는 사람이 말하는 사람을 바라보게 (플레이어만 돌린다)
    this.g.player.heading = Math.atan2(a.x - p.x, a.z - p.z);
    const fwd = new THREE.Vector3().subVectors(lis, spk).setY(0).normalize();
    const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const W = this.g.world;
    let pos = null;
    for (const sgn of [1, -1]) {
      const c = lis.clone().addScaledVector(fwd, 2.0).addScaledVector(side, 1.05 * sgn).setY(lis.y + 0.25);
      const hit = W.isBlocked(c.x, c.z, 0.3);
      if (!(hit && !hit.water && c.y < hit.top + 0.5) && c.y > W.terrain.heightAt(c.x, c.z) + 0.4) { pos = c; break; }
    }
    if (!pos) pos = spk.clone().lerp(lis, 0.5).addScaledVector(side, 4).setY(spk.y + 2.5); // 둘 다 막히면 옆에서 넓게
    const look = spk.clone().lerp(lis, 0.2);
    this.shot = { pos, look };
  }
  endShot() {
    // 따라가는 카메라가 지금 카메라 자리에서 출발해 원래 거리로 부드럽게 물러나게 한다
    const cam = this.g.cam, t = cam.target, c = cam.camera.position;
    const d = Math.max(1.2, c.distanceTo(t));
    cam.yaw = Math.atan2(c.x - t.x, c.z - t.z);
    cam.pitch = Math.min(0.9, Math.max(-0.1, Math.asin((c.y - t.y) / d)));
    cam.cur = d;
    this.shot = null;
  }

  // 매 프레임 (game.update 끝에서): 자막 글자, 카메라, 키
  update(dt) {
    const c = this.cine, inp = this.g.input;
    if (c && !c.choice && c.shown < c.text.length) {
      c.shown = Math.min(c.text.length, c.shown + dt * TYPE_SPEED);
      $('st-text').textContent = c.text.slice(0, Math.floor(c.shown));
      if (c.shown >= c.text.length) $('st-sub').classList.remove('typing');
    }
    // 도착하면 끝나는 단계 (on.near: [x, z, 반지름])
    const near = this.step?.on?.near;
    if (near && !this.busy && !this.g.cineOpen && !this.g.modalOpen && this.active()) {
      const p = this.g.player.pos;
      if (Math.hypot(p.x - near[0], p.z - near[1]) < near[2]) this.finishStep();
    }
    if (this.g.cineOpen) {
      if (c?.choice) { for (let i = 1; i <= c.choice; i++) if (inp.consume(String(i))) $('st-choices').children[i - 1]?.click(); }
      else if (this.g.s?.name === '개발자' && inp.consume('enter')) { this.ff = true; this.g.devQueued = true; this.advance(); } // 개발자 모드: 엔터 = 이 장면 빨리 감고 퀘스트 건너뛰기
      else if (inp.consume(' ') || inp.consume('enter')) this.advance(); // 넘기기는 Space·Enter 만 (사용자 2026-12-07)
      if (this.scene) this.scene(dt);
      else if (this.shot) {
        const k = 1 - Math.exp(-dt * 3.5);
        if (this.camPos.distanceToSquared(this.shot.pos) > 3600) this.camPos.copy(this.shot.pos); // 60m 넘게 떨어져 있으면 날아오지 않고 바로
        this.camPos.lerp(this.shot.pos, k);
        this.camLook.lerp(this.shot.look, k);
        const cam = this.g.cam.camera;
        cam.position.copy(this.camPos);
        cam.lookAt(this.camLook);
      }
    }
  }

  // 동기 관계 (s.bonds): 같이 한 일마다 친한 정도가 오른다. 가방(I)에서 볼 수 있다
  bond(map) {
    const s = this.g.s, B = (s.bonds ||= {});
    for (const [id, n] of Object.entries(map)) {
      B[id] = (B[id] || 0) + n;
      const nm = CAST[id]?.name;
      if (nm) this.g.toast(`💛 ${gwa(nm)} 조금 더 친해졌어요`, 'good bond');
    }
  }

  // ---------------------------------------------------------- 화면
  showGoal() {
    const step = this.step;
    if (!step || !this.active()) return this.hideGoal();
    const el = $('st-goal');
    el.innerHTML = mark(this.text(step.goal));
    el.className = String(step.target).startsWith('npc:') ? 'npc' : ''; // 사람 목표는 하늘색, 장소는 노랑
    clearTimeout(this.goalT);
    this.goalT = setTimeout(() => el.classList.add('out'), 6000);
  }
  hideGoal() { clearTimeout(this.goalT); $('st-goal').classList.add('hidden'); }
  // 오른쪽 퀘스트 칸 (game.refreshHUD)
  hud() {
    const step = this.step;
    if (!step) return null;
    return { title: `${this.ch.title} (${this.st.step + 1}/${this.ch.steps.length})`, desc: plain(this.text(step.goal)), sub: step.title };
  }
  target() {
    const t = this.step?.target;
    if (!t) return null;
    if (Array.isArray(t)) return t; // 좌표 [x, z]
    if (t.startsWith('npc:')) { const a = this.actors.get(t.slice(4)); return a && a.x < 1e8 ? [a.x, a.z] : null; }
    return t; // 'place:…', 'college', 'prof' 는 game.targetPos 가 푼다
  }

  async titleCard() {
    this.busy = true; this.g.cineOpen = true;
    $('st-bars').classList.remove('off');
    await this.card(() => $('st-bars').classList.add('off'));
    this.g.cineOpen = false; this.busy = false;
  }
  // 장 제목 (장 첫 연출 opening 이 카메라를 움직이는 동안에도 쓴다). onOut: 사라지기 시작할 때
  async card(onOut) {
    if (this.ff) { onOut?.(); return; }
    const el = $('st-card');
    el.innerHTML = `<small>${esc(this.ch.kicker)}</small><h1>${esc(this.ch.title)}</h1><p>${esc(this.ch.sub)}</p>`;
    el.classList.remove('hidden', 'out');
    await wait(3200);
    el.classList.add('out');
    onOut?.();
    await wait(700);
    el.classList.add('hidden');
  }
  async doneCard(step) {
    if (this.ff) return;
    const el = $('st-done');
    const n = this.ch.steps.indexOf(step) + 1;
    el.innerHTML = `<small>단계 완료 · ${n}/${this.ch.steps.length}</small><b>${esc(step.title)}</b>${step.learn ? `<p><span>알게 된 것</span>${esc(this.text(step.learn.text))}</p>` : ''}`;
    el.classList.remove('hidden', 'out');
    await wait(step.learn ? 5600 : 4200); // 사용자 2026-12-08 "지금보다 한 2초 더 유지" (예전 3.6초·2.2초)
    el.classList.add('out');
    await wait(500);
    el.classList.add('hidden');
  }
  introCard(def) {
    const el = $('st-intro') || Object.assign(document.createElement('div'), { id: 'st-intro' });
    if (!el.parentNode) $('story').appendChild(el);
    el.innerHTML = `<b>${esc(def.name)}</b><small>${esc(def.intro || def.role || '')}</small>`;
    el.style.borderColor = def.tint || '';
    el.className = '';
    clearTimeout(this.introT);
    this.introT = setTimeout(() => { el.className = 'out'; }, 3200);
  }
  // head: 단톡방 알림 (chat.js) — 방 이름을 위에, 보낸 사람을 글 앞에. 아니면 개인 메시지라 단톡방의 개인 메시지 칸에도 남긴다
  phone(m) {
    const el = $('st-phone'), def = CAST[m.from], text = this.text(m.text), who = esc(def?.name || m.from);
    el.innerHTML = m.head
      ? `<div class="st-ph-head"><b>${esc(m.head)}</b><small>단톡방 · 지금</small></div><p><b class="st-ph-who" style="color:${def?.tint || ''}">${who}</b> ${esc(text)}</p>`
      : `<div class="st-ph-head"><b>${who}</b><small>메시지 · 지금</small></div><p>${esc(text)}</p>${m.place ? '<em class="st-ph-more">📍 눌러서 사진·이용 절차 보기</em>' : ''}`;
    if (!m.head) this.g.chat?.dm(m.from, text, m.place ? { place: m.place } : undefined); // place: 장소 카드 (placeinfo.js)
    el.onclick = () => { if (this.g.chat?.c && !this.g.cineOpen) this.g.chat.open(m.head ? 'room' : `dm:${m.from}`); };
    el.classList.remove('hidden', 'out');
    clearTimeout(this.phoneT);
    this.phoneT = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.classList.add('hidden'), 500); }, m.ms || 9000);
  }
  async finishChapter() {
    const g = this.g, s = g.s, st = this.st;
    if (st.done) return;
    this.busy = true; g.cineOpen = true;
    const walked = Math.max(0, s.stats.walk - st.walk0), meals = Math.max(0, s.stats.meals - st.meals0);
    const met = Object.keys(CAST).length;
    const r = this.ch.reward || {};
    const el = $('st-end');
    const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
    el.innerHTML = `<div class="st-end-box">
      <small>${esc(this.ch.title)}</small><h2>${esc(this.ch.kicker)} 완료</h2>
      <div class="st-stats">${row('걸은 거리', walked >= 1000 ? (walked / 1000).toFixed(1) + 'km' : Math.round(walked) + 'm')}${this.ch.stats ? this.ch.stats(this.ctx()).map(([k, v]) => row(k, v)).join('') : row('먹은 학식', `${meals}번`) + row('새로 만난 사람', `${met}명`)}${row('알게 된 것', `${st.learned.length}개`)}</div>
      <h3>알게 된 것</h3><ol>${st.learned.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <p class="st-reward"><span>보상</span><b>${r.xp ? `+${r.xp} XP` : ''}</b></p>
      <button id="st-end-ok"><kbd>Space</kbd>계속하기</button></div>`;
    el.classList.remove('hidden');
    await new Promise((res) => { this.endOK = res; $('st-end-ok').onclick = () => { this.endOK = null; res(); }; });
    el.classList.add('hidden');
    st.done = true;
    if (r.xp) g.gainXP(r.xp);
    g.cineOpen = false; this.busy = false;
    this.placeCast(null);
    this.clearStage();
    g.completeQuest();
  }
}
