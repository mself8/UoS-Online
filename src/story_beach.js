// 을왕리 (docs/구현계획.md B '을왕리', 5단계 여름방학): 동기들과 1박 2일 바다. 방학 고르기(story_end.js)에서 연다
//   모래사장·바다·노을 → 바이킹 (탄 사람 1인칭으로 크게 흔들림, 비명 자막) → 노을 단체 사진 → 밤 조개구이
// 세트: 바다는 서쪽(-x)이라 해가 바다로 진다 (을왕리 해수욕장은 서해를 본다). 백사장 폭·바이킹 크기는 어림
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { randomLook } from './figure.js';
import { takePhoto } from './photo.js';
import { person, faceTo, ridges } from './story_mt.js';
import { wait } from './cine.js';
import { wa } from './story_cc.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
export const BEACH = { fee: 50000 };
const PIV = V(30, 11.5, -26); // 바이킹 축 (배 끝이 크게 흔들려도 땅에 안 닿는 높이)

function signTex(text, bg, fg) {
  return canvasTex(512, 128, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `800 60px ${FONT}`; x.textAlign = 'center'; x.fillText(text, w / 2, 86); });
}
function buildBeach(look, mates) {
  const grp = new THREE.Group(); grp.name = '을왕리 해수욕장 (세트)';
  const B = Boxes();
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  // 모래사장 (바다 쪽으로 낮아진다), 뒤 도로·가게 줄
  add(new THREE.PlaneGeometry(40, 160).rotateX(-Math.PI / 2).rotateZ(0.012), lam({ color: '#e3cfa4' }), 16, -0.15, 0);
  B.box(60, 0.1, 160, 66, 0.05, 0, '#5d5f63'); B.box(4, 0.4, 160, 37, 0.2, 0, '#bdb6a6'); // 길, 방파 턱
  const shops = [['조개구이', '#b8322b', '#fff'], ['횟집', '#1f4f8a', '#fff'], ['편의점', '#1f6f3a', '#fff'], ['조개구이', '#d35c1d', '#fff'], ['펜션', '#4f3a7a', '#ffe9a8'], ['칼국수', '#8a5a1f', '#fff']];
  shops.forEach(([t, bg, fg], i) => {
    const z = -50 + i * 18, h = 7 + (i % 3) * 3;
    B.box(9, h, 14, 46, h / 2, z, ['#d9d2c4', '#c7cbd0', '#e2d6c0'][i % 3]);
    B.box(0.1, 2.6, 12, 41.45, 1.3, z, '#2a2d33');
    const s = add(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: signTex(t, bg, fg), toneMapped: false }), 41.4, h - 1.4, z); s.rotation.y = -Math.PI / 2;
  });
  // 바이킹 받침 (A자 기둥 둘)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 13, 0.4), lam({ color: '#c33b2b' })); leg.position.set(PIV.x + sx * 2.6, 5.75, PIV.z + sz * 3.2); leg.rotation.x = -sz * 0.51; grp.add(leg); } // A자: 꼭대기에서 만난다
  B.box(5.6, 0.5, 0.5, PIV.x, PIV.y, PIV.z, '#c33b2b');
  B.box(12, 0.3, 16, PIV.x, 0.15, PIV.z, '#8d8f93'); B.box(7, 2.2, 3, PIV.x + 4.2, 1.1, PIV.z, '#b9b4aa'); // 바닥, 타는 곳
  grp.add(B.mesh(lam({ vertexColors: true })));
  // 바다: 넓은 판 + 밀려오는 흰 파도 줄
  add(new THREE.PlaneGeometry(1400, 1600).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#3f6f8c', shininess: 80, specular: '#c9dbe6' }), -704, -0.45, 0);
  const foam = [];
  for (let i = 0; i < 3; i++) foam.push(add(new THREE.PlaneGeometry(1.2, 160).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f4f8fa', transparent: true, opacity: 0.6, depthWrite: false }), -2 - i * 5, -0.4, 0));
  // 양쪽 곶 (낮은 산), 먼 섬
  ridges(grp, { cx: 10, cz: 0, r0: 90, r1: 160, h0: 18, h1: 45, from: -Math.PI * 0.85, to: -Math.PI * 0.35, color: '#3e5a3a', n: 10 });
  ridges(grp, { cx: 10, cz: 0, r0: 90, r1: 160, h0: 18, h1: 45, from: Math.PI * 0.35, to: Math.PI * 0.85, color: '#3e5a3a', n: 10 });
  ridges(grp, { cx: 0, cz: 0, r0: 700, r1: 760, h0: 8, h1: 22, from: Math.PI * 0.9, to: Math.PI * 1.1, color: '#5d6f7a', n: 6 });
  // 바이킹 배 (축에 매달린 무리): 긴 축 z, 좌석 줄은 x
  const ship = new THREE.Group(); ship.position.copy(PIV); grp.add(ship);
  const SB = Boxes();
  for (const s of [-1, 1]) SB.box(0.2, 0.25, 0.25, s * 0.4, -1.2, 0, '#888'); // 매단 팔 (아래에서 다시)
  SB.box(0.3, 7.6, 0.3, -2.3, -3.9, 0, '#9a9da2'); SB.box(0.3, 7.6, 0.3, 2.3, -3.9, 0, '#9a9da2');
  SB.box(4.4, 1.4, 13, 0, -8.2, 0, '#6b3b22'); SB.box(4.6, 0.3, 13.4, 0, -7.45, 0, '#e8c35a');
  SB.box(3.2, 2.6, 0.4, 0, -6.6, -6.9, '#6b3b22'); SB.box(3.2, 2.6, 0.4, 0, -6.6, 6.9, '#6b3b22'); // 뱃머리·고물
  for (let r = -5; r <= 5; r += 1.6) SB.box(4, 0.5, 0.6, 0, -7.5, r, '#2c4f8a'); // 좌석 줄
  ship.add(SB.mesh(lam({ vertexColors: true })));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: signTex('VIKING', '#c33b2b', '#fff'), toneMapped: false, side: THREE.DoubleSide }));
  flag.position.set(0, -5.2, -7.2); ship.add(flag);
  // 배 위 사람 (다른 손님들)
  let r0 = 5; const rr = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  for (let r = -5; r <= 3.4; r += 1.6) for (const x of [-1.2, 1.2]) { if (rr() < 0.3) continue; const ch = person({ ...randomLook(rr), bag: null }, { x, y: -7.25 + SIT_DROP, z: r + 0.3, bag: null }); sit(ch); faceTo(ch, x, 0); ship.add(ch.root); } // 손님은 배 가운데를 본다
  // 백사장 사람들, 파라솔
  for (let i = 0; i < 26; i++) { const x = 6 + rr() * 26, z = -70 + rr() * 140; if (Math.abs(z + 26) < 10 && x > 22) continue; const ch = person({ ...randomLook(rr), bag: null }, { x, z, bag: null }); ch.root.rotation.y = rr() * 6.28; grp.add(ch.root); }
  for (let i = 0; i < 7; i++) { const x = 14 + (i % 3) * 6, z = -60 + i * 17; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), lam({ color: '#ddd' })); pole.position.set(x, 1.2, z); grp.add(pole); const top = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 8), lam({ color: ['#e85d4f', '#3f8fd0', '#f2c14e'][i % 3] })); top.position.set(x, 2.5, z); grp.add(top); }
  // 나와 동기들 (모래사장 가운데, 바다를 본다)
  const me = person({ ...look, bag: null }, { x: 12, z: 2, bag: null });
  const fr = mates.map((id, i) => person({ ...CAST[id].look, bag: null }, { x: 12.5 + (i % 2) * 0.6, z: 0.8 - i * 1.1 + (i > 1 ? 4.2 : 0), bag: null }));
  for (const ch of [me, ...fr]) { faceTo(ch, -20, 0); grp.add(ch.root); }
  // 밤 조개구이 자리 (가게 앞 천막): 둥근 불판, 조개
  const bbq = new THREE.Group(); bbq.position.set(38, 0, 20); bbq.visible = false; grp.add(bbq);
  const TB = Boxes();
  TB.box(2.2, 0.06, 1.3, 0, 0.72, 0, '#d9d4cb'); TB.box(0.08, 0.7, 0.08, 0, 0.36, 0, '#888');
  TB.box(6, 0.08, 5, 0, 2.6, 0, '#e9e4d8');
  bbq.add(TB.mesh(lam({ vertexColors: true })));
  const grill = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.1, 20), lam({ color: '#2a2a2a' })); grill.position.set(0, 0.8, 0); bbq.add(grill);
  const coal = new THREE.PointLight('#ff9a4a', 1.8, 4); coal.position.set(0, 1.0, 0); bbq.add(coal);
  const shellM = lam({ color: '#e9dccb' });
  for (let i = 0; i < 9; i++) { const a = i * 0.7, rr2 = 0.1 + (i % 3) * 0.1, sh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), shellM); sh.scale.set(1.3, 0.5, 1); sh.position.set(Math.cos(a) * rr2, 0.86, Math.sin(a) * rr2); bbq.add(sh); }
  const seat = [[-0.5, 0.95, Math.PI], [0.5, 0.95, Math.PI], [-0.5, -0.95, 0], [0.5, -0.95, 0]];
  const nightPeople = [look, ...mates.map((id) => CAST[id].look)].slice(0, 4).map((look2, i) => { const ch = person({ ...look2, bag: null }, { x: seat[i][0], y: SIT_DROP, z: seat[i][1], bag: null }); ch.root.rotation.y = seat[i][2]; sit(ch); bbq.add(ch.root); return ch; });
  const lamp = new THREE.PointLight('#ffe2b0', 2.2, 12); lamp.position.set(0, 2.4, 0); bbq.add(lamp);
  return { group: grp, ship, foam, me, fr, bbq, nightPeople };
}

