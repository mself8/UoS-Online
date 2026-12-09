// 효과음 (몰입감, 사용자 2026-12-09 "웅 다 좋은 듯"): 소리 파일 없이 브라우저 소리(Web Audio)로 그 자리에서 만든다 (배경 음악 bgm.js 와 같은 방식).
// 발소리(보도·잔디·계단·눈), 단추 누름, 문, 엘리베이터 '띵', 먹기, 레벨 업, 금색 알림 종소리, 사진 셔터, 따릉이 벨, 수업 종, 대동제 불꽃 '펑'.
// 배경 음악과 AudioContext 하나를 같이 쓴다: 아이폰 사파리는 첫 터치 안에서 깨운 컨텍스트만 소리를 내고, 여럿이면 무겁다.
// 브라우저는 사용자가 한 번 누르기 전엔 소리를 못 내니 첫 누름에 깨운다. ⚙️ 메뉴 '🔊 효과음'으로 끄고 켠다 (localStorage uos.sfx, 처음엔 켜짐)
import { seasonState } from './season.js';

const KEY = 'uos.sfx';
const VOL = 0.9; // 효과음 전체 크기 (소리마다 최고 크기는 아래에서 따로)

// ------------------------------------------------------------ 함께 쓰는 AudioContext
let ctx = null;
const wants = []; // 소리를 내는 쪽(배경 음악, 효과음)마다 '지금 켜져 있나'
export function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}
export function wantAudio(fn) { wants.push(fn); }
const wanted = () => wants.some((f) => f());
// 아무도 소리를 안 내면 컨텍스트를 쉬게 한다 (배경 음악·효과음 둘 다 꺼짐)
export function idleAudio() { if (ctx && !wanted()) ctx.suspend(); }
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (wanted()) ctx.resume(); });

// ------------------------------------------------------------ 소리 재료
// 흰 잡음 1초 (발소리·바람·빗소리가 같이 쓴다)
function noiseBuffer(c) {
  const n = c.sampleRate, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
// 불꽃 타닥거림: 드문드문 찍힌 짧은 딸깍 (22kHz 로 1.2초, 한 번 만든다)
function crackleBuffer(c) {
  const sr = 22050, n = Math.floor(sr * 1.2), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
  for (let k = 0; k < 70; k++) {
    const at = Math.floor((0.05 + Math.random() ** 0.7 * 1.05) * sr), len = 30 + Math.floor(Math.random() * 60), a = 0.4 + Math.random() * 0.6;
    for (let i = 0; i < len && at + i < n; i++) d[at + i] += (Math.random() * 2 - 1) * a * (1 - i / len);
  }
  return b;
}
// 소리 하나 = 노드 몇 개. env: 0에서 peak 로 a초 만에 올라 d초 동안 사라진다
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
const jit = (v, r) => v * (1 + (Math.random() * 2 - 1) * r); // ±r 만큼 흔들기 (같은 소리가 되풀이돼도 덜 기계적으로)

// 사인·세모 같은 음 하나: f0 에서 f1 로 미끄러지며 (f1 없으면 그대로)
function tone(c, out, t, { type = 'sine', f0, f1 = 0, glide = 0.05, a = 0.005, peak, d }) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
  o.connect(g); g.connect(out); env(g, t, a, peak, d);
  o.start(t); o.stop(t + a + d + 0.05);
}
// 잡음 한 토막을 거르개에 걸어서: kind 'bandpass' 등, f 가운데 주파수, q
function hiss(c, out, buf, t, { kind = 'bandpass', f, q = 1, a = 0.003, peak, d, f1 = 0 }) {
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), len = a + d + 0.05;
  s.buffer = buf;
  fl.type = kind; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + a + d);
  s.connect(fl); fl.connect(g); g.connect(out); env(g, t, a, peak, d);
  s.start(t, Math.random() * Math.max(0, buf.duration - len), len); // 잡음 1초 가운데 아무 데서나
}
// 종소리: 기본음 + 어긋난 배음 (금속 느낌)
function bell(c, out, t, f, peak, d, parts = [[1, 1], [2.76, 0.35], [5.4, 0.12]]) {
  for (const [m, k] of parts) tone(c, out, t, { f0: f * m, a: 0.004, peak: peak * k, d: d / Math.sqrt(m) });
}

