// 자취방 구하기 (docs/구현계획.md E '자취방 구하기', 6단계): 동네 셋 비교 → 원룸 세트에서 제한 시간 안에 하자 찾기 → 계약 상식 고르기
//   시세 (게임 값, 매물 광고·대학가 평균 기사로 어림, 2026-12-07 확인):
//     서울 주요 대학가 원룸 평균 월세 약 58~62만 원 (보증금 1,000만 원, 33㎡ 이하), 관리비 약 7.8만 원.
//     휘경동 회기역 도보권 원룸 보증금 1,000만 / 월 60~65만 원 매물이 많고, 전농동은 반지하 등 더 싼 매물이 있다.
//   계약 상식: 등기부등본(집주인·근저당 확인) → 이사 뒤 14일 안에 전입신고 → 확정일자 (대항력·우선변제권)
//   게임에선 돈이 빠지지 않는다 (등록금처럼 정보만). 고른 방은 s.home 에 적는다
import * as THREE from 'three';
import { Boxes, canvasTex } from './set_hall.js';
import { person, faceTo } from './story_mt.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = (o) => new THREE.MeshLambertMaterial(o);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const man = (n) => `${n.toLocaleString('ko-KR')}만 원`;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const LIMIT = 40; // 하자 찾기 제한 시간 (초)

// 동네 셋: 자리(게임 좌표)는 그 동네 골목 어림. bad = 그 방의 하자
export const ROOMS = [
  { id: 'hoegi', area: '회기동', at: [-150, -640], dep: 1000, rent: 60, fee: 7, note: '회기역 2분 · 맛집 많음 · 언덕길', bad: ['drain', 'fee'] },
  { id: 'hwigyeong', area: '휘경동', at: [110, -300], dep: 1000, rent: 65, fee: 8, note: '후문 바로 앞 · 신축 풀옵션', bad: ['water', 'window'] },
  { id: 'jeonnong', area: '전농동', at: [-540, 10], dep: 500, rent: 42, fee: 5, note: '정문 아래 · 반지하라 싸요', bad: ['mold', 'window', 'water'] },
];
const CHECKS = [
  { id: 'water', label: '🚿 수압 보기 (싱크대·샤워기 틀기)' },
  { id: 'drain', label: '🕳️ 배수 보기 (화장실 바닥에 물 붓기)' },
  { id: 'mold', label: '🧱 곰팡이 보기 (벽 모서리·장판 밑)' },
  { id: 'window', label: '🪟 창문 열어 보기 (방향·햇빛)' },
  { id: 'fee', label: '💸 관리비에 뭐가 들었는지 묻기' },
];
const walkMin = (g, [x, z]) => { const P = g.placeById.c21 || g.placeById.pond; return Math.max(2, Math.round(Math.hypot(P.spot[0] - x, P.spot[1] - z) / 75)); }; // 분당 약 75m

export function openRooms(g) {
  const s = g.s;
  g.modal('🏠 자취방 구하기', `<p>부동산 사장님이 원룸 세 곳을 보여 준대요. 어디부터 볼까요?</p>
    <table class="pt-tab"><tr><th>동네</th><th>보증금 / 월세</th><th>관리비</th><th>학교까지</th></tr>
    ${ROOMS.map((r) => `<tr><td>${r.area}<br><small class="muted">${esc(r.note)}</small></td><td>${man(r.dep)} / ${man(r.rent)}</td><td>${man(r.fee)}</td><td>걸어서 ${walkMin(g, r.at)}분</td></tr>`).join('')}</table>
    <p class="muted small">값은 대학가 원룸 시세로 어림한 게임 값이에요 (서울 대학가 평균 월세 약 60만 원, 보증금 1,000만 원 기준).${s.home ? `<br>지금 사는 곳: ${esc(s.home.area)} 원룸` : ''}</p>`,
  ROOMS.map((r) => ({ label: `${r.area} 원룸 보러 가기`, sub: `${man(r.dep)} / ${man(r.rent)}`, disabled: g.cineOpen, onClick: () => runRoom(g, r) })).concat([{ label: '닫기' }]), { wide: true });
}

