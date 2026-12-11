// 게임 내용: 단과대, 장소, 퀘스트, 퀴즈, 인물, 고양이, 가게
// 장소 이름은 OpenStreetMap에 올라 있는 이름과 같아야 위치를 찾는다.
// 건물마다 어떤 수업을 여는지는 게임용으로 단순하게 정했다. 실제 배치와 다를 수 있다.
// 시대인재관: 2026-03 인공지능융합대학 개소식이 열린 곳이라 AI 수업을 배치했다 (상주 건물인지는 확인 못 함).
import { FOOD_SPOTS } from './food_spots.js';
import { seasonState } from './season.js';

// 2026학년도 기준 9개 단과대학 (입학처 전공 안내, 2026-12 확인)
// subjects: 학과의 전공 과목. 첫 번째가 주전공이라 퀘스트 길 안내에 쓴다.
export const COLLEGES = [
  { id: 'soc', name: '정경대학', color: '#8e5bd6', depts: [
    { name: '행정학과', subjects: ['soc'] }, { name: '국제관계학과', subjects: ['soc'] }, { name: '경제학부', subjects: ['soc', 'math'] },
    { name: '사회복지학과', subjects: ['soc'] }, { name: '세무학과', subjects: ['soc', 'biz'] },
  ] },
  { id: 'biz', name: '경영대학', color: '#e07b39', depts: [{ name: '경영학부', subjects: ['biz'] }] },
  { id: 'eng', name: '공과대학', color: '#3f7fd6', depts: [
    { name: '전자전기컴퓨터공학부', subjects: ['eng', 'cs'] }, { name: '화학공학과', subjects: ['eng', 'sci'] },
    { name: '기계정보공학과', subjects: ['eng'] }, { name: '신소재공학과', subjects: ['eng', 'sci'] }, { name: '토목공학과', subjects: ['eng', 'urban'] },
  ] },
  { id: 'hum', name: '인문대학', color: '#d0504a', depts: [
    { name: '영어영문학과', subjects: ['hum'] }, { name: '국어국문학과', subjects: ['hum'] }, { name: '국사학과', subjects: ['hum'] },
    { name: '철학과', subjects: ['hum'] }, { name: '중국어문화학과', subjects: ['hum'] },
  ] },
  { id: 'nat', name: '자연과학대학', color: '#21a37a', depts: [
    { name: '수학과', subjects: ['math'] }, { name: '통계학과', subjects: ['math'] }, { name: '물리학과', subjects: ['sci', 'math'] },
    { name: '생명과학과', subjects: ['sci'] }, { name: '환경원예학과', subjects: ['sci'] }, { name: '융합응용화학과', subjects: ['sci'] },
  ] },
  { id: 'urb', name: '도시과학대학', color: '#5a9b3c', depts: [
    { name: '건축학부(건축공학)', subjects: ['urban', 'eng'] }, { name: '건축학부(건축학)', subjects: ['urban', 'art'] },
    { name: '도시공학과', subjects: ['urban'] }, { name: '교통공학과', subjects: ['urban'] }, { name: '조경학과', subjects: ['urban'] },
    { name: '도시행정학과', subjects: ['urban', 'soc'] }, { name: '도시사회학과', subjects: ['urban', 'soc'] },
    { name: '공간정보공학과', subjects: ['urban', 'cs'] }, { name: '환경공학부', subjects: ['urban', 'sci'] },
  ] },
  { id: 'art', name: '예술체육대학', color: '#d6569a', depts: [
    { name: '음악학과', subjects: ['music'] }, { name: '디자인학과', subjects: ['art'] },
    { name: '조각학과', subjects: ['art'] }, { name: '스포츠과학과', subjects: ['sport'] },
  ] },
  { id: 'lib', name: '자유융합대학', color: '#e0b43c', depts: [{ name: '자유전공학부', subjects: ['liberal'] }] },
  { id: 'ai', name: '인공지능융합대학', color: '#12b5c9', depts: [
    { name: '컴퓨터과학부', subjects: ['cs', 'ai'] }, { name: '인공지능학과', subjects: ['ai', 'cs'] },
    { name: '첨단융합학부', subjects: ['ai', 'sci', 'eng'] },
  ] },
];

export function deptOf(s) {
  const col = COLLEGES.find((c) => c.id === s.college) || COLLEGES[0];
  return col.depts.find((d) => d.name === s.dept) || col.depts[0];
}

export const SUBJECTS = {
  cs: { name: '컴퓨터', courses: ['자료구조', '컴퓨터프로그래밍', '알고리즘', '운영체제'] },
  ai: { name: '인공지능', courses: ['인공지능개론', '머신러닝', '딥러닝', '데이터과학'] },
  sport: { name: '스포츠과학', courses: ['스포츠과학개론', '운동생리학', '스포츠심리학', '트레이닝론'] },
  eng: { name: '공학', courses: ['회로이론', '공학수학', '전자기학', '신호와 시스템'] },
  sci: { name: '자연과학', courses: ['일반물리', '일반화학', '생명과학', '지구과학'] },
  math: { name: '수학', courses: ['미적분학', '선형대수', '확률과 통계', '이산수학'] },
  hum: { name: '인문', courses: ['국어학개론', '서양철학의 이해', '한국사', '세계문학'] },
  soc: { name: '정경', courses: ['법학개론', '정치학원론', '경제원론', '행정학개론'] },
  biz: { name: '경영', courses: ['경영학원론', '회계원리', '마케팅', '재무관리'] },
  urban: { name: '도시', courses: ['도시계획론', '건축설계', '구조역학', '환경공학'] },
  art: { name: '예술', courses: ['기초디자인', '색채학', '미술사', '조형실습'] },
  music: { name: '음악', courses: ['화성학', '서양음악사', '국악의 이해', '합창'] },
  liberal: { name: '교양', courses: ['대학글쓰기', '세계와 시민', '과학과 기술', '생활 속 통계'] },
  uos: { name: '시립대 상식', courses: ['시립대 이야기'] },
};

