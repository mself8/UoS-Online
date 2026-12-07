// 짜장면 배달 (docs/구현계획.md B '짜장면 배달'): 배봉탕(하늘못) 옆 음악관 앞 잔디 계단(흰 공 조명)에서 주문 → 오토바이 배달원이 온다 → 돗자리 모임
//   (사용자 2026-12-07: 나무 데크가 아니라 음악관 쪽 잔디 계단). 자리: starlight.js·music.js 와 같은 기준 (음악관 앞 가운데 C, 잔디 단 반지름 25.3~43.2m, 방위 9~91°).
//   돗자리는 아래에서 둘째 단 방위 36° 언저리, 공 조명·계단을 비켜 고른다 (matSpot)
//   가게: 회기역 쪽 '하오짬 중화요리' (맛집 자료). 짜장면·탕수육 값은 못 찾아 게임 값: 한 사람 1만 원 (1/n)
//   배달원은 가까운 캠퍼스 길에서 길찾기(route.js) 경로를 따라 잔디 계단 앞까지 온다
import * as THREE from 'three';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { CAST } from './story_freshman.js';
import { person, faceTo } from './story_mt.js';
import { Router } from './route.js';
import { takePhoto } from './photo.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = (o) => new THREE.MeshLambertMaterial(o);
const R2 = Math.PI / 180, C = [192.5, -64.0];
const TREAD = (k) => 25.3 + (k + 0.5) * (43.2 - 25.3) / 6; // 잔디 계단 k 번째 단 가운데 반지름 (starlight.js 와 같음)
export let MAT = [C[0] + Math.cos(36 * R2) * TREAD(1), C[1] + Math.sin(36 * R2) * TREAD(1)];
// 돗자리 자리: 아래 둘째·셋째 단에서 공 조명·가운데 계단(50.6°)과 1.7m 넘게 떨어진 곳
function matSpot(g) {
  for (const k of [1, 2]) for (let d = 0; d <= 24; d += 2) for (const deg of [36 - d, 36 + d]) {
    if (deg < 14 || deg > 86 || Math.abs(deg - 50.6) < 5) continue;
    const x = C[0] + Math.cos(deg * R2) * TREAD(k), z = C[1] + Math.sin(deg * R2) * TREAD(k);
    if (!g.world.isBlocked(x, z, 1.7)) return [x, z];
  }
  return MAT;
}
export const JJAJANG = { shop: '하오짬 중화요리', price: 10000, open: 11, close: 21.5 };

// 배달 오토바이 + 배달원 (앞이 +z)
function buildBike() {
  const grp = new THREE.Group(); grp.name = '배달 오토바이';
  const B = Boxes();
  B.box(0.34, 0.32, 1.1, 0, 0.55, 0, '#d8dbe0'); B.box(0.3, 0.12, 0.6, 0, 0.78, -0.15, '#2a2d33'); // 몸통, 안장
  B.box(0.5, 0.42, 0.5, 0, 1.06, -0.55, '#c0392b'); B.box(0.52, 0.06, 0.52, 0, 1.3, -0.55, '#f4f4f2'); // 배달 통
  B.box(0.06, 0.5, 0.06, 0, 0.95, 0.5, '#555'); B.box(0.62, 0.04, 0.04, 0, 1.2, 0.5, '#333'); // 손잡이
  B.box(0.16, 0.1, 0.06, 0, 0.95, 0.6, '#fff8d8');
  grp.add(B.mesh(lam({ vertexColors: true })));
  const wheelG = new THREE.CylinderGeometry(0.27, 0.27, 0.1, 18).rotateZ(Math.PI / 2), wheelM = lam({ color: '#1d1f22' });
  for (const z of [0.5, -0.48]) { const w = new THREE.Mesh(wheelG, wheelM); w.position.set(0, 0.27, z); grp.add(w); }
  const rider = person({ shirt: '#2b4f8a', pants: '#2a2f38', hair: '#1d1a19', hairStyle: 0, outer: 1, inner: '#ffffff', bag: null }, { x: 0, y: SIT_DROP + 0.32, z: -0.1, bag: null });
  sit(rider); rider.armL.rotation.x = rider.armR.rotation.x = -1.2; grp.add(rider.root);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), lam({ color: '#f2f2f0' }));
  helmet.position.set(0, 1.78 + SIT_DROP + 0.32 - 0.12, -0.1); grp.add(helmet);
  return { group: grp, rider, helmet };
}

