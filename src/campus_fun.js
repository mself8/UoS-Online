// 캠퍼스 곳곳 작은 장면 넷 (1~3: 사용자 2026-12-09 피드백 아이디어 '장소', "다 좋아"):
//   1) 100주년 기념관 매 벽화(이루매): 올려다보면 벽에서 떨어져 나와 하늘로 날아오른다. 끝나면 벽화는 그대로
//   2) 하늘못 물고기 잡기: 물가에서 잉어를 손으로 잡는 타이밍 놀이 (meetup.js gauge). 잡으면 바로 놓아준다
//   3) 밤 화장실: 밤에 강의 건물 앞을 지나면 동기가 화장실이 급한데 자기 학생증은 강화(건물 출입 등록)를 안 해서 문이 안 열린다며 내 학생증을 빌린다.
//      내 학생증이 강화돼 있으면(flags.idPlus, idcard.js) 문이 열리고, 아니면 둘 다 못 들어가 동기가 강화하는 곳(대학본부 지하 1층 경비종합상황실)을 알려 준다
//      (사용자 "강화를 해야 된다는 인식을 주기 위해"). 처음 한 번, 그때 못 열었으면 강화한 뒤에 한 번 더
//   밤 6시가 넘으면 강화한 학생증으로만 건물에 들어간다는 이야기는 에브리타임 자유게시판 글을 읽고 정함 (원문은 옮기지 않음)
//   4) 하늘못(배봉탕) 수영 (사용자 2026-12-10 "배봉탕에서 수영하기, 낚시하기 퀘스트도 넣어줘 (다만 주의문구를 띄어주는데 현실에서는 하면 안된다라는 경고 메세지도 같이)"):
//      물에 뛰어들어 가운데까지 갔다 오기 (팔이 물에 닿을 때 누르기, 왼팔·오른팔 번갈아. meetup.js gauge). 가운데에서 경비 아저씨 호루라기, 흠뻑 젖어 나온다.
//      수영과 2) 물고기 잡기는 장면 맨 앞에 같은 경고 카드(pondWarn)를 띄운다
import * as THREE from 'three';
import { hawkCanvas } from './wallart.js';
import { gauge } from './meetup.js';
import { person, faceTo } from './story_mt.js';
import { CAST } from './story_freshman.js';
import { pointInPoly, closestOnPoly } from './world.js';
import { wait, ss } from './cine.js';
import { islandPts, FLOATS } from './pond.js';
import { SLABS } from './bridges.js'; // 물 위 갈대 덩이 (수영 길이 지나가지 않게)

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? a : b; }; // 받침 있으면 a
const say = async (st, lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
// meetup.js gauge 가 쓰는 자리: 술자리(runMeetup)가 처음에 만든다. 술자리 전에 와도 되게 같은 모양으로 만든다
const gameBox = () => { if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>'); };
// 하늘못 경고 카드: 수영·물고기 잡기 장면 맨 앞, 검게 덮인 화면 가운데 큰 글 (cine caption). 누를 것 없이 3초쯤이라 할 때마다 띄운다
const POND_WARN = {
  swim: '하늘못은 수영하는 곳이 아니에요. 바닥이 미끄럽고 물이 깨끗하지 않아 다칠 수 있어요',
  fish: '물가 돌이 미끄럽고 물이 깨끗하지 않아 다칠 수 있어요. 잉어는 눈으로만 봐 주세요',
};
const pondWarn = (D, kind) => D.caption('⚠️ 현실에서는 하면 안 돼요', { sub: POND_WARN[kind], ms: 2800 });

// ------------------------------------------------------------ 1) 이루매 벽화
export async function runHawk(g) {
  const D = g.cine, s = g.s, st = g.story;
  const wall = g.scene.getObjectByName('hawk-mural');
  if (D.playing || !wall) return;
  wall.geometry.computeBoundingBox(); wall.updateWorldMatrix(true, false);
  const bb = wall.geometry.boundingBox, c = bb.getCenter(V(0, 0, 0)).applyMatrix4(wall.matrixWorld), size = bb.getSize(V(0, 0, 0));
  const [nx, nz] = wall.userData.n, H = size.y, Wd = Math.hypot(size.x, size.z);
  const tx = -nz, tz = nx; // 벽을 따라가는 방향
  D.begin({});
  await D.fade(true, { ms: 600 });
  // 벽에서 떨어져 나온 매: 같은 그림을 한 장 더 그려 날개처럼 폭을 줄였다 늘였다 한다
  const tex = new THREE.CanvasTexture(hawkCanvas()); tex.colorSpace = THREE.SRGBColorSpace;
  const bird = new THREE.Mesh(new THREE.PlaneGeometry(Wd, H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false }));
  const grp = new THREE.Group(); grp.name = '날아오르는 이루매'; grp.add(bird);
  grp.visible = false;
  D.setPiece(grp);
  const ex = c.x + nx * H * 1.9 + tx * H * 0.4, ez = c.z + nz * H * 1.9 + tz * H * 0.4, eye = V(ex, g.world.groundAt(ex, ez) + 1.7, ez); // 땅에서 올려다본다
  g.player.obj.visible = false;
  D.frame(eye, c);
  await D.fade(false, { ms: 800 });
  await D.caption('100주년 기념관 · 이루매 벽화', { sub: '서울시립대 상징, 장산곶매', ms: 1800 });
  await say(st, [{ who: 'me', text: '(벽에 그려진 매가… 방금 날개를 움직인 것 같은데?)' }]);
  // 날아오르기: 벽에서 나와(0~1초) 기념관 위로 빙글 돌며 올라간다(1~5초). 카메라는 따라 올려다본다
  wall.visible = false; grp.visible = true;
  let t = 0;
  const pos = V(0, 0, 0), look = c.clone();
  D.tick = (dt) => {
    t += dt;
    const out = Math.min(1, t) * H * 0.6 + Math.max(0, t - 1) * H * 0.5, up = Math.max(0, t - 0.8) ** 1.5 * H * 0.35, sw = Math.sin(Math.max(0, t - 1) * 1.6) * H * 0.8;
    pos.set(c.x + nx * out + tx * sw, c.y + up, c.z + nz * out + tz * sw);
    grp.position.copy(pos);
    grp.lookAt(eye);
    bird.scale.set(0.55 + 0.45 * Math.abs(Math.cos(t * (t < 1 ? 4 : 7))), 1, 1); // 날갯짓
    look.lerp(pos, Math.min(1, dt * 2.5));
  };
  D.frame(eye, () => look);
  D.shake(0.15);
  await wait(900);
  D.shake(0);
  await D.caption('이루매가 날아올랐다!', { ms: 2600 });
  await wait(900);
  await D.fade(true, { ms: 700 });
  D.tick = null; grp.visible = false; wall.visible = true;
  D.frame(eye, c);
  await D.fade(false, { ms: 700 });
  await say(st, [{ who: 'me', text: '…어? 벽화는 그대로네. 잘못 봤나?' }]);
  await D.fade(true, { ms: 500 });
  D.end();
  await D.fade(false, { ms: 500 });
  const first = s.flags.hawk == null;
  s.flags.hawk = g.day;
  if (first) g.gainXP(15);
  g.toast(`🦅 100주년 기념관 벽화의 이루매가 날아올랐다 (봤다는 사람은 나뿐…)${first ? ' · 경험치 +15' : ''}`, 'good');
  g.emit('action', { type: 'hawk' });
  g.refreshHUD(); g.save();
}

// ------------------------------------------------------------ 2) 하늘못 물고기 잡기
function koi(color) {
  const grp = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), m); body.scale.set(1, 0.55, 2.6); grp.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 8), m); tail.rotation.x = Math.PI / 2; tail.position.z = -0.33; grp.add(tail);
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), new THREE.MeshLambertMaterial({ color: '#f6f2ea' })); spot.scale.set(1, 0.5, 1.6); spot.position.set(0, 0.03, 0.06); grp.add(spot);
  return grp;
}
export async function runFish(g) {
  const D = g.cine, s = g.s, st = g.story;
  const pond = g.world.waters?.find((w) => w.name === '하늘못');
  if (D.playing || !pond) return;
  // 물속 자리: 나에게서 못 가운데 쪽으로 2.5m (물 밖이면 가운데 쪽으로 더)
  const p = g.player.pos;
  const cx = pond.pts.reduce((a, q) => a + q[0], 0) / pond.pts.length, cz = pond.pts.reduce((a, q) => a + q[1], 0) / pond.pts.length;
  const L = Math.hypot(cx - p.x, cz - p.z) || 1, ux = (cx - p.x) / L, uz = (cz - p.z) / L;
  let r = 2.5;
  while (r < L && !pointInPoly(p.x + ux * r, p.z + uz * r, pond.pts)) r += 0.5;
  const W = V(p.x + ux * (r + 0.8), pond.level, p.z + uz * (r + 0.8));
  D.begin({});
  await D.fade(true, { ms: 500 });
  await pondWarn(D, 'fish');
  g.player.obj.visible = false;
  const grp = new THREE.Group(); grp.name = '하늘못 잉어';
  const fish = ['#e8692c', '#f0a23a', '#d94a2a'].map((col) => { const f = koi(col); grp.add(f); return f; });
  D.setPiece(grp);
  let t = 0, jump = -1;
  D.tick = (dt) => {
    t += dt;
    fish.forEach((f, i) => {
      const a = t * (0.6 + i * 0.15) + i * 2.1, R = 0.7 + i * 0.25;
      f.position.set(W.x + Math.cos(a) * R, W.y - 0.015, W.z + Math.sin(a) * R); // 등이 물 위로 살짝 (물은 반투명)
      f.rotation.set(0, -a, 0); // 원을 따라 앞으로
      f.children[1].rotation.y = Math.sin(t * 9 + i) * 0.4; // 꼬리
      if (i === 0 && jump >= 0 && t - jump < 0.9) { const k = (t - jump) / 0.9; f.position.y = W.y + Math.sin(k * Math.PI) * 0.6; f.rotation.z = k * Math.PI; } // 펄쩍 (끝나면 다시 헤엄)
    });
  };
  D.frame(V(p.x - ux * 0.6, W.y + 2.3, p.z - uz * 0.6), W);
  await D.fade(false, { ms: 700 });
  await D.caption('하늘못', { sub: '물속에 잉어 몇 마리가 어른거린다', ms: 1600 });
  await say(st, [{ who: 'me', text: '(손 뻗으면 닿을 것 같은데… 한번 잡아 볼까?)' }]);
  gameBox();
  let got = 0;
  for (let i = 0; i < 3 && !got; i++) {
    const z0 = 0.35 + Math.random() * 0.4;
    const v = await gauge({ title: `🐟 잉어 잡기 ${i + 1}/3`, hint: g.input.isTouch ? '잉어가 손 앞에 올 때 화면을 누르세요' : '잉어가 손 앞에 올 때 Space · Enter', ms: 1700,
      zone: [z0, z0 + 0.13], left: '멀리', mid: '손 앞!', right: '지나감' });
    if (v >= z0 && v <= z0 + 0.13) got = 1;
    else { g.toast(['💦 첨벙! 물만 튀었다', '💦 손끝을 스치고 쏙 빠져나갔다', '💦 소매만 젖었다…'][i], ''); await wait(400); }
  }
  if (got) {
    jump = t;
    await wait(950);
    await say(st, [{ who: 'me', text: '잡았다!! …미끌미끌해. 미안, 바로 놓아줄게!' }]);
    await D.caption('첨벙—', { sub: '잉어는 아무 일 없었다는 듯 헤엄쳐 갔다', ms: 1600 });
  } else await say(st, [{ who: 'me', text: '잉어가 나보다 훨씬 빠르네… 다음에 다시 와야지.' }]);
  await D.fade(true, { ms: 500 });
  D.end();
  await D.fade(false, { ms: 500 });
  const first = got && s.flags.fishDay !== g.day;
  if (got) s.flags.fishDay = g.day;
  if (first) g.gainXP(10);
  g.toast(got ? `🐟 하늘못 잉어를 잡았다가 놓아줬어요${first ? ' · 경험치 +10' : ''}` : '🐟 오늘은 잉어가 이겼다', got ? 'good' : '');
  g.emit('action', { type: 'fish', got: !!got });
  g.advance(10);
  g.refreshHUD(); g.save();
}

