// C.C.C 붕어빵 천막 (사용자 2026-12-10 아이디어.md "ccc 붕어빵" 넣어줘).
//   시립대 C.C.C 가 붕어빵을 나눈다는 글은 웹 검색(블로그·학교 소식지·학보 기사)에서 찾지 못했다. 그래서 전국 C.C.C 가 캠퍼스에서 하는
//   붕어빵 나눔(데일리굿뉴스 2023-03-08 "'붕어빵·커피·축구'…대학생 사로잡는 이색 캠퍼스 전도": 무료, 개강 무렵, 굽는 5분 남짓 동안 이야기)을 본떠
//   추운 철(content.js bungeoSeason: 늦가을·겨울·초봄)에만 학생회관 정문 앞에 C.C.C 천막을 세운다. 동아리방은 학생회관 352호 (content.js CLUBS)
//   받기·먹기는 학생회관 메뉴 '🐟 C.C.C 붕어빵' (game.js 'bungeo', facility.js runBungeo)
import { tent } from './events.js';
import { bungeoSeason } from './content.js';

let stall = null, T = 3;
// game.update 가 매 프레임 부른다. 3초에 한 번: 처음에 천막을 세우고, 철에 맞춰 보이고 숨긴다
export function bungeoTick(g, dt) {
  if ((T += dt) < 3) return;
  T = 0;
  if (!g.s) return;
  if (stall === null) stall = build(g) || false; // 자리를 못 찾으면 다시 찾지 않는다
  if (stall) stall.visible = bungeoSeason(g);
}
// 자리: 캠퍼스 행사 천막과 같은 방식 (events.js roll: 정문에서 10m 나간 곳 둘레, 문 앞 4m 는 비우고 옆 길 쪽을 본다)
function build(g) {
  const P = g.placeById.sc, w = g.world;
  if (!P || !g.fun?.propSpot) return null;
  const ent = w.entrances?.find((o) => o.main && [].concat(P.b).includes(o.name));
  const Q = ent ? { ...P, spot: [ent.x + ent.nx * 10, ent.z + ent.nz * 10] } : P;
  const sp = g.fun.propSpot(Q, ent ? 0 : 6, 30, 0.5, 2.2, { avoid: ent ? [[ent.x, ent.z, 4]] : [] });
  if (!sp) return null;
  const face = sp.face || (ent ? [ent.x, ent.z] : P.spot), obj = tent('#c0392b', 'C.C.C 붕어빵');
  obj.name = 'C.C.C 붕어빵 천막';
  obj.position.set(sp.x, w.groundAt(sp.x, sp.z), sp.z);
  obj.rotation.y = Math.atan2(face[0] - sp.x, face[1] - sp.z);
  obj.visible = false;
  g.scene.add(obj);
  return obj;
}
