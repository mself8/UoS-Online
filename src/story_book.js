// 선배한테 교재 받기 (서브 퀘스트 oldbook, 사용자 2026-12-10 아이디어 "선배한테 강의 교재 혹은 책 받기"):
//   수강신청을 마친 다음 날 정송윤 선배가 개인 톡으로 "내가 듣던 ○○ 교재 물려줄게" (chat.js daily). 과목은 이번 학기 내 시간표에서 전공 먼저 (content.js bookCourse).
//   중앙도서관 주출입구 앞에 가면 바로 (game.sideArrive): 선배가 교재를 건네며 한마디 → 가방에 '물려받은 교재' (s.inv.oldbook, 과목은 s.flags.book).
//   효과는 작게: 그 과목 시험 준비 +10% (exam.js prepOf, 밤샘 +25% 와 같은 칸). 경험치는 퀘스트 완료(game.completeSide)에서
import * as THREE from 'three';
import { PEOPLE, bookCourse } from './content.js';
import { CAST } from './story_freshman.js';
import { Boxes } from './set_hall.js';
import { person, faceTo } from './story_mt.js';
import { talkShot } from './story_trace.js';
import { wait } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// 화자는 이름 그대로 (CAST id 'senior' 로 부르면 story.frame 이 정문에 서 있는 진짜 선배 쪽으로 내 캐릭터를 돌린다)
const SR = CAST.senior.name;

// 교재 한 권: 파란 앞뒤 표지와 등, 흰 책장. 원점 = 책 가운데, 앞표지가 +z
function bookMesh() {
  const B = Boxes();
  B.box(0.2, 0.28, 0.04, 0.005, 0, 0, '#f2efe6'); // 책장
  B.box(0.22, 0.29, 0.006, 0, 0, 0.023, '#2d5ea8'); B.box(0.22, 0.29, 0.006, 0, 0, -0.023, '#2d5ea8');
  B.box(0.006, 0.29, 0.052, -0.11, 0, 0, '#244b88');
  return B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
}

// P = 중앙도서관 장소
export async function runBook(g, P) {
  const D = g.cine, W = g.world, s = g.s;
  if (D.playing) return;
  const e = s.tt.list.find((o) => !o.done && o.code === s.flags.book?.code) || bookCourse(s); // 톡에서 말한 과목, 그 과목이 없으면 지금 시간표에서
  if (!e) { g.toast('📚 선배가 내 수업 교재를 물려준대요. 먼저 정문 앞 레드포스 PC방에서 수강신청을 해요'); return; }
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await g.story.runLines(lines); $('st-sub').classList.add('hidden'); };
  // 선배는 주출입구 계단 아래 마당(문에서 바깥쪽 6m), 나는 그 앞 2.2m. 문 바로 앞은 짙은 차양 밑이라 화면 위가 검게 덮였다 (시험 2026-12-10).
  //   막혀 있으면 문 앞 장소 자리와 그 앞 2.2m (story_trace.js 학예사와 같은 자리 잡기), 그것도 막혀 있으면 내 자리 그대로
  const [ax, az] = P.spot;
  const door = (W.entrances || []).filter((o) => o.name === P.b && !o.deck).sort((a, b) => Math.hypot(a.x - ax, a.z - az) - Math.hypot(b.x - ax, b.z - az))[0];
  const nx = door ? door.nx : 0, nz = door ? door.nz : 1, ox = door ? door.x : ax, oz = door ? door.z : az; // 문 바깥쪽 방향
  let sx = ox + nx * 6, sz = oz + nz * 6, px = ox + nx * 8.2, pz = oz + nz * 8.2;
  if (W.isBlocked(sx, sz, 0.4) || W.isBlocked(px, pz, 0.4)) { [sx, sz] = P.spot; px = sx + nx * 2.2; pz = sz + nz * 2.2; }
  if (W.isBlocked(px, pz, 0.4)) { px = g.player.pos.x; pz = g.player.pos.z; }
  D.begin({});
  await D.fade(true, { ms: 600 });
  const crowd = g.crowd?.group; // 도서관을 드나드는 학생들이 카메라 앞을 가려서 (시험 2026-12-10) 장면 동안만 숨긴다
  if (crowd) crowd.visible = false;
  const sy = W.groundAt(sx, sz), h = Math.atan2(px - sx, pz - sz); // h: 선배가 나를 보는 방향
  const sen = person(PEOPLE.find((o) => o.id === 'senior').look, { x: sx, y: sy, z: sz }); faceTo(sen, px, pz);
  sen.armL.rotation.x = sen.armR.rotation.x = -1.1; // 두 손으로 책을 들고 있다
  const book = bookMesh();
  book.position.set(sx + Math.sin(h) * 0.5, sy + 1.1, sz + Math.cos(h) * 0.5); book.rotation.y = h;
  const grp = new THREE.Group(); grp.name = '선배한테 교재 받기 · 중앙도서관 앞 (세트)'; grp.add(sen.root, book);
  D.setPiece(grp);
  const me = Math.atan2(sx - px, sz - pz);
  g.player.place(px, pz, me);
  D.frame(...talkShot(g, V(sx, sy + 1.5, sz), V(px, g.player.pos.y + 1.5, pz)));
  await D.fade(false, { ms: 800 });
  await D.caption('📚 중앙도서관 앞', { sub: `${SR}의 교재`, ms: 1800 });
  await say([{ who: SR, text: `왔구나! 자, 내가 듣던 ${e.name} 교재야.` }]);
  // 건네기: 선배 손에서 내 손으로
  const b0 = book.position.clone(), b1 = V(px - Math.sin(h) * 0.45, g.player.pos.y + 1.1, pz - Math.cos(h) * 0.45);
  g.player.reachTo(me);
  await D.tween(900, (k) => book.position.lerpVectors(b0, b1, k));
  book.visible = false; sen.armL.rotation.x = sen.armR.rotation.x = 0;
  s.inv.oldbook = 1; s.flags.book = { code: e.code, name: e.name };
  g.toast(`📘 물려받은 교재(${e.name})를 가방에 넣었어요 · 이 과목 시험 준비 +10%`, 'good');
  await say([{ who: SR, text: '중요한 데는 밑줄 쳐 놨어. 시험 공부할 때 꽤 도움 될 거야.' }, { who: 'me', text: '감사합니다, 선배! 잘 볼게요.' }]);
  await wait(300);
  await D.fade(true, { ms: 600 });
  D.end();
  if (crowd) crowd.visible = true;
  g.advance(15);
  g.emit('action', { type: 'oldbook' }); // D.end 바로 뒤에: 화면이 밝아지는 동안 도서관 원(sideTick)이 장면을 또 열지 않게
  g.refreshHUD(); g.save();
  await D.fade(false, { ms: 600 });
}
