// 배봉산 숨은 퀘스트 (사용자 2026-12-10 아이디어.md "산에 퀘스트 숨겨놓기" 넣어줘): 퀘스트 목록·지도 어디에도 적지 않은 세 곳.
//   가까이 가면 "🌲 숨은 퀘스트 발견!" 짧은 장면(가운데 큰 글 + 혼잣말)과 경험치 +20. 찾은 곳은 s.hidden[id] 에 그날을 적는다
//   (셋 다 찾으면 업적 '배봉산 탐험가', achievements.js). 자리는 campus.json 에 있는 실제 지물만 쓴다:
//   1) 정상 보루 둘레 길 남쪽 끝: OSM '배봉산보루'(alt_name 배봉산해맞이광장) 둘레를 도는 길이 시작하는 점. 정상 표지에서 27m 라 정상 연출(seoulview.js, 10m)과 겹치지 않는다.
//      고구려 보루 터, 서울시 기념물 제42호 (내 손안에 서울 2020-06-22 mediahub 1286365), 2015년까지 정상에 군부대 (내 손안에 서울 2019-03-04 mediahub 1213327)
//   2) 남쪽 등산로 옆 정자: 수치지형도 무벽건물 (지붕만 있는 8각에 가까운 28㎡). 정상에서 남쪽으로 내려가는 등산로에서 9m (그 길을 지나면 12m 안에 든다)
//   3) 정보기술관 뒤 산책로가 배봉산 길과 만나는 네 갈래 (OSM 길 224707077·1213960441·1213960442·1213960443 이 만나는 점)
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const say = async (st, lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
const XP = 20;
// r: 이 거리 안에 들어오면 발견. look: 카메라가 바라볼 지물 (없으면 그 자리)
export const HIDDEN = [
  { id: 'boru', x: 381.26, z: 252.58, r: 7, look: [381.42, 225.94], name: '배봉산 보루 터', sub: '서울시 기념물 제42호', lines: [
    { who: 'me', text: '(정상 광장을 빙 두르는 이 길… 여기가 고구려 보루 자리였대.)' },
    { who: 'me', text: '(2015년까지는 군부대가 있어서 못 올라왔다던데, 이제는 누구나 걷는 길이네.)' }] },
  { id: 'pavilion', x: 382.43, z: 393.05, r: 12, name: '등산로 옆 정자', sub: '배봉산 남쪽 비탈', lines: [
    { who: 'me', text: '(등산로 옆에 정자가 숨어 있었네. 잠깐 앉았다 가자.)' },
    { who: 'me', text: '(후… 숨 좀 돌리니까 살 것 같다.)' }] },
  { id: 'fork', x: 329.48, z: 31.34, r: 7, name: '배봉산 네 갈래 길', sub: '정보기술관 뒤 산책로 끝', lines: [
    { who: 'me', text: '(정보기술관 뒤 오솔길을 따라왔더니 길이 네 갈래로 갈라지네.)' },
    { who: 'me', text: '(학교 바로 뒤에 산길이라니. 공강 시간에 산책 오기 딱이겠다.)' }] },
];

// game.update 가 매 프레임 부른다. 0.5초에 한 번, 다른 장면·창이 없을 때만 본다
let T = 0;
export function hiddenTick(g, dt) {
  if ((T += dt) < 0.5) return;
  T = 0;
  const s = g.s;
  if (!s || g.cineOpen || g.modalOpen || g.mapOpen || g.overlayOpen || g.story.busy || g.chat.busy || g.chat.on || g.photo.on) return;
  const p = g.player.pos, H = HIDDEN.find((o) => s.hidden?.[o.id] == null && Math.hypot(o.x - p.x, o.z - p.z) < o.r);
  if (H) run(g, H);
}
async function run(g, H) {
  const D = g.cine, s = g.s, p = g.player.pos;
  (s.hidden ||= {})[H.id] = g.day; // 먼저 적는다 (장면이 끝나 밝아지는 동안 또 부르지 않게)
  const n = HIDDEN.filter((o) => s.hidden[o.id] != null).length;
  // 내 등 뒤 어깨 너머로 그 지물을 본다. 바로 위에 서 있으면 지금 보는 쪽으로
  const [fx, fz] = H.look || [H.x, H.z], L = Math.hypot(fx - p.x, fz - p.z);
  const ux = L < 2 ? Math.sin(g.player.heading) : (fx - p.x) / L, uz = L < 2 ? Math.cos(g.player.heading) : (fz - p.z) / L;
  D.begin({});
  await D.fade(true, { ms: 500 });
  const undoTrees = g.peakView.clearView(p.x, p.z, Math.atan2(uz, ux), Math.atan2(uz, ux), 30); // 보는 쪽 나무는 장면 동안만 치운다 (정상 연출과 같게)
  g.player.heading = Math.atan2(ux, uz);
  const ex = p.x - ux * 3.4 - uz * 1.2, ez = p.z - uz * 3.4 + ux * 1.2;
  const eye = new THREE.Vector3(ex, Math.max(p.y + 2.2, g.world.groundAt(ex, ez) + 1.6), ez);
  D.frame(eye, L < 2 ? new THREE.Vector3(p.x + ux * 10, p.y + 1.2, p.z + uz * 10) : new THREE.Vector3(fx, g.world.groundAt(fx, fz) + 1.4, fz));
  await D.fade(false, { ms: 600 });
  await D.caption('🌲 숨은 퀘스트 발견!', { sub: `${H.name} · ${H.sub}`, ms: 2000 });
  await say(g.story, H.lines);
  await D.fade(true, { ms: 500 });
  D.end(); undoTrees();
  await D.fade(false, { ms: 500 });
  g.gainXP(XP);
  g.toast(`🌲 숨은 퀘스트 ${n}/${HIDDEN.length}: ${H.name} · 경험치 +${XP}`, 'gold');
  g.refreshHUD(); g.save();
}
