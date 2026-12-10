// 1장 '학과 교수님께 인사' 장면 (사용자 2026-12-10 "웅 그렇게 해줘"): 우리 학과 교수님 연구실에 찾아가 첫인사를 드린다.
//   연구실은 학업설계상담과 같은 세트(story_advise.js office). 교수님은 story_freshman.js greetProf, 단추는 그 건물 F 창 (game.deptButtons).
//   팁 하나: 1학년 1·2학기 학업설계상담, 패스·논패스 (출처는 story_advise.js 머리말).
//   자유전공학부는 학부 누리집 교수진 인사말(채민정 교수, 2026-12-10)의 전공필수 '전공탐색및설계'와 "전공 선택은 혼자 하는 결정이지만, 혼자 고민할 필요는 없습니다"
import * as THREE from 'three';
import { office } from './story_advise.js';
import { person, faceTo } from './story_mt.js';
import { sit, SIT_DROP } from './set_hall.js';
import { lookOf } from './professors.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const libe = ({ dept }) => dept === '자유전공학부';

// n: { name, room, dept }, where: 건물 이름까지 붙인 연구실. 끝까지 보면 true
export async function runGreet(g, n, where) {
  const D = g.cine, st = g.story, s = g.s, T = `${n.name} 교수님`;
  if (D.playing) return false;
  const say = async (lines) => { $('st-sub').classList.remove('hidden'); await st.runLines(lines); $('st-sub').classList.add('hidden'); };
  D.begin({ hour: 12.5 });
  await D.fade(true, { ms: 600 });
  const P0 = g.player.pos, base = V(P0.x, g.world.groundAt(P0.x, P0.z) + 400, P0.z), W = (v) => v.clone().add(base);
  const grp = office(n);
  grp.position.copy(base);
  const prof = person(lookOf(n.name), { x: 0, y: SIT_DROP, z: -1.55, bag: null }); sit(prof); faceTo(prof, 0, 2); prof.armL.rotation.x = prof.armR.rotation.x = -1.0; grp.add(prof.root);
  const me = person(s.look, { x: 0, y: SIT_DROP, z: -0.2, bag: null }); sit(me); faceTo(me, 0, -3); grp.add(me.root);
  D.setPiece(grp, { hideWorld: true });
  g.player.obj.visible = false;
  D.frame((t) => W(V(0.62 + Math.sin(t * 0.25) * 0.06, 1.38, 0.62)), W(V(0, 1.12, -1.5)));
  await D.fade(false, { ms: 900 });
  await D.caption(`${T} 연구실`, { sub: where, ms: 2000 });
  await say([
    { who: 'me', text: ({ name, dept }) => `안녕하세요, 교수님! 이번에 들어온 ${dept} 26학번 ${name}입니다.` },
    { who: T, text: ({ name }) => `어서 와요, ${name} 학생. 입학 축하해요. 먼저 찾아와 줘서 고마워요.` },
    { who: T, text: '학교생활은 좀 익숙해졌어요?' },
    { choice: [
      { label: '네, 수강신청도 끝냈어요!', lines: [{ who: T, text: '잘했어요. 첫 학기는 욕심내지 말고 천천히 적응해요.' }] },
      { label: '아직 정신이 없어요', lines: [{ who: T, text: '처음엔 다들 그래요. 한 달쯤 지나면 금방 익숙해질 거예요.' }] },
    ] },
    { if: (c) => !libe(c), who: T, text: '하나 알려 줄게요. 1학년은 1학기, 2학기에 한 번씩 학업설계상담이 있어요.' },
    { if: (c) => !libe(c), who: T, text: '패스·논패스라서 부담 없어요. 평일 낮에 학과 건물 근처에서 우리 과 교수님을 보면 말을 걸어요.' },
    { if: libe, who: T, text: '하나 알려 줄게요. 우리 학부는 전공필수 과목인 전공탐색및설계에서 여러 학과 교수님과 같이 전공을 알아봐요.' },
    { if: libe, who: T, text: '전공 선택은 혼자 하는 결정이지만, 혼자 고민할 필요는 없어요.' },
    { who: T, text: '궁금한 게 생기면 언제든 연구실로 찾아와요.' },
    { who: 'me', text: '감사합니다, 교수님!' },
  ]);
  await D.fade(true, { ms: 700 });
  D.end();
  g.advance(15);
  (s.profs ||= {})[`${n.name}|${n.dept}`] ??= g.day; // 우리 학과 교수님을 알게 됐다 (professors.js 인사하기와 같은 기록)
  await D.fade(false, { ms: 700 });
  return true;
}
