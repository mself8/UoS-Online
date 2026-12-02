// 게임 규칙과 화면: 상태, 상호작용, 퀘스트, 할 일, 도장, 지도, 저장
import * as THREE from 'three';
import { pointInPoly, closestOnPoly, polyBounds } from './world.js';
import { SEASONS, SEASON_LABEL, SETTING_LABEL, seasonSetting, setSeasonSetting, seasonState, dateOfDay } from './season.js';
import { makeBike } from './player.js';
import {
  COLLEGES, deptOf, SUBJECTS, QUIZ, PLACES, SHOPS, ITEMS, CATS, PEOPLE, MAIN_QUESTS, DAILY,
  WISHES, SHOWS, MUSEUM_FACTS, VIEW_LINES,
} from './content.js';

const SAVE_KEY = 'uos-online-save-v1';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = (n) => `₩${Math.round(n).toLocaleString('ko-KR')}`;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const GRADES = [['F', 0], ['D+', 1.5], ['B0', 3.0], ['A+', 4.5]];

export function hasSave() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}

export class Game {
  constructor(ctx) {
    Object.assign(this, ctx); // world, data, player, cam, input, scene, crowd?, opts
    this.modalOpen = false;
    this.mapOpen = false;
    this.zoneOf = new Map();
    this.zoneTimer = 0;
    this.hudTimer = 0;
    this.saveTimer = 0;
    this.miniTimer = 0;
    this.waypoint = null;
    this.current = null; // 지금 상호작용할 대상
    this.nearPlaces = [];
    this.resolvePlaces();
    this.buildBikes();
    this.buildBeacon();
    this.buildMapBase();
    this.bindUI();
  }