// ------------------------------------------------------------ 3) 밤 화장실 (학생증 강화)
let looT = 0;
export function looTick(g, dt) {
  if ((looT += dt) < 1) return; // 1초에 한 번 본다
  looT = 0;
  const s = g.s, f = s.flags.nightLoo, h = g.hour;
  if (f && (f.ok || !s.flags.idPlus || g.day - f.day < 3)) return; // 처음 한 번, 못 열었으면 강화한 뒤 한 번 더
  if (!s.chat || !(h >= 21 || h < 4) || g.cineOpen || g.modalOpen || g.mapOpen || g.overlayOpen || g.story.busy || g.chat.busy || g.chat.on || g.photo.on || g.player.riding) return;
  const P = g.nearPlaces.find((o) => o.b && o.actions?.some((a) => a.type === 'lecture'));
  if (!P) return;
  const pp = g.player.pos, names = [].concat(P.b);
  const door = (g.world.entrances || []).filter((e) => names.includes(e.name) && !e.deck).map((e) => [e, Math.hypot(e.x - pp.x, e.z - pp.z)]).sort((a, b) => a[1] - b[1])[0];
  if (!door || door[1] > 14) return;
  runLoo(g, P, door[0]);
}
async function runLoo(g, P, e) {
  const D = g.cine, s = g.s, st = g.story, A = g.chat.friend(), ok = !!(s.flags.idPlus && s.inv.idcard), y = g.world.groundAt(e.x, e.z);
  const bld = [].concat(P.b)[0];
  s.flags.nightLoo = { day: g.day, ok }; // 먼저 적는다 (장면이 끝나 화면이 밝아지는 동안 looTick 이 또 부르지 않게)
  D.begin({});
  await D.fade(true, { ms: 500 });
  // 문 앞: 동기는 문 바로 앞에서 동동, 나는 조금 뒤 (문 = e, 바깥쪽 = n)
  const tx = -e.nz, tz = e.nx;
  const mate = person(CAST[A].look, { x: e.x + e.nx * 0.9 + tx * 0.5, y, z: e.z + e.nz * 0.9 + tz * 0.5 });
  faceTo(mate, e.x + e.nx * 2.2, e.z + e.nz * 2.2);
  const grp = new THREE.Group(); grp.name = '밤 화장실 동기'; grp.add(mate.root);
  D.setPiece(grp);
  const me = [e.x + e.nx * 2.2 - tx * 0.3, e.z + e.nz * 2.2 - tz * 0.3];
  g.player.place(me[0], me[1], Math.atan2(e.x - me[0], e.z - me[1]));
  const eye = V(e.x + e.nx * 5.2 + tx * 2.6, y + 1.75, e.z + e.nz * 5.2 + tz * 2.6), look = V(e.x + e.nx * 1.3, y + 1.15, e.z + e.nz * 1.3);
  D.frame(eye, look);
  let t = 0;
  D.tick = (dt) => { t += dt; mate.root.position.y = y + Math.abs(Math.sin(t * 9)) * 0.05; }; // 발 동동
  await D.fade(false, { ms: 700 });
  await D.caption(`${bld} 앞`, { sub: `밤 ${g.timeText()}`, ms: 1500 });
  const nm = s.name.slice(-2);
  await say(st, [{ who: A, text: `어, ${nm}${josa(nm, '아', '야')}! 마침 잘 왔다 ㅠㅠ 나 화장실 너무 급한데 문이 안 열려…` },
    { who: A, text: '밤엔 강화한 학생증으로만 건물에 들어갈 수 있대. 난 강화를 안 했거든. 네 학생증 좀 찍어 줄 수 있어?' }]);
  const card = !!s.inv.idcard;
  $('st-sub').classList.remove('hidden'); // 고르기 단추는 자막 칸 안에 뜬다
  await st.ask([{ label: ok ? '🪪 내 학생증 찍어 줄게!' : card ? '🪪 일단 찍어 볼게…' : '🪪 나 아직 카드 학생증이 없는데…' }]);
  $('st-sub').classList.add('hidden');
  D.tick = null; mate.root.position.y = y;
  if (ok) {
    await D.caption('삑— 철컥', { sub: '문이 열렸다', ms: 1300 });
    await say(st, [{ who: A, text: '살았다!! 고마워, 진짜 은인이야 ㅠㅠ 나도 내일 바로 강화하러 간다!' }]);
    const x0 = mate.root.position.x, z0 = mate.root.position.z;
    faceTo(mate, e.x - e.nx, e.z - e.nz);
    await D.tween(900, (k) => { mate.root.position.x = x0 + (e.x - e.nx * 0.6 - x0) * k; mate.root.position.z = z0 + (e.z - e.nz * 0.6 - z0) * k; });
    mate.root.visible = false;
  } else {
    if (card) await D.caption('삐빅—', { sub: '출입 권한이 없는 카드입니다', ms: 1500 });
    await say(st, [{ who: A, text: card ? '헐, 너도 강화 안 했구나 ㅋㅋㅋ 우리 둘 다 망했다' : '헐, 카드가 있어야 찍지 ㅠㅠ 우리 둘 다 망했다' },
      { who: A, text: '학생증 강화는 대학본부 지하 1층 경비종합상황실에서 해 준대. 카드 학생증을 등록하면 밤에도 건물에 들어갈 수 있어. 내일 같이 가자!' },
      { who: A, text: '일단 도서관으로 뛰자! 거긴 모바일 학생증 QR로 들어갈 수 있어!' }]);
  }
  await D.fade(true, { ms: 600 });
  D.end();
  await D.fade(false, { ms: 600 });
  g.story.bond({ [A]: 1 });
  if (ok) g.gainXP(15);
  const an = CAST[A].name.slice(-2);
  g.toast(ok ? `🪪 강화한 학생증 덕분에 ${an}${josa(an, '이', '가')} 살았다 · 경험치 +15` : '🪪 밤에 건물에 들어가려면 학생증 강화(건물 출입 등록)! 대학본부 지하 1층 경비종합상황실', ok ? 'good' : '');
  g.refreshHUD(); g.save();
}

