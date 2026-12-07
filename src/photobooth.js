// 아워에라 시대네컷 (아이디어: "아워에라에서 동기들이랑 인생 네컷 찍기", 구현계획 '아워에라 인생네컷').
// 정문 앞 셀프 사진관 (전농로36나길 4, 24시간 · 네이버 플레이스 2097376037). 학교 블로그(2025-09-30)가 부르는 프레임 이름이 "시대네컷".
// 부스 세트 → 컷마다 포즈 고르기 → 3·2·1 → 찰칵 ×4 → 네 컷 세로 띠 → 앨범.
// 같이 찍는 동기는 인생네컷 명단 12명 가운데 친한 순으로 셋. 값(한 번 4,000원)은 찾지 못해 어림잡은 게임 값이다.
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { Boxes, canvasTex } from './set_hall.js';
import { capture, albumAdd, showPolaroid, dateLabel } from './photo.js';
import { CAST } from './story_freshman.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// 받침 있으면 '과', 없으면 '와' (정인과, 명석과, 다경과 / 지우와, 준호와)
const wa = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '과' : '와'; };
export const BOOTH = { price: 4000 };
// 아이디어 문서의 명단 순서 (채명석, 안준호, 정인, 윤다경, 박세연, 유준상, 윤여준, 이태훈, 류지우, 김준호, 서정범, 장서현)
const ROSTER = ['harin', 'junseo', 'jungin', 'dakyung', 'seyeon', 'junsang', 'yeojun', 'taehun', 'jiwoo', 'kjunho', 'jeongbeom', 'seohyun'];
const POSES = [
  { label: '✌️ 브이', arms: [[0, 0], [-2.6, 0.3]] },
  { label: '🙌 만세', arms: [[-2.9, -0.25], [-2.9, 0.25]] },
  { label: '🫶 머리 위 하트', arms: [[-3.0, 0.5], [-3.0, -0.5]] },
  { label: '😲 깜짝 놀라기', arms: [[-1.6, -0.7], [-1.6, 0.7]] },
  { label: '🌊 파도타기', each: [-0.7, -1.5, -2.3, -3.0].map((a) => [[a, -0.15], [a, 0.15]]) }, // 왼쪽부터 팔이 점점 높게
  { label: '🫡 경례', arms: [[0, 0], [-2.3, -0.55]] },
  { label: '🙆 앞으로 나란히', arms: [[-1.5, 0], [-1.5, 0]] },
];

function buildBooth(looks) {
  const grp = new THREE.Group();
  grp.name = '시대네컷 부스 (세트)';
  const B = Boxes(), W = 1.6, H = 2.5;
  B.box(W * 2, 0.1, 3.2, 0, -0.05, 0, '#d9d4cc');
  B.box(0.1, H, 3.2, -W, H / 2, 0, '#f3eee8'); B.box(0.1, H, 3.2, W, H / 2, 0, '#f3eee8');
  B.box(W * 2, 0.1, 3.2, 0, H + 0.05, 0, '#fbf8f4');
  grp.add(B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
  // 뒤 배경막 (밝은 단색 + 은은한 무늬, 빛을 받지 않고 그대로 밝게)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H), new THREE.MeshBasicMaterial({ map: canvasTex(512, 400, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9f1ff'); gr.addColorStop(1, '#d4e2fb'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc((i * 97) % w, (i * 53) % h, 6 + (i % 4) * 3, 0, Math.PI * 2); x.fill(); }
  }), toneMapped: false }));
  back.position.set(0, H / 2, -1.2); grp.add(back);
  // 넷이 나란히 (카메라 쪽 +z 를 본다)
  const people = looks.map((look, i) => {
    const ch = makeCharacter({ ...look, bag: null, shadows: false });
    ch.root.position.set(-0.78 + i * 0.52, 0, -0.45 + (i % 2) * 0.08);
    ch.root.rotation.y = (i - 1.5) * -0.08;
    grp.add(ch.root);
    return ch;
  });
  return { group: grp, people };
}
function pose(people, k) {
  people.forEach((ch, i) => {
    const [[lx, lz], [rx, rz]] = POSES[k].each ? POSES[k].each[i] : POSES[k].arms;
    const flip = k === 0 && i % 2 ? -1 : 1; // 브이는 둘씩 다른 손
    ch.armL.rotation.set(flip > 0 ? lx : rx, 0, flip > 0 ? lz : -rz);
    ch.armR.rotation.set(flip > 0 ? rx : lx, 0, flip > 0 ? rz : -lz);
  });
}
// 네 컷 세로 띠 (사진 4:3 을 위아래로)
function strip(shots, title, date) {
  const fw = 400, fh = 300, m = 22, head = 70, foot = 90, c = document.createElement('canvas');
  c.width = fw + m * 2; c.height = head + shots.length * (fh + m) + foot;
  const x = c.getContext('2d');
  x.fillStyle = '#0b2a5b'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 34px "Pretendard", "Apple SD Gothic Neo", sans-serif'; x.fillText('시대네컷', c.width / 2, head / 2 + 4);
  shots.forEach((s, i) => x.drawImage(s, m, head + i * (fh + m), fw, fh));
  const y = head + shots.length * (fh + m);
  x.font = '600 22px "Pretendard", "Apple SD Gothic Neo", sans-serif'; x.fillText(title, c.width / 2, y + foot * 0.32);
  x.fillStyle = '#9fb6dc'; x.font = '500 18px "Pretendard", "Apple SD Gothic Neo", sans-serif'; x.fillText(date, c.width / 2, y + foot * 0.66);
  return c;
}

