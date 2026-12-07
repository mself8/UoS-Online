// 편의점 알바 (docs/구현계획.md E '편의점 알바(GS25 휘경럭키점)', 5단계): 계산대 세트에서 바코드 찍기, 거스름돈, 진열·유통기한 미니게임
//   가게: 카카오맵 'GS25 휘경럭키점' 서울 동대문구 전농로38길 89 (2026-12-07 확인). 게임 지도엔 OSM 의 이름 없는 GS25 중 전농로38길 위 한 곳에 둔다
//   시급 10,320원 (2026년 최저임금). 한 번에 4시간. 처음 한 번은 장면으로, 그다음부턴 바로 끝난다. 방학 알바(story_end.js)는 주 2일 × 6주로 셈한다
//   물건 값은 어림 (게임 값). 가게 이름은 글자로만 쓰고 상표 그림은 그리지 않는다
import * as THREE from 'three';
import { Boxes, canvasTex } from './set_hall.js';
import { randomLook } from './figure.js';
import { person, faceTo } from './story_mt.js';
import { gauge } from './meetup.js';
import { dateOfDay } from './season.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
export const CONV = { wage: 10320, hours: 4, cost: 30, vacShifts: 12 };
export const convPay = () => CONV.wage * CONV.hours;
const ITEMS = [['삼각김밥', 1400, '#f2f2f0'], ['바나나우유', 1700, '#f2d24e'], ['컵라면', 1300, '#d2452f'], ['생수', 900, '#9fd3ef'], ['과자', 1800, '#e88a3a']];

