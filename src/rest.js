// 쉼터 (사용자 2026-12: "자주터와 학생회관 앞 공터에는 분수도 있고 휴식을 위한 벤치 이런것들이 있으니 만들어줘").
// 1) 자주터 동쪽 벽돌길의 퍼걸러: OSM 지붕(building=roof, 5 x 23m)을 회색 판 대신 나무 기둥과 살대, 등나무 덮개로.
//    V-World 위성사진 z19: 판 대신 격자 무늬와 짙은 초록(등나무), 양옆으로 1.7m 남짓한 네모(탁자 자리) 서쪽 셋, 동쪽 다섯.
//    밑에는 양쪽 기둥 사이마다 안쪽을 보는 벤치, 네모 자리에는 탁자와 양옆 걸상.
// 2) 학생회관 앞 잔디밭 (없어진 농구장 자리, building_overrides.json landuse=grass) 가운데 큰 크리스마스 트리.
//    사용자 2026-12-07: "물 나오는 건 없고, 지금은 크리스마스 기념 큰 트리가 있어" → 분수를 빼고 트리. 블로그 사진(2026-10)도 분수 없는 닳은 잔디밭.
//    트리 크기·장식은 사진이 없어 어림: 짙은 초록 층층 원뿔, 빨강·금·은·파랑 방울, 꼬마전구 줄(깜빡임), 꼭대기 금별, 밑에 선물 상자
// 3) 대강당과 21세기관 사이 광장 가운데 남북 줄 화단: 수치지형도 37705063 기타콘크리트구조물(G003) 둥근 화단 다섯(…438~442, 지름 3.2~3.4m)과
//    그 사이 폭 0.6m 띠(…443~448, 북쪽 끝 띠는 공터 북쪽 가까지 20m), 동쪽 큰 둥근 화단(…466, 지름 5.6m). 항공사진: 둥근 화단마다
//    큰 나무 한 그루(겨울 사진에 잎 없는 가지), 띠는 짙은 줄. 위키미디어 대강당.jpg(2011): 둥근 화단은 낮은 붉은 벽돌 둘레,
//    짙은 줄은 바닥과 같은 높이의 배수로 덮개. 띠를 생울타리로 세웠더니 광장을 가로막았다 (사용자 2026-12-04: "그런게 없어")
// 4) 인문학관 서쪽 정원: 게임은 OSM 숲(landuse=forest) 한 덩어리라 나무만 빽빽했다. 수치지형도 37705063 도로경계 …7699(잔디 면 서쪽 가
//    x 101.6 ~ 102.1, 남쪽 가 z -66 ~ -64.5, 서쪽 가 둥근 홈 x 103.1 ~ 105, z -71.3 ~ -66.9), 옹벽 …842(서쪽, 위 끝 x 98.3 ~ 99.7)·…830(남쪽),
//    V-World 항공사진 z19 (옹벽과 잔디 사이 남북 밝은 포장 띠, 그 남쪽 인문학관 서쪽 출입구 앞 포장 마당, 지름 4.8m 밝은 돌 테두리 원
//    — 안은 회색 바닥, 서쪽 반이 …7699 둥근 홈과 맞는다), 캠퍼스맵 5번 사진 1 (서쪽 출입구 앞 포장 마당).
//    남북 띠 안 수치지형도 계단 셋(…131 z -72.4, …130 z -84.5, …129 z -65.8: 남쪽으로 내려가는 짧은 계단)과 옹벽 높이(1.0, 1.5m)는
//    어느 쪽이 얼마나 높은지 근거가 모자라 아직 땅 높이는 그대로 둔다 (포장 띠, 마당, 돌 테두리 원만)
// 6) 미래관 서쪽 마당: 조형관 남쪽 벽, 1층 별동 동쪽 벽(수치지형도 …12323 (-243.5,-137.1)→(-250.3,-158.2)), 미래관 서쪽 벽(…12093 x -233.6 ~ -234.7)과
//    서쪽 동 북쪽 벽 사이. 게임은 잔디에 큰 나무 여섯 그루였는데 V-World 항공사진은 나무 갓도 잔디도 없이 네모 줄눈 포장과 계단 단 줄,
//    수치지형도는 폭 4m 계단 넷(…143 ~ 146, 사이 1.8m 층계참)과 광장 쪽 1.5m 계단(…142). 포장 마당으로 (계단은 world.js ROAD_FIX)
// 7) 조형관 남쪽 앞마당: 조형관 남쪽 벽과 큰길 사이. 게임은 잔디에 큰 나무 열두 그루였는데 V-World 항공사진은 밝은 포장 마당이고 나무 갓·관목은
//    큰길 쪽 북동 모퉁이(x -251.6 ~ -234.6)와 큰길 가 줄에만. 서쪽 끝은 깊이 5m 선큰 마당의 옹벽 위 끝(수치지형도 …0803, x -270.1 ~ -271.4),
//    동쪽 끝은 미래관 앞 광장으로 오르는 계단(…151). 마당 안 밝은 네모 덩어리(-254.7 ~ -251.7, -115.2 ~ -105.8)와 벽 앞 짙은 네모 둘은 아직 바닥 그대로
// 8) 건축구조실험동 남쪽 작업 마당: 실험동 남쪽 벽(수치지형도 …12119), 재활용품집하장 동쪽 벽(…18119) 사이. 게임은 잔디에 큰 나무 여섯 그루였는데
//    V-World 항공사진은 자재·컨테이너가 놓인 밝은 포장 마당 (x -163 ~ -141, z 99 ~ 121). 나무는 동쪽 숲 띠(x -141 너머)와 남쪽 띠(z 122 너머)에만
// 9) 자주터 앞마당 서쪽 (대로 광장 남쪽 가, x -108.5 ~ -94): 게임은 잔디 섬에 큰 나무 두 그루, 항공사진은 광장과 같은 밝은 포장에 작은 것 몇 개뿐
// 7)·8) 다시 봄 (항공사진 22 ~ 36px/m): 조형관 앞마당 동쪽 가는 큰길 쪽 짙은 초록 띠(나무·관목, (-242,-121.7) → (-251.6,-116.9) 대각선) 앞에서 끊고,
//     작업 마당 북쪽 가는 토목구조실험동과 건축구조실험동 사이 초록 띠(z 100.6 까지) 앞에서 끊는다 — 처음 그린 면이 그 띠 가장자리 나무까지 지웠다
// 10) 정문 회전교차로 북쪽 100주년 기념관 앞마당: V-World 항공사진은 건물 남쪽부터 길까지 줄무늬 포장 마당(둥근 화분 하나, 나무 없음)과
//     건물 서쪽 벽을 따라 폭 5m 포장 보도 (x -365 ~ -360). 게임은 서쪽 보도 자리가 잔디, 마당 서쪽에 큰 나무 줄이 서 있었다. 그 서쪽 정원(나무)은 그대로
//     위키미디어 '100주년기념관.jpg'(2026-05, 남서쪽 위에서): 마당 남쪽 가 길가 생울타리 띠에 어린 가로수 한 줄 (잎 난 작은 갓, 7 ~ 8m 간격).
//     항공사진(4월)에는 잎이 없어 갓이 안 보인다 → 생울타리 띠(항공사진 (-352, -51) → (-328, -63)) 북쪽 0.6m 에 작은 느티나무 다섯
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { meshHeight } from './paths.js';
import { lawnGrassMaterial } from './music.js';
import { LEVELS } from './levels.js';
import { rockGeo } from './pond.js';

