// 당구 (docs/구현계획.md B '당구', 5단계): 정문 앞 프라자당구장 (카카오맵: 서울 동대문구 전농로 222, 레드포스 PC방과 같은 건물, 2026-12-07 확인)
//   동기와 4구 내기: 위에서 내려다보며 방향(◀ ▶)과 힘(게이지)을 정해 친다. 공끼리 부딪힘과 쿠션은 2차원으로 계산한다
//   규칙(줄임): 내 흰 공으로 빨간 공 둘을 다 맞히고 노란 공(상대 공)은 안 맞히면 1점. 세 번 쳐서 동기 점수보다 많으면 이긴다. 진 사람이 음료수
//   대 크기·공 크기는 중대(2.44 × 1.22 m)·4구 공(지름 65.5 mm) 어림. 마찰·쿠션 반발은 손맛에 맞춘 게임 값
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex } from './set_hall.js';
import { randomLook } from './figure.js';
import { person, faceTo } from './story_mt.js';
import { gauge } from './meetup.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
const TX = 1.22, TZ = 0.61, BR = 0.033, TOP = 0.8; // 반 길이·반 폭, 공 반지름, 대 높이
export const POOL = { bet: 2000, hours: 1 };

function buildHall(look, mate) {
  const grp = new THREE.Group(); grp.name = '프라자당구장 (세트)';
  const B = Boxes();
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(16, 0.1, 12, 0, -0.05, 0, '#5a4636'); B.box(16, 0.1, 12, 0, 3.0, 0, '#2a2a2c');
  B.box(16, 3, 0.1, 0, 1.5, -6, '#6f6a62'); B.box(0.1, 3, 12, -8, 1.5, 0, '#6f6a62'); B.box(0.1, 3, 12, 8, 1.5, 0, '#6f6a62');
  // 대 넷 (가운데가 내 대): 나무 틀 + 초록 천, 위엔 갓 등
  const tables = [[0, 0], [-4.5, 0], [4.5, 0], [0, -3.6]];
  for (const [x, z] of tables) {
    B.box(TX * 2 + 0.3, 0.16, TZ * 2 + 0.3, x, TOP - 0.08, z, '#5b3a22');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.14, TOP - 0.16, 0.14, x + sx * (TX - 0.1), (TOP - 0.16) / 2, z + sz * (TZ - 0.1), '#4a2e1a');
    B.box(TX * 2, 0.02, TZ * 2, x, TOP + 0.01, z, '#1f7a4a');
    for (const s of [-1, 1]) { B.box(TX * 2 + 0.3, 0.05, 0.15, x, TOP + 0.04, z + s * (TZ + 0.075), '#5b3a22'); B.box(0.15, 0.05, TZ * 2, x + s * (TX + 0.075), TOP + 0.04, z, '#5b3a22'); }
    B.box(1.6, 0.12, 0.5, x, 2.1, z, '#2d4a3a'); B.box(0.03, 0.85, 0.03, x, 2.58, z, '#222');
  }
  B.box(3, 2.2, 0.06, -6.4, 1.6, -5.9, '#2a2d33'); // 점수판
  grp.add(B.mesh(lam({ vertexColors: true })));
  for (const [x, z] of tables) { const l = new THREE.PointLight('#fff2d8', 2.4, 4.5); l.position.set(x, 1.95, z); grp.add(l); add(new THREE.PlaneGeometry(1.5, 0.4), new THREE.MeshBasicMaterial({ color: '#fff6e0', toneMapped: false }), x, 2.035, z).rotation.x = Math.PI / 2; }
  const sign = new THREE.MeshBasicMaterial({ map: canvasTex(1024, 160, (x, w, h) => { x.fillStyle = '#1a1a1c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd34d'; x.font = `900 84px ${FONT}`; x.textAlign = 'center'; x.fillText('프라자당구장', w / 2, 110); }), toneMapped: false });
  add(new THREE.PlaneGeometry(3.6, 0.56), sign, 0, 2.5, -5.94);
  // 다른 대 손님
  let r0 = 61; const rr = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  for (const [x, z] of tables.slice(1)) for (const s of [-1, 1]) { const ch = person({ ...randomLook(rr), bag: null }, { x: x + s * 1.6, z: z + 0.9 * s, bag: null }); faceTo(ch, x, z); grp.add(ch.root); }
  // 나, 동기 (내 대 옆)
  const me = person({ ...look, bag: null }, { x: -1.7, z: 1.0, bag: null }), fr = person({ ...CAST[mate].look, bag: null }, { x: 1.7, z: -1.0, bag: null });
  faceTo(me, 0, 0); faceTo(fr, 0, 0); grp.add(me.root, fr.root);
  // 공 넷: 흰(나), 노랑(상대), 빨강 둘
  const ballM = (c) => new THREE.MeshPhongMaterial({ color: c, shininess: 90, specular: '#ffffff' });
  const balls = [['w', '#f6f4ee', -0.6, 0.2], ['y', '#f2c14e', -0.6, -0.2], ['r1', '#c8202a', 0.45, 0.0], ['r2', '#c8202a', 0.85, 0.18]].map(([id, c, x, z]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(BR, 20, 14), ballM(c)); m.position.set(x, TOP + 0.02 + BR, z); grp.add(m);
    return { id, m, p: new THREE.Vector2(x, z), v: new THREE.Vector2() };
  });
  // 겨냥 선
  const aimGeo = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0.7, 0, 0)]);
  const aim = new THREE.Line(aimGeo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); grp.add(aim);
  return { group: grp, balls, aim, me, fr };
}

