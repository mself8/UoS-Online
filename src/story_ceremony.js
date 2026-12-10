// 이야기 프롤로그 '입학식' (사용자 2026-12: "게임 시작은 입학식으로. 대강당 앞 부스, 포토존 사진, 대강당에 들어가 입학식").
// 단계 항목은 story_freshman.js 머리말과 같다. 더한 것: cine(단계 연출, 사진·입학식), on.near(그 자리에 닿으면 끝), bond(동기 관계).
// 흐름: 첫 장면(검은 화면에 날짜 → 하늘에서 대강당 앞으로 내려옴) → 학생회 부스 도우미 선배(학교 역사·이루매·조작법)
//   → 포토존에서 채명석과 사진(흰 플래시, 폴라로이드, 앨범) → 대강당 정문 → 안은 1인칭(통로를 걸어 자리에 앉고 고개만 둘러봄):
//   사회자, 총장님 축사, 신입생 선서, 응원단 AMICUS 공연(객석 불이 꺼지고 색 조명, 잠깐 3인칭으로 객석 전체) → 밖에서 동기 셋과 인사.
// 근거: 대강당 1100석(학교 시설 대관 안내, 2026-12-06 조사), 입학식 현수막·무대 모양은 set_hall.js 머리말.
//   부스: 2024 새내기 환영 행사(파란 천막, 동아리 홍보), 이루매 포토월(2026 졸업식) 사진 — /workspace/uos-online-research/photos
import * as THREE from 'three';
import { CAST } from './story_freshman.js';
import { COLLEGES } from './content.js';
import { tent } from './events.js';
import { makeIrumae } from './mascot.js';
import { buildHall, rowY, rowZ, seatX, BACK_Y } from './set_hall.js';
import { takePhoto } from './photo.js';
import { wait, ss } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// 대강당 앞 광장(정문은 서쪽 벽 [-0.9, 3.8], 광장은 그 서쪽 벽돌 바닥, x -15 줄에 가로수). 천막은 가로수 서쪽 줄에 동쪽을 보고 선다
export const SPAWN = [-20, -36, 0]; // 새 게임 시작 자리 (광장 북쪽 끝, 남쪽을 본다)
const BOOTH = { union: [-25.5, -24], dept: [-25.5, -17], club: [-25.5, -10], photo: [-25.8, -2.2] };
const EAST = Math.PI / 2;
const SENIOR = [-22.8, -24, EAST];
const DOOR = [-2.6, 3.8, 3.0];
const HALL = [24.19, 5.01]; // 세트를 대강당 바로 위 하늘(400m)에 둔다: 해·그림자 방향이 밖과 같다

// 부스 소품: 학생회 안내, 내 단과대 환영, 응원단 홍보 천막과 포토존(현수막 벽 + 이루매 등신대)
function stage({ g, s }) {
  const w = g.world, grp = new THREE.Group();
  grp.name = '입학식 부스';
  const col = COLLEGES.find((c) => c.id === s.college) || COLLEGES[0];
  const put = (obj, [x, z], rot) => { obj.position.set(x, w.groundAt(x, z), z); obj.rotation.y = rot; grp.add(obj); return obj; };
  put(tent('#1b3a86', '학생회 새내기 안내'), BOOTH.union, EAST);
  put(tent(col.color, `${col.name} 새내기 환영`), BOOTH.dept, EAST);
  put(tent('#2b62c9', 'AMICUS 응원단'), BOOTH.club, EAST);
  // 포토존: 흰 트러스 틀에 남색 현수막
  const P = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: '#f2f2f0', roughness: 0.5, metalness: 0.3 });
  const bar = (w2, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h, d), white); m.position.set(x, y, z); m.castShadow = true; P.add(m); };
  for (const x of [-2.1, 2.1]) bar(0.16, 2.9, 0.16, x, 1.45, 0);
  bar(4.36, 0.16, 0.16, 0, 2.9, 0);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
  const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 640);
  gr.addColorStop(0, '#1b3a86'); gr.addColorStop(1, '#2a5bbd');
  x.fillStyle = gr; x.fillRect(0, 0, 1024, 640);
  x.fillStyle = '#ffd34d'; x.textAlign = 'center';
  x.font = 'italic 800 84px "Pretendard Variable", Pretendard, sans-serif'; x.fillText('U, Our Star!', 512, 220);
  x.fillStyle = '#ffffff'; x.font = '800 64px "Pretendard Variable", Pretendard, sans-serif'; x.fillText('2026 입학을 축하합니다', 512, 360);
  x.font = '600 36px "Pretendard Variable", Pretendard, sans-serif'; x.fillText('서울시립대학교', 512, 450);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  board.position.set(0, 1.5, 0.02); P.add(board);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.5), new THREE.MeshStandardMaterial({ color: '#d9d9d6' }));
  back.position.set(0, 1.5, -0.02); back.rotation.y = Math.PI; P.add(back);
  const ir = makeIrumae();
  ir.root.scale.setScalar(1.35); ir.root.position.set(2.75, 0, 0.6); ir.root.rotation.y = -0.35;
  P.add(ir.root);
  put(P, BOOTH.photo, EAST);
  return grp;
}