// 돗자리, 그릇, 동기들 (원점 = 돗자리 가운데, 못 쪽을 본다)
function buildMat(people) {
  const grp = new THREE.Group(); grp.name = '하오짬 짜장면 돗자리 (세트)';
  const matT = canvasTex(256, 256, (x, W, H) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#f2efe4' : ['#d84a4a', '#3f8fd0'][(i >> 1) % 2]; x.fillRect(i * W / 8, j * H / 8, W / 8, H / 8); } });
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), lam({ map: matT })); mat.position.y = 0.015; grp.add(mat);
  // 짜장면 그릇 (뚜껑 덮인 채 → 벗기면 까만 면), 탕수육 접시
  const bowls = new THREE.Group(); bowls.visible = false; grp.add(bowls);
  const pos = [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.35], [0.45, 0.35]];
  const lids = [];
  for (const [x, z] of pos) {
    const b = Boxes();
    b.add(new THREE.CylinderGeometry(0.13, 0.09, 0.09, 16).translate(x, 0.06, z), '#f4f4f0');
    b.add(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 16).translate(x, 0.1, z), '#3a2716'); // 짜장
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 8).translate(x + 0.04, 0.115, z - 0.02), '#6fae4a'); // 오이
    bowls.add(b.mesh(lam({ vertexColors: true })));
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.005, 16), new THREE.MeshLambertMaterial({ color: '#eef3f6', transparent: true, opacity: 0.85 }));
    lid.position.set(x, 0.112, z); bowls.add(lid); lids.push(lid);
  }
  const tang = Boxes();
  tang.add(new THREE.CylinderGeometry(0.2, 0.18, 0.04, 20).translate(0, 0.03, 0.02), '#f4f4f0');
  for (let i = 0; i < 10; i++) tang.add(new THREE.IcosahedronGeometry(0.035, 0).translate(-0.1 + (i % 4) * 0.065, 0.07, -0.08 + Math.floor(i / 4) * 0.07), '#d9a24a');
  bowls.add(tang.mesh(lam({ vertexColors: true })));
  const sauce = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.05, 14), lam({ color: '#e0763a' })); sauce.position.set(0.26, 0.04, 0.02); bowls.add(sauce);
  const heads = {}, chars = {};
  const seats = [[0, -1.05], [-1.05, 0.05], [1.05, 0.05], [0, 1.05]];
  people.forEach((p, i) => {
    const [x, z] = seats[i + 1];
    const ch = person(p.look, { x, y: SIT_DROP - 0.42, z, bag: null }); faceTo(ch, 0, 0);
    sit(ch); ch.armL.rotation.x = ch.armR.rotation.x = -0.6;
    grp.add(ch.root); heads[p.id] = V(x, 0.8, z); chars[p.id] = ch;
  });
  return { group: grp, bowls, lids, sauce, heads, chars };
}