// 2차원 물리: 굴러가며 느려지고, 쿠션에서 튕기고, 같은 무게 공끼리 부딪힌다. hits = 흰 공이 맞힌 공 id
function step(balls, dt, hits) {
  const DEC = 0.55, CUSH = 0.78, EL = 0.94, X = TX - BR, Z = TZ - BR;
  for (const b of balls) {
    const sp = b.v.length();
    if (sp > 0) { const ns = Math.max(0, sp - DEC * dt); b.v.multiplyScalar(sp ? ns / sp : 0); }
    b.p.addScaledVector(b.v, dt);
    if (b.p.x > X) { b.p.x = X; b.v.x = -b.v.x * CUSH; } else if (b.p.x < -X) { b.p.x = -X; b.v.x = -b.v.x * CUSH; }
    if (b.p.y > Z) { b.p.y = Z; b.v.y = -b.v.y * CUSH; } else if (b.p.y < -Z) { b.p.y = -Z; b.v.y = -b.v.y * CUSH; }
  }
  for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
    const a = balls[i], c = balls[j], d = c.p.clone().sub(a.p), L = d.length();
    if (L >= 2 * BR || L === 0) continue;
    const n = d.divideScalar(L), rel = a.v.clone().sub(c.v).dot(n);
    const push = (2 * BR - L) / 2; a.p.addScaledVector(n, -push); c.p.addScaledVector(n, push);
    if (rel <= 0) continue;
    const k = rel * (1 + EL) / 2;
    a.v.addScaledVector(n, -k); c.v.addScaledVector(n, k);
    if (a.id === 'w') hits.add(c.id); else if (c.id === 'w') hits.add(a.id);
  }
}

// 방향 고르기: ◀ ▶ (또는 ← → · A D) 로 돌리고 Space · Enter · E 로 정한다
function aimInput(touch, onTurn) {
  const el = $('mt-game');
  el.innerHTML = `<b>방향 정하기</b><div class="pl-aim"><button data-d="-1">◀</button><button data-ok="1">여기로!</button><button data-d="1">▶</button></div><small>${touch ? '◀ ▶ 를 누르고 있으면 돌아가요' : '← → (A · D) 로 돌리고 Space · Enter · E'}</small>`;
  el.classList.remove('hidden');
  return new Promise((done) => {
    let dir = 0;
    const off = () => { window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); el.onpointerdown = el.onpointerup = el.onpointerleave = null; clearInterval(iv); el.classList.add('hidden'); };
    const kd = (e) => { const k = e.key.toLowerCase(); if (['arrowleft', 'a', 'ㅁ'].includes(k)) dir = -1; else if (['arrowright', 'd', 'ㅇ'].includes(k)) dir = 1; else if ([' ', 'enter', 'e', 'ㄷ'].includes(k)) { if (!e.repeat) { off(); done(); } } else return; e.preventDefault(); e.stopImmediatePropagation(); };
    const ku = (e) => { const k = e.key.toLowerCase(); if (['arrowleft', 'a', 'ㅁ', 'arrowright', 'd', 'ㅇ'].includes(k)) { dir = 0; e.stopImmediatePropagation(); } };
    window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
    el.onpointerdown = (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.ok) { off(); done(); } else dir = +b.dataset.d; };
    el.onpointerup = el.onpointerleave = () => { dir = 0; };
    const iv = setInterval(() => { if (dir) onTurn(dir * 0.035); }, 30);
  });
}

