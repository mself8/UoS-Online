// 3D 캠퍼스 안내·길찾기 (twin.html): 게임(RPG) 없이 캠퍼스 디지털 트윈만 띄워 건물 안내와 걸어가는 길을 보여 준다.
// 같은 캠퍼스 자료(data/campus.json)와 같은 3D 세상(world.js)을 쓰고, 카메라 조작과 건물 고르기는 3D 지도(mapmode.js)를 이어 쓴다.
// - 캠퍼스 안내: 분류별 건물·시설 목록, 검색(초성, 층별 안내 속 시설 이름까지), 건물 카드(층수, 층별 안내, 안의 가게, 학교 안내 링크)
// - 길찾기: 출발·도착(건물, 시설, 정문·후문, 회기역·청량리역), 걷는 길 A*(route.js), 거리·시간·오르막·계단, 갈림길 안내, 경로 미리 보기(카메라가 길을 따라 난다)
// - 링크: #b=건물, #r=출발~도착(~ns 는 계단 없는 길), 또는 ?from=정문&to=중앙도서관
import * as THREE from 'three';
import { seasonOf, fallingOf, SUN_HEIGHT } from './season.js';
import { buildWorld, makeSky } from './world.js';
import { MapMode } from './mapmode.js';
import { Router, COST, WALK_SPEED } from './route.js';
import { PLACES, addFoodPois } from './content.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
window.__uosStarted = true;
const params = new URLSearchParams(location.search);
const isMobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const low = params.get('gfx') === 'low' || (isMobile && params.get('gfx') !== 'high');
const narrow = () => innerWidth <= 720;

function progress(p, text) {
  $('loadbar').style.width = `${Math.round(p * 100)}%`;
  if (text) $('loadtext').textContent = text;
}

// ------------------------------------------------ 글자 찾기 (초성)
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const squash = (s) => s.replace(/\s+/g, '').toLowerCase();
const choOf = (s) => [...s].map((ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; }).join('');
const isCho = (s) => s.length > 0 && [...s].every((ch) => CHO.includes(ch));
const ALIAS = { 중도: '중앙도서관', 학관: '학생회관', 본부: '대학본부', 학식: '식당', 도서관: '도서관', 체육관: '웰니스센터', 기숙사: '국제학사' };