// 퀴즈: c = 정답 번호 (보기 순서는 화면에서 섞는다)
export const QUIZ = {
  // 웰니스센터 운동 뒤 '운동 상식 퀴즈' (구현계획 웰니스: "좋은 운동방법을 퀴즈로"). why = 풀이 한 줄
  // 근거: WHO 신체활동 지침(2020), 미국스포츠의학회(ACSM) 운동 지침, 미국 질병통제예방센터(CDC) 'talk test'
  workout: [
    { q: '세계보건기구(WHO)가 어른에게 권하는 일주일 중간 강도 유산소 운동 시간은?', a: ['150~300분', '30~60분', '600분 넘게', '하루 10분이면 충분'], c: 0, why: 'WHO 2020 지침: 중간 강도 유산소 운동을 일주일에 150~300분 (고강도면 75~150분).' },
    { q: '근력 운동은 일주일에 며칠 이상 하라고 권할까?', a: ['2일 이상', '안 해도 된다', '한 달에 한 번', '7일 내내 같은 부위'], c: 0, why: 'WHO 2020 지침: 주요 근육을 쓰는 근력 운동을 일주일에 2일 이상.' },
    { q: '같은 근육을 힘들게 근력 운동했다면, 다음엔 언제 다시 할까?', a: ['48시간쯤 쉬고 나서', '바로 다음 날 같은 무게로', '다시는 안 한다', '한 시간 뒤'], c: 0, why: 'ACSM: 같은 근육 무리는 48시간쯤 쉬게 한 뒤 다시 운동해요.' },
    { q: '운동 전 준비 운동으로 알맞은 것은?', a: ['5~10분 가볍게 걷거나 뛰며 몸 데우기', '바로 가장 무거운 무게 들기', '아무것도 안 하기', '찬물 샤워하기'], c: 0, why: 'ACSM: 운동 전 5~10분 가볍거나 중간 강도로 몸을 데워요.' },
    { q: '지금 운동이 중간 강도인지 쉽게 알아보는 방법은?', a: ['말은 할 수 있지만 노래는 힘든 정도', '숨이 차서 한 마디도 못 하는 정도', '숨이 전혀 차지 않는 정도', '졸릴 정도'], c: 0, why: 'CDC talk test: 중간 강도면 말은 되지만 노래는 어려워요. 고강도면 몇 마디밖에 못 해요.' },
    { q: '오래 앉아 공부할 때 몸에 좋은 습관은?', a: ['틈틈이 일어나 몸을 움직이기', '쉬지 않고 계속 앉아 있기', '끼니 거르기', '밤새우기'], c: 0, why: 'WHO 2020 지침: 앉아 있는 시간을 줄이고, 가벼운 움직임이라도 자주 하는 게 좋아요.' },
  ],
  cs: [
    { q: '스택(stack)에서 데이터를 꺼내는 순서는?', a: ['나중에 넣은 것부터 (LIFO)', '먼저 넣은 것부터 (FIFO)', '크기 순서대로', '무작위로'], c: 0 },
    { q: '이진수 1010을 십진수로 바꾸면?', a: ['10', '12', '8', '5'], c: 0 },
    { q: '1바이트는 몇 비트일까?', a: ['8비트', '4비트', '16비트', '10비트'], c: 0 },
    { q: '정렬된 배열에서 이진 탐색의 시간 복잡도는?', a: ['O(log n)', 'O(n)', 'O(n²)', 'O(n log n)'], c: 0 },
    { q: 'HTML은 무엇의 줄임말일까?', a: ['HyperText Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language', 'Hyper Transfer Machine Language'], c: 0 },
    { q: '16진수 FF는 십진수로 얼마?', a: ['255', '256', '240', '15'], c: 0 },
    { q: '큐(queue)에 가장 먼저 넣은 데이터는 언제 나올까?', a: ['가장 먼저 나온다', '가장 나중에 나온다', '나오지 않는다', '무작위로 나온다'], c: 0 },
  ],
  ai: [
    { q: '정답(레이블)이 붙은 데이터로 학습하는 방식은?', a: ['지도학습', '비지도학습', '강화학습', '전이학습'], c: 0 },
    { q: '보상을 최대로 받도록 시행착오로 배우는 방식은?', a: ['강화학습', '지도학습', '비지도학습', '군집화'], c: 0 },
    { q: '학습 데이터에만 너무 맞춰져 새 데이터에서 성능이 떨어지는 현상은?', a: ['과적합', '과소적합', '정규화', '데이터 증강'], c: 0 },
    { q: '오차가 줄어드는 방향으로 가중치를 조금씩 고치는 방법은?', a: ['경사 하강법', '이진 탐색', '퀵 정렬', '해싱'], c: 0 },
    { q: '"튜링 테스트"를 제안한 사람은?', a: ['앨런 튜링', '존 폰 노이만', '클로드 섀넌', '찰스 배비지'], c: 0 },
    { q: '이미지 인식에 널리 쓰이는 신경망 구조는?', a: ['합성곱 신경망(CNN)', '연결 리스트', '해시 테이블', '관계형 데이터베이스'], c: 0 },
    { q: '비슷한 데이터끼리 묶는 비지도학습 기법은?', a: ['군집화(클러스터링)', '선형 회귀', '분류', '강화학습'], c: 0 },
    { q: '딥러닝에 GPU를 많이 쓰는 가장 큰 이유는?', a: ['병렬 연산에 강해서', '저장 용량이 커서', '전기를 쓰지 않아서', '인터넷이 빨라져서'], c: 0 },
  ],
  sport: [
    { q: '축구 한 팀이 경기장에서 뛰는 선수는 몇 명?', a: ['11명', '9명', '10명', '12명'], c: 0 },
    { q: '농구 한 팀이 코트에서 뛰는 선수는 몇 명?', a: ['5명', '6명', '7명', '4명'], c: 0 },
    { q: '마라톤 풀코스의 거리는?', a: ['42.195km', '40km', '21.0975km', '50km'], c: 0 },
    { q: '산소를 쓰며 오래 하는 걷기, 달리기 같은 운동은?', a: ['유산소 운동', '무산소 운동', '등척성 운동', '정적 스트레칭'], c: 0 },
    { q: '배구에서 한 팀이 공을 넘기기 전 칠 수 있는 최대 횟수는? (블로킹 제외)', a: ['3번', '2번', '4번', '5번'], c: 0 },
    { q: '태권도의 종주국은?', a: ['대한민국', '일본', '중국', '태국'], c: 0 },
  ],
  eng: [
    { q: '옴의 법칙에서 전압 V는?', a: ['전류 × 저항', '전류 ÷ 저항', '저항 ÷ 전류', '전류 + 저항'], c: 0 },
    { q: '전기 저항의 단위는?', a: ['옴(Ω)', '볼트(V)', '암페어(A)', '와트(W)'], c: 0 },
    { q: '전력의 단위는?', a: ['와트(W)', '쿨롱(C)', '헤르츠(Hz)', '테슬라(T)'], c: 0 },
    { q: '주파수의 단위는?', a: ['헤르츠(Hz)', '뉴턴(N)', '파스칼(Pa)', '켈빈(K)'], c: 0 },
    { q: '힘의 단위 1뉴턴(N)과 같은 것은?', a: ['1 kg·m/s²', '1 kg·m/s', '1 kg·m²', '1 J/s'], c: 0 },
  ],
  sci: [
    { q: '물의 화학식은?', a: ['H₂O', 'CO₂', 'O₂', 'NaCl'], c: 0 },
    { q: '빛의 속도는 대략 1초에 얼마나 갈까?', a: ['약 30만 km', '약 3만 km', '약 300 km', '약 3억 km'], c: 0 },
    { q: '태양계에서 가장 큰 행성은?', a: ['목성', '토성', '지구', '해왕성'], c: 0 },
    { q: '원자번호 1번 원소는?', a: ['수소', '헬륨', '산소', '탄소'], c: 0 },
    { q: '1953년 DNA 이중나선 구조를 발표한 사람들은?', a: ['왓슨과 크릭', '뉴턴과 라이프니츠', '퀴리 부부', '다윈과 월리스'], c: 0 },
    { q: '식물이 빛 에너지로 양분을 만드는 과정은?', a: ['광합성', '호흡', '증산 작용', '발효'], c: 0 },
    { q: '1기압에서 물이 끓는 온도는?', a: ['100℃', '90℃', '120℃', '80℃'], c: 0 },
  ],
  math: [
    { q: '1부터 10까지 모두 더하면?', a: ['55', '45', '50', '60'], c: 0 },
    { q: '2의 10제곱은?', a: ['1024', '1000', '512', '2048'], c: 0 },
    { q: '직각삼각형의 빗변 c와 두 변 a, b 사이의 관계는?', a: ['a² + b² = c²', 'a + b = c', 'ab = c²', 'a² − b² = c'], c: 0 },
    { q: '0! (0 팩토리얼)의 값은?', a: ['1', '0', '정의되지 않는다', '무한대'], c: 0 },
    { q: '주사위 하나를 던져 짝수가 나올 확률은?', a: ['1/2', '1/3', '1/6', '2/3'], c: 0 },
    { q: 'sin 90°의 값은?', a: ['1', '0', '1/2', '√2/2'], c: 0 },
  ],
  hum: [
    { q: '훈민정음을 만든 임금은?', a: ['세종대왕', '태조', '정조', '영조'], c: 0 },
    { q: '훈민정음이 반포된 해는?', a: ['1446년', '1392년', '1592년', '1910년'], c: 0 },
    { q: '"나는 생각한다, 그러므로 나는 존재한다"라고 한 철학자는?', a: ['데카르트', '칸트', '니체', '소크라테스'], c: 0 },
    { q: '셰익스피어의 작품이 아닌 것은?', a: ['돈키호테', '햄릿', '맥베스', '리어 왕'], c: 0 },
    { q: '시 「님의 침묵」을 쓴 시인은?', a: ['한용운', '윤동주', '김소월', '이육사'], c: 0 },
    { q: '『삼국유사』를 쓴 사람은?', a: ['일연', '김부식', '정약용', '이황'], c: 0 },
  ],
  soc: [
    { q: '대한민국 헌법 제1조 1항, "대한민국은 ○○○○이다."', a: ['민주공화국', '연방국가', '입헌군주국', '자유연합'], c: 0 },
    { q: '삼권분립에서 법을 만드는 곳은?', a: ['국회', '법원', '정부', '헌법재판소'], c: 0 },
    { q: '대한민국 국회의원의 임기는?', a: ['4년', '5년', '6년', '3년'], c: 0 },
    { q: '대한민국 대통령의 임기는?', a: ['5년 단임', '4년 중임', '6년 단임', '7년'], c: 0 },
    { q: '수요는 늘고 공급은 그대로라면 값은 대체로?', a: ['오른다', '내린다', '변하지 않는다', '0이 된다'], c: 0 },
    { q: '물가가 계속 오르는 현상은?', a: ['인플레이션', '디플레이션', '리세션', '디커플링'], c: 0 },
  ],
  biz: [
    { q: '회계 등식: 자산 = 부채 + ○○', a: ['자본', '매출', '비용', '현금'], c: 0 },
    { q: '마케팅 4P에 들어가지 않는 것은?', a: ['사람(People)', '제품(Product)', '가격(Price)', '유통(Place)'], c: 0 },
    { q: '손익분기점이란?', a: ['총수익과 총비용이 같아지는 지점', '매출이 가장 큰 지점', '비용이 0이 되는 지점', '주가가 가장 높은 지점'], c: 0 },
    { q: 'SWOT 분석에서 W는?', a: ['약점(Weakness)', '가치(Worth)', '지혜(Wisdom)', '주간(Week)'], c: 0 },
    { q: 'B2C는 누구와 누구의 거래일까?', a: ['기업과 소비자', '기업과 기업', '소비자와 소비자', '정부와 기업'], c: 0 },
  ],
  urban: [
    { q: '콘크리트가 특히 잘 버티는 힘은?', a: ['누르는 힘(압축)', '당기는 힘(인장)', '비트는 힘', '원심력'], c: 0 },
    { q: '철근콘크리트에서 철근이 주로 맡는 힘은?', a: ['당기는 힘(인장)', '누르는 힘(압축)', '열', '소리'], c: 0 },
    { q: '도시가 계획 없이 바깥으로 퍼져 나가는 현상은?', a: ['스프롤', '젠트리피케이션', '슬럼화', '압축 도시'], c: 0 },
    { q: '도심 기온이 주변보다 높은 현상은?', a: ['열섬 현상', '엘니뇨', '푄 현상', '기온 역전'], c: 0 },
    { q: '동네가 개발되며 원래 살던 사람들이 밀려나는 현상은?', a: ['젠트리피케이션', '스프롤', '도넛 현상', '열섬 현상'], c: 0 },
    { q: '서울 한가운데를 가로지르는 강은?', a: ['한강', '낙동강', '금강', '영산강'], c: 0 },
  ],
  art: [
    { q: '빛의 삼원색은?', a: ['빨강, 초록, 파랑', '빨강, 노랑, 파랑', '검정, 흰색, 회색', '빨강, 주황, 노랑'], c: 0 },
    { q: '「별이 빛나는 밤」을 그린 화가는?', a: ['빈센트 반 고흐', '클로드 모네', '파블로 피카소', '살바도르 달리'], c: 0 },
    { q: '「모나리자」를 그린 화가는?', a: ['레오나르도 다빈치', '미켈란젤로', '라파엘로', '렘브란트'], c: 0 },
    { q: '인쇄용 색상 CMYK에서 K는?', a: ['검정', '카키색', '켈빈', '코발트'], c: 0 },
    { q: '입체주의(큐비즘)를 대표하는 화가는?', a: ['파블로 피카소', '클로드 모네', '앤디 워홀', '요하네스 페르메이르'], c: 0 },
    { q: '풍속화 「씨름」, 「서당」을 그린 조선의 화가는?', a: ['김홍도', '신윤복', '정선', '장승업'], c: 0 },
  ],
  music: [
    { q: '악보의 포르테(f)는 어떻게 연주하라는 뜻?', a: ['세게', '여리게', '빠르게', '느리게'], c: 0 },
    { q: '"교향곡의 아버지"라 불리는 작곡가는?', a: ['하이든', '베토벤', '모차르트', '바흐'], c: 0 },
    { q: '교향곡 5번 「운명」을 작곡한 사람은?', a: ['베토벤', '브람스', '차이콥스키', '말러'], c: 0 },
    { q: '한 옥타브 안에 반음은 모두 몇 개?', a: ['12개', '7개', '8개', '10개'], c: 0 },
    { q: '보통 피아노 건반은 몇 개?', a: ['88개', '76개', '61개', '100개'], c: 0 },
    { q: '산조 장단 가운데 가장 느린 것은?', a: ['진양조', '휘모리', '자진모리', '중중모리'], c: 0 },
  ],
  liberal: [
    { q: '지구에서 가장 넓은 바다는?', a: ['태평양', '대서양', '인도양', '북극해'], c: 0 },
    { q: '올림픽 오륜기의 고리는 몇 개?', a: ['5개', '4개', '6개', '7개'], c: 0 },
    { q: '1년 가운데 낮이 가장 긴 절기는?', a: ['하지', '동지', '춘분', '추분'], c: 0 },
    { q: '한글날은 언제일까?', a: ['10월 9일', '10월 3일', '8월 15일', '3월 1일'], c: 0 },
    { q: '세계에서 가장 높은 산은?', a: ['에베레스트', 'K2', '킬리만자로', '백두산'], c: 0 },
    { q: '옛 국보 제1호였던 문화유산은?', a: ['숭례문', '흥인지문', '경복궁', '석굴암'], c: 0 },
  ],
  uos: [
    { q: '서울시립대가 있는 자치구는?', a: ['동대문구', '성북구', '중랑구', '광진구'], c: 0 },
    { q: '캠퍼스 남동쪽에 붙어 있는 산은?', a: ['배봉산', '북한산', '관악산', '인왕산'], c: 0 },
    { q: '캠퍼스 안 연못의 이름은?', a: ['하늘못', '자하연', '거울못', '달빛못'], c: 0 },
    { q: '서울시립대가 처음 문을 연 해는?', a: ['1918년', '1946년', '1961년', '1988년'], c: 0 },
    { q: '서울시립대를 세우고 지원하는 곳은?', a: ['서울특별시', '경기도', '사립 학교법인', '교육부 직할 국립'], c: 0 },
    { q: '2012년부터 시행해 화제가 된 시립대의 등록금 정책은?', a: ['반값 등록금', '등록금 전액 무료', '등록금 후불제', '등록금 두 배'], c: 0 },
    // 나무위키 '서울시립대학교' 문서(상징·역사·학부)와 배봉산·전농동 문서에서 고른 상식 (사용자 2026-12-09 "다 좋아")
    { q: '서울시립대의 교화(학교를 상징하는 꽃)는?', a: ['개나리', '목련', '진달래', '무궁화'], c: 0 },
    { q: '서울시립대의 교훈은?', a: ['진리·창조·봉사', '자유·평등·박애', '성실·근면·협동', '정직·용기·지혜'], c: 0 },
    { q: '이루매의 모델이 된 서울시립대 상징 동물은?', a: ['장산곶매', '독수리', '까치', '부엉이'], c: 0 },
    { q: '캠퍼스가 있는 전농동이라는 이름은 어디서 왔을까?', a: ['조선 임금이 농사 시범을 보이던 밭', '옛날 큰 소 시장', '농업학교 실습 농장', '한강 가의 넓은 논'], c: 0 },
    { q: '서울시립대 학생·동문·교직원을 함께 부르는 말은?', a: ['시대인', '시립인', '배봉인', '전농인'], c: 0 },
    { q: '서울시립대의 영문 이름은?', a: ['University of Seoul', 'Seoul National University', 'Seoul City College', 'Seoul Metropolitan University'], c: 0 },
    { q: '캠퍼스 옆 배봉산의 높이는?', a: ['108m', '308m', '508m', '836m'], c: 0 },
    { q: '서울시립대가 처음 문을 열 때의 이름은?', a: ['경성공립농업학교', '서울산업대학', '경성제국대학', '서울농업대학'], c: 0 },
    { q: '서울시립대 도시과학대학은 국내 몇 번째 도시과학대학일까?', a: ['첫 번째', '두 번째', '세 번째', '다섯 번째'], c: 0 },
  ],
};