export async function runPool(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  const B0 = s.bonds || {}, mate = ['harin', 'kjunho', 'taehun', 'jungin'].filter((id) => CAST[id]).sort((a, b) => (B0[b] || 0) - (B0[a] || 0))[0];
  g.player.setRiding(false);
  D.begin({ hour: 12.5 });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildHall(s.look, mate); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  const hits = new Set();
  let moving = false, angle = 0.02;
  const sync = () => { for (const b of R.balls) { const y = TOP + 0.02 + BR; const dx = b.p.x - b.m.position.x, dz = b.p.y - b.m.position.z, L = Math.hypot(dx, dz); if (L > 1e-5) b.m.rotateOnWorldAxis(V(dz, 0, -dx).normalize(), L / BR); b.m.position.set(b.p.x, y, b.p.y); } };
  const drawAim = () => { const w = R.balls[0]; R.aim.position.set(w.p.x, TOP + 0.02 + BR, w.p.y); R.aim.rotation.y = -angle; };
  D.tick = (dt) => {
    if (!moving) return;
    const n = 8; for (let i = 0; i < n; i++) step(R.balls, Math.min(dt, 0.05) / n, hits);
    sync();
    if (R.balls.every((b) => b.v.lengthSq() < 1e-6)) { for (const b of R.balls) b.v.set(0, 0); moving = false; }
  };
  sync(); drawAim();
  D.frame((t) => W(V(-3.4 + t * 0.08, 2.0, 3.2)), W(V(0, TOP, 0)));
  await D.fade(false, { ms: 900 });
  await D.caption('프라자당구장', { sub: '정문 앞 · 4구 한 판', ms: 2200 });
  await say([{ who: mate, text: '진 사람이 음료수 사기다? 빨간 공 두 개 다 맞히면 1점, 내 노란 공 건드리면 꽝!' }]);
  // 위에서 내려다본다
  D.frame(W(V(0, 2.55, 0.9)), W(V(0, TOP, 0.05)));
  let mine = 0;
  for (let k = 0; k < 3; k++) {
    R.aim.visible = true; drawAim();
    await aimInput(g.input.isTouch, (d) => { angle += d; drawAim(); });
    const p = await gauge({ title: `${k + 1}/3번째 · 힘`, hint: g.input.isTouch ? '원하는 힘에서 화면을 누르세요' : '원하는 힘에서 Space · Enter · E', ms: 1600, zone: [0.4, 0.7], left: '살살', mid: '적당히', right: '세게' });
    R.aim.visible = false;
    hits.clear();
    R.balls[0].v.set(Math.cos(angle), Math.sin(angle)).multiplyScalar(0.6 + Math.min(1, p) * 3.0);
    moving = true;
    while (moving) await wait(100);
    const ok = hits.has('r1') && hits.has('r2') && !hits.has('y');
    if (ok) mine++;
    g.toast(ok ? '🎱 득점! 빨간 공 둘 다!' : hits.has('y') ? '😵 노란 공을 맞혔어요 (꽝)' : hits.size ? '🙃 하나만 맞혔어요' : '💨 아무것도 못 맞혔어요', ok ? 'good' : '');
    await wait(500);
  }
  // 동기 차례 (줄여서): 1~2점
  const theirs = 1 + (Math.random() < 0.5 ? 1 : 0) - (mine === 0 ? 1 : 0);
  D.frame((t) => W(V(2.6 - t * 0.05, 1.7, -2.0)), W(V(0, TOP, 0)));
  await D.caption(`${CAST[mate].name.slice(-2)} 차례`, { sub: `${theirs}점`, ms: 1600 });
  const win = mine > theirs, draw = mine === theirs;
  await say([win ? { who: mate, text: `와… ${mine} 대 ${theirs}. 졌다. 음료수 뭐 마실래?` } : draw ? { who: mate, text: `${mine} 대 ${theirs} 무승부! 음료수는 각자 ㅋㅋ` } : { who: mate, text: `${mine} 대 ${theirs}! 내가 이겼다~ 음료수 잘 마실게 ㅋㅋ` }]);
  await D.fade(true, { ms: 700 });
  D.end();
  await D.fade(false, { ms: 600 });
  if (!win && !draw) s.money = Math.max(0, s.money - POOL.bet);
  g.advance(POOL.hours * 60);
  st.bond({ [mate]: 1 });
  g.gainXP(g.boost ? g.boost(15 + mine * 5) : 15 + mine * 5);
  g.toast(win ? `🎱 당구 내기 승리! (${mine}:${theirs})` : draw ? `🎱 무승부 (${mine}:${theirs})` : `🎱 졌다… 음료수 ${POOL.bet.toLocaleString('ko-KR')}원 (${mine}:${theirs})`, win ? 'gold' : '');
}