// 배달원이 올 길: 돗자리에서 45~90m 떨어진 캠퍼스 길 점에서 길찾기, 끝 60m 만 쓴다
function riderPath(g) {
  const R = (g.router ||= new Router(g.data, g.world));
  let best = null;
  for (const rd of g.data.roads) {
    if (rd.area || !['service', 'residential', 'pedestrian', 'footway'].includes(rd.t)) continue;
    for (const [x, z] of rd.pts) { const d = Math.hypot(x - MAT[0], z - MAT[1]); if (d > 45 && d < 90 && (!best || d < best.d) && !g.world.isBlocked(x, z, 0.4)) best = { x, z, d }; }
  }
  const r = best && R.route(best.x, best.z, [[MAT[0], MAT[1]]]);
  let pts = r?.pts || [[MAT[0] + 30, MAT[1] + 20], [MAT[0], MAT[1]]];
  // 끝에서 60m 만큼만
  let acc = 0, k = pts.length - 1;
  while (k > 0 && acc < 60) { acc += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); k--; }
  pts = pts.slice(k);
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  const at = (u) => { let s = u * L; for (let i = 0; i < seg.length; i++) { if (s <= seg[i] || i === seg.length - 1) { const t = seg[i] ? Math.min(1, s / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])]; } s -= seg[i]; } return [...pts.at(-1), 0]; };
  return { at, L, stop: Math.max(0.5, (L - 6) / L) }; // 돗자리 6m 앞에서 선다
}