// ------------------------------------------------------------ 4) 하늘못 수영
// 경비 아저씨: 남색 근무복과 모자 (모자 색은 inner, figure.js 머리 4). 정한 사람이 아니라 지나가던 경비 아저씨
const GUARD = { shirt: '#2b3a52', inner: '#1f2738', pants: '#23272e', hair: '#1d1a19', hairStyle: 4, outer: 2, shoe: '#1c1d20', bag: null };
// 헤엄칠 때 몸: 앞으로 LEAN 만큼 눕혀 어깨가 수면에 닿고 머리만 물 위 (머리 가운데 = 수면 + HEAD_UP). 수면은 불투명도 0.9 라 물속 몸은 거의 안 보인다
const LEAN = 1.2, HEAD = 1.655, HEAD_UP = 0.12; // HEAD: 머리 가운데 높이 (figure.js HEAD_Y)
const MISS = ['💦 허우적! 박자를 놓쳤다', '💦 물을 한 모금 먹었다', '💦 첨벙첨벙… 제자리다'];

// 헤엄칠 길: 물에 드는 자리 E → 돌아설 자리 T (가운데 쪽으로 트인 거리의 절반, 2.5 ~ 7.5m).
//   내 자리에서 둘레 24쪽을 재서, 가까이 물에 들 수 있고(7m 안) 막힘 없이 멀리 트인 쪽. 물가·섬에서 떨어지고 흰 원반과 물 위 다리 판 밑은 피한다
//   (섬 동쪽 좁은 물길 앞이나 다리 위에서도 트인 쪽으로 뛰어든다)
function swimPath(g, pond) {
  const W = g.world, p = g.player.pos, L = pond.level, isl = islandPts();
  const ok = (x, z) => pointInPoly(x, z, pond.pts) && closestOnPoly(x, z, pond.pts).d > 0.7 && !pointInPoly(x, z, isl) && closestOnPoly(x, z, isl).d > 1.2
    && FLOATS.every(([u, v]) => Math.hypot(x - u, z - v) > 1.4) && SLABS.every((S) => Math.hypot(x - S.x, z - S.z) > Math.max(S.w, S.d) / 2 + 0.8) && W.groundAt(x, z, L) < L;
  let best = null;
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12, ux = Math.sin(a), uz = Math.cos(a);
    let r0 = 0.5;
    while (r0 < 7 && !ok(p.x + ux * r0, p.z + uz * r0)) r0 += 0.25;
    if (r0 >= 7) continue;
    let r1 = r0;
    while (r1 - r0 < 16 && ok(p.x + ux * (r1 + 0.5), p.z + uz * (r1 + 0.5))) r1 += 0.5;
    const sc = Math.min(12, r1 - r0) - r0 * 0.8; // 12m 넘게 트였으면 가까이 드는 쪽
    if (r1 - r0 >= 3.5 && (!best || sc > best.sc)) best = { sc, ux, uz, r0, run: r1 - r0 };
  }
  if (!best) return null;
  const { ux, uz, r0, run } = best, e = r0 + 0.5, d = Math.min(7.5, Math.max(2.5, run / 2));
  return { ux, uz, E: [p.x + ux * e, p.z + uz * e], T: [p.x + ux * (e + d), p.z + uz * (e + d)] };
}