// 첫 장면: 검은 화면에 날짜 → 아침 하늘에서 대강당 앞 광장으로 천천히 내려와 내 캐릭터 뒤에 선다 (그동안 장 제목)
async function opening({ g }) {
  const D = g.cine, st = g.story, cam = g.cam.camera;
  D.begin();
  await D.fade(true, { ms: 1 });
  await D.caption('2026년 3월 2일 월요일', { sub: '서울시립대학교 입학식 날', ms: 2600 });
  const p = g.player.pos, y = g.world.groundAt(p.x, p.z), h = g.player.heading;
  // 끝 자리 = 따라가는 카메라 기본 자리 (yaw = heading + π, pitch 0.32, 9m)
  const yaw = h + Math.PI, P1 = V(p.x + Math.sin(yaw) * Math.cos(0.32) * 9, y + 1.6 + Math.sin(0.32) * 9, p.z + Math.cos(yaw) * Math.cos(0.32) * 9);
  const P0 = V(-110, y + 150, -170), L0 = V(HALL[0], y + 4, HALL[1]), L1 = V(p.x, y + 1.6, p.z);
  const pos = V(0, 0, 0), look = V(0, 0, 0), T = 12;
  D.shot((dt, t) => {
    const e = ss(0, 1, t / T);
    pos.lerpVectors(P0, P1, e); pos.y += Math.sin(e * Math.PI) * 25; // 처음엔 높이, 가운데에서 살짝 떠 있다가 내려앉는다
    look.lerpVectors(L0, L1, ss(0.45, 1, e));
    cam.position.copy(pos); cam.lookAt(look);
  });
  await D.fade(false, { ms: 1600 });
  await wait(3200);
  await st.card();
  await wait(Math.max(0, (T - 3.2 - 3.9 - 1.6) * 1000 + 600));
  D.end();
}

// 포토존 사진: 나와 명석이 현수막 앞에 나란히 서고, 학생회 선배가 찍어 준다 → 흰 플래시 → 폴라로이드 → 앨범
async function photoCine({ g }, st) {
  const D = g.cine, a = st.actors.get('harin'), [bx, bz] = BOOTH.photo;
  D.begin();
  await D.fade(true, { ms: 450 });
  const px = bx + 1.55, y = g.world.groundAt(px, bz);
  g.player.place(px, bz + 0.55, EAST);
  st.moveActor(a, px, bz - 0.55, EAST, true); a.ch.root.rotation.y = EAST; a.fixed = true;
  D.frame(V(px + 4.6, y + 1.5, bz), V(px - 0.4, y + 1.15, bz));
  await D.fade(false, { ms: 450 });
  $('st-sub').classList.remove('hidden');
  await st.runLines([{ who: '학생회 선배', text: '자, 찍을게요! 하나, 둘, 셋!' }]);
  $('st-sub').classList.add('hidden');
  await D.zoom(34, 600);
  await takePhoto(g, `입학식 · ${CAST.harin.name}과 함께`);
  a.fixed = false;
  D.end();
}

