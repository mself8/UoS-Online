// 하늘못 동전 소원 (사용자 2026-12-09 "하늘못 동전도 좀 화면 전환이나 (동전 던지는 화면 전환) 어떤 소원 빌지 선택하는 것도 추가해줘"):
//   소원을 고르면 → 어깨 너머로 못을 보고 → 동전이 포물선을 그리며 날아가 퐁당 → 물결이 퍼지고 소원 한 줄. 4초쯤
// 물 위 흰 원반 맞히기 (docs/game_proposals_1209.md B1): 화면을 위로 밀어 방향과 힘을 정해 던진다 (flick.js).
//   원반(못에 늘 떠 있는 두 개 + 이 장면에서 손 닿는 곳에 하나 더)에 올라가면 보너스 한 줄, 빠지면 지금처럼 퐁당. 어느 쪽이든 소원은 빈다
import * as THREE from 'three';
import { flick } from './flick.js';
import { FLOATS } from './pond.js';

export const WISH_OPTS = [
  { icon: '📚', label: '이번 학기 A+', line: '시험이 내가 공부한 데서만 나오게 해 주세요!' },
  { icon: '💘', label: '좋은 인연', line: '같이 하늘못을 걸을 사람이 생기게 해 주세요.' },
  { icon: '💰', label: '장학금', line: '등록금 고지서에 장학금이 크게 찍히게 해 주세요.' },
  { icon: '💪', label: '아프지 않기', line: '한 학기 동안 아프지 않고 잘 지내게 해 주세요.' },
  { icon: '🍀', label: '그냥 좋은 일', line: '뭐든 좋으니 좋은 일 하나만 생기게 해 주세요.' },
];

// 소원 고르기 창. 고른 소원을 돌려준다 (그만두면 null)
export function chooseWish(g) {
  return new Promise((res) => g.modal('🪙 어떤 소원을 빌까요?', '<p>하늘못에 100원짜리 동전을 던지며 소원을 빌어요.</p>',
    [...WISH_OPTS.map((w) => ({ label: `${w.icon} ${w.label}`, onClick: () => res(w) })), { label: '그만두기', onClick: () => res(null) }]));
}