export async function runJjajang(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const ask = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.lines) await say(o.lines); return o; };
  const B = s.bonds || {};
  const mates = Object.keys(CAST).filter((id) => id !== 'senior' && CAST[id].look).sort((a, b) => (B[b] || 0) - (B[a] || 0)).slice(0, 3);
  const [A, Bm, Cc] = mates;
  const h0 = Math.max(g.hour, 12);
  MAT = matSpot(g);
  g.player.setRiding(false);
  D.begin({ hour: h0 });
  await D.fade(true);
  const y0 = g.world.groundAt(MAT[0], MAT[1]);
  const M = buildMat(mates.map((id) => ({ id, look: CAST[id].look }))); // 나(1인칭)는 첫 자리, 동기들은 나머지 셋
  const grp = new THREE.Group(); grp.name = '짜장면 배달 (세트)';
  M.group.position.set(MAT[0], y0, MAT[1]); M.group.rotation.y = Math.atan2(C[0] - MAT[0], C[1] - MAT[1]); // 못(가운데 C) 쪽을 본다
  grp.add(M.group);
  const bike = buildBike(); bike.group.visible = false; grp.add(bike.group);
  D.setPiece(grp);
  g.player.obj.visible = false;
  // 내 눈: 돗자리 첫 자리(동기들이 둘러앉은 빈 자리)
  const W = (x, y, z) => M.group.localToWorld(V(x, y, z));
  M.group.updateMatrixWorld(true);
  const eye = W(0, 1.15, -1.55), center = W(0, 0.2, 0);
  const fp = D.firstPerson(eye, { yaw: Math.atan2(center.x - eye.x, center.z - eye.z), pitch: -0.35, look: true, yawR: 1.5, pitchR: [-0.8, 0.5] });
  await D.fade(false, { ms: 900 });
  await D.caption('음악관 앞 잔디 계단', { sub: '배봉탕 옆 잔디에 돗자리 펴고 짜장면 시키기', ms: 2200 });
  await say([{ who: A, text: '여기서 짜장면 먹으면 진짜 맛있대. 하오짬 시키자!' }, { who: Bm, text: '배달 주소 뭐라고 해? "시립대 음악관 앞 잔디"?' }, { who: Cc, text: 'ㅋㅋㅋ 그렇게 쓰면 와. 다들 그렇게 시켜.' }]);
  const menu = await ask([
    { label: '짜장면', id: 'jja', lines: [{ who: 'me', text: '나는 짜장면. 근본이지.' }] },
    { label: '짬뽕', id: 'jjam', lines: [{ who: 'me', text: '나는 짬뽕! 국물 있어야지.' }] },
    { label: '볶음밥', id: 'bok', lines: [{ who: 'me', text: '볶음밥에 짜장 소스 조금!' }] },
  ]);
  const dip = await ask([
    { label: '탕수육은 부먹', id: 'bu', lines: [{ who: Bm, text: '부먹?! 우리 이제 끝이다…' }, { who: A, text: '난 부먹 좋아 ㅋㅋ' }] },
    { label: '탕수육은 찍먹', id: 'jjik', lines: [{ who: A, text: '역시 찍먹이지. 바삭함 지켜야 돼.' }] },
    { label: '아무거나 괜찮아', id: 'any', lines: [{ who: Cc, text: '이런 사람이 제일 좋아 ㅋㅋㅋ' }] },
  ]);
  // 기다리는 동안 해가 기운다 (20분)
  D.timeLapse(h0, h0 + 1 / 3, 3000);
  await D.caption('20분 뒤', { sub: '부릉부릉…', ms: 1800 });
  // 배달원: 세 번째 사람 눈으로 길을 따라 오는 오토바이를 본다
  const path = riderPath(g);
  bike.group.visible = true;
  let u = 0;
  const place = () => { const [x, z, a] = path.at(u); bike.group.position.set(x, g.world.groundAt(x, z), z); bike.group.rotation.y = a; return bike.group.position; };
  place();
  // 오토바이 뒤를 따라가는 카메라
  const fw = () => { const a = bike.group.rotation.y; return [Math.sin(a), Math.cos(a)]; };
  D.frame(() => { const p = bike.group.position, [fx, fz] = fw(); return V(p.x - fx * 4.5, p.y + 2.3, p.z - fz * 4.5); },
    () => { const p = bike.group.position, [fx, fz] = fw(); return V(p.x + fx * 4, p.y + 1.0, p.z + fz * 4); });
  await D.tween(Math.max(4000, path.L / 7 * 1000), (k) => { u = k * path.stop; place(); bike.group.children[1].rotation.x = bike.group.children[2].rotation.x = k * 60; }, (k) => k * (2 - k));
  // 오토바이 뒤에서 돗자리 쪽을 본다 (기사님과 우리가 같이 보이게)
  { const p = bike.group.position.clone(), [fx, fz] = fw(); D.frame(V(p.x - fx * 4.5, p.y + 2.6, p.z - fz * 4.5), V(MAT[0], y0 + 0.6, MAT[1])); }
  await say([{ who: '배달 기사님', text: '하오짬입니다~ 음악관 앞 잔디 맞죠? 맛있게 드세요!' }, { who: 'me', text: '감사합니다! 안전 운전하세요!' }]);
  // 다시 돗자리: 뚜껑 열기
  D.firstPerson(eye, { yaw: Math.atan2(center.x - eye.x, center.z - eye.z), pitch: -0.55, look: true, yawR: 1.5, pitchR: [-0.8, 0.5] });
  M.bowls.visible = true;
  if (dip.id === 'bu') M.sauce.visible = false;
  bike.group.visible = false;
  await wait(500);
  await D.tween(900, (k) => { for (const l of M.lids) { l.position.y = 0.112 + k * 0.25; l.material.opacity = 0.85 * (1 - k); } });
  for (const l of M.lids) l.visible = false;
  await say([
    { who: A, text: menu.id === 'jja' ? '역시 짜장면은 배달이 맛있어. 면이 살짝 불어야 돼.' : '한 입만! 아니 두 입만 ㅋㅋ' },
    { who: Bm, text: '바람 시원하다… 시험 끝나면 또 오자.' },
    { who: Cc, text: '사진! 그릇 다 같이 들고!' },
  ]);
  for (const ch of Object.values(M.chars)) ch.armR.rotation.x = -2.2;
  await D.moveEye(W(0, 1.6, -2.2), { pitch: -0.42, ms: 900 });
  await takePhoto(g, '🥢 하늘못 짜장면');
  await D.fade(true, { ms: 800 });
  D.end();
  s.money -= JJAJANG.price; g.advance(60);
  s.energy = Math.min(s.maxEnergy, s.energy + 30);
  st.bond(Object.fromEntries(mates.map((id) => [id, 1])));
  s.flags.jjajang = (s.flags.jjajang || 0) + 1;
  g.gainXP(g.boost ? g.boost(30) : 30);
  g.save(); g.refreshHUD();
  await D.fade(false, { ms: 600 });
  g.toast(`🥢 하늘못 짜장면 · ${JJAJANG.price.toLocaleString('ko-KR')}원 (1/n) · 체력 +30`, 'gold');
}