// 장소. b = 건물 이름, area = 면 이름, poi = 지점, point = 직접 좌표
// 행동 type: lecture(청강), study, eat, cafe, shop, sleep, nap, exercise, job, wish, museum, show, idcard, scholarship, view, rest
// eat의 rest는 data/menus.json의 식당 id (학교 식단표: 학생회관 1층 학생식당 sc1, 2층 양식당 아느칸 sc2, 자연과학관 식당 nat, 100주년 기념관 이룸라운지 irum)
// 시간표 수업은 data/courses.json + src/timetable.js가 정한 건물에서 열린다 (건물이 있는 장소면 어디서나)
// 자작마루 소강당 공연 (show 행동의 lines). 동아리는 CLUBS 에 있는 곳만
const JAJAK_SHOWS = [
  '자작마루 소강당에서 클래식 기타 동아리 미지림의 정기연주회. 무대가 가까워 줄 튕기는 소리까지 들린다.',
  '극예술연구회의 소극장 연극. 객석이 작아서 배우 숨소리까지 들린다.',
  '중앙노래패 한소래의 공연. 작은 소강당이 꽉 차서 다 같이 손뼉을 쳤다.',
];
export const PLACES = [
  { id: 'gate', name: '정문', icon: '🚪', point: [-392, -30], r: 22, stamp: true, actions: [] },
  { id: 'hq', name: '대학본부', icon: '🏛️', b: '대학본부', stamp: true, actions: [
    { type: 'idcard', label: '학생증 발급받기' },
    { type: 'iddoor', label: '🪪 건물 출입 등록 (지하 1층 경비종합상황실)' }, // 학생증 강화 (idcard.js ID_PLUS)
    { type: 'scholarship', label: '장학금 신청하기' },
    { type: 'lostfound', label: '분실물 센터에 맡기기' },
  ] },
  { id: 'lib', name: '중앙도서관', icon: '📚', b: '중앙도서관', stamp: true, actions: [
    { type: 'study', label: '열람실에서 공부하기' },
    { type: 'libseat', label: '🪑 좌석 발권기 (자리 잡기·연장)' },
    // 4층 #UOS(전자정보실) PC 출력 (사용자 2026-12-10 "다 채워줘", 아이디어 '저렴하게 인쇄 가능한 교내 전산실·복사실'): 흑백 한 장 50원·컬러 300원,
    //   월~금 09:00~18:00 (중앙도서관 홈페이지 복사/출력·#UOS 안내, placeinfo.js libpc 카드). 출력 화면은 복사실과 같다 (facility.js runPrint)
    { type: 'print', label: '🖨️ 4층 전자정보실에서 과제 출력 (흑백 10장)', price: 500, until: 18 },
    { type: 'teammeet', label: '👥 3층 스터디룸 팀플 회의' },
    { type: 'allnight', label: '🌙 시험 전날 밤샘 공부' },
    { type: 'nap', label: '엎드려 잠깐 자기' },
  ] },
  { id: 'sc', name: '학생회관', icon: '🍚', b: '학생회관', stamp: true, actions: [
    { type: 'eat', rest: 'sc1' }, { type: 'eat', rest: 'sc2' },
    { type: 'idfood', label: '🪪 전자식권 등록 (1층 키오스크 관리사무실)' }, // 학생증 강화 (idcard.js ID_PLUS)
    { type: 'shop', label: '서점 들르기', shop: 'books' },
    { type: 'job', label: '서점 아르바이트 (2시간)', pay: 22000, hours: 2 },
    { type: 'cert', label: '🖨️ 무인 증명서 발급기 (2층 학생서비스센터 앞)', where: '학생회관 2층' },
    { type: 'notices', label: '📌 학교 공지 게시판' }, // 실제 학교 누리집 공지 (notices.js)
    { type: 'scholar', label: '🎓 학생서비스센터 장학 창구 (2층)' },
    // 학사·생활 심화 (uoslife.js): 조사 파일 14-1 보건소(2층), 15-1 대학일자리플러스센터(205호), 시험기간 학생회 야식사업
    { type: 'clinic', label: '🏥 보건소 진료 (2층, 무료)' },
    { type: 'career', label: '💼 대학일자리플러스센터 (205호)' },
    { type: 'ithelp', label: '💻 IT Help Center (2층) · 노트북·태블릿 대여' }, // 조사 파일 16-1 (uoslife.js, facility.js runITHelp)
    { type: 'snackline', label: '🍙 학생회 시험기간 야식사업' },
    { type: 'rooms', label: '🚪 과방·동아리방 들르기' }, // 동아리방·학생회 면접·시험 기간 과방 밤샘 (story_club.js, 사용자 2026-12-09)
    { type: 'bungeo', label: '🐟 C.C.C 붕어빵 (학생회관 앞 천막)' }, // 늦가을·겨울·초봄에만 (ccc_bungeo.js, 사용자 2026-12-10)
  ] },
  { id: 'it', name: '정보기술관', icon: '💻', b: '정보기술관', stamp: true, actions: [
    { type: 'lecture', subject: 'cs' }, { type: 'lecture', subject: 'eng' },
  ] },
  { id: 'c21', name: '21세기관', icon: '🏫', b: '21세기관', stamp: true, actions: [
    { type: 'lecture', subject: 'liberal' }, { type: 'lecture', subject: 'soc' },
    { type: 'lounge', label: '🛋️ 학생라운지에서 쉬기 (101호)' }, // uoslife.js, 조사 파일 16-8
  ] },
  { id: 'mirae', name: '미래관', icon: '📈', b: '미래관', actions: [{ type: 'lecture', subject: 'biz' }, { type: 'lecture', subject: 'math' }, { type: 'cert', label: '🖨️ 무인 증명서 발급기 (1층 로비)', where: '미래관 1층 로비' }] },
  { id: 'law', name: '법학관', icon: '⚖️', b: '법학관', actions: [{ type: 'lecture', subject: 'soc' }] },
  { id: 'humb', name: '인문학관', icon: '📜', b: '인문학관', actions: [{ type: 'lecture', subject: 'hum' }] },
  { id: 'natb', name: '자연과학관', icon: '🔬', b: '자연과학관', actions: [
    { type: 'lecture', subject: 'sci' }, { type: 'lecture', subject: 'math' },
    { type: 'eat', rest: 'nat' },
    { type: 'post', label: '📮 우편취급국 (1층)' },
  ] },
  // 대동제 무대 앞: 무대는 자연과학관을 등지고 서고, 관객은 그 앞 학생회관 쪽에서 본다 (사용자 2026-12-09 "우리가 무대를 보는 곳은 학관쪽이야 즉 무대는 자과관을 등지고 잇어").
  //   무대 가운데 (events.js FEST_STAGE -23, 26) 에서 학생회관 쪽으로 13m. 전에는 공연 보기가 자연과학관 문(무대 뒤)에 있었다
  { id: 'feststage', name: '대동제 무대 앞', icon: '🎤', point: [-23, 13], r: 6, actions: [
    { type: 'fest', label: '🎤 자연과학관 앞 특설무대 (대동제 마지막 밤)' },
  ] },
  { id: 'civil', name: '건설공학관', icon: '🏗️', b: '건설공학관', actions: [{ type: 'lecture', subject: 'urban' }] },
  { id: 'eng2', name: '창의혁신관', icon: '⚙️', b: '창의혁신관', actions: [{ type: 'lecture', subject: 'eng' }] },
  { id: 'aihall', name: '시대인재관', icon: '🤖', b: '시대인재관', stamp: true, actions: [{ type: 'lecture', subject: 'ai' }, { type: 'lecture', subject: 'cs' }] },
  { id: 'baebong', name: '배봉관', icon: '🏫', b: '배봉관', actions: [{ type: 'lecture', subject: 'urban' }, { type: 'lecture', subject: 'liberal' }] },
  { id: 'gsus', name: '국제도시과학대학원', icon: '🌆', b: '국제도시과학대학원', actions: [{ type: 'lecture', subject: 'urban' }] },
  { id: 'jeonnong', name: '전농관', icon: '🏫', b: '전농관', actions: [{ type: 'lecture', subject: 'liberal' }] },
  { id: 'gyeongnong', name: '경농관', icon: '🌱', b: '경농관', actions: [{ type: 'lecture', subject: 'sci' }] },
  { id: 'art', name: '조형관', icon: '🎨', b: '조형관', actions: [{ type: 'lecture', subject: 'art' }] },
  { id: 'music', name: '음악관', icon: '🎵', b: '음악관', stamp: true, actions: [{ type: 'lecture', subject: 'music' }] },
  { id: 'scitech', name: '과학기술관', icon: '🧪', b: '과학기술관', actions: [{ type: 'lecture', subject: 'sci' }, { type: 'lecture', subject: 'eng' }] },
  { id: 'fusion', name: '시대융합관', icon: '🧩', b: '시대융합관', actions: [{ type: 'lecture', subject: 'liberal' }, { type: 'lecture', subject: 'cs' }] },
  { id: 'changgong', name: '창공관', icon: '🚀', b: '창공관', actions: [{ type: 'lecture', subject: 'biz' }] },
  { id: 'media', name: '미디어관', icon: '🎬', b: '미디어관', actions: [{ type: 'lecture', subject: 'art' }] },
  { id: 'centennial', name: '100주년 기념관', icon: '💯', b: '100주년 기념관', stamp: true, actions: [{ type: 'lecture', subject: 'sport' }, { type: 'lecture', subject: 'liberal' }, { type: 'eat', rest: 'irum' }, { type: 'volley', label: '🏐 체육관 JUMP 배구 정기 운동' }, { type: 'hawk', label: '🦅 남쪽 벽 이루매 벽화 올려다보기' }] }, // hawk: campus_fun.js (사용자 2026-12-09)
  { id: 'museum', name: '박물관', icon: '🏺', b: '서울시립대학교박물관', stamp: true, actions: [{ type: 'museum', label: '전시 둘러보기' }] },
  { id: 'hall', name: '대강당', icon: '🎭', b: '대강당', stamp: true, actions: [{ type: 'show', label: '공연 보기' }] },
  // 자작마루 소강당: 1937년 건물을 고친 뒤 안에 생긴 작은 공연장, 동아리 공연이 많다 (나무위키 '서울시립대학교/캠퍼스', 2026-12-09). 공연은 하루 한 번 (대강당과 같이 센다)
  { id: 'jajak', name: '자작마루', icon: '🪵', b: '자작마루', actions: [{ type: 'rest', label: '잠깐 쉬어 가기' }, { type: 'show', label: '🎸 소강당에서 동아리 공연 보기', lines: JAJAK_SHOWS }] },
  { id: 'greenhouse', name: '자동화온실', icon: '🪴', b: '자동화온실', actions: [{ type: 'rest', label: '식물 구경하기' }] },
  { id: 'dorm', name: '기숙사', icon: '🛏️', b: ['국제학사(본관)', '국제학사(신관)', '생활관'], stamp: true, actions: [
    { type: 'sleep', label: '내 방에서 자기' },
    { type: 'dormlife', label: '🏠 생활관 생활 (입사 · 택배 · 외박 · 저녁)' },
    // 생활관 1층 식당은 2019년에 닫고 학생이 쓰는 주방·카페테리아가 됐다 (나무위키 '서울시립대학교/캠퍼스', 2026-12-09)
    { type: 'rest', label: '🍜 1층 공용 주방에서 라면 끓여 먹기', text: '1층 공용 주방에서 라면을 끓였다. 옆 테이블에서도 다들 야식 중이다.' },
  ] },
  { id: 'wellness', name: '웰니스센터', icon: '🏋️', b: '웰니스센터', actions: [{ type: 'exercise', label: '운동하기' }, { type: 'lecture', subject: 'sport' }] },
  { id: 'field', name: '운동장', icon: '⚽', area: '운동장', campus: true, stamp: true, actions: [{ type: 'exercise', label: '트랙 달리기' }, { type: 'jeonnong', label: '⚽ 전농체전 학과 대항 축구' }] },
  { id: 'pond', name: '하늘못', icon: '🌊', area: '하늘못', stamp: true, actions: [{ type: 'wish', label: '동전 던지고 소원 빌기' }, { type: 'fish', label: '🐟 잉어 잡기' }, { type: 'swim', label: '🏊 수영하기' }] }, // fish: campus_fun.js (사용자 2026-12-09), swim: campus_fun.js (사용자 2026-12-10)
  { id: 'jajuteo', name: '자주터', icon: '🌳', area: '자주터', stamp: true, actions: [{ type: 'rest', label: '벤치에 앉아 쉬기' }] },
  { id: 'peak', name: '배봉산 정상', icon: '⛰️', poi: { cat: 'peak' }, r: 18, stamp: true, actions: [{ type: 'view', label: '서울 내려다보기' }] },
  { id: 'cvs', name: '편의점', icon: '🏪', poi: { cat: 'convenience', name: '편의점', campus: true }, r: 9, actions: [{ type: 'shop', label: '편의점 들르기', shop: 'cvs' }] },
  // 교내 편의시설 (보수공사: "전농관 카페, 학관 카페, 편의점, 프린트 할 수 있는 곳(학관 지하) 등등 편의시설은 다 추가하기").
  // 근거: 2025~2026 블로그 사진 (/workspace/uos-online-research/photos/amenities·jeonnong-interior, 출처는 sources.md 9·14장):
  //   전농관 1층 'Cafe 이룸 & 이루매#'(카페와 이루매 굿즈샵), 학생회관 1층 카페, 학생회관 지하 1층 CU 편의점, 지하 1층 B120 복사실(글뱅크).
  //   값은 찾지 못해 게임용 어림값이다
  { id: 'irum', name: '카페 이룸·이루매샵', icon: '☕', b: '전농관', actions: [
    { type: 'cafe', label: '☕ 카페 이룸 아메리카노', drink: '아메리카노', price: 2500 },
    { type: 'shop', label: '🧸 이루매 굿즈샵 둘러보기', shop: 'goods' },
    { type: 'kagong', label: '💻 카공하기 (아메리카노 한 잔)', price: 2500 }, // 서브 퀘스트 '카페에서 카공' (사용자 2026-12-10)
  ] },
  { id: 'sccafe', name: '학생회관 카페', icon: '☕', b: '학생회관', actions: [{ type: 'cafe', label: '☕ 1층 카페 라테', drink: '카페라테', price: 3000 }] },
  { id: 'sccu', name: '학생회관 CU', icon: '🏪', b: '학생회관', actions: [{ type: 'shop', label: '🏪 지하 1층 CU 편의점', shop: 'cvs' }] },
  { id: 'print', name: '복사실 (학생회관 B120)', icon: '🖨️', b: '학생회관', actions: [{ type: 'print', label: '🖨️ 과제 출력하기 (흑백 10장)', price: 500 }] },
  { id: 'cafe1', name: '프리존', icon: '☕', poi: { cat: 'cafe', name: '프리존' }, r: 9, actions: [{ type: 'cafe', label: '아메리카노 한 잔', drink: '아메리카노', price: 2500 }] },
  { id: 'cafe2', name: '카페베네', icon: '☕', poi: { cat: 'cafe', name: '카페베네' }, r: 9, actions: [{ type: 'cafe', label: '라테 한 잔', drink: '카페라테', price: 3500 }] },
  // 수강신청 풀코스 (sugang.js): 정문 앞 레드포스 PC방 시립대점 (전농로 222 3층, 네이버 플레이스 37.58394, 127.05362 → 게임 좌표)
  { id: 'pcbang', name: '레드포스 PC방', icon: '🖥️', point: [-518.7, -92.9], r: 8, sign: { cat: 'internet_cafe', name: '레드포스 PC방' }, actions: [{ type: 'sugang', label: '🖥️ 수강신청 하기 (장바구니 → 정각 광클)' }, { type: 'ttedit' }] },
  // 아크(ARK) PC방: 망우로 74 지하 1층, 회기역 동쪽 (조사 places_offcampus.md 4번, 네이버 플레이스 37.5896075, 127.0613778 → 게임 좌표). 수강신청 두 번째 자리
  { id: 'ark', name: '아크 PC방', icon: '🖥️', point: [165.7, -719.6], r: 8, sign: { cat: 'internet_cafe', name: '아크 PC방' }, actions: [{ type: 'sugang', label: '🖥️ 수강신청 하기 (장바구니 → 정각 광클)' }, { type: 'ttedit' }] },
  // 하늘못 물가 나무 데크 (음악관 앞 가운데에서 반지름 11m, 방위 75°). 짜장면은 아래 잔디 계단으로 옮겼다 (사용자 2026-12-07)
  { id: 'deck', name: '하늘못 나무 데크', icon: '🎬', point: [195.3, -53.4], r: 8, actions: [] }, // 별빛 영화제 자리 (starlight.js)
  // 음악관 앞 잔디 계단 (흰 공 조명, 배봉탕 옆): 짜장면 시켜 먹는 곳 (사용자 2026-12-07, story_jjajang.js)
  { id: 'lawn', name: '음악관 앞 잔디 계단', icon: '🥢', point: [216.6, -46.5], r: 9, actions: [{ type: 'jjajang', label: '🥢 짜장면 시켜 먹기 (돗자리 모임)' }] },
  // 후문던전 (uoslife.js): 서울시립대 후문 바로 안 (망우로18다길 끝 캠퍼스 경계에서 학교 쪽 4m, 전주식당 북동쪽). 회기역에서 여기까지 찾아온다
  { id: 'backgate', name: '후문', icon: '🗝️', point: [128.4, -240.0], r: 9, actions: [{ type: 'dungeon', label: '🗝️ 후문던전 도전 (회기역에서 후문 찾아오기)' }] },
  // 자취방 (사용자 2026-12-07 "자취방은 그 망우로8길 15로 해줘 거기로 가면 자취방 퀘스트"): 망우로8길이 망우로10길을 건너 골목으로 이어지는 끝, 왼쪽 2층 집(OSM 건물 -1063014110) 서쪽 앞.
  //   지도 자료엔 번지가 없어 도로명주소 기초번호(20m마다, 왼쪽 홀수)로 어림: 15 = 길 시작에서 140~160m 왼쪽. 방 보기·계약과 첫 밤은 story_room.js
  { id: 'myroom', name: '자취방 (망우로8길 15)', icon: '🏠', point: [-230.5, -441.0], r: 7, actions: [{ type: 'myroom' }] },
  // 프라자당구장 (카카오맵: 전농로 222, 레드포스 PC방과 같은 건물 · 2026-12-07). 당구 내기는 story_pool.js
  // 코트 미니게임 (court_games.js, 아이디어 2026-12-08): 도서관 서쪽 실외 테니스장 두 면 (서쪽 철망 문 안쪽), 운동장 북쪽 농구장 서쪽 코트 가운데
  { id: 'tennis', name: '실외 테니스장', icon: '🎾', point: [134.0, -224.6], r: 7, actions: [{ type: 'tennis', label: '🎾 동기와 테니스 랠리' }] },
  { id: 'bball', name: '농구장', icon: '🏀', point: [-266.0, -312.0], r: 10, actions: [{ type: 'freethrow', label: '🏀 동기들과 자유투 내기' }] },
  { id: 'billiards', name: '프라자당구장', icon: '🎱', point: [-516.5, -96.5], r: 7, sign: { cat: 'billiards', name: '프라자당구장' }, actions: [{ type: 'pool', label: '🎱 동기와 당구 내기 (4구)' }] },
  // GS25 휘경럭키점 (카카오맵: 전농로38길 89 · 2026-12-07). 게임 지도엔 OSM 의 이름 없는 GS25 중 전농로38길 위 한 곳. 알바는 story_conv.js
  { id: 'gs25', name: 'GS25 휘경럭키점', icon: '🏪', point: [-289.6, -523.1], r: 7, sign: { cat: 'convenience', name: 'GS25' }, actions: [{ type: 'convjob', label: '🏪 편의점 아르바이트 (4시간)' }] },
  // 아워에라 서울시립대본점 (셀프 사진관, 전농로36나길 4 · 네이버 플레이스 37.5849946, 127.0528810 → 게임 좌표). 네 컷은 photobooth.js
  { id: 'ourera', name: '아워에라 (시대네컷)', icon: '📸', point: [-584.0, -209.5], r: 7, sign: { cat: 'photo', name: '아워에라' }, actions: [{ type: 'photobooth', label: '📸 동기들과 시대네컷 찍기' }] },
  // 통학 역 (OSM 역 노드 옆 출입구 앞): 청량리역은 역사 북쪽 왕산로 쪽, 회기역은 캠퍼스 쪽 남쪽 출입구
  // 청량리역 점은 고가(청량리역고가도로교) 북쪽 가 붉은 벽돌 보도 (V-World 항공: x -958 에서 보도 z 121 ~ 124, 게임 보도 123.5 ~ 126.4).
  // 서는 자리(spot)는 점 + (2, 2) = (-957, 124.8), 보도 한가운데.
  // 예전 (-958,131) 은 서쪽으로 가는 고가 차도 한가운데라 등교 길이 차도 위에서 시작했다
  { id: 'cheongnyangni', name: '청량리역', icon: '🚉', point: [-959, 122.8], r: 14, actions: [{ type: 'gohome', label: '🏠 집에 가기 (내일 아침 등교 길 고르기)' }] },
  { id: 'hoegi', name: '회기역', icon: '🚉', point: [-85.5, -735], r: 12, /* 2번 출구 아래 (OSM 출구 -94,-735 · 빵샘제빵소 앞 횡단보도 건너 골목 끝, 사용자 2026-12-08) */ actions: [{ type: 'mt', label: '🎒 총MT 출발 (상봉역에서 경춘선 · 대성리 1박 2일)' }, { type: 'troika', label: '🎉 트로이카 (회기 세 학교 밤 행사)' }, { type: 'gohome', label: '🏠 집에 가기 (내일 아침 등교 길 고르기)' }] },
  // 따릉이 경주 출발 (사용자 2026-12-10 아이디어.md "자전거 경주" 넣어줘, bike_race.js): 정보기술관 따릉이 대여소 (campus.json pois '서울시립대 정보기술관'). 정류장 2m 안 F 는 그대로 따릉이 빌리기
  { id: 'bikerace', name: '정보기술관 따릉이 정류장', icon: '🚲', point: [64.35, 29.37], r: 6, actions: [{ type: 'bikerace', label: '🚲 동기와 따릉이 경주 (박물관 앞 정류장까지)' }] },
];

