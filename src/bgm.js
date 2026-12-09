// 배경 음악 (docs/아이디어.md, 사용자 2026-12-07 "편안하면서도 따듯하고 몽글몽글한 bgm"): 파일 없이 브라우저 소리(Web Audio)로 그 자리에서 연주한다.
// 느린 박자(68)에 따뜻한 화음 판(패드), 부드러운 전자 피아노 분산화음, 낮은 베이스, 가끔 맑은 종소리 선율, 넉넉한 잔향.
// 화음 여덟 마디 Fmaj7 → Em7 → Dm7 → Cmaj7 → Fmaj7 → G6 → Em7 → Am7 를 되풀이하고, 피아노·선율은 마디마다 조금씩 다르게 고른다.
// 브라우저는 사용자가 한 번 누르기 전엔 소리를 못 내니 첫 누름에 시작한다. ⚙️ 메뉴에서 끄고 켠다 (localStorage uos.bgm).
// AudioContext 는 효과음(sfx.js)과 하나를 같이 쓴다: 둘 다 꺼져야 쉬고, 화면을 떠나면 sfx.js 가 재운다
import { audioCtx, wantAudio, idleAudio } from './sfx.js';

const KEY = 'uos.bgm';
const BPM = 68, BEAT = 60 / BPM, BAR = BEAT * 4;
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const CHORDS = [
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { bass: 40, notes: [52, 55, 59, 62] }, // Em7
  { bass: 38, notes: [50, 53, 57, 60] }, // Dm7
  { bass: 36, notes: [48, 52, 55, 59] }, // Cmaj7
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { bass: 43, notes: [55, 59, 62, 64] }, // G6
  { bass: 40, notes: [52, 55, 59, 62] }, // Em7
  { bass: 33, notes: [57, 60, 64, 67] }, // Am7
];
const MEL = [72, 74, 76, 79, 81, 84, 86]; // 다장조 5음 (C D E G A)

// 연주기: ctx 는 AudioContext 나 OfflineAudioContext(시험) 어느 쪽이든
export function makeBand(ctx, out) {
  const master = ctx.createGain(); master.gain.value = 1.5; // 30초 미리 만들어 재 보니 평균 -26 dBFS·최고 -9 dBFS 쯤
  const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 4200;
  const verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 3.2);
  const wet = ctx.createGain(); wet.gain.value = 0.42;
  master.connect(soft); soft.connect(out); soft.connect(verb); verb.connect(wet); wet.connect(out);
  let seed = 7, last = 2;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const osc = (type, f, t, end, dest, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(dest); o.start(t); o.stop(end); return o; };

  // 화음 판: 톱니 두 개를 살짝 어긋나게 → 낮은 거르개 → 천천히 오르고 천천히 사라짐
  const pad = (notes, t) => {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.4;
    const g = ctx.createGain(); f.connect(g); g.connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.4); g.gain.setValueAtTime(1, t + BAR - 0.2); g.gain.linearRampToValueAtTime(0, t + BAR + 1.6);
    for (const m of notes) for (const dt of [-7, 7]) { const v = ctx.createGain(); v.gain.value = 0.016; v.connect(f); osc('sawtooth', mtof(m), t, t + BAR + 1.7, v, dt); }
  };
  // 전자 피아노: 사인 + 옅은 배음, 짧게 울리고 사라짐
  const keys = (m, t, vel) => {
    const g = ctx.createGain(); g.connect(master); env(g, t, 0.012, 0.065 * vel, 1.6);
    osc('sine', mtof(m), t, t + 1.8, g);
    const h = ctx.createGain(); h.gain.value = 0.18; h.connect(g); osc('sine', mtof(m) * 2, t, t + 1.8, h, 3);
  };
  const bass = (m, t, len) => {
    const g = ctx.createGain(); g.connect(master); env(g, t, 0.03, 0.08, len); // 휴대폰 스피커에선 낮은 소리가 안 나니 너무 크지 않게
    osc('sine', mtof(m), t, t + len + 0.1, g);
    const h = ctx.createGain(); h.gain.value = 0.25; h.connect(g); osc('triangle', mtof(m) * 2, t, t + len + 0.1, h);
  };
  // 종소리 선율: 사인 + 어긋난 3배음, 길게 울림
  const bell = (m, t) => {
    const g = ctx.createGain(); g.connect(master); env(g, t, 0.006, 0.032, 2.4);
    osc('sine', mtof(m), t, t + 2.5, g);
    const h = ctx.createGain(); h.gain.value = 0.22; h.connect(g); osc('sine', mtof(m) * 3.01, t, t + 1.2, h);
  };

  // 한 마디를 t 에 적어 둔다
  return function bar(i, t) {
    const C = CHORDS[i % CHORDS.length], N = C.notes;
    pad(N, t);
    bass(C.bass, t, BEAT * 1.9); bass(C.bass, t + BEAT * 2, BEAT * 1.4);
    const pat = [0, 1, 2, 3, 2, 1, 3, 2];
    for (let k = 0; k < 8; k++) if (k === 0 || rnd() < 0.72) keys(N[pat[k]] + 12, t + k * BEAT / 2 + (rnd() - 0.5) * 0.02, k % 2 ? 0.7 : 1);
    if (i % 8 >= 2) for (let k = 0; k < 4; k++) { // 처음 두 마디는 선율 없이 열고, 그 뒤 박마다 가끔
      if (rnd() > 0.38) continue;
      last = Math.max(0, Math.min(MEL.length - 1, last + Math.floor(rnd() * 5) - 2));
      bell(MEL[last], t + k * BEAT + (rnd() < 0.3 ? BEAT / 2 : 0));
    }
  };
}

