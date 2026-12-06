// 법학관 구름다리 밑 깎인 길 (지형 메시 전에, 차도 고르기 뒤 · 다리 고르기 전에).
// 근거:
//   캠퍼스맵 20번 사진 1, 위키미디어 '서울시립대학교 법학관.jpg'(2011): 북쪽 비탈 위에서 곧게 법학관 필로티로 들어가는 넓은 다리(밝은 판석, 흰 난간),
//     다리 서쪽 잔디 비탈에 아래 길로 내려가는 벽돌 계단. 사진 2: 길에서 올려다본 법학관 동(필로티 기둥이 다리 아래로 내려간다)
//   V-World 항공사진: 다리 판 x -204 ~ -198.5 가 북쪽 비탈 위(z 44 쯤)에서 법학관 북쪽 면(z 68.8)까지, 판 동쪽에 다리 그림자, 그 밑을 동서 길(z 52 ~ 58)
//   수치지형도 35m 등고선: 서쪽(x < -229)은 길 북쪽 가 z 53, 동쪽(x > -183)은 z 52 ~ 59 인데 다리 둘레 x -225 ~ -183 에서만 z 42 까지 북쪽으로 파고든다
//     (= 다리 밑만 낮다). 길 북쪽 석축 …0768 (높이 1.5m, x -314 ~ -224): 서쪽 길은 북쪽 땅보다 1.5m 낮다
// 지형 자료(5m 등고선)는 깎인 길을 모르고 길을 북쪽 땅 높이(20.4)로 두어 다리가 길과 같은 높이 보도였다.
// 길 높이는 다리 밑 16.6 (법학관 1층 16.46 과 같은 층, 다리 판 밑 3m 남짓), 서쪽 x -243 에서 북쪽 땅보다 1.4m 낮은 19.0, 양쪽 끝에서 원래 높이로.
// 깊이는 사진과 등고선으로 어림한 값 (사진의 계단 단 수, 차가 지날 틈).
// 다리 머리(z 44)에서 길까지 비탈은 수치지형도 인도 면(x -212 ~ -189, z 44 ~ 53)이라 판석이 비탈을 따라 내려간다.
// 격자점마다 목표 높이보다 높을 때만 낮춘다 (min).
const PROF = [[-268, 20.4], [-243, 19.0], [-213, 16.6], [-196, 16.6], [-162, 20.1]]; // 동서 길 x → 높이
const ROAD = [50.5, 61.0];            // 길 + 양옆 인도 z
const BANK = { x: [-235, -183], top: 44.0, foot: 51.5, rise: 4.4 }; // 길 북쪽 잔디 비탈 (다리가 시작하는 z 44 가 위 끝)
const FORE = { x: [-207.8, -186.0], z: [61.0, 68.6] };             // 법학관 북쪽 앞마당 (길 높이)
const AISLE = { x: [-190.0, -185.3], z: [61.0, 88.0] };            // 갈림목에서 남쪽 주차 통로: 길 높이에서 원래 높이로 오른다

function prof(x) {
  if (x <= PROF[0][0] || x >= PROF[PROF.length - 1][0]) return Infinity;
  for (let i = 1; i < PROF.length; i++) if (x <= PROF[i][0]) {
    const [x0, y0] = PROF[i - 1], [x1, y1] = PROF[i];
    return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return Infinity;
}

export function cutRoads(terrain) {
  const { nx: NX, nz: NZ, step, x0, z0, h } = terrain;
  const aisleTop = terrain.heightAt((AISLE.x[0] + AISLE.x[1]) / 2, AISLE.z[1]);
  const writes = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    if (x < -275 || x > -155 || z < 35 || z > 95) continue;
    const r = prof(x);
    let t = Infinity;
    if (z >= ROAD[0] && z <= ROAD[1]) t = r;
    if (x >= BANK.x[0] && x <= BANK.x[1] && z >= BANK.top && z < ROAD[0]) {
      const k = Math.min(1, Math.max(0, (BANK.foot - z) / (BANK.foot - BANK.top)));
      t = Math.min(t, r + BANK.rise * k);
    }
    if (x >= FORE.x[0] && x <= FORE.x[1] && z > FORE.z[0] && z <= FORE.z[1]) t = Math.min(t, r);
    if (x >= AISLE.x[0] && x <= AISLE.x[1] && z > AISLE.z[0] && z <= AISLE.z[1]) {
      const y0 = prof((AISLE.x[0] + AISLE.x[1]) / 2);
      t = Math.min(t, y0 + (aisleTop - y0) * (z - AISLE.z[0]) / (AISLE.z[1] - AISLE.z[0]));
    }
    if (t < h[j * NX + i]) writes.push([j * NX + i, t]);
  }
  for (const [k, y] of writes) h[k] = y;
  return writes.length;
}
