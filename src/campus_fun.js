// 캠퍼스 곳곳 작은 장면 셋 (사용자 2026-12-09 피드백 아이디어 '장소', "다 좋아"):
//   1) 100주년 기념관 매 벽화(이루매): 올려다보면 벽에서 떨어져 나와 하늘로 날아오른다. 끝나면 벽화는 그대로
//   2) 하늘못 물고기 잡기: 물가에서 잉어를 손으로 잡는 타이밍 놀이 (meetup.js gauge). 잡으면 바로 놓아준다
//   3) 밤 화장실: 밤에 강의 건물 앞을 지나면 동기가 화장실이 급한데 자기 학생증은 강화(건물 출입 등록)를 안 해서 문이 안 열린다며 내 학생증을 빌린다.
//      내 학생증이 강화돼 있으면(flags.idPlus, idcard.js) 문이 열리고, 아니면 둘 다 못 들어가 동기가 강화하는 곳(대학본부 지하 1층 경비종합상황실)을 알려 준다
//      (사용자 "강화를 해야 된다는 인식을 주기 위해"). 처음 한 번, 그때 못 열었으면 강화한 뒤에 한 번 더
//   밤 6시가 넘으면 강화한 학생증으로만 건물에 들어간다는 이야기는 에브리타임 자유게시판 글을 읽고 정함 (원문은 옮기지 않음)
import * as THREE from 'three';
import { hawkCanvas } from './wallart.js';
import { gauge } from './meetup.js';
import { person, faceTo } from './story_mt.js';
import { CAST } from './story_freshman.js';
import { pointInPoly } from './world.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? a : b; }; // 받침 있으면 a
const say = async (st, lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };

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
  // meetup.js gauge 가 쓰는 자리: 술자리(runMeetup)가 처음에 만든다. 술자리 전에 와도 되게 같은 모양으로 만든다
  if (!$('mt-game')) $('story').insertAdjacentHTML('beforeend', '<div id="mt-game" class="hidden"></div><div id="mt-meter" class="hidden"><i></i><span>🍶 주량</span></div>');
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
