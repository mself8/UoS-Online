// 주변 소리 (몰입감, 사용자 2026-12-09 "웅 다 좋은 듯"): 낮엔 새소리(까치·참새), 여름 낮엔 매미, 여름·가을 밤엔 귀뚜라미, 사람이 많은 곳엔 웅성거림, 비 오는 날은 빗소리.
// 눈 오는 날은 새가 없고 전체가 조용하다. 소리 파일 없이 효과음(sfx.js)처럼 잡음·사인으로 만들고, 효과음 켜고 끄기(⚙️ 🔊)를 따른다.
// 크기는 배경 음악(평균 -26 dBFS)보다 한참 작게: 새·귀뚜라미는 최고 -34~-37, 매미 -32, 붐비는 곳 웅성거림은 평균 -44 dBFS 쯤. 휴대폰 부담: 늘 도는 줄기는 웅성거림 하나(처음 필요할 때 만든다)뿐이고, 새·매미·귀뚜라미는 한 소절마다 짧게 만들고 버린다.
// 장면·대화 동안은 반으로 줄이고, 실내(세트 장면·시설 안 화면·PC방 수강신청)와 처음 화면에선 끈다. 0.25초마다 (게임 루프와 따로)
import { sfx } from './sfx.js';
import { seasonState } from './season.js';

const BUS = 0.9, RAIN = 0.05;
const rand = (a, b) => a + Math.random() * (b - a);

export class Ambience {
  constructor(g) {
    this.g = g;
    this.crowdN = 0; this.crowdT = 0;
    this.birdT = 0; this.cicadaT = 0;
    this.crk = [{ f: 4400, pan: -0.5, every: 0.42, next: 0 }, { f: 4720, pan: 0.55, every: 0.57, next: 0 }]; // 귀뚜라미 둘
    setInterval(() => this.tick(), 250);
  }
  gain(c, v, to) { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  filter(c, type, f, q, to) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; }
  pan(c, v, to) { if (!c.createStereoPanner) return to; const p = c.createStereoPanner(); p.pan.value = v; p.connect(to); return p; } // 옛 사파리는 그냥 가운데
  lfo(c, f, depth, param, type = 'sine') { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(this.gain(c, depth, param)); o.start(); return o; }
  // 목표 크기가 바뀔 때만 (같은 값을 자꾸 적지 않게)
  level(key, param, v, t, tc) { if (this[key] === v) return; this[key] = v; param.setTargetAtTime(v, t, tc); }

  tick() {
    const g = this.g, c = sfx.out?.context;
    if (!c || c.state !== 'running') return;
    if (!this.bus) this.bus = this.gain(c, 0, sfx.out);
    const t = c.currentTime;
    const inside = g.cine?.hidden || g.overlayOpen || g.sugang?.on; // 실내: 세트 장면(cine.js setPiece hideWorld), 시설 안 화면(식당·카페 등 facility.js), PC방 수강신청
    const live = g.running && sfx.on && !inside; // 실내면 바깥 소리를 끈다
    const st = g.s ? seasonState(g.day) : { season: 'blossom' };
    this.level('busV', this.bus.gain, live ? BUS * (g.cineOpen ? 0.5 : 1) * (st.snowing ? 0.6 : 1) : 0, t, 0.8);
    if (!live) return;
    const h = g.viewHour ?? g.hour, S = st.season, dry = !st.snowing && !st.raining;
    const night = h >= 19.5 || h < 5, day = h >= 5.5 && h < 19;
    // 새: 봄에 가장 많고 겨울엔 드물다. 아침(5:30~9시)엔 더 자주
    if (day && dry && (this.birdT -= 0.25) <= 0) {
      const gap = { early: 4, blossom: 3, spring: 3, summer: 6, autumn: 5, foliage: 5, late: 8, winter: 11 }[S] || 6;
      this.birdT = rand(0.5, 1.5) * gap * (h < 9 ? 0.6 : 1);
      this.bird(c, t + Math.random() * 0.2);
    }
    // 매미: 여름 낮 (9~18시 반)
    if (S === 'summer' && h >= 9 && h < 18.5 && dry && (this.cicadaT -= 0.25) <= 0) { this.cicadaT = rand(6, 14); this.cicada(c, t + 0.1); }
    // 귀뚜라미: 여름·가을 밤, 늦가을엔 작게
    const cr = night && dry ? { summer: 1, autumn: 1, foliage: 0.8, late: 0.35 }[S] || 0 : 0;
    if (cr) this.crickets(c, t, cr);
    // 웅성거림: 16m 안 사람 수 (0.5초마다), 행사 앞이면 더 (대동제 무대 앞은 크게)
    if ((this.crowdT -= 0.25) <= 0) { this.crowdT = 0.5; this.crowdN = this.countNear(16); }
    const F = g.fun, ev = F?.ev && F.evOpen() ? F.ev : null, evD = ev ? Math.hypot(ev.x - g.player.pos.x, ev.z - g.player.pos.z) : Infinity;
    const lvl = Math.max(Math.min(1, this.crowdN / 14), ev?.key === 'festival' && evD < 70 ? 1 : ev && evD < 25 ? 0.5 : 0);
    if (lvl > 0.05 || this.crowd) this.murmur(c, t, Math.round(lvl * 10) / 10);
    if (st.raining || this.rainG) this.rain(c, t, st.raining ? 1 : 0);
  }

