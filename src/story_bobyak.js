// 이야기 퀘스트 2장 '선배와 밥약': 동아리에 든 뒤 도우미 선배가 정문 포핸즈에서 밥을 사 주고 맛집 수첩을 건넨다 (사용자 2026-12-07: 밥약은 포핸즈에서).
// 단계 항목은 story_freshman.js 머리말과 같다. 인물(CAST)도 거기 것을 쓴다. done 은 단계를 마칠 때 한 번 부르는 함수
//
// 출처: 맛집 이름·메뉴·값·한 줄은 content.js FOOD_SPOTS (에브리타임 '서울시립대학교 맛집' 게시판, 2025-04~2026-12).
//   포핸즈 '줄 서서 먹던 단골 돈카츠집'·메뉴(치킨카츠 텐동, 포핸즈쌀국수), '제육 원탑' 다툼 = 같은 게시판 글.
//   '밥약' = 선배가 새내기에게 밥을 사 주는 약속 (대학가에서 흔히 쓰는 말)

const FIRST = 'fourhands'; // 선배와 만나는 집

export const CHAPTER = {
  id: 'bobyak',
  kicker: '2장',
  title: '선배와 밥약',
  sub: '선배가 사 주는 첫 동네 밥',
  reward: { xp: 50 }, // 퀘스트 보상은 경험치만 (사용자 2026-12-09, 예전엔 5,000원)
  stats: ({ s }) => [['맛집 수첩', `${Object.keys(s.food || {}).length}곳`]],
  steps: [
    {
      id: 'meet', title: '정문 포핸즈에서 밥약',
      phone: { from: 'senior', text: ({ name }) => `${name}, 동아리 들었다며? 축하해! 밥약 하자. 정문 포핸즈 앞에서 볼까?` },
      goal: '정문 [포핸즈] 앞에서 정송윤 선배를 만나세요',
      cast: { senior: `food_${FIRST}` }, target: 'npc:senior', on: { talk: 'senior' }, reward: { xp: 30 },
      talk: { senior: [
        { who: 'senior', text: '왔어? 여기 점심엔 줄 서서 먹는 집이야. 나도 단골이야.' },
        { who: 'senior', text: '선배가 새내기한테 밥 사 주는 걸 "밥약"이라고 해. 오늘은 내가 살게!' },
        { choice: [
          { label: '치킨카츠 텐동 먹을래요', set: { dish: '치킨카츠 텐동' }, lines: [{ who: 'senior', text: '좋아. 여기 오면 다들 그거 먹더라.' }] },
          { label: '포핸즈쌀국수 먹을래요', set: { dish: '포핸즈쌀국수' }, lines: [{ who: 'senior', text: '쌀국수도 괜찮지. 국물이 든든해.' }] },
        ] },
        { who: 'senior', text: '학교 앞 맛집은 에타 맛집 게시판에 거의 다 올라와. 제육은 어디가 1등인지로 맨날 싸우고.' },
        { who: 'senior', text: '혼밥하기 좋은 집도 수첩에 적어 뒀어.' },
        { who: 'senior', text: '자, 이거 받아. 내가 다니던 맛집을 적어 둔 수첩이야. 하나씩 채워 봐!' },
      ] },
      done: ({ g, flags }) => g.eatFood(FIRST, flags.dish, { treat: true }),
      learn: { text: '선배가 새내기에게 밥을 사 주는 약속을 "밥약"이라고 해요. 학교 앞 맛집 이야기는 에타 맛집 게시판에 많이 올라와요.' },
    },
    {
      id: 'book', title: '맛집 수첩 채우기',
      // 가게를 하나로 정하지 않고 지도의 맛집 어디든 (사용자 2026-12-09 "굳이 스시마루 언급하지말고 걍 지도에 잇는 맛집으로 해줘").
      //   길 안내는 아직 안 먹어 본 가장 가까운 맛집 (game.targetPos 'food')
      goal: '수첩에 적힌 다른 [맛집]에서 밥을 먹어 보세요 (지도 M 의 음식 아이콘 아무 곳)',
      target: 'food', on: { action: 'food' }, reward: { xp: 20 },
      already: ({ s }) => Object.keys(s.food || {}).length >= 2,
      learn: { text: '맛집 수첩은 도장판(B)에서 볼 수 있어요. 지도(M)에는 음식 아이콘으로 나오고, 다 채우면 업적 "시립대 미식가"를 받아요.' },
    },
  ],
};
