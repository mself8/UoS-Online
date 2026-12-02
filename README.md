# UoS Online · 시립대 캠퍼스 RPG

서울시립대학교 캠퍼스를 3D로 걸어 다니며 수업 듣고, 학식 먹고, 명소 도장을 모으는 웹 RPG입니다.
지도는 OpenStreetMap의 실제 건물 윤곽과 길, 고도 자료로 만들었습니다.

> 비공식 팬 프로젝트이며 서울시립대학교와 관계가 없습니다.

## 실행하기

ES 모듈과 `fetch`를 쓰기 때문에 파일을 더블클릭하면 안 열리고, 로컬 서버가 필요합니다.

```sh
cd UoS-Online
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

- 휴대폰은 자동으로 그래픽 '낮음'이 됩니다. 직접 고르려면 주소 뒤에 `?gfx=low` 또는 `?gfx=high`.
- 빌드 과정이 없는 정적 사이트라 GitHub Pages, Netlify 등에 폴더째 올리면 바로 동작합니다.

## 조작

| 동작 | 키보드 | 휴대폰 |
| --- | --- | --- |
| 이동 | WASD, 방향키 | 화면 왼쪽을 누른 채로 밀기 |
| 둘러보기, 확대 | 마우스 끌기, 휠 | 오른쪽 끌기, 두 손가락 |
| 달리기, 점프 | Shift, Space | 달리기, ⤒ 버튼 |
| 상호작용 | E | E 버튼 또는 안내 문구 누르기 |
| 지도, 도장판, 가방 | M, B, I | 오른쪽 버튼 |

## 들어 있는 것

- **실제 캠퍼스**: 건물 약 570개, 길 518개, 하늘못, 운동장, 배봉산까지 OSM 자료 그대로. 지형 고도 반영.
- **실제와 닮은 외관**: 캠퍼스 건물마다 사진을 보고 벽 재료와 색(붉은 벽돌, 베이지 타일, 노출 콘크리트, 흰 세로 루버 등), 창 모양, 지붕(경농관 박공지붕, 대강당 팔각 지붕, 옥상 정원)을 맞췄습니다. 층수는 학교 캠퍼스맵의 층별 안내를 따릅니다.
- **입학**: 이름, 단과대학, 학과를 고르면 학번이 나옵니다. 2026학년도 기준 9개 단과대학(인공지능융합대학 포함)과 학과를 그대로 넣었어요. 진행은 브라우저(localStorage)에 자동 저장.
- **본 퀘스트 10개**: 선배와 인사 → 학생증 → 첫 학식 → 도서관 → 첫 수업 → 하늘못 → 배봉산 정상 → 도장 10개 → 2학년 진급 → 졸업(120학점).
- **수업**: 강의동마다 과목이 있고, 3문제 퀴즈로 학점(A+ ~ F)을 받습니다. 내 학과의 전공 과목은 경험치 보너스. 요약 노트를 쓰면 오답 하나가 지워집니다.
- **생활**: 학식, 카페, 편의점, 서점 아르바이트, 기숙사 잠, 운동(최대 체력 증가), 공연, 박물관, 장학금.
- **명소 도장 15곳**과 **고양이 도감 5마리** (쓰다듬기, 간식 주기).
- **따릉이**: OSM에 있는 정류장에서 빌리고 아무 정류장에나 반납.
- **오늘의 할 일** 3개가 매일 바뀝니다. 시간은 현실 1초 = 게임 1분, 낮과 밤이 바뀌고 밤엔 창문에 불이 켜집니다.
- 미니맵, 큰 지도(장소를 누르면 길 안내 빛기둥), 휴대폰 화면 대응.

## 폴더 구조

```
index.html            화면 뼈대 (HUD, 대화창, 지도)
src/style.css         화면 스타일
src/main.js           시작점: 렌더러, 빛과 하루 주기, 이름표, 타이틀, 루프
src/world.js          지형, 바닥 그림, 건물, 나무, 연못, 충돌 격자
src/facades.js        건물 외관 그리기와 외관 목록(FACADES)  ← 외관 고칠 땐 여기
src/player.js         캐릭터 모양, 키보드/터치 조작, 3인칭 카메라
src/npc.js            걸어 다니는 학생, 고양이, 이름 있는 인물
src/game.js           게임 규칙: 상호작용, 퀘스트, 할 일, 도장, 지도, 저장
src/content.js        게임 내용: 장소, 퀘스트, 퀴즈, 대사, 가게  ← 내용 고칠 땐 여기
data/campus.json      tools/build_campus.py 가 만든 캠퍼스 자료
data/building_overrides.json  건물 이름, 층수, 외관, 지붕, 덩어리 나누기, 지도에 없는 건물 추가  ← 건물 고칠 땐 여기
tools/build_campus.py OSM, 고도 자료를 받아 campus.json 만들기
vendor/three/         three.js r187 (MIT)
```

## 내용 고치기

대부분은 `src/content.js`만 고치면 됩니다.

- **장소 추가**: `PLACES`에 항목을 넣습니다. `b`(건물 이름), `area`(공원, 연못 같은 면 이름), `poi`(가게 같은 지점), `point`(좌표) 중 하나로 위치를 찾습니다. 이름은 OpenStreetMap에 올라 있는 이름과 같아야 합니다.
- **수업 배치**: 건물마다 어떤 과목을 여는지는 게임용으로 대략 정해 두었습니다. 실제와 다르면 `PLACES`의 `lecture` 항목을 고쳐 주세요.
- **퀴즈**: `QUIZ`의 과목별 목록에 `{ q, a: [정답, 오답, 오답, 오답], c: 0 }` 형식으로 추가합니다. 보기는 화면에서 섞입니다.
- **단과대학, 학과**: `COLLEGES`에 있습니다. 학과마다 `subjects`(전공 과목)를 정하면 그 과목 수업이 '전공'으로 표시됩니다.

### 건물 고치기

`data/building_overrides.json`을 고친 뒤 `python3 tools/build_campus.py`를 다시 돌리면 반영됩니다.

- `rename`: OSM의 옛 이름 바꾸기 (예: 제2공학관 → 창의혁신관, 언무관 → 시대인재관)
- `buildings`: 이름별로
  - `levels` 지상 층수, `floor` 층 높이(m), `height` 높이(m)
  - `style` 외관 이름 (`src/facades.js`의 `FACADES`: redbrick, tanBrick, tilePink, finsWhite, stoneGrid … 또는 glass)
  - `facade` 그 외관에서 일부만 바꾸기 (예: `{ "ground": "glass" }`)
  - `roof` flat, gable(박공), pyramid(각뿔), dome / `roofColor` 지붕 색 / `pitch` 지붕 기울기
- `parts`: 한 윤곽 안에 높이가 다른 덩어리가 있을 때 (미래관, 100주년 기념관). OSM 윤곽은 `base`(받침)로 두고 `blocks`를 세웁니다.
- `add`: 지도에 없는 건물을 미터 좌표 다각형으로 추가

층수는 학교 캠퍼스맵 건물 안내의 층별 안내를 따랐습니다. 100주년 기념관의 세 덩어리 위치는 항공사진으로 추정했고, 국제학사(본관) 층수는 아직 모릅니다. 틀린 곳을 아시면 이 파일에 적어 주세요.

### 외관 고치기

외관 하나는 캔버스 한 장(가로 4칸, 세로는 1층, 보통 층 4개, 꼭대기 층, 옥상 난간)에 코드로 그립니다. `src/facades.js`의 `FACADES`에서 벽 색(`wall`), 재료(`mat`: brick, tile, panel, stone, concrete, stucco, metal), 창 모양(`win`: punched, pair, ribbon, curtain, fins, grid, arch, round, slit), 1층(`ground`), 꼭대기 층(`top`) 등을 바꾸면 그 외관을 쓰는 건물이 모두 바뀝니다. 사진 파일은 쓰지 않고 색과 창 배치만 참고했습니다.

### 캠퍼스 자료 다시 만들기

OSM에 건물이나 이름이 새로 올라가면 다시 받아서 만들 수 있습니다. (Python 3, Pillow 필요)

```sh
python3 tools/build_campus.py --refresh
```

OSM에서 건물 이름이나 층수(`building:levels`)를 직접 고치면 게임에도 반영됩니다.

## 다음에 해 볼 만한 것

- 여럿이 함께 접속하기 (WebSocket 서버, 채팅, 다른 학생 보기)
- 실제 시간표나 학식 메뉴를 반영한 콘텐츠
- 동아리, 축제(대동제), 계절 이벤트
- 주요 건물 전용 모델 (곡면 벽, 출입구 캐노피, 루버를 입체로)
- 한 건물 안에서 면마다 다른 외관 (중앙도서관의 벽돌 면과 타일 면 등)
- 영어판
- 국토교통부 건축물대장(공공데이터포털 API)으로 캠퍼스 밖 건물의 실제 층수 반영

## 출처와 라이선스

- 지도: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL. `data/campus.json`은 OSM에서 가공한 자료이므로 ODbL을 따릅니다.
- 고도: AWS Terrain Tiles (Mapzen/Tilezen, 원 출처 SRTM 등)
- 3D 엔진: [three.js](https://threejs.org) (MIT, `vendor/three/LICENSE`)
- 건물 외관과 층수 참고: [위키미디어 공용 University of Seoul 분류](https://commons.wikimedia.org/wiki/Category:University_of_Seoul)의 사진(CC BY-SA), [서울시립대 캠퍼스맵](https://www.uos.ac.kr/kor/html/auos/guide/map/map_view01.do) 건물 안내, 항공사진. 사진은 저장소에 넣지 않았고, 보고 색과 창 모양을 따라 그렸습니다.
- 아이디어: [관악 RPG](https://github.com/yj-yu/gwanak-rpg)에서 영감을 받았습니다. 코드와 에셋은 이 프로젝트를 위해 새로 작성했습니다.