// 대강당 안 입학식 (1인칭)
async function ceremonyCine({ g, s }, st) {
  const D = g.cine;
  const O = V(HALL[0], g.world.groundAt(HALL[0], HALL[1]) + 400, HALL[1]);
  const at = (x, y, z) => V(O.x + x, O.y + y, O.z + z);
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  const seat = { row: 6, b: 1, k: 15 }; // 가운데 왼쪽 블록, 통로 쪽 자리
  const mates = {
    harin: { row: 6, b: 1, k: 14, look: CAST.harin.look },
    jungin: { row: 6, b: 1, k: 13, look: CAST.jungin.look },
    dakyung: { row: 7, b: 1, k: 15, look: CAST.dakyung.look },
  };
  D.begin({ hour: 11 });
  await D.fade(true);
  const H = buildHall({ look: s.look, mates, seat, low: !!g.input.isTouch });
  H.group.position.copy(O);
  D.setPiece(H.group, { hideWorld: true });
  H.seated.me.root.visible = false;
  let t = 0;
  D.tick = (dt) => H.update(dt, (t += dt));
  // 뒤 출입문에서 가운데 통로를 걸어 내려가 내 줄에서 명석을 보고, 자리에 앉는다
  D.firstPerson(at(0, BACK_Y + 1.62, 25.4), { yaw: Math.PI, pitch: -0.14, look: false });
  await D.fade(false, { ms: 1200 });
  await D.moveEye(at(0, rowY(seat.row) + 1.62, rowZ(seat.row) + 0.1), { yaw: Math.PI, pitch: -0.08, ms: 5600 });
  await D.moveEye(at(0, rowY(seat.row) + 1.62, rowZ(seat.row) + 0.1), { yaw: -Math.PI / 2, pitch: -0.25, ms: 700 });
  await say([{ who: 'harin', text: '여기! 여기 자리 맡아 놨어.' }]);
  const eye = at(seatX(seat.b, seat.k), rowY(seat.row) + 1.2, rowZ(seat.row) - 0.02);
  await D.moveEye(eye, { yaw: Math.PI, pitch: 0.04, ms: 1800 });
  D.fp.look = true;
  D.fp.yawR = 1.0; // 옆자리 명석 얼굴에 카메라가 붙지 않을 만큼
  g.toast(g.input.isTouch ? '화면을 끌면 고개를 돌려 둘러볼 수 있어요' : '마우스로 끌거나 방향키로 고개를 돌려 둘러볼 수 있어요');
  await say([
    { who: '사회자', text: '지금부터 2026학년도 서울시립대학교 입학식을 시작하겠습니다.' },
    { who: '사회자', text: '먼저 총장님의 환영사가 있겠습니다.' },
  ]);
  H.speaking(true);
  await say([
    { who: '총장님', text: '신입생 여러분, 서울시립대학교 입학을 진심으로 축하합니다.' },
    { who: '총장님', text: '우리 대학은 1918년 경성공립농업학교로 시작해 백 년 넘게 서울과 함께 자라 온 서울시의 공립대학입니다.' },
    { who: '총장님', text: '이곳에서 마음껏 배우고 많이 만나며, 서울과 시대를 밝히는 별로 자라 주십시오.' },
  ]);
  H.speaking(false);
  await say([{ who: '사회자', text: '이어서 신입생 대표의 선서가 있겠습니다.' }]);
  H.rep.root.visible = true;
  await say([{ who: '신입생 대표', text: '우리 신입생 일동은 서울시립대학교 학생으로서 배움에 힘쓰고, 서로 도우며 대학 생활을 해 나갈 것을 다짐합니다.' }]);
  H.rep.root.visible = false;
  await say([{ who: '사회자', text: '다음은 서울시립대학교 응원단 AMICUS의 축하 공연입니다!' }]);
  // 공연: 객석 불이 꺼지고 색 조명, 잠깐 3인칭으로 발코니 앞에서 객석과 무대 전체를 본다
  H.lights(true);
  D.timeLapse(11, 20.5, 1200);
  await wait(1500);
  const fp = D.fp;
  H.seated.me.root.visible = true;
  D.frame((tt) => at(-3 + tt * 0.35, 9.4 - tt * 0.22, 19.5 - tt * 0.8), at(0, 2.4, -3));
  await wait(6500);
  H.seated.me.root.visible = false;
  D.firstPerson(fp.eye, { yaw: Math.PI, pitch: 0.06 });
  await say([
    { who: 'harin', text: '와, 응원단 진짜 멋있다! 2019년엔 전국대학치어리딩대회에서 우승도 했대.' }, // 나무위키 응원단 문단 (2026-12-09)
    { choice: [
      { label: '같이 박수 치기', bond: { harin: 1 }, lines: [{ who: 'harin', text: '나 동아리 박람회 하면 응원단 부스부터 가 볼래.' }] },
      { label: '응원 동작 따라 하기', bond: { harin: 1 }, lines: [{ who: 'harin', text: '하하, 너 벌써 응원단 같아!' }] },
    ] },
  ]);
  await wait(1200);
  D.timeLapse(20.5, 11, 1200);
  await wait(1300);
  H.lights(false);
  await say([{ who: '사회자', text: '이상으로 2026학년도 입학식을 모두 마치겠습니다. 입학을 진심으로 축하합니다!' }]);
  await D.fade(true);
  // 밖으로: 정문 앞에서 동기 셋이 기다린다
  g.player.place(-6.6, 3.8, -Math.PI / 2);
  for (const [id, x, z] of [['harin', -9.2, 2.5], ['jungin', -9.8, 4.4], ['dakyung', -8.8, 6.0]]) st.moveActor(st.actors.get(id), x, z, EAST, true);
  D.end();
  await D.fade(false);
}

