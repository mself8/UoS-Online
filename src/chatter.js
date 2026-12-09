// 지나가는 사람 한마디 (몰입감, 사용자 2026-12-09 "웅 다 좋은 듯"): 5m 안을 지나가는 학생 머리 위에 짧은 말풍선을 3초 띄운다.
// 시험 주·대동제·눈·계절·때(아침·점심·저녁·밤)·주말에 맞는 말을 먼저 고르고, 가끔 아무 때나 하는 말.
// 말풍선은 한 번에 하나, 8~16초에 한 번쯤, 같은 사람은 하루 한 번. 창·장면·사진기·단톡방이 열려 있으면 띄우지 않는다 (HUD 안에 있어 장면 땐 같이 숨는다)
import * as THREE from 'three';
import { seasonState } from './season.js';
import { examWeek } from './events.js';

const LINES = {
  exam: ['시험 범위 어디까지였지…', '도서관 자리 있으려나', '어제 밤새웠어', '이번 시험 망한 것 같아', '같이 스터디 할래?'],
  fest: ['오늘 공연 라인업 봤어?', '주점 가자!', '공연 몇 시부터야?', '대동제다!'],
  festNight: ['불꽃놀이 한대!', '무대 앞으로 가자!'],
  snow: ['눈 온다!', '미끄러우니까 조심해', '눈사람 만들까?'],
  rain: ['우산 챙길걸…', '신발 다 젖었어', '비 오니까 학식 먹자'],
  blossom: ['벚꽃 진짜 예쁘다', '사진 찍고 가자!'],
  summer: ['아 덥다…', '에어컨 있는 데로 가자'],
  foliage: ['단풍 예쁘다', '벌써 가을이네'],
  winter: ['손 시려…', '따뜻한 거 마시고 싶다'],
  morning: ['1교시 늦겠다!', '아침 먹었어?', '졸려…'],
  lunch: ['학식 뭐 나와?', '점심 뭐 먹지?'],
  evening: ['저녁 뭐 먹을래?', '과제 언제까지였지?'],
  night: ['막차 몇 시야?', '오늘 밤새야겠다'],
  weekend: ['주말인데 학교 왔네…'],
  any: ['과제 다 했어?', '다음 수업 어디야?', '팀플 언제 모여?', '이따 연락할게!', '배고프다…', '어제 그 수업 들었어?'],
};
const SPEAK = new Set(['ug', 'grad', 'exch']); // 학생만 (교수·교직원은 말하지 않는다)
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Chatter {
  constructor(g) {
    this.g = g;
    this.wait = 6; this.who = null; this.left = 0; this.scanT = 0;
    this.v = new THREE.Vector3();
    const el = this.el = document.createElement('div');
    el.id = 'say';
    document.getElementById('hud').appendChild(el);
  }
  // 지금 어울리는 말 묶음
  pools() {
    const g = this.g, st = seasonState(g.day), h = g.hour, wd = g.weekday, out = [];
    if (examWeek(g.day) && wd < 5) out.push(LINES.exam);
    if (g.fun?.ev?.key === 'festival') out.push(h >= 19 ? LINES.festNight : LINES.fest);
    if (st.snowing) out.push(LINES.snow);
    if (st.raining) out.push(LINES.rain);
    const S = { blossom: 'blossom', summer: 'summer', foliage: 'foliage', winter: 'winter' }[st.season];
    if (S) out.push(LINES[S]);
    const T = h >= 7 && h < 10 ? 'morning' : h >= 11.5 && h < 13.5 ? 'lunch' : h >= 17 && h < 19.5 ? 'evening' : h >= 21 || h < 4 ? 'night' : null;
    if (T) out.push(LINES[T]);
    if (wd >= 5) out.push(LINES.weekend);
    return out;
  }
  hide() { this.who = null; this.left = 0; this.el.classList.remove('on'); }
  // 매 프레임 (game.update)
  update(dt) {
    const g = this.g;
    const busy = g.modalOpen || g.mapOpen || g.overlayOpen || g.cineOpen || g.chat?.on || g.photo?.on;
    if (this.who) {
      const n = this.who;
      if (busy || !n.on || (this.left -= dt) <= 0) { this.hide(); return; }
      const v = this.v.set(n.x, n.y + 2.45, n.z).project(g.cam.camera);
      const show = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      this.el.classList.toggle('on', show && this.left > 0.3); // 끝나기 0.3초 전부터 흐려진다
      if (show) this.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
      return;
    }
    if (busy || (this.wait -= dt) > 0 || (this.scanT -= dt) > 0) return;
    this.scanT = 0.5;
    const p = g.player.pos, q = g.crowd?.nearest(p.x, p.z, 5)?.n;
    if (!q || !SPEAK.has(q.P.kind) || q.saidDay === g.day) return;
    q.saidDay = g.day;
    if (Math.random() < 0.4) return; // 지나가는 사람 열에 여섯만 말한다
    const P = this.pools();
    this.el.textContent = pick(P.length && Math.random() < 0.7 ? pick(P) : LINES.any);
    this.who = q; this.left = 3.2; this.wait = 8 + Math.random() * 8;
  }
}
