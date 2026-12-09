// 배경 음악 (docs/아이디어.md, 사용자 2026-12-07 "편안하면서도 따듯하고 몽글몽글한 bgm"): 파일 없이 브라우저 소리(Web Audio)로 그 자리에서 연주한다.
// 느린 박자(68)에 따뜻한 화음 판(패드), 부드러운 전자 피아노 분산화음, 낮은 베이스, 가끔 맑은 종소리 선율, 넉넉한 잔향.
// 화음 여덟 마디 Fmaj7 → Em7 → Dm7 → Cmaj7 → Fmaj7 → G6 → Em7 → Am7 를 되풀이하고, 피아노·선율은 마디마다 조금씩 다르게 고른다.
// 분위기 (몰입감, 사용자 2026-12-09): 밤엔 느리고 낮고 흐리게, 대동제엔 빠르고 밝게 북·박수를 더하고, 시험 주엔 단조에 시계 초침 소리. 마디가 바뀔 때 넘어간다.
// 브라우저는 사용자가 한 번 누르기 전엔 소리를 못 내니 첫 누름에 시작한다. ⚙️ 메뉴에서 끄고 켠다 (localStorage uos.bgm).
// AudioContext 는 효과음(sfx.js)과 하나를 같이 쓴다: 둘 다 꺼져야 쉬고, 화면을 떠나면 sfx.js 가 재운다
import { audioCtx, wantAudio, idleAudio } from './sfx.js';
import { examWeek } from './events.js';

const KEY = 'uos.bgm';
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
const NIGHT = [ // 밤: 빌려 온 화음(B♭maj7)과 걸린 화음(G7sus4)으로 꿈결처럼
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { bass: 40, notes: [52, 55, 59, 62] }, // Em7
  { bass: 38, notes: [50, 53, 57, 60] }, // Dm7
  { bass: 36, notes: [48, 52, 55, 59] }, // Cmaj7
  { bass: 34, notes: [46, 50, 53, 57] }, // B♭maj7
  { bass: 33, notes: [45, 48, 52, 55] }, // Am7
  { bass: 38, notes: [50, 53, 57, 60] }, // Dm7
  { bass: 43, notes: [55, 60, 62, 65] }, // G7sus4
];
const FEST = [ // 대동제: C → G → Am → F
  { bass: 36, notes: [48, 52, 55, 62] }, // Cadd9
  { bass: 43, notes: [55, 59, 62, 64] }, // G6
  { bass: 45, notes: [57, 60, 64, 67] }, // Am7
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
];
const EXAM = [ // 시험 주: 가단조
  { bass: 45, notes: [57, 60, 64, 67] }, // Am7
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { bass: 36, notes: [48, 52, 55, 59] }, // Cmaj7
  { bass: 43, notes: [55, 59, 62, 65] }, // G7
  { bass: 38, notes: [50, 53, 57, 60] }, // Dm7
  { bass: 45, notes: [57, 60, 64, 67] }, // Am7
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { bass: 40, notes: [52, 57, 59, 62] }, // E7sus4
];
const MEL = [72, 74, 76, 79, 81, 84, 86]; // 다장조 5음 (C D E G A)
// 분위기마다: 빠르기, 화음, 피아노 밀도·옥타브, 선율 밀도·옥타브, 밝기(거르개), 잔향
const MOODS = {
  day: { bpm: 68, chords: CHORDS, keys: 0.72, up: 12, mel: 0.38, melUp: 0, cut: 4200, wet: 0.42 },
  night: { bpm: 60, chords: NIGHT, keys: 0.5, up: 0, mel: 0.26, melUp: -12, cut: 2300, wet: 0.55 },
  fest: { bpm: 92, chords: FEST, keys: 0.85, up: 12, mel: 0.5, melUp: 0, cut: 5200, wet: 0.3 },
  exam: { bpm: 76, chords: EXAM, keys: 1, up: 12, mel: 0.2, melUp: 0, cut: 3200, wet: 0.36 },
};

