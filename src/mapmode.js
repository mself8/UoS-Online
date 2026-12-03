// 캠퍼스 3D 지도: RPG 와 따로 들어가 캠퍼스를 마음대로 둘러보는 모드 (디지털 트윈처럼 쓰기).
// 끌어서 옮기기, 돌리고 기울이기, 커서 쪽으로 확대, 건물을 눌러 정보 보기, 검색(초성도), 시간과 계절 바꾸기,
// 보던 자리를 링크로 나누기 (#map=x,z,거리,방위,기울기,시각,계절,건물).
// 카메라: 바라보는 점 T, 거리 d, 방위 yaw(0 이면 남쪽에 서서 북쪽을 본다), 내려다보는 각 pitch.
import * as THREE from 'three';
import { SEASONS, SEASON_LABEL, seasonOf } from './season.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const D_MIN = 12, D_MAX = 1600, P_MIN = 0.1, P_MAX = 1.5615; // 기울기 6도 ~ 89.5도
const HOME = { x: -15, z: -95, d: 600, yaw: 0, pitch: 1.0 };
const TOP_PITCH = P_MAX;
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const ALIAS = { 중도: '중앙도서관', 학관: '학생회관' };
const POI_ICON = { cafe: '☕', restaurant: '🍚', fast_food: '🍔', bakery: '🥐', convenience: '🏪', books: '📖', bank: '🏦', atm: '🏧', post_office: '📮', optician: '👓', bicycle_rental: '🚲' };

const squash = (s) => s.replace(/\s+/g, '');
const choOf = (s) => [...s].map((ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; }).join('');
const isCho = (s) => s.length > 0 && [...s].every((ch) => CHO.includes(ch));

function inPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function polyDist(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return inPoly(x, z, pts) ? 0 : best;
}
const fmtHour = (h) => { const m = Math.round(h * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export class MapMode {
  constructor({ world, data, camera, canvas, places }) {
    Object.assign(this, { world, data, camera, canvas, places });
    this.active = false;
    this.cur = { x: HOME.x, y: 0, z: HOME.z, d: HOME.d, yaw: HOME.yaw, pitch: HOME.pitch };
    this.goal = { ...this.cur };
    this.speed = 14; // 따라가는 빠르기 (날아갈 때는 느리게)
    this.focus = new THREE.Vector3();
    this.hour = 13; this.season = 'now';
    this.hideLabels = false; this.showPeople = true;
    this.keys = new Set();
    this.ray = new THREE.Raycaster();
    this.sel = null; // 고른 건물 { b, col }
    this.onExit = null;
    this.indexBuildings();
    this.buildSearch();
    this.bindUI();
    this.bindPointer();
    this.loadOverrides();
  }

  // ------------------------------------------------ 건물 찾기 준비: 10m 칸마다 걸치는 건물
  indexBuildings() {
    const byId = new Map(this.data.buildings.map((b) => [String(b.id), b]));
    this.byId = byId;
    this.cols = this.world.colliders.filter((c) => c.id != null && byId.has(String(c.id)) && !c.water);
    this.cell = new Map();
    this.maxTop = -Infinity;
    for (const c of this.cols) {
      this.maxTop = Math.max(this.maxTop, c.top);
      for (let i = Math.floor(c.minx / 10); i <= Math.floor(c.maxx / 10); i++)
        for (let j = Math.floor(c.minz / 10); j <= Math.floor(c.maxz / 10); j++) {
          const k = `${i},${j}`;
          if (!this.cell.has(k)) this.cell.set(k, []);
          this.cell.get(k).push(c);
        }
    }
  }
  buildingAt(x, y, z) {
    for (const c of this.cell.get(`${Math.floor(x / 10)},${Math.floor(z / 10)}`) || []) {
      if (y > c.top || x < c.minx || x > c.maxx || z < c.minz || z > c.maxz) continue;
      const b = this.byId.get(String(c.id));
      if (y < (b.base ?? b.y0) - 3) continue;
      if (inPoly(x, z, c.pts)) return c;
    }
    return null;
  }
  // 화면 점에서 광선을 쏴 처음 닿는 건물이나 땅
  pick(cx, cy) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    const o = this.ray.ray.origin, dir = this.ray.ray.direction, T = this.world.terrain;
    let t = 0;
    if (o.y > this.maxTop + 2 && dir.y < 0) t = (o.y - this.maxTop - 2) / -dir.y; // 가장 높은 지붕까지는 건너뛴다
    for (let n = 0; n < 6000 && t < 4000; n++) {
      const x = o.x + dir.x * t, y = o.y + dir.y * t, z = o.z + dir.z * t;
      const c = this.buildingAt(x, y, z);
      if (c) return { col: c, b: this.byId.get(String(c.id)), p: [x, y, z] };
      if (T.inBounds(x, z, 0) && y < T.heightAt(x, z)) return { p: [x, y, z] };
      if (dir.y >= 0 && y > this.maxTop + 50) break;
      t += clamp(t * 0.002, 0.35, 3);
    }
    return null;
  }
  // 바라보는 점 높이의 수평면과 광선이 만나는 곳 (끌어서 옮길 때)
  planeHit(cx, cy, y) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    const o = this.ray.ray.origin, dir = this.ray.ray.direction;
    if (dir.y > -0.03) return null;
    const t = Math.min((o.y - y) / -dir.y, this.cur.d * 4);
    return [o.x + dir.x * t, o.z + dir.z * t];
  }

  // ------------------------------------------------ 카메라
  place() {
    const c = this.cur, T = this.world.terrain;
    c.y = T.heightAt(c.x, c.z);
    const cp = Math.cos(c.pitch);
    let px = c.x + c.d * cp * Math.sin(c.yaw), py = c.y + c.d * Math.sin(c.pitch), pz = c.z + c.d * cp * Math.cos(c.yaw);
    py = Math.max(py, T.heightAt(px, pz) + 2.5);
    this.camera.position.set(px, py, pz);
    this.camera.lookAt(c.x, c.y, c.z);
    this.camera.updateMatrixWorld();
    this.focus.set(c.x, c.y, c.z);
  }
  // 바로 움직이기 (끌기): 지금 자리와 목표 자리를 함께 옮긴다
  nudge(k, dv) { this.cur[k] += dv; this.goal[k] += dv; }
  bound() {
    const T = this.world.terrain, m = 30;
    for (const s of [this.cur, this.goal]) {
      s.x = clamp(s.x, T.x0 + m, T.x0 + T.w - m); s.z = clamp(s.z, T.z0 + m, T.z0 + T.d - m);
      s.d = clamp(s.d, D_MIN, D_MAX); s.pitch = clamp(s.pitch, P_MIN, P_MAX);
    }
  }
  pan(dx, dz) { this.nudge('x', dx); this.nudge('z', dz); this.bound(); this.place(); }
  rotate(dyaw, dpitch) { this.nudge('yaw', dyaw); this.nudge('pitch', dpitch); this.bound(); this.place(); }
  zoomAt(f, cx, cy, smooth) {
    const s = smooth ? this.goal : this.cur;
    const nd = clamp(s.d * f, D_MIN, D_MAX), k = nd / s.d;
    const p = cx == null ? null : this.planeHit(cx, cy, this.cur.y);
    if (p) {
      const nx = p[0] + (s.x - p[0]) * k, nz = p[1] + (s.z - p[1]) * k;
      if (smooth) { this.goal.x = nx; this.goal.z = nz; } else { this.nudge('x', nx - this.cur.x); this.nudge('z', nz - this.cur.z); }
    }
    if (smooth) this.goal.d = nd; else this.nudge('d', nd - this.cur.d);
    this.bound();
    if (!smooth) this.place();
  }
  // 캠퍼스 전체: 세로로 긴 화면에서는 더 멀리
  home() { return { ...HOME, d: Math.min(D_MAX, HOME.d / Math.min(1, this.camera.aspect * 1.4)) }; }
  flyTo(g, speed = 4) {
    Object.assign(this.goal, g);
    if (g.yaw != null) { // 짧은 쪽으로 돈다
      let dy = (g.yaw - this.cur.yaw) % (Math.PI * 2);
      if (dy > Math.PI) dy -= Math.PI * 2; if (dy < -Math.PI) dy += Math.PI * 2;
      this.goal.yaw = this.cur.yaw + dy;
    }
    this.speed = speed;
    this.bound();
  }

  // ------------------------------------------------ 들어가기, 나가기, 매 프레임
  enter(state) {
    this.active = true;
    $('mapmode').classList.remove('hidden');
    document.body.classList.add('map-on');
    // 지금 카메라 자리에서 출발해 목표로 날아간다
    const cam = this.camera.position, T = this.world.terrain;
    const fwd = new THREE.Vector3(); this.camera.getWorldDirection(fwd);
    const gy = T.heightAt(cam.x, cam.z), t = fwd.y < -0.05 ? (cam.y - gy) / -fwd.y : 400;
    const fx = cam.x + fwd.x * t, fz = cam.z + fwd.z * t, d = Math.hypot(cam.x - fx, cam.y - T.heightAt(fx, fz), cam.z - fz);
    Object.assign(this.cur, { x: fx, z: fz, d, yaw: Math.atan2(cam.x - fx, cam.z - fz), pitch: Math.asin(clamp((cam.y - T.heightAt(fx, fz)) / d, -1, 1)) });
    this.bound();
    this.goal = { ...this.cur };
    const s = state || this.readHash();
    if (s) {
      this.hour = s.hour ?? this.hour; this.season = s.season || this.season;
      this.flyTo({ x: s.x, z: s.z, d: s.d, yaw: s.yaw, pitch: s.pitch }, 3);
      if (s.b && this.byId.has(s.b)) this.select(this.byId.get(s.b), false);
    } else this.flyTo(this.home(), 3);
    this.syncControls();
    this.place();
  }
  exit() {
    this.active = false;
    this.select(null);
    $('mapmode').classList.add('hidden');
    $('mm-results').classList.add('hidden');
    document.body.classList.remove('map-on');
    const u = new URL(location.href); u.searchParams.delete('mode'); u.hash = '';
    history.replaceState(null, '', u);
    this.onExit?.();
  }
  frame(dt) {
    if (!this.active) return;
    // 글자판: WASD·화살표 옮기기, Q/E 돌리기, R/F 기울이기, +/- 확대
    const K = this.keys, c = this.cur, v = c.d * 0.9 * dt;
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    let mf = 0, mr = 0;
    if (K.has('w') || K.has('arrowup')) mf++; if (K.has('s') || K.has('arrowdown')) mf--;
    if (K.has('d') || K.has('arrowright')) mr++; if (K.has('a') || K.has('arrowleft')) mr--;
    if (mf || mr) this.pan((fx * mf + rx * mr) * v, (fz * mf + rz * mr) * v);
    if (K.has('q')) this.rotate(-1.4 * dt, 0); if (K.has('e')) this.rotate(1.4 * dt, 0);
    if (K.has('r')) this.rotate(0, 0.9 * dt); if (K.has('f')) this.rotate(0, -0.9 * dt);
    if (K.has('=') || K.has('+')) this.zoomAt(Math.exp(-1.6 * dt)); if (K.has('-') || K.has('_')) this.zoomAt(Math.exp(1.6 * dt));
    // 목표로 부드럽게
    const k = 1 - Math.exp(-dt * this.speed);
    let far = 0;
    for (const n of ['x', 'z', 'd', 'yaw', 'pitch']) {
      const e = this.goal[n] - c[n];
      c[n] += e * k;
      far += Math.abs(e) / (n === 'd' ? c.d : n === 'x' || n === 'z' ? c.d * 0.2 : 0.3);
    }
    if (far < 0.002) this.speed = 14;
    this.place();
    $('mm-compass').firstElementChild.style.transform = `rotate(${c.yaw}rad)`;
    $('mm-top-view').classList.toggle('on', this.goal.pitch > 1.5);
    this.labelScale = clamp(c.d / 170, 1, 3.6);
    this.shadowReach = Math.round(clamp(c.d * 0.55, 70, 300) / 10) * 10;
    this.hashTimer = (this.hashTimer || 0) + dt;
    if (this.hashTimer > 0.6) { this.hashTimer = 0; this.writeHash(); }
  }
  seasonState() {
    if (this.season === 'snow') return { season: 'winter', snowing: true, cover: 1 };
    if (this.season !== 'now') return { season: this.season, snowing: false, cover: 0 };
    const d = new Date();
    return { season: seasonOf(d.getMonth() + 1, d.getDate()), snowing: false, cover: 0 };
  }

  // ------------------------------------------------ 링크 (#map=…)
  stateStr() {
    const c = this.goal, f = (v, n = 1) => (+v).toFixed(n).replace(/\.0+$/, '');
    return `map=${f(c.x)},${f(c.z)},${f(c.d, 0)},${f(((c.yaw * 180) / Math.PI) % 360, 0)},${f((c.pitch * 180) / Math.PI, 0)},${f(this.hour, 2)},${this.season}${this.sel ? ',' + encodeURIComponent(this.sel.b.id) : ''}`;
  }
  writeHash() {
    const s = '#' + this.stateStr();
    if (s === this.lastHash) return;
    this.lastHash = s;
    const u = new URL(location.href); u.searchParams.set('mode', 'map'); u.hash = s;
    history.replaceState(null, '', u);
  }
  readHash() {
    const m = location.hash.match(/map=([^&]+)/);
    if (!m) return null;
    const a = m[1].split(','), n = a.slice(0, 6).map(Number);
    if (n.slice(0, 5).some((v) => !Number.isFinite(v))) return null;
    return {
      x: n[0], z: n[1], d: n[2], yaw: (n[3] * Math.PI) / 180, pitch: (n[4] * Math.PI) / 180,
      hour: Number.isFinite(n[5]) ? clamp(n[5], 0, 24) : undefined,
      season: [...SEASONS, 'snow', 'now'].includes(a[6]) ? a[6] : undefined,
      b: a[7] ? decodeURIComponent(a[7]) : null,
    };
  }

  // ------------------------------------------------ 건물 고르기와 정보
  async loadOverrides() {
    try { this.ov = (await (await fetch('./data/building_overrides.json')).json()).buildings || {}; } catch { this.ov = {}; }
    if (this.sel) this.showInfo(this.sel.b);
  }
  select(b, fly = true) {
    if (this.hl) { this.world.scene.remove(this.hl); this.hl.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.hl = null; }
    this.sel = null;
    if (!b) { $('mm-info').classList.add('hidden'); return; }
    const col = this.cols.find((c) => String(c.id) === String(b.id));
    this.sel = { b, col };
    this.hl = this.highlight(col ? col.pts : b.pts, (b.base ?? b.y0), col ? col.top : (b.base ?? b.y0) + b.h);
    this.world.scene.add(this.hl);
    this.showInfo(b);
    if (fly) this.flyToBuilding(b);
  }
  flyToBuilding(b) {
    const r = Math.sqrt(b.area || 400);
    this.flyTo({ x: b.c[0], z: b.c[1], d: clamp(r * 3.2 + (b.h || 15) * 2.2, 60, 320), pitch: Math.max(0.5, Math.min(this.goal.pitch, 1.1)) });
  }
  highlight(pts, base, top) {
    const g = new THREE.Group();
    const line = [], wall = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n];
      line.push(ax, top, az, bx, top, bz, ax, base, az, bx, base, bz, ax, base, az, ax, top, az);
      wall.push(ax, base, az, bx, base, bz, bx, top, bz, ax, base, az, bx, top, bz, ax, top, az);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
    const lm = new THREE.LineBasicMaterial({ color: '#ffd23f', depthTest: false, transparent: true, opacity: 0.95 });
    const L = new THREE.LineSegments(lg, lm); L.renderOrder = 999;
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3));
    const wm = new THREE.MeshBasicMaterial({ color: '#ffd23f', depthTest: false, depthWrite: false, transparent: true, opacity: 0.16, side: THREE.DoubleSide });
    const W = new THREE.Mesh(wg, wm); W.renderOrder = 998; W.userData.noGroundCheck = true;
    g.add(W, L);
    g.name = '고른 건물';
    return g;
  }
  info(b) {
    const ov = (this.ov || {})[b.name] || {}, src = ov.source || '';
    const no = src.match(/캠퍼스맵 (\d+)번/), under = src.match(/지하\s?(\d)/);
    const places = this.places.filter((P) => [].concat(P.b || []).includes(b.name));
    const pois = this.data.pois.filter((p) => p.name && polyDist(p.p[0], p.p[1], b.pts) < 3);
    const doors = (this.world.entrances || []).filter((e) => e.name === b.name);
    return { no: no ? +no[1] : null, levels: ov.levels || null, under: under ? +under[1] : 0, places, pois, doors };
  }
  showInfo(b) {
    const I = this.info(b), box = $('mm-info');
    const rows = [];
    if (I.levels) rows.push(['층수', `지상 ${I.levels}층${I.under ? ` · 지하 ${I.under}층` : ''}`]);
    if (b.h) rows.push(['높이', `약 ${Math.round(b.h)}m`]);
    if (b.area) rows.push(['바닥 넓이', `약 ${Math.round(b.area).toLocaleString()}m²`]);
    if (I.doors.length) rows.push(['출입구', `${I.doors.length}곳`]);
    const here = [...I.places.map((P) => `${P.icon || '📍'} ${esc(P.name)}`), ...I.pois.filter((p) => !I.places.some((P) => P.name === p.name)).map((p) => `${POI_ICON[p.cat] || '📍'} ${esc(p.name)}`)];
    const url = I.no ? `https://www.uos.ac.kr/kor/html/auos/guide/map/map_view${String(I.no).padStart(2, '0')}.do` : null;
    box.innerHTML = `<div class="mm-ihead"><b>${esc(b.name || '이름 없는 건물')}</b><button class="x" data-mm="close" title="닫기">✕</button></div>
      <div class="muted small">${b.campus ? `서울시립대학교${I.no ? ` · 캠퍼스맵 ${I.no}번` : ''}` : '캠퍼스 밖 건물'}</div>
      ${rows.length ? `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
      ${here.length ? `<div class="mm-here">${here.map((h) => `<span>${h}</span>`).join('')}</div>` : ''}
      <div class="mm-ibtns"><button class="btn small" data-mm="near">가까이 보기</button>${url ? `<a class="btn small" href="${url}" target="_blank" rel="noopener">학교 안내 ↗</a>` : ''}</div>
      <div class="muted tiny">높이와 넓이는 지도 자료로 어림한 값이에요</div>`;
    box.classList.remove('hidden');
  }

  // ------------------------------------------------ 검색
  buildSearch() {
    const out = [], seen = new Set();
    const add = (o) => { if (seen.has(o.name)) return; seen.add(o.name); out.push({ ...o, key: squash(o.name), cho: choOf(squash(o.name)) }); };
    const blds = this.data.buildings.filter((b) => b.name && b.area > 40).sort((a, b) => (+!!b.campus - +!!a.campus) || b.area - a.area);
    for (const b of blds.filter((b) => b.campus)) add({ name: b.name, icon: '🏫', kind: 'bld', b, x: b.c[0], z: b.c[1] });
    for (const P of this.places) add({ name: P.name, icon: P.icon || '📍', kind: 'place', P, x: P.anchor[0], z: P.anchor[1] });
    for (const p of this.data.pois.filter((p) => p.campus && p.name)) add({ name: p.name, icon: POI_ICON[p.cat] || '📍', kind: 'poi', x: p.p[0], z: p.p[1] });
    for (const b of blds.filter((b) => !b.campus)) add({ name: b.name, icon: '🏢', kind: 'bld', b, x: b.c[0], z: b.c[1], far: true });
    this.dests = out;
  }
  search(q) {
    const box = $('mm-results');
    q = squash(q);
    if (!q) { box.classList.add('hidden'); return []; }
    const want = ALIAS[q] ? squash(ALIAS[q]) : q, cho = isCho(q);
    const hits = this.dests.filter((d) => (cho ? d.cho.includes(q) : d.key.includes(want)))
      .sort((a, b) => (a.far ? 1 : 0) - (b.far ? 1 : 0) || (a.key.startsWith(want) ? 0 : 1) - (b.key.startsWith(want) ? 0 : 1) || a.key.length - b.key.length).slice(0, 9);
    box.innerHTML = hits.length ? hits.map((d) => `<button data-i="${this.dests.indexOf(d)}">${d.icon} ${esc(d.name)}${d.far ? ' <small class="muted">캠퍼스 밖</small>' : ''}</button>`).join('')
      : '<div class="muted small">찾는 곳이 없어요</div>';
    box.classList.remove('hidden');
    return hits;
  }
  go(d) {
    $('mm-search').value = ''; $('mm-search').blur(); $('mm-results').classList.add('hidden');
    if (d.b) { this.select(d.b); return; }
    this.select(null);
    // 장소가 건물 안이면 그 건물을 고른다
    const host = d.P && [].concat(d.P.b || [])[0];
    const hb = host && this.data.buildings.find((b) => b.name === host && b.campus);
    if (hb) { this.select(hb); return; }
    this.flyTo({ x: d.x, z: d.z, d: 90, pitch: Math.max(0.55, Math.min(this.goal.pitch, 1.1)) });
    const box = $('mm-info');
    box.innerHTML = `<div class="mm-ihead"><b>${d.icon} ${esc(d.name)}</b><button class="x" data-mm="close" title="닫기">✕</button></div>
      <div class="muted small">${d.kind === 'poi' ? '캠퍼스 안 가게, 시설' : '캠퍼스 장소'}</div>`;
    box.classList.remove('hidden');
  }

  // ------------------------------------------------ 화면 단추
  syncControls() {
    $('mm-hour').value = this.hour; $('mm-hour-t').textContent = fmtHour(this.hour);
    $('mm-season').value = this.season;
    $('mm-labels').checked = !this.hideLabels; $('mm-people').checked = this.showPeople;
  }
  bindUI() {
    const sel = $('mm-season');
    const today = this.seasonState().season;
    sel.innerHTML = `<option value="now">오늘 (${SEASON_LABEL[today]})</option>` + SEASONS.map((s) => `<option value="${s}">${SEASON_LABEL[s]}</option>`).join('') + '<option value="snow">눈 오는 날</option>';
    sel.onchange = () => { this.season = sel.value; sel.blur(); };
    $('mm-hour').oninput = (e) => { this.hour = +e.target.value; $('mm-hour-t').textContent = fmtHour(this.hour); };
    $('mm-now').onclick = () => { const d = new Date(); this.hour = d.getHours() + d.getMinutes() / 60; this.syncControls(); };
    $('mm-labels').onchange = (e) => { this.hideLabels = !e.target.checked; };
    $('mm-people').onchange = (e) => { this.showPeople = e.target.checked; };
    $('mm-exit').onclick = () => this.exit();
    $('mm-home').onclick = () => { this.select(null); this.flyTo(this.home()); };
    $('mm-compass').onclick = () => this.flyTo({ yaw: 0 });
    $('mm-top-view').onclick = () => this.flyTo(this.goal.pitch > 1.5 ? { pitch: 0.85 } : { pitch: TOP_PITCH });
    $('mm-in').onclick = () => this.zoomAt(1 / 1.8, null, null, true);
    $('mm-out').onclick = () => this.zoomAt(1.8, null, null, true);
    $('mm-share').onclick = async () => {
      this.writeHash();
      const url = location.href;
      let ok = false;
      try { await navigator.clipboard.writeText(url); ok = true; } catch { /* 복사 못 하면 주소창을 쓰라고 */ }
      this.toast(ok ? '지금 보는 자리 링크를 복사했어요' : '주소창의 주소를 나누면 지금 보는 자리가 열려요');
    };
    $('mm-info').addEventListener('click', (e) => {
      const a = e.target.closest('[data-mm]'); if (!a) return;
      if (a.dataset.mm === 'close') this.select(null);
      if (a.dataset.mm === 'near' && this.sel) this.flyToBuilding(this.sel.b);
    });
    const inp = $('mm-search');
    inp.addEventListener('input', () => this.search(inp.value));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const h = this.search(inp.value); if (h.length) this.go(h[0]); }
      if (e.key === 'Escape') { inp.value = ''; $('mm-results').classList.add('hidden'); inp.blur(); }
      e.stopPropagation();
    });
    $('mm-results').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) this.go(this.dests[+b.dataset.i]); });
    addEventListener('keydown', (e) => {
      if (!this.active || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') { if (this.sel) this.select(null); return; }
      if (k === '/') { e.preventDefault(); inp.focus(); return; }
      if (k === 'n') { this.flyTo({ yaw: 0 }); return; }
      if (k === 't') { $('mm-top-view').click(); return; }
      this.keys.add(k);
      if (k.startsWith('arrow')) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
  }
  toast(text) {
    const t = $('mm-toast');
    t.textContent = text; t.classList.remove('hidden');
    clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.add('hidden'), 2200);
  }

  // ------------------------------------------------ 마우스와 손가락
  bindPointer() {
    const cv = this.canvas, P = new Map();
    let mode = null, down = null, last = null, two = null;
    cv.addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    cv.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      cv.setPointerCapture(e.pointerId);
      this.speed = 14;
      if (P.size === 1) {
        down = { x: e.clientX, y: e.clientY, t: performance.now() };
        mode = e.button === 2 || e.button === 1 || e.ctrlKey || e.shiftKey || e.metaKey ? 'rotate' : 'pan';
        last = { x: e.clientX, y: e.clientY };
      } else if (P.size === 2) {
        mode = 'two'; down = null;
        const [a, b] = [...P.values()];
        two = { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.active || !P.has(e.pointerId)) return;
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === 'pan' && P.size === 1) {
        const a = this.planeHit(last.x, last.y, this.cur.y), b = this.planeHit(e.clientX, e.clientY, this.cur.y);
        if (a && b) this.pan(a[0] - b[0], a[1] - b[1]);
        else { const s = this.cur.d / innerHeight; this.pan(0, (e.clientY - last.y) * -s); }
        last = { x: e.clientX, y: e.clientY };
      } else if (mode === 'rotate' && P.size === 1) {
        this.rotate(-(e.clientX - last.x) * 0.006, (e.clientY - last.y) * 0.005);
        last = { x: e.clientX, y: e.clientY };
      } else if (mode === 'two' && P.size === 2) {
        const [a, b] = [...P.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        let da = ang - two.ang; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
        const dy = my - two.my;
        // 두 손가락을 함께 위아래로 밀면 기울이기, 벌리고 오므리면 확대, 비틀면 돌리기
        if (Math.abs(dy) > 0.5 && Math.abs(d - two.d) < 4 && Math.abs(da) < 0.02) this.rotate(0, dy * 0.006);
        else {
          if (d > 10 && two.d > 10) this.zoomAt(two.d / d, mx, my);
          this.rotate(-da, 0);
          const p0 = this.planeHit(two.mx, two.my, this.cur.y), p1 = this.planeHit(mx, my, this.cur.y);
          if (p0 && p1) this.pan(p0[0] - p1[0], p0[1] - p1[1]);
        }
        two = { d, ang, mx, my };
      }
    });
    const up = (e) => {
      if (!P.has(e.pointerId)) return;
      P.delete(e.pointerId);
      if (!this.active) return;
      if (down && P.size === 0 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 450) this.click(e.clientX, e.clientY);
      if (P.size === 1) { const [p] = [...P.values()]; mode = 'pan'; last = { ...p }; down = null; } else if (!P.size) mode = null;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      if (e.ctrlKey && Math.abs(dy) < 50) this.zoomAt(Math.exp(dy * 0.01), e.clientX, e.clientY, true); // 터치패드 오므리기
      else this.zoomAt(Math.exp(clamp(dy, -120, 120) * 0.0022), e.clientX, e.clientY, true);
    }, { passive: false });
    cv.addEventListener('dblclick', (e) => {
      if (!this.active) return;
      const h = this.pick(e.clientX, e.clientY);
      if (h) this.flyTo({ x: h.p[0], z: h.p[2], d: Math.max(D_MIN * 3, this.goal.d * 0.45) }, 5);
    });
  }
  click(cx, cy) {
    $('mm-results').classList.add('hidden'); $('mm-search').blur();
    const h = this.pick(cx, cy);
    if (h?.b) { if (this.sel?.b === h.b) return; this.select(h.b, false); } else this.select(null);
  }
}