// 세트: 계산대 안쪽이 원점, 손님은 +z 쪽에서 온다
function buildStore() {
  const grp = new THREE.Group(); grp.name = 'GS25 휘경럭키점 (세트)';
  const B = Boxes();
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(14, 0.1, 12, 0, -0.05, 2, '#e6e6e2');
  B.box(14, 3, 0.1, 0, 1.5, -2.2, '#eef0f2'); B.box(0.1, 3, 12, -7, 1.5, 2, '#eef0f2'); B.box(0.1, 3, 12, 7, 1.5, 2, '#eef0f2');
  B.box(3.4, 1.0, 0.7, 0, 0.5, 0.9, '#d8dce2'); B.box(3.4, 0.05, 0.8, 0, 1.02, 0.9, '#bfc4cb'); // 계산대
  B.box(0.5, 0.35, 0.35, -0.9, 1.2, 0.75, '#2a2d33'); B.box(0.45, 0.3, 0.02, -0.9, 1.38, 0.57, '#5a8fc0'); // 포스기
  B.box(0.3, 0.06, 0.3, 0.3, 1.06, 0.9, '#222'); // 스캐너 자리
  B.box(2.2, 1.2, 0.4, 2.8, 1.6, -1.95, '#c9cdd3'); // 뒤 담배 진열장 (빈 칸)
  // 가운데 진열대 셋, 벽 냉장고
  for (let i = 0; i < 3; i++) { const x = -4 + i * 4; B.box(2.6, 1.5, 0.9, x, 0.75, 5.2, '#cfd3d8'); for (let k = 0; k < 3; k++) for (let j = 0; j < 6; j++) B.box(0.32, 0.3, 0.32, x - 1.05 + j * 0.42, 0.35 + k * 0.42, 4.72, ['#d2452f', '#f2c14e', '#3f8fd0', '#4f9a4a', '#e88a3a', '#a05aa0'][(i + j + k) % 6]); }
  for (let i = 0; i < 5; i++) { B.box(1.3, 2.4, 0.7, -6.3 + 0.0, 1.2, 0.4 + i * 1.4, '#9aa3ab'); }
  grp.add(B.mesh(lam({ vertexColors: true })));
  // 천장은 조명이 비치는 밝은 판 (빛을 받는 재질이면 아래를 향해 까맣게 보인다)
  add(new THREE.PlaneGeometry(14, 12).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d9dcdf' }), 0, 3.0, 2);
  // 앞쪽(+z) 유리벽과 문: 바깥 길이 밝게 보인다
  const street = canvasTex(1024, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#cfe3f2'); gr.addColorStop(0.55, '#eef3f6'); gr.addColorStop(0.56, '#8d9296'); gr.addColorStop(1, '#6f7377'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#b9b2a6'; for (let i = 0; i < 6; i++) x.fillRect(i * 180 + 20, 40 - (i % 2) * 20, 140, 100); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 8; i++) x.fillRect(i * 130, 0, 6, h); });
  add(new THREE.PlaneGeometry(14, 3), new THREE.MeshBasicMaterial({ map: street, toneMapped: false }), 0, 1.5, 8.0).rotation.y = Math.PI;
  const frameM = lam({ color: '#5d6168' });
  for (let x = -7; x <= 7; x += 2.33) add(new THREE.BoxGeometry(0.1, 3, 0.1), frameM, x, 1.5, 7.95);
  add(new THREE.BoxGeometry(14, 0.12, 0.12), frameM, 0, 2.3, 7.95);
  const fridgeM = new THREE.MeshBasicMaterial({ color: '#eaf6ff', toneMapped: false });
  for (let i = 0; i < 5; i++) add(new THREE.PlaneGeometry(0.66, 2.1), fridgeM, -5.94, 1.25, 0.4 + i * 1.4).rotation.y = Math.PI / 2;
  const signM = new THREE.MeshBasicMaterial({ map: canvasTex(1024, 160, (x, w, h) => { x.fillStyle = '#f7f7f5'; x.fillRect(0, 0, w, h); x.fillStyle = '#2d6fb8'; x.font = `900 88px ${FONT}`; x.textAlign = 'center'; x.fillText('GS25 휘경럭키점', w / 2, 112); }), toneMapped: false });
  add(new THREE.PlaneGeometry(4.4, 0.7), signM, 0, 2.5, -2.14);
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(2.4, 0.04, 0.2), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), -4.5 + i * 3, 2.96, 3);
  // 물건 (계산대 위로 미끄러진다), 손님
  const item = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.16), lam({ color: '#fff' })); item.position.set(1.4, 1.12, 0.95); grp.add(item);
  let r0 = 41; const rr = () => { r0 = (r0 * 16807) % 2147483647; return r0 / 2147483647; };
  const cust = person({ ...randomLook(rr), bag: null }, { x: 0.2, z: 2.2, bag: null }); faceTo(cust, 0.2, 0); grp.add(cust.root);
  return { group: grp, item, cust, rr };
}