  // 빗소리: 잡음을 높은 띠로 거른 쏴아 (처음 비 올 때 만든다)
  rain(c, t, on) {
    if (!this.rainG) {
      this.rainG = this.gain(c, 0, this.bus);
      const s = c.createBufferSource(); s.buffer = sfx.R.noise; s.loop = true; s.start(0, Math.random());
      s.connect(this.filter(c, 'highpass', 600, 0.5, this.filter(c, 'lowpass', 6500, 0.5, this.rainG)));
    }
    this.level('rainV', this.rainG.gain, on ? RAIN : 0, t, 1.5);
  }

  // 플레이어 둘레 R m 안에서 걷거나 서 있는 사람 수 (일행 포함)
  countNear(R) {
    const cr = this.g.crowd, p = this.g.player.pos, R2 = R * R;
    if (!cr) return 0;
    let n = 0;
    for (const L of cr.leaders) {
      if (!L.on) continue;
      const dx = L.x - p.x, dz = L.z - p.z;
      if (dx * dx + dz * dz < R2) n += 1 + L.fol.length;
    }
    return n;
  }

  // 새 한 마리 한 소절: 참새(짹짹), 직박구리(삐-요), 지저귐(떨림), 까치(깍깍)
  bird(c, t) {
    const out = this.pan(c, rand(-0.8, 0.8), this.bus), kind = Math.floor(Math.random() * 4);
    if (kind === 3) { // 까치: 거친 잡음 두세 번
      const n = 2 + Math.floor(Math.random() * 3), f = rand(1500, 1900);
      for (let k = 0; k < n; k++) {
        const s = c.createBufferSource(), g = this.gain(c, 0, out), at = t + k * rand(0.16, 0.2);
        s.buffer = sfx.R.noise; s.connect(this.filter(c, 'bandpass', f, 4, g));
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.15, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
        s.start(at, Math.random() * 0.8, 0.1);
      }
      return;
    }
    const o = c.createOscillator(), g = this.gain(c, 0, out), notes = [];
    o.connect(g);
    if (kind === 0) { const n = 2 + Math.floor(Math.random() * 3), f = rand(4200, 5200); for (let k = 0; k < n; k++) notes.push([k * rand(0.11, 0.15), f, f * 0.7, 0.06, 0.028]); }
    else if (kind === 1) { const f = rand(2300, 2700); notes.push([0, f, f * 1.4, 0.18, 0.028], [0.24, f * 1.35, f * 0.95, 0.26, 0.025]); }
    else { const f = rand(3700, 4300); for (let k = 0; k < 10; k++) notes.push([k * 0.045, f, f * 0.93, 0.025, 0.018]); }
    for (const [dt, f0, f1, d, a] of notes) {
      const at = t + dt;
      o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + d);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(a, at + 0.008); g.gain.linearRampToValueAtTime(0, at + d);
    }
    const [dt, , , d] = notes[notes.length - 1];
    o.start(t); o.stop(t + dt + d + 0.05);
  }

  // 매미 한 소절: '맴' 마디 8~14번 (잡음을 높은 띠로 거르고 95Hz 로 떨게), 끝은 길게 '맴-'
  cicada(c, t) {
    const n = 8 + Math.floor(Math.random() * 7), v = rand(0.05, 0.08), end = t + n * 0.26, stop = end + 2.4;
    const env = this.gain(c, 0, this.pan(c, rand(-0.6, 0.6), this.bus)), am = this.gain(c, 0.5, env), s = c.createBufferSource(), lfo = c.createOscillator();
    s.buffer = sfx.R.noise; s.loop = true; s.connect(this.filter(c, 'bandpass', rand(4800, 5600), 3, am));
    lfo.type = 'square'; lfo.frequency.value = 95; lfo.connect(this.gain(c, 0.5, am.gain));
    const G = env.gain;
    G.setValueAtTime(0, t);
    for (let k = 0; k < n; k++) { const at = t + k * 0.26; G.linearRampToValueAtTime(v * (0.6 + 0.4 * k / n), at + 0.04); G.linearRampToValueAtTime(v * 0.2, at + 0.2); }
    G.linearRampToValueAtTime(v, end + 0.3); G.linearRampToValueAtTime(0, end + 2.2);
    s.start(t, Math.random() * 0.5); s.stop(stop); lfo.start(t); lfo.stop(stop);
  }

  // 귀뚜라미 둘: 4.4·4.7kHz 사인을 짧게 세 번 (찌르르), 한 번 울 때마다 만들고 버린다. 0.6초 앞까지 적어 둔다
  crickets(c, t, k) {
    for (const C of this.crk) {
      if (C.next < t) C.next = t + Math.random() * C.every;
      while (C.next < t + 0.6) {
        const at = C.next, a = 0.014 * k, o = c.createOscillator(), g = this.gain(c, 0, this.pan(c, C.pan, this.bus));
        o.frequency.value = C.f; o.connect(g);
        for (let j = 0; j < 3; j++) { const s = at + j * 0.035; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(a, s + 0.006); g.gain.linearRampToValueAtTime(0, s + 0.022); }
        o.start(at); o.stop(at + 0.12);
        C.next += C.every * rand(0.85, 1.15);
      }
    }
  }

  // 웅성거림: 잔잔한 바탕 잡음 + 목소리 셋. 목소리 = 잡음을 모음 공명 두 개로 거르고, 서로 어긋난 느린 떨림 둘로 음절처럼 켰다 끈다
  // (시각마다 적어 두는 대신 떨림 발진기로: 한 번 만들면 더 만들 것이 없다). lvl 0~1
  murmur(c, t, lvl) {
    if (!this.crowd) {
      const G = this.gain(c, 0, this.filter(c, 'lowpass', 2200, 0.7, this.bus)), noise = () => { const s = c.createBufferSource(); s.buffer = sfx.R.noise; s.loop = true; s.start(0, Math.random()); return s; };
      noise().connect(this.filter(c, 'bandpass', 600, 0.7, this.gain(c, 0.35, G)));
      for (let i = 0; i < 3; i++) {
        const env = this.gain(c, 3, this.pan(c, i - 1, G)), f1 = this.filter(c, 'bandpass', 550, 5, env), f2 = this.filter(c, 'bandpass', 1500, 6, env), src = noise();
        src.connect(f1); src.connect(f2);
        this.lfo(c, rand(2.6, 3.4), 1.5, env.gain); this.lfo(c, rand(4.1, 5.3), 1.5, env.gain); // 음절: 0~6 사이로 오르내린다
        this.lfo(c, rand(0.5, 0.9), 220, f1.frequency); this.lfo(c, rand(0.4, 0.7), 500, f2.frequency); // 모음이 바뀐다
      }
      this.crowd = G;
    }
    this.level('crowdV', this.crowd.gain, 0.035 * lvl, t, 1.2);
  }
}