// 잔향: 지수로 줄어드는 잡음
function impulse(ctx, sec) {
  const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  return b;
}

export class Bgm {
  constructor() {
    this.on = localStorage.getItem(KEY) !== '0';
    this.ctx = null;
    wantAudio(() => this.on);
    const kick = () => { if (this.on) this.start(); };
    for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, kick, { passive: true });
  }
  start() {
    if (!this.ctx) {
      this.ctx = audioCtx();
      if (!this.ctx) return;
      this.vol = this.ctx.createGain(); this.duckG = this.ctx.createGain(); // duckG: 장면 때 줄이기 (duck)
      this.vol.connect(this.duckG); this.duckG.connect(this.ctx.destination);
      this.band = makeBand(this.ctx, this.vol);
      this.i = 0; this.next = 0;
      setInterval(() => this.tick(), 250);
    }
    if (this.playing) return;
    this.playing = true;
    this.ctx.resume();
    const t = this.ctx.currentTime;
    this.vol.gain.cancelScheduledValues(t); this.vol.gain.setValueAtTime(0, t); this.vol.gain.linearRampToValueAtTime(1, t + 3); // 천천히 들어온다
    this.next = Math.max(this.next, t + 0.15);
  }
  // 매 프레임 (game.update): 장면·대화 동안 음악을 1초쯤에 걸쳐 줄이고 끝나면 되돌린다 (몰입감, 사용자 2026-12-09). 사진기는 빼고
  update(g) {
    const on = g.cineOpen && !g.photo.on;
    if (!this.ctx || on === this.ducked) return;
    this.ducked = on;
    this.duckG.gain.setTargetAtTime(on ? 0.4 : 1, this.ctx.currentTime, on ? 0.3 : 0.6);
  }
  tick() {
    if (!this.playing || this.ctx.state !== 'running') return;
    while (this.next < this.ctx.currentTime + 1.2) { this.band(this.i++, this.next); this.next += BAR; }
  }
  toggle() {
    this.on = !this.on;
    localStorage.setItem(KEY, this.on ? '1' : '0');
    if (this.on) { this.start(); return; }
    if (!this.ctx || !this.playing) return;
    this.playing = false;
    const t = this.ctx.currentTime;
    this.vol.gain.cancelScheduledValues(t); this.vol.gain.setValueAtTime(this.vol.gain.value, t); this.vol.gain.linearRampToValueAtTime(0, t + 0.8);
    setTimeout(() => { if (!this.playing) idleAudio(); }, 900);
  }
}