export const CHAPTER = {
  id: 'ceremony',
  kicker: '프롤로그',
  title: '입학식',
  sub: '2026년 3월 2일, 서울시립대학교 대강당',
  reward: { xp: 30 },
  stats: () => [['찍은 사진', '1장'], ['새로 만난 동기', '3명']],
  opening, stage,
  steps: [
    {
      id: 'welcome', title: '대강당 앞 새내기 부스',
      goal: '대강당 앞 학생회 부스의 [정송윤 선배]에게 말을 걸어 보세요',
      cast: { senior: SENIOR }, target: 'npc:senior', on: { talk: 'senior' }, reward: { xp: 20 },
      talk: { senior: [
        { who: 'senior', text: ({ name }) => `어서 와! ${name} 맞지? 입학 축하해. 나는 새내기 도우미 정송윤이야.` },
        // 학교 줄임말 (나무위키 '서울시립대학교' 개요, 2026-12-09). 보통은 "시립대" (사용자 2026-12-10 "보통 시대보단 시립대로 많이 불러")
        { who: 'senior', text: '서울대랑 헷갈리는 사람이 많아서, 우리끼린 학교를 보통 "시립대"라고 불러. 학생, 동문, 교직원 다 합쳐서는 "시대인"이라고 해.' },
        { who: 'senior', text: '시립대는 1918년에 경성공립농업학교로 시작했어. 백 년이 넘은 학교지.' },
        { choice: [
          { label: '백 년이요? 생각보다 오래됐네요', lines: [{ who: 'senior', text: '그치? 캠퍼스에 그때 지은 건물도 아직 남아 있어. 나중에 찾아봐.' }] },
          { label: '농업학교였다니 신기해요', lines: [{ who: 'senior', text: '응, 그래서 오래된 건물 이름에 농(農) 자가 들어간 게 있어. 경농관처럼.' }] },
        ] },
        { who: 'senior', text: '학교 마스코트는 이루매야. 상징동물인 장산곶매의 어린 매래. 저기 포토존에 등신대도 있어!' },
        { who: 'senior', text: ({ g }) => (g.input.isTouch
          ? '화면 왼쪽을 끌면 걷고, 사람이나 건물 앞에서 오른쪽 아래 F 단추를 누르면 돼. 퀘스트 칸은 ▾ 단추로 펼쳐.'
          : '사람이나 건물 앞에서는 F, 지도는 M, 길 자동 따라가기는 G야. 단축키는 화면 아래 줄에 다 있어.') }, // 상호작용 키는 F (예전 E, 2026-12-07)
        { who: 'senior', text: '입학식은 11시에 대강당에서 시작해. 그 전에 포토존에서 사진 한 장 찍고 들어가!' },
      ] },
      learn: { text: '서울시립대는 1918년 경성공립농업학교로 시작했어요. 마스코트 이루매는 상징동물 장산곶매의 어린 매예요.' },
    },
    {
      id: 'photo', title: '포토존에서 첫 동기와 한 장',
      goal: '[포토존] 앞의 같은 과 동기 [채명석]에게 말을 걸어 보세요',
      cast: { senior: SENIOR, harin: [BOOTH.photo[0] + 3.4, BOOTH.photo[1] - 2.2, EAST] }, target: 'npc:harin', on: { talk: 'harin' }, reward: { xp: 20 },
      talk: { harin: [
        { who: 'harin', text: '어, 혹시 신입생이야? 나도! 아는 사람이 하나도 없어서 떨렸는데.' },
        { who: 'harin', text: ({ dept }) => `나는 채명석이야. ${dept} 26학번! 너는?` },
        { choice: [
          { label: '나도 같은 과야. 반가워!', bond: { harin: 2 }, lines: [{ who: 'harin', text: '진짜? 다행이다! 앞으로 같이 다니자.' }] },
          { label: '(어색하게) 아… 응, 안녕', bond: { harin: 1 }, lines: [{ who: 'harin', text: '하하, 나도 엄청 떨려. 그래도 같은 과라니 반갑다!' }] },
        ] },
        { who: 'harin', text: '우리 입학 기념으로 같이 사진 찍을래? 학생회 선배가 찍어 준대.' },
      ] },
      cine: photoCine,
      after: [{ who: 'harin', text: '잘 나왔다! 이제 들어가자. 곧 입학식 시작이래.' }],
    },
    {
      id: 'hall', title: '대강당 입학식',
      goal: '[대강당] 정문으로 들어가 입학식에 참석하세요',
      cast: { senior: SENIOR }, target: [DOOR[0] - 0.6, DOOR[1]], on: { near: DOOR }, reward: { xp: 40 },
      cine: ceremonyCine,
      after: [
        { who: 'harin', text: '입학식 끝! 참, 아까 옆자리랑 뒷자리 친구들도 우리 과래.' },
        { who: 'jungin', text: '안녕! 나는 정인이야. 아까 응원단 나올 때 제일 신나 보이던데?' },
        { who: 'dakyung', text: '나는 윤다경. 우리 과 단톡방 만들었으니까 들어와!' },
        { who: 'me', text: '좋아! 다들 반가워.' },
        { who: 'harin', text: '오늘 학생증부터 받아야 한대. 대학본부로 같이 가 보자!' },
      ],
      bond: { jungin: 1, dakyung: 1 },
      done: ({ g }) => g.chat.join(), // 다경이 만든 우리 과 단톡방 (chat.js)
      learn: { text: '대강당은 1,100석 규모로 입학식, 졸업식 같은 큰 행사가 열려요 (학교 시설 대관 안내).' },
    },
  ],
};
