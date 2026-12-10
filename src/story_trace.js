// 1918년의 흔적 (서브 퀘스트 trace1918, 사용자 2026-12-06 아이디어 "1,2,3 다 좋아", 2026-12-10 "넣어줘"):
//   박물관 학예사가 다음 장소를 게임 화면으로 찍은 사진을 단서로 준다. 사진 속 장소(그 장소 원 안)에 서면 다음 단서가 열린다.
//   박물관 → 경농관 → 자작마루 → 박물관. 단서 사진은 그 건물 앞 정한 자리에서 한낮 빛으로 찍어(snap) 이 판에만 둔다
//   (저장하지 않는다. 다시 불러오면 단서 창에서 다시 찍는다). 길 안내는 처음 박물관까지만, 단서 장소는 사진을 보고 찾고 어려우면 '길 안내 받기'
//   사실과 출처 (2026-12-10 확인. 판본마다 엇갈리는 서울산업대학 연도(1973/1974)는 뺐다):
//   - 1918년 경성공립농업학교 개교, 1956 서울농업대학, 1981 서울시립대학, 1987 서울시립대학교:
//     한국민족문화대백과 https://encykorea.aks.ac.kr/Article/E0028021 , 위키백과 https://ko.wikipedia.org/wiki/서울시립대학교 (박물관 1984년 개관도)
//   - 1937년 청량리동에서 전농동으로 옮기며 본관(경농관)과 교사(교실 건물)를 지음, 교사 오른편이 1984년에 연 박물관, '경농관' = '경성공립농업학교 본관',
//     2020년 서울시 등록문화재 제5호 '서울시립대학교 구 본관 및 교사':
//     https://dh.aks.ac.kr/~heritage/wiki/index.php/서울시립대학교_구_본관_및_교사 , https://www.ddm.go.kr/tour/contents.do?key=2224
//   - 자작마루 = 1937년 대강당(연극·공연·세미나), 2001년 이름 공모(지을 때 둘레에 자작나무가 많았다), 2012년 외벽 칠을 벗겨 빨간 벽돌로,
//     2020년 서울시 등록문화재 제6호 '서울시립대학교 구 강당':
//     https://dh.aks.ac.kr/~heritage/wiki/index.php/서울시립대학교_구_강당 , https://www.ddm.go.kr/tour/contents.do?key=2225
import * as THREE from 'three';
import { SIDE_QUESTS } from './content.js';
import { capture } from './photo.js';
import { faceTo } from './story_mt.js';
import { stranger } from './story_club.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const say = async (g, lines) => { $('st-sub').classList.remove('hidden'); await g.story.runLines(lines); $('st-sub').classList.add('hidden'); };
const frames = (n) => new Promise((ok) => { const f = () => (--n > 0 ? requestAnimationFrame(f) : ok()); requestAnimationFrame(f); });
const CUR = '학예사', CARD = '사진 뒷면';
const stepOf = (g) => g.s.flags.trace1918 || 0; // 0 학예사 전 · 1~3 단서 사진 1~3을 들고 찾는 중 · 4 끝

// 단서 장소와 사진 자리: eye 에서 look 을 본다 ([x, z], 북쪽이 -z), up = 보는 곳 높이 (땅 위 m)
//   1 경농관: 가운데 현관(흰 기둥 둘 차양, building_overrides 경농관 '_가운데현관')을 북서쪽 남북 보도(x -263) 가에서 비스듬히
//   2 자작마루: 서쪽 박공과 화강석 현관을 서쪽 판석 진입로(rest.js JAJAK_WALK, z 23.9 ~ 27.3) 위에서
//   3 박물관: 서쪽 박공 현관과 '박물관' 이름판을 서쪽 마당 북서쪽에서 (building_overrides 박물관 '_사진': 위키미디어 사진을 찍은 쪽)
const STOPS = [null,
  { icon: '🌱', name: '경농관', sub: '1937년 · 옛 본관', eye: [-262, -6], look: [-253.2, 6.2], up: 2.6 },
  { icon: '🪵', name: '자작마루', sub: '1937년 · 옛 대강당', eye: [-191, 25.6], look: [-173.7, 26.3], up: 4.0 },
  { icon: '🏺', name: '박물관', sub: '1937년 · 옛 교실 건물', eye: [-262, -14], look: [-250.2, -7.2], up: 2.4 },
];
// 단서 장소를 찾으면 읽는 사진 뒷면 (학예사가 적어 둔 글)
const NOTES = [null,
  ['경농관은 1937년에 학교 본관으로 지은 건물이에요.', '\'경농관\'이라는 이름은 \'경성공립농업학교 본관\'에서 따왔어요.', '2020년에 박물관 건물과 함께 서울시 등록문화재가 됐어요.'],
  ['자작마루는 1937년에 대강당으로 지은 건물이에요. 연극과 공연, 세미나가 열렸어요.', '이름은 2001년에 공모로 정했어요. 지을 때 둘레에 자작나무가 많았대요.',
    '2012년 공사 때 칠을 벗겨 원래의 빨간 벽돌을 되살렸어요. 2020년에 서울시 등록문화재가 됐어요.'],
];
const SHOTS = []; // 찍은 단서 사진 (JPEG dataURL), 번호 = 단서 번호

