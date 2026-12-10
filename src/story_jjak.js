// 짝선짝후 (아이디어.md "짝선짝후", 사용자 2026-12-10 "넣어줘"): 새내기마다 짝선배 한 명을 정해 주는 과 행사.
//   1학년 1학기 초 방장이 단톡방에 매칭 소식 (chat.js) → 서브 퀘스트 '짝선배 찾기': 우리 학과 건물 앞에 가면 (game.sideArrive, target 'deptb')
//   유리문에 내 이름이 적힌 힌트 쪽지 → 돌아서면 건물 앞에 세 사람, 힌트(노란 목도리)를 한 사람을 고른다 → 짝선배가 간식(바나나우유)과 꿀팁 하나.
//   2학년이 되면 거꾸로 '짝후배 맞이하기': 같은 자리에서 새내기 짝후배가 찾아오고, 간식과 꿀팁을 건넨다 (2학년 1학기부터).
//   짝선배·짝후배는 이름 없이 부른다 (동아리 선배·학생회장처럼). 꿀팁은 게임에 있는 것만 (학생증 강화, 시험 기간 야식사업, 후문 가는 길)
import * as THREE from 'three';
import { Boxes, canvasTex } from './set_hall.js';
import { randomLook } from './figure.js';
import { person, faceTo } from './story_mt.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const lam = (o) => new THREE.MeshLambertMaterial(o);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ------------------------------------------------------------ 세트: 학과 건물 앞 (정면은 -z, 가운데 유리문 위에 건물 이름). 크기는 어림
function buildFront(name, me) {
  const grp = new THREE.Group(); grp.name = `${name} 앞 (짝선짝후 세트)`;
  const B = Boxes();
  B.box(40, 0.1, 30, 0, -0.05, 0, '#8d877c'); // 앞마당
  B.box(30, 12, 1, 0, 6, -6, '#b9a48a'); // 건물 정면
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) B.box(1.6, 1.3, 0.1, -11 + i * 4.4, 4.6 + j * 2.6, -5.45, '#5d7387'); // 창
  B.box(3.2, 2.6, 0.1, 0, 1.3, -5.45, '#3f4a55'); // 유리문
  B.box(4.2, 0.25, 1.4, 0, 2.95, -4.8, '#d8d4cc'); // 차양
  B.box(2.4, 0.45, 0.5, -4.5, 0.225, -2.5, '#7a5a3c'); // 벤치
  grp.add(B.mesh(lam({ vertexColors: true })));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.7), lam({ map: canvasTex(1024, 156, (x, w) => {
    x.fillStyle = '#20262e'; x.fillRect(0, 0, w, 156); x.fillStyle = '#f4f1ea'; x.textAlign = 'center'; x.font = `800 92px ${FONT}`; x.fillText(name, w / 2, 112, w - 40);
  }) }));
  sign.position.set(0, 3.6, -5.44); grp.add(sign);
  // 유리문에 붙은 힌트 쪽지 (노란 메모지)
  const note = noteMesh(me);
  note.position.set(0.55, 1.45, -5.39); grp.add(note);
  return grp;
}
// 진짜 학과 건물 문 앞 (시험 2026-12-10: 하늘 위 세트는 캠퍼스가 안 보여 빈 바닥 같았다). 문(world.entrances, 바깥쪽 = n) 유리에 쪽지만 붙인다.
//   그룹의 원점 = 문, +z = 바깥쪽. 위 세트에서 문이 z = -5.45 였으니 자리는 그만큼 밀어 쓴다 (runJjak DZ)
function doorOf(g, P) {
  const names = [].concat(P.b || []), pp = g.player.pos;
  return (g.world.entrances || []).filter((e) => names.includes(e.name) && !e.deck)
    .sort((a, b) => Math.hypot(a.x - pp.x, a.z - pp.z) - Math.hypot(b.x - pp.x, b.z - pp.z))[0] || null;
}
function noteMesh(me) {
  return new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), lam({ map: canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#fff3a8'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a3226'; x.textAlign = 'center';
    x.font = `700 46px ${FONT}`; x.fillText(`새내기 ${me}에게`, w / 2, 110, w - 40);
    x.font = `600 44px ${FONT}`; x.fillText('나는 건물 앞에 있어!', w / 2, 210, w - 40);
    x.font = `800 54px ${FONT}`; x.fillStyle = '#c8860a'; x.fillText('힌트: 노란 목도리', w / 2, 320, w - 40);
    x.font = `600 40px ${FONT}`; x.fillStyle = '#3a3226'; x.fillText('- 너의 짝선배가', w / 2, 430, w - 40);
  }) }));
}
// 노란 목도리: 목에 두른 고리와 앞으로 늘어진 끝 (몸 메시에 붙인다. 앞은 +z)
function scarf(ch) {
  const m = lam({ color: '#f2c14e' });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.045, 8, 18), m); ring.rotation.x = Math.PI / 2; ring.scale.set(1.2, 1, 1); ring.position.y = 1.465; ch.body.add(ring);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.035), m); tail.position.set(0.06, 1.33, 0.165); ch.body.add(tail);
}