export const SHOPS = {
  cvs: [
    { id: 'churu', name: '고양이 간식', price: 1500, desc: '캠퍼스 고양이와 친해지는 지름길' },
    { id: 'kimbap', name: '삼각김밥', price: 1300, desc: '편의점 대표 한 끼' },
    { id: 'banana', name: '바나나우유', price: 1700, desc: '달달한 단지 우유' },
    { id: 'ramen', name: '컵라면', price: 1500, desc: '뜨끈한 국물 (10분)' },
    { id: 'choco', name: '초코바', price: 1200, desc: '당 충전' },
    { id: 'energy', name: '에너지 음료', price: 2000, desc: '밤샘 공부의 친구' },
    { id: 'candy', name: '집중 사탕', price: 1000, desc: '먹고 나서 처음 하는 공부, 수업 경험치 1.5배' },
  ],
  books: [
    { id: 'note', name: '요약 노트', price: 3000, desc: '다음 수업 퀴즈에서 오답 하나를 지워 줘요' },
    { id: 'pen', name: '형광펜 세트', price: 2500, desc: '가방에 있으면 도서관 공부 경험치 +10' },
    { id: 'postcard', name: '캠퍼스 엽서', price: 1000, desc: '기념품. 가방에 쏙' },
    { id: 'keyring', name: '이루매 키링', price: 5000, desc: '학교 캐릭터 이루매 기념품' },
    { id: 'tumbler', name: '시립대 텀블러', price: 9000, desc: '가방에 있으면 카페 음료 ₩500 할인' },
  ],
  // 전농관 이루매 굿즈샵 (사진: 키링·스티커 타공판, 모자·수건, 창가의 이루매 인형, 포토존 'IRUMAE'S ROOM')
  goods: [
    { id: 'keyring', name: '이루매 키링', price: 5000, desc: '학교 캐릭터 이루매 기념품' },
    { id: 'sticker', name: '이루매 스티커', price: 2000, desc: '노트북에 붙이면 딱' },
    { id: 'doll', name: '이루매 인형', price: 15000, desc: '굿즈샵 창가에 앉아 있던 그 인형' },
    { id: 'tumbler', name: '시립대 텀블러', price: 9000, desc: '가방에 있으면 카페 음료 ₩500 할인' },
  ],
};

export const ITEMS = {
  churu: { name: '고양이 간식', icon: '🐟' },
  kimbap: { name: '삼각김밥', icon: '🍙', use: {} },
  banana: { name: '바나나우유', icon: '🍌', use: {} },
  ramen: { name: '컵라면', icon: '🍜', use: { min: 10 } },
  choco: { name: '초코바', icon: '🍫', use: {} },
  energy: { name: '에너지 음료', icon: '🥤', use: {} },
  candy: { name: '집중 사탕', icon: '🍬', use: { focus: 1 } },
  tteok: { name: '개교기념 떡', icon: '🍡', use: {} },
  note: { name: '요약 노트', icon: '📝' },
  pen: { name: '형광펜 세트', icon: '🖍️' },
  postcard: { name: '캠퍼스 엽서', icon: '💌' },
  keyring: { name: '이루매 키링', icon: '🦅' },
  tumbler: { name: '시립대 텀블러', icon: '🥛' },
  sticker: { name: '이루매 스티커', icon: '🏷️' },
  doll: { name: '이루매 인형', icon: '🧸' },
  printout: { name: '과제 출력물', icon: '📄' },
  cert: { name: '재학증명서', icon: '📃' },
  certGrade: { name: '성적증명서', icon: '📃' },
  plush: { name: '이루매 인형', icon: '🧸', use: { daily: true, text: '이루매 인형을 꼭 껴안았다. 힘이 난다!' } },
  badge: { name: '개교기념 배지', icon: '🎖️' },
  fest: { name: '대동제 손목밴드', icon: '🎟️' },
  blossom_photo: { name: '벚꽃 사진', icon: '🖼️' },
  idcard: { name: '학생증', icon: '🪪' },
  laptop: { name: '대여 노트북', icon: '💻', loan: true }, // IT Help Center 에서 30일 (s.flags.itLoan)
  tablet: { name: '대여 태블릿', icon: '📱', loan: true },
  oldbook: { name: '물려받은 교재', icon: '📘', book: true }, // 정송윤 선배가 물려준 교재 (story_book.js). 과목은 s.flags.book, 그 과목 시험 준비 +10% (exam.js prepOf)
  // 주운 물건: 대학본부에 맡기면 사례 (분실물)
  lost_wallet: { name: '주운 지갑', icon: '👛', lost: true },
  lost_buds: { name: '주운 무선 이어폰', icon: '🎧', lost: true },
  lost_umbrella: { name: '주운 우산', icon: '☂️', lost: true },
  lost_case: { name: '주운 필통', icon: '✏️', lost: true },
  lost_mouse: { name: '주운 무선 마우스', icon: '🖱️', lost: true },
  lost_card: { name: '주운 교통카드', icon: '💳', lost: true },
};

// 이루매 숨바꼭질: 하루에 한 곳에 숨는다. 찾은 자리마다 그 자리 스티커 (12종 도감)
export const IRUMAE_STICKERS = [
  { place: 'lib', name: '공부하는 이루매', icon: '📚', line: '쉿, 여기 열람실 앞이야. 시험 공부 중이었매!' },
  { place: 'sc', name: '학식 먹는 이루매', icon: '🍚', line: '오늘 학식 메뉴 봤어? 나는 벌써 두 그릇째야.' },
  { place: 'pond', name: '소원 비는 이루매', icon: '🌊', line: '하늘못에 동전 던지고 소원 빌었어. 무슨 소원인지는 비밀!' },
  { place: 'jajuteo', name: '낮잠 자는 이루매', icon: '😴', line: '자주터 벤치는 햇볕이 딱 좋아. 쿨쿨… 앗, 들켰다!' },
  { place: 'field', name: '달리는 이루매', icon: '🏃', line: '운동장 한 바퀴만 더! 날개보다 다리가 빠르다고.' },
  { place: 'music', name: '노래하는 이루매', icon: '🎵', line: '음악관에서 노래 연습 중이야. 삐요~ 아니, 매~!' },
  { place: 'museum', name: '탐험하는 이루매', icon: '🏺', line: '박물관에 학교가 1918년에 문을 열었다고 나와 있어. 나보다 형님이야!' },
  { place: 'hall', name: '박수 치는 이루매', icon: '👏', line: '대강당 공연 끝! 날개로 박수 치느라 힘들었어.' },
  { place: 'aihall', name: '코딩하는 이루매', icon: '💻', line: '시대인재관에서 코딩 중… 버그는 부리로 콕 쪼아 잡지!' },
  { place: 'gate', name: '환영하는 이루매', icon: '👋', line: '정문에서 신입생을 기다리고 있었어. 어서 와!' },
  { place: 'centennial', name: '응원하는 이루매', icon: '📣', line: '100주년 기념관 앞에서 응원 연습! 시립대 파이팅!' },
  { place: 'hq', name: '학생증 든 이루매', icon: '🪪', line: '대학본부에서 학생증 새로 받았어. 사진 잘 나왔지?' },
];
// 스티커를 모은 만큼 주는 선물 (한 번씩)
export const IRUMAE_GIFTS = [
  { n: 3, item: 'keyring', text: '스티커 3장! 이루매가 키링을 선물했어요' },
  { n: 6, item: 'tumbler', text: '스티커 6장! 이루매가 시립대 텀블러를 선물했어요' },
  { n: 12, item: 'plush', text: '스티커 12장 모두 모았어요! 이루매 인형을 받았어요' },
];
export const IRUMAE_HELLO = [
  '이루매가 날개를 파닥이며 반겨요.',
  '이루매가 고개를 갸웃하더니 깡충 뛰어요.',
  '이루매가 부리로 가방을 톡톡 두드려요.',
];