export async function runBooth(g) {
  const s = g.s, D = g.cine, st = g.story, P = g.placeById.ourera;
  if (runBooth.on) return;
  runBooth.on = true;
  const B = s.bonds || {};
  const who = ROSTER.map((id, i) => ({ id, n: (B[id] || 0) * 100 - i })).sort((a, b) => b.n - a.n).slice(0, 3).map((o) => o.id);
  const names = who.map((o) => CAST[o].name.slice(-2)).join('·');
  g.player.setRiding(false);
  D.begin({ hour: 12.5 });
  await D.fade(true);
  const [px, pz] = P.spot, O = V(px, g.world.groundAt(px, pz) + 400, pz);
  const R = buildBooth([CAST[who[0]].look, s.look, CAST[who[1]].look, CAST[who[2]].look]);
  R.group.position.copy(O);
  D.setPiece(R.group, { hideWorld: true });
  // 부스 카메라: 조금 떨어져 화각을 좁혀 머리 위·든 손까지 들어오게 (end 가 화각을 되돌린다)
  D.firstPerson(O.clone().add(V(0, 1.42, 2.6)), { yaw: Math.PI, pitch: -0.02, look: false });
  D.zoom(42, 1);
  await D.fade(false, { ms: 700 });
  await D.caption('아워에라 · 시대네컷', { sub: `${g.timeText()} · ${names}${wa(names)} 네 컷`, ms: 2000 });
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  await say([{ who: who[0], text: '자, 네 컷! 컷마다 포즈 맞추자!' }]);
  let cd = $('pb-count');
  if (!cd) { $('story').insertAdjacentHTML('beforeend', '<div id="pb-count" class="hidden"></div>'); cd = $('pb-count'); }
  const shots = [], used = [];
  for (let k = 0; k < 4; k++) {
    $('st-sub').classList.remove('hidden');
    $('st-name').textContent = `${k + 1} / 4`; $('st-text').textContent = '포즈를 고르세요';
    // 컷마다 다른 포즈 (사용자 2026-12-07 "네컷마다 포즈 다르게 해줘"): 앞 컷에서 고른 포즈는 빼고 고른다
    const o = await st.ask(POSES.map((p, i) => ({ label: p.label, i })).filter((p) => !used.includes(p.i)));
    used.push(o.i);
    $('st-sub').classList.add('hidden');
    pose(R.people, o.i);
    cd.classList.remove('hidden');
    for (const n of [3, 2, 1]) { cd.textContent = n; cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop'); await wait(650); }
    cd.classList.add('hidden');
    shots.push(capture(g));
    await D.flash();
    await wait(250);
  }
  const title = `${names}${wa(names)} 시대네컷`, date = dateLabel(g.day), sheet = strip(shots, title, date);
  const blob = await new Promise((ok) => sheet.toBlob(ok, 'image/jpeg', 0.9));
  try { await albumAdd({ sid: s.sid, day: g.day, text: title, date, blob }); } catch { g.toast('사진을 앨범에 저장하지 못했어요 (브라우저 저장 공간)'); }
  await showPolaroid(sheet);
  await say([{ who: who[1], text: '잘 나왔다! 단톡방에 올려야지 ㅋㅋ' }]);
  s.money -= BOOTH.price;
  st.bond(Object.fromEntries(who.map((o) => [o, 1])));
  g.gainXP(20);
  g.chat?.post?.(who[1], '📸 오늘 시대네컷 ㅋㅋㅋ 다들 앨범에 저장해!');
  await D.fade(true, { ms: 500 });
  g.player.place(px, pz, g.player.heading);
  D.end();
  g.advance(20);
  await D.fade(false, { ms: 600 });
  g.toast('📸 네 컷 사진을 앨범에 넣었어요. 가방(Tab) → 앨범', 'good');
  runBooth.on = false;
  g.refreshHUD(); g.save();
}