const PERGOLA_NEAR = [-29.4, -83.5];
// 위성사진의 탁자 자리 (z, 쪽: -1 서쪽 변, 1 동쪽 변)
const TABLES = [[-92.9, -1], [-88.9, -1], [-84.6, -1], [-93.6, 1], [-88.7, 1], [-85.8, 1], [-81.8, 1], [-76.2, 1]];
const XMAS = { x: -5.0, z: -82.3, h: 9.5, r: 3.0, clear: 6.7 }; // 잔디밭(둘레 화단 틀 안 네모) 가운데, 높이, 밑 반지름, 나무를 두지 않는 둘레
// 학생회관 앞 잔디밭 안 나무: 항공사진(V-World)의 나무 갓 자리. 남쪽 절반과 동쪽에 빽빽하고 북쪽은 빈 잔디 (트리 둘레 밖만)
const DIRT_TREES = [[3.8, -86.0, 'pine'], [5.6, -80.0, 'zelkova'], [4.2, -74.3, 'pine'], [-0.8, -73.6, 'zelkova'], [-6.0, -73.2, 'pine'], [-11.0, -74.2, 'pine'], [1.5, -90.4, 'zelkova']];
// 학생회관 서쪽 벽돌 마당 가운데 나무 줄 (항공사진 나무 갓, x 19~23)
const YARD_TREES = [[22.5, -94.0, 'zelkova'], [19.2, -86.0, 'zelkova'], [21.2, -78.0, 'zelkova'], [22.4, -70.5, 'cherry'], [19.6, -67.4, 'zelkova']];
// 21세기관 동쪽 동과 광장 사이 화단 섬 (수치지형도 도로경계 …7218, x -42.5..-30, z -31.6..-15.7): 항공사진은 섬 전체가 나무 수관.
// 지금까지는 잔디에 나무 두세 그루뿐
const ISLE_TREES = [[-38.6, -28.4, 'zelkova'], [-33.4, -28.2, 'zelkova'], [-36.2, -23.6, 'zelkova'], [-31.9, -23.2, 'cherry'], [-38.9, -18.9, 'zelkova'], [-33.3, -19.2, 'zelkova']];
const ROW = {
  rings: [[-12.6, -18.5, 1.58], [-13.44, -8.7, 1.68], [-14.01, 1.16, 1.63], [-14.89, 9.8, 1.66], [-15.23, 19.0, 1.72], [-5.41, -27.66, 2.8]], // x, z, 반지름
  strips: [[[-12.5, -20.6], [-11.2, -40.6], [-11.7, -40.6], [-13.1, -20.6]], [[-13.3, -16.6], [-13.7, -10.6], [-13.1, -10.6], [-12.8, -16.5]],
    [[-14.0, -7.1], [-14.4, -0.8], [-13.8, -0.8], [-13.4, -7.0]], [[-14.7, 3.0], [-15.0, 8.0], [-14.4, 8.0], [-14.1, 3.0]],
    [[-15.3, 11.9], [-15.6, 16.6], [-15.0, 16.6], [-14.7, 11.9]], [[-15.9, 20.8], [-16.5, 30.3], [-15.9, 30.3], [-15.3, 20.9]]],
  wall: 0.45, rim: 0.22, soil: 0.3, // 둥근 화단 벽돌 둘레 높이, 두께, 흙 높이
};
// 5) 자주터 북서쪽 흙 마당: 대로 광장에서 넓은 계단(수치지형도 계단 면 …171, 폭 14m)을 내려간 자리. V-World 항공사진 z19 은
//    x -91 ~ -77, z -110.5 ~ -102 가 나무 없는 맨흙(밝은 황갈색)이고, 서쪽은 옹벽 …776 (x -91.5, 1m), 둘레는 수치지형도 도로경계
//    …7266(서쪽 가와 남서쪽 둥근 모서리), …7606(동쪽 가 x -77.3), …7274(자주터 잔디 북서 모서리). 게임은 잔디에 나무, 벽돌길 두 줄이 지나갔다
const MIRAE_YARD = [[-243.5, -137.0], [-232.9, -137.7], [-232.0, -142.0], [-232.4, -146.1], [-233.5, -151.0], [-234.6, -166.6], [-250.0, -165.7], [-250.3, -158.2]];
// 대학본부 남쪽 큰 계단 발치 포장 마당: 동대문구청 VR 투어 서울시립대학교 360도 사진 2 (계단 남쪽 마당에서, 2023 리모델링 뒤 가을): 계단 발치부터
// 동서 보행로까지 한 판 회색 화강석 판석(밝은 줄무늬)이고, 양옆 화단 돌벽이 바깥쪽으로 휘며 벌어진다. 잔디·붉은 벽돌 띠 없음.
// 범위는 V-World 항공사진 밝은 면 (계단 발치 x -157.3 ~ -149.4, 보행로 쪽 x -161.8 ~ -143.6 로 벌어지는 깔때기)
// 동문탑 갈림목 동쪽 섬 화단 가: 동대문구청 VR 투어 서울시립대학교 360도 사진 1 (갈림목 한가운데서 북동쪽): 연석 안쪽에 회색 블록 보도(1.3m 남짓)가
// 섬을 따라 돌고, 그 안쪽 가를 큰 자연석(0.4 ~ 0.7m)이 한 줄로 두르며 돌 사이·뒤에 둥근 관목, 뒤로 단풍나무·소나무 둔덕.
// 연석 선은 게임 차도 가장자리 (나무 걷은 위에서 본 그림), 북동쪽 끝은 벽돌 길이 섬으로 드는 곳까지 (사진에서도 돌 줄이 동문탑 쪽 주차장 앞에서 끝난다)
const ISLAND_CURB = [[-182.7, -136.4], [-180.44, -142.09], [-175.82, -146.14], [-174.4, -148.1]], ISLAND_WALK = 1.3;
// 섬 남서 모퉁이 (같은 사진 방위 111 ~ 120°, 섬 모퉁이까지 10m 남짓): 돌 줄이 끝나는 모퉁이를 낮은 누런 벽돌 화분대(0.5m)가 둥글게 감싸고,
// 안에 손가락 이정표(판 셋: 둘은 북쪽, 하나는 남쪽)와 쌍 둥근 등 기둥(가로대 양끝 둥근 등 둘, 꼭대기 투광등 둘이 갈림목 쪽).
// 이정표 글씨는 사진에서 읽히지 않아 비운 판. 쌍 등의 가로대는 사진기 쪽에서 보아 옆으로 펼쳐져 있다
const ISLAND_PLANTER = [[-180.9, -137.4], [-181.3, -136.6], [-181.6, -135.75], [-181.68, -134.95], [-181.45, -134.35], [-180.95, -134.0], [-180.3, -133.9], [-179.7, -133.9]]; // 남쪽은 섬 잔디 가 (z -134.1) 까지
const ISLAND_FINGER = { at: [-181.0, -135.1], dirs: [[23, 2.85], [23, 2.55], [203, 2.55]] }; // [방위(도, 북 0 동 90), 높이]
const ISLAND_TWIN_LAMP = { x: -180.85, z: -134.35, type: 'twin', rot: Math.atan2(0.92, 0.39) + Math.PI / 2 };
// 꺾은선을 오른쪽(진행 방향 기준, 섬 쪽)으로 d 만큼 민 선
const offsetLine = (P, d) => P.map((p, i) => {
  const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], q = i === 0 ? P[0] : a, r = i === P.length - 1 ? P[i] : b;
  let nx = 0, nz = 0;
  for (const [u, v] of [[q, p], [p, r]]) { const dx = v[0] - u[0], dz = v[1] - u[1], L = Math.hypot(dx, dz); if (L > 1e-6) { nx += -dz / L; nz += dx / L; } }
  const L = Math.hypot(nx, nz) || 1; return [p[0] + nx / L * d, p[1] + nz / L * d];
});
const HQ_FOOT = [[-157.3, -139.6], [-149.4, -139.9], [-147.6, -137.6], [-144.0, -134.9], [-143.4, -132.4], [-161.8, -132.8], [-161.4, -134.8], [-158.6, -137.0]];
const JOHYEONG_YARD = [[-271.4, -124.4], [-235.2, -127.0], [-235.0, -121.9], [-242.0, -121.7], [-251.6, -116.9], [-251.6, -108.5], [-254.8, -106.6], [-264.4, -101.3], [-265.0, -99.6], [-272.6, -99.9], [-270.1, -105.0], [-270.7, -114.1]];
const LAB_YARD = [[-163.6, 100.6], [-154.6, 100.6], [-154.5, 98.4], [-139.8, 99.9], [-141.0, 112.0], [-142.5, 121.5], [-163.9, 121.5]];
const JAJU_WEST = [[-108.5, -126.0], [-94.0, -126.0], [-94.0, -114.0], [-108.5, -114.0]];
// 6) 자연과학관 남동쪽 날개 동쪽 포장 마당: 수치지형도 도로경계 …7559 (날개 동쪽 면에서 2 ~ 3m 띄운 화단 가 x -2.6 ~ -1.6, 북쪽 동 남쪽 가 z 65 ~ 66)와
//    …7472 (마당 동쪽·남쪽 가 (7.5, 69.4)(7.0, 75.0)(1.1, 74.7)(0.5, 81.1)) 사이. V-World 항공사진도 x -4 ~ 1 은 밝은 포장 띠.
//    전엔 OSM 윤곽이 날개를 x 1.5 까지 내밀어 이 자리를 덮었다 (building_overrides split '자연과학관')
// 7) 21세기관 안뜰 (levels.js '21세기관 안뜰', 통로보다 3m 낮은 마당): 게임은 잔디밭이었다. V-World 항공사진에서 7층 동 지붕이 기울어
//    덮은 북쪽 가와 남쪽 동 그늘을 뺀 띠(z -19 ~ -14)는 갈색 벽돌 포장에 짙은 초록 떨기나무 덩이 줄, 위키미디어 '서울시립대학교 21세기관.jpg'(2011)
//    통로 너머로도 잔디 없이 포장 바닥과 화단 나무. 화단은 수치지형도 도로경계 …7221/7215/7214/7194/7219 (북쪽 동 벽에 붙은 3m 깊이)와
//    …7222/7224/7225/7226/7195/7220 (남쪽 동 벽에 붙은 2.5m 깊이): 세 변만 그려진 선이라 벽 쪽 두 점을 0.5m 벽 안으로 늘려 닫는다.
//    화단 안은 회양목을 0.9m 격자로 (항공사진 덩이 크기), 높이·둘레 턱은 사진이 없어 바닥과 같은 높이
const SEC21_BEDS = [
  [[-79.3, -22.9], [-79.9, -16.1], [-82.4, -16.0], [-81.6, -23.1]],
  [[-72.5, -22.4], [-72.9, -16.8], [-78.3, -16.4], [-78.0, -22.8]],
  [[-58.5, -21.3], [-58.8, -17.9], [-64.1, -18.2], [-63.9, -21.7]],
  [[-51.5, -20.8], [-51.8, -17.6], [-57.1, -18.0], [-56.8, -21.2]],
  [[-44.4, -20.3], [-44.6, -16.8], [-50.2, -17.2], [-49.8, -20.7]],
  [[-86.0, -4.7], [-85.3, -9.9], [-79.9, -9.5], [-80.1, -4.4]],
  [[-78.6, -6.1], [-78.3, -9.0], [-73.3, -8.5], [-73.5, -5.7]],
  [[-71.9, -5.3], [-71.6, -8.4], [-66.3, -8.0], [-66.3, -5.2]],
  [[-65.0, -5.1], [-64.7, -8.2], [-59.3, -7.8], [-59.3, -4.7]],
  [[-57.6, -4.6], [-57.1, -7.5], [-52.2, -7.1], [-52.4, -4.2]],
  [[-50.8, -4.1], [-50.5, -7.2], [-45.7, -6.7], [-45.9, -1.9]],
];
// 시대인재관 긴 몸통 남쪽 벽 밑 좁은 화단 (주차 칸 앞머리 줄 lots.js A13 v -5.3 과 벽 사이 1.7 ~ 1.9m, 벽 안으로 0.3m 늘림).
// 근거: 위키미디어 대외협력과 2026-05-28 시대인재관 사진, 캠퍼스맵 13번 사진 3 (2026, 남서쪽 (84,-184) 쯤에서): 칸에 선 차 뒤 벽 밑에 잎 없는 어린 나무 셋
// (갓 3 ~ 4m, 2 ~ 3층 창 높이), 서쪽 끝 계단탑 옆에 둥근 떨기나무 하나. 자리는 사진의 벽 기둥·창고 모서리와 견준 방위각으로 어림 (±1.5m)
const SIDAE_BED = [[104.0, -196.45], [120.0, -197.43], [120.0, -199.75], [104.0, -198.52]];
const SIDAE_TREES = [[108.2, -197.5, 'zelkova', 0.5], [115.4, -198.05, 'zelkova', 0.55], [118.8, -198.3, 'zelkova', 0.48], [104.9, -197.35, 'boxwood', 1.5]];
// 길가 표지판 기둥: 위키미디어 대외협력과 2026-05-28 시대인재관 사진(남서쪽 건널목에서): 주출입구 문틀 서쪽 모서리 바로 앞 길가에
// 회색 기둥 하나, 위에 노란 세모 주의표지(과속방지턱: 빨간 테, 검은 둔덕), 밑에 파란 오각형 지시표지(횡단보도: 흰 사람과 줄무늬, '횡단보도' 글자).
// 판은 사진 쪽(남서)을 본다. 자리는 문틀 모서리에 견줘 (±1m), 높이는 문틀(4m)에 견줘 어림 (세모 가운데 2.95m, 오각형 2.1m)
const ROAD_SIGNS = [{ at: [93.9, -195.6], face: [-0.65, 0.76], plates: [['warnBump', 2.95, 0.9], ['crossBlue', 2.1, 0.85]] }];
// 길 모퉁이 볼록 반사경: 동대문구청 VR 투어 서울시립대학교 360도 사진 1 (동문탑 갈림목 한가운데서, 가을): 남쪽 모퉁이 포장 마당의 연석 꼭짓점에
// 빨간 기둥 하나, 위에 둥근 볼록 거울(빨간 테). 거울은 갈림목(북서쪽, 북쪽 길에서 내려오는 쪽)을 본다.
// 자리는 게임 연석 꼭짓점 (±1m), 높이는 사진의 사람 키에 견줘 어림 (거울 가운데 2.5m, 지름 0.8m)
const ROAD_MIRRORS = [{ at: [-190.1, -132.9], face: [-0.45, -0.89] }];
// 시선유도봉 줄: 같은 360도 사진 1 (동문탑 갈림목에서 서쪽): 미래관 앞 마당 동쪽 모퉁이부터 북쪽으로 미래관 동쪽 차도 서쪽 가를 따라
// 흰 반사 띠 두 줄 두른 빨간 말뚝(무릎 남짓 0.8m)이 노란 연석 위에 촘촘히 늘어선다 (가까운 쪽 열 개 남짓, 횡단보도 지나 스무 개 남짓).
// 자리: 게임 차도 서쪽 가장자리 (위에서 본 그림), 횡단보도(z -151 ~ -157.5) 앞은 비운다
const ROAD_POSTS = [{ a: [-195.1, -145.0], b: [-195.4, -150.6], n: 10 }, { a: [-196.1, -157.8], b: [-196.15, -166.2], n: 13 }];
// 같은 사진: 표지판 기둥 바로 서쪽(사진 왼쪽)에 회색 가로등 하나, 머리는 위가 넓은 거꾸로 선 깔때기 모양 유리 등(위에 납작한 회색 뚜껑).
// 높이는 문틀에 견줘 5.6m 쯤 (landscape.js 'lantern')
const SIDAE_LAMPS = [[93.35, -195.95]];
// 시대인재관 서쪽 끝 동 (학군단) 서쪽 벽·북서 둥근 모서리 앞 상록 침엽수와 둥글게 다듬은 관목.
// 근거: 캠퍼스맵 13번 사진 2 (서쪽에서 동쪽으로: 둥근 벽 앞에 뾰족한 침엽수 넷이 2 ~ 3층 높이, 왼쪽 앞에 층층이 다듬은 둥근 관목 무리),
//   사진 3 (2026, 남서쪽 건널목에서: 서쪽 벽 왼쪽에 3층 높이 침엽수 무리). 게임은 넓은 잎 나무가 저절로 났었다 (world.js NO_TREES 로 막음).
// 자리는 사진으로 어림 (벽에서 2.3 ~ 5m, 서쪽 차도·북서쪽 붉은 보도에서 비켜). 크기 s 는 사진의 층 높이로 어림
const SIDAE_WEST_TREES = [[91.0, -201.6, 'conifer', 0.6], [91.8, -207.6, 'conifer', 0.85], [94.8, -211.8, 'conifer', 0.7], [90.1, -205.2, 'conifer', 1.0],
  [89.0, -209.8, 'boxwood', 1.6], [87.2, -208.0, 'boxwood', 1.4], [90.8, -211.8, 'boxwood', 1.3]];