// ------------------------------------------------------------ 소리들 (c, out, t, 재료, 옵션)
// 크기: 배경 음악은 최고 -11·평균 -26 dBFS 쯤 (시험 창에서 잼). 발소리는 최고 -28 dBFS 안팎, 단추 -26, 알림·종 -21~-24, 불꽃 바로 아래 -20
const SOUNDS = {
  // 발소리. surf: pave(보도블록) · grass(잔디) · stone(계단·단) · snow(쌓인 눈) · wet(비에 젖은 포장·계단)
  step(c, out, t, R, { surf = 'pave', run = false, vol = 1 }) {
    const v = 0.85 * vol * (run ? 1.25 : 1) * jit(1, 0.2);
    if (surf === 'grass') {
      hiss(c, out, R.noise, t, { f: jit(2600, 0.25), q: 0.6, a: 0.012, peak: 0.05 * v, d: run ? 0.08 : 0.11 });
      tone(c, out, t, { f0: 85, f1: 60, glide: 0.04, peak: 0.025 * v, d: 0.05 });
    } else if (surf === 'snow') { // 뽀드득: 짧은 잡음 알갱이 몇 개
      for (let k = 0; k < 4; k++) hiss(c, out, R.noise, t + k * 0.022 + Math.random() * 0.012, { f: jit(1900, 0.3), q: 0.9, a: 0.002, peak: 0.08 * v * (1 - k * 0.15), d: 0.035 });
      tone(c, out, t, { f0: 90, f1: 60, glide: 0.04, peak: 0.03 * v, d: 0.05 });
    } else if (surf === 'wet') { // 찰박
      hiss(c, out, R.noise, t, { f: jit(2400, 0.2), q: 0.5, a: 0.004, peak: 0.045 * v, d: 0.09, f1: 1200 });
      tone(c, out, t, { f0: 110, f1: 70, glide: 0.04, peak: 0.035 * v, d: 0.05 });
    } else { // 보도블록·돌: 굽 '톡' + 쓸리는 소리
      const stone = surf === 'stone';
      hiss(c, out, R.noise, t, { f: jit(stone ? 2300 : 1400, 0.2), q: stone ? 1.8 : 1.2, a: 0.002, peak: (stone ? 0.075 : 0.065) * v, d: stone ? 0.035 : 0.05 });
      tone(c, out, t, { f0: stone ? 140 : 115, f1: stone ? 90 : 72, glide: 0.04, peak: 0.05 * v, d: 0.05 });
    }
  },
  // 단추 누름: 작은 나무 '똑'
  click(c, out, t) { tone(c, out, t, { type: 'triangle', f0: jit(1500, 0.05), f1: 900, glide: 0.03, a: 0.001, peak: 0.03, d: 0.045 }); },
  // 금색 알림 (도장, 업적, 퀘스트): 맑은 종 두 번
  chime(c, out, t) { bell(c, out, t, 1318.5, 0.05, 0.9); bell(c, out, t + 0.09, 1975.5, 0.04, 1.0); },
  // 레벨 업: 올라가는 화음 (도 미 솔 도) 뒤 반짝이는 울림
  levelup(c, out, t) {
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => {
      tone(c, out, t + i * 0.075, { type: 'triangle', f0: f, a: 0.004, peak: 0.05, d: 0.35 });
      tone(c, out, t + i * 0.075, { f0: f * 2, a: 0.004, peak: 0.018, d: 0.3 });
    });
    for (const f of [1046.5, 1318.5, 1568]) tone(c, out, t + 0.32, { f0: f, a: 0.03, peak: 0.022, d: 0.9 });
  },
  // 건물 문 (자동문): 스르륵 + 닫히는 '툭'
  door(c, out, t, R) {
    hiss(c, out, R.noise, t, { f: 500, f1: 1400, q: 0.8, a: 0.15, peak: 0.035, d: 0.3 });
    tone(c, out, t + 0.42, { f0: 75, f1: 55, glide: 0.05, peak: 0.05, d: 0.08 });
    hiss(c, out, R.noise, t + 0.42, { kind: 'lowpass', f: 700, q: 0.7, a: 0.002, peak: 0.03, d: 0.07 });
  },
  // 엘리베이터 '띵'
  ding(c, out, t) { bell(c, out, t, 1318.5, 0.06, 1.3, [[1, 1], [2, 0.18], [3, 0.06]]); },
  // 먹기: 오물오물 세 번
  eat(c, out, t, R) {
    for (let k = 0; k < 3; k++) hiss(c, out, R.noise, t + k * 0.17 + Math.random() * 0.03, { kind: 'lowpass', f: jit(900, 0.25), q: 2.5, a: 0.01, peak: 0.12, d: 0.07 });
  },
  // 사진 셔터: 찰칵 (앞 판 + 뒤 판)
  shutter(c, out, t, R) {
    hiss(c, out, R.noise, t, { kind: 'highpass', f: 2200, q: 0.7, a: 0.001, peak: 0.07, d: 0.018 });
    hiss(c, out, R.noise, t + 0.075, { f: 1600, q: 1, a: 0.001, peak: 0.055, d: 0.03 });
    tone(c, out, t + 0.075, { f0: 160, f1: 90, glide: 0.03, peak: 0.03, d: 0.04 });
  },
  // 따릉이 벨: 따르릉 (빠르게 두 번 치고 떨림)
  bikebell(c, out, t) {
    const parts = [[1, 1], [1.48, 0.5], [2.13, 0.25]];
    for (let k = 0; k < 5; k++) bell(c, out, t + k * 0.055, 2350, 0.05 * (k ? 0.55 : 1), 0.45, parts);
  },
  // 수업 종: 딩동댕동 (미 도 레 솔)
  classbell(c, out, t) { [659.3, 523.3, 587.3, 392].forEach((f, i) => bell(c, out, t + i * 0.42, f, 0.05, 1.5, [[1, 1], [2, 0.25], [3, 0.08]])); },
  // 대동제 불꽃 '펑' + 타닥타닥. vol 은 거리로 줄인다
  boom(c, out, t, R, { vol = 1 }) {
    tone(c, out, t, { f0: 70, f1: 38, glide: 0.35, a: 0.004, peak: 0.11 * vol, d: 0.6 });
    hiss(c, out, R.noise, t, { kind: 'lowpass', f: 900, f1: 250, q: 0.8, a: 0.003, peak: 0.09 * vol, d: 0.5 });
    const s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = R.crackle; hp.type = 'highpass'; hp.frequency.value = 2500; g.gain.value = 0.05 * vol;
    s.connect(hp); hp.connect(g); g.connect(out); s.start(t + 0.12);
  },
};
// 한꺼번에 겹치면 뒤의 것을 거른다 (같은 순간 여러 금색 알림, 레벨 업과 같은 순간의 알림 종소리, 겹친 단추 소리)
const QUIET_AFTER = { chime: ['chime', 'levelup'], click: ['click', 'levelup'] };