export async function runSwim(g) {
  const D = g.cine, s = g.s, st = g.story, W = g.world;
  const pond = W.waters?.find((w) => w.name === '하늘못');
  if (D.playing || !pond) return;
  const path = swimPath(g, pond);
  if (!path) { g.toast('🏊 여기선 물에 들어갈 만한 데가 없어요. 물가 다른 쪽에서 해 봐요'); return; }
  const L = pond.level, { ux, uz, E, T } = path, p = g.player.pos.clone(), out = Math.atan2(ux, uz);
  // 물가 카메라: 물 위에서 뛰어드는 길을 비스듬히 옆에서 본다 (a: 길 따라, b: 옆으로, sv: 그쪽이 물인 쪽)
  const [ca, cb, sv] = [[1.6, 3.6, 1], [1.6, 3.6, -1], [2.6, 2.4, 1], [2.6, 2.4, -1]].find(([a, b, k]) => pointInPoly(E[0] + ux * a - uz * b * k, E[1] + uz * a + ux * b * k, pond.pts)) || [2.6, 2.4, 1];
  const vx = -uz * sv, vz = ux * sv, e = Math.hypot(E[0] - p.x, E[1] - p.z);
  // 경비 아저씨 자리: 내 옆 물가(막히지 않고 높이가 비슷한 곳), 없으면 그냥 내 옆
  const free = (x, z) => !W.isBlocked(x, z, 0.35) && Math.abs(W.groundAt(x, z, p.y) - p.y) < 0.5;
  const G = [1.3, -1.3, 2, -2].map((k) => [p.x - uz * k, p.z + ux * k]).find(([x, z]) => free(x, z)) || [p.x - uz * 1.3, p.z + ux * 1.3];
  D.begin({});
  await D.fade(true, { ms: 500 });
  await pondWarn(D, 'swim');
  g.player.obj.visible = false;
  // 나(가방은 물가에 벗어 둔다)와 경비 아저씨. body = 자리·방향·눕힌 각, 그 안의 me.root 는 등뼈 축으로 살짝 굴린다
  const me = person(s.look, { bag: null }), gy = W.groundAt(G[0], G[1], p.y), guard = person(GUARD, { x: G[0], y: gy, z: G[1] });
  faceTo(guard, E[0], E[1]); guard.root.visible = false;
  const body = new THREE.Group(); body.rotation.order = 'YXZ'; body.add(me.root);
  body.position.copy(p); body.rotation.y = out;
  const arms = [me.armL, me.armR].sort((a, b) => b.position.x - a.position.x); // [왼팔, 오른팔]: 앞(+z)을 보는 몸의 왼쪽이 +x
  // 물보라: 물방울과 물결 고리 (story_wish.js 동전 물결과 같은 모양). 끝에서는 몸에서 떨어지는 물방울
  const fx = new THREE.Group(), dropGeo = new THREE.SphereGeometry(0.04, 6, 4), dropMat = new THREE.MeshBasicMaterial({ color: '#dff3ff', transparent: true, opacity: 0.9, depthWrite: false });
  const drops = Array.from({ length: 32 }, () => { const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; m.renderOrder = 5; fx.add(m); return { m, v: V(0, 0, 0), floor: 0 }; });
  const ringGeo = new THREE.RingGeometry(0.34, 0.46, 40).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 5; fx.add(m); return { m, t: 9 }; });
  let di = 0, ri = 0;
  const drop = (x, y, z, vx0, vy0, vz0, floor) => { const d = drops[di++ % drops.length]; d.m.position.set(x, y, z); d.v.set(vx0, vy0, vz0); d.floor = floor; d.m.visible = true; };
  const splash = (x, z, n, up) => {
    for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 0.9; drop(x, L + 0.05, z, Math.cos(a) * r, up * (0.6 + Math.random() * 0.6), Math.sin(a) * r, L); }
    const R = rings[ri++ % rings.length]; R.m.position.set(x, L + 0.02, z); R.t = 0;
  };
  const grp = new THREE.Group(); grp.name = '하늘못 수영'; grp.add(body, guard.root, fx);
  D.setPiece(grp);
  // 헤엄: H = 머리 가운데, dir = 가는 쪽. 팔은 psi 가 π 늘 때마다 한 팔이 머리 위를 돌아 앞에서 물에 닿고(물 잡기) 다른 팔은 몸 밑으로 당긴다
  const H = V(E[0], L + HEAD_UP, E[1]), sl = Math.sin(LEAN), cl = Math.cos(LEAN);
  let swim = false, dir = out, psi = 0, bob = 0, t = 0, drip = false, dripT = 0, whistle = false;
  D.tick = (dt) => {
    t += dt; bob = Math.max(0, bob - dt * 2.5);
    if (swim) {
      arms[0].rotation.x = psi + Math.PI / 2 - LEAN; arms[1].rotation.x = psi - Math.PI / 2 - LEAN;
      me.root.rotation.y = Math.sin(psi) * 0.4; // 팔을 물 밖으로 돌리는 쪽 어깨가 올라온다
      me.legL.rotation.x = Math.sin(t * 9) * 0.35; me.legR.rotation.x = -me.legL.rotation.x; me.kneeL.rotation.x = me.kneeR.rotation.x = 0.25; // 발차기
      const y = H.y - bob * 0.2 + Math.sin(t * 2.2) * 0.02; // 허우적대면 머리가 잠깐 잠긴다
      body.position.set(H.x - Math.sin(dir) * HEAD * sl, y - HEAD * cl, H.z - Math.cos(dir) * HEAD * sl);
      body.rotation.set(LEAN, dir, 0);
    }
    if (whistle) guard.root.position.y = gy + Math.abs(Math.sin(t * 9)) * 0.06; // 발 동동
    if (drip && (dripT -= dt) < 0) { dripT = 0.07; drop(p.x + (Math.random() - 0.5) * 0.45, p.y + 0.45 + Math.random() * 1.2, p.z + (Math.random() - 0.5) * 0.45, 0, -0.4, 0, p.y); }
    for (const d of drops) if (d.m.visible) { d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt); if (d.m.position.y < d.floor) d.m.visible = false; }
    for (const R of rings) { R.t += dt; R.m.visible = R.t < 1.6; if (R.m.visible) { R.m.scale.setScalar(0.5 + R.t * 2.4); R.m.material.opacity = 0.45 * (1 - R.t / 1.6); } }
  };
  // 카메라: view 가 바라는 자리로 부드럽게 따라간다 (cut 이면 바로)
  const cam = g.cam.camera, cp = V(0, 0, 0), cq = V(0, 0, 0), wp = V(0, 0, 0), wq = V(0, 0, 0), fov0 = cam.fov;
  const lift = (v, h) => { v.y = Math.max(L, W.groundAt(v.x, v.z, v.y)) + h; return v; };
  let cut = true, lookAt = null, view = () => { // 물가: 물 위 옆에서 물가에 선 나와 뛰어들 자리를 함께 본다. 물가 덤불 너머로 보이게 내 눈높이쯤
    wp.set(E[0] + ux * ca + vx * cb, Math.max(p.y + 1, L + 1.5), E[1] + uz * ca + vz * cb); wq.set((p.x + E[0]) / 2, p.y + 0.5, (p.z + E[1]) / 2);
  };
  D.shot((dt) => {
    view();
    if (cut) { cp.copy(wp); cq.copy(wq); cut = false; } else { const k = Math.min(1, dt * 2.5); cp.lerp(wp, k); cq.lerp(wq, k); }
    cam.position.copy(cp); cam.lookAt(cq);
  });
  await D.fade(false, { ms: 700 });
  await say(st, [{ who: 'me', text: '(오늘따라 물이 시원해 보인다… 딱 한 번만 들어가 볼까?)' }]);
  // 뛰어들기: 물가에서 E 까지 뛰어오르며 앞으로 눕는다
  const f0 = p.clone(), f1 = V(H.x - ux * HEAD * sl, H.y - HEAD * cl, H.z - uz * HEAD * sl);
  await D.tween(650 + 140 * f0.distanceTo(f1), (k) => {
    const q = ss(0, 0.6, k);
    body.position.lerpVectors(f0, f1, k); body.position.y += Math.sin(Math.PI * k) * 0.8;
    body.rotation.set(LEAN * q, out, 0);
    arms[0].rotation.x = (Math.PI / 2 - LEAN) * q; arms[1].rotation.x = (-Math.PI / 2 - LEAN) * q;
  }, (k) => k);
  swim = true;
  splash(H.x, H.z, 18, 3.2); D.shake(0.5);
  await wait(400);
  D.shake(0);
  // 헤엄: 뒤에서 따라가며 가는 쪽을 본다 (lookAt 이면 그곳)
  view = () => {
    const dx = Math.sin(dir), dz = Math.cos(dir);
    lift(wp.set(H.x - dx * 3.2 + vx * 1.4, 0, H.z - dz * 3.2 + vz * 1.4), 1.5);
    if (lookAt) wq.copy(lookAt); else wq.set(H.x + dx * 2, L + 0.3, H.z + dz * 2);
  };
  gameBox();
  const hint = g.input.isTouch ? '손이 물에 닿을 때 화면을 누르세요' : '손이 물에 닿을 때 Space · Enter';
  let n = 0, hits = 0;
  // 한 번 갈 때: 팔이 물에 닿을 때 누르면 1/3, 놓치면 1/6 만큼 간다. 여섯 번 안에 못 닿으면 나머지는 저절로
  const leg = async (A, B, back) => {
    let k = 0;
    const go = (q) => { H.x = A[0] + (B[0] - A[0]) * q; H.z = A[1] + (B[1] - A[1]) * q; };
    for (let i = 0; i < 6 && k < 0.999; i++) {
      const z0 = 0.3 + Math.random() * 0.45, zc = z0 + 0.08, p0 = psi;
      const v = await gauge({ title: `🏊 ${back ? '빨리 나가자!' : '가운데까지!'} ${n % 2 ? '오른팔' : '왼팔'} 젓기`, hint, ms: back ? 1000 : 1300,
        zone: [z0, z0 + 0.16], left: '팔 돌리는 중', mid: '물 잡기!', right: '늦음', onMove: (q) => { psi = p0 + Math.PI * Math.min(1.1, q / zc); } });
      const hit = v >= z0 && v <= z0 + 0.16, k0 = k, k1 = Math.min(1, k + (hit ? 1 / 3 : 1 / 6)), pA = psi, pB = Math.max(pA, p0 + Math.PI);
      n++; if (hit) hits++;
      splash(H.x + Math.sin(dir) * 0.6, H.z + Math.cos(dir) * 0.6, hit ? 5 : 12, hit ? 1.5 : 2.8);
      if (!hit) { bob = 1; g.toast(MISS[(n - hits - 1) % MISS.length]); }
      await D.tween(hit ? 550 : 650, (q) => { k = k0 + (k1 - k0) * q; go(k); psi = pA + (pB - pA) * q; });
    }
    if (k < 0.999) { const k0 = k, p0 = psi; await D.tween(1400, (q) => { k = k0 + (1 - k0) * q; go(k); psi = p0 + Math.PI * 2 * q; }); }
  };
  await leg(E, T, false);
  // 가운데: 호루라기 → 물가 쪽으로 돌아서면 경비 아저씨
  await wait(400);
  await D.caption('삐이익—!!', { sub: '물가에서 호루라기 소리가 울린다', ms: 1300 });
  const [gArmR, gArmL] = [guard.armL, guard.armR].sort((a, b) => a.position.x - b.position.x); // 오른팔(-x), 왼팔
  guard.root.visible = true; whistle = true;
  gArmR.rotation.x = -1.5; gArmL.rotation.x = -2.3; gArmL.rotation.z = -0.5; // 한 손은 나를 가리키고 한 손은 입에 호루라기
  const d0 = dir;
  await D.tween(800, (k) => { dir = d0 + Math.PI * k; });
  lookAt = V(G[0], gy + 1.3, G[1]);
  await D.zoom(26, 600);
  await say(st, [{ who: '경비 아저씨', text: '거기 학생!! 하늘못은 수영하는 데가 아니에요! 당장 나와요!' }, { who: 'me', text: '(헉, 들켰다…! 빨리 나가자!)' }]);
  lookAt = null; whistle = false; guard.root.position.y = gy; gArmL.rotation.set(0, 0, 0);
  await D.zoom(fov0, 500);
  await leg(T, E, true);
  // 물가: 흠뻑 젖어 나와 경비 아저씨 앞에 선다 (몸에서 물이 뚝뚝)
  await D.fade(true, { ms: 500 });
  swim = false; gArmR.rotation.x = 0;
  body.position.copy(p); body.rotation.set(0, Math.atan2(G[0] - p.x, G[1] - p.z), 0); me.root.rotation.y = 0;
  for (const j of [...arms, me.legL, me.legR, me.kneeL, me.kneeR]) j.rotation.set(0, 0, 0);
  faceTo(guard, p.x, p.z);
  drip = true;
  // 물 위에서 물가에 나란히 선 둘을 본다 (경비 아저씨는 내 옆). 덤불 너머로 보이게 내 머리 높이쯤
  const mx = (p.x + G[0]) / 2, mz = (p.z + G[1]) / 2, cd = Math.max(3.6, e + 1);
  view = () => { wp.set(mx + ux * cd, 0, mz + uz * cd); wp.y = Math.max(p.y + 1.3, W.groundAt(wp.x, wp.z, p.y) + 1.5); wq.set(mx, p.y + 1.15, mz); };
  cut = true;
  await D.fade(false, { ms: 600 });
  await say(st, [{ who: '경비 아저씨', text: '바닥이 미끄럽고 물도 깨끗하지 않아서 다쳐요. 다시는 들어가면 안 돼요!' }, { who: 'me', text: '네… 죄송합니다. (뚝… 뚝…)' }]);
  await D.caption('흠뻑 젖었다', { sub: '신발 속까지 물이 찰랑찰랑', ms: 1800 });
  await D.fade(true, { ms: 500 });
  g.player.heading = out; g.player.sync(); // 물가 그 자리에서 못을 보고 선다
  D.end();
  await D.fade(false, { ms: 500 });
  g.toast(`🏊 흠뻑 젖고 혼났다… 현실에서는 하면 안 돼요! · 박자 맞춘 젓기 ${hits}/${n}`, '');
  g.emit('action', { type: 'swim' });
  g.advance(20);
  g.refreshHUD(); g.save();
}