// 중앙도서관 서쪽 동 남쪽 정원: 동서 벽돌 길 북쪽 가를 따라 둥글게 다듬은 늘푸른 떨기나무 셋 (지름 2m 쯤).
// 근거: V-World 항공사진(이른 봄, 잎 진 나무 사이 짙은 둥근 갓) (192.3,-180.8) (197.1,-179.2) (203.2,-178.6), 셋 다 길 북쪽 가에 붙어 있다.
// 이곳 항공사진은 길과 벽이 게임보다 1m 남짓 북쪽이라, 길 가·건물 벽과의 사이를 맞춰 남쪽으로 0.8 ~ 1.1m 옮겼다
const LIB_GARDEN_SHRUBS = [[192.3, -179.7, 'boxwood', 1.2], [197.1, -178.4, 'boxwood', 1.25], [203.2, -177.8, 'boxwood', 1.2]];
// 그 침엽수 밑은 잔디가 아니라 연석 두른 흙 화단 (캠퍼스맵 13번 사진 3 확대: 남서 모서리 실외기 옆에서 길 쪽 연석이 비스듬히 북서쪽으로, 안은 맨흙에 드문 떨기나무).
// 길 쪽 가 = 수치지형도 도로경계 …7552 (건물 남서 모서리) ~ …7704 (x 89.1, z -203 에서 북쪽으로). V-World 항공사진: 이 띠(x 88.5 ~ 94, z -216 ~ -200)가 짙은 상록수 갓.
// 볼록 조각 셋 (paths.js 구멍은 볼록만), 벽 쪽 꼭짓점은 건물 안으로 조금 넣었다
const SIDAE_WEST_BED = [[[93.6, -198.6], [93.6, -203.8], [89.5, -204.3], [91.0, -201.2]],
  [[89.5, -204.3], [93.6, -203.8], [95.6, -208.4], [93.4, -211.6], [90.4, -210.3], [89.3, -207.0]],
  [[95.6, -208.4], [97.8, -209.6], [97.8, -213.0], [95.4, -213.9], [93.4, -211.6]]];
const SCI_YARD = [[-2.6, 76.8], [-1.6, 65.1], [7.6, 65.75], [7.5, 69.4], [7.0, 75.0], [1.1, 74.7], [0.6, 80.4], [-2.9, 80.4]];
// 100주년기념관 북쪽 뒷마당: 서쪽 담 옹벽(수치지형도 …961 상단, 높이 1.5m), 본관 북쪽 벽, 남쪽 동 서쪽 벽 사이 세모꼴.
// V-World 항공사진: 이음 없는 밝은 콘크리트 판 (남쪽 z -180 ~ -173 은 본관 그늘이지만 같은 판). 게임은 잔디에 나무였다
const C100_BACK = [[-338.0, -192.2], [-345.7, -177.1], [-348.2, -172.2], [-334.2, -173.1], [-334.3, -174.2], [-331.2, -174.4], [-332.0, -189.1]];
// 박물관 북쪽·동쪽 광장. 북쪽 가는 수치지형도 도로경계 …7567 (숲 가 화단 띠 앞 z -24), 동쪽 끝과 남쪽 가는 V-World 항공사진의 밝은 판석이 끝나는 자리
// (열마다 밝은 무채색 범위를 잼). 게임은 보행로 띠 북쪽이 잔디·숲, 동쪽은 잔디였다. 동쪽 벽 앞은 붉은 벽돌 마당 (항공사진: 벽에서 x -189 까지,
// 아침 사진이라 동쪽 숲 그늘이 서쪽으로 드리워 남쪽 반은 어둡다). 광장 가운데 큰 나무 하나 (항공사진 둥근 갓 지름 약 10m)
// 자작마루 서쪽 진입로: 법학관 앞 남북 벽돌 길에서 현관 앞마당까지 밝은 회색 판석 (내 손안에 서울 2020-05 사진, 폭은 수치지형도 계단 면 …157 띠 z 23.9 ~ 27.3)
const JAJAK_WALK = [[-194.4, 23.9], [-182.5, 23.9], [-182.5, 27.3], [-194.4, 27.3]];
const MUS_PLAZA = [[-221.0, -24.0], [-201.5, -24.2], [-192.5, -21.2], [-180.3, -19.1], [-175.2, -16.5], [-175.0, -14.4], [-177.0, -12.3], [-181.5, -11.5],
  [-184.0, -8.8], [-188.5, -9.4], [-197.6, -12.3], [-197.6, -13.3], [-221.0, -13.3]];
const MUS_BRICK = [[-197.6, -12.3], [-188.5, -9.4], [-189.0, 1.5], [-197.6, 1.5]];
const MUS_TREES = [[-194.5, -17.0, 'zelkova']];
// 온실 남쪽 숲: V-World 항공사진은 온실 줄 남쪽 끝(z 86 ~ 96)에서 캠퍼스 북쪽 경계까지 빽빽한 나무 (게임은 트인 잔디에 나무 몇 그루).
// 북쪽 가는 온실 윤곽 2m 밖, 남쪽 가는 캠퍼스 경계 1m 안. 자동화온실 남쪽 흙길 자리(x 113 ~ 127, z 97 북쪽)는 뺀다
const GH_WOOD = [[71, 92.5], [99, 92.5], [101, 87], [113, 87], [115, 97], [127, 99], [137, 98.5], [141, 95.5], [143, 89], [150, 89], [154, 91], [163, 91],
  [163, 103.5], [160, 106.6], [157.6, 108.8], [147.6, 108.8], [138.5, 107.2], [131, 106.7], [130.6, 113.1], [124.3, 112.7], [114.8, 113.2], [112.2, 112.6],
  [104, 109.8], [98.5, 109.0], [94.5, 108.0], [81.9, 103.2], [78.3, 101.9], [71, 96.2]];
// 자동화온실 남쪽·동쪽 흙 마당: V-World 항공사진은 온실 동쪽 벽과 동쪽 비닐온실 줄 사이 남쪽 반(x 124.5 ~ 128.5, z 76.5 ~ 93)이 햇빛 받은 베이지 흙길,
// 온실 남쪽 벽 앞(z 83.5 ~ 86.5) 흙 띠, 그 남동쪽 숲 가까지 짙은 격자 모판·텃밭. 게임은 잔디에 나무 몇 그루였다
const GH_YARD = [[124.5, 76.5], [128.4, 76.5], [128.4, 96.4], [115.2, 96.6], [113.1, 86.8], [101.3, 86.8], [101.4, 83.3], [124.2, 83.9]];
// 정보기술관 동쪽 숲 가: OSM 배봉산 숲 경계(x 170, z -13 선)와 노천극장 공원 남쪽 가 사이, 길 동쪽 띠가 게임은 트인 잔디였다.
// V-World 항공사진은 길 동쪽 가부터 빽빽한 나무 (벚나무 무리 (170 ~ 185, -40 ~ -28), (195 ~ 210, -28 ~ -15)). 길·보도 위는 나무 심기가 피한다
const IT_EAST_WOOD = [[163, -50], [178, -50], [180, -44], [182.3, -33.2], [185.7, -22.0], [196.4, -17.9], [223.4, -15.2], [231.5, -16.0], [240.6, -19.1],
  [241.1, -5.0], [169.2, -13.0], [170.1, 35.4], [165, 45], [159, 45], [158.5, 20], [158.5, -25]];
// 대학본부 앞 광장 동쪽 (시대융합관 서쪽 흰 포장 마당과의 사이) 띠 x -137 ~ -122.5: V-World 항공사진은 대학본부 남쪽 나무 줄(z -177)부터
// OSM 숲(z -160)까지 빽빽한 나무, 게임은 잔디. 광장 동쪽 계단 둘(hqplaza.js eastSteps)과 벽돌길이 촘촘히 지나 길 가 여유를 0.5m 로 줄이고 빽빽하게.
// 두 계단 사이(x -137 ~ -127, z -172 ~ -162)는 뺀다
const HQ_EAST_WOOD = [[-137, -177], [-122.5, -177], [-122.5, -159], [-137, -159], [-137, -162], [-127, -162], [-127, -172], [-137, -172]];
// 음악관 북쪽 숲: 음악관 북쪽 차도와 국제학사 남쪽 면 사이 (x 247 ~ 319). V-World 항공사진은 잎 진 나무 줄기 그림자가 빽빽한 숲, 게임은 잔디에 나무 몇 그루.
// 서쪽 가는 남북 차도 옆 인도 3m 밖, 북쪽 가는 국제학사 남쪽 면 3m 밖. 숲 속 OSM 인도(동서)와 작은 건물은 나무 심기가 피한다
// 캠퍼스 밖 온실 동남쪽 아파트 단지(108 ~ 115동) 마당: 게임은 OSM 숲(배봉산) 구멍이라 맨 흙빛 땅이었다.
// V-World 항공사진은 높은 동 사이가 빽빽한 나무 갓 (동 지붕은 북서쪽으로 크게 기울어 찍힘), 가운데 놀이터 둘레만 트임.
// 북쪽 가는 캠퍼스 경계 2m 남쪽, 동쪽 가는 OSM 숲 가 (275.6, 76) → (215.2, 188.7) → (197.4, 307.1), 놀이터 자리는 뺀다. 길·건물 위는 나무 심기가 피한다
const APT_WOOD = [[140, 116], [158, 111.5], [163, 101], [172, 95.5], [187, 88], [208, 79.5], [215, 79.5], [216, 86], [231, 80], [243, 76.5], [252, 70],
  [263, 72], [270, 73], [275.6, 76], [253.1, 118], [246, 120], [225, 120], [225, 147.5], [237.2, 147.5], [215.16, 188.71], [202.2, 275], [140, 275]];
// 같은 단지의 서쪽(101 ~ 107동 쪽, 캠퍼스 남쪽 담 밑)과 남쪽(단지 안 길 남쪽 끝까지): 항공사진은 동 사이가 모두 빽빽한 나무 갓.
// 서쪽 가 x 68 (그 서쪽은 전농중 운동장과 코트), 남쪽 가는 단지 남쪽 두 길 (141, 303) → (84, 360), (240, 369) → (120, 413) 언저리. 놀이터는 나무 막음(landscape.js)
const APT_WOOD_W = [[66.5, 95], [78, 105], [94, 111], [103, 115.5], [112, 115.8], [140, 116], [140, 275], [202.2, 275], [197.37, 307.13], [172, 376.5],
  [150, 386.5], [125, 401], [105, 380], [86, 362], [68, 350]];
// 전농중 운동장 (캠퍼스 밖, 자연과학관 남쪽): V-World 항공사진은 흙 운동장(베이지)에 붉은 달리기 길 한 줄(4레인, 약 54 x 5.4m, 남서 → 북동),
// 북쪽 농구장은 파란 칠 (게임은 초록). OSM 면엔 surface 가 없다. 동쪽 흙 테니스장 빛은 courts.js SURROUND
const JN_MID = { field: [13.26, 236.92], lanes: [[-10.8, 237.7], [-7.9, 242.3], [38.2, 212.1], [34.8, 208.3]], bball: [19.74, 189.68] };
// 캠퍼스 북동쪽 삼육서울병원 둘레 언덕 (망우로 동쪽, 지형 동쪽 끝까지): 게임은 길과 건물 사이가 맨 회색 땅이었다.
// V-World 항공사진은 북쪽 고리 길 안팎과 서쪽 비탈, 의용공학실 둘레가 빽빽한 나무 갓. 남쪽 큰 주차장(z -545 남쪽)과 북서 주차장은 뺀다.
// 캠퍼스에서 멀어 큰 나무(scale)를 성기게: 나무 수를 아낀다
// 2026-12-07 넓은 항공사진(SYA 칸 x 295 ~ 495, z -770 ~ -540)으로 다시 봄: 빽빽한 나무 갓은 고리 길 둘레(z -650 북쪽)뿐이고,
// 그 남쪽은 마른 잔디밭에 나무 무리가 드문드문(의용공학실 둘레, 동쪽 가), 서쪽 반(x 315 ~ 400)은 포장 광장·주차장·맨땅·새 건물이다.
// 전에는 z -545 까지 통째 숲이라 광장과 주차장 위에도 큰 나무가 빽빽했다 → 숲은 북쪽만, 남쪽 잔디밭은 성긴 공원(SY_LAWN), 나머지는 비운다
const SY_WOOD = [[300, -668], [312, -700], [330, -735], [400, -740], [445, -742], [480, -762], [488, -762], [488, -650], [425, -648], [410, -650], [386, -656], [372, -664], [330, -668]];
const SY_LAWN = [[418, -648], [488, -648], [488, -610], [470, -605], [452, -588], [430, -583], [400, -583], [398, -612], [418, -612]];
// 삼육치과병원 남쪽 마당 (OSM 테니스장, 캠퍼스 밖): V-World 봄 항공사진은 코트 선도 빛도 없는 회색 콘크리트 마당 (북쪽 가 울타리, 가운데 흐린 둥근 선) → 민 콘크리트
const SY_YARD = [348.22, -461.13];
const MUSIC_NORTH_WOOD = [[252, -74], [262, -66.5], [275, -64.5], [285, -63], [306, -58.5], [319, -57], [319, -113], [308, -105.5], [300, -106.8], [262, -116.8], [247, -118], [247, -104], [249, -92], [250.5, -84]];
// 국제학사 본관 동쪽 숲: 본관 동쪽 면(3m 밖)과 OSM 배봉산 숲 경계((321.6,-97.1) → (380.7,-159.6)) 사이 띠, 생활관 남쪽 면(z -172.7) 앞까지.
// V-World 항공사진은 본관 동쪽 면부터 빽빽한 숲(본관 지붕은 7층이라 10m 남짓 서쪽으로 기울어 찍힘), 게임은 잔디에 나무 몇 그루
const DORM_EAST_WOOD = [[308.2, -105.4], [344, -171.9], [346.5, -170], [388.8, -170], [380.7, -159.6], [321.6, -97.1], [312, -99]];
// 서쪽 가는 수치지형도 도로경계 …7539 (석축 …799/800 아래 끝 바로 동쪽, 항공사진 판석과 축대·화단 띠의 경계), 북쪽 띠는 가동 서쪽 벽(x -358.4)까지
const GATE_FORE = [[-366.3, -92.0], [-358.4, -92.0], [-358.4, -69.5], [-328.0, -69.5], [-328.0, -62.5], [-350.0, -55.5], [-356.0, -52.0], [-365.0, -53.0],
  [-363.9, -57.6], [-362.6, -58.5], [-361.4, -60.7], [-360.8, -62.3], [-360.1, -65.7], [-360.1, -66.8], [-360.9, -73.9], [-362.0, -82.7], [-363.5, -87.4], [-365.6, -90.9]];