// 사진 자리 (눈높이 1.65m). 눈 자리가 담·화단에 막혀 있으면 보는 쪽으로 1m씩 다가간다
function view(g, S) {
  const W = g.world, [lx, lz] = S.look, L = Math.hypot(lx - S.eye[0], lz - S.eye[1]);
  let [x, z] = S.eye;
  for (let i = 0; i < 6 && W.isBlocked(x, z, 0.4); i++) { x += (lx - S.eye[0]) / L; z += (lz - S.eye[1]) / L; }
  return { eye: V(x, W.groundAt(x, z) + 1.65, z), look: V(lx, W.groundAt(lx, lz) + S.up, lz) };
}
// 사진 자리와 건물 사이 나무를 잠깐 치운다 (배봉산 정상 연출과 같은 방법, seoulview.js clearView). 되돌리는 함수를 돌려준다
const clearTrees = (g, { eye, look }) => { const a = Math.atan2(look.z - eye.z, look.x - eye.x); return g.peakView.clearView(eye.x, eye.z, a, a, Math.hypot(look.x - eye.x, look.z - eye.z) + 2); };

// 단서 사진 찍기: 연출 안에서 화면이 검을 때 부른다. 한낮 빛, 나무는 치우고 나·세트는 숨긴 채 그 자리 카메라로 한 장 (photo.js capture: 가운데 4:3).
//   세로 화면이면 4:3 으로 자른 띠만 남아 확대돼 보여서, 찍는 동안만 화각을 넓혀 사진의 세로 화각을 60°로 맞춘다
async function snap(g, k) {
  const D = g.cine, cam = g.cam.camera, v = view(g, STOPS[k]), undo = clearTrees(g, v);
  const hour = g.viewHour, fov = cam.fov, me = g.player.obj.visible, set = D.set, A = innerWidth / innerHeight;
  g.viewHour = 13; g.lightFocus = v.look; g.player.obj.visible = false; if (set) set.visible = false; // 그림자는 내 둘레 70m만 그려서 찍는 곳으로 옮긴다 (main.js)
  cam.fov = A >= 4 / 3 ? 60 : 2 * Math.atan(Math.tan(Math.PI / 6) / (A * 0.75)) * 180 / Math.PI; cam.updateProjectionMatrix();
  D.frame(v.eye, v.look);
  await frames(3); // 빛(main.js lighting)·하늘·건물이 새 자리와 시각으로 한 번 그려진 뒤
  SHOTS[k] = capture(g).toDataURL('image/jpeg', 0.85);
  cam.fov = fov; cam.updateProjectionMatrix();
  g.viewHour = hour; g.lightFocus = null; g.player.obj.visible = me; if (set) set.visible = true;
  undo();
}

