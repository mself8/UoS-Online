// 하늘못 동전 소원 (사용자 2026-12-09 "하늘못 동전도 좀 화면 전환이나 (동전 던지는 화면 전환) 어떤 소원 빌지 선택하는 것도 추가해줘"):
//   소원을 고르면 → 어깨 너머로 못을 보고 → 동전이 포물선을 그리며 날아가 퐁당 → 물결이 퍼지고 소원 한 줄. 4초쯤
import * as THREE from 'three';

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

// 동전 던지기 장면
export async function runWish(g, wish) {
  const D = g.cine, p = g.player.pos, y0 = p.y;
  // 동전이 떨어질 곳: 하늘못 가운데 쪽으로 걸어가며 처음 만나는 물에서 3m 더 안쪽 (물가 바위에 가리지 않게)
  const A = g.data.areas?.find((a) => a.name === '하늘못');
  const c = A ? A.pts.reduce((o, q) => [o[0] + q[0] / A.pts.length, o[1] + q[1] / A.pts.length], [0, 0]) : [p.x + 8, p.z];
  let dx = c[0] - p.x, dz = c[1] - p.z;
  const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  let land = null, level = y0 - 0.6;
  for (let d = 2; d <= Math.min(20, L); d += 0.5) {
    const w = g.world.isBlocked(p.x + dx * d, p.z + dz * d, 0);
    if (w?.water) { const k = Math.min(d + 3, L - 1); land = [p.x + dx * k, p.z + dz * k]; level = w.level; break; }
  }
  land ||= [p.x + dx * 6, p.z + dz * 6];

  D.begin();
  await D.fade(true, { ms: 350 });
  g.player.heading = Math.atan2(dx, dz);
  const set = new THREE.Group();
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 24), new THREE.MeshBasicMaterial({ color: '#ffd24d', toneMapped: false }));
  const hand = new THREE.Vector3(p.x + dx * 0.45 + dz * 0.3, y0 + 1.5, p.z + dz * 0.45 - dx * 0.3), end = new THREE.Vector3(land[0], level + 0.03, land[1]);
  coin.position.copy(hand); set.add(coin);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
  const ringGeo = new THREE.RingGeometry(0.34, 0.5, 48).rotateX(-Math.PI / 2);
  const rings = [0, 0.35, 0.7].map(() => { const r = new THREE.Mesh(ringGeo, ringMat.clone()); r.position.copy(end); r.visible = false; r.renderOrder = 5; set.add(r); return r; }); // renderOrder: 물(투명) 위에 그린다
  const dropGeo = new THREE.SphereGeometry(0.05, 6, 4), dropMat = new THREE.MeshBasicMaterial({ color: '#dff3ff', transparent: true, opacity: 0.9, depthWrite: false });
  const drops = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; m.renderOrder = 5; const a = (i / 8) * Math.PI * 2; m.userData.v = new THREE.Vector3(Math.cos(a) * 0.9, 2.4 + (i % 3) * 0.5, Math.sin(a) * 0.9); set.add(m); return m; });
  D.setPiece(set);
  const T = 1.2, cam = g.cam.camera, look = new THREE.Vector3(), mid = new THREE.Vector3();
  let splashed; const splash = new Promise((r) => { splashed = r; }); // 화면이 느린 기기에서도 동전이 물에 닿은 뒤에 글이 뜨게 (장면 시간 기준)
  D.shot((dt, t) => {
    const k = Math.min(1, t / T);
    // 어깨 너머에서 동전을 따라 본다
    cam.position.set(p.x - dx * 3 - dz * 0.9, y0 + 2.7, p.z - dz * 3 + dx * 0.9);
    mid.lerpVectors(hand, end, Math.min(1, k * 1.15)); look.copy(mid); look.y = Math.max(end.y, mid.y - 0.6); cam.lookAt(look);
    if (k < 1) { coin.position.lerpVectors(hand, end, k); coin.position.y += Math.sin(Math.PI * k) * 2.2; coin.rotation.x += dt * 20; coin.rotation.z += dt * 7; }
    coin.visible = k < 1;
    const u = t - T;
    if (u > 0.35) splashed();
    rings.forEach((r, i) => { const w = u - i * 0.35; r.visible = w > 0 && w < 1.8; if (r.visible) { r.scale.setScalar(0.4 + w * 2.6); r.material.opacity = 0.85 * (1 - w / 1.8); } });
    drops.forEach((m) => { m.visible = u > 0 && u < 0.9; if (m.visible) { const v = m.userData.v; m.position.set(end.x + v.x * u, end.y + v.y * u - 4.9 * u * u, end.z + v.z * u); } });
  });
  await D.fade(false, { ms: 450 });
  await splash;
  await D.caption(`${wish.icon} ${wish.line}`, { sub: '퐁당! 하늘못의 소원', ms: 2400 });
  await D.fade(true, { ms: 400 });
  D.end();
  await D.fade(false, { ms: 450 });
}