// 앞마당 바닥 (V-World 항공사진 4.25px/m 줄 단면 + 위키미디어 '100주년기념관.jpg' 2026-05): 남북으로 긴 밝은 판석 띠(1.4m)와 짙은 회색 띠(0.6m)가
//   2.0m 마다 되풀이, 남쪽으로 갈수록 동쪽으로 5.3도 기운다. 짙은 띠 가운데는 (-350, -60) 에서 u = 1.4 + 2k. 짙은 띠 빛은 사진을 보고 눈으로.
//   본동 남쪽 면 앞 x -356 ~ -348, z -66.9 ~ -65.2 붉은 벽돌 띠 (항공사진 붉은 갈색, 사진에서 가동 밑 붉은 바닥)
const GATE_RED = [[-356.1, -66.9], [-347.9, -66.9], [-347.9, -65.2], [-356.1, -65.2]];
// 본동 서쪽 마당 (나동 서쪽 면 ~ 석축 …799/800 2.5m, z -110.6 ~ -92): 수치지형도 도로경계 …7539 가 두른 포장 면(북쪽 끝 z -108.5), 항공사진도 앞마당과 같은 줄무늬 판석이 북쪽 동 남쪽 면(z -110.7)까지.
//   게임은 잔디에 나무였다. 서쪽 가 (-369.2,-96.8) ~ (-370.9,-105.2) 사이 오목한 곳(…7539 가 안쪽으로 들어감)은 비운다
const GATE_WEST = [[-371.1, -110.6], [-359.3, -111.0], [-358.4, -100.0], [-358.4, -92.0], [-366.3, -92.0], [-369.2, -96.8], [-366.7, -100.0], [-370.9, -105.2]];
// 100주년 동쪽 길 서쪽 보도 (계단 옆 화단 띠 ~ 데크 상자 기둥 앞): 위키미디어 '100주년기념관.jpg'(2026-05, 남쪽 위에서) 확대: 밝은 판석 사이로 보도를 가로지르는
//   짙은 회색 띠, 화단 쪽 가와 차도 쪽 경계석 띠에는 없다. V-World 항공사진 보도 가운데 줄 단면: 짙은 띠(약 0.4m)가 2.0m 마다, 가운데 z ≈ -84.85 - 2k
//   (z -84.7 ~ -115.1 에서 열다섯 줄). 면 = 게임 보도 서쪽 가(화단 쪽) 0.25m 안 ~ 차도 연석 0.6m 안 (사진의 경계석 띠), 횡단보도 앞 민무늬 바닥 북쪽(z -83.5)부터
//   데크 상자 북쪽 끝(z -113.5)까지. 게임 연석은 위에서 본 화면으로 잼 (항공사진 보도·차도는 이 일대에서 0.8m 남짓 서쪽으로 찍힘, 횡단보도로 맞춰 봄)
const C100_EAST_WALK = [[-312.07, -83.5], [-309.15, -83.5], [-310.6, -105.0], [-311.05, -113.5], [-314.13, -113.5]];
const C100_EAST_STRIPES = { a: 93.94, o: [-311, -84.85], u0: 0, P: 2.0, w: 0.4, color: '#8d8b87' }; // 띠는 보도 방향에 직각, 빛은 사진을 보고 눈으로
// 그 보도 서쪽 화단 난간(outstairs.js footHedge) 너머 ~ 계단 띠 밑 유리 벽 사이 (z -81.7 ~ 데크 남쪽 끝 -93.3): 같은 사진은 짙은 돌 벽이 보도보다 낮게 내려가고 풀이 없다,
//   V-World 항공사진은 짙은 띠. 깊이 근거가 없어 땅은 그대로 두고 짙은 회색 바닥만 (전에는 잔디)
const C100_WELL = [[-315.35, -81.7], [-313.14, -81.75], [-313.93, -93.3], [-316.17, -93.3]];
const GATE_STRIPES = { a: 5.3, o: [-350, -60], u0: 1.4, P: 2.0, w: 0.6, color: '#98958e', holes: [GATE_RED] }; // holes: 띠를 비울 볼록 면
const GATE_TREES = [[-356.6, -53.6], [-348.6, -53.4], [-342.3, -56.5], [-336.1, -59.6], [-329.8, -62.8]];
// 전농관 앞 광장 북쪽 가와 정문 진입로 사이 화단 띠 (world.js PLAZA_ADD 가 비워 둔 2.4m 띠, 지금까지 나무 없는 잔디):
//   캠퍼스맵 1번 사진 2 (2025-05, 광장 남서쪽에서 전농관 쪽): 광장 왼쪽 가를 따라 큰 느티나무 여덟 그루 남짓이 고르게 줄지어 서고 그 밑 광장 쪽에 낮은 회양목 생울타리.
//   위키미디어 '100주년기념관.jpg': 길과 광장 사이 느티나무 화단. V-World 항공사진(4월, 잎 없음): 띠가 판석보다 짙다 (나무 하나하나는 셀 수 없어 7m 간격)
const JN_EDGE = [[-349.3, -39.3], [-342, -42.4], [-319.8, -53.9], [-314.9, -57.5], [-300, -64]]; // 광장 북쪽 가 (PLAZA_ADD, landscape.js 생울타리도 같은 점)
const alongEdge = (P, s, off) => { // 꺾은선 P 위 거리 s, 북쪽(왼쪽) off
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az);
    if (s <= L || i === P.length - 1) { const ux = (bx - ax) / L, uz = (bz - az) / L; return [ax + ux * s + uz * off, az + uz * s - ux * off]; }
    s -= L;
  }
};
// 전농관 앞 광장 판석 속 잔디 (캠퍼스맵 1번 사진 2: 광장 앞쪽 바닥에 큰 잔디 네모 하나와 그 둘레 판석 한 장만 한 잔디 조각들이 바닥과 같은 높이로 박혀 있다).
//   V-World 항공사진 z19 (park/c_jn3.jpg): 같은 무늬 셋 = 가운데 네모(한 변 약 3.6m, 4월이라 갈색·초록) + 지름 6.4m 둘레에 작은 조각 열여섯 남짓 (0.6 x 0.3m, 판석 줄 방향).
//   가운데는 둘레 조각들의 가운데로 잼: (-344.25, -27.0), (-332.35, -27.1), (-324.8, -42.4)
const JN_LAWNS = { centers: [[-344.25, -27.0], [-332.35, -27.1], [-324.8, -42.4]], half: 1.8, ring: 3.2, n: 16, piece: [0.6, 0.3] };
// 전농관 앞 광장 높은 가로등 둘 (캠퍼스맵 1번 사진 2: 광장 한가운데 전농관 지붕보다 높이 솟은 회색 기둥 등).
//   V-World 항공사진 z19 (park/c_jl1.jpg, 남남서 해 → 그림자가 북북동으로): 기둥 그림자 뿌리 (-314, -42), (-343.5, -19), 길이 8.6 / 10.2m 끝에 지름 1m 남짓 둥근 등 머리 그림자.
//   4월 오후 1시쯤 해 높이 55도로 보면 높이 12 ~ 15m → 12.5m
const JN_MASTS = [[-314, -42], [-343.5, -19]];
const JN_STRIP_TREES = [3, 10, 17, 24, 31, 38, 45, 52].map((s) => alongEdge(JN_EDGE, s, 1.4));
const JAJU_YARD = [[-91.1, -110.8], [-77.2, -110.0], [-77.3, -106.5], [-76.6, -104.8], [-82.6, -102.1], [-86.8, -101.8], [-88.2, -103.5], [-91.2, -104.9]];
//    계단 위(북쪽)는 대로 광장이 x -94 ~ -76.5 에서 계단 끝(z -113)까지 내려온 포장 앞마당 (항공사진 밝은 판석, 도로경계 …7266 서쪽 가 x -94 ~ -91, …7606 동쪽 가 x -76.4).
//    게임은 대로 띠 남쪽 가(z -122) 아래가 잔디와 나무였다. 계단과 낮은 마당 높이는 levels.js ('자주터 북서 마당')
const JAJU_FORE = [[-94.0, -123.0], [-76.4, -123.0], [-76.4, -119.0], [-77.0, -112.3], [-91.1, -113.0], [-94.0, -114.0]]; // 남쪽 가 = 계단 위 끝 (levels.js '자주터 북서 계단 위')
const INMUN = {
  // 옹벽 842 동쪽 남북 포장 띠 (잔디 서쪽 가까지, 북쪽은 동서 보행로 남쪽 가, 남쪽은 옹벽 830 선)
  walk: [[99.6, -86.0], [102.4, -86.0], [102.1, -85.1], [101.6, -71.3], [103.2, -71.3], [103.1, -70.7], [103.1, -69.8], [103.9, -68.4],
    [105.1, -67.8], [105.0, -66.9], [101.6, -66.8], [99.3, -66.8], [99.7, -84.9]],
  // 서쪽 출입구 앞 마당: 옹벽 830 선 남쪽, 동쪽은 항공사진 포장 끝(그 동쪽은 나무 화단)과 인문학관 북서 모서리
  plaza: [[99.3, -66.8], [101.6, -66.8], [104.8, -66.6], [105.3, -56.1], [107.5, -53.8], [107.3, -50.0], [99.0, -50.0], [99.1, -60.0]],
  ring: { x: 105.6, z: -70.2, r: 2.45, rim: 0.35, h: 0.45 }, // 돌 테두리 원 (항공사진 지름 4.8m, 서쪽 가 = …7699 둥근 홈)
  // 정문 앞마당 북서 둥근 모서리(…7713) 안 둥근 화단: V-World 항공사진 흰 C 자 테두리(지름 4m 남짓, 남동쪽 마당 쪽으로 트임)와 그 안 짙은 흙·관목.
  // gap: 트인 쪽 가운데 방향(동 0, 남 90도)과 폭(도)
  planter: { x: 121.6, z: -92.9, r: 1.9, rim: 0.3, h: 0.45, gap: [45, 90] },
};

const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const circle = (x, z, r, n = 24) => Array.from({ length: n }, (_, k) => [x + Math.cos((k / n) * Math.PI * 2) * r, z + Math.sin((k / n) * Math.PI * 2) * r]);