// 대화 카메라: 듣는 사람(나) 어깨 너머로 말하는 사람을 본다 (story.js frame 과 같은 자리 잡기, 둘 다 막히면 옆에서 넓게). [카메라 자리, 보는 곳]
export function talkShot(g, spk, lis) {
  const W = g.world, fwd = V(lis.x - spk.x, 0, lis.z - spk.z).normalize(), side = V(-fwd.z, 0, fwd.x), look = spk.clone().lerp(lis, 0.2);
  for (const sgn of [1, -1]) {
    const c = lis.clone().addScaledVector(fwd, 2.0).addScaledVector(side, 1.05 * sgn).setY(lis.y + 0.25), hit = W.isBlocked(c.x, c.z, 0.3);
    if (!(hit && !hit.water && c.y < hit.top + 0.5) && c.y > W.terrain.heightAt(c.x, c.z) + 0.4) return [c, look];
  }
  return [spk.clone().lerp(lis, 0.5).addScaledVector(side, 4).setY(spk.y + 2.5), look];
}

// 박물관 현관 앞에서 학예사와 말하기: 학예사는 문 앞(장소 자리), 나는 문에서 바깥쪽으로 2.4m (막혀 있으면 내 자리 그대로)
async function curator(g, caption, lines) {
  const D = g.cine, W = g.world, P = g.placeById.museum, [sx, sz] = P.spot;
  const door = (W.entrances || []).filter((e) => e.name === P.b && !e.deck).sort((a, b) => Math.hypot(a.x - sx, a.z - sz) - Math.hypot(b.x - sx, b.z - sz))[0];
  const L = door ? Math.hypot(sx - door.x, sz - door.z) : 0, nx = L ? (sx - door.x) / L : -1, nz = L ? (sz - door.z) / L : 0;
  let px = sx + nx * 2.4, pz = sz + nz * 2.4;
  if (W.isBlocked(px, pz, 0.4)) { px = g.player.pos.x; pz = g.player.pos.z; }
  D.begin({});
  await D.fade(true, { ms: 600 });
  const cur = stranger(1918, { x: sx, y: W.groundAt(sx, sz), z: sz }); faceTo(cur, px, pz);
  const grp = new THREE.Group(); grp.name = '1918년의 흔적 · 박물관 학예사 (세트)'; grp.add(cur.root);
  D.setPiece(grp);
  g.player.place(px, pz, Math.atan2(sx - px, sz - pz));
  D.frame(...talkShot(g, V(sx, W.groundAt(sx, sz) + 1.5, sz), V(px, g.player.pos.y + 1.5, pz)));
  await D.fade(false, { ms: 800 });
  await D.caption(caption[0], { sub: caption[1], ms: 2000 });
  await say(g, lines);
}