export async function runConvJob(g, { vacation = false } = {}) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.lines) await say(o.lines); return o; };
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
  const boss = '점장님', CUST = '손님';
  g.player.setRiding(false);
  D.begin({ hour: 12.5 });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildStore(); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  const fp = D.firstPerson(W(V(0, 1.62, -0.25)), { yaw: 0, pitch: -0.25, look: true, yawR: 1.2, pitchR: [-0.9, 0.4] });
  await D.fade(false, { ms: 900 });
  await D.caption('GS25 휘경럭키점', { sub: `${vacation ? '방학 알바' : '아르바이트'} · 시급 ${won(CONV.wage)} · ${CONV.hours}시간`, ms: 2400 });
  await say([{ who: boss, text: '바코드는 스캐너 위에서 "삑" 소리 날 때까지. 거스름돈은 꼭 두 번 세고!' }]);
  // 1. 바코드 찍기 셋
  const basket = [...ITEMS].sort(() => R.rr() - 0.5).slice(0, 3);
  let beep = 0, total = 0;
  for (const [i, [name, price, color]] of basket.entries()) {
    R.item.material.color.set(color);
    const a = V(1.4, 1.12, 0.95), b = V(-1.2, 1.12, 0.95);
    const p = await gauge({ title: `바코드 ${i + 1}/3 · ${name}`, hint: g.input.isTouch ? '물건이 스캐너 위에 올 때 화면을 누르세요' : '스캐너 위에서 Space · Enter · E', ms: 1400, zone: [0.38, 0.56], left: '아직', mid: '삑!', right: '지나침',
      onMove: (v) => R.item.position.lerpVectors(a, b, v) });
    const ok = p >= 0.38 && p <= 0.56;
    if (ok) { beep++; total += price; g.toast(`🔊 삑! ${name} ${won(price)}`, 'good'); } else { total += price; g.toast(`😅 다시 찍었어요 · ${name}`); }
    R.item.position.copy(b); await wait(350);
  }
  // 2. 거스름돈: 만 원을 받았다
  const change = 10000 - total;
  const wrong = [change + 1000, change - 500 > 0 ? change - 500 : change + 500];
  await say([{ who: CUST, text: `여기 만 원이요.` }, { who: 'me', text: `(${won(total)}이니까 거스름돈은…)` }]);
  const ch = await choose([change, ...wrong].sort(() => R.rr() - 0.5).map((v) => ({ label: won(v), ok: v === change })));
  await say([ch.ok ? { who: CUST, text: '감사합니다~ 수고하세요!' } : { who: boss, text: `잠깐! ${won(change)}이야. 손님께 다시 드려. 괜찮아, 처음엔 다 그래.` }]);
  R.cust.root.visible = false;
  // 3. 진열: 유통기한 지난 삼각김밥 빼기 (오늘 날짜 기준)
  const d = dateOfDay(g.day), md = (k) => { const o = dateOfDay(g.day + k); return `${o.month}/${o.date}`; };
  fp.look = false; await D.moveEye(W(V(-4, 1.5, 3.6)), { yaw: 0, pitch: -0.45, ms: 900 }); // 진열대 앞으로 (+z 를 본다)
  await say([{ who: boss, text: '이제 진열대 채우면서 유통기한 지난 거 빼 줘. 오늘이 며칠이더라?' }, { who: 'me', text: `(오늘은 ${d.month}월 ${d.date}일.)` }]);
  const ex = await choose([[-1, true], [0, false], [1, false]].sort(() => R.rr() - 0.5).map(([k, bad]) => ({ label: `삼각김밥 · ${md(k)}까지`, bad })));
  await say([ex.bad ? { who: boss, text: '오 꼼꼼하네! 그건 폐기. 진열 완벽하다.' } : { who: boss, text: '그건 아직 괜찮아. 어제 날짜인 걸 빼야 돼.' }]);
  // 끝: 4시간 지남
  const good = beep + (ch.ok ? 1 : 0) + (ex.bad ? 1 : 0);
  await D.fade(true, { ms: 800 });
  await D.caption('4시간 뒤', { sub: good >= 4 ? '점장님: 다음 주에도 부탁해!' : '첫날치곤 괜찮았다', ms: 1800 });
  D.end();
  await D.fade(false, { ms: 600 });
  const shifts = vacation ? CONV.vacShifts : 1, pay = convPay() * shifts;
  s.money += pay;
  if (!vacation) { s.energy = Math.max(0, s.energy - CONV.cost); g.advance(CONV.hours * 60); }
  s.flags.conv = (s.flags.conv || 0) + shifts;
  g.gainXP(g.boost ? g.boost(15 + good * 3) : 15 + good * 3);
  g.toast(vacation ? `🏪 방학 동안 ${shifts}번 일했어요 (주 2일 × 6주) · ${won(pay)}` : `🏪 알바 끝! ${won(pay)} 벌었어요`, 'gold');
}
// 두 번째부터: 장면 없이 4시간 일한다
export function quickConvJob(g) {
  const s = g.s, pay = convPay();
  s.energy = Math.max(0, s.energy - CONV.cost); s.money += pay; g.advance(CONV.hours * 60);
  s.flags.conv = (s.flags.conv || 0) + 1;
  g.gainXP(g.boost ? g.boost(15) : 15);
  g.toast(`🏪 GS25 알바 4시간 끝! ${won(pay)} 벌었어요`, 'good');
}