// ------------------------------------------------ 도형
function inPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
function polyDist(x, z, pts) {
  if (inPoly(x, z, pts)) return 0;
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; best = Math.min(best, segDist(x, z, a[0], a[1], b[0], b[1])); }
  return best;
}
const centroid = (pts) => { let x = 0, z = 0; for (const p of pts) { x += p[0]; z += p[1]; } return [x / pts.length, z / pts.length]; };
const polyArea = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
// 꺾은선 줄이기 (더글러스-포이커): 남길 점 번호
function simplify(pts, eps) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) { const d = segDist(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]); if (d > best) { best = d; bi = i; } }
    if (best > eps) { keep[bi] = 1; st.push([a, bi], [bi, b]); }
  }
  return [...keep].map((k, i) => (k ? i : -1)).filter((i) => i >= 0);
}
const josa = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '을' : '를'; }; // 받침 있으면 '을'
const fmtDist = (m) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)}km`);
const walkMin = (m) => Math.max(1, Math.round(m / WALK_SPEED / 60));

// ------------------------------------------------ 분류
const CATS = [
  { id: 'all', label: '전체' },
  { id: 'class', label: '강의·연구' },
  { id: 'admin', label: '본부·도서관' },
  { id: 'life', label: '학생 생활' },
  { id: 'shop', label: '편의시설' },
  { id: 'out', label: '야외·교통' },
];
const CAT_LABEL = Object.fromEntries(CATS.map((c) => [c.id, c.label]));
const BLD_CAT = {
  대학본부: 'admin', 중앙도서관: 'admin', '100주년 기념관': 'admin', 서울시립대학교박물관: 'admin',
  학생회관: 'life', 자작마루: 'life', 대강당: 'life', 웰니스센터: 'life', '국제학사(본관)': 'life', '국제학사(신관)': 'life', 생활관: 'life', 어린이집: 'life',
};
const HIDE = new Set(['서울시립대학교 관리소', '재활용품집하장']);
const POI_ICON = { cafe: '☕', restaurant: '🍚', fast_food: '🍔', bakery: '🥐', convenience: '🏪', books: '📖', bank: '🏦', atm: '🏧', post_office: '📮', optician: '👓', bicycle_rental: '🚲' };
const POI_KIND = { cafe: '카페', restaurant: '식당', fast_food: '패스트푸드', bakery: '빵집', convenience: '편의점', books: '서점', bank: '은행', atm: 'ATM', post_office: '우체국', optician: '안경점', bicycle_rental: '따릉이 대여소' };
// 야외·교통 (content.js PLACES 의 자리를 쓴다)
const OUTDOOR = ['gate', 'backgate', 'pond', 'field', 'jajuteo', 'peak', 'hoegi', 'cheongnyangni'];
const QUICK_FROM = ['정문', '후문', '회기역', '청량리역'];
// 길찾기 출발·도착 자리를 따로 잡는 곳: 정문은 게임 장소 점(문 안 남쪽 보도)에서 떠나면 길 건너려고 문 밖으로 되돌아 나갔다 → 정문 앞 진입로 입구
const SPOT = { gate: [-404, -44] };

// ------------------------------------------------ 땅 위 길 띠 (멀리서 볼수록 넓게, 건물 뒤에 가린 곳도 옅게 보인다)
function chevronTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(22,112,255,0.9)'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, 6, 64); g.fillRect(58, 0, 6, 64);
  g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(16, 42); g.lineTo(32, 24); g.lineTo(48, 42); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
class RouteDraw {
  constructor(scene, world) {
    this.world = world; this.tex = chevronTexture(); this.W = 0; this.P = null;
    const common = { map: this.tex, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 };
    this.front = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ ...common, opacity: 1 }));
    this.ghost = new THREE.Mesh(this.front.geometry, new THREE.MeshBasicMaterial({ ...common, opacity: 0.32, depthTest: false }));
    for (const m of [this.front, this.ghost]) { m.frustumCulled = false; m.visible = false; m.userData.noGroundCheck = true; scene.add(m); }
    this.front.renderOrder = 6; this.ghost.renderOrder = 7;
  }
  set(pts) {
    if (!pts || pts.length < 2) { this.hide(); return; }
    const P = [];
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0)));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) P.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]);
    }
    this.P = P.map(([x, z]) => [x, z, this.world.groundAt(x, z)]);
    this.W = 0;
  }
  build(W, lift) {
    const P = this.P, pos = [], uv = [], idx = [];
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * W / 2, nz = dx / l * W / 2;
      if (i > 0) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      const [x, z, y] = P[i];
      // 좁을 때는 양쪽 땅 높이를 따로 (출입구 단, 비탈), 넓을 때는 가운데 높이로 평평하게
      const yl = W < 3 ? this.world.groundAt(x + nx, z + nz) : y, yr = W < 3 ? this.world.groundAt(x - nx, z - nz) : y;
      pos.push(x + nx, yl + lift, z + nz, x - nx, yr + lift, z - nz);
      uv.push(0, s / W, 1, s / W);
      if (i > 0) { const o = (i - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.front.geometry.dispose();
    this.front.geometry = this.ghost.geometry = g;
    this.front.visible = this.ghost.visible = true;
  }
  update(dt, d) {
    if (!this.P) return;
    const W = clamp(d * 0.012, 1.4, 10);
    if (!this.W || Math.abs(W - this.W) / this.W > 0.15) { this.W = W; this.build(W, 0.14 + d * 0.003); }
    this.tex.offset.y -= dt * 1.6;
  }
  hide() { this.P = null; this.front.visible = this.ghost.visible = false; }
}

// ------------------------------------------------ 안내·길찾기 화면 (3D 지도의 카메라, 건물 고르기를 이어 쓴다)
class Twin extends MapMode {
  constructor(o) {
    super(o);
    Object.assign(this, { floors: o.floors || {}, scene: o.scene });
    this.hideLabels = false; this.showPeople = false;
    this.cat = 'all'; this.tab = 'guide';
    this.from = null; this.to = null; this.noStairs = false; this.result = null; this.tour = null; this.markHl = null;
    this.routers = {};
    this.draw = new RouteDraw(o.scene, this.world);
    this.stepSegs = this.indexSteps();
    this.buildDests();
    this.bindTwin();
    this.renderList();
  }
  // 3D 지도의 검색, 화면 단추는 쓰지 않는다 (아래에서 따로)
  buildSearch() {}
  bindUI() {}
  writeHash() {}
  showInfo() { if (this.cur_d) $('tw-info').innerHTML = this.infoHTML(this.cur_d, null); } // 건물 자료(building_overrides)가 늦게 오면 카드를 다시

  // ---------------------------------------------- 갈 수 있는 곳 (건물, 가게·시설, 층별 안내 속 시설, 야외·교통)
  doorsOf(name) {
    const W = this.world, free = ([x, z]) => !W.isBlocked(x, z, 0.3) && W.terrain.inBounds(x, z, 5);
    const rank = (e) => (e.main ? 4 : 0) + (e.look?.text ? 2 : 0);
    return (W.entrances || []).filter((e) => e.name === name).sort((a, b) => rank(b) - rank(a))
      .map((e) => [e.x + e.nx * 2, e.z + e.nz * 2]).filter(free);
  }
  ringAround(pts, step = 10, out = 2.5) { // 벽(또는 면 둘레) 바깥을 따라 걸을 수 있는 점
    const W = this.world, res = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az);
      for (let k = 0.5; k < L / step; k++) {
        const t = k * step / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t, nx = -(bz - az) / L, nz = (bx - ax) / L;
        for (const sg of [1, -1]) {
          const q = [x + nx * out * sg, z + nz * out * sg];
          if (!inPoly(q[0], q[1], pts) && !W.isBlocked(q[0], q[1], 0.3) && W.terrain.inBounds(q[0], q[1], 5)) { res.push(q); break; }
        }
      }
    }
    return res.length > 24 ? res.filter((_, i) => i % Math.ceil(res.length / 24) === 0) : res;
  }
  spotNear(x, z) { // 점이 막혀 있으면 둘레에서 걸을 수 있는 점
    const W = this.world, ok = (a, b) => !W.isBlocked(a, b, 0.5) && W.terrain.inBounds(a, b, 5);
    if (ok(x, z)) return [[x, z]];
    const out = [];
    for (const r of [4, 8, 14, 22]) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; if (ok(x + Math.cos(a) * r, z + Math.sin(a) * r)) out.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
    return out.slice(0, 12);
  }
  buildDests() {
    const D = [], byName = new Map(), data = this.data;
    const add = (o) => { if (byName.has(o.name)) return byName.get(o.name); const d = { ...o, key: squash(o.name), cho: choOf(squash(o.name)) }; D.push(d); byName.set(o.name, d); return d; };
    const icon = {};
    for (const P of PLACES) if (P.b) for (const n of [].concat(P.b)) icon[n] ||= P.icon;
    const blds = data.buildings.filter((b) => b.campus && b.name && b.area > 60 && !HIDE.has(b.name)).sort((a, b) => b.area - a.area);
    for (const b of blds) {
      if (byName.has(b.name)) continue;
      const doors = this.doorsOf(b.name), F = this.floors[b.name];
      const all = data.buildings.filter((q) => q.campus && q.name === b.name); // 여러 조각이면 가장 큰 조각이 대표
      add({ name: b.name, icon: icon[b.name] || '🏫', cat: BLD_CAT[b.name] || 'class', kind: 'bld', b, parts: all, no: F?.no || null,
        x: b.c[0], z: b.c[1], doors: doors.length ? doors : this.ringAround(b.pts) });
    }
    const bldOf = (x, z) => blds.find((b) => polyDist(x, z, b.pts) < 3);
    for (const p of data.pois.filter((q) => q.campus && q.name)) {
      const host = bldOf(p.p[0], p.p[1]), hd = host && byName.get(host.name);
      const label = p.cat === 'bicycle_rental' ? `따릉이 ${p.name.replace('서울시립대 ', '').replace('시립대학교 ', '')}` : p.name;
      add({ name: label, icon: POI_ICON[p.cat] || '📍', cat: p.cat === 'bicycle_rental' ? 'out' : 'shop', kind: 'poi', sub: [POI_KIND[p.cat], host?.name].filter(Boolean).join(' · '),
        host: host?.name, x: p.p[0], z: p.p[1], doors: hd ? hd.doors : this.spotNear(p.p[0], p.p[1]) });
    }
    for (const id of OUTDOOR) {
      const P = PLACES.find((q) => q.id === id); if (!P) continue;
      let x, z, doors;
      if (P.area) {
        const polys = data.areas.filter((a) => a.name === P.area && a.campus !== false).map((a) => a.pts);
        if (!polys.length) continue;
        const big = polys.sort((a, b) => polyArea(b) - polyArea(a))[0];
        [x, z] = centroid(big); doors = this.ringAround(big, 12, 1.5);
      } else if (P.poi) {
        const q = data.pois.find((o) => o.cat === P.poi.cat); if (!q) continue;
        [x, z] = q.p; doors = this.spotNear(x, z);
      } else { [x, z] = SPOT[id] || P.point; doors = this.spotNear(x, z); }
      if (!doors.length) continue;
      add({ name: P.name, icon: P.icon, cat: 'out', kind: 'place', sub: id === 'hoegi' || id === 'cheongnyangni' ? '지하철역 (캠퍼스 밖)' : '캠퍼스 야외', x, z, doors });
    }
    // 층별 안내 속 시설 (검색 전용): '학생식당' → 학생회관 1층
    const rooms = [];
    for (const [bn, F] of Object.entries(this.floors)) {
      const d = byName.get(bn); if (!d) continue;
      const seen = new Map();
      for (const [fl, items] of F.floors || []) for (const it of items) {
        if (seen.has(it)) { seen.get(it).floors.push(fl); continue; }
        const r = { name: it, kind: 'room', icon: '🚪', bld: d, floors: [fl], key: squash(it), cho: choOf(squash(it)) };
        seen.set(it, r); rooms.push(r);
      }
    }
    this.dests = D; this.byName = byName; this.rooms = rooms;
  }
  find(q, { rooms = true, limit = 12 } = {}) {
    q = squash(q); if (!q) return [];
    const want = ALIAS[q] ? squash(ALIAS[q]) : q, cho = isCho(q);
    const hit = (d) => (cho ? d.cho.includes(q) : d.key.includes(want) || (d.sub && squash(d.sub).includes(want)));
    const score = (d) => (d.key.startsWith(want) ? 0 : 1) + (d.kind === 'room' ? 2 : 0) + d.key.length * 0.01;
    const list = [...this.dests, ...(rooms ? this.rooms : [])].filter(hit).sort((a, b) => score(a) - score(b));
    return list.slice(0, limit);
  }
  subOf(d) {
    if (d.kind === 'room') return `${d.bld.name} ${d.floors.map((f) => f.replace('지상', '')).join(', ')}`;
    if (d.kind === 'bld') return [d.no ? `캠퍼스맵 ${d.no}번` : null, CAT_LABEL[d.cat]].filter(Boolean).join(' · ');
    return d.sub || '';
  }
  // 길찾기 끝점: 시설은 그 시설이 있는 건물로
  endpoint(d) { return d.kind === 'room' ? d.bld : d; }

  // ---------------------------------------------- 화면
  bindTwin() {
    document.querySelectorAll('.tw-tabs button').forEach((b) => { b.onclick = () => this.setTab(b.dataset.tab); });
    $('tw-cats').innerHTML = CATS.map((c) => `<button data-cat="${c.id}" class="${c.id === this.cat ? 'on' : ''}">${c.label}</button>`).join('');
    $('tw-cats').onclick = (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; this.cat = b.dataset.cat; $('tw-cats').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); this.renderList(); };
    const q = $('tw-q');
    q.addEventListener('input', () => this.renderList());
    q.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { const h = this.find(q.value); if (h.length) this.open(h[0]); }
      if (e.key === 'Escape') { q.value = ''; this.renderList(); q.blur(); }
    });
    $('tw-list').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) this.open(this.listed[+b.dataset.i]); };
    $('tw-info').onclick = (e) => {
      const a = e.target.closest('[data-act]'); if (!a) return;
      const d = this.cur_d;
      if (a.dataset.act === 'back') this.closeInfo();
      if (a.dataset.act === 'to' && d) { this.setEnd('to', d); this.setTab('route'); }
      if (a.dataset.act === 'from' && d) { this.setEnd('from', d); this.setTab('route'); }
      if (a.dataset.act === 'near' && d) this.flyToDest(d);
      if (a.dataset.act === 'more') { a.closest('.tw-floors').classList.add('all'); a.remove(); }
    };
    // 길찾기 칸
    for (const which of ['from', 'to']) {
      const inp = $(`tw-${which}`);
      inp.addEventListener('focus', () => { this.field = which; inp.select(); this.suggest(which, inp.value); });
      inp.addEventListener('input', () => { this[which] = null; this.suggest(which, inp.value); });
      inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { const h = this.find(inp.value, { limit: 1 }); if (h.length) this.setEnd(which, h[0]); }
        if (e.key === 'Escape') { $('tw-sugg').classList.add('hidden'); inp.blur(); }
      });
      inp.addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.id?.startsWith('tw-from') || document.activeElement?.id?.startsWith('tw-to')) return; $('tw-sugg').classList.add('hidden'); if (this[which]) inp.value = this[which].name; }, 180));
    }
    $('tw-sugg').addEventListener('pointerdown', (e) => e.preventDefault()); // 누르는 동안 칸이 blur 되지 않게
    $('tw-sugg').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) this.setEnd(this.field, this.sugg[+b.dataset.i]); };
    $('tw-swap').onclick = () => { [this.from, this.to] = [this.to, this.from]; this.syncFields(); this.solve(); };
    $('tw-quick').innerHTML = '출발 빠르게: ' + QUICK_FROM.filter((n) => this.byName.has(n)).map((n) => `<button data-from="${esc(n)}">${this.byName.get(n).icon} ${esc(n)}</button>`).join('');
    $('tw-quick').onclick = (e) => { const b = e.target.closest('[data-from]'); if (b) this.setEnd('from', this.byName.get(b.dataset.from)); };
    $('tw-nostairs').onchange = (e) => { this.noStairs = e.target.checked; this.solve(); };
    $('tw-result').onclick = (e) => {
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'tour') this.startTour();
      if (a.dataset.act === 'fit') this.fitRoute();
      if (a.dataset.act === 'share') this.share();
      if (a.dataset.act === 'clear') this.clearRoute();
      if (a.dataset.act === 'step') { const s = this.result?.steps[+a.dataset.i]; if (s) this.lookAt(s.at[0], s.at[1], 70, 0.75); }
    };
    $('tw-tour-stop').onclick = () => this.stopTour(true);
    // 지도 단추 (오른쪽 위)
    $('mm-home').onclick = () => { this.stopTour(); this.flyTo(this.homeView()); };
    $('mm-compass').onclick = () => this.flyTo({ yaw: 0 });
    $('mm-top-view').onclick = () => this.flyTo(this.goal.pitch > 1.5 ? { pitch: 0.85 } : { pitch: 1.5615 });
    $('mm-in').onclick = () => this.zoomAt(1 / 1.8, null, null, true);
    $('mm-out').onclick = () => this.zoomAt(1.8, null, null, true);
    $('mm-share').onclick = () => this.share();
    $('tw-grip').onclick = () => document.body.classList.toggle('tw-min');
    // 글자판: WASD·화살표 옮기기, Q/E 돌리기, R/F 기울이기, +/- 확대, / 검색
    addEventListener('keydown', (e) => {
      if (!this.active || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') { if (this.tour) this.stopTour(true); else if (this.sel) this.closeInfo(); return; }
      if (k === '/') { e.preventDefault(); this.setTab('guide'); $('tw-q').focus(); return; }
      if (k === 'n') { this.flyTo({ yaw: 0 }); return; }
      if (k === 't') { $('mm-top-view').click(); return; }
      this.keys.add(k);
      if (k.startsWith('arrow')) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
    this.canvas.addEventListener('pointerdown', () => { if (this.tour) this.stopTour(false); });
  }
  setTab(t) {
    this.tab = t;
    document.querySelectorAll('.tw-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    $('tw-guide').classList.toggle('hidden', t !== 'guide');
    $('tw-route').classList.toggle('hidden', t !== 'route');
    document.body.classList.remove('tw-min');
    if (t === 'route' && !this.from && !this.to && !narrow()) setTimeout(() => $('tw-to').focus(), 50); // 휴대폰은 글자판이 화면을 가려 스스로 열지 않는다
  }
  renderList() {
    const q = $('tw-q').value.trim();
    let list;
    if (q) list = this.find(q, { limit: 30 });
    else list = this.dests.filter((d) => (this.cat === 'all' || d.cat === this.cat)).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    this.listed = list;
    $('tw-cats').classList.toggle('hidden', !!q);
    $('tw-list').innerHTML = list.length ? list.map((d, i) => `<button data-i="${i}"><span class="ic">${d.icon}</span><span class="nm">${esc(d.name)}<small>${esc(this.subOf(d))}</small></span></button>`).join('')
      : `<p class="tw-empty">'${esc(q)}'(이)라는 곳을 찾지 못했어요. 건물 이름, 시설 이름(예: 학생식당, 우체국), 초성(ㅈㅇㄷ)으로 찾아보세요.</p>`;
  }
  open(d) { // 목록·검색에서 고르기
    if (d.kind === 'room') { this.showDest(d.bld, d); return; }
    if (d.kind === 'poi' && d.host) { this.showDest(this.byName.get(d.host), d); return; }
    this.showDest(d);
  }
  showDest(d, hit = null, fly = true) {
    this.cur_d = d;
    this.clearSel();
    if (d.kind === 'bld') { this.sel = { b: d.b }; this.hl = this.highlightBld(d, '#ffd23f'); }
    $('tw-info').innerHTML = this.infoHTML(d, hit);
    $('tw-list').classList.add('hidden'); $('tw-cats').classList.add('hidden'); $('tw-search').classList.add('hidden');
    $('tw-info').classList.remove('hidden');
    $('tw-info').scrollTop = 0;
    if (this.tab !== 'guide') this.setTab('guide');
    if (fly) this.flyToDest(hit && hit.kind === 'poi' ? hit : d);
    this.setHash(`b=${encodeURIComponent(d.name)}`);
  }
  closeInfo() {
    this.cur_d = null; this.clearSel();
    $('tw-info').classList.add('hidden');
    $('tw-list').classList.remove('hidden'); $('tw-search').classList.remove('hidden');
    this.renderList();
    this.setHash(this.result ? this.routeHash() : '');
  }
  clearSel() {
    if (this.hl) { this.world.scene.remove(this.hl); this.hl.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.hl = null; }
    this.sel = null;
  }
  // 건물 조각 모두에 윤곽 (3D 지도의 highlight 를 색만 바꿔)
  highlightBld(d, color) {
    const g = new THREE.Group();
    for (const b of d.parts || [d.b]) {
      const col = this.cols.find((c) => String(c.id) === String(b.id));
      const h = this.highlight(col ? col.pts : b.pts, b.base ?? b.y0, col ? col.top : (b.base ?? b.y0) + b.h);
      h.traverse((o) => { if (o.material) o.material.color.set(color); });
      g.add(h);
    }
    this.world.scene.add(g);
    return g;
  }
  flyToDest(d) {
    const pitch = Math.max(0.6, Math.min(this.goal.pitch, 1.1));
    if (d.kind === 'bld') { const r = Math.sqrt(d.b.area || 400); this.lookAt(d.b.c[0], d.b.c[1], clamp(r * 3.2 + (d.b.h || 15) * 2.2, 60, 320), pitch); return; }
    this.lookAt(d.x, d.z, d.kind === 'place' && d.sub?.includes('지하철') ? 160 : 90, pitch);
  }
  // (x, z) 를 보이는 곳 가운데로: 휴대폰은 아래 판이 화면 절반을 가리니 그 위 절반 가운데로 (카메라 쪽으로 바라보는 점을 당긴다)
  lookAt(x, z, d, pitch, speed = 4) {
    const k = narrow() && !document.body.classList.contains('tw-min') ? d * Math.tan(this.camera.fov * Math.PI / 360) / Math.sin(pitch) * 0.52 : 0;
    const yaw = this.goal.yaw;
    this.flyTo({ x: x + Math.sin(yaw) * k, z: z + Math.cos(yaw) * k, d, pitch }, speed);
  }
  infoHTML(d, hit) {
    const F = this.floors[d.name], ov = (this.ov || {})[d.name] || {};
    const rows = [];
    if (d.kind === 'bld') {
      const lv = (F?.floors || []).map(([f]) => f).map((f) => { const m = f.match(/(지하|지상)(\d+)/); return m ? (m[1] === '지하' ? -m[2] : +m[2]) : 0; });
      const up = Math.max(ov.levels || 0, ...lv.filter((v) => v > 0), 0), down = Math.max(0, ...lv.filter((v) => v < 0).map((v) => -v), +((ov.source || '').match(/지하\s?(\d)/)?.[1] || 0));
      if (up) rows.push(['층수', `지상 ${up}층${down ? ` · 지하 ${down}층` : ''}`]);
      if (d.b.h) rows.push(['높이', `약 ${Math.round(d.b.h)}m`]);
      const doors = (this.world.entrances || []).filter((e) => e.name === d.name);
      if (doors.length) rows.push(['출입구', `${doors.length}곳${doors.some((e) => e.main) ? ' (주출입구 표시)' : ''}`]);
    }
    const inside = d.kind === 'bld' ? this.dests.filter((p) => p.kind === 'poi' && p.host === d.name) : [];
    const mark = (it) => (hit && hit.kind === 'room' && it === hit.name ? ' class="hit"' : '');
    let floors = '';
    if (F?.floors?.length) {
      const list = F.floors.slice().reverse(); // 위층부터 (건물 안내판처럼)
      const many = list.length > 6 && !(hit && hit.kind === 'room');
      floors = `<div class="tw-floors${many ? '' : ' all'}"><h4>층별 안내 <small>학교 캠퍼스맵 기준</small></h4>
        ${list.map(([fl, items]) => `<div class="fl"><b>${esc(fl.replace('지상', ''))}</b><span>${items.map((it) => `<i${mark(it)}>${esc(it)}</i>`).join('')}</span></div>`).join('')}
        ${many ? '<button class="tw-more" data-act="more">모든 층 보기</button>' : ''}</div>`;
    }
    const url = d.no ? `https://www.uos.ac.kr/kor/html/auos/guide/map/map_view${String(d.no).padStart(2, '0')}.do` : null;
    const hitLine = hit && hit.kind === 'room' ? `<p class="tw-hitline">🔎 <b>${esc(hit.name)}</b> — ${esc(hit.floors.join(', '))}</p>`
      : hit && hit.kind === 'poi' ? `<p class="tw-hitline">${hit.icon} <b>${esc(hit.name)}</b> — 이 건물 안</p>` : '';
    return `<div class="tw-ihead"><button class="tw-back" data-act="back" title="목록으로">←</button>
        <div><b>${d.icon} ${esc(d.name)}</b><small>${esc(this.subOf(d) || CAT_LABEL[d.cat] || '')}</small></div></div>
      ${hitLine}
      <div class="tw-ibtns"><button class="tw-btn primary" data-act="to">🧭 여기로 길찾기</button><button class="tw-btn" data-act="from">📍 여기서 출발</button></div>
      ${rows.length ? `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
      ${inside.length ? `<div class="tw-here"><h4>건물 안 편의시설</h4>${inside.map((p) => `<span>${p.icon} ${esc(p.name)}</span>`).join('')}</div>` : ''}
      ${floors}
      <div class="tw-ilinks"><button class="tw-link" data-act="near">🔭 가까이 보기</button>${url ? `<a class="tw-link" href="${url}" target="_blank" rel="noopener">학교 캠퍼스맵 안내 ↗</a>` : ''}</div>`;
  }

  // ---------------------------------------------- 길찾기
  suggest(which, q) {
    const box = $('tw-sugg');
    const list = q.trim() ? this.find(q, { limit: 8 }) : QUICK_FROM.concat(['중앙도서관', '학생회관', '대학본부', '정보기술관']).map((n) => this.byName.get(n)).filter(Boolean);
    this.sugg = list;
    box.innerHTML = list.length ? list.map((d, i) => `<button data-i="${i}"><span class="ic">${d.icon}</span><span class="nm">${esc(d.name)}<small>${esc(this.subOf(d))}</small></span></button>`).join('')
      : '<p class="tw-empty">찾는 곳이 없어요</p>';
    box.classList.remove('hidden');
    box.classList.toggle('to', which === 'to');
  }
  setEnd(which, d) {
    if (!d) return;
    this[which] = d;
    $('tw-sugg').classList.add('hidden');
    this.syncFields();
    if (document.activeElement === $(`tw-${which}`)) $(`tw-${which}`).blur();
    if (this.from && this.to) this.solve();
    else { this.flyToDest(this.endpoint(d)); if (!narrow()) setTimeout(() => $(this.from ? 'tw-to' : 'tw-from').focus(), 60); }
  }
  syncFields() {
    $('tw-from').value = this.from ? this.from.name : '';
    $('tw-to').value = this.to ? this.to.name : '';
  }
  router() {
    const k = this.noStairs ? 'ns' : 'all';
    return (this.routers[k] ||= new Router(this.data, this.world, this.noStairs ? { ...COST, steps: 0 } : COST));
  }
  indexSteps() { // 계단 길 조각 (8m 칸)
    const cell = new Map(), C = 8;
    for (const r of this.data.roads) {
      if (r.t !== 'steps' || r.pts.length < 2) continue;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i];
        for (let gx = Math.floor((Math.min(a[0], b[0]) - 2) / C); gx <= Math.floor((Math.max(a[0], b[0]) + 2) / C); gx++)
          for (let gz = Math.floor((Math.min(a[1], b[1]) - 2) / C); gz <= Math.floor((Math.max(a[1], b[1]) + 2) / C); gz++) {
            const k = `${gx},${gz}`; if (!cell.has(k)) cell.set(k, []); cell.get(k).push([a[0], a[1], b[0], b[1]]);
          }
      }
    }
    return { cell, C };
  }
  onSteps(x, z) {
    const L = this.stepSegs.cell.get(`${Math.floor(x / this.stepSegs.C)},${Math.floor(z / this.stepSegs.C)}`);
    return !!L && L.some((s) => segDist(x, z, ...s) < 1.3);
  }
  solve() {
    this.stopTour();
    if (!this.from || !this.to) return;
    const A = this.endpoint(this.from), B = this.endpoint(this.to);
    const box = $('tw-result');
    if (A === B) { box.innerHTML = '<p class="tw-empty">출발지와 도착지가 같아요.</p>'; this.draw.hide(); this.result = null; return; }
    const R = this.router();
    let best = null;
    for (const o of A.doors.slice(0, 6)) {
      const r = R.route(o[0], o[1], B.doors);
      if (r && (!best || r.len < best.len)) best = r;
    }
    if (!best) {
      box.innerHTML = `<p class="tw-empty">${this.noStairs ? '계단 없이 갈 수 있는 길을 찾지 못했어요. 계단 없는 길을 끄고 다시 찾아보세요.' : '걸어서 가는 길을 찾지 못했어요.'}</p>`;
      this.draw.hide(); this.result = null; this.updateMarks(); return;
    }
    this.result = this.describe(best, A, B);
    this.draw.set(best.pts);
    this.renderResult();
    this.updateMarks(B);
    this.fitRoute();
    this.setHash(this.routeHash());
  }
  // 거리, 오르내림, 계단, 갈림길 안내
  describe(r, A, B) {
    const pts = r.pts, cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1];
    // 2m 간격 표본: 높이(5점 평균)와 계단
    const S = [];
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = cum[i] - cum[i - 1], n = Math.max(1, Math.ceil(L / 2));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; S.push({ x, z, s: cum[i - 1] + L * k / n, y: this.world.groundAt(x, z), st: this.onSteps(x, z) }); }
    }
    let up = 0, down = 0;
    const ys = S.map((_, i) => { let a = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(S.length - 1, i + 2); j++) { a += S[j].y; n++; } return a / n; });
    for (let i = 1; i < ys.length; i++) { const dy = ys[i] - ys[i - 1]; if (dy > 0) up += dy; else down -= dy; }
    // 계단 구간 (4m 넘게 이어진 것)
    const stairs = [];
    for (let i = 0; i < S.length; i++) {
      if (!S[i].st) continue;
      let j = i; while (j + 1 < S.length && S[j + 1].st) j++;
      if (S[j].s - S[i].s >= 4) stairs.push({ s: S[i].s, e: S[j].s, dy: S[j].y - S[i].y, at: [S[i].x, S[i].z] });
      i = j;
    }
    // 갈림길: 줄인 꺾은선에서 35도 넘게 꺾이는 곳
    const keep = simplify(pts, 3);
    const ev = [];
    const blds = this.dests.filter((d) => d.kind === 'bld');
    const landmark = (x, z) => { let best = null, bd = 28; for (const d of blds) for (const b of d.parts) { const q = polyDist(x, z, b.pts); if (q < bd) { bd = q; best = d.name; } } return best; };
    const roadName = (x, z) => { for (const r of this.data.roads) { if (!r.name || r.area || !COST[r.t] || r.t === 'footway') continue; for (let i = 1; i < r.pts.length; i++) if (segDist(x, z, ...r.pts[i - 1], ...r.pts[i]) < 5) return r.name; } return null; };
    // 꺾임마다 부호 있는 각도 (+ 오른쪽), 첫 꺾임에서 22m 안에 몰린 꺾임은 하나로 (건널목 비켜 가기 같은 지그재그는 빼고 합친 방향만)
    const raw = [];
    for (let k = 1; k < keep.length - 1; k++) {
      const p = pts[keep[k - 1]], q = pts[keep[k]], n = pts[keep[k + 1]];
      const ax = q[0] - p[0], az = q[1] - p[1], bx = n[0] - q[0], bz = n[1] - q[1];
      if (Math.hypot(ax, az) < 1.5 || Math.hypot(bx, bz) < 1.5) continue;
      const ang = Math.atan2(ax * bz - az * bx, ax * bx + az * bz) * 180 / Math.PI; // z 가 남쪽이라 + 가 오른쪽
      if (Math.abs(ang) >= 20) raw.push({ s: cum[keep[k]], ang, at: q, next: n });
    }
    for (let i = 0; i < raw.length; i++) {
      let j = i, net = raw[i].ang;
      while (j + 1 < raw.length && raw[j + 1].s - raw[i].s < 22) { j++; net += raw[j].ang; }
      const g = raw[i], last = raw[j];
      i = j;
      if (Math.abs(net) < 35) continue;
      const q = g.at, n = last.next, bx = n[0] - last.at[0], bz = n[1] - last.at[1], lb = Math.hypot(bx, bz) || 1;
      const lm = landmark(q[0], q[1]);
      const mid = [last.at[0] + bx * Math.min(1, 12 / lb), last.at[1] + bz * Math.min(1, 12 / lb)];
      const rn = lm ? null : roadName(mid[0], mid[1]);
      ev.push({ s: g.s, kind: 'turn', left: net < 0, sharp: Math.abs(net) > 120, lm, rn, at: q });
    }
    for (const st of stairs) ev.push({ s: st.s, kind: 'stairs', dy: st.dy, at: st.at });
    ev.sort((a, b) => a.s - b.s);
    // 안내 문장
    const steps = [{ icon: '🟢', text: `${A.name}${A.kind === 'bld' ? ' 출입구' : ''}에서 출발`, at: pts[0] }];
    let lastS = 0;
    for (const e of ev) {
      const go = e.s - lastS;
      if (e.kind === 'turn') {
        const dir = e.left ? '왼쪽' : '오른쪽', how = e.sharp ? `${dir}으로 크게 꺾어` : `${dir}으로`;
        const where = e.lm ? `${e.lm} 앞에서 ` : '';
        const tail = e.rn ? ` 돌아 ${e.rn}${josa(e.rn)} 따라` : '';
        steps.push({ icon: e.left ? '↰' : '↱', text: `${go >= 15 ? `${fmtDist(go)} 가서 ` : ''}${where}${how}${tail}`, at: e.at });
      } else {
        const v = Math.abs(e.dy) < 0.8 ? '계단을 지나' : e.dy > 0 ? `계단으로 약 ${Math.round(e.dy)}m 올라가` : `계단으로 약 ${Math.round(-e.dy)}m 내려가`;
        steps.push({ icon: '🪜', text: `${go >= 15 ? `${fmtDist(go)} 가서 ` : ''}${v}기`, at: e.at });
      }
      lastS = e.s;
    }
    steps.push({ icon: '🔴', text: `${len - lastS >= 15 ? `${fmtDist(len - lastS)} 가면 ` : ''}${B.name}${B.kind === 'bld' ? ' 출입구' : ''} 도착`, at: pts[pts.length - 1] });
    return { r, len, min: walkMin(len), up, down, stairs, steps, pts, S };
  }
  renderResult() {
    const R = this.result, A = this.endpoint(this.from), B = this.endpoint(this.to);
    const hint = this.to.kind === 'room' ? `<p class="tw-hitline">🚪 ${esc(this.to.name)} — ${esc(B.name)} ${esc(this.to.floors.join(', '))}</p>` : '';
    $('tw-result').innerHTML = `<div class="tw-sum">
        <div class="big"><b>${R.min}</b>분 <span>${fmtDist(R.len)}</span></div>
        <div class="meta"><span title="걷는 길 오르내림">⬆ ${Math.round(R.up)}m · ⬇ ${Math.round(R.down)}m</span><span>${R.stairs.length ? `🪜 계단 ${R.stairs.length}곳` : '계단 없음'}</span></div>
        <p class="muted">${esc(A.name)} → ${esc(B.name)} · 걸어서 (1.25m/s 기준)</p>
      </div>${hint}
      <div class="tw-rbtns"><button class="tw-btn primary" data-act="tour">▶ 경로 미리 보기</button><button class="tw-btn" data-act="fit">🗺️ 전체 보기</button><button class="tw-btn icon" data-act="share" title="링크 복사">🔗</button><button class="tw-btn icon" data-act="clear" title="길찾기 지우기">✕</button></div>
      <ol class="tw-steps">${R.steps.map((s, i) => `<li><button data-act="step" data-i="${i}"><span class="ic">${s.icon}</span><span>${esc(s.text)}</span></button></li>`).join('')}</ol>
      <p class="tw-note">길은 OpenStreetMap 보도·계단 자료로 찾아요. 실제 공사, 문 닫힘, 건물 안 통로는 반영되지 않아요.</p>`;
  }
  clearRoute() {
    this.stopTour(); this.result = null; this.from = this.to = null; this.syncFields();
    this.draw.hide(); this.updateMarks(); $('tw-result').innerHTML = ''; this.setHash('');
  }
  updateMarks(B) {
    if (this.markHl) { this.world.scene.remove(this.markHl); this.markHl.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.markHl = null; }
    if (B && B.kind === 'bld') this.markHl = this.highlightBld(B, '#ff5a4e');
  }
  fitRoute() {
    const R = this.result; if (!R) return;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of R.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const pitch = 1.05, tn = Math.tan(this.camera.fov * Math.PI / 360), asp = innerWidth / innerHeight;
    // 판이 가리지 않는 몫: 데스크톱은 왼쪽 판 오른쪽, 휴대폰은 아래 판 위쪽 (화면 위에서 fy 만큼)
    const fx = narrow() ? 1 : (innerWidth - 400) / innerWidth, fy = narrow() ? 0.48 : 1;
    // 북쪽 위로 기울여 볼 때 화면 위에서 y(0~1) 줄이 닿는 땅이 바라보는 점에서 북쪽으로 얼마나 (거리 d = 1 기준)
    const g = (y) => Math.sin(pitch) / Math.tan(pitch - Math.atan(tn * (1 - 2 * y))) - Math.cos(pitch);
    const gTop = g(0), gBot = g(fy);
    const d = clamp(Math.max((z1 - z0 + 30) * 1.1 / (gTop - gBot), (x1 - x0 + 30) * 1.15 / (2 * tn * asp * fx * 0.85)), 80, 1500);
    const Vx = 2 * d * tn * asp;
    const cx = (x0 + x1) / 2 - Vx * (1 - fx) / 2, cz = (z0 + z1) / 2 + d * (gTop + gBot) / 2;
    this.flyTo({ x: cx, z: cz, d, yaw: 0, pitch }, 3);
  }
  homeView() { const h = this.home(); return narrow() ? h : { ...h, x: h.x - 90 }; }
  routeHash() { return `r=${encodeURIComponent(this.from.name)}~${encodeURIComponent(this.to.name)}${this.noStairs ? '~ns' : ''}`; }
  setHash(h) {
    const u = new URL(location.href); u.hash = h ? '#' + h : '';
    history.replaceState(null, '', u);
  }
  async share() {
    const url = location.href;
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch { /* 복사 못 하면 주소창을 쓰라고 */ }
    this.toast(ok ? (this.result ? '이 길찾기 링크를 복사했어요' : '지금 보는 곳 링크를 복사했어요') : '주소창의 주소를 나누면 같은 화면이 열려요');
  }
  toast(text) {
    const t = $('tw-toast');
    t.textContent = text; t.classList.remove('hidden');
    clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.add('hidden'), 2400);
  }
  // 경로 미리 보기: 사람 눈높이보다 조금 위에서 길을 따라 날아간다
  startTour() {
    const R = this.result; if (!R) return;
    const v = clamp(R.len / 28, 7, 40); // 짧은 길도 긴 길도 대략 30초 안팎
    this.tour = { s: 0, v };
    $('tw-tour').classList.remove('hidden');
    if (narrow()) document.body.classList.add('tw-min');
  }
  stopTour(fit) {
    if (!this.tour) return;
    this.tour = null; $('tw-tour').classList.add('hidden');
    if (fit) this.fitRoute();
  }
  at(s) {
    const S = this.result.S;
    let lo = 0, hi = S.length - 1;
    s = clamp(s, 0, S[hi].s);
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m].s <= s) lo = m; else hi = m; }
    const a = S[lo], b = S[hi], t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
    return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t];
  }
  frame(dt) {
    if (this.tour && this.result) {
      const T = this.tour; T.s += T.v * dt;
      const len = this.result.len;
      const p = this.at(T.s), ahead = this.at(T.s + 22), back = this.at(T.s - 6);
      const fx = ahead[0] - back[0], fz = ahead[1] - back[1];
      if (Math.hypot(fx, fz) > 0.5) this.flyTo({ x: p[0], z: p[1], d: 82, pitch: 0.72, yaw: Math.atan2(-fx, -fz) }, 2.2); // 건물 지붕 위 드론 높이 (약 55m)
      $('tw-tour-bar').style.width = `${Math.min(100, (T.s / len) * 100).toFixed(1)}%`;
      $('tw-tour-t').textContent = `${fmtDist(Math.max(0, len - T.s))} 남음`;
      if (T.s >= len + 8) this.stopTour(true);
    }
    super.frame(dt);
    this.draw.update(dt, this.cur.d);
  }
  // 지도 누르기: 캠퍼스 건물이면 안내 카드
  click(cx, cy) {
    const h = this.pick(cx, cy);
    const d = h?.b && h.b.campus && h.b.name ? this.byName.get(h.b.name) : null;
    if (d) { if (this.cur_d !== d) this.showDest(d, null, false); }
    else if (this.cur_d) this.closeInfo();
  }
  enter() {
    this.active = true;
    Object.assign(this.cur, { x: -15, z: 120, d: 1100, yaw: 0.35, pitch: 0.75 });
    this.goal = { ...this.cur };
    this.flyTo(this.homeView(), 2.2);
    this.place();
  }
  // 첫 화면 링크: #b=건물, #r=출발~도착(~ns), ?from=…&to=…
  applyLink() {
    const h = decodeURIComponent(location.hash.slice(1));
    const get = (n) => this.byName.get(n) || this.find(n, { limit: 1 })[0];
    let from = params.get('from'), to = params.get('to'), ns = params.get('nostairs') === '1';
    if (h.startsWith('r=')) { const a = h.slice(2).split('~'); from = a[0]; to = a[1]; ns = a[2] === 'ns'; }
    if (from || to) {
      if (ns) { this.noStairs = true; $('tw-nostairs').checked = true; }
      if (from) this.from = get(from) || null;
      if (to) this.to = get(to) || null;
      this.setTab('route');
      this.syncFields();
      if (this.from && this.to) setTimeout(() => this.solve(), 400);
      return;
    }
    if (h.startsWith('b=')) { const d = get(h.slice(2)); if (d) setTimeout(() => this.open(d), 400); }
  }
}

// ------------------------------------------------ 시작
async function boot() {
  const canvas = $('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1.25 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const maxTex = renderer.capabilities.maxTextureSize;

  progress(0.08, '캠퍼스 자료를 받는 중…');
  const side = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [res, floorDoc] = await Promise.all([fetch('./data/campus.json'), side('./data/floors.json')]);
  if (!res.ok) throw new Error(`campus.json ${res.status}`);
  const data = await res.json();
  addFoodPois(data); // 게임과 같은 세상 (간판)
  progress(0.25, '지형과 건물을 세우는 중…');
  const opts = { low, shadows: !low, msaa: !low, groundSize: low || maxTex < 4096 ? 2048 : 4096, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) };
  const world = await buildWorld(data, opts, progress);

  const scene = new THREE.Scene();
  scene.add(world.scene);
  const sky = makeSky();
  scene.add(sky);
  scene.fog = new THREE.Fog('#b6d6f5', 500, 2200);
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.3, 4000);
  const setNear = (n) => { if (Math.abs(camera.near - n) > n * 0.1) { camera.near = n; camera.updateProjectionMatrix(); } };

  // 빛: 오늘 계절의 맑은 늦은 아침 (안내 화면이라 시각은 바꾸지 않는다)
  const now = new Date(), season = seasonOf(now.getMonth() + 1, now.getDate());
  world.setSeason(season, { snow: 0, falling: fallingOf(season, false) });
  const HOUR = 11;
  const hemi = new THREE.HemisphereLight('#cfe6ff', '#6b5d48', 1.05);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.35);
  sun.castShadow = !low; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.near = 1;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
  scene.add(hemi, sun, sun.target);
  const ang = ((HOUR - 6) / 13.5) * Math.PI;
  const sunDir = new THREE.Vector3(Math.cos(ang), Math.sin(ang) * 0.85 * (SUN_HEIGHT[season] || 1), 0.6).normalize();
  const U = sky.material.uniforms;
  U.top.value.set('#2b78da'); U.horizon.value.set('#b6d6f5'); U.bottom.value.set('#b6d6f5').multiplyScalar(0.8);
  U.stars.value = 0; U.sunDir.value.copy(sunDir); U.sunColor.value.set('#fff1d6'); U.cloud.value = 0.45;
  hemi.color.set('#2b78da').lerp(new THREE.Color('#ffffff'), 0.55);
  for (const m of world.facadeMeshes) m.material.emissiveIntensity = 0;
  world.setNight?.(0);
  renderer.toneMappingExposure = 1.0 + (1 - Math.min(1, 2.35 / 2.3)) * 0.25;
  const lighting = (focus, reach) => {
    if (sc.right !== reach) { sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach; sc.far = 260 + reach * 2; sc.updateProjectionMatrix(); }
    const sd = 80 + reach;
    sun.position.set(focus.x + sunDir.x * sd, focus.y + sunDir.y * sd, focus.z + sunDir.z * sd);
    sun.target.position.copy(focus);
  };

  const floors = floorDoc?.buildings || {};
  const twin = new Twin({ world, data, camera, canvas, places: [], floors, scene });
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

  // 이름표: 건물·야외 이름, 가까이 오면 캠퍼스 가게·시설
  const layer = $('labels'), labels = [];
  const addLabel = (text, kind, pos, maxD) => {
    const el = document.createElement('div'); el.className = `lbl ${kind}`; el.textContent = text; el.style.display = 'none';
    layer.appendChild(el); labels.push({ el, pos, maxD, kind, shown: false });
  };
  for (const l of world.labels) addLabel(l.name, l.kind === 'area' ? 'area' : 'bld', [l.x, l.y, l.z], l.kind === 'area' ? 200 : 280);
  for (const d of twin.dests.filter((q) => q.kind === 'poi')) addLabel(`${d.icon} ${d.name}`, 'shop', [d.x, world.terrain.heightAt(d.x, d.z) + 3, d.z], 45);
  for (const n of ['정문', '후문']) { const d = twin.byName.get(n); if (d) addLabel(`${d.icon} ${n}`, 'area', [d.x, world.terrain.heightAt(d.x, d.z) + 6, d.z], 260); }
  const pins = { from: $('tw-pin-from'), to: $('tw-pin-to') };
  const v = new THREE.Vector3();
  const project = (el, x, y, z) => {
    v.set(x, y, z).project(camera);
    const ok = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
    el.style.display = ok ? '' : 'none';
    if (ok) el.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
  };
  const updateLabels = () => {
    const cp = twin.focus, sc2 = twin.labelScale || 1;
    for (const L of labels) {
      const [x, y, z] = L.pos;
      const d = Math.hypot(x - cp.x, z - cp.z), maxD = L.maxD * (L.kind === 'shop' ? Math.min(sc2, 1.3) : sc2);
      let show = d < maxD && !twin.tour;
      if (show) { v.set(x, y, z).project(camera); show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; }
      if (show !== L.shown) { L.el.style.display = show ? '' : 'none'; L.shown = show; }
      if (!show) continue;
      L.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
      L.el.style.opacity = Math.min(1, (maxD - d) / (maxD * 0.35)).toFixed(2);
    }
    const R = twin.result;
    if (R) {
      const a = R.pts[0], b = R.pts[R.pts.length - 1];
      project(pins.from, a[0], world.groundAt(a[0], a[1]) + 1, a[1]);
      project(pins.to, b[0], world.groundAt(b[0], b[1]) + 1, b[1]);
    } else { pins.from.style.display = 'none'; pins.to.style.display = 'none'; }
  };

  progress(1, '준비 완료');
  $('loading').classList.add('hidden');
  twin.enter();
  twin.applyLink();
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  window.__uos = { world, camera, scene, renderer, data, twin, mapMode: twin }; // 시험용 손잡이 (tools 의 화면 찍기)

  // 휴대폰: 화면(GPU)에 올린 큰 도형의 자바스크립트 쪽 복사본을 버린다 (main.js 와 같음)
  if (low) {
    const drop = function () { this.array = null; };
    const seen = new Set();
    world.scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || seen.has(o.geometry)) return;
      const g = o.geometry; seen.add(g);
      const big = [...Object.values(g.attributes), g.index].filter((a) => a && a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && a.array?.byteLength >= 256 * 1024);
      if (!big.length) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (!g.boundingBox) g.computeBoundingBox();
      for (const a of big) a.onUpload(drop);
    });
  }

  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const t = performance.now(), dt = Math.min((t - last) / 1000, 0.05); last = t;
    world.update?.(t / 1000, camera.position, null);
    twin.frame(dt);
    const d = twin.cur.d;
    setNear(Math.min(12, Math.max(0.3, d * 0.012)));
    scene.fog.near = d * 0.8 + 300; scene.fog.far = d * 2 + 1600;
    lighting(twin.focus, twin.shadowReach || 70);
    sky.position.copy(camera.position);
    U.time.value = t / 1000;
    updateLabels();
    renderer.render(scene, camera);
  });
}

boot().catch((e) => {
  console.error(e);
  $('loadtext').textContent = `불러오지 못했어요: ${e.message}`;
});