  // ---------------------------------------------------------- 장소 찾기
  resolvePlaces() {
    const { world, data } = this;
    this.places = [];
    for (const p of PLACES) {
      const P = { ...p, polys: [], point: null, range: 0 };
      if (p.b) {
        const names = [].concat(p.b);
        P.polys = world.colliders.filter((c) => names.includes(c.name) && c.campus && !c.water).map((c) => c.pts);
        P.range = 7;
      } else if (p.area) {
        P.polys = data.areas.filter((a) => a.name === p.area && (p.campus === undefined || a.campus === p.campus)).map((a) => a.pts);
        P.range = 4;
      } else if (p.poi) {
        const q = data.pois.find((o) => o.cat === p.poi.cat && (!p.poi.name || o.name === p.poi.name) && (p.poi.campus === undefined || o.campus === p.poi.campus));
        if (q) P.point = q.p;
        P.range = p.r || 8;
      } else if (p.point) {
        P.point = p.point; P.range = p.r || 10;
      }
      if (!P.polys.length && !P.point) { console.warn('장소를 못 찾음', p.name); continue; }
      if (P.polys.length) {
        const big = P.polys.slice().sort((a, b) => area(b) - area(a))[0];
        P.anchor = centroid(big);
        P.bounds = polyBounds(P.polys.flat());
      } else P.anchor = P.point;
      P.spot = this.walkableNear(P);
      this.places.push(P);
    }
    this.placeById = Object.fromEntries(this.places.map((p) => [p.id, p]));
  }
  placeDist(P, x, z) {
    if (P.point) return Math.max(0, Math.hypot(x - P.point[0], z - P.point[1]) - P.range);
    if (P.bounds && (x < P.bounds.minx - 40 || x > P.bounds.maxx + 40 || z < P.bounds.minz - 40 || z > P.bounds.maxz + 40)) return 99;
    let best = Infinity;
    for (const pts of P.polys) {
      const d = pointInPoly(x, z, pts) ? 0 : closestOnPoly(x, z, pts).d;
      if (d < best) best = d;
    }
    return Math.max(0, best - P.range);
  }
  // 장소 근처에서 걸어 다닐 수 있는 점 (인물, 고양이 자리)
  walkableNear(P) {
    const [ax, az] = P.anchor;
    const ok = (x, z) => !this.world.isBlocked(x, z, 0.8) && this.world.terrain.inBounds(x, z, 10);
    if (!P.b && ok(ax + 2, az + 2)) return [ax + 2, az + 2];
    for (let r = 4; r < 90; r += 2) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2 + r * 0.1;
        const x = ax + Math.cos(a) * r, z = az + Math.sin(a) * r;
        if (ok(x, z) && (!P.b || this.placeDist(P, x, z) <= 0)) return [x, z];
      }
    }
    return [ax, az];
  }

  // 장소 자리에서 조금 떨어진 빈자리 (인물, 고양이가 상호작용 자리를 막지 않게)
  offsetSpot(P, minR = 8, maxR = 16, turn = 0) {
    const [sx, sz] = P.spot;
    for (let r = minR; r <= maxR + 20; r += 1.5) {
      for (let k = 0; k < 24; k++) {
        const a = turn + (k / 24) * Math.PI * 2;
        const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
        if (this.world.isBlocked(x, z, 1.0) || !this.world.terrain.inBounds(x, z, 10)) continue;
        if (P.b && this.placeDist(P, x, z) > 6) continue;
        return [x, z];
      }
    }
    return P.spot;
  }

  // ---------------------------------------------------------- 따릉이 정류장
  buildBikes() {
    this.stations = [];
    const g = new THREE.Group();
    const rackMat = new THREE.MeshStandardMaterial({ color: '#8a9196', metalness: 0.5, roughness: 0.4 });
    for (const p of this.data.pois.filter((o) => o.cat === 'bicycle_rental')) {
      let [x, z] = p.p;
      if (this.world.isBlocked(x, z, 1)) {
        const s = this.walkableNear({ anchor: [x, z], b: null });
        [x, z] = s;
      }
      const y = this.world.terrain.heightAt(x, z);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), rackMat);
      rack.position.set(x, y + 0.7, z);
      g.add(rack);
      for (let i = 0; i < 3; i++) {
        const b = makeBike();
        b.position.set(x - 1.1 + i * 1.1, y, z + 0.1);
        b.rotation.y = Math.PI / 2 + Math.PI / 2;
        b.scale.setScalar(0.95);
        g.add(b);
      }
      this.stations.push({ name: p.name, x, z, y });
    }
    this.scene.add(g);
  }

  // ---------------------------------------------------------- 목표 표시 기둥
  buildBeacon() {
    const geo = new THREE.CylinderGeometry(1.1, 1.1, 90, 16, 1, true);
    geo.translate(0, 45, 0);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffb547', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    this.beacon = new THREE.Mesh(geo, mat);
    this.beacon.visible = false;
    this.scene.add(this.beacon);
  }

  // ---------------------------------------------------------- 새로 시작, 불러오기, 저장
  newGame(name, collegeId, deptName) {
    const col = COLLEGES.find((c) => c.id === collegeId) || COLLEGES[0];
    const dept = col.depts.find((d) => d.name === deptName) || col.depts[0];
    const ci = COLLEGES.indexOf(col);
    const sid = `2026${String(ci + 10).padStart(2, '0')}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    this.s = {
      v: 1, name, sid, college: col.id, dept: dept.name,
      look: { shirt: col.color, pants: '#2d3440', hair: '#2e2420' },
      lv: 1, xp: 0, energy: 100, maxEnergy: 100, money: 50000,
      credits: 0, gp: 0, gc: 0, t: 8 * 60 + 30,
      stamps: {}, quest: 0, inv: {}, cats: {}, daily: { day: -1, tasks: [], visited: [] }, flags: {},
      pos: null, riding: false, stats: { walk: 0, bike: 0, lectures: 0, meals: 0 }, graduated: false,
    };
    const gate = this.placeById.gate;
    this.player.setLook(this.s.look);
    this.player.place(gate.anchor[0] + 18, gate.anchor[1] - 2, Math.PI / 2);
    this.cam.yaw = -Math.PI / 2;
    this.save();
  }
  load() {
    const s = hasSave();
    if (!s) return false;
    this.s = s;
    this.player.setLook(s.look);
    if (s.pos) this.player.place(s.pos[0], s.pos[1], s.pos[2]);
    this.player.setRiding(!!s.riding);
    this.cam.yaw = (s.pos?.[2] ?? 0) + Math.PI;
    return true;
  }
  save() {
    if (!this.s) return;
    this.s.pos = [+this.player.pos.x.toFixed(2), +this.player.pos.z.toFixed(2), +this.player.heading.toFixed(3)];
    this.s.riding = this.player.riding;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch { /* 저장 공간 없음 */ }
  }
  start() {
    $('hud').classList.remove('hidden');
    if (this.input.isTouch) $('touch').classList.remove('hidden');
    this.rollDaily();
    this.refreshHUD();
    this.running = true;
    if (this.s.quest === 0 && !this.s.flags.welcomed) {
      this.s.flags.welcomed = true;
      this.toast(`${this.s.name}님, 서울시립대에 오신 걸 환영해요!`, 'gold');
      setTimeout(() => this.toast('정문 앞 선배에게 가서 E를 눌러 말을 걸어 보세요'), 1400);
    }
  }

  // ---------------------------------------------------------- 시간
  get day() { return Math.floor(this.s.t / 1440); }
  get minuteOfDay() { return this.s.t % 1440; }
  get hour() { return this.minuteOfDay / 60; }
  advance(min) {
    const before = this.day;
    this.s.t += min;
    if (this.day !== before) this.rollDaily();
  }
  dateText() {
    const d = this.day, sem = Math.floor(d / 112), week = Math.floor((d % 112) / 7) + 1;
    const st = seasonState(d);
    return `${2026 + Math.floor(sem / 2)}년 ${sem % 2 + 1}학기 ${week}주차 ${DAYS[d % 7]} · ${SEASON_LABEL[st.season]}${st.snowing ? ' 눈' : ''}`;
  }
  timeText() {
    const m = Math.floor(this.minuteOfDay);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  }

  // ---------------------------------------------------------- 매 프레임
  update(dt) {
    if (!this.running) return;
    const s = this.s, p = this.player;
    const paused = this.modalOpen || this.mapOpen;
    this.input.enabled = !paused;
    if (!paused) {
      this.advance(dt * 1.0); // 현실 1초 = 게임 1분
      const drain = p.running ? 0.35 : p.riding ? 0.03 : p.speed > 0.5 ? 0.04 : 0;
      s.energy = Math.max(0, s.energy - drain * dt);
      if (p.moved > 0 && p.moved < 5) {
        if (p.riding) { s.stats.bike += p.moved; this.emit('bike', p.moved); }
        else { s.stats.walk += p.moved; this.emit('walk', p.moved); }
      }
    }

    // 장소 판정은 0.2초마다
    this.zoneTimer -= dt;
    if (this.zoneTimer <= 0) { this.zoneTimer = 0.2; this.checkZones(); }

    // 단축키
    const k = (a, b) => this.input.consume(a) || (b && this.input.consume(b));
    if (!paused) {
      if (k('e', 'ㄷ') || k('enter')) this.interact();
      if (k('m', 'ㅡ')) this.openMap();
      if (k('b', 'ㅠ')) this.openStamps();
      if (k('i', 'ㅑ')) this.openBag();
    } else if (k('escape')) { this.closeModal(); this.closeMap(); }
    else if (this.modalOpen) {
      for (let i = 1; i <= 9; i++) if (k(String(i))) { const b = $('m-btns').children[i - 1]; if (b && !b.disabled) b.click(); }
      if (k('e', 'ㄷ') || k(' ')) { const b = $('m-btns').querySelector('.btn.next'); if (b) b.click(); }
    } else if (this.mapOpen && k('m', 'ㅡ')) this.closeMap();

    // 목표 기둥
    const tg = this.targetPos();
    if (tg) {
      const near = Math.hypot(tg[0] - p.pos.x, tg[1] - p.pos.z);
      this.beacon.visible = near > 6;
      this.beacon.position.set(tg[0], this.world.terrain.heightAt(tg[0], tg[1]), tg[1]);
      this.beacon.material.opacity = (0.22 + Math.sin(performance.now() / 300) * 0.08) * Math.min(1, Math.max(0, (near - 6) / 30));
      if (this.waypoint && Math.hypot(tg[0] - p.pos.x, tg[1] - p.pos.z) < 10) { this.waypoint = null; this.toast('목적지에 도착했어요'); }
    } else this.beacon.visible = false;

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) { this.hudTimer = 0.25; this.refreshHUD(); }
    this.miniTimer -= dt;
    if (this.miniTimer <= 0) { this.miniTimer = 1 / 20; this.drawMinimap(); }
    this.saveTimer -= dt;
    if (this.saveTimer <= 0) { this.saveTimer = 20; this.save(); }
  }

  checkZones() {
    const { x, z } = this.player.pos;
    let near = null, nearD = Infinity;
    const inside = [];
    for (const P of this.places) {
      const d = this.placeDist(P, x, z);
      const was = this.zoneOf.get(P.id);
      if (d <= 0 && !was) this.enterPlace(P);
      this.zoneOf.set(P.id, d <= 0);
      if (d <= 0 && P.actions.length) inside.push(P);
      if (d < nearD) { nearD = d; near = P; }
    }
    // 점 장소(가게 등)를 앞에, 건물을 뒤에
    this.nearPlaces = inside.sort((a, b) => (b.point ? 1 : 0) - (a.point ? 1 : 0));
    $('where').textContent = nearD <= 18 ? `📍 ${near.name}${nearD > 0 ? ' 근처' : ''}` : '';

    // 상호작용 대상 고르기: 인물 > 고양이 > 따릉이 > 장소
    // 가장 가까운 것을 고른다. 장소는 거리 2m로 친다.
    let cur = null, best = Infinity;
    const offer = (d, max, c) => { if (d < max && d < best) { best = d; cur = c; } };
    for (const pp of this.people.list) offer(Math.hypot(pp.x - x, pp.z - z), 2.6, { kind: 'npc', ref: pp, text: `${pp.name}에게 말 걸기` });
    for (const c of this.cats.list) offer(Math.hypot(c.x - x, c.z - z), 1.8, { kind: 'cat', ref: c, text: `고양이 ${c.name}` });
    for (const st of this.stations) offer(Math.hypot(st.x - x, st.z - z), 4.5, { kind: 'bike', ref: st, text: this.player.riding ? '따릉이 반납하기' : '따릉이 빌리기' });
    if (this.nearPlaces.length) offer(2, 3, { kind: 'place', ref: this.nearPlaces, text: this.nearPlaces.map((P) => P.name).join(', ') });
    this.current = cur;
    const pr = $('prompt');
    if (cur && !this.modalOpen) {
      pr.innerHTML = `<kbd>${this.input.isTouch ? '👆' : 'E'}</kbd>${esc(cur.text)}`;
      pr.classList.remove('hidden');
    } else pr.classList.add('hidden');
  }

  enterPlace(P) {
    const s = this.s;
    if (P.stamp && !s.stamps[P.id]) {
      s.stamps[P.id] = this.day + 1;
      const total = this.places.filter((p) => p.stamp).length;
      this.toast(`${P.icon} 도장 획득! ${P.name} (${Object.keys(s.stamps).length}/${total})`, 'gold');
      this.gainXP(15);
      this.checkQuest();
      this.save();
    }
    const d = s.daily;
    if (!d.visited.includes(P.id)) { d.visited.push(P.id); this.emit('visit', 1); }
  }

  // ---------------------------------------------------------- 상호작용
  interact() {
    const c = this.current;
    if (!c) return;
    if (c.kind === 'npc') this.talkTo(c.ref);
    else if (c.kind === 'cat') this.catMenu(c.ref);
    else if (c.kind === 'bike') this.bikeMenu(c.ref);
    else this.placeMenu(c.ref);
  }

  talkTo(pp) {
    let i = 0;
    const lines = pp.talk;
    const step = () => {
      const last = i >= lines.length - 1;
      this.modal(pp.name, `<p><span class="speaker">${esc(pp.name)}</span>${esc(lines[i])}</p>`, [
        { label: last ? '고마워요' : '다음', cls: 'primary next', keep: !last, onClick: () => { if (last) { this.emit('talk', pp.id); } else { i++; step(); } } },
      ]);
    };
    step();
  }

  catMenu(c) {
    const s = this.s;
    const st = s.cats[c.id] ||= { love: 0, petDay: -1 };
    if (!st.met) { st.met = true; this.toast(`🐱 고양이 도감에 ${c.name} 등록!`, 'good'); }
    const hearts = '❤️'.repeat(Math.min(5, Math.floor(st.love / 2))) || '🤍';
    const canPet = st.petDay !== this.day;
    this.modal(`고양이 ${c.name}`, `<p>${esc(c.note)}</p><p class="muted small">친밀도 ${hearts}</p>`, [
      { label: '쓰다듬기', sub: canPet ? '하루 한 번' : '오늘은 이미 쓰다듬었어요', disabled: !canPet, onClick: () => {
        st.love += 1; st.petDay = this.day; this.gainXP(5); this.emit('pet', 1);
        this.toast(`${c.name}가 눈을 지그시 감는다. 골골골…`);
      } },
      { label: '간식 주기', sub: s.inv.churu ? `고양이 간식 ${s.inv.churu}개` : '편의점에서 살 수 있어요', disabled: !s.inv.churu, onClick: () => {
        s.inv.churu--; st.love += 3; this.gainXP(10); this.emit('pet', 1);
        this.toast(`${c.name}가 간식을 순식간에 먹어 치웠다!`, 'good');
      } },
    ]);
  }

  bikeMenu(st) {
    const p = this.player, s = this.s;
    if (p.riding) {
      this.modal('따릉이 반납', `<p>${esc(st.name)} 정류장에 자전거를 세웠어요.</p>`, [
        { label: '반납하기', cls: 'primary', onClick: () => { p.setRiding(false); this.toast('반납 완료. 오늘도 안전하게!'); } },
      ]);
    } else {
      this.modal('따릉이 대여', `<p>${esc(st.name)} 정류장이에요. 자전거를 타면 훨씬 빨라요. 다른 정류장에서 반납할 수 있어요.</p>`, [
        { label: '1시간권 빌리기', sub: won(1000), cls: 'primary', disabled: s.money < 1000, onClick: () => {
          s.money -= 1000; p.setRiding(true); this.toast('🚲 출발! 반납은 아무 정류장에서나');
        } },
      ]);
    }
  }

  placeMenu(list) {
    const P = list[0], multi = list.length > 1;
    const btns = list.flatMap((Q) => Q.actions.map((a) => {
      const b = this.actionButton(Q, a);
      if (multi) b.label = `${Q.icon} ${b.label}`;
      return b;
    }));
    const desc = P.stamp ? (this.s.stamps[P.id] ? '도장을 받은 명소예요.' : '명소예요. 들르면 도장을 받아요.') : '';
    this.modal(multi ? list.map((Q) => `${Q.icon} ${Q.name}`).join('  ') : `${P.icon} ${P.name}`, `<p class="muted small">${desc} ${this.timeText()}, 체력 ${Math.round(this.s.energy)}</p>`, btns);
  }

  actionButton(P, a) {
    const s = this.s, h = this.hour;
    const majors = deptOf(s).subjects;
    switch (a.type) {
      case 'lecture': {
        const sub = SUBJECTS[a.subject];
        const course = sub.courses[(this.day + P.id.length) % sub.courses.length];
        const major = majors.includes(a.subject);
        const open = h >= 9 && h < 18;
        return { label: `${course} 수업 듣기${major ? ' (전공)' : ''}`, sub: open ? '체력 12, 75분' : '수업 시간 09~18시', disabled: !open || s.energy < 12,
          onClick: () => this.lecture(P, a.subject, course, major), keep: true };
      }
      case 'study': {
        const open = h >= 7 || h < 1;
        return { label: a.label, sub: open ? '체력 10, 2시간' : '열람실 07~01시', disabled: !open || s.energy < 10, onClick: () => {
          s.energy -= 10; this.advance(120);
          const burst = Math.random() < 0.15;
          this.gainXP(burst ? 70 : 35);
          this.toast(burst ? '집중력 폭발! 경험치 두 배' : '두 시간 동안 집중해서 공부했다.', burst ? 'gold' : '');
          this.emit('study', 1); this.emit('action', { type: 'study', place: P.id });
        } };
      }
      case 'nap':
        return { label: a.label, sub: '체력 +20, 1시간', onClick: () => { s.energy = Math.min(s.maxEnergy, s.energy + 20); this.advance(60); this.toast('책상에 엎드려 꿀잠을 잤다. 침 자국 주의.'); } };
      case 'eat': {
        const open = h >= a.open[0] && h < a.open[1];
        return { label: a.label, sub: open ? `${won(a.price)}, 체력 +${a.energy}` : `영업 ${a.open[0]}~${a.open[1]}시`, disabled: !open || s.money < a.price, onClick: () => {
          s.money -= a.price; s.energy = Math.min(s.maxEnergy, s.energy + a.energy); this.advance(30); s.stats.meals++;
          this.toast(pick(['든든하게 한 끼 먹었다.', '오늘 메뉴 성공적!', '밥 먹으니 살 것 같다.']));
          this.emit('eat', 1); this.emit('action', { type: 'eat', place: P.id });
        } };
      }
      case 'cafe':
        return { label: a.label, sub: `${won(a.price)}, 체력 +${a.energy}`, disabled: s.money < a.price, onClick: () => {
          s.money -= a.price; s.energy = Math.min(s.maxEnergy, s.energy + a.energy); this.advance(10); this.toast('☕ 카페인 충전 완료');
        } };
      case 'shop':
        return { label: a.label, keep: true, onClick: () => this.shopMenu(P, a.shop) };
      case 'job':
        return { label: a.label, sub: `+${won(a.pay)}, 체력 ${a.cost}`, disabled: s.energy < a.cost || !(h >= 9 && h < 20), onClick: () => {
          s.energy -= a.cost; s.money += a.pay; this.advance(a.hours * 60); this.gainXP(15);
          this.toast(`아르바이트 끝! ${won(a.pay)} 벌었다.`, 'good');
        } };
      case 'sleep':
        return { label: a.label, sub: h >= 20 || h < 5 ? '내일 아침 7시 30분까지' : '낮잠 2시간', onClick: () => {
          this.player.setRiding(false);
          if (h >= 20 || h < 5) {
            const target = (h >= 20 ? this.day + 1 : this.day) * 1440 + 7.5 * 60;
            this.advance(target - this.s.t);
            s.energy = s.maxEnergy;
            this.toast('푹 자고 일어났다. 좋은 아침!', 'good');
          } else {
            this.advance(120); s.energy = Math.min(s.maxEnergy, s.energy + 35); this.toast('달콤한 낮잠을 잤다.');
          }
          this.save();
        } };
      case 'exercise': {
        const done = s.flags.exDay === this.day;
        return { label: a.label, sub: done ? '체력 15, 1시간' : `체력 15, 1시간, 최대 체력 +${a.gain}`, disabled: s.energy < 15, onClick: () => {
          s.energy -= 15; this.advance(60); this.gainXP(15);
          if (!done) { s.flags.exDay = this.day; s.maxEnergy = Math.min(180, s.maxEnergy + a.gain); this.toast(`땀 흘리고 나니 개운하다. 최대 체력 +${a.gain}`, 'good'); }
          else this.toast('오늘 운동 두 번째! 몸이 가볍다.');
          this.emit('exercise', 1);
        } };
      }
      case 'wish':
        return { label: a.label, sub: won(100), disabled: s.money < 100, onClick: () => {
          s.money -= 100;
          if (s.flags.wishDay !== this.day) { s.flags.wishDay = this.day; this.gainXP(10); }
          this.toast(pick(WISHES));
          this.emit('action', { type: 'wish', place: P.id });
        } };
      case 'museum':
        return { label: a.label, sub: s.flags.museumDay === this.day ? '오늘은 이미 관람했어요' : '시립대 상식 퀴즈 1문제', keep: true, onClick: () => this.museum() };
      case 'show': {
        const open = h >= 12 && h < 21, done = s.flags.showDay === this.day;
        return { label: a.label, sub: done ? '오늘 공연은 끝났어요' : open ? '1시간 30분' : '공연 12~21시', disabled: done || !open, onClick: () => {
          s.flags.showDay = this.day; this.advance(90); this.gainXP(25); s.energy = Math.min(s.maxEnergy, s.energy + 5);
          this.toast(pick(SHOWS));
        } };
      }
      case 'idcard':
        return { label: a.label, sub: s.inv.idcard ? '이미 받았어요' : '', disabled: !!s.inv.idcard, onClick: () => {
          s.inv.idcard = 1;
          this.modal('🪪 학생증 발급', `<p>${esc(s.name)}<br><span class="muted">${esc(COLLEGES.find((c) => c.id === s.college).name)} ${esc(deptOf(s).name)} · 학번 ${s.sid}</span></p><p>이제 정식 시립대생이에요. 학번은 잊지 마세요!</p>`, [{ label: '확인', cls: 'primary next' }]);
          this.emit('action', { type: 'idcard', place: P.id });
        }, keep: true };
      case 'scholarship': {
        const week = Math.floor(this.day / 7);
        const gpa = s.gc ? s.gp / s.gc : 0;
        const ok = s.flags.scholarWeek !== week && gpa >= 3.5 && s.gc >= 3;
        return { label: a.label, sub: s.flags.scholarWeek === week ? '이번 주는 이미 받았어요' : `평점 3.5 이상, 수업 3개 이상 (지금 ${gpa.toFixed(2)})`, disabled: !ok, onClick: () => {
          s.flags.scholarWeek = week; s.money += 50000; this.toast('🎓 성적 장학금 ₩50,000 지급!', 'gold');
        } };
      }
      case 'view': {
        const done = s.flags.viewDay === this.day;
        return { label: a.label, sub: done ? '오늘은 이미 봤어요' : '', onClick: () => {
          if (!done) { s.flags.viewDay = this.day; this.gainXP(30); }
          this.toast(pick(VIEW_LINES));
          this.emit('action', { type: 'view', place: P.id });
        } };
      }
      case 'rest': {
        const ok = (s.flags.restAt || -999) < s.t - 60;
        return { label: a.label, sub: ok ? '체력 +8, 20분' : '조금 전에 쉬었어요', disabled: !ok, onClick: () => {
          s.flags.restAt = s.t; s.energy = Math.min(s.maxEnergy, s.energy + 8); this.advance(20); this.toast('바람이 선선하다. 잠깐의 여유.');
        } };
      }
    }
    return { label: a.label || a.type, disabled: true };
  }

  shopMenu(P, shopId) {
    const s = this.s;
    const items = SHOPS[shopId];
    this.modal(`${P.icon} ${P.name}`, `<p class="muted small">가진 돈 ${won(s.money)}</p>`, items.map((it) => ({
      label: `${ITEMS[it.id]?.icon || ''} ${it.name}`, sub: `${won(it.price)} · ${it.desc}`, disabled: s.money < it.price, keep: true,
      onClick: () => { s.money -= it.price; s.inv[it.id] = (s.inv[it.id] || 0) + 1; this.toast(`${it.name}을(를) 샀다.`); this.shopMenu(P, shopId); },
    })));
  }

  // 수업: 퀴즈 3문제
  lecture(P, subject, course, major) {
    const s = this.s;
    s.energy -= 12;
    const pool = shuffle(QUIZ[subject]).slice(0, 3);
    if (Math.random() < 0.25) pool[2] = pick(QUIZ.uos);
    const useNote = (s.inv.note || 0) > 0;
    if (useNote) s.inv.note--;
    let n = 0, right = 0;
    const ask = () => {
      const q = pool[n];
      const order = shuffle(q.a.map((t, i) => ({ t, ok: i === q.c })));
      if (useNote) { const wrong = order.findIndex((o) => !o.ok); order[wrong].removed = true; }
      const html = `<div class="quiz-meta"><span>${esc(course)}${major ? ' · 전공' : ''}</span><span>${n + 1} / 3${useNote ? ' · 📝 요약 노트' : ''}</span></div><div class="quiz-q">${esc(q.q)}</div>`;
      let answered = false;
      this.modal(`${P.icon} ${P.name} 강의실`, html, order.map((o, i) => ({
        label: `${i + 1}. ${o.removed ? '<s class="muted">' + esc(o.t) + '</s>' : esc(o.t)}`, raw: true, disabled: o.removed, keep: true,
        onClick: (btn) => {
          if (answered) return;
          answered = true;
          if (o.ok) right++;
          btn.classList.add(o.ok ? 'correct' : 'wrong');
          if (!o.ok) [...$('m-btns').children].forEach((b, j) => { if (order[j].ok) b.classList.add('correct'); });
          setTimeout(() => { n++; if (n < 3) ask(); else finish(); }, o.ok ? 550 : 1100);
        },
      })), { noClose: true });
    };
    const finish = () => {
      const [g, pts] = GRADES[right];
      this.advance(75);
      const xp = Math.round((20 + right * 12) * (major ? 1.25 : 1));
      s.stats.lectures++;
      let txt = '';
      if (right > 0) {
        const lv0 = Math.min(4, 1 + Math.floor(s.credits / 30));
        s.credits += 3; s.gp += pts; s.gc += 1;
        const lv1 = Math.min(4, 1 + Math.floor(s.credits / 30));
        txt = `<p>3학점 이수! 지금까지 ${s.credits}학점.</p>`;
        if (lv1 > lv0) setTimeout(() => this.toast(`🎉 ${lv1}학년으로 진급했어요!`, 'gold'), 600);
      } else txt = '<p>아쉽지만 이번 수업은 이수하지 못했어요. 다음엔 요약 노트를 챙겨 보세요.</p>';
      this.modal('수업 끝', `<div class="grade">${g}</div><p style="text-align:center">${right} / 3 정답 · 경험치 +${xp}</p>${txt}`, [{ label: '확인', cls: 'primary next' }]);
      this.gainXP(xp);
      this.emit('lecture', 1);
      this.emit('action', { type: 'lecture', place: P.id });
      this.checkQuest();
      if (s.credits >= 120 && !s.graduated) { s.graduated = true; setTimeout(() => this.graduate(), 900); }
      this.save();
    };
    ask();
  }

  museum() {
    const s = this.s;
    const fact = pick(MUSEUM_FACTS);
    if (s.flags.museumDay === this.day) {
      this.modal('🏺 박물관', `<p>${esc(fact)}</p>`, [{ label: '확인', cls: 'primary next' }]);
      return;
    }
    s.flags.museumDay = this.day;
    const q = pick(QUIZ.uos);
    const order = shuffle(q.a.map((t, i) => ({ t, ok: i === q.c })));
    this.modal('🏺 박물관', `<p>${esc(fact)}</p><div class="quiz-q">${esc(q.q)}</div>`, order.map((o, i) => ({
      label: `${i + 1}. ${o.t}`, keep: true, onClick: (btn) => {
        btn.classList.add(o.ok ? 'correct' : 'wrong');
        if (o.ok) this.gainXP(25);
        setTimeout(() => { this.forceCloseModal(); this.toast(o.ok ? '정답! 경험치 +25' : `아쉬워요. 정답은 "${q.a[q.c]}"`); }, 800);
      },
    })), { noClose: true });
    this.advance(40);
  }

  graduate() {
    const s = this.s;
    const gpa = s.gc ? (s.gp / s.gc).toFixed(2) : '0.00';
    this.modal('🎓 졸업을 축하해요!', `<p>${esc(s.name)}님, 120학점을 모두 채웠어요.</p>
      <ul class="list"><li><span>평점</span><b>${gpa} / 4.5</b></li><li><span>들은 수업</span><b>${s.stats.lectures}개</b></li>
      <li><span>모은 도장</span><b>${Object.keys(s.stamps).length}개</b></li><li><span>걸은 거리</span><b>${(s.stats.walk / 1000).toFixed(1)}km</b></li></ul>
      <p class="muted small">졸업 뒤에도 캠퍼스를 계속 돌아다닐 수 있어요.</p>`, [{ label: '계속하기', cls: 'primary next' }]);
  }

  // ---------------------------------------------------------- 성장
  gainXP(n) {
    const s = this.s;
    s.xp += n;
    let need = this.xpNeed();
    while (s.xp >= need) {
      s.xp -= need; s.lv++; s.maxEnergy = Math.min(180, s.maxEnergy + 3); s.energy = s.maxEnergy;
      this.toast(`⬆️ 레벨 업! Lv.${s.lv} · 체력 회복`, 'gold');
      need = this.xpNeed();
    }
  }
  xpNeed() { return 100 + (this.s.lv - 1) * 50; }

  // ---------------------------------------------------------- 퀘스트, 할 일
  emit(ev, info) {
    const s = this.s;
    // 오늘의 할 일
    for (const t of s.daily.tasks) {
      const def = DAILY.find((d) => d.id === t.id);
      if (!def || t.done || def.ev !== ev) continue;
      t.prog += typeof info === 'number' ? info : 1;
      if (t.prog >= def.count) {
        t.done = true;
        this.gainXP(25); s.money += 3000;
        this.toast(`✅ 오늘의 할 일: ${def.text} (+25 XP, ₩3,000)`, 'good');
        if (s.daily.tasks.every((x) => x.done)) { this.gainXP(50); this.toast('🌟 오늘의 할 일 모두 완료! 보너스 +50 XP', 'gold'); }
      }
    }
    // 본 퀘스트
    const q = MAIN_QUESTS[s.quest];
    if (!q) return;
    const g = q.goal;
    if ((g.talk && ev === 'talk' && info === g.talk)
      || (g.action && ev === 'action' && info.type === g.action && (!g.place || info.place === g.place))) this.completeQuest();
  }
  checkQuest() {
    const s = this.s, q = MAIN_QUESTS[s.quest];
    if (!q) return;
    if ((q.goal.stamps && Object.keys(s.stamps).length >= q.goal.stamps) || (q.goal.credits && s.credits >= q.goal.credits)) this.completeQuest();
  }
  completeQuest() {
    const s = this.s, q = MAIN_QUESTS[s.quest];
    const r = q.reward || {};
    s.quest++;
    if (r.money) s.money += r.money;
    const parts = [r.xp ? `+${r.xp} XP` : '', r.money ? won(r.money) : ''].filter(Boolean).join(', ');
    setTimeout(() => {
      this.toast(`🏁 퀘스트 완료: ${q.title} ${parts ? `(${parts})` : ''}`, 'gold');
      if (r.xp) this.gainXP(r.xp);
      const next = MAIN_QUESTS[s.quest];
      if (next) setTimeout(() => this.toast(`새 퀘스트: ${next.title}`), 1200);
      this.checkQuest();
      this.save();
    }, 350);
  }
  rollDaily() {
    const s = this.s;
    if (!s || s.daily.day === this.day) return;
    s.daily = { day: this.day, tasks: shuffle(DAILY).slice(0, 3).map((d) => ({ id: d.id, prog: 0, done: false })), visited: [] };
    if (this.running) this.toast('📅 새로운 하루! 오늘의 할 일이 바뀌었어요');
  }

  targetPos() {
    if (this.waypoint) return this.waypoint;
    const s = this.s, q = MAIN_QUESTS[s.quest];
    if (!q) return null;
    const p = this.player.pos;
    if (q.target.startsWith('npc:')) { const pp = this.people.list.find((o) => o.id === q.target.slice(4)); return pp ? [pp.x, pp.z] : null; }
    if (q.target.startsWith('place:')) { const P = this.placeById[q.target.slice(6)]; return P ? P.spot : null; }
    const nearest = (list) => list.sort((a, b) => Math.hypot(a.spot[0] - p.x, a.spot[1] - p.z) - Math.hypot(b.spot[0] - p.x, b.spot[1] - p.z))[0]?.spot || null;
    if (q.target === 'college') {
      const sub = deptOf(s).subjects[0];
      return nearest(this.places.filter((P) => P.actions.some((a) => a.type === 'lecture' && a.subject === sub)));
    }
    if (q.target === 'stamp') return nearest(this.places.filter((P) => P.stamp && !s.stamps[P.id]));
    return null;
  }

  // ---------------------------------------------------------- HUD
  refreshHUD() {
    const s = this.s;
    if (!s) return;
    const col = COLLEGES.find((c) => c.id === s.college);
    $('p-name').textContent = s.name;
    $('p-id').textContent = s.sid;
    const year = Math.min(4, 1 + Math.floor(s.credits / 30));
    $('p-college').textContent = `${deptOf(s).name} ${s.graduated ? '졸업생' : `${year}학년`}`;
    $('p-college').title = col.name;
    $('b-energy').style.width = `${(s.energy / s.maxEnergy) * 100}%`;
    $('t-energy').textContent = `${Math.round(s.energy)}/${s.maxEnergy}`;
    $('t-lv').textContent = `Lv.${s.lv}`;
    $('b-xp').style.width = `${(s.xp / this.xpNeed()) * 100}%`;
    $('t-xp').textContent = `${s.xp}/${this.xpNeed()}`;
    $('t-money').textContent = won(s.money);
    $('t-credit').textContent = `${s.credits}학점`;
    $('t-gpa').textContent = `평점 ${s.gc ? (s.gp / s.gc).toFixed(2) : '-'}`;
    $('c-time').textContent = this.timeText();
    $('c-date').textContent = this.dateText();
    const q = MAIN_QUESTS[s.quest];
    $('q-title').textContent = this.waypoint ? '📌 길 안내 중' : q ? q.title : '모든 퀘스트 완료!';
    $('q-desc').textContent = this.waypoint ? '지도에서 고른 곳으로 가는 중이에요. (지도에서 다시 누르면 취소)' : q ? q.desc : '자유롭게 캠퍼스 생활을 즐겨 보세요.';
    const tg = this.targetPos();
    if (tg) {
      const d = Math.hypot(tg[0] - this.player.pos.x, tg[1] - this.player.pos.z);
      $('q-dist').textContent = `목표까지 ${d < 1000 ? Math.round(d) + 'm' : (d / 1000).toFixed(1) + 'km'} · 노란 빛기둥을 따라가요`;
    } else $('q-dist').textContent = '';
    $('daily').innerHTML = s.daily.tasks.map((t) => {
      const d = DAILY.find((x) => x.id === t.id);
      const prog = d.count > 10 ? `${Math.min(d.count, Math.round(t.prog))}m` : `${Math.min(d.count, t.prog)}/${d.count}`;
      return `<li class="${t.done ? 'done' : ''}">${t.done ? '✓' : '○'} ${esc(d.text)} <span>${t.done ? '' : prog}</span></li>`;
    }).join('');
  }

  toast(text, cls = '') {
    const el = document.createElement('div');
    el.className = `toast ${cls}`;
    el.textContent = text;
    $('toasts').appendChild(el);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
    setTimeout(() => el.remove(), 3300);
  }

  // ---------------------------------------------------------- 대화창
  modal(title, html, buttons = [], opt = {}) {
    $('m-title').textContent = title;
    $('m-body').innerHTML = html;
    const box = $('m-btns');
    box.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button');
      el.className = `btn ${b.cls || ''}`;
      el.innerHTML = `<span>${b.raw ? b.label : esc(b.label)}</span>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}`;
      el.disabled = !!b.disabled;
      el.onclick = () => {
        if (!b.keep) this.closeModal();
        b.onClick?.(el);
        this.refreshHUD();
      };
      box.appendChild(el);
    }
    $('modal').querySelector('[data-close]').style.visibility = opt.noClose ? 'hidden' : 'visible';
    this.modalNoClose = !!opt.noClose;
    $('modal').classList.remove('hidden');
    $('prompt').classList.add('hidden');
    this.modalOpen = true;
  }
  closeModal() {
    if (this.modalNoClose && this.modalOpen) return;
    $('modal').classList.add('hidden');
    this.modalOpen = false;
  }
  forceCloseModal() { this.modalNoClose = false; this.closeModal(); }

  openStamps() {
    const s = this.s;
    const st = this.places.filter((p) => p.stamp);
    const got = st.filter((p) => s.stamps[p.id]).length;
    const cats = CATS.map((c) => {
      const m = s.cats[c.id];
      return `<div class="stamp ${m?.met ? 'got' : ''}"><div class="ico">🐱</div>${m?.met ? esc(c.name) : '???'}</div>`;
    }).join('');
    this.modal(`🏅 도장판 ${got}/${st.length}`, `<div class="grid">${st.map((p) => `<div class="stamp ${s.stamps[p.id] ? 'got' : ''}"><div class="ico">${p.icon}</div>${esc(p.name)}</div>`).join('')}</div>
      <p style="margin-top:16px"><b>고양이 도감</b> <span class="muted small">${Object.values(s.cats).filter((c) => c.met).length}/${CATS.length}</span></p><div class="grid">${cats}</div>`, []);
  }
  openBag() {
    const s = this.s;
    const rows = Object.entries(s.inv).filter(([, n]) => n > 0);
    this.modal('🎒 가방', `<p class="muted small">가진 돈 ${won(s.money)} · 학번 ${s.sid}</p>${rows.length ? '' : '<p class="muted">가방이 비어 있어요.</p>'}`, rows.map(([id, n]) => {
      const it = ITEMS[id] || { name: id, icon: '📦' };
      return { label: `${it.icon} ${it.name} × ${n}`, sub: it.use ? '사용하기' : '', disabled: !it.use, keep: true, onClick: () => {
        s.inv[id]--; if (it.use.energy) s.energy = Math.min(s.maxEnergy, s.energy + it.use.energy);
        this.toast(`${it.name} 사용! 체력 +${it.use.energy}`); this.openBag();
      } };
    }));
  }
  openSystem() {
    const gfx = new URLSearchParams(location.search).get('gfx');
    this.modal('⚙️ 메뉴', `<p class="muted small">진행은 이 브라우저에 자동 저장돼요.<br>지도 © OpenStreetMap contributors (ODbL) · 고도 AWS Terrain Tiles · 3D three.js<br>서울시립대학교 계산지능및데이터분석연구실에서 만들었습니다.</p>`, [
      { label: '지금 저장하기', onClick: () => { this.save(); this.toast('저장했어요'); } },
      { label: `계절: ${SETTING_LABEL(seasonSetting())}`, sub: '바꾸기', keep: true, onClick: () => this.openSeason() },
      { label: gfx === 'low' ? '그래픽: 낮음 → 높음으로' : '그래픽: 높음 → 낮음으로', sub: '새로고침', onClick: () => { this.save(); const u = new URL(location.href); u.searchParams.set('gfx', gfx === 'low' ? 'high' : 'low'); location.href = u; } },
      { label: '처음부터 다시 하기', sub: '저장이 지워져요', keep: true, onClick: () => {
        this.modal('정말 지울까요?', '<p>지금까지의 진행이 모두 사라져요.</p>', [
          { label: '지우고 새로 시작', cls: 'primary', onClick: () => { localStorage.removeItem(SAVE_KEY); location.reload(); } },
          { label: '취소' },
        ]);
      } },
    ]);
  }

  // 계절 고르기: 자동이면 학사 일정(1학기 3월~6월, 2학기 9월~12월)을 따른다
  openSeason() {
    const d = dateOfDay(this.day), now = seasonSetting();
    const opts = ['auto', ...SEASONS, 'snow'];
    this.modal('🍂 계절', `<p class="muted small">오늘은 ${d.month}월 ${d.date}일이에요. 자동으로 두면 학사 일정에 따라 초봄 → 벚꽃 → 봄 → 여름 → 초가을 → 단풍 → 늦가을 → 겨울로 바뀌어요.</p>`,
      opts.map((v) => ({ label: `${v === now ? '✓ ' : ''}${SETTING_LABEL(v)}`, onClick: () => { setSeasonSetting(v); this.refreshHUD(); } })));
  }

  bindUI() {
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { this.closeModal(); this.closeMap(); }));
    $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') this.closeModal(); });
    $('mapview').addEventListener('click', (e) => { if (e.target.id === 'mapview') this.closeMap(); });
    $('prompt').addEventListener('click', () => this.interact());
    $('minimap-wrap').addEventListener('click', () => this.openMap());
    document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
      const w = b.dataset.open;
      if (w === 'map') this.openMap(); else if (w === 'stamps') this.openStamps(); else if (w === 'bag') this.openBag(); else this.openSystem();
    }));
    $('bigmap').addEventListener('pointerdown', (e) => this.mapClick(e));
    addEventListener('resize', () => { if (this.mapOpen) this.drawBigMap(); });
    addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
  }

  // ---------------------------------------------------------- 지도
  buildMapBase() {
    const t = this.world.terrain, S = 2; // 1m = 2px
    const c = document.createElement('canvas');
    c.width = Math.ceil(t.w * S); c.height = Math.ceil(t.d * S);
    const g = c.getContext('2d');
    const X = (x) => (x - t.x0) * S, Z = (z) => (z - t.z0) * S;
    const path = (pts, close) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); if (close) g.closePath(); };
    g.fillStyle = '#d9d4c7'; g.fillRect(0, 0, c.width, c.height);
    path(this.data.campus, true); g.fillStyle = '#cfe0bf'; g.fill();
    for (const a of this.data.areas) {
      const col = { 'landuse=forest': '#a9c98f', 'natural=wood': '#a9c98f', 'leisure=park': '#bcd9a2', 'leisure=pitch': '#9fcf8a', 'leisure=track': '#d89a85', 'natural=water': '#8cc3e6', 'amenity=parking': '#cfcfcf', 'leisure=garden': '#bcd9a2' }[a.t];
      if (!col) continue;
      path(a.pts, true); g.fillStyle = col; g.fill();
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const r of this.data.roads) {
      const w = { secondary: 12, secondary_link: 7, residential: 6, service: 4, footway: 2, path: 1.6, steps: 2, pedestrian: 4 }[r.t] || 3;
      path(r.pts, false);
      g.strokeStyle = ['footway', 'path', 'steps', 'pedestrian'].includes(r.t) ? '#f3ede2' : '#ffffff';
      g.lineWidth = w * S; g.stroke();
    }
    for (const b of this.data.buildings) { path(b.pts, true); g.fillStyle = b.campus ? '#5b7fb4' : '#b3aca0'; g.fill(); }
    path(this.data.campus, true); g.strokeStyle = 'rgba(29,58,107,.6)'; g.lineWidth = 3; g.setLineDash([10, 6]); g.stroke(); g.setLineDash([]);
    this.mapBase = c;
    this.mapScale = S;
  }

  drawMinimap() {
    const cv = $('minimap'), g = cv.getContext('2d');
    const W = cv.width, R = W / 2, t = this.world.terrain, S = this.mapScale;
    const p = this.player.pos, range = 130; // 반지름 m
    const k = R / range;
    g.save();
    g.clearRect(0, 0, W, W);
    g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#d9d4c7'; g.fillRect(0, 0, W, W);
    g.drawImage(this.mapBase, (p.x - range - t.x0) * S, (p.z - range - t.z0) * S, range * 2 * S, range * 2 * S, 0, 0, W, W);
    const toMini = (x, z) => [R + (x - p.x) * k, R + (z - p.z) * k];
    // 인물 표시
    const q = MAIN_QUESTS[this.s.quest];
    for (const pp of this.people.list) {
      const [mx, my] = toMini(pp.x, pp.z);
      g.fillStyle = q && q.target === `npc:${pp.id}` ? '#ff9f1c' : '#f6c453';
      g.beginPath(); g.arc(mx, my, 3.5, 0, Math.PI * 2); g.fill();
    }
    // 목표
    const tg = this.targetPos();
    if (tg) {
      let [mx, my] = toMini(tg[0], tg[1]);
      const dx = mx - R, dy = my - R, L = Math.hypot(dx, dy);
      if (L > R - 10) { mx = R + dx / L * (R - 10); my = R + dy / L * (R - 10); }
      g.fillStyle = '#ff9f1c'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.arc(mx, my, 6, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    // 시야
    const yaw = this.cam.yaw;
    g.fillStyle = 'rgba(63,167,255,.18)';
    g.beginPath(); g.moveTo(R, R);
    g.arc(R, R, 40, Math.atan2(-Math.cos(yaw), -Math.sin(yaw)) - 0.5, Math.atan2(-Math.cos(yaw), -Math.sin(yaw)) + 0.5);
    g.closePath(); g.fill();
    // 나
    g.translate(R, R); g.rotate(-this.player.heading + Math.PI);
    g.fillStyle = '#1d3a6b'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke();
    g.restore();
    g.fillStyle = 'rgba(0,0,0,.55)'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('N', R, 13);
  }

  openMap() { this.mapOpen = true; $('mapview').classList.remove('hidden'); this.drawBigMap(); }
  closeMap() { this.mapOpen = false; $('mapview').classList.add('hidden'); }
  drawBigMap() {
    const cv = $('bigmap'), r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const g = cv.getContext('2d'), t = this.world.terrain;
    // 캠퍼스가 꽉 차게
    const cb = polyBounds(this.data.campus), pad = 60;
    const vx0 = cb.minx - pad, vz0 = cb.minz - pad, vw = cb.maxx - cb.minx + pad * 2, vh = cb.maxz - cb.minz + pad * 2;
    const k = Math.min(cv.width / vw, cv.height / vh);
    const ox = (cv.width - vw * k) / 2, oz = (cv.height - vh * k) / 2;
    this.bigView = { k, ox, oz, vx0, vz0 };
    const toS = (x, z) => [ox + (x - vx0) * k, oz + (z - vz0) * k];
    g.fillStyle = '#d9d4c7'; g.fillRect(0, 0, cv.width, cv.height);
    const S = this.mapScale;
    const [sx0, sz0] = toS(t.x0, t.z0);
    g.drawImage(this.mapBase, sx0, sz0, (this.mapBase.width / S) * k, (this.mapBase.height / S) * k);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = Math.max(11, 12 * dpr);
    for (const P of this.places) {
      const [x, y] = toS(P.anchor[0], P.anchor[1]);
      const stamped = this.s.stamps[P.id];
      g.font = `${fs * 1.3}px sans-serif`;
      g.fillText(P.icon, x, y - fs * 0.6);
      g.font = `600 ${fs}px sans-serif`;
      g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(255,255,255,.9)';
      const label = P.name + (P.stamp ? (stamped ? ' ✓' : ' ○') : '');
      g.strokeText(label, x, y + fs * 0.75);
      g.fillStyle = P.stamp ? (stamped ? '#b8322a' : '#1d3a6b') : '#333';
      g.fillText(label, x, y + fs * 0.75);
      g.fillStyle = '#000';
    }
    const tg = this.targetPos();
    if (tg) {
      const [x, y] = toS(tg[0], tg[1]);
      g.strokeStyle = '#ff9f1c'; g.lineWidth = 4 * dpr;
      g.beginPath(); g.arc(x, y, 14 * dpr, 0, Math.PI * 2); g.stroke();
    }
    const [px, py] = toS(this.player.pos.x, this.player.pos.z);
    g.save(); g.translate(px, py); g.rotate(-this.player.heading + Math.PI);
    g.fillStyle = '#e2574c'; g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr;
    const u = 9 * dpr;
    g.beginPath(); g.moveTo(0, -u); g.lineTo(u * 0.75, u * 0.75); g.lineTo(0, u * 0.35); g.lineTo(-u * 0.75, u * 0.75); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  mapClick(e) {
    const cv = $('bigmap'), r = cv.getBoundingClientRect(), dpr = cv.width / r.width;
    const { k, ox, oz, vx0, vz0 } = this.bigView;
    const x = ((e.clientX - r.left) * dpr - ox) / k + vx0, z = ((e.clientY - r.top) * dpr - oz) / k + vz0;
    let best = null, bd = 30;
    for (const P of this.places) { const d = Math.hypot(P.anchor[0] - x, P.anchor[1] - z); if (d < bd) { bd = d; best = P; } }
    if (this.waypoint && !best && Math.hypot(this.waypoint[0] - x, this.waypoint[1] - z) < 30) { this.waypoint = null; this.toast('길 안내를 껐어요'); }
    else if (best) { this.waypoint = best.spot; this.toast(`📌 ${best.name}(으)로 길 안내를 시작해요`); }
    else { this.waypoint = [x, z]; this.toast('📌 고른 곳으로 길 안내를 시작해요'); }
    this.drawBigMap();
    this.refreshHUD();
  }
}

function area(pts) { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; return Math.abs(a / 2); }
function centroid(pts) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const f = pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
    a += f; cx += (pts[j][0] + pts[i][0]) * f; cz += (pts[j][1] + pts[i][1]) * f;
  }
  if (Math.abs(a) < 1e-6) return pts[0];
  return [cx / (3 * a), cz / (3 * a)];
}