// 연주기: ctx 는 AudioContext 나 OfflineAudioContext(시험) 어느 쪽이든. 돌려주는 bar(t, mood) 가 한 마디를 t 에 적고 그 마디 길이(초)를 돌려준다
export function makeBand(ctx, out) {
  const master = ctx.createGain(); master.gain.value = 1.5; // 30초 미리 만들어 재 보니 평균 -26 dBFS·최고 -9 dBFS 쯤
  const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 4200;
  const verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 3.2);
  const wet = ctx.createGain(); wet.gain.value = 0.42;
  master.connect(soft); soft.connect(out); soft.connect(verb); verb.connect(wet); wet.connect(out);
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate); // 북·박수·초침
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  let seed = 7, last = 2, i = 0, mood = null;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const osc = (type, f, t, end, dest, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(dest); o.start(t); o.stop(end); return o; };

  // 화음 판: 톱니 두 개를 살짝 어긋나게 → 낮은 거르개 → 천천히 오르고 천천히 사라짐
  const pad = (notes, t, BAR) => {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.4;
    const g = ctx.createGain(); f.connect(g); g.connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + Math.min(1.4, BAR * 0.45)); g.gain.setValueAtTime(1, t + BAR - 0.2); g.gain.linearRampToValueAtTime(0, t + BAR + 1.6);
    for (const m of notes) for (const dt of [-7, 7]) { const v = ctx.createGain(); v.gain.value = 0.016; v.connect(f); osc('sawtooth', mtof(m), t, t + BAR + 1.7, v, dt); }
  };
  // 전자 피아노: 사인 + 옅은 배음, 짧게 울리고 사라짐 (len: 울림 길이, 시험 주엔 짧게 끊는다)
  const keys = (m, t, vel, len = 1.6) => {
    const g = ctx.createGain(); g.connect(master); env(g, t, 0.012, 0.065 * vel, len);
    osc('sine', mtof(m), t, t + len + 0.2, g);
    const h = ctx.createGain(); h.gain.value = 0.18; h.connect(g); osc('sine', mtof(m) * 2, t, t + len + 0.2, h, 3);
  };
  const bass = (m, t, len, vel = 1) => {
    const g = ctx.createGain(); g.connect(master); env(g, t, 0.03, 0.08 * vel, len); // 휴대폰 스피커에선 낮은 소리가 안 나니 너무 크지 않게
    osc('sine', mtof(m), t, t + len + 0.1, g);
    const h = ctx.createGain(); h.gain.value = 0.25; h.connect(g); osc('triangle', mtof(m) * 2, t, t + len + 0.1, h);
  };
  // 종소리 선율: 사인 + 어긋난 3배음, 길게 울림
  const bell = (m, t) => {
    const g = ctx.createGain(); g.connect(master); env(g, t, 0.006, 0.032, 2.4);
    osc('sine', mtof(m), t, t + 2.5, g);
    const h = ctx.createGain(); h.gain.value = 0.22; h.connect(g); osc('sine', mtof(m) * 3.01, t, t + 1.2, h);
  };
  // 잡음 한 토막 (북·박수·초침): kind 거르개, f 주파수, 길이 d
  const hit = (t, kind, f, peak, d) => {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; fl.type = kind; fl.frequency.value = f; s.connect(fl); fl.connect(g); g.connect(master);
    env(g, t, 0.002, peak, d); s.start(t, 0, Math.min(0.24, d + 0.02));
  };
  const kick = (t) => { const g = ctx.createGain(); g.connect(master); env(g, t, 0.003, 0.11, 0.22); const o = osc('sine', 110, t, t + 0.3, g); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); };

  return function bar(t, name = 'day') {
    const M = MOODS[name] || MOODS.day, BEAT = 60 / M.bpm, BAR = BEAT * 4;
    if (name !== mood) { // 분위기가 바뀌면 그 화음 처음부터, 밝기·잔향은 천천히
      mood = name; i = 0;
      soft.frequency.setTargetAtTime(M.cut, t, 1.5); wet.gain.setTargetAtTime(M.wet, t, 1.5);
    }
    const C = M.chords[i % M.chords.length], N = C.notes;
    pad(N, t, BAR);
    if (name === 'night') bass(C.bass, t, BEAT * 3.6);
    else if (name === 'fest') [0, 0, 7, 0].forEach((d, k) => bass(C.bass + d, t + k * BEAT, BEAT * 0.7, 0.9)); // 박마다 (근음·5도)
    else if (name === 'exam') { bass(C.bass, t, BEAT * 1.4); bass(C.bass, t + BEAT * 2, BEAT * 1.4, 0.8); }
    else { bass(C.bass, t, BEAT * 1.9); bass(C.bass, t + BEAT * 2, BEAT * 1.4); }
    if (name === 'night') { // 피아노는 낮게, 박마다
      for (let k = 0; k < 4; k++) if (k === 0 || rnd() < M.keys) keys(N[[0, 2, 1, 3][k]] + M.up, t + k * BEAT + (rnd() - 0.5) * 0.03, k ? 0.75 : 1, 2.2);
    } else {
      const pat = name === 'exam' ? [0, 2, 1, 2, 0, 2, 1, 3] : [0, 1, 2, 3, 2, 1, 3, 2]; // 시험 주: 같은 음형을 되풀이 (초조하게)
      for (let k = 0; k < 8; k++) if (k === 0 || rnd() < M.keys) keys(N[pat[k]] + M.up, t + k * BEAT / 2 + (rnd() - 0.5) * 0.02, k % 2 ? 0.7 : 1, name === 'exam' ? 0.45 : 1.6);
    }
    if (name === 'fest') for (let k = 0; k < 4; k++) { // 북(1·3박)·박수(2·4박)·찰랑(8분)
      if (k % 2 === 0) kick(t + k * BEAT); else hit(t + k * BEAT, 'bandpass', 1500, 0.06, 0.12);
      hit(t + k * BEAT, 'highpass', 7000, 0.02, 0.03); hit(t + (k + 0.5) * BEAT, 'highpass', 7000, 0.014, 0.03);
    }
    if (name === 'exam') for (let k = 0; k < 8; k++) hit(t + k * BEAT / 2, 'bandpass', k % 2 ? 2600 : 3600, 0.018, 0.015); // 똑딱 초침
    if (i % 8 >= 2) for (let k = 0; k < 4; k++) { // 처음 두 마디는 선율 없이 열고, 그 뒤 박마다 가끔
      if (rnd() > M.mel) continue;
      last = Math.max(0, Math.min(MEL.length - 1, last + Math.floor(rnd() * 5) - 2));
      bell(MEL[last] + M.melUp, t + k * BEAT + (rnd() < 0.3 ? BEAT / 2 : 0));
    }
    i++;
    return BAR;
  };
}