class Sfx {
  constructor() {
    this.on = localStorage.getItem(KEY) !== '0';
    this.out = null;
    this.last = {}; // 소리 이름 → 마지막으로 낸 때 (ctx 시각)
    wantAudio(() => this.on);
    const kick = () => { if (this.on) this.start(); };
    for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, kick, { passive: true });
    // 단추 누르는 소리: 창·대화 고르기·메뉴 단추 (손가락 조작판은 빼고)
    document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && !b.disabled && !b.closest('#touch')) this.play('click'); }, true);
  }
  start() {
    const c = audioCtx();
    if (!c) return;
    if (!this.out) {
      this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination);
      this.R = { noise: noiseBuffer(c), crackle: crackleBuffer(c) };
    }
    if (c.state !== 'running') c.resume();
    const g = this.out.gain, t = c.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(VOL, t + 0.2);
  }
  toggle() {
    this.on = !this.on;
    localStorage.setItem(KEY, this.on ? '1' : '0');
    if (this.on) { this.start(); return; }
    if (!this.out) return;
    const g = this.out.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.3);
    setTimeout(() => { if (!this.on) idleAudio(); }, 400);
  }
  // 소리 하나 내기. 꺼져 있거나 아직 첫 누름 전이면 조용히 지나간다. at: 지금부터 몇 초 뒤
  play(name, opt = {}, at = 0) {
    if (!this.on || !this.out || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.01 + at;
    if ((QUIET_AFTER[name] || []).some((k) => t - (this.last[k] ?? -9) < (k === name ? 0.06 : 0.6))) return;
    this.last[name] = t;
    SOUNDS[name]?.(ctx, this.out, t, this.R, opt);
  }
  // 어디서 나는 소리 (불꽃): 듣는 자리(카메라)에서 멀수록 작게, 소리 빠르기(343m/s)만큼 늦게
  playAt(name, x, y, z, opt = {}) {
    const cam = this.ear;
    if (!cam) return;
    const d = Math.hypot(x - cam.x, y - cam.y, z - cam.z);
    if (d > 400) return;
    this.play(name, { ...opt, vol: Math.min(1, 45 / (d + 5)) }, d / 343);
  }

  // 매 프레임 (game.update): 내 캐릭터 걸음에 맞춘 발소리. 다리 흔들기(animateWalk) 반 주기마다 한 걸음
  update(g) {
    this.ear = g.cam.camera.position; // 듣는 자리 = 카메라 (playAt)
    if (!this.on || !this.out || ctx.state !== 'running') return;
    const p = g.player, k = Math.floor(p.ch.phase / Math.PI);
    if (k === this.stepK) return;
    const first = this.stepK === undefined;
    this.stepK = k;
    if (first || !p.onGround || p.riding || p.seat || p.speed < 0.6 || !p.obj.visible) return;
    const cam = g.cam.camera.position, far = Math.hypot(cam.x - p.pos.x, cam.y - p.pos.y, cam.z - p.pos.z);
    const vol = Math.min(1, Math.max(0, 1 - (far - 9) / 20)); // 카메라가 멀리 있는 장면이면 작게
    if (vol > 0.05) this.play('step', { surf: this.surface(g, p.pos.x, p.pos.z), run: p.running, vol });
  }
  // 발밑: 계단·단·다리 위(지형보다 높은 면) = stone, 포장(길·광장) = pave, 나머지 = grass. 눈이 쌓인 날은 포장 밖이 snow, 비 오는 날은 잔디 밖이 wet
  surface(g, x, z) {
    const W = g.world, st = seasonState(g.day);
    if (W.groundAt(x, z) > W.terrain.heightAt(x, z) + 0.05) return st.raining ? 'wet' : 'stone';
    const paved = W.paved ? W.paved(x, z) : true;
    if (st.cover > 0.5) return paved ? 'pave' : 'snow';
    return paved ? (st.raining ? 'wet' : 'pave') : 'grass';
  }
}

export const sfx = new Sfx();