// 하루 캠퍼스 행사 (평일·주말마다 하나, 시험 기간과 학교 기념일은 따로). place 는 PLACES id
export const CAMPUS_EVENTS = {
  // 푸드트럭 세 대: 창공관과 인문학관 사이 중앙로(캠퍼스 대로) 위 at 을 가운데로 나란히 (사용자 2026-12-07), 트럭마다 파는 것이 다르다 (events.js truckRow)
  foodtruck: { name: '푸드트럭', icon: '🚚', place: 'changgong', at: [119, -125.5], hours: [11, 19], prop: 'cart', color: '#e0533d',
    news: '창공관과 인문학관 사이 중앙로에 푸드트럭 세 대가 왔어요',
    trucks: [
      { name: '닭꼬치', color: '#e0533d', menu: [{ name: '닭꼬치', icon: '🍢', price: 3500 }] },
      { name: '와플', color: '#d9862b', menu: [{ name: '와플', icon: '🧇', price: 3000 }] },
      { name: '회오리 감자', color: '#3f7fc0', menu: [{ name: '회오리 감자', icon: '🥔', price: 4000 }] },
    ],
    menu: [{ name: '닭꼬치', icon: '🍢', price: 3500 }, { name: '와플', icon: '🧇', price: 3000 }, { name: '회오리 감자', icon: '🥔', price: 4000 }] },
  // 버스킹은 날마다 하늘못, 자주터, 대강당 앞 중 한 곳 (places). news·BUSKING_LINES 의 {at} 은 그 장소 이름
  busking: { name: '버스킹 공연', icon: '🎸', place: 'pond', places: ['pond', 'jajuteo', 'hall'], hours: [16, 21], prop: 'stage', color: '#2f6fb3',
    news: '{at} 앞에서 버스킹 공연이 열려요' },
  // 플리마켓: 천막 네 동 (stalls), 물건은 어느 천막에서나 같은 목록
  flea: { name: '플리마켓', icon: '🛍️', place: 'jajuteo', hours: [12, 18], prop: 'tents', color: '#3f9a5b',
    stalls: [{ name: '헌책·문구', color: '#3f9a5b' }, { name: '손수 만든 소품', color: '#c0563a' }, { name: '옷·잡화', color: '#5b4aa8' }, { name: '간식·음료', color: '#d9862b' }],
    news: '자주터에 플리마켓 천막 네 동이 섰어요',
    sell: [{ id: 'note', price: 1500 }, { id: 'postcard', price: 500 }, { id: 'keyring', price: 3500 }, { id: 'candy', price: 600 }, { id: 'pen', price: 1500 }] },
  quiz: { name: '이루매 깜짝 퀴즈', icon: '❓', place: 'hq', hours: [10, 17], prop: 'tent', color: '#1d3a6b',
    news: '대학본부 앞에서 이루매 깜짝 퀴즈! 맞히면 상금' },
  snack: { name: '시험 기간 간식 나눔', icon: '🍙', place: 'lib', hours: [18, 23], prop: 'tent', color: '#d9862b',
    news: '시험 기간 응원! 중앙도서관 앞에서 간식을 나눠 줘요', gift: ['kimbap', 'banana', 'energy', 'choco'] },
  founding: { name: '개교기념일 축하 부스', icon: '🎂', place: 'hq', hours: [9, 18], prop: 'tent', color: '#1d3a6b',
    news: '오늘은 개교기념일(5월 1일)! 대학본부 앞에서 떡과 기념 배지를 나눠 줘요' },
  clubfair: { name: '동아리 박람회', icon: '🎪', place: 'jajuteo', hours: [0, 24], allDay: true, prop: 'tents', color: '#3f9a5b', // 시간 상관없이 늘 (사용자 2026-12-07)
    news: '새 학기 동아리 박람회! 자주터에 분과별 동아리 천막이 줄지어 섰어요', stalls: 'branches' },
  blossom: { name: '벚꽃 주말', icon: '🌸', place: 'pond', hours: [10, 20], prop: 'tent', color: '#e58fb0',
    news: '벚꽃 주말! 하늘못 앞에서 벚꽃 음료와 사진 부스가 열려요',
    menu: [{ name: '벚꽃 라테', icon: '🌸', price: 3500 }, { name: '딸기 찹쌀떡', icon: '🍓', price: 2500 }] },
  festival: { name: '대동제', icon: '🎆', place: 'natb', hours: [12, 23], prop: 'stage', color: '#b23a8a', // 무대는 대강당과 21세기관 사이 자연과학관 앞 (events.js FEST_STAGE, 사용자 2026-12-09)
    news: '대동제 기간! 자연과학관 앞 특설무대에서 공연과 먹거리 부스가 열려요',
    menu: [{ name: '떡볶이', icon: '🌶️', price: 3000 }, { name: '닭꼬치', icon: '🍢', price: 3500 }, { name: '슬러시', icon: '🧊', price: 2000 }] },
};
// 동아리 박람회 (자주터, 늘 열림 — 사용자 2026-12-07 "동아리 부스 상시"): 천막마다 동아리 하나. 한 곳에 들면 혜택이 있고, 언제든 다시 와서 바꿀 수 있다
// 동아리 혜택: 가입한 동아리의 buff 로 정해진다 (기본은 분과마다, 봉사 동아리는 volunteer)
export const CLUB_PERKS = {
  band: '버스킹·대동제 공연 보기 경험치 2배',
  photo: '이루매를 찾으면 경험치 +20',
  hiking: '배봉산 정상에서 서울을 내려다보면 경험치 +30',
  volunteer: '분실물을 돌려주면 경험치 2배',
  coding: '이루매 깜짝 퀴즈 상금 2배',
};
// 분과: 동아리 박람회 천막 한 동씩
export const CLUB_BRANCHES = [
  { id: 'perform', name: '공연분과', icon: '🎤', color: '#2f6fb3', buff: 'band' },
  { id: 'sports', name: '체육분과', icon: '⚽', color: '#3f7f4a', buff: 'hiking' },
  { id: 'culture', name: '교양분과', icon: '🎨', color: '#c0563a', buff: 'photo' },
  { id: 'humanities', name: '학술인문분과', icon: '🔬', color: '#5b4aa8', buff: 'coding' },
  { id: 'society', name: '학술사회분과', icon: '📊', color: '#7a4fa0', buff: 'coding' },
  { id: 'religion', name: '종교분과', icon: '🕊️', color: '#d9862b', buff: 'volunteer' },
];
// 서울시립대 중앙동아리 46곳: 학교 누리집 캠퍼스 생활 > 동아리 현황 (분과, 소개, 동아리방 위치. 2026-12 확인).
// 한마디(line)는 2026 가을 에브리타임 모집 글에서. id 가운데 band·photo·hiking·volunteer·coding 은 예전 가상 동아리 id 라 옛 저장이 뜻 맞는 동아리로 이어진다
export const CLUBS = [
  { id: 'amicus', name: 'AMICUS', kind: '서울시립대학교 응원단', branch: 'perform', room: '학생회관 B124호', icon: '📣', line: '응원가 네 곡 가운데 "시대의 이름으로"를 제일 많이 불러요. 같이 외쳐 봐요!' }, // 나무위키 응원단 문단 (2026-12-09), 가사·음원은 넣지 않는다
  { id: 'mulink', name: 'MU:LINK', kind: '디제잉&문화기획 동아리', branch: 'perform', room: '학생회관 344호', icon: '🎧' },
  { id: 'rah', name: 'R.A.H', kind: '스트릿 댄스 동아리', branch: 'perform', room: '학생회관 B109호', icon: '🕺' },
  { id: 'band', name: 'Thrash AL', kind: '중앙 락 밴드 동아리', branch: 'perform', room: '학생회관 B122호', icon: '🎸' },
  { id: 'truhz', name: 'Tru-Hz', kind: '중앙 흑인음악 동아리', branch: 'perform', room: '학생회관 B107호', icon: '🎤' },
  { id: 'zephaniah', name: 'ZEPHANIAH', kind: '중앙 락 밴드 동아리', branch: 'perform', room: '학생회관 B123호', icon: '🤘' },
  { id: 'geukyeon', name: '극예술연구회', kind: '연극을 통한 인간관 확립', branch: 'perform', room: '학생회관 327호', icon: '🎭' },
  { id: 'mijirim', name: '미지림', kind: '클래식 기타 동아리', branch: 'perform', room: '학생회관 326호', icon: '🎼', line: '서른여덟 해째 이어 온 클래식 기타 동아리예요. 매 학기 정기연주회 해요!' },
  { id: 'saebyeok', name: '새벽을알리는소리', kind: '중앙 합창 동아리', branch: 'perform', room: '학생회관 B124호', icon: '🎶' },
  { id: 'eolssigu', name: '얼씨구', kind: '중앙풍물굿패', branch: 'perform', room: '학생회관 353호', icon: '🥁' },
  { id: 'cantabile', name: '칸타빌레', kind: '아마추어 오케스트라 동아리', branch: 'perform', room: '학생회관 351호', icon: '🎻' },
  { id: 'hansorae', name: '한소래', kind: '중앙노래패', branch: 'perform', room: '학생회관 330호', icon: '🎙️' },
  { id: 'avalon', name: 'AVALON', kind: '보드게임 동아리', branch: 'culture', room: '학생회관 336호', icon: '🎲', line: '보드게임이라면 밤새도 좋아요!' },
  { id: 'movementary', name: 'Movementary', kind: '중앙영상제작&영화감상 동아리', branch: 'culture', room: '학생회관 333호', icon: '🎬' },
  { id: 'grimnuri', name: '그림누리', kind: '서브컬처 전반 동아리', branch: 'culture', room: '학생회관 338호', icon: '✏️' },
  { id: 'photo', name: '눈동자', kind: '디지털&아날로그 사진 동아리', branch: 'culture', room: '학생회관 B103호', icon: '📷' },
  { id: 'yeonmuk', name: '연묵회', kind: '붓글씨와 캘리그라피 연구', branch: 'culture', room: '학생회관 329호', icon: '🖌️' },
  { id: 'uostar', name: 'UOStar', kind: '중앙 천체관측 및 천문학 동아리', branch: 'culture', room: '학생회관 337호', icon: '🔭' },
  { id: 'siripgo', name: '시립GO', kind: '바둑동아리', branch: 'culture', room: '학생회관 334호', icon: '⚫' },
  { id: 'ccc', name: 'C.C.C', kind: '캠퍼스 복음화', branch: 'religion', room: '학생회관 352호', icon: '✝️' },
  { id: 'ivf', name: 'IVF', kind: '성경연구와 대학복음화', branch: 'religion', room: '학생회관 347호', icon: '📖' },
  { id: 'hiking', name: 'AMI', kind: '산악부', branch: 'sports', room: '학생회관 339호', icon: '⛰️', line: '배봉산은 우리 뒷마당이죠. 주말마다 올라가요.' },
  { id: 'bust', name: 'BUST', kind: '중앙 스쿼시 동아리', branch: 'sports', room: '미래관 B211호', icon: '🥎' },
  { id: 'flyingfish', name: 'Flying Fish', kind: '스쿠버 다이빙 동아리', branch: 'sports', room: '미래관 B210호', icon: '🤿' },
  { id: 'levelup', name: 'Level Up', kind: '중앙 게임&E-스포츠 동아리', branch: 'sports', room: '학생회관 354호', icon: '🎮' },
  { id: 'jump', name: 'JUMP', kind: '중앙 배구 동아리', branch: 'sports', room: '학생회관 B110호', icon: '🏐' },
  { id: 'scuba', name: 'SCUBA', kind: '중앙 농구 동아리', branch: 'sports', room: '미래관 B208호', icon: '🏀' },
  { id: 'scutta', name: 'SCUTTA', kind: '중앙 탁구 동아리', branch: 'sports', room: '학생회관 331호', icon: '🏓' },
  { id: 'smash', name: 'SMASH', kind: '중앙 배드민턴 동아리', branch: 'sports', room: '학생회관 349호', icon: '🏸' },
  { id: 'tube', name: 'TUBE', kind: '미래를 지향하는 자전거 동아리', branch: 'sports', room: '미래관 B212호', icon: '🚴' },
  { id: 'falcons', name: 'UOS FALCONS', kind: '야구를 통한 심신단련', branch: 'sports', room: '학생회관 332호', icon: '⚾' },
  { id: 'uostc', name: 'UOSTC', kind: '중앙 테니스 동아리', branch: 'sports', room: '학생회관 356호', icon: '🎾' },
  { id: 'kendo', name: '검도부', kind: '검도를 통한 심신단련', branch: 'sports', room: '미래관 B209호', icon: '🤺' },
  { id: 'shooting', name: '사격회', kind: '사격을 통한 심신단련', branch: 'sports', room: '학생회관 B207호', icon: '🎯' },
  { id: 'soccer', name: '아마축구부', kind: '중앙 축구 동아리', branch: 'sports', room: '미래관 B207호', icon: '⚽' },
  { id: 'jiho', name: '지호', kind: '유도부', branch: 'sports', room: '건설공학관 B101호', icon: '🥋' },
  { id: 'haneulsi', name: '하늘시', kind: '한국의 전통 활쏘기, 국궁 동아리', branch: 'sports', room: '학생회관 341호', icon: '🏹', line: '우리 전통 활쏘기, 국궁이에요. 활 한번 당겨 보러 오세요!' },
  { id: 'hoeori', name: '회오리', kind: '태권도부', branch: 'sports', room: '학생회관 B106호', icon: '👊' },
  { id: 'gaia', name: 'GAIA', kind: '야생조류 연구회', branch: 'humanities', room: '학생회관 350호', icon: '🐦' },
  { id: 'coding', name: 'QUIPU', kind: 'IT 학술 동아리', branch: 'humanities', room: '학생회관 342호', icon: '💻' },
  { id: 'volunteer', name: 'YES UOS', kind: '중앙봉사 동아리', branch: 'humanities', room: '학생회관 340호', icon: '🤝', buff: 'volunteer' },
  { id: 'zetin', name: 'ZETIN', kind: '마이크로 로봇 연구', branch: 'humanities', room: '학생회관 348호', icon: '🤖' },
  { id: 'enactus', name: '인액터스', kind: '실전창업학회', branch: 'society', room: '학생회관 346호', icon: '💡' },
  { id: 'stock', name: '증권연구회', kind: '증권 학습 및 가치투자문화 정착', branch: 'society', room: '학생회관 355호', icon: '📈' },
  { id: 'jisil', name: '지실', kind: '사회봉사를 통한 정의 구현', branch: 'society', room: '학생회관 345호', icon: '📚', buff: 'volunteer', line: '아이들 공부를 함께 봐 주는 교육봉사 동아리예요.' },
  { id: 'uoslife', name: 'UOS LIFE', kind: 'IT 앱 개발&운영 동아리', branch: 'society', room: '학생회관 343호', icon: '📱' },
];
for (const c of CLUBS) { c.buff ||= CLUB_BRANCHES.find((b) => b.id === c.branch).buff; c.perk = CLUB_PERKS[c.buff]; c.color = CLUB_BRANCHES.find((b) => b.id === c.branch).color; }
export const BUSKING_LINES = [
  '어쿠스틱 기타 소리가 {at} 둘레로 잔잔히 퍼진다. 다 같이 박수!',
  '밴드 동아리가 신곡을 처음 공개했다. 생각보다 훨씬 좋다.',
  '노을 지는 {at} 앞, 잔잔한 발라드에 다들 휴대폰 불빛을 흔든다.',
  '앵콜! 앵콜! 결국 한 곡 더 듣고 왔다.',
];
// 대동제 밤 (어두워진 뒤) 공연 보기
export const FESTIVAL_NIGHT_LINES = [
  '펑! 무대 뒤 하늘에 불꽃이 터지자 자연과학관 앞이 함성으로 가득 찼다.',
  '마지막 곡과 함께 불꽃이 연달아 터졌다. 올해 대동제도 저물어 간다.',
  '친구와 나란히 서서 불꽃을 올려다봤다. 사진보다 눈으로 보는 게 낫다.',
];
export const FESTIVAL_LINES = [
  '특설무대 위 초대 가수의 노래에 모두가 떼창!',
  '동아리 연합 무대가 끝나자 하늘에 불꽃이 터졌다.',
  '주점 거리에서 친구들과 떡볶이를 나눠 먹었다. 축제는 역시 이 맛.',
];

// 등장인물 명단(docs/아이디어.md)에서 주요 13명(story_freshman.js CAST) 다음 사람들: 군중 속 이름 있는 1학년 (population.js)
// (docs/구현계획.md "나머지는 군중 속 이름 있는 학생으로", 사용자 2026-12-07 "3도 그 순서로 해줘")
export const NAMED_STUDENTS = ['김의진', '고건우', '안세진', '고대영', '김민준', '김도현', '조형준', '강예린', '김주영', '김희서', '진영민', '유민지', '박병주', '이찬영',
  '정명진', '이재혁', '성유민', '이영은', '양다희', '박세환', '김현서', '김경민', '도건휘', '장수빈', '최성관', '정채안', '김지우', '김지연'];

// 고양이. home은 PLACES의 id
export const CATS = [
  { id: 'cheese', name: '치즈', fur: '#e8a25a', patch: '#f3d2a2', home: 'jajuteo', note: '자주터 터줏대감. 햇볕 드는 자리를 귀신같이 안다.' },
  { id: 'godeung', name: '고등어', fur: '#7d7f84', patch: '#bfc2c6', home: 'pond', note: '하늘못 물고기를 구경만 한다. 잡지는 않는다.' },
  { id: 'kkamang', name: '까망이', fur: '#222225', home: 'lib', note: '도서관 앞 계단에서 시험 기간을 함께 버틴다.' },
  { id: 'samsaek', name: '삼색이', fur: '#f2efe9', patch: '#d78a45', home: 'sc', note: '학식 시간마다 학생회관 근처에 나타난다.' },
  { id: 'huin', name: '흰둥이', fur: '#f5f5f2', home: 'it', note: '정보기술관 앞 노트북 가방 위에서 자는 걸 좋아한다.' },
  // 건공이: 건설공학관 둘레에 사는 치즈색 고양이, 건축공학과 마스코트 (사용자 2026-12, docs/아이디어.md·구현계획.md)
  // 사용자 2026-12-07 "얘가 유명한 고양이야": 별 이름표, 조금 더 큰 몸 (서울시립대신문 2017-03 인터뷰 "날렵하지 않은 편", "개냥이")
  // 무늬: 머리·꼬리까지 온몸 주황 줄무늬 (조사 사진 uos-online-research/photos/geongong-cat), 머리는 몸보다 조금 밝게
  { id: 'geongong', name: '건공이', fur: '#d98a45', patch: '#e6a463', home: 'civil', famous: true, scale: 1.2,
    note: '시립대에서 제일 유명한 고양이이자 건축공학과 마스코트. 건설공학관에 살아서 이름이 건공이다. 사람을 피하지 않는 개냥이라 쓰다듬어도 가만히 있지만, 기분이 상하면 할퀸다. 에브리타임 팬 단톡방엔 400명쯤 모여 있어 시립대 단톡방 가운데 가장 크다고 한다.' }, // 팬 단톡방: 나무위키 '서울시립대학교/이야기' (2026-12-09)
  // 인문이: 나무위키 '서울시립대학교/이야기' 고양이 문단에 건공이 말고 이름이 붙은 고양이로 적혀 있다 (2026-12-09).
  //   사는 곳(인문학관)은 이름으로 짐작했다. 털은 흰 바탕에 검은색·치즈색이 조금 섞였다 (사용자 2026-12-10 "흰색 계열에 검은, 치즈 색이 약간 섞인?"):
  //   몸·다리·귀는 흰색, 머리는 옅은 치즈색, 꼬리는 검은색 (npc.js makeCat 은 무늬 칸이 머리·꼬리뿐이라 둘로 나눠 칠한다)
  { id: 'inmun', name: '인문이', fur: '#f3f0ea', patch: '#e3b98a', tail: '#2a292b', home: 'humb', note: '건공이 말고도 이름이 붙은 캠퍼스 고양이. 이름을 보면 인문학관 고양이인가 보다.' },
];