// 잔향: 지수로 줄어드는 잡음
function impulse(ctx, sec) {
  const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  return b;
}

// 지금 분위기: 대동제(무대가 열린 동안) > 시험 주 평일 > 밤(19:30~5:30) > 낮
export function moodOf(g) {
  const h = g.viewHour ?? g.hour;
  if (g.fun?.ev?.key === 'festival' && g.fun.evOpen()) return 'fest';
  if (examWeek(g.day) && g.weekday < 5) return 'exam';
  return h >= 19.5 || h < 5.5 ? 'night' : 'day';
}

export class Bgm {
  constructor() {
    this.on = localStorage.getItem(KEY) !== '0';
    this.ctx = null;
    this.mood = 'day';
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
      this.next = 0;
      setInterval(() => this.tick(), 250);
    }
    if (this.playing) return;
    this.playing = true;
    this.ctx.resume();
    const t = this.ctx.currentTime;
    this.vol.gain.cancelScheduledValues(t); this.vol.gain.setValueAtTime(0, t); this.vol.gain.linearRampToValueAtTime(1, t + 3); // 천천히 들어온다
    this.next = Math.max(this.next, t + 0.15);
  }
  // 매 프레임 (game.update): 장면·대화 동안 음악을 1초쯤에 걸쳐 줄이고 끝나면 되돌린다 (몰입감, 사용자 2026-12-09). 사진기는 빼고.
  // 분위기(moodOf)는 다음 마디부터 (tick)
  update(g) {
    this.mood = moodOf(g);
    const on = g.cineOpen && !g.photo.on;
    if (!this.ctx || on === this.ducked) return;
    this.ducked = on;
    this.duckG.gain.setTargetAtTime(on ? 0.4 : 1, this.ctx.currentTime, on ? 0.3 : 0.6);
  }
  tick() {
    if (!this.playing || this.ctx.state !== 'running') return;
    while (this.next < this.ctx.currentTime + 1.2) this.next += this.band(this.next, this.mood);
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