// 지형 다지기 전에: 퍼걸러가 될 OSM 지붕에 표시 (world.js 가 판 지붕을 그리지 않게), 나무를 두지 않을 자리
export function planRest(data) {
  const keep = [circle(XMAS.x, XMAS.z, XMAS.clear)];
  // 인문학관 서쪽 정원: 포장 띠와 마당 (나무를 두지 않는다), 돌 테두리 원 자리
  for (const P of [INMUN.walk, INMUN.plaza]) { data.areas.push({ t: 'area:paved', pts: P.map((q) => q.slice()), campus: true }); keep.push(P.map((q) => q.slice())); }
  data.areas.push({ t: 'area:dirt', pts: JAJU_YARD.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(JAJU_YARD.map((q) => q.slice())); // walkOpen: 안을 지나는 보행로 띠도 안 깐다 (paths.js)
  data.areas.push({ t: 'area:paved', pts: JAJU_FORE.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(JAJU_FORE.map((q) => q.slice()));
  data.areas.push({ t: 'area:paved', pts: MIRAE_YARD.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(MIRAE_YARD.map((q) => q.slice()));
  data.areas.push({ t: 'area:paved', pts: HQ_FOOT.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(HQ_FOOT.map((q) => q.slice()));
  { const inner = offsetLine(ISLAND_CURB, ISLAND_WALK), back = offsetLine(ISLAND_CURB, ISLAND_WALK + 1.4);
    data.areas.push({ t: 'area:paved', pts: [...ISLAND_CURB.map((q) => q.slice()), ...inner.slice().reverse()], campus: true, walkOpen: true });
    keep.push([...ISLAND_CURB.map((q) => q.slice()), ...back.slice().reverse()]); }
  data.areas.push({ t: 'area:paved', pts: JOHYEONG_YARD.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(JOHYEONG_YARD.map((q) => q.slice()));
  const Y21 = LEVELS.find((L) => L.name === '21세기관 안뜰'); // 나무는 levels.js 마당이 이미 막는다 (keep 에 넣으면 화단 떨기나무도 막힌다)
  if (Y21) data.areas.push({ t: 'area:paved', pts: Y21.pts.map((q) => q.slice()), campus: true, walkOpen: true, color: '#9a6a57', mat: 'brick' });
  for (const P of SEC21_BEDS) data.areas.push({ t: 'area:mulch', pts: P.map((q) => q.slice()), campus: true }); // 포장 뒤에 넣어 위에 그린다 (같은 순번)
  data.areas.push({ t: 'area:mulch', pts: SIDAE_BED.map((q) => q.slice()), campus: true, wallBed: true }); keep.push(SIDAE_BED.map((q) => q.slice()));
  for (const P of SIDAE_WEST_BED) { data.areas.push({ t: 'area:mulch', pts: P.map((q) => q.slice()), campus: true, wallBed: true, soil: '#8a765c', tufts: 120 }); keep.push(P.map((q) => q.slice())); } // 사진: 마른 잎 깔린 밝은 맨흙 // 저절로 나는 나무는 막고 SIDAE_TREES 만
  for (const P of [LAB_YARD, JAJU_WEST, SCI_YARD]) { data.areas.push({ t: 'area:paved', pts: P.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(P.map((q) => q.slice())); }
  data.areas.push({ t: 'area:paved', pts: GATE_FORE.map((q) => q.slice()), campus: true, walkOpen: true, stripes: GATE_STRIPES }); keep.push(GATE_FORE.map((q) => q.slice()));
  data.areas.push({ t: 'area:paved', pts: GATE_WEST.map((q) => q.slice()), campus: true, walkOpen: true, stripes: GATE_STRIPES }); keep.push(GATE_WEST.map((q) => q.slice()));
  data.areas.push({ t: 'area:paved', pts: GATE_RED.map((q) => q.slice()), campus: true, walkOpen: true, color: '#a4604c', mat: 'brick' });
  data.areas.push({ t: 'area:paved', pts: C100_EAST_WALK.map((q) => q.slice()), campus: true, walkOpen: true, stripes: C100_EAST_STRIPES });
  data.areas.push({ t: 'area:paved', pts: C100_WELL.map((q) => q.slice()), campus: true, color: '#696764' }); keep.push(C100_WELL.map((q) => q.slice()));
  data.areas.push({ t: 'area:paved', pts: C100_BACK.map((q) => q.slice()), campus: true, walkOpen: true, color: '#b9b7b0', mat: 'none' }); keep.push(C100_BACK.map((q) => q.slice()));
  data.areas.push({ t: 'area:paved', pts: MUS_PLAZA.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(MUS_PLAZA.map((q) => q.slice()));
  data.areas.push({ t: 'area:paved', pts: JAJAK_WALK.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(JAJAK_WALK.map((q) => q.slice()));
  data.areas.push({ t: 'area:paved', pts: MUS_BRICK.map((q) => q.slice()), campus: true, walkOpen: true, color: '#9c6a58', mat: 'brick' }); keep.push(MUS_BRICK.map((q) => q.slice()));
  data.areas.push({ t: 'natural=wood', pts: GH_WOOD.map((q) => q.slice()), campus: true, c: [117, 101] });
  data.areas.push({ t: 'area:dirt', pts: GH_YARD.map((q) => q.slice()), campus: true, walkOpen: true }); keep.push(GH_YARD.map((q) => q.slice()));
  data.areas.push({ t: 'natural=wood', pts: IT_EAST_WOOD.map((q) => q.slice()), campus: true, c: [180, -10] });
  data.areas.push({ t: 'natural=wood', pts: HQ_EAST_WOOD.map((q) => q.slice()), campus: true, c: [-124, -168], per: 14, pad: 0.5 });
  data.areas.push({ t: 'natural=wood', pts: MUSIC_NORTH_WOOD.map((q) => q.slice()), campus: true, c: [278, -88] });
  data.areas.push({ t: 'natural=wood', pts: DORM_EAST_WOOD.map((q) => q.slice()), campus: true, c: [345, -135] });
  data.areas.push({ t: 'natural=wood', pts: APT_WOOD.map((q) => q.slice()), campus: false, outOnly: true, c: [200, 180], per: 16, pad: 0.8 });
  data.areas.push({ t: 'natural=wood', pts: APT_WOOD_W.map((q) => q.slice()), campus: false, outOnly: true, c: [120, 250], per: 18, pad: 0.8 });
  data.areas.push({ t: 'natural=wood', pts: SY_WOOD.map((q) => q.slice()), campus: false, outOnly: true, c: [400, -700], per: 55, pad: 1.0, scale: 1.5 });
  data.areas.push({ t: 'leisure=park', pts: SY_LAWN.map((q) => q.slice()), campus: false, outOnly: true, c: [450, -625], per: 160, pad: 1.0, scale: 1.3 }); // 마른 잔디밭 + 드문드문 나무 무리
  for (const a of data.areas) {
    if (a.t !== 'leisure=pitch' || a.campus) continue;
    const near = (q) => Math.hypot(a.c[0] - q[0], a.c[1] - q[1]) < 2;
    if (a.sport === 'tennis' && near(SY_YARD)) { a.sport = null; a.surface = 'concrete'; continue; }
    if (!a.sport && near(JN_MID.field)) { a.surface = 'dirt'; a.lanes = [{ pts: JN_MID.lanes.map((q) => q.slice()), n: 4 }]; }
    if (a.sport === 'basketball' && near(JN_MID.bball)) a.palette = { surround: '#46678c', east: '#4f7299', west: '#4f7299', stripe: 0 };
  } // 맨 끝: 캠퍼스 숲 나무는 그대로
  keep.push(circle(INMUN.ring.x, INMUN.ring.z, INMUN.ring.r + 0.6, 16));
  keep.push(circle(INMUN.planter.x, INMUN.planter.z, INMUN.planter.r + 0.4, 16));
  for (const b of data.buildings) {
    if (!b.canopy || !pip(...PERGOLA_NEAR, b.pts)) continue;
    b.pergola = true;
    keep.push(b.pts.map((p) => p.slice()));
  }
  // 광장 화단: 둘레 안은 비워 두고, 둥근 화단마다 느티나무 한 그루 (landscape.js 가 길 면 검사 없이 심는다)
  for (const [x, z, r] of ROW.rings) keep.push(circle(x, z, r + 0.2, 16));
  const trees = ROW.rings.map(([x, z, r]) => ({ sp: 'zelkova', x, z, s: r > 2 ? 1.15 : 1.0 }));
  DIRT_TREES.forEach(([x, z, sp], i) => trees.push({ sp, x, z, s: 0.9 + (i % 3) * 0.1 }));
  YARD_TREES.forEach(([x, z, sp], i) => trees.push({ sp, x, z, s: 0.95 + (i % 2) * 0.1 }));
  GATE_TREES.forEach(([x, z], i) => trees.push({ sp: 'zelkova', x, z, s: 0.62 + (i % 3) * 0.05 })); // 정문 마당 길가 어린 가로수
  ISLE_TREES.forEach(([x, z, sp], i) => trees.push({ sp, x, z, s: 0.9 + (i % 3) * 0.1 }));
  MUS_TREES.forEach(([x, z, sp]) => trees.push({ sp, x, z, s: 1.15 }));
  JN_STRIP_TREES.forEach(([x, z], i) => trees.push({ sp: 'zelkova', x, z, s: 0.66 + (i % 3) * 0.05 })); // 위키미디어 '100주년기념관.jpg'(2026-05): 길 건너 정문 마당 가로수(GATE_TREES)만 한 어린 나무 (갓 4 ~ 5m)
  [...SIDAE_TREES, ...SIDAE_WEST_TREES, ...LIB_GARDEN_SHRUBS].forEach(([x, z, sp, k]) => trees.push({ sp, x, z, s: k }));
  const walls21 = data.buildings.filter((b) => !b.canopy && b.pts.length >= 3 && b.pts.some(([x, z]) => x > -100 && x < -35 && z > -45 && z < 25));
  for (const P of SEC21_BEDS) { // 21세기관 안뜰 화단 회양목: 가장자리에서 0.45m 안쪽 0.9m 격자
    const xs = P.map((q) => q[0]), zs = P.map((q) => q[1]);
    const edgeD = (x, z) => Math.min(...P.map((a, i) => { const b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez))); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); }));
    for (let x = Math.min(...xs) + 0.45; x <= Math.max(...xs) - 0.45 + 1e-6; x += 0.9) for (let z = Math.min(...zs) + 0.45; z <= Math.max(...zs) - 0.45 + 1e-6; z += 0.9) {
      if (!pip(x, z, P) || edgeD(x, z) < 0.42 || [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([dx, dz]) => walls21.some((b) => pip(x + dx, z + dz, b.pts)))) continue; // 벽 쪽 가는 벽 안으로 늘려 두었으니 벽에서 0.4m 띄운다
      const k = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      trees.push({ sp: 'boxwood', x: x + (k - 0.5) * 0.12, z: z + (k - 0.5) * 0.1, s: 0.85 + k * 0.2 });
    }
  }
  return { keep, trees, lamps: [...JN_MASTS.map(([x, z]) => ({ x, z, type: 'mast' })), ...SIDAE_LAMPS.map(([x, z]) => ({ x, z, type: 'lantern' })), { ...ISLAND_TWIN_LAMP }], holes: [SIDAE_BED, ...SIDAE_WEST_BED].map((P) => P.map((q) => q.slice())) }; // holes: 건물 둘레 포장을 빼낼 볼록 면 (paths.js) — 화단 흙이 보이게
}

const colored = (g, hex) => {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
};
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// 놓기: 가운데 (x, y, z), 앞(+z 쪽 지역 축)이 바라보는 방향 rot
const place = (g, x, y, z, rot) => g.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z));

// 벤치 (landscape.js 와 같은 모양: 나무 판, 콘크리트 다리). 앉는 쪽이 지역 -z, 등받이가 +z
function benchGeo() {
  return mergeGeometries([
    colored(box(1.8, 0.06, 0.12, 0, 0.45, -0.18), '#8a5b3a'), colored(box(1.8, 0.06, 0.12, 0, 0.45, 0), '#94633f'), colored(box(1.8, 0.06, 0.12, 0, 0.45, 0.18), '#8a5b3a'),
    colored(box(1.8, 0.12, 0.05, 0, 0.72, 0.3), '#94633f'), colored(box(1.8, 0.12, 0.05, 0, 0.88, 0.32), '#8a5b3a'),
    colored(box(0.12, 0.42, 0.5, -0.75, 0.21, 0.05), '#a9a7a1'), colored(box(0.12, 0.42, 0.5, 0.75, 0.21, 0.05), '#a9a7a1'),
    colored(box(0.08, 0.5, 0.06, -0.75, 0.62, 0.31), '#a9a7a1'), colored(box(0.08, 0.5, 0.06, 0.75, 0.62, 0.31), '#a9a7a1'),
  ]);
}
// 선베드: 나무 살 (폭 0.62m, 길이 1.95m). 지역 +z 가 발 쪽, 머리 쪽(-z) 등판이 35° 들린다. 다리는 짧은 나무 받침
const SUNBEDS = { x: -75.2, z: [-92.6, -90.9, -89.2, -87.5], rot: Math.PI / 2, path: [-95.5, -84.5] }; // rot: 발 쪽이 동쪽(+x)
function sunbedGeo() {
  const slat = '#7c5a3c', slat2 = '#86623f', leg = '#5e4430', out = [];
  for (let k = 0; k < 9; k++) out.push(colored(box(0.62, 0.035, 0.1, 0, 0.3, 0.05 + k * 0.12), k % 2 ? slat : slat2)); // 다리 쪽 평판 (z 0 ~ 1.1)
  const tilt = new THREE.Matrix4().makeRotationX(0.6); // 머리 쪽(-z)이 들린다
  for (let k = 0; k < 7; k++) out.push(colored(box(0.62, 0.035, 0.1, 0, 0, -0.06 - k * 0.12), k % 2 ? slat : slat2).applyMatrix4(tilt).translate(0, 0.3, 0)); // 등판
  for (const x of [-0.27, 0.27]) {
    out.push(colored(box(0.06, 0.06, 1.15, x, 0.255, 0.55), leg)); // 옆 틀
    for (const z of [0.1, 1.0]) out.push(colored(box(0.07, 0.25, 0.07, x, 0.125, z), leg));
    out.push(colored(box(0.06, 0.06, 0.95, x, 0, -0.48), leg).applyMatrix4(tilt).translate(0, 0.27, 0));
    out.push(colored(box(0.07, 0.68, 0.07, x, 0.34, -0.6), leg)); // 등판 뒤 받침
  }
  return mergeGeometries(out);
}
// 탁자와 양옆 걸상 (나무 판, 쇠 다리): 탁자 긴 축이 지역 x
function tableGeo() {
  const wood = '#9a6a45', dark = '#8a5b3a', iron = '#3b4046';
  return mergeGeometries([
    colored(box(1.5, 0.05, 0.8, 0, 0.74, 0), wood),
    colored(box(0.06, 0.72, 0.6, -0.6, 0.36, 0), iron), colored(box(0.06, 0.72, 0.6, 0.6, 0.36, 0), iron),
    ...[-1, 1].flatMap((s) => [colored(box(1.5, 0.05, 0.3, 0, 0.44, s * 0.68), dark), colored(box(0.05, 0.42, 0.22, -0.6, 0.21, s * 0.68), iron), colored(box(0.05, 0.42, 0.22, 0.6, 0.21, s * 0.68), iron)]),
  ]);
}

// 등나무 잎 덮개: 짙고 옅은 초록 잎 뭉치, 사이사이 빈틈(투명)과 연보라 꽃 몇
function leafTexture() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    const x = r() * N, y = r() * N, rad = 3 + r() * 9, k = r();
    g.fillStyle = k < 0.04 ? 'rgba(186,160,214,0.95)' : `rgba(${Math.round(48 + k * 40)},${Math.round(86 + k * 50)},${Math.round(40 + k * 22)},0.97)`;
    g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// 표지판 그림 (256 x 256, 판 밖은 투명): warnBump 노란 세모 주의표지 과속방지턱, crossBlue 파란 오각형 지시표지 횡단보도
function signCanvas(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const walker = (cx, cy, s, col) => { // 걷는 사람 (머리, 몸, 팔다리)
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 9 * s; g.lineCap = 'round';
    g.beginPath(); g.arc(cx + 4 * s, cy - 46 * s, 11 * s, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx + 2 * s, cy - 30 * s); g.lineTo(cx - 2 * s, cy + 6 * s); g.stroke();
    g.beginPath(); g.moveTo(cx - 2 * s, cy + 6 * s); g.lineTo(cx - 18 * s, cy + 36 * s); g.moveTo(cx - 2 * s, cy + 6 * s); g.lineTo(cx + 16 * s, cy + 34 * s); g.stroke();
    g.beginPath(); g.moveTo(cx - 18 * s, cy - 6 * s); g.lineTo(cx + 1 * s, cy - 24 * s); g.lineTo(cx + 20 * s, cy - 8 * s); g.stroke();
  };
  if (kind === 'warnBump') {
    const tri = (m) => { g.beginPath(); g.moveTo(128, 20 + m * 1.6); g.lineTo(246 - m * 1.4, 226 - m * 0.8); g.lineTo(10 + m * 1.4, 226 - m * 0.8); g.closePath(); };
    g.lineJoin = 'round'; g.fillStyle = '#c8202a'; tri(0); g.fill(); g.lineWidth = 14; g.strokeStyle = '#c8202a'; g.stroke();
    g.fillStyle = '#f2c21b'; tri(22); g.fill();
    g.fillStyle = '#151515'; g.fillRect(58, 184, 140, 9); // 길 줄
    g.beginPath(); g.ellipse(128, 186, 44, 26, 0, Math.PI, 0); g.closePath(); g.fill(); // 둔덕
  } else {
    const pent = (m) => { g.beginPath(); g.moveTo(128, 6 + m * 1.4); g.lineTo(222 - m, 70 + m * 0.5); g.lineTo(222 - m, 250 - m); g.lineTo(34 + m, 250 - m); g.lineTo(34 + m, 70 + m * 0.5); g.closePath(); };
    g.lineJoin = 'round'; g.fillStyle = '#ffffff'; pent(0); g.fill();
    g.fillStyle = '#1b4fa0'; pent(7); g.fill();
    g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) g.fillRect(64 + k * 26, 176, 16, 22); // 줄무늬
    walker(126, 128, 1.05, '#ffffff');
    g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('횡단보도', 128, 224);
  }
  return c;
}

export function buildRest(data, terrain, opts = {}) {
  const group = new THREE.Group(), props = [], colliders = [];
  const H = (x, z) => terrain.heightAt(x, z);
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const parts = [], bench = benchGeo(), table = tableGeo(), seats = [];
  const putBench = (x, y, z, rot) => { parts.push(place(bench, x, y, z, rot)); seats.push({ x, y, z, rot, kind: 'bench' }); };
  let update = () => {};
  const mesh = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = !!opts.shadows && cast; m.receiveShadow = !!opts.shadows; m.userData.noGroundCheck = true; group.add(m); return m; };

  // 1) 퍼걸러
  const PB = data.buildings.find((b) => b.pergola);
  if (PB) {
    let P = PB.pts;
    // 긴 두 변 (서로 마주 보는)
    const edges = P.map((p, i) => ({ a: p, b: P[(i + 1) % P.length], L: Math.hypot(P[(i + 1) % P.length][0] - p[0], P[(i + 1) % P.length][1] - p[1]) })).sort((e, f) => f.L - e.L).slice(0, 2);
    const [E1, E2r] = edges, E2 = { a: E2r.b, b: E2r.a }; // E2 를 E1 과 같은 쪽으로
    if (Math.hypot(E1.a[0] - E2.a[0], E1.a[1] - E2.a[1]) > Math.hypot(E1.a[0] - E2.b[0], E1.a[1] - E2.b[1])) { const t = E2.a; E2.a = E2.b; E2.b = t; }
    const lerp2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const at = (s, w) => lerp2(lerp2(E1.a, E1.b, s), lerp2(E2.a, E2.b, s), w); // s: 길이 방향 0..1, w: E1(0) → E2(1)
    const L = (E1.L + E2r.L) / 2, n = Math.max(2, Math.round(L / 3.3)) + 1, top = 2.7;
    const wood = '#6f4b32', beam = '#7a5338';
    const g0 = (x, z) => H(x, z);
    const gy = Math.min(...P.map((p) => g0(...p)));
    const along = [E1.b[0] - E1.a[0], E1.b[1] - E1.a[1]], aL = Math.hypot(...along), ax = along[0] / aL, az = along[1] / aL;
    const rotAlong = Math.atan2(ax, az); // 지역 +z 를 길이 방향으로
    for (const w of [0.04, 0.96]) for (let k = 0; k < n; k++) {
      const s = 0.03 + 0.94 * k / (n - 1), [x, z] = at(s, w), y = g0(x, z);
      parts.push(colored(box(0.18, top + 0.1, 0.18, x, y + (top + 0.1) / 2 - 0.1, z), wood));
      props.push({ x, z, r: 0.14, h: 2.2 });
    }
    // 긴 보 (기둥 위), 가로 살대 (55cm 마다, 양옆 30cm 내밀어)
    for (const w of [0.04, 0.96]) {
      const [x0, z0] = at(0, w), [x1, z1] = at(1, w), m = [(x0 + x1) / 2, (z0 + z1) / 2], len = Math.hypot(x1 - x0, z1 - z0);
      parts.push(place(colored(box(0.14, 0.24, len + 0.4, 0, 0, 0), beam), m[0], gy + top + 0.02, m[1], Math.atan2(x1 - x0, z1 - z0)));
    }
    const nj = Math.round(L / 0.55);
    for (let k = 0; k <= nj; k++) {
      const s = k / nj, [x0, z0] = at(s, -0.06), [x1, z1] = at(s, 1.06), m = [(x0 + x1) / 2, (z0 + z1) / 2], len = Math.hypot(x1 - x0, z1 - z0);
      parts.push(place(colored(box(len, 0.18, 0.07, 0, 0, 0), beam), m[0], gy + top + 0.2, m[1], rotAlong));
    }
    // 밑 벤치: 양쪽 기둥 사이마다 안쪽을 본다
    for (const [w, face] of [[0.13, 1], [0.87, -1]]) for (let k = 0; k < n - 1; k++) {
      const s = 0.03 + 0.94 * (k + 0.5) / (n - 1), [x, z] = at(s, w);
      // 등받이(+z)가 바깥 변 쪽: 바깥 = w 가 작은 쪽이면 E1 쪽
      const [ox, oz] = at(s, w < 0.5 ? 0 : 1), rot = Math.atan2(ox - x, oz - z);
      putBench(x, g0(x, z), z, rot);
    }
    // 덮개: 살대 위 잎 판 (가장자리는 조금 넘친다), 위아래 두 겹
    const leaf = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    for (const [dy, inset, rep] of [[0.32, -0.12, 5], [0.42, 0.08, 4.2]]) {
      const Q = [at(-0.01, -inset), at(1.01, -inset), at(1.01, 1 + inset), at(-0.01, 1 + inset)];
      const pos = [], uv = [];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(Q[i][0], gy + top + dy, Q[i][1]); uv.push(Q[i][0] / rep, Q[i][1] / rep); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      mesh(g, leaf, '등나무');
    }
    // 탁자: 변 밖 1m, 긴 축은 변을 따라
    for (const [z, side] of TABLES) {
      // 그 z 에서의 변 위 점
      const E = side < 0 ? (E1.a[0] < E2.a[0] ? E1 : E2) : (E1.a[0] < E2.a[0] ? E2 : E1);
      const t = (z - E.a[1]) / (E.b[1] - E.a[1]), ex = E.a[0] + (E.b[0] - E.a[0]) * t;
      const x = ex + side * 1.05;
      parts.push(place(table, x, g0(x, z), z, rotAlong + Math.PI / 2));
    }
  }

  // 2) 학생회관 앞 잔디밭 크리스마스 트리
  {
    const { x: cx, z: cz, h: TH, r: TR } = XMAS;
    const gy = Math.min(...circle(cx, cz, 1.6, 12).map((p) => H(...p)), H(cx, cz));
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // 받침 (빨간 둥근 화분 + 금띠), 줄기
    parts.push(colored(new THREE.CylinderGeometry(1.25, 1.35, 0.7, 28).translate(cx, gy + 0.35, cz), '#8c1d22'));
    parts.push(colored(new THREE.CylinderGeometry(1.27, 1.27, 0.1, 28).translate(cx, gy + 0.55, cz), '#c9a23a'));
    parts.push(colored(new THREE.CylinderGeometry(0.22, 0.28, 1.2, 10).translate(cx, gy + 1.2, cz), '#5a3b26'));
    // 잎: 위로 갈수록 좁은 원뿔 일곱 층. 가장자리를 톱니처럼(가지 끝은 바깥·아래로) — 밑면 뚜껑도 같은 각도면 같이 움직여 틈이 없다
    const SEG = 22, N = 7, y0 = gy + 1.3, top = gy + TH - 0.7, tiers = [], leaf = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), r = TR * (1 - t * 0.82), hh = 3.3 - t * 1.3, yb = y0 + (top - hh - y0) * t;
      const g = new THREE.ConeGeometry(r, hh, SEG, 3), P = g.attributes.position;
      for (let k = 0; k < P.count; k++) {
        const x = P.getX(k), y = P.getY(k), z = P.getZ(k);
        if (Math.hypot(x, z) < 1e-4) continue;
        const tip = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * SEG) % 2 === 0, sc = tip ? 1.1 : 0.88;
        P.setXYZ(k, x * sc, y - (tip && y < -hh / 2 + 1e-3 ? 0.22 : 0), z * sc);
      }
      g.rotateY(i * 0.7).translate(cx, yb + hh / 2, cz);
      leaf.push(colored(g, i % 2 ? '#1f4b2c' : '#245431'));
      tiers.push({ r, hh, yb });
    }
    mesh(mergeGeometries(leaf), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }), '크리스마스트리');
    // 바깥 둘레 (높이 y 에서 잎이 닿는 반지름)
    const env = (y) => Math.max(0, ...tiers.map(({ r, hh, yb }) => (y >= yb && y <= yb + hh ? r * (1 - (y - yb) / hh) : 0)));
    // 방울 (빨강·금·은·파랑)
    const balls = [], BC = ['#c62828', '#d4a017', '#c3c7cc', '#1e5aa8', '#c62828', '#d4a017'];
    for (let k = 0; k < 90; k++) {
      const y = y0 + 0.5 + rnd() * (top - y0 - 1.0), a = rnd() * Math.PI * 2, br = 0.13 + rnd() * 0.07, R = env(y - br) + br * 0.6; // 잎 겉에 매단다
      if (R < 0.3) continue;
      balls.push(colored(new THREE.SphereGeometry(br, 10, 8).translate(cx + Math.cos(a) * R, y - br, cz + Math.sin(a) * R), BC[k % BC.length]));
    }
    mesh(mergeGeometries(balls), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.55 }), '트리방울', false);
    // 꼬마전구: 밑에서 꼭대기로 감는 줄 여덟 바퀴, 두 묶음이 번갈아 깜빡인다 (흰 전구, 색 전구)
    const bulbs = [[], []], LC = ['#ff5a4f', '#ffd34f', '#5fd0ff', '#7dff8a'];
    for (let k = 0; k < 220; k++) {
      const u = k / 220, y = y0 + 0.2 + u * (top - y0 - 0.3), a = u * Math.PI * 2 * 8, R = env(y) * 1.0 + 0.04;
      if (R < 0.15) continue;
      const b = new THREE.SphereGeometry(0.06, 6, 4).translate(cx + Math.cos(a) * R, y, cz + Math.sin(a) * R);
      bulbs[k % 2].push(k % 2 ? colored(b, LC[(k >> 1) % LC.length]) : colored(b, '#fff1c4'));
    }
    const lamps = bulbs.map((B, k) => mesh(mergeGeometries(B), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), k ? '트리색전구' : '트리흰전구', false));
    // 꼭대기 금별: 별 판 둘을 엇갈려 어느 쪽에서도 보이게
    const sh = new THREE.Shape();
    for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k / 10) * Math.PI * 2, r = k % 2 ? 0.24 : 0.58; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const starG = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }).translate(0, 0, -0.05);
    const starM = new THREE.MeshBasicMaterial({ color: '#ffd54a', toneMapped: false });
    for (const ry of [0, Math.PI / 2]) mesh(starG.clone().rotateY(ry).translate(cx, top + 0.95, cz), starM, '트리별', false);
    // 선물 상자 (리본 십자)
    const GC = [['#b71c1c', '#f4e3a1'], ['#1b5e20', '#e8c34a'], ['#1e4f9a', '#f2f2f2'], ['#d4a017', '#b71c1c'], ['#f2f2f2', '#c62828'], ['#6a1b9a', '#f4e3a1'], ['#b71c1c', '#ffffff']];
    GC.forEach(([c, rb], k) => {
      const a = (k / GC.length) * Math.PI * 2 + 0.3, R = 1.75 + (k % 2) * 0.35, w = 0.45 + rnd() * 0.3, h = 0.35 + rnd() * 0.3, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, y = H(x, z);
      const M = new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z);
      parts.push(colored(box(w, h, w, 0, h / 2, 0), c).applyMatrix4(M));
      parts.push(colored(box(w + 0.02, h + 0.02, 0.09, 0, h / 2, 0), rb).applyMatrix4(M));
      parts.push(colored(box(0.09, h + 0.02, w + 0.02, 0, h / 2, 0), rb).applyMatrix4(M));
    });
    colliders.push({ pts: circle(cx, cz, 2.5, 16), minx: cx - 2.5, maxx: cx + 2.5, minz: cz - 2.5, maxz: cz + 2.5, top: gy + TH, name: '크리스마스 트리' });
    props.push({ x: cx, z: cz, r: 2.8, h: TH });
    update = (t) => { // 두 묶음 전구가 번갈아 밝아진다
      lamps[0].material.color.setScalar(0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.2)));
      lamps[1].material.color.setScalar(0.55 + 0.45 * (0.5 - 0.5 * Math.sin(t * 2.2)));
    };
  }
  // 3) 광장 가운데 화단 줄
  {
    const brickC = '#8e4a3c', soilC = '#5b4a3a', grate = '#4d5052', frameC = '#8d8f8c';
    const MH = meshHeight(terrain);
    const { wall: WH, rim: RT, soil: SH } = ROW;
    for (const [x, z, R] of ROW.rings) {
      const gy = Math.min(...circle(x, z, R, 12).map((p) => H(...p)), H(x, z));
      const ring = new THREE.LatheGeometry([[R - RT, -0.35], [R, -0.35], [R, WH], [R - RT, WH], [R - RT, SH]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
      parts.push(colored(ring, brickC).translate(x, gy, z));
      parts.push(colored(new THREE.CircleGeometry(R - RT, 24).rotateX(-Math.PI / 2), soilC).translate(x, gy + SH, z));
      colliders.push({ pts: circle(x, z, R, 16), minx: x - R, maxx: x + R, minz: z - R, maxz: z + R, top: gy + WH, name: '광장 화단' });
    }
    for (const P of ROW.strips) {
      // 긴 가운데 선과 폭 (네 모서리: 0-1 한쪽 긴 변, 3-2 다른 쪽)
      const a = [(P[0][0] + P[3][0]) / 2, (P[0][1] + P[3][1]) / 2], b = [(P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.hypot(P[0][0] - P[3][0], P[0][1] - P[3][1]), rot = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(L / 2)), sl = L / n;
      for (let k = 0; k < n; k++) { // 2m 토막마다 땅을 따라: 바닥에서 3cm 올라온 배수로 덮개 (쇠 틀 + 짙은 살판). 밟고 지나간다
        const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        const gy = Math.max(...[-sl / 2, 0, sl / 2].map((d) => MH(x + Math.sin(rot) * d, z + Math.cos(rot) * d))) + 0.01; // 그린 바닥(삼각형 면) 높이에 맞춰
        const M = new THREE.Matrix4().makeRotationY(rot).setPosition(x, gy, z);
        parts.push(colored(box(w, 0.08, sl + 0.02, 0, -0.01, 0), frameC).applyMatrix4(M));
        parts.push(colored(box(w - 0.14, 0.08, sl - 0.08, 0, 0.002, 0), grate).applyMatrix4(M));
      }
    }
  }
  // 3-1) 전농관 앞 광장 판석 속 잔디 (JN_LAWNS): 그린 바닥(광장 판 0.024m 위) 위 0.04m, 0.5m 칸마다 땅을 따라
  {
    const MH = meshHeight(terrain), P = [], UV = [], I = [];
    const rect = (x0, x1, z0, z1) => {
      const nx = Math.max(1, Math.ceil((x1 - x0) / 0.5)), nz = Math.max(1, Math.ceil((z1 - z0) / 0.5)), b = P.length / 3;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
        P.push(x, MH(x, z) + 0.04, z); UV.push(x / 3, z / 3);
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = b + j * (nx + 1) + i; I.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
    };
    const { half, ring, n, piece: [pl, pw] } = JN_LAWNS;
    for (const [cx, cz] of JN_LAWNS.centers) {
      rect(cx - half, cx + half, cz - half, cz + half);
      for (let k = 0; k < n; k++) {
        const a = (k + 0.5) * Math.PI * 2 / n, dx = Math.cos(a) * ring, dz = Math.sin(a) * ring;
        const [hx, hz] = Math.abs(dz) >= Math.abs(dx) ? [pl / 2, pw / 2] : [pw / 2, pl / 2]; // 위아래 줄은 동서로 길게, 옆 줄은 남북으로
        rect(cx + dx - hx, cx + dx + hx, cz + dz - hz, cz + dz + hz);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    const lm = lawnGrassMaterial(opts); // 광장 판('면')은 polygonOffset(-1, -1) 로 앞당겨 그려 비스듬히 보면 얇은 잔디를 덮는다 → 더 앞당김
    Object.assign(lm, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 });
    mesh(g, lm, '광장 잔디', false);
  }
  // 4) 인문학관 서쪽 정원 돌 테두리 원: 밝은 화강석 둘레, 안은 회색 바닥 (항공사진)
  {
    const { x, z, r: R, rim, h } = INMUN.ring;
    const gy = Math.min(...circle(x, z, R, 12).map((p) => H(...p)), H(x, z));
    const ring = new THREE.LatheGeometry([[R - rim, -0.35], [R, -0.35], [R, h], [R - rim, h], [R - rim, 0.12]].map(([rr, y]) => new THREE.Vector2(rr, y)), 40);
    parts.push(colored(ring, '#c9c4b8').translate(x, gy, z));
    parts.push(colored(new THREE.CircleGeometry(R - rim, 32).rotateX(-Math.PI / 2), '#8a8781').translate(x, gy + 0.12, z));
    colliders.push({ pts: circle(x, z, R, 16), minx: x - R, maxx: x + R, minz: z - R, maxz: z + R, top: gy + h, name: '인문학관 정원 돌 테두리' });
  }
  // 4-1) 인문학관 정문 앞마당 북서 둥근 화단: 흰 콘크리트 C 자 턱, 안은 짙은 흙과 낮은 관목 덩어리
  {
    const { x, z, r: R, rim, h, gap } = INMUN.planter;
    const gy = H(x, z);
    // LatheGeometry 각 phi: 0 = +z(남), 90도 = +x(동). gap 방향(동 0, 남 90) → phi = 90 - 방향
    const mid = ((90 - gap[0]) * Math.PI) / 180, gw = (gap[1] * Math.PI) / 180, p0 = mid + gw / 2, len = Math.PI * 2 - gw;
    const prof = [[R - rim, -0.3], [R, -0.3], [R, h], [R - rim, h], [R - rim, -0.3]].map(([rr, y]) => new THREE.Vector2(rr, y));
    parts.push(colored(new THREE.LatheGeometry(prof, 36, p0, len), '#e3e0d8').translate(x, gy, z));
    for (const ph of [p0, p0 + len]) { // 끝 마구리
      const cx = x + Math.sin(ph) * (R - rim / 2), cz = z + Math.cos(ph) * (R - rim / 2);
      parts.push(colored(box(rim, h + 0.3, 0.04, 0, 0, 0).rotateY(ph + Math.PI / 2).translate(cx, gy + (h - 0.3) / 2, cz), '#e3e0d8'));
    }
    parts.push(colored(new THREE.CircleGeometry(R - rim, 28).rotateX(-Math.PI / 2), '#4a4036').translate(x, gy + 0.3, z));
    const dome = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const [dx, dz, rr] of [[-0.45, -0.35, 0.75], [0.5, -0.5, 0.6], [-0.2, 0.55, 0.55]]) parts.push(colored(dome.clone().scale(rr, 0.7, rr).translate(x + dx, gy + 0.28, z + dz), '#3f5f33'));
    colliders.push({ pts: circle(x, z, R, 16), minx: x - R, maxx: x + R, minz: z - R, maxz: z + R, top: gy + h, name: '인문학관 정문 앞 둥근 화단' });
  }
  // 5) 시대인재관 동쪽 끝 초록 유리 벽 창고: 수치지형도 무벽건물 …7875 (world.js 가 지붕 판과 모서리 기둥을 그린다)인데,
  //    위키미디어 '서울시립대학교_시대인재관(구.언무관).jpg'(2026-05-28, 남서쪽 건널목에서)는 얇은 콘크리트 지붕 밑을 짙은 틀의 초록 유리 판이 막고 있다
  //    (주차 줄 끝 서쪽 면과 길 쪽 남쪽 면. 북쪽은 시대인재관 벽에 붙고, 동쪽 면은 같은 판으로 본다). 판은 지붕 끝보다 0.3m 안쪽, 틀은 1.6m 안쪽 간격
  {
    const SH = data.buildings.find((b) => b.canopy && pip(123.6, -196.2, b.pts));
    if (SH) {
      let P = SH.pts.map((q) => q.slice());
      const sa = P.reduce((s, q, i) => { const r = P[(i + 1) % P.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0);
      if (sa < 0) P = P.reverse(); // 반시계(x 동, z 남 기준 넓이 +)로 맞춰 안쪽 법선을 한 식으로
      const n = P.length, cx = P.reduce((s, q) => s + q[0], 0) / n, cz = P.reduce((s, q) => s + q[1], 0) / n;
      const roofUnder = (x, z) => H(x, z) + SH.h - 0.28, IN = 0.3, glassC = '#3e6e5e', postC = '#34383b';
      const walls = data.buildings.filter((b) => !b.canopy && b.campus && b.pts.length >= 3);
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
        let nx = -uz, nz = ux; if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; } // 안쪽
        const mx = (a[0] + b[0]) / 2 - nx * 0.6, mz = (a[1] + b[1]) / 2 - nz * 0.6;
        if (walls.some((w) => pip(mx, mz, w.pts))) continue; // 건물 벽에 붙은 변
        const x0 = a[0] + nx * IN + ux * IN, z0 = a[1] + nz * IN + uz * IN, len = L - IN * 2, k = Math.max(1, Math.ceil(len / 1.6)), rot = Math.atan2(ux, uz);
        for (let j = 0; j <= k; j++) {
          const x = x0 + ux * len * j / k, z = z0 + uz * len * j / k, g = H(x, z) - 0.05, t = roofUnder(x, z);
          parts.push(colored(box(0.07, t - g, 0.07, x, (g + t) / 2, z), postC));
          if (j === k) break;
          const xm = x0 + ux * len * (j + 0.5) / k, zm = z0 + uz * len * (j + 0.5) / k, gm = Math.min(H(x, z), H(x + ux * len / k, z + uz * len / k)) - 0.05, tm = roofUnder(xm, zm);
          parts.push(place(colored(box(0.04, tm - gm, len / k - 0.07, 0, 0, 0), glassC), xm, (gm + tm) / 2, zm, rot));
          parts.push(place(colored(box(0.06, 0.06, len / k, 0, 0, 0), postC), xm, gm + 0.08, zm, rot)); // 밑틀
        }
      }
      const C = P.map(([x, z]) => { const dx = cx - x, dz = cz - z, d = Math.hypot(dx, dz) || 1; return [x + dx / d * IN * 1.4, z + dz / d * IN * 1.4]; });
      const xs = C.map((q) => q[0]), zs = C.map((q) => q[1]);
      colliders.push({ pts: C, minx: Math.min(...xs), maxx: Math.max(...xs), minz: Math.min(...zs), maxz: Math.max(...zs), top: Math.max(...C.map((q) => H(...q))) + SH.h, name: '시대인재관 창고' });
    }
  }
  // 11) 자주터 선베드 (보수공사 '특히 자주터에 있는 눕는 의자'): 블로그 사진(2024-09, 2026-09, /workspace/uos-online-research/photos/benches-lounge)
  //   나무 살 눕는 의자 여럿이 나란히, 머리 쪽이 비스듬히 들리고 다리 쪽은 낮게 평평. 누워 보면 앞에 징검돌 줄과 넓은 잔디, 멀리 등나무 퍼걸러.
  //   그래서 자주터 가운데 잔디(world.js OPEN_LAWNS, x -73 ~ -37) 서쪽 가 나무 그늘(x -86 ~ -74)에 동쪽(퍼걸러 쪽)을 보고 놓는다. 자리는 사진 어림
  for (const z of SUNBEDS.z) {
    const x = SUNBEDS.x, y = H(x, z);
    parts.push(place(sunbedGeo(), x, y, z, SUNBEDS.rot));
    seats.push({ x, y, z, rot: SUNBEDS.rot, kind: 'lounger' });
    props.push({ x: x - Math.sin(SUNBEDS.rot) * 0.4, z: z - Math.cos(SUNBEDS.rot) * 0.4, r: 0.35, h: 0.5 });
  }
  for (let z = SUNBEDS.path[0]; z <= SUNBEDS.path[1]; z += 1.15) { // 선베드 앞 징검돌 (남북 줄, 돌은 동서로 길다)
    const x = SUNBEDS.x + 2.0, y = H(x, z);
    parts.push(colored(box(1.3, 0.08, 0.42, x, y + 0.02, z), '#d3cfc4'));
  }
  // 길가 표지판 (ROAD_SIGNS): 회색 기둥, 판 앞면은 그림, 뒷면은 같은 모양 회색
  const signMats = {}, signBack = {};
  for (const S of ROAD_SIGNS) {
    const [x, z] = S.at, y = H(x, z), [fx, fz] = S.face, rot = Math.atan2(fx, fz), top = Math.max(...S.plates.map(([, h, sz]) => h + sz / 2)) + 0.05;
    parts.push(colored(new THREE.CylinderGeometry(0.04, 0.04, top + 0.3, 8).translate(x, y - 0.3 + (top + 0.3) / 2, z), '#9da1a5'));
    props.push({ x, z, r: 0.12, h: top });
    for (const [kind, h, sz] of S.plates) {
      if (!signMats[kind]) {
        const t = new THREE.CanvasTexture(signCanvas(kind)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        signMats[kind] = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.55 });
        signBack[kind] = new THREE.MeshStandardMaterial({ color: '#8f9397', alphaMap: t, alphaTest: 0.5, roughness: 0.7 });
      }
      for (const [mat, d, r2] of [[signMats[kind], 0.06, rot], [signBack[kind], 0.05, rot + Math.PI]]) {
        const g = new THREE.PlaneGeometry(sz, sz); g.rotateY(r2); g.translate(x + fx * d, y + h, z + fz * d);
        mesh(g, mat, '길 표지판');
      }
    }
  }
  // 볼록 반사경 (ROAD_MIRRORS): 빨간 기둥이 거울 뒤로 올라가고, 빨간 테 안에 밝은 거울 면
  let mirrorMat = null;
  for (const M of ROAD_MIRRORS) {
    const [x, z] = M.at, y = H(x, z), [fx, fz] = M.face, rot = Math.atan2(fx, fz), cy = 2.5, r = 0.4;
    parts.push(colored(new THREE.CylinderGeometry(0.05, 0.05, cy + 0.3, 10).translate(x - fx * 0.08, y - 0.3 + (cy + 0.3) / 2, z - fz * 0.08), '#d8352a'));
    const rim = new THREE.CylinderGeometry(r, r, 0.08, 28); rim.rotateX(Math.PI / 2); rim.rotateY(rot); rim.translate(x, y + cy, z);
    parts.push(colored(rim, '#d8352a'));
    props.push({ x, z, r: 0.12, h: cy + r });
    mirrorMat ??= new THREE.MeshStandardMaterial({ color: '#dfe6ec', metalness: 0.05, roughness: 0.28, emissive: '#3a4046' }) // 하늘·길을 비추는 밝은 면 (환경맵 없음);
    const face = new THREE.SphereGeometry(r * 1.6, 24, 8, 0, Math.PI * 2, 0, Math.asin((r - 0.04) / (r * 1.6))); // 얕은 볼록 면
    face.rotateX(Math.PI / 2); face.translate(0, 0, 0.045 - r * 1.6 * Math.cos(Math.asin((r - 0.04) / (r * 1.6)))); face.rotateY(rot); face.translate(x, y + cy, z);
    mesh(face, mirrorMat, '길 반사경');
  }
  // 동문탑 갈림목 섬 화단 가 자연석 줄과 관목 (ISLAND_CURB): 보도 안쪽 가를 따라 0.75m 남짓마다 돌, 그 뒤로 관목
  {
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const line = offsetLine(ISLAND_CURB, ISLAND_WALK + 0.35), back = offsetLine(ISLAND_CURB, ISLAND_WALK + 1.0);
    const walk = (P, step, f) => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); for (let k = i === 1 ? 0 : 1; k <= n; k++) f(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); } };
    walk(line, 0.75, (x, z) => {
      if (Math.hypot(x - ISLAND_FINGER.at[0], z - ISLAND_FINGER.at[1]) < 1.9) return; // 모퉁이 화분대 자리
      const sz = 0.45 + rnd() * 0.3, v = 0.16 + rnd() * 0.08, g = rockGeo(Math.floor(rnd() * 97)); // v: 선형 밝기 (사진의 중간 회색 돌)
      g.scale(sz * (1 + rnd() * 0.4), sz * 0.85, sz); g.rotateY(rnd() * 6.28); g.translate(x, H(x, z) + sz * 0.22, z);
      parts.push(colored(g, '#' + new THREE.Color(v, v * 0.98, v * 0.93).getHexString()));
      props.push({ x, z, r: sz * 0.45, h: sz * 0.6 });
    });
    walk(back, 1.1, (x, z) => {
      if (rnd() < 0.25) return;
      const r = 0.28 + rnd() * 0.18, g = new THREE.IcosahedronGeometry(r, 1); g.scale(1.2, 0.85, 1.1);
      const ox = (rnd() - 0.5) * 0.5, oz = (rnd() - 0.5) * 0.5; g.translate(x + ox, H(x + ox, z + oz) + r * 0.6, z + oz);
      parts.push(colored(g, rnd() < 0.8 ? '#2f4a22' : '#6a4a2a')); // 회양목, 단풍 든 철쭉
    });
  }
  // 섬 남서 모퉁이 화분대 (ISLAND_PLANTER): 토막마다 낮은 벽, 안에 관목. 손가락 이정표 (ISLAND_FINGER)
  {
    const P = ISLAND_PLANTER, wh = 0.5;
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, y0 = Math.min(H(a[0], a[1]), H(b[0], b[1]));
      const g = new THREE.BoxGeometry(0.22, wh + 0.2, len + 0.22); g.rotateY(Math.atan2(b[0] - a[0], b[1] - a[1])); g.translate(mx, y0 - 0.2 + (wh + 0.2) / 2, mz);
      parts.push(colored(g, '#c7b48e'));
      props.push({ x: mx, z: mz, r: Math.max(0.2, len / 2), h: wh });
    }
    for (const [x, z, r] of [[-181.0, -134.4, 0.4], [-180.5, -135.6, 0.45], [-181.2, -136.4, 0.35], [-180.2, -134.55, 0.35], [-181.3, -135.4, 0.3]]) {
      const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1.2, 0.8, 1.1); g.translate(x, H(x, z) + 0.35, z); parts.push(colored(g, '#3a5326'));
    }
    const F = ISLAND_FINGER, [fx, fz] = F.at, fy = H(fx, fz);
    parts.push(colored(new THREE.BoxGeometry(0.11, 3.2, 0.11).translate(fx, fy + 1.6, fz), '#b9b3a4'));
    parts.push(colored(new THREE.BoxGeometry(0.15, 0.06, 0.15).translate(fx, fy + 3.23, fz), '#8f8a7e'));
    for (const [deg, hy] of F.dirs) {
      const r = deg * Math.PI / 180, dx = Math.sin(r), dz = -Math.cos(r), g = new THREE.BoxGeometry(0.03, 0.2, 0.95);
      g.rotateY(Math.atan2(dx, dz)); g.translate(fx + dx * 0.52, fy + hy, fz + dz * 0.52); parts.push(colored(g, '#8c8c86'));
    }
    props.push({ x: fx, z: fz, r: 0.1, h: 3.2 });
  }
  // 시선유도봉 (ROAD_POSTS): 빨간 말뚝에 흰 반사 띠 둘
  for (const R of ROAD_POSTS) for (let k = 0; k < R.n; k++) {
    const t = k / (R.n - 1), x = R.a[0] + (R.b[0] - R.a[0]) * t, z = R.a[1] + (R.b[1] - R.a[1]) * t, y = H(x, z);
    parts.push(colored(new THREE.CylinderGeometry(0.04, 0.045, 0.8, 8).translate(x, y + 0.4, z), '#d8352a'));
    for (const by of [0.58, 0.68]) parts.push(colored(new THREE.CylinderGeometry(0.043, 0.043, 0.05, 8).translate(x, y + by, z), '#eef0f0'));
    props.push({ x, z, r: 0.06, h: 0.8 });
  }
  if (parts.length) mesh(mergeGeometries(parts), solid, '쉼터시설'); // 선베드까지 넣은 뒤에 합친다
  return { group, props, colliders, update, seats };
}