export async function runBeach(g) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.bond) st.bond(o.bond); if (o.lines) await say(o.lines); return o; };
  const B0 = s.bonds || {}, mates = ['harin', 'jungin', 'dakyung', 'seyeon', 'seohyun'].filter((id) => CAST[id]).sort((a, b) => (B0[b] || 0) - (B0[a] || 0)).slice(0, 3);
  const [A, Bm, C] = mates;
  s.money -= BEACH.fee;
  g.player.setRiding(false);
  D.begin({ hour: 16.6, fog: [200, 1500] });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildBeach(s.look, mates); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true, keepSky: true });
  g.player.obj.visible = false;
  let tt = 0, swing = 0, amp = 0;
  D.tick = (dt) => {
    tt += dt;
    R.foam.forEach((f, i) => { const k = ((tt * 0.12 + i / 3) % 1); f.position.x = -16 + k * 15; f.material.opacity = 0.65 * Math.sin(k * Math.PI); });
    swing = amp * Math.sin(tt * 1.15); R.ship.rotation.x = swing;
  };
  D.frame((t) => W(V(30 - t * 0.5, 6.5, 16 - t * 0.2)), W(V(-40, 0.5, -4))); // 모래사장 뒤에서 바다(서쪽)를 본다
  await D.fade(false, { ms: 1200 });
  await D.caption('을왕리 해수욕장', { sub: `인천 중구 · ${s.name}${wa(s.name)} 동기들의 1박 2일`, ms: 2600 });
  D.frame((t) => W(V(17.5 - t * 0.08, 2.1, 7.5)), W(V(0, 0.6, -2))); // 동기들 비스듬히 뒤에서 바다 쪽
  await say([{ who: A, text: '바다다!!! 진짜 왔다 ㅋㅋㅋ' }, { who: Bm, text: '저기 바이킹 보여? 이따 무조건 타자.' }]);
  await choose([
    { label: '(바다로 뛰어든다)', bond: { [A]: 1 }, lines: [{ who: A, text: '으악 차가워!! 같이 가!!' }] },
    { label: '(모래에 우리 과 이름을 쓴다)', bond: { [C]: 1 }, lines: [{ who: C, text: '오 사진 찍어야겠다. 파도 오기 전에!' }] },
  ]);
  // 바이킹: 자리 고르기 → 1인칭으로 크게 흔들린다
  await D.caption('바이킹', { sub: '해변 놀이터', ms: 1600 });
  D.frame(W(V(PIV.x - 18, 4, PIV.z + 12)), W(V(PIV.x, 5, PIV.z)));
  const end = (await choose([{ label: '맨 끝자리 (제일 무서움)', end: true, bond: Object.fromEntries(mates.map((id) => [id, 1])) }, { label: '가운데쯤 앉을래' }])).end;
  const seatZ = end ? 5.6 : 1.4, cam = g.cam.camera, eye = V(0, 0, 0), look = V(0, 0, 0), e0 = V(0, -6.4, seatZ), l0 = V(0, -6.9, seatZ - 9);
  D.shot(() => {
    eye.copy(e0).applyAxisAngle(V(1, 0, 0), swing).add(PIV).add(base);
    look.copy(l0).applyAxisAngle(V(1, 0, 0), swing * 0.6).add(PIV).add(base);
    cam.position.copy(eye); cam.lookAt(look);
  });
  const top = end ? 1.2 : 0.85;
  await D.tween(5000, (k) => { amp = top * k; });
  D.shake(0.15);
  await D.caption('꺄아아아악!!!', { sub: end ? '맨 끝자리는 하늘로 던져지는 느낌' : '배가 하늘을 찌른다', ms: 2600 });
  await wait(3000);
  await D.caption('(살려줘어어어)', { sub: `${CAST[A].name.slice(-2)}: 손 놓지 마!!!`, ms: 2200 });
  D.shake(0);
  await D.tween(4500, (k) => { amp = top * (1 - k); });
  amp = 0;
  D.frame(W(V(PIV.x - 9, 1.7, PIV.z + 6)), W(V(PIV.x, 1.4, PIV.z)));
  await say([{ who: Bm, text: '다리 풀렸어… 근데 한 번 더 탈래? ㅋㅋㅋ' }, { who: C, text: '절대 안 돼. 해 지기 전에 사진 찍자!' }]);
  // 노을 단체 사진
  D.timeLapse(17.2, 19.25, 5000);
  D.frame((t) => W(V(-3 - t * 0.1, 1.3, 2.5)), W(V(14, 1.4, 1.2)));
  for (const ch of [R.me, ...R.fr]) { faceTo(ch, -10, 1.2); ch.armR.rotation.x = -2.7; }
  R.me.root.position.set(12, 0, 1.2); R.fr.forEach((ch, i) => ch.root.position.set(12, 0, [0.4, 2.0, -0.4][i] ?? 2.6));
  await wait(5200);
  D.frame(W(V(5.5, 1.5, 1.2)), W(V(12, 1.4, 1.2)));
  await wait(600);
  await takePhoto(g, '🌅 을왕리 노을');
  // 밤 조개구이
  await D.fade(true, { ms: 900 });
  D.timeLapse(20.6, 20.6, 10);
  R.bbq.visible = true; for (const ch of [R.me, ...R.fr]) ch.root.visible = false;
  const bb = R.bbq.position;
  D.frame((t) => W(V(bb.x + Math.sin(0.6 + t * 0.08) * 2.6, 1.9, bb.z + Math.cos(0.6 + t * 0.08) * 2.2)), W(V(bb.x, 0.9, bb.z)));
  await D.fade(false, { ms: 900 });
  await D.caption('밤 · 조개구이', { sub: '가리비, 키조개, 그리고 치즈', ms: 2000 });
  await say([{ who: A, text: '조개 입 벌어지면 바로 뒤집어! 치즈 올린다~' }, { who: C, text: `1학기 진짜 빨리 갔다. ${s.name} 없었으면 팀플 어쩔 뻔했냐 ㅋㅋ` }]);
  await choose([
    { label: '2학기에도 이렇게 놀러 다니자', bond: Object.fromEntries(mates.map((id) => [id, 1])), lines: [{ who: Bm, text: '콜! 겨울엔 스키장 가자 ⛷️' }] },
    { label: '(조개를 조용히 하나 더 가져간다)', lines: [{ who: A, text: '야 그거 내 거였어 ㅋㅋㅋㅋ' }] },
  ]);
  await D.fade(true, { ms: 1000 });
  await D.caption('다음 날', { sub: '그을린 얼굴로 집에 돌아왔다', ms: 1800 });
  D.end();
  await D.fade(false, { ms: 700 });
  g.gainXP(g.boost ? g.boost(50) : 50);
  g.toast('🌊 을왕리 1박 2일! 앨범에 노을 사진이 생겼어요', 'gold');
}