// ------------------------------------------------------------ 원룸 세트: 4 × 5m. 원점은 방 가운데 바닥, 현관은 +z, 창문은 -z 벽
function buildRoom(r) {
  const grp = new THREE.Group(); grp.name = `${r.area} 원룸 (세트)`;
  const B = Boxes(), semi = r.id === 'jeonnong';
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grp.add(o); return o; };
  B.box(4, 0.06, 5, 0, -0.03, 0, '#c9a77c'); // 장판
  add(new THREE.PlaneGeometry(4, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e4e2dc' }), 0, 2.4, 0); // 천장 (형광등에 밝게)
  const wall = semi ? '#e6e2d8' : '#f1efe9';
  B.box(0.08, 2.4, 5, -2, 1.2, 0, wall); B.box(0.08, 2.4, 5, 2, 1.2, 0, wall);
  B.box(1.2, 2.4, 0.08, -1.4, 1.2, -2.5, wall); B.box(1.2, 2.4, 0.08, 1.4, 1.2, -2.5, wall); B.box(1.6, 0.9, 0.08, 0, 0.45, -2.5, wall); B.box(1.6, 0.5, 0.08, 0, 2.15, -2.5, wall); // 창 둘레
  B.box(4, 2.4, 0.08, 0, 1.2, 2.5, wall);
  B.box(1.6, 0.05, 0.1, 0, 0.92, -2.47, '#d6d6d2'); B.box(0.05, 1.0, 0.06, 0, 1.4, -2.47, '#d6d6d2'); // 창틀
  // 침대, 책상, 옷장
  B.box(1.0, 0.45, 2.0, -1.45, 0.22, -1.3, '#8b6f52'); B.box(0.96, 0.15, 1.96, -1.45, 0.5, -1.3, '#e9e6f0');
  B.box(1.1, 0.05, 0.55, 1.4, 0.74, -2.15, '#a07c58'); B.box(0.05, 0.72, 0.5, 0.88, 0.37, -2.15, '#a07c58'); B.box(0.05, 0.72, 0.5, 1.92, 0.37, -2.15, '#a07c58');
  B.box(1.0, 2.0, 0.6, -1.45, 1.0, 1.0, '#cbb79a');
  // 부엌 (오른쪽 벽): 싱크대, 인덕션
  B.box(0.6, 0.86, 1.6, 1.68, 0.43, 0.6, '#e9ebee'); B.box(0.62, 0.04, 1.62, 1.68, 0.88, 0.6, '#9aa1a8');
  B.box(0.4, 0.1, 0.5, 1.68, 0.86, 0.3, '#5d6670'); B.box(0.04, 0.3, 0.04, 1.92, 1.05, 0.3, '#c9ced3'); B.box(0.2, 0.03, 0.03, 1.82, 1.2, 0.3, '#c9ced3'); // 개수대, 수도꼭지
  B.box(0.45, 0.02, 0.45, 1.68, 0.9, 1.05, '#222');
  // 화장실 (현관 옆, 문 열림): 바닥 타일, 샤워기, 배수구
  B.box(1.2, 0.05, 1.3, 0.9, 0.01, 1.8, '#d9dde0'); B.box(0.06, 2.4, 1.3, 0.28, 1.2, 1.8, '#e6e9ea');
  B.box(0.04, 0.6, 0.04, 1.4, 1.6, 2.4, '#c9ced3'); B.box(0.14, 0.04, 0.14, 1.4, 1.9, 2.3, '#c9ced3');
  B.box(0.12, 0.012, 0.12, 0.9, 0.04, 1.8, '#666');
  B.box(0.95, 2.05, 0.06, -0.5, 1.03, 2.46, '#9a8166'); // 현관문
  grp.add(B.mesh(lam({ vertexColors: true })));
  // 창밖: 바로 옆 건물 벽(하자) 또는 골목 하늘
  const view = add(new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({ map: canvasTex(512, 340, (x, w, h) => {
    if (r.bad.includes('window')) { x.fillStyle = semi ? '#6d675d' : '#9b8f80'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < h; y += 16) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let i = (y / 16) % 2 ? 0 : 24; i < w; i += 48) { x.beginPath(); x.moveTo(i, y); x.lineTo(i, y + 16); x.stroke(); } } if (semi) { x.fillStyle = '#3b3a37'; x.fillRect(0, 0, w, 60); x.fillStyle = '#5a5a58'; for (let i = 0; i < 6; i++) x.fillRect(30 + i * 85, 10, 40, 30); } }
    else { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc0ea'); gr.addColorStop(1, '#dfeefa'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#c9c2b5'; x.fillRect(0, h * 0.62, w, h); x.fillStyle = '#b3a998'; for (let i = 0; i < 5; i++) x.fillRect(i * 110 + 10, h * 0.45 - (i % 2) * 30, 90, h); }
  }), toneMapped: false }), 0, 1.4, semi ? -2.9 : -3.6);
  // 곰팡이 (하자면 짙게, 아니면 없음): 창 옆 모서리 아래
  const mold = add(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshBasicMaterial({ map: canvasTex(128, 160, (x, w, h) => { for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(${30 + Math.random() * 30},${35 + Math.random() * 25},${25},${0.25 + Math.random() * 0.4})`; x.beginPath(); x.arc(w * (0.2 + Math.random() * 0.8) * (1 - Math.random() * 0.3), h * Math.random() ** 0.6, 3 + Math.random() * 9, 0, 7); x.fill(); } }), transparent: true, depthWrite: false }), -1.95, 1.75, -2.1); // 창 옆 위 모서리 (결로 자리)
  mold.rotation.y = Math.PI / 2; mold.visible = false;
  // 물줄기, 고인 물
  const stream = add(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.85 }), 1.82, 1.04, 0.3); stream.visible = false;
  const puddle = add(new THREE.CircleGeometry(0.3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b9d7ec', transparent: true, opacity: 0.7, depthWrite: false }), 0.9, 0.045, 1.8); puddle.visible = false;
  const agent = person({ shirt: '#2b2f36', pants: '#2d3a5c', hair: '#3a3532', hairStyle: 0, outer: 1, inner: '#ffffff', bag: null }, { x: 0.6, z: 1.6, bag: null });
  faceTo(agent, 0, 0); grp.add(agent.root);
  return { group: grp, mold, stream, puddle, agent, view };
}

export async function runRoom(g, r) {
  const D = g.cine, st = g.story, s = g.s;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const AG = '부동산 사장님';
  g.player.setRiding(false);
  D.begin({ hour: 14 });
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildRoom(r); R.group.position.copy(base);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  const home = W(V(-0.2, 1.6, 2.0));
  const fp = D.firstPerson(home, { yaw: Math.PI, pitch: -0.12, look: true, yawR: 1.6, pitchR: [-0.8, 0.5] });
  await D.fade(false, { ms: 800 });
  await D.caption(`${r.area} 원룸`, { sub: `보증금 ${man(r.dep)} · 월세 ${man(r.rent)} · 관리비 ${man(r.fee)}`, ms: 2200 });
  await say([{ who: AG, text: r.id === 'jeonnong' ? '반지하지만 이 값에 이만한 방 없어요~ 천천히 봐요. 아, 근데 다음 손님이 금방 와요.' : '요즘 이 동네 방 금방 나가요. 다음 손님 오기 전에 얼른 봐요!' }]);
  // 하자 찾기: 제한 시간 안에 원하는 만큼 확인
  const hud = document.createElement('div'); hud.className = 'dg-hud'; document.body.appendChild(hud);
  const t0 = performance.now(), left = () => Math.max(0, LIMIT - (performance.now() - t0) / 1000);
  const iv = setInterval(() => { hud.textContent = `🔎 하자 찾기 · ${Math.ceil(left())}초 · 다음 손님 오기 전에`; }, 250);
  const found = [], seen = [];
  const look = async (eye, at, ms = 800) => { fp.look = false; await D.moveEye(W(eye), { yaw: Math.atan2(at[0] - eye.x, at[2] - eye.z), pitch: Math.atan2(at[1] - eye.y, Math.hypot(at[0] - eye.x, at[2] - eye.z)), ms }); };
  try {
    while (left() > 0) {
      const opts = CHECKS.filter((c) => !seen.includes(c.id)).map((c) => ({ label: c.label, id: c.id })).concat([{ label: '✅ 다 봤어요', id: 'done' }]);
      $('st-sub').classList.remove('hidden');
      const o = await st.ask(opts);
      $('st-sub').classList.add('hidden');
      if (o.id === 'done' || left() <= 0) break;
      seen.push(o.id);
      const bad = r.bad.includes(o.id);
      if (o.id === 'water') {
        await look(V(1.0, 1.55, 0.3), [1.82, 0.95, 0.3]);
        R.stream.visible = true; R.stream.scale.set(bad ? 0.45 : 1.6, 1, bad ? 0.45 : 1.6);
        await wait(900);
        await say([{ who: 'me', text: bad ? '(물줄기가 졸졸… 수압이 약하다. 샤워할 때 힘들겠다.)' : '(콸콸 잘 나온다.)' }]);
        R.stream.visible = false;
      } else if (o.id === 'drain') {
        await look(V(0.4, 1.6, 1.0), [0.9, 0.05, 1.8]);
        R.puddle.visible = true; R.puddle.scale.setScalar(0.2);
        await D.tween(1200, (k) => R.puddle.scale.setScalar(bad ? 0.2 + k * 1.1 : 0.2 + k * 0.8 - k * k * 0.9 + 0.01));
        await say([{ who: 'me', text: bad ? '(물이 안 빠지고 고인다… 배수구가 막혔나 봐.)' : '(물이 쑥 빠진다.)' }]);
        R.puddle.visible = false;
      } else if (o.id === 'mold') {
        await look(V(-0.7, 1.5, -1.0), [-1.95, 1.75, -2.1]);
        R.mold.visible = bad;
        await wait(700);
        await say([{ who: 'me', text: bad ? '(벽 모서리에 거뭇거뭇한 곰팡이… 겨울에 결로가 생기는 방이다.)' : '(벽지 깨끗하다.)' }]);
      } else if (o.id === 'window') {
        await look(V(0, 1.55, -1.6), [0, 1.4, -3.5]);
        await wait(700);
        await say([{ who: 'me', text: bad ? (r.id === 'jeonnong' ? '(창밖이 길바닥 높이… 햇빛이 거의 안 들어온다.)' : '(창을 여니 바로 옆 건물 벽. 낮인데도 어둡다.)') : '(햇빛이 잘 든다.)' }]);
      } else if (o.id === 'fee') {
        await look(V(-0.2, 1.6, 0.6), [0.6, 1.55, 1.6]);
        await say(bad ? [{ who: AG, text: `관리비 ${r.fee}만 원에 인터넷, 수도는 들었고… 전기·가스는 따로예요. 아, 청소비도 따로.` }, { who: 'me', text: '(생각보다 따로 내는 게 많다.)' }]
          : [{ who: AG, text: `관리비 ${r.fee}만 원에 인터넷·수도·청소 다 들어 있어요.` }]);
      }
      if (bad) found.push(o.id);
      fp.look = true;
    }
  } finally { clearInterval(iv); hud.remove(); }
  if (left() <= 0) await say([{ who: AG, text: '아이고, 다음 손님 왔네요! 결정해야 돼요.' }]);
  const missed = r.bad.filter((b) => !found.includes(b));
  const name = (id) => ({ water: '수압', drain: '배수', mold: '곰팡이', window: '창문 방향', fee: '관리비' })[id];
  // 계약할까?
  await D.moveEye(home, { yaw: Math.PI * 0.85, pitch: -0.05, ms: 700 });
  $('st-sub').classList.remove('hidden');
  const dec = await st.ask([
    { label: found.length ? `하자(${found.map(name).join('·')}) 고쳐 주시면 계약할게요` : '이 방으로 할게요', id: 'yes' },
    { label: '조금 더 생각해 볼게요', id: 'no' },
  ]);
  $('st-sub').classList.add('hidden');
  if (dec.id === 'no') {
    await say([{ who: AG, text: '그래요, 방은 발품이에요. 다른 데도 보고 와요.' }]);
    await D.fade(true, { ms: 700 }); D.end(); await D.fade(false, { ms: 500 });
    g.advance(40); g.toast(`🏠 ${r.area} 원룸 · 찾은 하자 ${found.length} / ${r.bad.length}`);
    return;
  }
  if (found.length) await say([{ who: AG, text: `${found.map(name).join(', ')}… 집주인한테 말해서 입주 전에 손봐 줄게요. 꼼꼼하네!` }]);
  // 계약 상식: 등기부등본 · 전입신고 · 확정일자
  const QUIZ = [
    ['계약서 쓰기 전에 등기부등본에서 꼭 볼 것은?', [['집주인 이름이 계약하는 사람과 같은지, 근저당(빚)이 얼마나 있는지', 1], ['방이 몇 평인지', 0], ['전에 살던 사람 이름', 0]]],
    ['이사하고 나서 주민센터(또는 정부24)에 할 일은?', [['14일 안에 전입신고', 1], ['주민등록증 새로 만들기', 0], ['아무것도 안 해도 된다', 0]]],
    ['보증금을 지키려면 전입신고와 함께?', [['계약서에 확정일자 받기', 1], ['집주인 전화번호 저장하기', 0], ['월세를 미리 내기', 0]]],
  ];
  let right = 0;
  for (const [q, opts] of QUIZ) {
    await say([{ who: AG, text: q }]);
    $('st-sub').classList.remove('hidden');
    const o = await st.ask([...opts].sort(() => Math.random() - 0.5).map(([label, ok]) => ({ label, ok })));
    $('st-sub').classList.add('hidden');
    if (o.ok) right++;
    await say([{ who: AG, text: o.ok ? '오, 잘 아네요!' : `그건 아니고, ${opts.find((x) => x[1])[0]}예요.` }]);
  }
  await D.fade(true, { ms: 800 });
  D.end();
  s.home = { id: r.id, area: r.area, dep: r.dep, rent: r.rent, fee: r.fee, term: g.term, fixed: found, missed };
  g.advance(60);
  g.gainXP(g.boost ? g.boost(20 + found.length * 8 + right * 5) : 20 + found.length * 8 + right * 5);
  g.save(); g.refreshHUD();
  await D.fade(false, { ms: 600 });
  g.modal('🏠 계약 완료', `<p>${esc(r.area)} 원룸 계약! 보증금 ${man(r.dep)} · 월세 ${man(r.rent)}</p>
    <p>찾은 하자 ${found.length} / ${r.bad.length}${found.length ? ` (${found.map(name).join(', ')} → 입주 전에 수리)` : ''}${missed.length ? `<br>못 찾은 하자: ${missed.map(name).join(', ')} … 살다 보면 알게 돼요 😢` : ''}</p>
    <p class="muted small">계약 상식 ${right} / 3 · 등기부등본(집주인·근저당) → 이사 뒤 14일 안에 전입신고 → 확정일자. 이 셋이 보증금을 지켜요.</p>`, [{ label: '확인', cls: 'primary next' }]);
}

// ------------------------------------------------------------ 자취 생활 (docs/아이디어.md '자취가 이렇게 힘든 거구나 … 엄마 카톡')
//   자취방을 계약한 뒤 처음 역에서 '집에 가기'를 누르면 한 번 (commute.js): 밤 내 원룸 → 빨래 → 혼자 밥 → 엄마 카톡 → 눈물.
//   엄마 메시지는 사용자가 적은 문장 그대로. 계약 때 못 찾은 곰팡이는 그대로 보인다
const MOM = '아들~ 자취는 어때? 힘들겠지만 소중한 20대를 잘 보내렴 파이팅!! 사랑해 울 아들!!';
const CLOTH = ['#4a5d7e', '#d9d4c8', '#8a3b3b', '#2f3a2f', '#c9b26b', '#f4f4f2', '#6a6f78'];
export async function runLiving(g) {
  const D = g.cine, st = g.story, s = g.s, h = s.home;
  const r = ROOMS.find((x) => x.id === h.id) || ROOMS[0];
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const ask = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); return o; };
  s.flags.living = g.day;
  g.player.setRiding(false);
  D.begin({ hour: 12.5 }); // 방 형광등을 켠 밝기. 창밖만 밤
  await D.fade(true);
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const R = buildRoom(r); R.group.position.copy(base);
  R.agent.root.visible = false;
  R.mold.visible = (h.missed || []).includes('mold');
  R.view.material.color.set('#1d2436');
  // 빨래 더미(침대 발치), 건조대(빨래 뒤에 펼침), 냄비(인덕션 위)
  const pile = new THREE.Group();
  const lump = new THREE.SphereGeometry(1, 14, 10);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, r = i < 7 ? 0.16 : 0.06, m = new THREE.Mesh(lump, lam({ color: CLOTH[i % CLOTH.length] }));
    m.scale.set(0.17, 0.07, 0.12); m.position.set(Math.cos(a) * r, 0.05 + (i < 7 ? 0 : 0.09) + (i > 9 ? 0.07 : 0), Math.sin(a) * r); m.rotation.set(0.25 * Math.sin(i), a, 0.2 * Math.cos(i)); pile.add(m);
  }
  pile.position.set(-0.55, 0, -0.1); R.group.add(pile);
  const rack = new THREE.Group(), steel = lam({ color: '#c9ced3' });
  for (const z of [-0.25, 0.25]) for (const k of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.05, 0.025), steel); leg.position.set(k * 0.35, 0.5, z); leg.rotation.z = k * 0.32; rack.add(leg); }
  for (const z of [-0.25, 0, 0.25]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.02), steel); bar.position.set(0, 1.0, z); rack.add(bar); }
  CLOTH.slice(0, 6).forEach((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), lam({ color: c, side: THREE.DoubleSide })); m.position.set(-0.35 + (i % 3) * 0.35, 0.79, -0.25 + Math.floor(i / 3) * 0.5); rack.add(m); });
  rack.position.set(0.35, 0, -1.25); rack.visible = false; R.group.add(rack);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.11, 20), lam({ color: '#8d949b' })); pot.position.set(1.68, 0.97, 1.05); R.group.add(pot);
  // 손에 든 휴대폰 (침대에 앉은 뒤): 메시지가 오면 화면이 켜진다
  const SIT = V(-1.2, 1.0, -0.2), phone = new THREE.Group();
  phone.add(new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.16, 0.009), lam({ color: '#1b1d22' })));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.15), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(224, 480, (x, w, h) => {
    x.fillStyle = '#b9cbe0'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f7f7f7'; x.fillRect(0, 0, w, 54); x.fillStyle = '#222'; x.font = `700 24px ${FONT}`; x.fillText('엄마', 16, 36);
    const lines = ['아들~ 자취는', '어때? 힘들겠지만', '소중한 20대를', '잘 보내렴', '파이팅!!', '사랑해 울 아들!!'];
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(14, 80, w - 40, 30 + lines.length * 30, 14); x.fill();
    x.fillStyle = '#222'; x.font = `500 20px ${FONT}`; lines.forEach((t, i) => x.fillText(t, 28, 114 + i * 30));
  }) }));
  scr.position.z = 0.0051; scr.visible = false; phone.add(scr);
  phone.position.set(-0.98, 0.74, 0.02); phone.visible = false; R.group.add(phone);
  R.group.updateMatrixWorld(true); phone.lookAt(W(SIT)); phone.rotateZ(-0.15);
  D.setPiece(R.group, { hideWorld: true });
  g.player.obj.visible = false;
  const fp = D.firstPerson(W(V(-0.2, 1.6, 2.0)), { yaw: Math.PI, pitch: -0.15, look: true, yawR: 1.6, pitchR: [-0.8, 0.5] });
  const look = async (eye, at, ms = 900) => { fp.look = false; await D.moveEye(W(eye), { yaw: Math.atan2(at[0] - eye.x, at[2] - eye.z), pitch: Math.atan2(at[1] - eye.y, Math.hypot(at[0] - eye.x, at[2] - eye.z)), ms }); };
  await D.fade(false, { ms: 900 });
  await D.caption('자취 첫 주', { sub: `${r.area} 원룸 · 밤`, ms: 2000 });
  // 빨래
  await look(V(-0.2, 1.6, 1.0), [-0.55, 0.2, -0.1]);
  await say([{ who: 'me', text: '(빨래가 산더미다… 양말은 왜 늘 한 짝씩만 남지.)' }]);
  await ask([{ label: '🧺 세탁기 돌리고 널기' }]);
  await D.fade(true, { ms: 500 }); pile.visible = false; rack.visible = true; await D.fade(false, { ms: 500 });
  await look(V(0.1, 1.6, 0.9), [0.35, 0.8, -1.25]);
  await say([{ who: 'me', text: '(건조대를 펴니까 방이 꽉 찼다. 지나다닐 데가 없다.)' }]);
  // 혼자 밥
  await look(V(1.0, 1.55, 0.9), [1.68, 0.95, 1.05]);
  await say([{ who: 'me', text: '(배고프다. 오늘 저녁은 뭐 해 먹지…)' }]);
  const o = await ask([{ label: '🍜 라면 끓이기', id: 'ramen' }, { label: '🍳 계란 간장밥', id: 'egg' }]);
  await wait(500);
  await say([{ who: 'me', text: o.id === 'ramen' ? '(물을 너무 많이 넣었다… 싱거운 라면.)' : '(간장을 너무 부었다… 짜다. 그래도 먹는다.)' }, { who: 'me', text: '(설거지는… 내일 하자.)' }]);
  // 침대에 앉아 휴대폰
  phone.visible = true;
  await look(V(-1.2, 1.05, -0.2), [0.6, 0.9, 0.8], 1100);
  await say([{ who: 'me', text: '(엄마 밥 먹고 싶다…)' }]);
  await wait(400);
  scr.visible = true;
  st.phone({ from: '엄마', text: MOM, ms: 12000 });
  await look(SIT, [phone.position.x, phone.position.y, phone.position.z], 1200); // 휴대폰을 내려다본다
  await wait(2200);
  D.blur(1.4);
  await say([{ who: 'me', text: '(…눈물이 핑 돈다)' }]);
  await ask([{ label: '💬 "엄마 나도 사랑해. 잘 지내고 있어!"' }, { label: '💬 "응 엄마 걱정 마! 밥 잘 챙겨 먹어"' }]);
  D.blur(0);
  await D.fade(true, { ms: 900 });
  D.end();
  g.gainXP(g.boost ? g.boost(20) : 20);
  g.save();
  await D.fade(false, { ms: 500 });
}