// 이름 있는 인물. at 좌표는 OSM 미터 좌표, place 기준이면 placeOffset
export const PEOPLE = [
  {
    id: 'senior', name: '정송윤 선배', place: 'gate', at: [-372, -33], face: -Math.PI / 2,
    look: { shirt: '#202a52', pants: '#2d3440', hair: '#2e2420', bag: null, hairStyle: 0, gwajam: {} }, // 과잠 (사용자 2026-12-07, gwajam.js). 등판이 보이게 가방은 뺐다
    talk: [
      '어서 와, 시립대는 처음이지? 나는 오리엔테이션 도우미 정송윤이야.',
      '움직이는 건 WASD나 방향키, 화면을 한 번 누르면 마우스로 방향을 바꿔. 말 걸거나 들어갈 땐 F! 휴대폰이면 왼쪽을 끌면 걷고 오른쪽을 끌면 둘러봐.',
      '건물 가까이 가서 F를 누르면 수업도 듣고 밥도 먹을 수 있어. M을 누르면 캠퍼스 지도가 나와.',
      '회기역 쪽 후문은 하늘못에서 이름을 딴 "하늘문"이야. 가는 길이 복잡해서 "회기 던전"이라고 불러. 처음엔 정문으로 와!', // 나무위키 '서울시립대학교/캠퍼스' 출입문 (2026-12-09)
      '명소에 가면 도장이 찍혀. 다 모으면 진짜 시립대 사람이지. 먼저 대학본부에 가서 학생증부터 받아 와!',
    ],
  },
  {
    id: 'club', name: '동아리 홍보 중인 학생', place: 'jajuteo', at: null,
    look: { shirt: '#f2c14e', pants: '#3b4a6b', hair: '#4a3426', bag: null, hairStyle: 2, outer: 1, inner: '#ffffff' },
    talk: [
      '안녕! 우리 동아리 구경할래? 지금은 홍보 기간이라 전단지만 나눠 주고 있어.',
      '자주터는 날씨 좋은 날 다들 모여서 쉬는 곳이야. 고양이 치즈도 여기 자주 와.',
      '배구 동아리 JUMP 들어올래? 서브 퀘스트에서 \'동아리 배구\'를 받고 100주년 기념관 체육관으로 오면 같이 운동해!',
    ],
  },
  {
    id: 'gradsr', name: '졸업반 선배', place: 'lib', at: null,
    look: { shirt: '#5a6270', pants: '#1f1f22', hair: '#1d1a19', bag: '#2c4a6e', hairStyle: 3, outer: 2, inner: '#d9d2c3', sling: true },
    talk: [
      '시험 기간엔 중앙도서관 자리 잡기가 전쟁이야. 미리미리 와.',
      '공부하면 경험치가 꽤 올라. 수업 퀴즈는 요약 노트가 있으면 훨씬 쉬워져. 학생회관 서점에서 팔아.',
      // 학풍·진로 (나무위키 '서울시립대학교/학풍'·학부 문서, 2026-12-09). 합격자 수 같은 숫자는 넣지 않는다
      '우리 학교는 분위기가 차분하고 성실하다는 말을 많이 들어. 시험이랑 자격증에 강해서 공무원이 된 선배도 많고.',
      '세무학과는 7급 세무직 합격자를 많이 내기로 유명하대. 도시과학대학은 국내 첫 도시과학대학이고.',
    ],
  },
  // 이스터에그 (사용자 2026-12-07 "고상기 교수님(창공관 근처)이랑 대화하면 오백만 원 입금"): 창공관 남쪽 광장. 연구 분야·연구실은 professors_data.js
  {
    id: 'kosangki', name: '고상기 교수님', place: 'changgong', at: [129, -149.5], face: 0, gift: 5000000,
    look: { shirt: '#3a4556', pants: '#2a2b30', hair: '#2a2420', bag: null, hairStyle: 0, outer: 2, inner: '#e9e7e1' },
    talk: [
      '오, 여기까지 찾아왔네요. 창공관 217호 고상기예요.',
      '인공지능이랑 스포츠 데이터 분석을 연구해요. 궁금한 거 있으면 연구실로 와요.',
      '캠퍼스 구석구석 다니느라 고생 많았죠? 장학금이라 생각하고 받아요!',
    ],
  },
  {
    id: 'hiker', name: '등산하는 주민', place: 'peak', at: null,
    look: { shirt: '#c0392b', pants: '#5a4a3c', hair: '#8a8a8a', bag: '#20262e', hairStyle: 4, outer: 2, inner: '#e8e0c8', shoe: '#6b4a33' },
    talk: [
      '여기가 배봉산 정상이에요. 학교가 한눈에 보이죠?',
      '날 좋은 날엔 저 멀리 북한산까지 보인다니까요.',
      // 배봉산 이야기 (나무위키 '배봉산'·'사도세자' 무덤 문단, 2026-12-09)
      '높이는 108미터밖에 안 돼요. 2015년까지 군부대가 있어서 꼭대기가 이렇게 넓고 평평하답니다.',
      '사도세자의 첫 무덤이 이 산자락에 있었대요. 정조 임금이 1789년에 수원으로 옮겼고요.',
    ],
  },
];

// 동네 맛집 (맛집 수첩): 음식점·카페·술집 자료와 출처는 food_spots.js
export { FOOD_SPOTS };
export const FOOD_TYPES = { food: '음식점', cafe: '카페', bar: '술집' };
// 동네 가게 영업시간 (사용자 2026-12-09 "열때까지 기다리기 넣을 까": 새벽 3시에도 초밥집이 열려 있었다).
//   가게마다 실제 시간을 모아 두지 않아 종류별 기본값 [여는 시각, 닫는 시각]. 26 = 다음 날 새벽 2시
export const FOOD_HOURS = { food: [10, 22], cafe: [9, 22], bar: [17, 26] };
export const shopOpen = ([o, c], h) => (h >= o && h < c) || h + 24 < c;
// 맛집 수첩(s.food)에 적은 카페 수: 서브 퀘스트 '카페 맛집 5곳' (사용자 2026-12-10 아이디어 "카페 맛집 찾기"). 음식점·술집은 세지 않는다
export const CAFES = new Set(FOOD_SPOTS.filter((f) => f.type === 'cafe').map((f) => f.id));
export const cafeCount = (s) => Object.keys(s.food || {}).filter((id) => CAFES.has(id)).length;
PLACES.push(...FOOD_SPOTS.map((f) => ({ id: `food_${f.id}`, name: f.name, icon: f.icon, poi: { cat: f.cat || 'restaurant', name: f.poi, campus: false }, r: 7, food: f.id, actions: f.menu.map((m) => ({ type: 'food', spot: f.id, dish: m.name })) })));
// 지도 자료(OSM) 점이 옛 자리에 있는 교내 시설: 이름·종류가 같은 점을 옮긴다 (addFoodPois 에서)
//   서울시립대학교우체국(우편취급국): OSM 점은 학생회관 안 (45.7, -60.8)인데 지금은 자연과학관 1층 (사용자 2026-12-09 "최근 정보로는 학생회관이 아니라
//   자연과학관 1층", 학교 캠퍼스맵 8번 층별 안내 1층 '우체국', errands.js). 창구 자리는 몰라 북쪽 주출입구 (-31.2, 46.7) 안쪽 3.5m 에 둔다
const POI_FIX = [{ name: '서울시립대학교우체국', cat: 'post_office', p: [-31.0, 50.2] }];
// 지도 자료(OSM)에 간판이 없는 집은 그 자리(p)에 가게 점을 넣는다 → 간판(signs.js)과 장소 자리가 생긴다. world 를 짓기 전에 부른다 (main.js)
export function addFoodPois(data) {
  for (const f of POI_FIX) for (const o of data.pois) if (o.name === f.name && o.cat === f.cat) o.p = f.p.slice();
  for (const f of FOOD_SPOTS) if (f.fix) for (const o of data.pois) if (o.name === f.poi) o.p = f.fix.slice(); // 지도 점을 옮긴 가게 (food_spots.js fix)
  for (const f of FOOD_SPOTS) if (f.p && !data.pois.some((o) => o.name === f.poi && o.cat === f.cat)) data.pois.push({ cat: f.cat, name: f.poi, p: f.p, campus: false, cuisine: null });
  // 이야기 가게(PC방·당구장·아워에라 …)도 지도 자료에 간판이 없으면 그 자리에 가게 점을 넣는다 (사용자 2026-12-07 "간판이 없는 경우도 있네 (아워에라)")
  for (const P of PLACES) if (P.sign && P.point && !signPoi(data, P)) data.pois.push({ cat: P.sign.cat, name: P.sign.name, p: P.point, campus: false, cuisine: null });
}
// 장소의 간판 가게 점: 이름·종류가 같고 20m 안
export const signPoi = (data, P) => data.pois.find((o) => o.cat === P.sign.cat && o.name === P.sign.name && Math.hypot(o.p[0] - P.point[0], o.p[1] - P.point[1]) < 20);

// 주 퀘스트 판정에 쓰는 작은 함수 (g = game)
const termWeek = (g) => Math.floor((g.day % 112) / 7) + 1;
// 이번 학기에 담은 학점 (끝난 과목 빼고). 최소 9학점(courses.json rule.min, 학칙 제57조)을 채웠는지 볼 때 쓴다 (사용자 2026-12-09 "최소 학점은 채우도록 하자")
export const ttCredits = (s) => s.tt.list.filter((e) => !e.done).reduce((a, e) => a + e.cr, 0);
// 선배가 물려줄 교재의 과목 (서브 퀘스트 '선배한테 교재 받기', story_book.js): 이번 학기 내 시간표에서 전공 먼저, 없으면 첫 과목. 수강신청 전이면 null
export const bookCourse = (s) => { const L = s.tt.list.filter((e) => !e.done); return L.find((e) => e.cat === 'major') || L[0] || null; };
const ttDone = (g, k) => g.s.tt.list.length > 0 && g.s.tt.list.every((e) => e.done || (k && e[k] != null));
const did = (type) => (g) => g.s.did?.[type] != null;