// 1) 박물관: 학예사가 개교와 1937년 이야기를 하고 첫 단서 사진(경농관)을 준다
async function intro(g) {
  const D = g.cine, s = g.s;
  await curator(g, ['🏺 서울시립대학교 박물관', '학예사의 부탁'], [
    { who: CUR, text: '어서 와요. 박물관 학예사예요. 우리 학교의 옛 흔적을 같이 찾아볼래요?' },
    { who: CUR, text: '우리 학교는 1918년에 경성공립농업학교로 문을 열었어요.' },
    { who: CUR, text: '처음엔 청량리동에 있다가 1937년에 이곳 전농동으로 옮겨 왔어요. 그때 지은 건물이 지금도 캠퍼스에 남아 있어요.' },
    { who: CUR, text: '그 건물을 찍은 사진을 줄게요. 사진 속 장소를 찾아가 서면 다음 사진이 열려요.' },
    { who: CUR, text: '사진 뒷면에는 그 건물 이야기를 적어 뒀어요.' },
    { who: 'me', text: '좋아요, 찾아볼게요!' }]);
  await D.fade(true, { ms: 600 });
  s.flags.trace1918 = 1;
  await snap(g, 1);
  D.end();
  g.advance(20);
  if (g.dest?.side === 'trace1918') g.clearDest(); // 단서 장소는 사진을 보고 찾는다
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 600 });
  clueModal(g, 1);
}
// 2) 단서 장소: 사진을 찍은 자리에서 그 건물을 보고 사진 뒷면을 읽은 뒤 다음 단서 사진을 받는다
async function found(g, k) {
  const D = g.cine, s = g.s, S = STOPS[k], v = view(g, S);
  D.begin({});
  await D.fade(true, { ms: 600 });
  const undo = clearTrees(g, v);
  g.player.obj.visible = false;
  D.frame(v.eye, v.look);
  await D.fade(false, { ms: 800 });
  await D.caption(`${S.icon} ${S.name}`, { sub: S.sub, ms: 2000 });
  await say(g, [{ who: 'me', text: '(사진 속 그 건물이다!)' }, ...NOTES[k].map((text) => ({ who: CARD, text }))]);
  await D.fade(true, { ms: 600 });
  s.flags.trace1918 = k + 1;
  await snap(g, k + 1);
  undo();
  D.end();
  g.advance(10);
  if (g.dest?.side === 'trace1918') g.clearDest();
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 600 });
  clueModal(g, k + 1);
}
// 3) 다시 박물관: 학예사가 박물관 건물과 학교 이름이 바뀐 이야기로 마무리한다. 경험치는 퀘스트 완료(game.completeSide)에서
async function finale(g) {
  const D = g.cine, s = g.s;
  await curator(g, ['🏺 박물관', STOPS[3].sub], [
    { who: CUR, text: '다 찾았네요! 경농관, 자작마루, 그리고 이 박물관까지요.' },
    { who: CUR, text: '이 박물관 건물도 1937년에 교실로 지은 건물이에요. 1984년에 박물관으로 문을 열었어요.' },
    { who: CUR, text: '학교 이름도 여러 번 바뀌었어요. 1956년에 서울농업대학, 그 뒤에 서울산업대학이 됐어요.' },
    { who: CUR, text: '1981년에 서울시립대학, 1987년에 지금의 서울시립대학교가 됐어요.' },
    { who: CUR, text: '오늘 본 세 건물은 1937년부터 지금까지 캠퍼스를 지켜 왔어요. 수고했어요!' },
    { who: 'me', text: '(늘 지나치던 건물이 오늘은 조금 달라 보인다.)' }]);
  await D.fade(true, { ms: 600 });
  s.flags.trace1918 = 4; // 다음 퀘스트 확인(checkQuest)에서 서브 퀘스트 완료
  D.end();
  g.advance(20);
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 600 });
}
// 서브 퀘스트 장소에 닿으면 (game.sideArrive): 지금 칸에 맞는 장면
export function runTrace(g) {
  const k = stepOf(g);
  if (g.cine.playing) return;
  if (k === 0) intro(g);
  else if (k === 3) finale(g);
  else if (k < 3) found(g, k);
}

// 단서 창: 사진, 길 안내 받기, 그만두기. 사진이 없으면(다시 불러온 판) 다시 찍는 단추
function clueModal(g, k) {
  const url = SHOTS[k], q = SIDE_QUESTS.find((o) => o.id === 'trace1918');
  const img = url ? `<img src="${url}" alt="단서 사진 ${k}" style="display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px">` : '';
  g.modal(`🔎 1918년의 흔적 · 단서 ${k}/3`, `${img}<p style="margin-top:10px">사진 속 장소를 찾아가 그 앞에 서 보세요. 다음 단서가 열려요.</p>`
    + `<p class="muted small">찾기 어려우면 '길 안내 받기'를 눌러요. 사진은 퀘스트 보기(Q)에서 이 퀘스트를 누르면 다시 볼 수 있어요.</p>`, [
    url ? { label: '찾으러 가기', cls: 'primary' } : { label: '📷 단서 사진 보기', cls: 'primary', onClick: () => reshoot(g, k) },
    { label: '길 안내 받기', onClick: () => { const d = g.sideDest(q); if (d) g.setDest(d); } },
    { label: '그만두기', onClick: () => { g.s.sideOn = null; if (g.dest?.side === q.id) g.clearDest(); g.refreshHUD(); } },
  ]);
}
async function reshoot(g, k) {
  const D = g.cine;
  if (D.playing) return;
  D.begin({ bars: false });
  await D.fade(true, { ms: 400 });
  await snap(g, k);
  D.end();
  await D.fade(false, { ms: 400 });
  clueModal(g, k);
}
// 서브 퀘스트 창 대신 (game.openSide): 단서를 들고 있으면 단서 창을 열고 true
export function traceOpen(g) {
  const k = stepOf(g);
  if (k < 1 || k > 3) return false;
  clueModal(g, k);
  return true;
}