// 동전 던지기 장면. 원반에 올렸으면 { disc: true }, 던지기 전에 그만두면 (✕·Esc) null
export async function runWish(g, wish) {
  const D = g.cine, p = g.player.pos, y0 = p.y;
  // 못 가운데 쪽
  const A = g.data.areas?.find((a) => a.name === '하늘못');
  const c = A ? A.pts.reduce((o, q) => [o[0] + q[0] / A.pts.length, o[1] + q[1] / A.pts.length], [0, 0]) : [p.x + 8, p.z];
  const c0 = Math.atan2(c[0] - p.x, c[1] - p.z);
  // 하나 더 띄울 흰 원반 자리: 4~10.5m 거리 (세게 던지면 닿는다), 둘레 1.1m까지 물이고 원래 원반과 2m 넘게 떨어진 곳.
  //   못 가운데 쪽 ±80°에서 먼저, 없으면 아무 쪽 (매번 조금씩 다르다)
  const water = (x, z) => { const w = g.world.isBlocked(x, z, 0); return w?.water ? w : null; };
  const wet = (x, z) => !!water(x, z);
  let disc = null, level = y0 - 0.6;
  for (let i = 0; i < 240 && !disc; i++) {
    const a = c0 + (Math.random() - 0.5) * (i < 120 ? 2.8 : 6.3), r = 4 + Math.random() * 6.5, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, w = water(x, z);
    if (w && FLOATS.every(([u, v]) => Math.hypot(x - u, z - v) > 2) && [...Array(8)].every((_, k) => wet(x + Math.cos(k * 0.785) * 1.1, z + Math.sin(k * 0.785) * 1.1))) { disc = [x, z]; level = w.level; }
  }
  // 앞(던지는 쪽): 원반 쪽에서 조금 비껴 (늘 한가운데를 겨누면 되지 않게)
  const f = disc ? Math.atan2(disc[0] - p.x, disc[1] - p.z) + (Math.random() - 0.5) * 0.6 : c0, dx = Math.sin(f), dz = Math.cos(f);
  // 빗나간 동전이 던진 줄에서 물을 못 찾을 때 떨어질 곳: 앞으로 걸어가며 처음 만나는 물에서 1.5m 더 안쪽
  let land = null;
  for (let d = 2; d <= 20; d += 0.5) {
    const w = water(p.x + dx * d, p.z + dz * d);
    if (w) { land = [p.x + dx * (d + 1.5), p.z + dz * (d + 1.5)]; if (!disc) level = w.level; break; }
  }
  land ||= [p.x + dx * 6, p.z + dz * 6];
  disc ||= land;

  D.begin();
  await D.fade(true, { ms: 350 });
  g.player.heading = Math.atan2(dx, dz);
  const set = new THREE.Group();
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 24), new THREE.MeshBasicMaterial({ color: '#ffd24d', toneMapped: false }));
  const hand = new THREE.Vector3(p.x + dx * 0.45 + dz * 0.3, y0 + 1.5, p.z + dz * 0.45 - dx * 0.3), end = new THREE.Vector3(land[0], level + 0.03, land[1]);
  coin.name = '동전'; coin.position.copy(hand); set.add(coin);
  // 원반: pond.js 물 위 흰 원반과 같은 모양·색
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.16, 20), new THREE.MeshStandardMaterial({ color: '#f2f1ec', roughness: 0.5 }));
  plate.name = '흰 원반'; plate.position.set(disc[0], level + 0.03, disc[1]); set.add(plate);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
  const ringGeo = new THREE.RingGeometry(0.34, 0.5, 48).rotateX(-Math.PI / 2);
  const rings = [0, 0.35, 0.7].map(() => { const r = new THREE.Mesh(ringGeo, ringMat.clone()); r.visible = false; r.renderOrder = 5; set.add(r); return r; }); // renderOrder: 물(투명) 위에 그린다
  const dropGeo = new THREE.SphereGeometry(0.05, 6, 4), dropMat = new THREE.MeshBasicMaterial({ color: '#dff3ff', transparent: true, opacity: 0.9, depthWrite: false });
  const drops = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; m.renderOrder = 5; const a = (i / 8) * Math.PI * 2; m.userData.v = new THREE.Vector3(Math.cos(a) * 0.9, 2.4 + (i % 3) * 0.5, Math.sin(a) * 0.9); set.add(m); return m; });
  // 겨누기 안내: 날아갈 길의 앞쪽(꼭대기 근처까지)만 금색 점으로. 어디 떨어질지는 다 보이지 않는다
  const dotMat = new THREE.MeshBasicMaterial({ color: '#ffd24d', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  const dots = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(dropGeo, dotMat); m.renderOrder = 6; set.add(m); return m; });
  D.setPiece(set);
  // 던질 곳: 앞(화면 위쪽)에서 aim 만큼 돌린 쪽으로 손에서 2 + 12 × power m. 길: 곧게 가며 sin 만큼 솟는다
  const aimAt = (a, pw, out) => { const r = 2 + pw * 12, ux = dx * Math.cos(a) - dz * Math.sin(a), uz = dz * Math.cos(a) + dx * Math.sin(a); return out.set(hand.x + ux * r, level + 0.03, hand.z + uz * r); };
  const arc = (k, e, out) => { out.lerpVectors(hand, e, k); out.y += Math.sin(Math.PI * k) * 2.2; return out; };
  const T = 1.2, cam = g.cam.camera, look = new THREE.Vector3(), mid = new THREE.Vector3();
  const camPos = new THREE.Vector3(p.x - dx * 3 - dz * 0.9, y0 + 3.4, p.z - dz * 3 + dx * 0.9); // 어깨 너머 (원반이 머리에 가리지 않는 높이)
  const lookA = new THREE.Vector3(disc[0], level, disc[1]).lerp(hand, 0.45); // 겨누는 동안: 어깨 너머로 손과 원반 사이를 본다
  D.frame(camPos, new THREE.Vector3(lookA.x, Math.max(level + 0.03, lookA.y - 0.6), lookA.z));
  await D.fade(false, { ms: 450 });
  const pv = new THREE.Vector3();
  const shot = await flick({ lim: 0.6, title: `🪙 동전 던지기 · ${wish.label}`,
    hint: g.input.isTouch ? '화면을 위로 밀었다 놓으면 던져요. 흰 원반에 올려 보세요' : '위로 끌었다 놓기 · ← → 방향 · ↑ ↓ 힘 · Space 던지기',
    onAim: (f) => { aimAt(f.aim, f.power, pv); dots.forEach((m, i) => arc(0.06 + i * 0.07, pv, m.position)); } });
  for (const m of dots) m.visible = false;
  if (!shot) {
    await D.fade(true, { ms: 350 });
    D.end();
    await D.fade(false, { ms: 450 });
    return null;
  }
  aimAt(shot.aim, shot.power, end);
  const hit = [disc, ...FLOATS].find(([x, z]) => Math.hypot(end.x - x, end.z - z) <= 0.6), onDisc = !!hit;
  if (onDisc) end.y = level + 0.125; // 원반 윗면에 눕는다
  else if (!wet(end.x, end.z)) { // 물가·섬에 떨어질 길이면 그 줄에서 가장 가까운 물로 (빠지면 늘 퐁당)
    const ux = end.x - hand.x, uz = end.z - hand.z, r = Math.hypot(ux, uz) || 1;
    let t = null;
    for (let s = r; s > 0.5 && t == null; s -= 0.25) if (wet(hand.x + ux / r * s, hand.z + uz / r * s)) t = s;
    for (let s = r; s < r + 8 && t == null; s += 0.25) if (wet(hand.x + ux / r * s, hand.z + uz / r * s)) t = s;
    if (t == null) end.set(land[0], level + 0.03, land[1]); else end.set(hand.x + ux / r * t, level + 0.03, hand.z + uz / r * t);
  }
  for (const r of rings) r.position.set(onDisc ? hit[0] : end.x, level + 0.03, onDisc ? hit[1] : end.z); // 원반에 올라가면 원반 둘레로 물결
  let splashed; const splash = new Promise((r) => { splashed = r; }); // 화면이 느린 기기에서도 동전이 물에 닿은 뒤에 글이 뜨게 (장면 시간 기준)
  D.shot((dt, t) => {
    const k = Math.min(1, t / T);
    // 어깨 너머에서 동전을 따라 본다
    cam.position.copy(camPos);
    mid.lerpVectors(lookA, end, Math.min(1, k * 1.15)); look.copy(mid); look.y = Math.max(end.y, mid.y - 0.6); cam.lookAt(look);
    if (k < 1) { arc(k, end, coin.position); coin.rotation.x += dt * 20; coin.rotation.z += dt * 7; }
    else if (onDisc) { coin.position.copy(end); coin.rotation.set(0, 0, 0); }
    coin.visible = k < 1 || onDisc;
    const u = t - T;
    if (u > 0.35) splashed();
    rings.forEach((r, i) => { const w = u - i * 0.35; r.visible = w > 0 && w < 1.8; if (r.visible) { r.scale.setScalar(0.4 + w * 2.6); r.material.opacity = 0.85 * (1 - w / 1.8); } });
    drops.forEach((m) => { m.visible = !onDisc && u > 0 && u < 0.9; if (m.visible) { const v = m.userData.v; m.position.set(end.x + v.x * u, end.y + v.y * u - 4.9 * u * u, end.z + v.z * u); } });
  });
  await splash;
  await D.caption(`${wish.icon} ${wish.line}`, { sub: onDisc ? '🎯 소원이 원반에 올라갔다!' : '퐁당! 하늘못의 소원', ms: 2400 });
  await D.fade(true, { ms: 400 });
  D.end();
  await D.fade(false, { ms: 450 });
  return { disc: onDisc };
}