export const MAIN_QUESTS = [
  // 주 퀘스트 = 학교생활 정보 + 시간 흐름. 순서대로 모두 해야 하고 놓쳐서 막히는 단계가 없다
  //   (사용자 2026-12-07: "정보 제공 + 시간 흐름 잇는 건 주 퀘스트, 언제든 하는 놀거리는 서브", "놓치는 거 없이 순서대로").
  // 행사(총MT·전농체전·대동제·트로이카)는 날짜·시각 없이 그 단계에서 장소에 가면 열린다 (사용자 2026-12-07: "조건을 시간이 아니라 장소로만").
  //   say: 그 단계에 닿을 때 단톡방 방장이 한 번 하는 말 (game.js completeQuest). 시험만 학사 달력을 따른다.
  // tour: [행동, 장소] 여럿을 순서 없이 (game.js tourHit), at = 길 안내할 장소. parts: [이름, 다 했나(g), 길 안내] 여럿.
  // 순서를 바꾸면 game.js migrate 도 고친다
  { id: 'ceremony', title: '입학식', desc: '대강당 앞 부스를 둘러보고 입학식에 참석해 보세요', goal: { story: 'ceremony' }, target: 'story', reward: {} },
  // 1~5번(선배 인사, 학생증, 첫 학식, 도서관, 첫 수업)은 2026-12에 이야기 퀘스트 '신입생 첫 주' 한 장으로 묶었다.
  // 단계와 대사는 src/story_freshman.js, 연출은 src/story.js
  { id: 'story1', title: '신입생 첫 주', desc: '선배, 동기와 함께 시립대에서의 첫 주를 보내 보세요', goal: { story: 'freshman' }, target: 'story', reward: {} },
  // 교내 심부름 (구현계획 E '새내기 행정 투어'): 학교 시설을 직접 써 본다. 옛 저장의 진행은 s.tour (앞 셋)
  //   여섯째 칸 '우리 학과 사무실'은 학과마다 건물이 달라 길 안내를 'office'로 둔다 (game.partPos, errands.js officeOf. 사용자 2026-12-10). 맨 끝에 붙여 옛 칸 번호는 그대로
  //   복사실 칸은 복사실에서 뽑아야 끝난다 (2026-12-10 중앙도서관 전자정보실에서도 출력할 수 있게 되어서)
  { id: 'admin', title: '새내기 행정 투어', desc: '학교 시설을 직접 써 봐요',
    goal: { tour: [['libseat'], ['print', 'print'], ['cafe', 'irum'], ['clinic'], ['lounge'], ['deptoffice']], names: ['중앙도서관 좌석 발권기', '학생회관 지하 복사실 출력', '전농관 카페 이룸', '학생회관 2층 보건소', '21세기관 학생라운지', '우리 학과 사무실 들르기'], at: ['lib', 'print', 'irum', 'sc', 'c21', 'office'] },
    target: 'tour', reward: { xp: 60 } },
  { id: 'club', title: '동아리 가입하기', desc: '자주터 동아리 박람회 천막(언제든)에서 마음에 드는 동아리에 들어 보세요', goal: { action: 'club', club: true }, target: 'place:jajuteo', reward: { xp: 20 } },
  { id: 'bobyak', title: '선배와 밥약', desc: '정송윤 선배와 동네 맛집에서 밥을 먹어 보세요', goal: { story: 'bobyak' }, target: 'story', reward: {} },
  // 교내 심부름 2 (errands.js) + 학사 (uoslife.js 국가장학금·등록금 고지서). 옛 저장의 진행은 s.tours.scholar (앞 셋)
  { id: 'money', title: '장학금·등록금 챙기기', desc: '장학금 서류를 내고, 국가장학금과 등록금 고지서를 알아봐요',
    goal: { tour: [['cert'], ['post'], ['scholar'], ['nscholar'], ['bill']], names: ['무인 발급기에서 재학증명서 떼기', '자연과학관 우편취급국에서 등기 부치기', '학생회관 2층 장학 창구에 신청서 내기', '국가장학금 신청 (가방 → 📱 학교생활)', '등록금 고지서 보기 (가방 → 📱 학교생활)'],
      at: ['sc', 'natb', 'sc', null, null], key: 'scholar', label: '장학금·등록금' }, target: 'tour', reward: { xp: 60 } },
  // 총MT (story_mt.js)
  { id: 'mt', title: '새내기 총MT', desc: '회기역에 가면 출발! 경의중앙선으로 상봉역에 가서 경춘선을 타고 대성리로 1박 2일',
    say: '📢 총MT 간다!! 회기역으로 오면 바로 출발 🚆 상봉역에서 경춘선 타고 대성리 1박 2일, 회비 4만원!', goal: { action: 'mt' }, target: 'place:hoegi', reward: { xp: 40 } },
  // 팀플 (story_team.js): 스터디룸 회의 → 그 수업 강의실에 가면 바로 발표 (사용자 2026-12-07: 수업 날·시각을 기다리지 않게)
  { id: 'teampt', title: '팀플', desc: '1장에서 짠 팀플 조와 중앙도서관 3층 스터디룸에서 회의하고, 그 수업 강의실에 가서 바로 발표해요',
    goal: { tour: [['teammeet'], ['teampt']], names: ['중앙도서관 스터디룸 회의', '그 수업 강의실에서 발표'], at: ['lib', 'team'], key: 'teampt', label: '팀플' }, target: 'tour', reward: { xp: 40 } },
  // 중간고사 (exam.js): 8주차 수업 시간. 시험은 다시 볼 수 없어 시험 주가 끝나면 넘어간다 (사용자 2026-12-07 동의)
  { id: 'midterm', title: '중간고사', desc: '8주차, 수업 시간에 그 강의실에서 시험을 봐요. 아직 8주차 전이면 노란 원에서 시험 주로 바로 넘어갈 수 있어요',
    goal: { test: (g) => g.term > 0 || termWeek(g) >= 9 || ttDone(g, 'mid') }, target: 'college', reward: { xp: 30 } },
  // 전농체전 (story_sports.js), 대동제 마지막 밤 (story_fest.js), 트로이카 (story_troika.js)
  { id: 'jeonnong', title: '전농체전 축구', desc: '학과 대항 체육대회! 대운동장에 가면 우리 과 축구팀으로 뛰어요',
    say: '⚽ 전농체전 한대! 우리 과 축구팀 대운동장으로 모여~ 응원도 환영 📣', goal: { action: 'jeonnong' }, target: 'place:field', reward: { xp: 40 } },
  { id: 'fest', title: '대동제 마지막 밤', desc: '대강당과 21세기관 사이, 자연과학관 앞 특설무대에서 초대 가수 공연을 봐요',
    say: '🎤 대동제 마지막 밤! 자연과학관 앞 특설무대에 프로미스나인 온대!! 같이 가자', goal: { action: 'fest' }, target: 'place:feststage', reward: { xp: 30 } },
  { id: 'troika', title: '트로이카', desc: '경희대·한국외대·서울시립대, 회기 세 학교의 행사! 회기역에 가면 시작해요',
    say: '🎉 트로이카다! 경희대·외대랑 회기역 앞 거리에서 같이 논대. 과잠 입고 회기역으로~', goal: { action: 'troika' }, target: 'place:hoegi', reward: { xp: 30 } },
  // 종강 (story_end.js): 마지막 기말고사 → 포털 성적 → 종강총회 (놓치면 다음 날 다시 부른다)
  { id: 'termend', title: '기말고사와 종강', desc: '16주차 기말고사를 보고, 포털에서 성적을 확인하고, 종강총회에 가요',
    goal: { parts: [['기말고사 보기', (g) => g.term > 0 || ttDone(g), 'college'], ['포털 성적 조회 (시간표 T)', (g) => g.term > 0 || g.s.did?.portal != null], ['종강총회 (단톡방 번개)', did('meet_jong'), 'jong']] }, target: 'parts', reward: { xp: 60 } },
  // 방학 (story_end.js openVacation) + 자취방 구하기 (story_room.js)
  //   방학 단추는 1학기 안이면 시간표에, 날짜가 2학기로 넘어갔으면 가방 → 학교생활에 있다. 칸 글도 그에 맞춘다 (사용자 2026-12-10 "뭘 어떻게 하라는지 모르겠어")
  { id: 'vacation', title: '방학 보내기', desc: '방학에 할 일을 하나 이상 하고, 2학기에 살 자취방을 구해요',
    say: '종강 축하해!! 🏖️ 방학엔 뭐 할 거야? 오른쪽 메뉴에서 노랗게 깜빡이는 단추를 눌러 보면 을왕리·본가·계절학기·알바 중에 고를 수 있어. 2학기 자취방도 구해야지!',
    goal: { parts: [[(g) => `방학 활동 하나 (${g.term > 0 ? '가방 → 📱 학교생활 → 🏖️ 지난 방학 돌아보기' : '시간표 T → 🏖️ 방학 보내기'})`, (g) => g.s.vac?.done?.length > 0], ['자취방 구하기 (망우로8길 15)', (g) => !!g.s.home, 'myroom']] }, target: 'parts', reward: { xp: 50 } },
  { id: 'sem2', title: '2학기 준비', desc: '자취방에서 첫 밤을 보내고, 2학기 수강신청과 졸업·진로를 알아봐요',
    goal: { parts: [['자취방에서 첫 밤 (망우로8길 15)', (g) => g.s.flags.living != null, 'myroom'], ['2학기 수강신청 (정문 앞 PC방, 9학점 이상)', (g) => g.s.tt.term >= 1 && ttCredits(g.s) >= g.catalog.rule.min, 'pcbang'],
      ['졸업사정 보기 (시간표 T)', did('audit')], ['복수전공·부전공·전과 알아보기 (가방 → 📱 학교생활)', did('major')], ['학생회관 대학일자리플러스센터', did('career'), 'sc']] }, target: 'parts', reward: { xp: 60 } },
  // 학년 수료: 졸업최저이수학점의 4분의 1마다 (학칙 제70조), 졸업 130학점 (건축학전공 158, 학칙 별표6)
  { id: 'q9', title: '1학년 수료', desc: '졸업 학점의 4분의 1을 채워 2학년이 되어 보세요', goal: { year: 2 }, target: 'college', reward: { xp: 150 } },
  { id: 'q10', title: '졸업까지 달리기', desc: '졸업 학점(130학점, 건축학전공 158학점)을 채우면 졸업이에요', goal: { grad: true }, target: 'college', reward: { xp: 500 } },
];