// ------------------------------------------------------------ 이야기. P = 우리 학과 건물 장소, hoo = 짝후배 맞이하기
export async function runJjak(g, P, hoo) {
  const D = g.cine, st = g.story, s = g.s;
  if (D.playing) return;
  if (hoo && g.term < 2) { g.toast('🐣 짝후배는 2학년이 되면 생겨요 (2학년 1학기부터)'); return; }
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const choose = async (opts) => { $('st-sub').classList.remove('hidden'); const o = await st.ask(opts); $('st-sub').classList.add('hidden'); if (o.lines) await say(o.lines); return o; };
  D.begin({ hour: 13 });
  await D.fade(true, { ms: 600 });
  const e = doorOf(g, P), DZ = e ? 5.45 : 0; // 문 앞이면 문 = 원점 (세트에선 문이 z = -5.45)
  let grp, W, yaw0 = 0, gy = () => 0;
  if (e) {
    const y = g.world.groundAt(e.x + e.nx * 0.5, e.z + e.nz * 0.5);
    grp = new THREE.Group(); grp.name = `${P.name} 문 앞 (짝선짝후)`;
    const note = noteMesh(s.name); note.position.set(0.55, 1.45, 0.06); grp.add(note);
    grp.position.set(e.x, y, e.z); grp.rotation.y = yaw0 = Math.atan2(e.nx, e.nz); grp.updateMatrixWorld(true);
    W = (v) => grp.localToWorld(v.clone());
    gy = (x, z) => { const q = W(V(x, 0, z)); return g.world.groundAt(q.x, q.z) - y; }; // 앞마당 땅 높이 (문 앞 땅과의 차이)
  } else {
    const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z);
    grp = buildFront(P.name, s.name); grp.position.copy(base);
    W = (v) => v.clone().add(base);
  }
  const L = (x, y, z) => V(x, y, z + DZ);
  // 막힌 자리(나무·벤치·화단)면 조금씩 비켜 선다
  const free = (x, z) => { if (!e) return [x, z]; for (const [dx, dz] of [[0, 0], [0, -0.8], [0, 0.8], [0.7, 0], [-0.7, 0], [0, -1.6], [0, 1.6]]) { const q = W(V(x + dx, 0, z + dz)); if (!g.world.isBlocked(q.x, q.z, 0.35)) return [x + dx, z + dz]; } return [x, z]; };
  // 건물 앞 세 사람: 문에서 보면 왼쪽부터 (문을 보고 선다). 짝선배 찾기면 한 명이 노란 목도리
  const k = Math.floor(Math.random() * 3);
  const crew = [[2.2, -0.6], [0, 0.2], [-2.2, -0.4]].map(([x0, z0], i) => {
    const [x, z] = free(x0, z0 + DZ);
    const ch = person(randomLook(Math.random), { x, y: gy(x, z), z }); faceTo(ch, 0, -5 + DZ); grp.add(ch.root);
    if (!hoo && i === k) scarf(ch);
    return ch;
  });
  D.setPiece(grp, e ? {} : { hideWorld: true, keepSky: true });
  // 1인칭: 문 앞에서 쪽지를 보다가 (짝후배 맞이하기는 바로) 앞마당 쪽으로 돌아선다
  D.firstPerson(hoo ? W(L(0, 1.6, -4.3)) : W(L(0.55, 1.5, -4.75)), { yaw: (hoo ? 0 : Math.PI) + yaw0, pitch: -0.05, look: true, yawR: 1.0, pitchR: [-0.4, 0.4] });
  await D.fade(false, { ms: 900 });
  await D.caption(`${P.name} 앞`, { sub: hoo ? '짝선짝후 · 짝후배 맞이하기' : '짝선짝후 · 짝선배 찾기', ms: 1800 });
  const walkUp = async (ch) => { // 내 앞 1m 까지 걸어온다
    const a0 = ch.root.position.clone(), a1 = L(0, 0, -3.3), R = ch.root.position;
    faceTo(ch, 0, -4.3 + DZ);
    await D.tween(1400, (t) => { R.lerpVectors(a0, a1, t); R.y = gy(R.x, R.z) + Math.abs(Math.sin(t * 14)) * 0.03; });
    R.y = gy(R.x, R.z);
  };
  if (!hoo) {
    await say([{ who: 'me', text: '(유리문에 내 이름이 적힌 쪽지가 붙어 있다)' }, { who: 'me', text: '"나는 건물 앞에 있어! 힌트: 노란 목도리"' }]);
    await D.moveEye(W(L(0, 1.6, -4.3)), { yaw: yaw0, pitch: -0.08, ms: 1300 });
    await say([{ who: 'me', text: '(노란 목도리… 누구지?)' }]);
    const left = [0, 1, 2];
    for (;;) {
      const o = await choose(left.map((i) => ({ label: ['👈 왼쪽 사람', '가운데 사람', '오른쪽 사람 👉'][i], i })));
      if (o.i === k) break;
      left.splice(left.indexOf(o.i), 1);
      await say([{ who: '모르는 선배', text: pick(['네? 저요? 저는 아닌 것 같은데요 ㅎㅎ', '아 저 말고요~ 다른 분 찾으시는 듯!']) }]);
    }
    await walkUp(crew[k]);
    await say([{ who: '짝선배', text: `찾았다! ${s.name} 맞지? 내가 네 짝선배야 ㅎㅎ` }, { who: '짝선배', text: '이거 받아. 짝후배한테 주는 첫 간식 🍌' }]);
    s.inv.banana = (s.inv.banana || 0) + 1;
    g.toast('🍌 짝선배에게 바나나우유를 받았어요 (가방)', 'good');
    await say([{ who: '짝선배', text: '그리고 꿀팁 하나!' }, !s.flags.idPlus
      ? { who: '짝선배', text: '학생증 받으면 꼭 강화해 둬. 학생회관 1층에서 전자식권, 대학본부 지하 1층에서 건물 출입 등록! 그래야 늦은 밤에도 건물 문이 열려.' }
      : { who: '짝선배', text: '시험 기간 저녁 8시부터 학생회관에서 학생회 야식사업 해. 학생증 꼭 챙겨 가!' }]);
    await choose([{ label: '감사합니다, 선배!' },
      { label: '선배도 짝선배 있었어요?', lines: [{ who: '짝선배', text: '응! 그때 들은 꿀팁을 너한테 그대로 주는 거야 ㅋㅋ 모르는 거 있으면 언제든 물어봐.' }] }]);
  } else {
    await say([{ who: 'me', text: '(이번엔 내가 짝선배! 짝후배를 여기서 만나기로 했다)' }]);
    await walkUp(crew[1]);
    await say([{ who: '짝후배', text: '저… 혹시 제 짝선배님이세요? 힌트 보고 찾아왔어요!' }]);
    const o = await choose([{ label: '🍌 바나나우유 건네기', n: '바나나우유' }, { label: '🍫 초코바 건네기', n: '초코바' }, { label: '🍙 삼각김밥 건네기', n: '삼각김밥' }]);
    await say([{ who: '짝후배', text: `헉 ${o.n}! 감사합니다 선배님 ㅎㅎ` }, { who: 'me', text: '그리고 꿀팁 하나 줄게.' }]);
    await choose([
      { label: '학생증 받으면 꼭 강화해 둬!', lines: [{ who: '짝후배', text: '강화요? 학생회관이랑 대학본부에서 하는 거요? 메모해 둘게요!' }] },
      { label: '시험 기간엔 학생회 야식사업 꼭 가!', lines: [{ who: '짝후배', text: '간식을 그냥 준다고요? 대박… 꼭 갈게요!' }] },
      { label: '회기역에서 후문 가는 길 헷갈리니까 조심해 ㅋㅋ', lines: [{ who: '짝후배', text: 'ㅋㅋㅋ 안 그래도 첫날 헤맸어요… 감사합니다!' }] },
    ]);
    g.toast('🐣 짝후배에게 간식과 꿀팁을 건넸어요', 'good');
  }
  await wait(300);
  await D.fade(true, { ms: 700 });
  D.end();
  g.advance(30);
  g.emit('action', { type: hoo ? 'jjakhoo' : 'jjakseon' }); // D.end 바로 뒤에: 화면이 밝아지는 동안 학과 건물 원(sideTick)이 장면을 또 열지 않게
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 700 });
}