// 서브 퀘스트 = 언제든 하는 놀거리 (사용자 2026-12-07). 순서 없이, 끝내면 s.side[id] 에 그날을 적는다.
// did: 그 행동을 한 적이 있나 (game.js emit 이 s.did 에 적는다, 번개는 meet_<종류>), test: 다 했나, now: 지금 할 수 있나 (왼쪽 칸에 먼저 보인다)
const inv = (g, kind) => { const v = g.chat?.invite?.(); return !!v && v.kind === kind && (v.st === 'open' || v.st === 'go'); };
// C.C.C 붕어빵 천막이 서는 철: 늦가을(11월 16일~)·겨울(12월)·초봄(3월) (ccc_bungeo.js, 사용자 2026-12-10 "ccc 붕어빵")
export const bungeoSeason = (g) => ['late', 'winter', 'early'].includes(seasonState(g.day).season);
export const SIDE_QUESTS = [
  // 혼자 언제든
  { id: 'q6', title: '하늘못의 소원', desc: '하늘못에서 동전을 던지고 소원을 빌어 보세요', goal: { action: 'wish' }, target: 'place:pond', reward: { xp: 30 } },
  // 하늘못(배봉탕) 잉어 잡기·수영 (사용자 2026-12-10 "배봉탕에서 수영하기, 낚시하기 퀘스트도 넣어줘 (다만 주의문구를 띄어주는데 현실에서는 하면 안된다라는 경고 메세지도 같이)").
  //   장면 맨 앞에 현실에서는 하면 안 된다는 경고 카드 (campus_fun.js pondWarn)
  { id: 'fish', title: '배봉탕에서 잉어 잡기', desc: '하늘못(배봉탕) 물가에서 손으로 잉어 잡기에 도전해요. 잡으면 바로 놓아줘요 · 게임에서만! 현실에서는 하면 안 돼요', goal: { action: 'fish' }, target: 'place:pond', reward: { xp: 20 } },
  { id: 'swim', title: '배봉탕에서 수영하기', desc: '하늘못(배봉탕)에 뛰어들어 물 가운데까지 갔다 와요. 손이 물에 닿을 때 Space · 게임에서만! 현실에서는 하면 안 돼요', goal: { action: 'swim' }, target: 'place:pond', reward: { xp: 20 } },
  { id: 'q7', title: '배봉산 정상', desc: '캠퍼스 옆 배봉산 정상에 올라 서울을 내려다봐요', goal: { action: 'view' }, target: 'place:peak', reward: { xp: 60 } },
  { id: 'q8', title: '캠퍼스 도장 여행', desc: '명소 도장 10개를 모으세요', goal: { stamps: 10 }, target: 'stamp', reward: { xp: 100 } },
  { id: 'food', title: '맛집 수첩 10곳', desc: '동네 맛집 10곳에서 먹어 맛집 수첩을 채워요', goal: { test: (g) => Object.keys(g.s.food || {}).length >= 10 }, reward: { xp: 60 } },
  // 회기역에서 후문 찾아가기가 어려워서 나온 퀘스트 (사용자 2026-12-07): 수락하면 회기역으로 안내하고, 도착하면 바로 시작
  { id: 'dungeon', title: '후문던전', desc: '수락하고 회기역에 가면 시작 · 미니맵 없이 4분 안에 후문을 찾아가요', goal: { test: (g) => (g.s.flags.backgate || 0) >= 1 }, target: 'place:hoegi', reward: { xp: 40 } },
  // 조사 파일 16-1 '게임 위치: 노트북 고장 서브퀘스트' (사용자 2026-12-09 "학관에 it 센터 있을걸")
  { id: 'laptop', title: '노트북이 고장 났어요', desc: '과제는 해야 하는데 노트북이 고장! 학생회관 2층 IT Help Center에서 노트북을 빌려요 (포털 신청 → 학생증)', goal: { action: 'ithelp' }, target: 'place:sc', reward: { xp: 20 } },
  // 학생증 강화 (사용자 2026-12-09 "강화를 어디서 하는지 모르는 사람들이 있더라고"): 학생증을 받은 뒤 두 곳에 등록. 길 안내는 안 한 곳부터 (game.sideDest)
  { id: 'idplus', title: '학생증 강화', desc: '실물 학생증에 전자식권(학생회관 1층 키오스크 관리사무실)과 건물 출입(대학본부 지하 1층 경비종합상황실)을 등록해요', goal: { test: (g) => g.s.flags.idPlus != null }, target: 'idplus', reward: { xp: 30 } },
  { id: 'gym', title: '땀 흘리기', desc: '법학관 웰니스센터나 운동장에서 운동해요', goal: { test: (g) => g.s.flags.exDay != null }, target: 'place:wellness', reward: { xp: 20 } },
  // 학업설계상담 (사용자 2026-12-09 피드백 아이디어 '수업'): 길 안내는 우리 학과 건물 (target 'dept', game.sideDest). 그 둘레를 걷는 교수님께 말을 건다 (story_advise.js)
  { id: 'advise', title: '학업설계상담', desc: '평일 낮(9~18시) 우리 학과 건물 둘레의 교수님께 말을 걸어 졸업 계획을 상담해요 · 1학년 1·2학기에 한 번씩', goal: { action: 'advise' }, target: 'dept', reward: { xp: 30 } },
  // 동기들과 (단톡방 번개에 콜!)
  { id: 'ilgu', title: '19에서 삼겹살', desc: '수락하고 일구19고깃집에 가면 동기들과 삼겹살 (단톡방 번개로 가도 돼요)', goal: { did: 'meet_ilgu' }, target: 'place:food_n1603223353', now: (g) => inv(g, 'ilgu'), reward: { xp: 20 } },
  { id: 'pajeon', title: '파전골목 막걸리', desc: '수락하고 회기 파전골목 버드나무파전에 가면 동기들과 파전에 막걸리 (단톡방 번개로 가도 돼요)', goal: { did: 'meet_pajeon' }, target: 'place:food_n19873214', now: (g) => inv(g, 'pajeon'), reward: { xp: 20 } },
  { id: 'bonggu', title: '봉구비어 뿅맥', desc: '수락하고 봉구비어에 가면 동기들과 뿅맥 1~5단계 게임 (단톡방 번개로 가도 돼요)', goal: { did: 'meet_bonggu' }, target: 'place:food_n1189862594', now: (g) => inv(g, 'bonggu'), reward: { xp: 20 } },
  { id: 'gongsa', title: '공사판에서 한잔', desc: '수락하고 정문 술집 공사판에 가면 동기들과 요구르트 소주에 술게임 한 판 (어목조동·베스킨라빈스 31·손병호 게임·369 중 하나, 단톡방 번개로 가도 돼요)', goal: { did: 'meet_gongsa' }, target: 'place:food_n37021094', now: (g) => inv(g, 'gongsa'), reward: { xp: 20 } },
  { id: 'jjajang', title: '잔디 계단에서 짜장면', desc: '수락하고 음악관 앞 잔디 계단(배봉탕 옆)에 가면 동기들과 짜장면 시켜 먹기', goal: { test: (g) => (g.s.flags.jjajang || 0) >= 1 }, target: 'place:lawn', reward: { xp: 20 } },
  { id: 'pool', title: '당구 내기', desc: '정문 앞 프라자당구장에서 동기와 4구 한 판', goal: { action: 'pool' }, target: 'place:billiards', reward: { xp: 20 } },
  { id: 'tennis', title: '테니스 랠리', desc: '도서관 옆 실외 테니스장에서 동기와 랠리 · ← → 로 움직이고 Space 로 타이밍 맞춰 치기', goal: { action: 'tennis' }, target: 'place:tennis', reward: { xp: 30 } },
  { id: 'bball', title: '농구장 자유투', desc: '운동장 옆 농구장에서 동기들과 자유투 내기 · 공을 위로 밀어 던지기', goal: { action: 'freethrow' }, target: 'place:bball', reward: { xp: 30 } },
  { id: 'booth', title: '시대네컷', desc: '아워에라에서 동기들과 네 컷 사진', goal: { action: 'photobooth' }, target: 'place:ourera', reward: { xp: 20 } },
  // 정해진 날의 놀거리
  { id: 'hangang', title: '수업 째고 한강', desc: '수락하고 회기역에 가면 동기들과 수업 째고 뚝섬한강공원으로', goal: { did: 'meet_hangang' }, target: 'place:hoegi', now: (g) => inv(g, 'hangang'), reward: { xp: 30 } },
  { id: 'bday', title: '내 생일', desc: '수락하면 명석이가 학생회관 앞으로 불러요. 가 보면 동기들의 깜짝 생일 파티 (진짜 생일엔 단톡방으로도 와요)', goal: { did: 'meet_bday' }, target: 'place:sc', now: (g) => inv(g, 'bday'), reward: { xp: 30 } },
  // 일일호프 (사용자 2026-12-09 "일일호프 넣자", meetup.js MEETS.hof): 과 학생회가 공사판을 하루 빌려 연다. 학기마다 단톡방으로도 온다 (chat.js)
  { id: 'hof', title: '일일호프', desc: '수락하고 정문 공사판에 가면 과 학생회 일일호프 · 동기들과 술게임 한 판, 끝에 경품 추첨 (학기마다 중간고사 다음 주에 단톡방으로도 와요)', goal: { did: 'meet_hof' }, target: 'place:food_n37021094', now: (g) => inv(g, 'hof'), reward: { xp: 20 } },
  { id: 'starlight', title: '별빛 영화제', desc: '수락하고 하늘못 나무 데크에 가면 잔디 계단에서 야외 영화 보기 (상영 시각까지 시간이 흘러요)', goal: { test: (g) => g.hour >= 19.5 && g.hour < 22.5 && Math.hypot(g.player.pos.x - 192.5, g.player.pos.z + 64) < 45 },
    target: 'place:deck', reward: { xp: 20 } },
  // 골라서
  { id: 'cc', title: '씨씨', desc: '가방(Tab)에서 마음에 드는 동기를 고르고, 친해지면 오는 연락에 세 번 나가 봐요', goal: { test: (g) => (g.s.cc?.seen || 0) >= 3 }, reward: { xp: 60 } },
  // 학생회관 과방·동아리방 (사용자 2026-12-09 피드백 아이디어 '동아리·학생회', story_club.js). 학생회관에 가면 그 장면을 바로
  { id: 'clubroom', title: '동방 가 보기', desc: '학생회관에 있는 우리 동아리방에 가 봐요 · 동아리가 없으면 보드게임 동아리가 구경시켜 줘요', goal: { action: 'clubroom' }, target: 'place:sc', reward: { xp: 20 } },
  // 동아리 활동 (사용자 2026-12-10 아이디어.md "동아리에 맞는 컨텐츠( 지금은 점프(배구)밖에 없어)", story_club.js): 분과마다 활동 하나. 학생회관에 가면 바로, 보상은 처음 한 번 (활동은 하루 한 번 또)
  { id: 'clubact', title: '동아리 활동', desc: '동아리에 든 뒤 학생회관 동아리방에서 동아리 활동 · 분과마다 달라요 (공연 연습, 운동, 사진 과제, 세미나, 캠퍼스 줍깅) · 하루 한 번', goal: { action: 'clubact' }, target: 'place:sc', reward: { xp: 20 } },
  { id: 'council', title: '학생회 면접', desc: '학생회관 과방에서 우리 과 학생회 집행부 면접을 봐요', goal: { action: 'council' }, target: 'place:sc', reward: { xp: 20 } },
  { id: 'volley', title: '동아리 배구', desc: '배구 동아리 JUMP에 들고 100주년기념관 체육관에 가면 정기 운동', goal: { action: 'volley' }, target: 'place:centennial', reward: { xp: 20 } },
  { id: 'jobs', title: '첫 알바', desc: 'GS25 휘경럭키점이나 학생회관 서점에서 아르바이트', goal: { test: (g) => !!g.s.flags.conv || g.s.did?.job != null }, target: 'place:gs25', reward: { xp: 20 } },
  { id: 'dorm', title: '생활관 생활', desc: '생활관(기숙사)에 들어가 살아 보기 · 외박 신청을 잊으면 벌점', goal: { test: (g) => !!g.s.dorm }, target: 'place:dorm', reward: { xp: 20 } },
  { id: 'army', title: '군대와 복학', desc: '방학에 입대 → 복학 → 학생예비군 훈련까지', goal: { test: (g) => !!g.s.army?.drill?.done }, reward: { xp: 100 } },
  // 과팅 (아이디어.md "과팅(시대팅)", 사용자 2026-12-10, meetup.js MEETS.gwating): 수락하면 동기가 시대팅 매칭 소식을 보내고, 정문 청량회관에 가면 4:4 과팅
  { id: 'gwating', title: '시대팅 과팅', desc: '수락하고 정문 청량회관에 가면 시대팅에서 매칭된 다른 과와 4:4 과팅 · 이상형 질문 고르기', goal: { did: 'meet_gwating' }, target: 'place:food_n1050979600', now: (g) => inv(g, 'gwating'), reward: { xp: 20 } },
  // 짝선짝후 (아이디어.md "짝선짝후", 사용자 2026-12-10, story_jjak.js): 우리 학과 건물(target 'deptb', game.sidePlace) 앞에 가면 바로. 짝후배는 2학년 1학기부터
  { id: 'jjakseon', title: '짝선배 찾기', desc: '우리 학과 건물 앞에 가면 짝선배가 남긴 힌트 쪽지 · 힌트로 짝선배를 찾으면 간식과 꿀팁 하나', goal: { action: 'jjakseon' }, target: 'deptb', reward: { xp: 20 } },
  { id: 'jjakhoo', title: '짝후배 맞이하기', desc: '2학년이 되면 · 우리 학과 건물 앞에서 새내기 짝후배를 만나 간식과 꿀팁을 건네요', goal: { action: 'jjakhoo' }, target: 'deptb', reward: { xp: 20 } },
  // ○○인의 밤 (아이디어.md "**인의 밤 컨텐츠", 사용자 2026-12-10, story_night.js): 과 이름을 딴 밤 행사. 자작마루 소강당에 가면 바로, 2학기에만 (11월 중순 방장이 단톡방에)
  { id: 'deptnight', title: '우리 과의 밤', desc: '2학기에 자작마루 소강당에 가면 우리 과 이름을 딴 밤 행사 (공간정보공학과면 공간인의 밤) · 공연, 새내기상, 단체 사진', goal: { action: 'deptnight' }, target: 'place:jajak', reward: { xp: 30 } },
  // 1918년의 흔적 (사용자 2026-12-06 아이디어 "1,2,3 다 좋아", 2026-12-10 "넣어줘", story_trace.js): 박물관 학예사가 다음 장소를 찍은 사진을 단서로 준다.
  //   사진 속 장소(그 장소 원 안)에 서면 다음 사진. 박물관 → 경농관 → 자작마루 → 박물관. 찾은 칸은 건물 이름으로 바뀐다
  { id: 'trace1918', title: '1918년의 흔적', desc: '박물관 학예사가 단서로 장소 사진을 줘요. 사진 속 장소를 찾아가 서면 다음 단서가 열려요. 1937년에 지은 경농관, 자작마루를 따라가다 박물관에서 끝나요',
    goal: { parts: [['박물관 학예사 만나기', (g) => (g.s.flags.trace1918 || 0) >= 1, 'museum'],
      [(g) => ((g.s.flags.trace1918 || 0) >= 2 ? '경농관 (1937)' : '단서 사진 1 속 장소 찾기'), (g) => (g.s.flags.trace1918 || 0) >= 2, 'gyeongnong'],
      [(g) => ((g.s.flags.trace1918 || 0) >= 3 ? '자작마루 (1937)' : '단서 사진 2 속 장소 찾기'), (g) => (g.s.flags.trace1918 || 0) >= 3, 'jajak'],
      ['단서 사진 3 속 장소 찾기', (g) => (g.s.flags.trace1918 || 0) >= 4, 'museum']] }, target: 'parts', reward: { xp: 50 } },
  // 대동제 준비 (사용자 2026-12-06 아이디어 "1,2,3 다 좋아", 2026-12-10 "넣어줘", story_festprep.js): 자주터 박람회 천막 가운데 우리 분과 천막이 우리 부스.
  //   시간 안에 따릉이로 동방 물건 나르기 → 음악관 앞 잔디 계단에서 공연팀 찾기 → 부스에 알리기. 밤 무대·불꽃은 주 퀘스트 '대동제 마지막 밤'
  { id: 'festprep', title: '대동제 준비', desc: '자주터 우리 동아리 천막에서 대동제 부스를 준비해요. 시간 안에 따릉이로 물건을 나르고, 공연팀을 찾아요 · 동아리에 든 뒤에 할 수 있어요',
    goal: { parts: [['동아리 들기 (자주터 박람회 천막)', (g) => !!g.fun?.club(), 'jajuteo'], ['따릉이로 부스 물건 나르기', (g) => (g.s.flags.festprep || 0) >= 1, 'jajuteo'],
      ['공연팀 찾기', (g) => (g.s.flags.festprep || 0) >= 2, 'lawn'], ['부스에 알리기', (g) => (g.s.flags.festprep || 0) >= 3, 'jajuteo']] }, target: 'parts', reward: { xp: 50 } },
  // 카페 카공 (사용자 2026-12-10 아이디어.md "카페 카공" 넣어줘): 아메리카노 한 잔 → 콘센트 자리 잡기(진동벨) → 네 시간 알림 놀이 (facility.js runKagong)
  { id: 'kagong', title: '카페에서 카공', desc: '전농관 카페 이룸에서 아메리카노 한 잔 시키고, 콘센트 자리를 잡아 네 시간 카공해요', goal: { action: 'kagong' }, target: 'place:irum', reward: { xp: 30 } },
  // C.C.C 붕어빵 (사용자 2026-12-10 아이디어.md "ccc 붕어빵" 넣어줘): 추운 철에 학생회관 앞 C.C.C 천막에서 무료 붕어빵 (ccc_bungeo.js, facility.js runBungeo)
  { id: 'bungeo', title: 'C.C.C 붕어빵', desc: '늦가을·겨울·초봄이면 학생회관 앞에 C.C.C 붕어빵 천막이 서요. 따끈한 붕어빵 하나 받아 먹어요 (무료)', goal: { action: 'bungeo' }, target: 'place:sc', now: (g) => bungeoSeason(g), reward: { xp: 20 } },
  // 따릉이 경주 (사용자 2026-12-10 아이디어.md "자전거 경주" 넣어줘): 정보기술관 따릉이 정류장에서 동기와 박물관 앞 정류장까지, 길 위 고리를 차례로 (bike_race.js)
  { id: 'bikerace', title: '따릉이 경주', desc: '정보기술관 따릉이 정류장에서 동기와 박물관 앞 정류장까지 경주해요. 길 위 고리를 차례로 지나가요', goal: { action: 'bikerace' }, target: 'place:bikerace', reward: { xp: 30 } },
  // 선배한테 교재 받기 (사용자 2026-12-10 아이디어 "선배한테 강의 교재 혹은 책 받기", story_book.js): 수강신청을 마친 다음 날 정송윤 선배가 개인 톡 (chat.js).
  //   중앙도서관 앞에 가면 바로 (game.sideArrive). 과목은 내 시간표에서 (bookCourse), 받은 교재는 가방에
  { id: 'oldbook', title: '선배한테 교재 받기', desc: '수강신청을 마치면 정송윤 선배가 자기가 듣던 그 과목 교재를 물려준대요. 중앙도서관 앞에서 받아요 · 그 과목 시험 준비 +10%', goal: { action: 'oldbook' }, target: 'place:lib', now: (g) => !!bookCourse(g.s), reward: { xp: 20 } },
  // 카페 맛집 5곳 (사용자 2026-12-10 아이디어 "카페 맛집 찾기"): 맛집 수첩 기록 가운데 카페만 센다 (cafeCount). 길 안내는 아직 안 간 가장 가까운 카페 (game.sidePlace 'cafe'),
  //   가게 앞에 서면 그 가게 메뉴판으로 바로 (SIDE_ACT). 다섯 곳째에 동기가 단톡방에 한마디 (game.eatFood)
  { id: 'cafe5', title: '카페 맛집 5곳', desc: '맛집 수첩에 동네 카페 다섯 곳을 적어요 · 아직 안 간 가장 가까운 카페로 길 안내', goal: { test: (g) => cafeCount(g.s) >= 5 }, target: 'cafe', reward: { xp: 30 } },
];

export const WISHES = [
  '동전이 퐁당. 이번 학기 시간표가 술술 풀릴 것 같은 기분이다.',
  '물결이 동그랗게 퍼진다. 오늘 학식 메뉴가 맛있을 예감.',
  '잉어가 한 번 뛰어올랐다. 좋은 일이 생길지도!',
  '바람이 살랑. 다음 퀴즈는 찍어도 맞을 것 같다.',
  '소원을 빌었다. 무슨 소원인지는 비밀.',
  '동전이 물 위에서 한 번 튀었다. 팀플 조원 운이 좋아질 것 같다.',
  '붕어 떼가 동전 떨어진 자리로 우르르 몰려왔다 흩어진다.', // 하늘못 붕어·잉어 (나무위키 '서울시립대학교/캠퍼스', 2026-12-09)
];

export const SHOWS = [
  '동아리 연합 공연이 열렸다. 밴드부의 앵콜 무대에 다 같이 떼창!',
  '학생 오케스트라의 정기 연주회. 조용히 듣다 보니 마음이 차분해졌다.',
  '연극 동아리의 창작극. 반전 결말에 박수가 쏟아졌다.',
  '댄스 동아리 공연. 객석까지 들썩였다.',
];

export const MUSEUM_FACTS = [
  '서울시립대학교는 1918년 경성공립농업학교로 처음 문을 열었다고 해요.',
  '2018년에 개교 100주년을 맞았어요. 캠퍼스의 100주년 기념관이 그 흔적이에요.',
  '서울특별시가 세우고 지원하는 공립대학이에요.',
  '2012년부터 반값 등록금을 시행해 큰 관심을 받았어요.',
  // 나무위키 '서울시립대학교/역사'·'전농동' (2026-12-09). 연도는 판본마다 조금씩 달라 '~대요'로 쓴다
  '학교 이름은 경성공립농업학교(1918) → 서울농업대학(1956) → 서울산업대학(1974) → 서울시립대학(1981) → 서울시립대학교(1987) 순서로 바뀌었대요.',
  '영문 이름은 1997년에 Seoul City University에서 지금의 University of Seoul로 바뀌었대요.',
  '2018년 개교 100주년 때는 기념우표도 나왔대요. 2026년은 개교 108주년이에요.',
  '경농관·박물관·자작마루는 농업학교 시절인 1937년에 지은 건물이에요.',
  '전농동이라는 이름은 조선 임금이 농사 시범을 보이던 밭(적전)이 있어서 붙었어요.',
  '서울대와 헷갈리는 사람이 많아서 학생들은 학교를 보통 "시립대"라고 줄여 불러요.', // 사용자 2026-12-10 "보통 시대보단 시립대로 많이 불러"
];

export const VIEW_LINES = [
  '숨을 고르고 내려다보니 캠퍼스가 손바닥만 하다. 저기가 중앙도서관, 저기가 운동장.',
  '바람이 시원하다. 서울 동북쪽 동네들이 한눈에 들어온다.',
];
