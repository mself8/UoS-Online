// 학교 식당에서 학식 먹기 (사용자 2026-12-09 "그 학식 먹는걸 다른 19 뿅맥 처럼 명석이랑 플레이가 보이는 화면? 으로 할까? 학관 식당 사진 참고해도 되고",
//   2026-12-10 "웅 다 넣어줘 자연과학관 식당도 잇어" → 학교 식당 네 곳 모두).
// 식당 화면(facility.js runCafeteria)에서 배식구에서 받고 '자리에 앉기'를 누르면 그 식당의 작은 실내 세트(cine.js setPiece)에서
//   명석이와 마주 앉아 먹는다. 입학식에서 명석이를 만나기 전이면 혼자 먹는다. 돈·시간·퀘스트 사건은 그대로 game.js eatMeal 이 한다.
// 흐름: 식당 넓게 → 명석이 한마디 → 위에서 본 내 식판(메뉴 이름) → 둘이 먹는 옆모습, 산 것과 때(계란·라면·아침·점심·저녁)에 맞춘 한마디 → 빈 식판 → 어두워짐.
//   끼니마다 보는 장면이라 Esc·'건너뛰기' 단추로 언제든 끝낸다.
// 세트는 식당마다 다르다 (아래 ROOMS: 학생회관 1층 학생식당, 2층 양식당 아느칸, 100주년 기념관 이룸라운지, 자연과학관 식당).
//   카메라 자리는 모두 같고 (우리 테이블이 원점, 넓은 장면은 -x·-z 쪽 벽을 본다) 바닥·벽·천장·가구·식판·사람이 다르다.
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { randomLook } from './figure.js';
import { CAST } from './story_freshman.js';
import { Boxes, canvasTex, sit, SIT_DROP } from './set_hall.js';
import { isMeal } from './dining.js';
import { ss } from './cine.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = (o) => new THREE.MeshLambertMaterial(o);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const won = (n) => `${n.toLocaleString('ko-KR')}원`;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647; // 그림마다 늘 같은 무늬

// 세트 좌표: 우리 테이블 가운데가 원점, 나는 +z 쪽에 앉아 -z 쪽을 본다
const TOP = 0.72, XW = 8, H = 3; // 테이블 윗면, 옆 벽 x ±8, 천장
const SEAT = { me: [-0.28, 0.62, Math.PI], harin: [-0.28, -0.62, 0] }; // [x, z, 바라보는 방향]
const grid = (xs, zs) => zs.flatMap((z) => xs.map((x) => [x, z]));

// 명석이 한마디: 산 것과 때에 맞춰 (낱개 간식 · 탄산 · 라면 · 아침 · 점심 · 저녁). 조식은 학생식당 천원의 아침밥 B코너 ₩1,000, 이룸라운지 김밥
const kind = (c, h) => (!isMeal(c) ? (/음료/.test(c.menu[0]) ? 'drink' : 'snack') : /라면/.test(c.menu[0]) ? 'ramen' : h < 11 ? 'am' : h < 15 ? 'noon' : 'pm');
const HELLO = {
  snack: ['계란 하나로 버틸 수 있겠어? ㅋㅋ', '간단하게 먹는 것도 좋지.'],
  drink: ['탄산 하나로 버틸 수 있겠어? ㅋㅋ', '목마를 땐 탄산이지.'],
  ramen: ['출출할 때는 학식 라면만 한 게 없지.', '학식 라면은 국물이 진짜 좋다.'],
  am: ['아침부터 학식이라니, 우리 좀 부지런한데?', '천 원에 아침을 이렇게 먹다니, 천원의 아침밥 최고다.'],
  noon: ['점심이라 줄 길었는데 금방 나왔다.', '오후 수업 전에 든든하게 먹어 두자.'],
  pm: ['저녁까지 학교에 있으니까 진짜 대학생 같다.', '오늘 하루 길었다… 저녁은 든든하게!'],
};
const BYE = { snack: '그래도 좀 낫다. 이따 제대로 먹자!', drink: '시원하다! 이따 제대로 먹자.', ramen: '국물까지 다 마셨다. 이제 좀 살겠다.', am: '든든하다! 오늘 하루 버틸 수 있겠다.', noon: '배부르다… 오후 수업 졸리겠다 ㅋㅋ', pm: '잘 먹었다. 이제 좀 쉬자!' };

// ------------------------------------------------------------ 그림
function floorTex(base, dots, n, rx, ry) { // 돌·테라조 바닥: 작은 점무늬. dots = [[누적 확률, 색], ...]
  const t = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    const r = rnd(3);
    for (let i = 0; i < n; i++) {
      const v = r();
      x.fillStyle = dots.find(([p]) => v < p)[1];
      x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}
function tileFloor(a, b, line, rx, ry) { // 타일: 두 색 바둑판 (같은 색이면 한 색), 타일마다 조금 다른 밝기, 줄눈. 그림 하나에 타일 2×2
  const t = canvasTex(256, 256, (x) => {
    const r = rnd(9);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      x.fillStyle = (i + j) % 2 ? b : a; x.fillRect(i * 128, j * 128, 128, 128);
      x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${(0.02 + r() * 0.04).toFixed(3)})`; x.fillRect(i * 128, j * 128, 128, 128);
    }
    x.fillStyle = line;
    for (const k of [0, 128]) { x.fillRect(k, 0, 2, 256); x.fillRect(0, k, 256, 2); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}
function windowTex(h, o = {}) { // 창밖: 때에 따라 낮 하늘·노을, 흐린 나무. o: w·hh 크기, n 나무 수, top 나무 높이, rs 나무 크기, forest 숲이 창을 거의 채움, ivy 창가 담쟁이, tint 유리 빛
  return canvasTex(o.w || 512, o.hh || 192, (x, w, hh) => {
    const dusk = h >= 17, gr = x.createLinearGradient(0, 0, 0, hh);
    if (dusk) { gr.addColorStop(0, '#56689a'); gr.addColorStop(0.65, '#e3a273'); gr.addColorStop(1, '#f3d0a2'); }
    else { gr.addColorStop(0, '#a6d0ee'); gr.addColorStop(1, '#eef6fb'); }
    x.fillStyle = gr; x.fillRect(0, 0, w, hh);
    const blob = (cx, cy, r, col) => {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    };
    if (o.forest) { // 바로 앞까지 우거진 숲: 줄기 몇 개, 짙은 잎에서 밝은 잎으로
      const r = rnd(21);
      for (let i = 0; i < 9; i++) { x.fillStyle = dusk ? 'rgba(42,40,38,.8)' : 'rgba(96,84,70,.7)'; x.fillRect(r() * w, hh * 0.3, 3 + r() * 5, hh); }
      for (let i = 0; i < 190; i++) {
        const k = i / 190, cy = hh * (0.06 + 0.98 * Math.sqrt(r()));
        blob(r() * w, cy, 16 + r() * 34, dusk ? `rgba(${(36 + k * 34) | 0},${(48 + k * 34) | 0},${(40 + k * 22) | 0},.85)` : `rgba(${(48 + k * 96) | 0},${(96 + k * 84) | 0},${(38 + k * 40) | 0},.8)`);
      }
    } else {
      for (let i = 0; i < (o.n || 16); i++) blob((i * 83) % w, hh * (o.top ?? 0.8) + ((i * 37) % 26), (28 + (i % 4) * 10) * (o.rs || 1), dusk ? 'rgba(58,66,58,.85)' : 'rgba(108,158,92,.85)');
    }
    if (o.ivy) { // 담쟁이 덮인 벽돌 건물: 창 양옆과 위에 잎
      const r = rnd(5);
      for (let i = 0; i < 220; i++) {
        const side = r(), e = r() * 30, cx = side < 0.4 ? e : side < 0.8 ? w - e : r() * w, cy = side < 0.8 ? r() * hh : e * 0.8;
        x.fillStyle = dusk ? 'rgba(38,50,36,.92)' : `rgba(${(40 + r() * 52) | 0},${(88 + r() * 62) | 0},${(34 + r() * 30) | 0},.94)`;
        x.beginPath(); x.ellipse(cx, cy, 5 + r() * 6, 4 + r() * 4, r() * 3, 0, 7); x.fill();
      }
    }
    if (o.tint) { x.fillStyle = o.tint; x.fillRect(0, 0, w, hh); }
  });
}
function signTex(text, bg, fg, w = 512, h = 96) { // 간판·표지 (글이 길면 글자를 줄여 너비에 맞춘다). bg 가 없으면 글씨만 (바탕 투명)
  return canvasTex(w, h, (x) => {
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    const font = (px) => { x.font = `700 ${px}px ${FONT}`; return px; };
    const px = font(Math.round(h * 0.52)), tw = x.measureText(text).width;
    if (tw > w * 0.9) font(Math.floor((px * w * 0.9) / tw));
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h * 0.54);
  });
}

// ------------------------------------------------------------ 식판·접시
// 메뉴 이름 → 음식 색 (앞에서부터 처음 맞는 것)
const TONE = [
  [/떡볶이|김치|깍두기|겉절이|무생채|육개장|닭개장|부대|짬뽕|쫄면|제육|매콤|고추장|해장|라면|떡강정|지코바/, '#c9472d'],
  [/까스|가스|튀김|전병|부추전|크로플|해시브라운|핫도그|탕수육/, '#d39a48'],
  [/된장|비지|갈비|불고기|장조림|조림|찜|스테이크|보쌈|함박|너비아니|오돌뼈|소시지|미트볼|볶음밥|만두|하이라이스/, '#8f5c34'],
  [/단무지|계란|메추리|콘|치즈|모찌|감자|호박/, '#e7c35a'],
  [/나물|무침|샐러드|상추|치커리|부추|쑥갓|미나리|브로콜리|청경채|오이|줄기|고사리|톳|양상추|야채|채소/, '#6f9a3e'],
];
const tone = (n) => (TONE.find(([re]) => re.test(n)) || [0, '#c7a77a'])[1];
const SOUP = /국|탕(?!수|평)|찌개|전골|개장|순두부|시리얼|라멘|국수|우동|샤브/; // 탕수육·탕평채는 국이 아니다
const broth = (n) => (/된장|비지/.test(n) ? '#9a7040' : /김치|육개장|닭개장|부대|짬뽕|해장|매콤|찌개/.test(n) ? '#c9512f' : /시리얼|우유/.test(n) ? '#f3eee2' : '#e4d6b4');
const hemi = (r, sx, sy, sz) => new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(sx, sy, sz);
const bowl = (B, x, z, r, h, col, y0) => { // 그릇: 열린 원통과 바닥 (식판 재질이 양면이라 안쪽도 보인다)
  B.add(new THREE.CylinderGeometry(r, r * 0.72, h, 18, 1, true).translate(x, y0 + h / 2, z), col);
  B.add(new THREE.CircleGeometry(r * 0.72, 18).rotateX(-Math.PI / 2).translate(x, y0 + 0.001, z), col);
};

// 내 식판·명석이 식판 (앞이 +z). style: white 학생식당·자연과학관 흰 칸 식판, plate 아느칸 양식 접시, bowls 이룸라운지 그릇 쟁반
// food = 먹을수록 줄어드는 것 { m, kind: 'pile' 쌓인 것 | 'soup' 국물 면 | 'bit' 하나씩 없어지는 것(김밥), y, dep }
function mealTray(c, mats, style) {
  const grp = new THREE.Group(), B = Boxes(), food = [];
  const mat = (col) => mats.get(col) || mats.set(col, lam({ color: col })).get(col);
  const put = (geo, col, x, y, z, kind = 'pile', dep = 0) => { const m = new THREE.Mesh(geo, mat(col)); m.position.set(x, y, z); grp.add(m); food.push({ m, kind, y, dep }); };
  const items = c.menu.filter((m) => !/;|국산|원산지/.test(m)), name = items[0] || '', drink = !isMeal(c) && /음료/.test(name);
  const T = 0.018; // 식판 윗면
  if (drink) { // 탄산음료 (아느칸): 종이컵, 빨대
    bowl(B, 0, 0, 0.036, 0.11, '#f4f3ef', 0);
    put(new THREE.CylinderGeometry(0.0345, 0.0345, 0.003, 16), '#3b2117', 0, 0.095, 0, 'soup', 0.075);
    B.add(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6).rotateZ(0.2).translate(0.01, 0.12, 0), '#e2483d');
  } else if (!isMeal(c)) { // 낱개 (삶은계란): 작은 접시
    B.add(new THREE.CylinderGeometry(0.08, 0.065, 0.014, 18).translate(0, 0.007, 0), '#f6f6f2');
    for (const x of [-0.032, 0.032]) put(new THREE.SphereGeometry(0.024, 12, 8).scale(1, 0.85, 1.3), /계란/.test(name) ? '#f2ede2' : tone(name), x, 0.034, 0);
  } else if (/라면|우동|국수|면/.test(name) && c.p < 4500) { // 라면 코너: 검은 쟁반, 스테인리스 그릇, 단무지 (facility.js 배식구와 같은 기준)
    B.box(0.42, T, 0.31, 0, T / 2, 0, '#202124');
    B.add(new THREE.CylinderGeometry(0.1, 0.07, 0.075, 20, 1, true).translate(-0.06, T + 0.0375, 0), '#c5cad0');
    B.add(new THREE.CircleGeometry(0.07, 20).rotateX(-Math.PI / 2).translate(-0.06, T + 0.001, 0), '#c5cad0');
    put(new THREE.CylinderGeometry(0.092, 0.092, 0.003, 20), broth(name + '매콤'), -0.06, T + 0.065, 0, 'soup', 0.045);
    put(hemi(0.068, 1, 0.3, 1), '#e9cc7a', -0.06, T + 0.066, 0);
    B.add(new THREE.CylinderGeometry(0.055, 0.045, 0.012, 16).translate(0.13, T + 0.006, -0.03), '#f6f6f2');
    for (let i = 0; i < 3; i++) put(new THREE.BoxGeometry(0.034, 0.006, 0.05), '#f0cf4a', 0.112 + i * 0.017, T + 0.016 + i * 0.002, -0.03);
  } else if (style === 'plate') { // 아느칸 양식: 나무색 쟁반에 큰 흰 접시 (주메뉴, 밥, 양배추 샐러드), 수프 컵, 피클
    B.box(0.42, T, 0.31, 0, T / 2, 0, '#c9b08b');
    B.add(new THREE.CylinderGeometry(0.128, 0.11, 0.012, 30).translate(-0.045, T + 0.006, 0), '#f8f8f5');
    const y = T + 0.012, px = -0.045;
    if (/샐러드/.test(name)) { // 샐러드 한 접시: 잎 위에 고명
      put(hemi(0.09, 1, 0.45, 0.95), '#78a845', px, y, 0);
      for (let i = 0; i < 5; i++) put(new THREE.BoxGeometry(0.024, 0.012, 0.016), /치킨|텐더/.test(name) ? '#c98a3c' : '#efd9a0', px - 0.04 + i * 0.02, y + 0.034, i % 2 ? 0.02 : -0.015);
    } else if (/스파게티|파스타|우동/.test(name)) { // 면 (크림·토마토 파스타, 볶음우동)
      put(hemi(0.078, 1, 0.42, 1), /크림|까르보/.test(name) ? '#efe2bf' : /우동/.test(name) ? '#c99a5d' : '#c8502f', px, y, 0.005);
      for (let i = 0; i < 3; i++) put(new THREE.SphereGeometry(0.012, 8, 6), /게살/.test(name) ? '#e0624a' : '#6f9a3e', px - 0.03 + i * 0.03, y + 0.03, 0.01 * (i - 1));
    } else if (/치즈볼|치킨$|마요/.test(name)) { // 한입 튀김 여럿 (치즈볼, 고추마요치킨)
      for (let i = 0; i < 7; i++) { const a = i * 0.9, k = i % 3 ? 1 : 0.3; put(new THREE.SphereGeometry(0.019, 10, 8), /치즈볼/.test(name) ? '#dcab52' : '#b9692f', px + Math.cos(a) * 0.05 * k, y + 0.017, Math.sin(a) * 0.045 * k); }
      if (/마요/.test(name)) put(new THREE.BoxGeometry(0.1, 0.004, 0.006), '#f5f1e3', px, y + 0.036, 0);
    } else { // 돈가스·스테이크: 썬 조각 넷 위에 소스, 뒤에 밥과 양배추 샐러드
      const steak = /스테이크|함박|삼겹/.test(name);
      for (let i = 0; i < 4; i++) {
        put(new THREE.BoxGeometry(0.03, steak ? 0.026 : 0.02, 0.085), steak ? '#6e4024' : '#c98a3c', px - 0.05 + i * 0.033, y + 0.012, 0.03);
        put(new THREE.BoxGeometry(0.026, 0.004, 0.06), /치즈|고구마/.test(name) ? '#f0c64a' : '#4f2a14', px - 0.05 + i * 0.033, y + 0.027, 0.03);
      }
      if (/소시지/.test(name)) for (const dz of [-0.012, 0.012]) put(new THREE.CylinderGeometry(0.011, 0.011, 0.08, 10).rotateX(Math.PI / 2), '#b5532f', px + 0.085, y + 0.012, 0.03 + dz);
      put(hemi(0.034, 1.1, 0.75, 1), '#f7f5ef', px + 0.035, y, -0.06); // 밥
      put(hemi(0.04, 1.2, 0.55, 1), '#d4e5a2', px - 0.045, y, -0.065); // 양배추
      put(hemi(0.014, 1, 0.5, 1), '#f09a4f', px - 0.045, y + 0.02, -0.065); // 드레싱
    }
    bowl(B, 0.15, 0.075, 0.04, 0.04, '#f8f8f5', T); // 수프 컵
    put(new THREE.CylinderGeometry(0.037, 0.037, 0.003, 16), '#e6d4a4', 0.15, T + 0.034, 0.075, 'soup', 0.022);
    B.add(new THREE.CylinderGeometry(0.036, 0.03, 0.01, 16).translate(0.15, T + 0.005, -0.075), '#f8f8f5'); // 피클 그릇
    for (let i = 0; i < 3; i++) put(new THREE.BoxGeometry(0.02, 0.008, 0.03), '#c9cf6a', 0.137 + i * 0.013, T + 0.014 + i * 0.002, -0.075);
  } else if (style === 'bowls' && /김밥/.test(name)) { // 이룸라운지 아침 김밥: 긴 흰 접시에 썬 김밥 여덟, 단무지
    B.box(0.32, 0.012, 0.14, 0, 0.006, 0, '#f6f5f1');
    const S = Boxes(); // 김밥 한 조각: 김, 밥, 속 (계란·햄·시금치)
    S.add(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 16), '#20241f');
    S.add(new THREE.CylinderGeometry(0.0185, 0.0185, 0.0186, 14), '#f3efe4');
    for (const [dx, dz, col] of [[-0.006, -0.004, '#e8b13a'], [0.006, -0.003, '#d0533f'], [0, 0.007, '#5c8f3c']]) S.box(0.007, 0.0192, 0.007, dx, 0, dz, col);
    const sg = S.geo(), sm = mats.get('vc') || mats.set('vc', lam({ vertexColors: true })).get('vc');
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(sg, sm);
      m.position.set(-0.12 + (i % 4) * 0.05, 0.021, i < 4 ? 0.032 : -0.032); grp.add(m);
      food.push({ m, kind: 'bit', y: 0.021, dep: (i + 0.5) / 8 });
    }
    for (let i = 0; i < 2; i++) put(new THREE.BoxGeometry(0.03, 0.008, 0.04), '#f0cf4a', 0.1 + i * 0.034, 0.016, 0);
  } else if (style === 'bowls') { // 이룸라운지 일반식: 짙은 쟁반에 흰 그릇 넷 (밥, 국, 주메뉴 접시, 반찬)
    B.box(0.42, T, 0.31, 0, T / 2, 0, '#3e3a35');
    const rice = items.find((m) => /밥$/.test(m) && !/볶음|덮|비빔/.test(m)), soup = items.find((m) => SOUP.test(m) && m !== rice);
    const rest = items.filter((m) => m !== rice && m !== soup), front = rice || rest.shift() || name; // 밥이 따로 없으면 (볶음밥 같은) 주메뉴를 밥그릇에
    bowl(B, -0.1, 0.07, 0.054, 0.045, '#f6f5f1', T);
    put(hemi(0.05, 1, 0.55, 1), rice ? (/잡곡|흑미|현미|보리/.test(rice) ? '#b9a39b' : '#f7f5ef') : tone(front), -0.1, T + 0.04, 0.07);
    bowl(B, 0.1, 0.07, 0.058, 0.05, '#f6f5f1', T);
    put(new THREE.CylinderGeometry(0.054, 0.054, 0.003, 18), soup ? broth(soup) : '#e4d6b4', 0.1, T + 0.042, 0.07, 'soup', 0.028);
    B.add(new THREE.CylinderGeometry(0.085, 0.07, 0.012, 24).translate(-0.085, T + 0.006, -0.075), '#f6f5f1');
    if (rest[0]) put(hemi(0.05, 1.3, 0.5, 1), tone(rest[0]), -0.085, T + 0.012, -0.075);
    bowl(B, 0.115, -0.08, 0.045, 0.03, '#f6f5f1', T);
    if (rest[1]) put(hemi(0.038, 1, 0.5, 1), tone(rest[1]), 0.115, T + 0.02, -0.08);
  } else { // 칸 식판 (흰 플라스틱): 앞줄 밥·국, 뒷줄 반찬 셋
    const [TR, WELL, BOWL] = ['#f5f5f1', '#e4e4de', '#f8f8f5'];
    B.box(0.42, T, 0.31, 0, T / 2, 0, TR);
    for (const [w, d, x, z] of [[0.17, 0.125, -0.1, 0.072], [0.14, 0.1, -0.125, -0.082], [0.11, 0.1, 0.012, -0.082], [0.1, 0.1, 0.138, -0.082]]) B.box(w, 0.002, d, x, T + 0.001, z, WELL);
    put(hemi(0.058, 1.25, 0.62, 0.9), '#f7f5ef', -0.1, T + 0.002, 0.072); // 밥
    const soup = items.find((m) => SOUP.test(m));
    B.add(new THREE.CylinderGeometry(0.058, 0.042, 0.05, 18, 1, true).translate(0.1, T + 0.025, 0.07), BOWL); // 국그릇
    B.add(new THREE.CircleGeometry(0.042, 18).rotateX(-Math.PI / 2).translate(0.1, T + 0.001, 0.07), BOWL);
    put(new THREE.CylinderGeometry(0.054, 0.054, 0.003, 18), soup ? broth(soup) : '#e4d6b4', 0.1, T + 0.042, 0.07, 'soup', 0.028);
    const sides = items.filter((m) => m !== soup).slice(0, 3);
    [[-0.125, 1.3], [0.012, 1], [0.138, 0.95]].forEach(([x, k], i) => sides[i] && put(hemi(0.04, k * 1.15, 0.5, 0.95), tone(sides[i]), x, T + 0.002, -0.082));
  }
  if (style === 'plate') { if (isMeal(c)) B.box(0.008, 0.004, 0.21, 0.238, 0.003, 0.02, '#c9ced4'); } // 나이프 (포크는 손에)
  else if (!drink) for (const x of [0.236, 0.249]) B.box(0.006, 0.006, 0.21, x, 0.003, 0.02, '#c9ced4'); // 젓가락 (숟가락은 손에)
  grp.add(B.mesh(lam({ vertexColors: true, side: THREE.DoubleSide }))); // 그릇 안쪽 면도 보이게
  return { group: grp, food };
}
function setFood(list, f) {
  for (const o of list) {
    if (o.kind === 'bit') o.m.visible = f > o.dep;
    else if (o.kind === 'soup') { o.m.position.y = o.y - o.dep * (1 - f); const k = 0.8 + 0.2 * f; o.m.scale.set(k, 1, k); }
    else { const k = 0.45 + 0.55 * f; o.m.scale.set(k, Math.max(0.04, f), k); }
  }
}
function dinerTray(B, x, z, r, style) { // 다른 학생 앞 식판 (움직이지 않음)
  const y = TOP + 0.008, C = ['#c9472d', '#6f9a3e', '#8f5c34', '#e7c35a', '#f7f5ef'], col = () => C[Math.floor(r() * C.length)];
  if (style === 'plate') { // 양식 접시: 주메뉴와 양배추
    B.box(0.4, 0.016, 0.3, x, y, z, '#c9b08b');
    B.add(new THREE.CylinderGeometry(0.12, 0.105, 0.012, 20).translate(x - 0.04, y + 0.014, z), '#f6f6f2');
    B.box(0.12, 0.02, 0.08, x - 0.05, y + 0.03, z + 0.025, ['#c98a3c', '#6e4024', '#efe2bf', '#c8502f'][Math.floor(r() * 4)]);
    B.box(0.06, 0.022, 0.045, x - 0.03, y + 0.03, z - 0.06, '#d4e5a2');
    return;
  }
  B.box(0.4, 0.016, 0.3, x, y, z, style === 'bowls' ? '#3e3a35' : '#f3f3ef');
  if (style === 'bowls') {
    for (const [dx, dz, rad] of [[-0.1, 0.07, 0.05], [0.1, 0.07, 0.055], [-0.085, -0.075, 0.07], [0.115, -0.08, 0.042]]) {
      B.add(new THREE.CylinderGeometry(rad, rad * 0.75, 0.035, 14).translate(x + dx, y + 0.025, z + dz), '#f6f5f1');
      B.add(new THREE.CylinderGeometry(rad * 0.85, rad * 0.85, 0.004, 14).translate(x + dx, y + 0.042, z + dz), col());
    }
  } else for (const [dx, dz] of [[-0.1, 0.07], [0.1, 0.07], [-0.11, -0.08], [0.02, -0.08], [0.13, -0.08]]) B.box(0.08, 0.02, 0.07, x + dx, TOP + 0.026, z + dz, col());
}

// ------------------------------------------------------------ 가구·숟가락
function table(B, x, z, w, top, leg) { // 상판 w × 0.75, 네 다리
  B.box(w, 0.03, 0.75, x, TOP - 0.015, z, top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.04, TOP - 0.03, 0.04, x + sx * (w / 2 - 0.06), (TOP - 0.03) / 2, z + sz * 0.3, leg);
}
function chair(B, x, z, face, seat, leg) { // 의자. (x, z) = 앉은 사람 엉덩이, face = 보는 쪽 (+1 = +z)
  B.box(0.42, 0.035, 0.4, x, 0.445, z + face * 0.06, seat);
  B.add(new THREE.BoxGeometry(0.42, 0.36, 0.03).rotateX(-face * 0.12).translate(x, 0.67, z - face * 0.165), seat);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.022, 0.43, 0.022, x + sx * 0.18, 0.215, z + face * 0.06 + sz * 0.17, leg);
}
function spoonMaker() { // 숟가락 하나 (도형·재질은 같이 쓴다). 몸(root)에 달고 손 자리는 spoonAt 이 맞춘다
  const m = lam({ color: '#d5d9de' }), hg = new THREE.BoxGeometry(0.011, 0.005, 0.13).translate(0, 0, 0.055), bg = new THREE.SphereGeometry(0.019, 10, 6).scale(1, 0.35, 1.4).translate(0, 0, 0.135);
  return () => { const g = new THREE.Group(); g.add(new THREE.Mesh(hg, m), new THREE.Mesh(bg, m)); return g; };
}
function forkMaker() { // 포크 (아느칸): 자루, 납작한 머리, 살 넷
  const F = Boxes();
  F.box(0.011, 0.005, 0.1, 0, 0, 0.05, '#d5d9de');
  F.box(0.026, 0.004, 0.022, 0, 0, 0.108, '#d5d9de');
  for (const x of [-0.0095, -0.0032, 0.0032, 0.0095]) F.box(0.0035, 0.0035, 0.034, x, 0, 0.135, '#d5d9de');
  const geo = F.geo(), m = lam({ vertexColors: true });
  return () => new THREE.Mesh(geo, m);
}
// 숟가락질 한 번의 자세 (a = 0 식판 위 ~ 1 입 앞). 팔꿈치가 없는 몸이라 곧은 팔로는 손이 얼굴 앞 반 뼘까지 오지 않아 (팔 0.57m),
// 오른팔을 입 쪽으로 들면서 길이를 3/4 로 줄여 접힌 팔처럼 보이게 한다. 숟가락은 팔에 달면 같이 찌그러져서 몸에 달고 손 자리·방향만
// 팔을 따라 맞추고, 들면 숟가락 끝이 입 쪽을 향한다. 엉덩이를 축으로 윗몸을 살짝 숙인다 (다리는 그대로 수평)
const HAND = V(-0.04, -0.565, 0.08), qS = new THREE.Quaternion(), eS = new THREE.Euler();
function spoonAt(e, a) {
  const ch = e.ch, lean = 0.1 * a;
  ch.armL.rotation.set(-1.0 - 0.9 * a, 0, 0.63 * a); ch.armL.scale.y = 1 - 0.26 * a;
  ch.armL.updateMatrix();
  ch.spoon.position.copy(HAND).applyMatrix4(ch.armL.matrix);
  ch.spoon.quaternion.copy(ch.armL.quaternion).multiply(qS.setFromEuler(eS.set(1.05 - 2.22 * a, 0.3 + 0.29 * a, 0)));
  ch.root.rotation.x = lean;
  ch.legL.rotation.x = ch.legR.rotation.x = -Math.PI / 2 - lean;
  ch.root.position.set(e.x - e.fx * 0.9 * Math.sin(lean), SIT_DROP + 0.9 * (1 - Math.cos(lean)), e.z - e.fz * 0.9 * Math.sin(lean));
}

// ------------------------------------------------------------ 학생회관 1층 학생식당 (sc1)
// 모습 근거: 학교 누리집 갤러리 2026 학생식당 사진 (짙은 회색 띠 위 큰 흰 'B' 'C' 글자, 흰 상판 배식대와 회색 가로줄 타일, 스테인리스 주방과
//   빨강·노랑·청록·남색 타일 벽, 흰 사각 LED 천장, 밝은 회색 돌 바닥, 파란 조리복·흰 모자)와 블로그 사진 (조사 sources.md §13: 흰·나무 상판 4인 테이블,
//   분홍 의자, 아래가 회색 타일인 흰 기둥, 끝 창가, 빨간 줄 차단봉, 흰 칸 식판, 라면은 검은 쟁반에 스테인리스 그릇)
const ZB = -5.5, ZK = -7, ZF = 7; // 배식구 벽 z, 주방 안쪽 벽 z, 뒤 벽 z
const CX0 = -7.6, CX1 = 6.2; // 배식구 (A·B·C 코너)
// 다른 학생 [테이블 x, z, 자리 쪽(+1 = +z 쪽), x 어긋남, (겉모습 덮어쓰기)]
const DINERS = [[2.8, 0, 1, -0.28], [2.8, 0, -1, 0.28], [-2.8, 0, 1, 0.28], [0, -3, 1, 0.28], [0, -3, -1, -0.28], [-2.8, -3, -1, -0.28], [0, 3, -1, 0.28], [-5.6, 0, -1, 0.28]];
const STAFF = { shirt: '#2e5f8c', inner: '#2e5f8c', pants: '#23272e', hair: '#f4f4f2', hairStyle: 4, outer: 0, bag: null }; // 파란 조리복, 흰 모자 (모자 머리 + 흰 머리색)
function stripeTex() { // 회색 가로줄 타일 (배식대 앞, 벽 아래): 1m 에 10줄
  return canvasTex(32, 256, (x, w, h) => {
    x.fillStyle = '#c6c3bc'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) { x.fillStyle = '#a7a49d'; x.fillRect(0, i * 25.6, w, 3); x.fillStyle = '#d6d3cd'; x.fillRect(0, i * 25.6 + 3, w, 2); }
  });
}
function bandTex() { // 배식구 위 짙은 회색 띠: 코너마다 큰 흰 글자, A 옆에 '라면' 표
  return canvasTex(2048, 112, (x, w, h) => {
    x.fillStyle = '#3a3b3e'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f4f4f2'; x.font = `500 78px ${FONT}`; x.textBaseline = 'middle';
    const at = (wx) => ((wx - CX0) / (CX1 - CX0)) * w;
    for (const [L, wx] of [['A', -6.9], ['B', -2.6], ['C', 1.8]]) x.fillText(L, at(wx), h * 0.55);
    x.fillRect(at(-6.35), h * 0.56, 64, 30);
    x.fillStyle = '#3a3b3e'; x.font = `700 20px ${FONT}`; x.fillText('라면', at(-6.35) + 11, h * 0.56 + 16);
  });
}
function tileTex() { // 주방 안쪽 벽: 빨강·노랑·청록·남색·흰 타일
  return canvasTex(512, 128, (x, w, h) => {
    const C = ['#b83a3f', '#e3bd45', '#3f9aa0', '#2f3f6e', '#e9e7e1', '#e9e7e1', '#cfd6d8'];
    for (let i = 0; i < w / 32; i++) for (let j = 0; j < h / 16; j++) { x.fillStyle = C[(i * 7 + j * 3 + ((i * j) % 5)) % C.length]; x.fillRect(i * 32, j * 16, 31, 15); }
  });
}
function posterTex() { // 뒤 벽 주황 포스터 줄 (천원의 아침밥)
  return canvasTex(1024, 160, (x) => {
    for (let i = 0; i < 8; i++) {
      const px = 9 + i * 127;
      x.fillStyle = '#f2992e'; x.fillRect(px, 4, 110, 152);
      x.fillStyle = '#fff4e0'; x.beginPath(); x.arc(px + 55, 66, 32, 0, 7); x.fill();
      x.fillStyle = '#d9692a'; x.beginPath(); x.arc(px + 55, 70, 22, 0, Math.PI); x.fill();
      x.fillStyle = '#ffffff'; x.font = `800 16px ${FONT}`; x.textAlign = 'center'; x.fillText('천원의 아침밥', px + 55, 128);
    }
  });
}
function roomSC1({ g, add, B, Wb, C, r, stand }) {
  const WALL = '#efeee9', TILE = '#bdbab3', ZM = (ZF + ZK) / 2;
  // 바닥, 천장 (천장은 빛을 받지 않는 흰 면과 사각 LED 판·작은 둥근 등. 조명을 따로 달면 재질마다 셰이더를 새로 만든다)
  add(new THREE.PlaneGeometry(2 * XW, ZF - ZK).rotateX(-Math.PI / 2), lam({ map: floorTex('#d2cfc8', [[0.5, 'rgba(90,86,80,.32)'], [0.8, 'rgba(255,255,255,.55)'], [1, 'rgba(150,118,96,.3)']], 1500, 8, 7) }), 0, 0, ZM);
  C.box(2 * XW, 0.04, ZF - ZK, 0, H + 0.02, ZM, '#d3d1ca');
  for (let x = -6.6; x < 6.7; x += 2.2) for (let z = -4.2; z < 6.4; z += 2.1) C.box(0.6, 0.012, 0.6, x, H - 0.006, z, '#ffffff');
  for (let x = -5.5; x < 5.6; x += 2.2) for (let z = -3.15; z < 5.4; z += 2.1) C.add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10).translate(x, H - 0.006, z), '#fff8e6');

  // 벽: 뒤(+z)·오른쪽(+x) 흰 벽 아래 회색 줄 타일, 왼쪽(-x) 끝 창
  Wb.box(2 * XW, H, 0.1, 0, H / 2, ZF + 0.05, WALL);
  Wb.box(0.1, H, ZF - ZB, XW + 0.05, H / 2, (ZF + ZB) / 2, WALL);
  Wb.box(0.1, 1.0, ZF - ZB, -XW - 0.05, 0.5, (ZF + ZB) / 2, TILE);
  Wb.box(0.1, 0.2, ZF - ZB, -XW - 0.05, H - 0.1, (ZF + ZB) / 2, WALL);
  for (let z = ZB; z < ZF + 0.01; z += 1.25) Wb.box(0.1, H - 1.2, 0.07, -XW + 0.03, 1.0 + (H - 1.2) / 2, z, '#f4f4f2'); // 창틀
  Wb.box(0.16, 0.05, ZF - ZB, -XW + 0.06, 1.0, (ZF + ZB) / 2, '#f4f4f2');
  add(new THREE.PlaneGeometry(ZF - ZB, H - 1.2), new THREE.MeshBasicMaterial({ map: windowTex(g.hour), toneMapped: false }), -XW + 0.01, 1.0 + (H - 1.2) / 2, (ZF + ZB) / 2, Math.PI / 2);
  const stripe = lam({ map: stripeTex() }); // 1m 높이 띠는 모두 같은 그림
  add(new THREE.PlaneGeometry(2 * XW, 1.0), stripe, 0, 0.5, ZF - 0.002, Math.PI);
  add(new THREE.PlaneGeometry(ZF - ZB, 1.0), stripe, XW - 0.002, 0.5, (ZF + ZB) / 2, -Math.PI / 2);
  add(new THREE.PlaneGeometry(6.4, 1.0), lam({ map: posterTex(), transparent: true, alphaTest: 0.5 }), -1.5, 1.75, ZF - 0.004, Math.PI);
  // 기둥: 아래 회색 타일, 위 흰색 (오른쪽 뒤 기둥은 처음 다가가는 카메라 길이라 뺐다)
  for (const [x, z] of [[-4.2, -1.5], [4.2, -1.5], [-4.2, 4.3]]) { Wb.box(0.6, 1.0, 0.6, x, 0.5, z, '#b4b1ab'); Wb.box(0.6, H - 1.0, 0.6, x, 1.0 + (H - 1.0) / 2, z, '#f1f0ec'); }

  // 배식구: 회색 줄 타일 몸통, 흰 상판, 그 위로 주방이 보이고 맨 위 짙은 회색 띠에 A·B·C
  const CW = CX1 - CX0, CM = (CX0 + CX1) / 2;
  Wb.box(CW, 1.0, 0.6, CM, 0.5, ZB + 0.3, '#cdc9c1');
  add(new THREE.PlaneGeometry(CW, 1.0), stripe, CM, 0.5, ZB + 0.602);
  Wb.box(CW + 0.06, 0.04, 0.72, CM, 1.02, ZB + 0.27, '#f2f0eb');
  Wb.box(CW, 0.75, 0.36, CM, 2.475, ZB + 0.42, '#3a3b3e');
  add(new THREE.PlaneGeometry(CW, 0.75), new THREE.MeshBasicMaterial({ map: bandTex() }), CM, 2.475, ZB + 0.602);
  Wb.box(CW, H - 2.85, 0.1, CM, (H + 2.85) / 2, ZB + 0.3, WALL);
  Wb.box(XW + CX0, H, 0.6, (CX0 - XW) / 2, H / 2, ZB + 0.3, TILE);
  Wb.box(XW - CX1, H, 0.6, (CX1 + XW) / 2, H / 2, ZB + 0.3, TILE);
  for (const x of [-3.15, 1.25]) Wb.box(0.05, 1.06, 0.6, x, 1.57, ZB + 0.3, '#b7bcc1'); // 코너 사이 스테인리스 칸막이
  // 주방: 스테인리스 안쪽 벽과 색 타일, 조리대, 솥, 후드
  Wb.box(CW, H, 0.1, CM, H / 2, ZK - 0.05, '#c2c6ca');
  for (const x of [CX0, CX1]) Wb.box(0.1, H, ZB - ZK, x, H / 2, (ZB + ZK) / 2, '#c2c6ca');
  add(new THREE.PlaneGeometry(CW, 0.85), lam({ map: tileTex() }), CM, 1.65, ZK + 0.01);
  for (const x of [-6.6, -4.6, -2.2, -0.2, 2.3, 4.7]) {
    Wb.box(1.4, 0.9, 0.6, x, 0.45, ZK + 0.35, '#aeb3b8');
    Wb.add(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 16).translate(x - 0.3, 1.03, ZK + 0.35), '#d0d4d8');
  }
  Wb.box(CW, 0.3, 0.9, CM, 2.5, ZK + 0.45, '#9ea3a8');
  // 줄 서는 차단봉 (검은 기둥, 빨간 줄)
  for (const x of [-7.0, -5.6, -4.2]) {
    B.add(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8).translate(x, 0.45, -3.95), '#2b2b2e');
    B.add(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14).translate(x, 0.015, -3.95), '#2b2b2e');
    B.add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10).translate(x, 0.92, -3.95), '#c9ccd0');
  }
  B.box(2.8, 0.05, 0.01, -5.6, 0.86, -3.95, '#d0393a');

  // 테이블 (나무·흰 상판, 흰 다리)과 분홍 의자, 빈자리에 남은 식판
  grid([-5.6, -2.8, 0, 2.8, 5.6], [-3, 0, 3, 5.6]).forEach(([x, z], i) => {
    table(B, x, z, 1.2, i % 4 === 1 ? '#eeeeea' : '#d9c29e', '#e8e8e6');
    for (const sx of [-0.28, 0.28]) for (const sz of [1, -1]) chair(B, x + sx, z + sz * 0.62, -sz, '#d48fa2', '#d7d9dc');
  });
  dinerTray(B, 5.6 + 0.28, 3 - 0.2, r, 'white'); dinerTray(B, -5.6 - 0.28, 0.2, r, 'white');
  // 배식구 앞 줄: 식판을 든 학생. 조리하시는 분
  for (const [x, z] of [[-5.6, -4.45], [-6.35, -4.45]]) { stand(randomLook(r), x, z, Math.PI, -0.75); B.box(0.4, 0.016, 0.3, x, 0.98, z - 0.45, '#f3f3ef'); }
  for (const x of [-5.4, -1.4, 3.0]) stand(STAFF, x, ZB - 0.45);
  return DINERS;
}

// ------------------------------------------------------------ 학생회관 2층 양식당 아느칸 (sc2)
// 모습 근거: F 창 아느칸 사진 (data/places/ankan.jpg, 네이버 블로그 honestbread 2025-09)과 같은 글의 창가 사진 (조사 sources.md §13 10~12):
//   밝은 테라조 바닥, 왼쪽 짙은 회녹색 긴 타일 벽, 가운데 나무 루버 천장 띠와 긴 줄 조명, 흰 천장의 둥근 매입등, 아래가 연한 나무인 흰 네모 기둥과
//   오른쪽 벽, 짙은 틀의 통유리 창 밖 나무, 나무 상판에 흰 다리 테이블과 연회색 플라스틱 의자, 나무 냅킨 통, 기둥에 건 번호 모니터.
//   배식대는 사진에 없어 들어오는 쪽(내 등 뒤 +z)에 두었다
const CHEF = { shirt: '#f3f3f1', inner: '#f3f3f1', pants: '#26272b', hair: '#232326', hairStyle: 4, outer: 0, bag: null }; // 흰 조리복, 검은 모자
function brickTex(rx, ry) { // 짙은 회녹색 긴 타일 (0.6m × 7.5cm), 반씩 엇갈려 쌓음
  const t = canvasTex(512, 512, (x) => {
    x.fillStyle = '#80877f'; x.fillRect(0, 0, 512, 512);
    const r = rnd(7);
    for (let j = 0; j < 32; j++) for (let i = -1; i < 4; i++) {
      const v = r();
      x.fillStyle = v < 0.3 ? '#535a54' : v < 0.7 ? '#5c635d' : '#666e67';
      x.fillRect(i * 128 + (j % 2) * 64 + 1, j * 16 + 1, 126, 14);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}
function ankanBand(list) { // 배식대 위 짙은 띠: 왼쪽 ANKAN, 오른쪽 오늘 메뉴 화면 넷 (접시 그림, 이름, 값)
  return canvasTex(2048, 192, (x, w, h) => {
    x.fillStyle = '#2b2c2f'; x.fillRect(0, 0, w, h);
    x.textBaseline = 'middle';
    x.fillStyle = '#f3efe6'; x.font = `600 70px ${FONT}`; x.fillText('ANKAN', 64, h * 0.42);
    x.fillStyle = '#c9b48c'; x.font = `500 28px ${FONT}`; x.fillText('양식당 아느칸', 68, h * 0.8);
    list.slice(0, 4).forEach((c, i) => {
      const sx = 470 + i * 392;
      x.fillStyle = '#111317'; x.fillRect(sx, 16, 368, h - 32);
      x.fillStyle = '#f4f4f0'; x.beginPath(); x.ellipse(sx + 74, h / 2, 50, 36, 0, 0, 7); x.fill();
      x.fillStyle = tone(c.menu[0]); x.beginPath(); x.ellipse(sx + 74, h / 2, 30, 19, 0, 0, 7); x.fill();
      x.fillStyle = '#ffffff'; x.font = `600 27px ${FONT}`; x.fillText(c.menu[0].slice(0, 9), sx + 140, h * 0.38);
      x.fillStyle = '#f2c14e'; x.font = `700 30px ${FONT}`; x.fillText(won(c.p), sx + 140, h * 0.68);
    });
  });
}
function roomAnkan({ g, add, B, Wb, C, r, stand, today }) {
  const ZW = -6.5, ZE = 7, ZM = (ZW + ZE) / 2, D = ZE - ZW, WALL = '#f2f1ed', OAK = '#d8c3a0', FRAME = '#45484d';
  add(new THREE.PlaneGeometry(2 * XW, D).rotateX(-Math.PI / 2), lam({ map: floorTex('#e8e6e0', [[0.45, 'rgba(60,60,64,.36)'], [0.75, 'rgba(150,140,128,.32)'], [1, 'rgba(255,255,255,.7)']], 2600, 12, 10) }), 0, 0, ZM);
  // 천장: 흰 판에 둥근 매입등. 가운데는 낮게 내린 나무 루버 띠 (각재가 x 로 길고 z 로 촘촘. 빛을 받는 재질이라 면마다 밝기가 달라 결이 보인다)와 그 아래 긴 줄 조명
  C.box(2 * XW, 0.04, D, 0, H + 0.02, ZM, '#e6e5e0');
  for (let x = -7; x < 7.1; x += 1.75) for (let z = -5.6; z < 6.6; z += 1.75) if (Math.abs(x) > 4.9 || z > 4.4) C.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 12).translate(x, H - 0.006, z), '#fff9ec');
  for (let z = ZW + 0.12; z < 4.1; z += 0.16) Wb.box(9.6, 0.1, 0.045, 0, H - 0.27, z, '#b78a5b'); // 넓은 장면 카메라가 이 띠 밑으로 들어온다
  for (const x of [-3.4, -1.15, 1.15, 3.4]) C.box(0.045, 0.02, 10.4, x, H - 0.33, -1.2, '#ffffff');
  // 벽: 왼쪽(-x) 짙은 긴 타일, 오른쪽(+x)·뒤(+z) 흰 벽 아래 연한 나무 징두리. 왼쪽 벽 위 검은 레일 조명
  const bt = brickTex(D / 2.4, H / 2.4); // 해를 받지 않는 쪽 벽이라 무늬가 묻히지 않게 제 그림으로 조금 밝힌다
  add(new THREE.PlaneGeometry(D, H), lam({ map: bt, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: 0.55 }), -XW, H / 2, ZM, Math.PI / 2);
  Wb.box(0.1, H, D, XW + 0.05, H / 2, ZM, WALL); Wb.box(0.04, 0.9, D, XW - 0.02, 0.45, ZM, OAK);
  Wb.box(2 * XW, H, 0.1, 0, H / 2, ZE + 0.05, WALL); Wb.box(2 * XW, 0.9, 0.04, 0, 0.45, ZE - 0.02, OAK);
  B.box(0.035, 0.035, D - 1.5, -XW + 0.55, H - 0.04, ZM, '#1d1d1f');
  for (let z = ZW + 1.2; z < ZE - 1; z += 1.7) B.add(new THREE.CylinderGeometry(0.04, 0.035, 0.15, 10).rotateZ(-0.6).translate(-XW + 0.5, H - 0.13, z), '#1d1d1f');
  // 끝 창 (-z): 짙은 틀의 통유리, 밖은 나무와 하늘
  add(new THREE.PlaneGeometry(2 * XW, 2.4), new THREE.MeshBasicMaterial({ map: windowTex(g.hour, { w: 1024, n: 40, top: 0.42, rs: 1.4 }), toneMapped: false }), 0, 1.5, ZW);
  for (let x = -XW + 1.6; x < XW; x += 1.6) Wb.box(0.06, 2.4, 0.08, x, 1.5, ZW + 0.03, FRAME);
  Wb.box(2 * XW, 0.05, 0.08, 0, 2.3, ZW + 0.03, FRAME);
  Wb.box(2 * XW, 0.3, 0.12, 0, 0.15, ZW, WALL); Wb.box(2 * XW, H - 2.7, 0.12, 0, (H + 2.7) / 2, ZW, WALL);
  // 기둥: 흰 네모, 아래 연한 나무. 창 쪽 왼 기둥에 번호 모니터
  for (const [x, z] of [[-4.2, -4.4], [4.2, -4.4], [-4.2, 3.9]]) { Wb.box(0.56, 0.9, 0.56, x, 0.45, z, OAK); Wb.box(0.56, H - 0.9, 0.56, x, 0.9 + (H - 0.9) / 2, z, WALL); }
  B.box(0.86, 0.5, 0.05, -4.2, 2.2, -4.09, '#1b1c1f');
  add(new THREE.PlaneGeometry(0.8, 0.44), new THREE.MeshBasicMaterial({ map: signTex('호출 107 108', '#14161a', '#ffd34d', 512, 256), toneMapped: false }), -4.2, 2.2, -4.06);
  // 배식대 (+z): 나무 앞판, 흰 상판, 주방 스테인리스 벽, 짙은 띠에 ANKAN 과 오늘 메뉴 화면
  const X0 = -7.4, X1 = 0.4, CW = X1 - X0, CM = (X0 + X1) / 2, ZC = 5.6;
  Wb.box(CW, 1.0, 0.55, CM, 0.5, ZC + 0.275, OAK);
  Wb.box(CW + 0.06, 0.04, 0.66, CM, 1.02, ZC + 0.3, '#f4f3ef');
  Wb.box(CW, 1.5, 0.08, CM, 1.55, ZE - 0.04, '#c3c7cb');
  Wb.box(CW, 0.7, 0.3, CM, 2.65, ZE - 0.15, '#2b2c2f');
  add(new THREE.PlaneGeometry(CW, 0.7), new THREE.MeshBasicMaterial({ map: ankanBand(today.filter(isMeal)) }), CM, 2.65, ZE - 0.302, Math.PI);
  for (const x of [-5.6, -2.4]) stand(CHEF, x, 6.45, Math.PI);
  stand(randomLook(r), -4.0, 5.05, 0, -0.4); // 받으러 온 학생
  // 테이블 (나무 상판, 흰 다리, 냅킨 통)과 연회색 의자
  grid([-5.6, -2.8, 0, 2.8, 5.6], [-5, -2.5, 0, 2.5]).forEach(([x, z]) => {
    table(B, x, z, 1.2, '#dcc6a2', '#e4e4e2');
    B.box(0.08, 0.1, 0.07, x + 0.13, TOP + 0.05, z, '#b98a5a'); B.box(0.07, 0.03, 0.05, x + 0.13, TOP + 0.11, z, '#fbfbf7');
    for (const sx of [-0.28, 0.28]) for (const sz of [1, -1]) chair(B, x + sx, z + sz * 0.62, -sz, '#d6d8d9', '#eef0f1');
  });
  dinerTray(B, -2.8 + 0.28, 2.5 - 0.2, r, 'plate');
  return [[2.8, 0, 1, -0.28], [2.8, 0, -1, 0.28], [-2.8, 0, 1, 0.28], [0, -2.5, 1, 0.28], [-2.8, -2.5, -1, -0.28], [-5.6, -5, 1, 0.28], [2.8, -5, -1, -0.28]];
}

// ------------------------------------------------------------ 100주년 기념관 나동 4층 이룸라운지 (irum)
// 모습 근거: F 창 이룸라운지 사진 (data/places/irumlounge.jpg, 학교 갤러리): 바닥부터 천장까지 짙은 틀의 유리창 밖 우거진 숲 (창이 두 면),
//   연한 나무 천장과 둥글게 굽은 낮은 천장 띠의 간접등, 창 쪽으로 긴 줄 조명, 나무 식탁·나무 의자, 회색 천 높은 등받이 칸막이 자리,
//   식탁마다 나무 냅킨 통, 회색 돌 벽, 나무로 감싼 둥근 기둥. 배식대는 사진에 없어 들어오는 쪽(내 등 뒤 +z)에 두었다
const IRUM_STAFF = { shirt: '#2f3b52', inner: '#2f3b52', pants: '#24262b', hair: '#f4f4f2', hairStyle: 4, outer: 0, bag: null };
function stoneTex() { // 밝은 회색 돌 판: 세로 결, 판 이음
  const t = canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#b9b9b4'; x.fillRect(0, 0, w, h);
    const r = rnd(5);
    for (let i = 0; i < 900; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(70,70,68,.16)'; x.fillRect(r() * w, r() * h, 1 + r() * 2, 6 + r() * 26); }
    x.fillStyle = 'rgba(80,80,78,.4)';
    for (let k = 0; k < w; k += 128) x.fillRect(k, 0, 2, h);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1);
  return t;
}
function woodTex() { // 연한 나무 천장 판: 결, 판 이음
  const t = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#e6d3b3'; x.fillRect(0, 0, w, h);
    const r = rnd(4);
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(150,110,60,${(0.05 + r() * 0.08).toFixed(3)})`; x.fillRect(0, r() * h, w, 1 + r() * 2); }
    x.fillStyle = 'rgba(120,90,50,.45)'; x.fillRect(0, 0, w, 2); x.fillRect(0, 0, 2, h);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 5);
  return t;
}
function booth(B, x, z, face) { // 칸막이 자리: 나무 밑판 위 회색 천 의자, 높은 등받이 (x, z = 앉은 사람 엉덩이)
  B.box(1.3, 0.36, 0.46, x, 0.18, z + face * 0.03, '#c79f6c');
  B.box(1.3, 0.1, 0.5, x, 0.41, z + face * 0.04, '#bcb8b1');
  B.box(1.3, 0.82, 0.14, x, 0.85, z - face * 0.26, '#b4b0a9');
}
function roomIrum({ g, add, B, Wb, C, r, stand }) {
  const ZW = -6.5, ZE = 6.5, ZM = (ZW + ZE) / 2, D = ZE - ZW, OAK = '#d8b07a', FRAME = '#3b3e43';
  add(new THREE.PlaneGeometry(2 * XW, D).rotateX(-Math.PI / 2), lam({ map: tileFloor('#d9d7d2', '#d9d7d2', '#c3c1bb', (2 * XW) / 1.2, D / 2.4) }), 0, 0, ZM);
  // 유리벽 (-x·-z): 바닥부터 천장까지, 가는 짙은 틀. 밖은 우거진 숲
  const glass = new THREE.MeshBasicMaterial({ map: windowTex(g.hour, { forest: true, w: 1024 }), toneMapped: false });
  add(new THREE.PlaneGeometry(2 * XW, H), glass, 0, H / 2, ZW);
  add(new THREE.PlaneGeometry(D, H), glass, -XW, H / 2, ZM, Math.PI / 2);
  for (let x = -XW + 1.6; x < XW; x += 1.6) Wb.box(0.05, H, 0.06, x, H / 2, ZW + 0.03, FRAME);
  for (let z = ZW + 1.6; z < ZE; z += 1.6) Wb.box(0.06, H, 0.05, -XW + 0.03, H / 2, z, FRAME);
  Wb.box(2 * XW, 0.05, 0.08, 0, 0.025, ZW + 0.04, FRAME); Wb.box(0.08, 0.05, D, -XW + 0.04, 0.025, ZM, FRAME);
  Wb.box(0.14, H, 0.14, -XW + 0.07, H / 2, ZW + 0.07, FRAME);
  // 오른쪽(+x)·뒤(+z): 밝은 회색 돌 판 벽
  const stoneMap = stoneTex(), stone = lam({ map: stoneMap, emissive: '#ffffff', emissiveMap: stoneMap, emissiveIntensity: 0.5 }); // 빛이 덜 닿는 벽이라 제 무늬로 밝힌다
  add(new THREE.PlaneGeometry(D, H), stone, XW, H / 2, ZM, -Math.PI / 2);
  add(new THREE.PlaneGeometry(2 * XW, H), stone, 0, H / 2, ZE, Math.PI);
  // 천장: 연한 나무 판. 안쪽은 둥글게 굽은 낮은 천장 섬 (가장자리 위로 간접등 빛 띠), 창 쪽으로 긴 줄 조명
  add(new THREE.PlaneGeometry(2 * XW, D).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: woodTex(), color: '#efe4cf', toneMapped: false }), 0, H, ZM);
  const oval = (geo) => geo.rotateX(Math.PI / 2).scale(3.6, 1, 2.4).translate(-1.5, 0, 1.5); // 섬: 우리 테이블 위에서 창 쪽으로 (넓은 장면에서 굽은 가장자리가 보이게)
  C.add(oval(new THREE.RingGeometry(1, 1.07, 72)).translate(0, H - 0.008, 0), '#fff2d2');
  C.add(oval(new THREE.CircleGeometry(1, 72)).translate(0, H - 0.2, 0), '#d6c19d');
  C.add(oval(new THREE.RingGeometry(0.992, 1.006, 72)).translate(0, H - 0.203, 0), '#fff2d2');
  C.add(oval(new THREE.CylinderGeometry(1, 1, 0.2, 72, 1, true).rotateX(-Math.PI / 2)).translate(0, H - 0.1, 0), '#c9b28c');
  for (const [x, z] of [[-3.4, 1.5], [-1.5, 0.3], [-1.5, 2.7], [0.4, 1.5]]) C.add(new THREE.CircleGeometry(0.06, 12).rotateX(Math.PI / 2).translate(x, H - 0.204, z), '#fffaf0');
  for (const x of [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6]) C.box(0.05, 0.015, 2.6, x, H - 0.01, ZW + 1.5, '#ffffff');
  for (const z of [-1.4, 1.2, 3.8]) C.box(2.6, 0.015, 0.05, -XW + 1.5, H - 0.01, z, '#ffffff');
  Wb.add(new THREE.CylinderGeometry(0.28, 0.28, H, 20).translate(-5.4, H / 2, -4.6), '#c79f6c'); // 나무 둥근 기둥
  // 나무 식탁 (냅킨 통)·나무 의자, 창가 줄은 칸막이 자리
  const napkin = (x, z) => { B.box(0.09, 0.08, 0.08, x + 0.12, TOP + 0.04, z, '#c79f6c'); B.box(0.075, 0.012, 0.065, x + 0.12, TOP + 0.086, z, '#fbfbf7'); };
  grid([-5.6, -2.8, 0, 2.8, 5.6], [-2.6, 0, 2.6]).forEach(([x, z]) => {
    table(B, x, z, 1.2, OAK, OAK); napkin(x, z);
    for (const sx of [-0.28, 0.28]) for (const sz of [1, -1]) chair(B, x + sx, z + sz * 0.62, -sz, '#d4a86e', '#c4955c');
  });
  for (const x of [-2.8, 0, 2.8]) { table(B, x, -4.6, 1.2, OAK, OAK); napkin(x, -4.6); for (const s of [1, -1]) booth(B, x, -4.6 + s * 0.62, -s); }
  // 배식대 (+z): 흰 상판, 나무 앞판, 반찬 통, '이룸라운지' 간판. 오른쪽엔 샐러드·음료
  const X0 = -7.2, X1 = -0.6, CW = X1 - X0, CM = (X0 + X1) / 2, ZC = 5.0;
  Wb.box(CW, 0.95, 0.6, CM, 0.475, ZC + 0.3, OAK);
  Wb.box(CW + 0.06, 0.04, 0.7, CM, 0.97, ZC + 0.32, '#f3f2ee');
  for (let x = X0 + 0.6; x < X1 - 0.3; x += 0.9) B.box(0.7, 0.02, 0.42, x, 0.995, ZC + 0.32, '#c9ced3');
  add(new THREE.PlaneGeometry(2.4, 0.45), new THREE.MeshBasicMaterial({ map: signTex('이룸라운지', '#3b3e43', '#f1e3c6'), toneMapped: false }), CM, 2.3, ZE - 0.02, Math.PI);
  for (const x of [-5.4, -2.6]) stand(IRUM_STAFF, x, ZC + 0.95, Math.PI);
  Wb.box(2.6, 0.95, 0.6, 3.4, 0.475, ZC + 0.6, OAK); Wb.box(2.66, 0.04, 0.66, 3.4, 0.97, ZC + 0.6, '#f3f2ee');
  for (const x of [2.5, 3.1, 3.7]) B.add(new THREE.CylinderGeometry(0.17, 0.12, 0.1, 16).translate(x, 1.04, ZC + 0.6), '#6f9a3e');
  for (const x of [4.2, 4.5]) B.add(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 14).translate(x, 1.2, ZC + 0.65), x > 4.3 ? '#e7a03c' : '#d9e2e6');
  return [[2.8, 0, 1, -0.28], [-2.8, 0, -1, 0.28], [0, -2.6, 1, 0.28], [2.8, -2.6, -1, -0.28], [-2.8, -4.6, 1, 0.28], [2.8, -4.6, -1, 0.28]];
}

// ------------------------------------------------------------ 자연과학관 1층 식당 (nat)
// 모습 근거: 서울시립대신문 2023-03-02 기사 사진 (data/places/natfood.jpg, press.uos.ac.kr idxno=13565, 사용자 2026-12-10 "자과관 사진 없어? 서칭 ㄱㄱ"):
//   윤나는 베이지 큰 타일 바닥, 흰 평천장에 둥근 매입등과 천장형 에어컨, 가로 나무 판 벽에 흰 글씨 '빈그릇 놓는곳', 붉은 벽돌 벽에 검은 틀의 높은 창,
//   짙은 나무 붙박이 선반과 작은 화분 (선반의 둥근 흰 것은 시계로 그렸다), 가운데 반찬 배식대 (짙은 나무결 몸통, 스테인리스 상판의 반찬 칸,
//   둥근 유리 덮개와 스테인리스 기둥), 뒤 배식대의 유리와 그 위 벽의 파란 화면 둘, 둘씩 붙인 꿀색 나무 테이블과 크림색 천 의자, 흰 식판.
//   사진에 안 보이는 주방·정수기는 전처럼 두고, 창밖은 건물 바깥 사진 (data/places/natb.jpg: 담쟁이 덮인 붉은 벽돌, 초록빛 유리)을 따른다
const NAT_STAFF = { shirt: '#f2f2ee', inner: '#f2f2ee', pants: '#3a3d42', hair: '#f4f4f2', hairStyle: 4, outer: 0, bag: null };
function redBrickTex() { // 붉은 벽돌 (그림 하나 = 1m × 1m): 25cm × 6cm 벽돌을 반씩 엇갈려 쌓음, 회색 줄눈
  const t = canvasTex(256, 256, (x) => {
    x.fillStyle = '#b3a99c'; x.fillRect(0, 0, 256, 256);
    const r = rnd(12), C = ['#9b5a45', '#8c4f3d', '#a6644d', '#83483a', '#9f6853'];
    for (let j = 0; j < 16; j++) for (let i = -1; i < 4; i++) { x.fillStyle = C[Math.floor(r() * C.length)]; x.fillRect(i * 64 + (j % 2) * 32 + 1, j * 16 + 1, 62, 14); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function plankTex() { // 가로 나무 판 벽 (그림 하나 = 1m × 1m): 12.5cm 판 여덟 줄, 판마다 조금 다른 색, 결, 이음
  const t = canvasTex(256, 256, (x) => {
    const r = rnd(6), C = ['#b98d5e', '#ab7f51', '#c39868', '#a57a4d'];
    for (let j = 0; j < 8; j++) {
      x.fillStyle = C[Math.floor(r() * C.length)]; x.fillRect(0, j * 32, 256, 32);
      for (let k = 0; k < 5; k++) { x.fillStyle = `rgba(110,74,40,${(0.08 + r() * 0.1).toFixed(3)})`; x.fillRect(0, j * 32 + 3 + r() * 26, 256, 1); }
      x.fillStyle = 'rgba(80,54,30,.6)'; x.fillRect(0, j * 32, 256, 2); x.fillRect(Math.floor(r() * 254), j * 32, 2, 32);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function menuTex(c) { // 배식대 위 파란 화면: 오늘의 메뉴 (산 백반의 반찬), 값
  return canvasTex(512, 288, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1b5fae'); gr.addColorStop(1, '#2a8fcf');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.textBaseline = 'top';
    x.fillStyle = '#ffffff'; x.font = `700 38px ${FONT}`; x.fillText('오늘의 메뉴', 30, 24);
    x.fillStyle = '#ffe27a'; x.font = `700 34px ${FONT}`; x.textAlign = 'right'; x.fillText(won(c.p), w - 30, 26); x.textAlign = 'left';
    x.fillStyle = '#eaf4ff'; x.font = `500 31px ${FONT}`;
    c.menu.filter((m) => !/;|국산|원산지/.test(m)).slice(0, 5).forEach((m, i) => x.fillText(`· ${m}`, 40, 84 + i * 39));
  });
}
function clockTex(h) { // 벽시계: 지금 시각
  return canvasTex(128, 128, (x) => {
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill();
    x.lineWidth = 6; x.strokeStyle = '#2b2d31'; x.stroke();
    x.fillStyle = '#2b2d31';
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; x.fillRect(64 + Math.sin(a) * 48 - 2, 64 - Math.cos(a) * 48 - 2, 4, 4); }
    x.lineCap = 'round';
    const hand = (a, l, wd) => { x.lineWidth = wd; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.sin(a) * l, 64 - Math.cos(a) * l); x.stroke(); };
    hand(((h % 12) / 12) * Math.PI * 2, 30, 6); hand((h % 1) * Math.PI * 2, 44, 4);
  });
}
function roomNat({ g, c, add, B, Wb, C, r, stand }) {
  const HN = 2.8, ZS = -5.0, ZQ = -6.4, ZE = 6.2, ZM = (ZQ + ZE) / 2, D = ZE - ZQ; // 천장, 배식대 벽 z, 주방 안쪽 벽 z, 뒤 벽 z
  const WALL = '#efeee9', DARK = '#5d5048', SHELF = '#5a4239', FRAME = '#2a2c2e'; // 흰 벽, 짙은 나무결 (배식대 몸통), 붙박이 선반, 창틀
  const tiled = (geo, rx, ry) => { const a = geo.attributes.uv.array; for (let i = 0; i < a.length; i += 2) { a[i] *= rx; a[i + 1] *= ry; } return geo; }; // 벽돌·나무 판 그림 하나 = 1m
  const self = (map, k) => lam({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: k }); // 빛이 덜 닿는 벽이라 제 무늬로 조금 밝힌다
  const glassM = new THREE.MeshBasicMaterial({ color: '#dbe9ee', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  add(new THREE.PlaneGeometry(2 * XW, D).rotateX(-Math.PI / 2), lam({ map: tileFloor('#ddd5c6', '#ddd5c6', '#c6bcab', (2 * XW) / 1.2, D / 1.2) }), 0, 0, ZM);
  // 천장: 흰 평천장에 둥근 매입등, 천장형 에어컨 둘 (빛을 받지 않는 면)
  C.box(2 * XW, 0.04, D, 0, HN + 0.02, ZM, '#e6e5e0');
  for (let x = -7; x < 7.1; x += 1.75) for (let z = -4.2; z < 5.8; z += 1.65) C.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 12).translate(x, HN - 0.006, z), '#fff9ec');
  for (const [x, z] of [[-2.6, -2.2], [2.6, 2.6]]) { C.box(0.84, 0.016, 0.84, x, HN - 0.008, z, '#f6f6f3'); C.box(0.56, 0.02, 0.56, x, HN - 0.01, z, '#d2d2cd'); C.box(0.4, 0.024, 0.4, x, HN - 0.012, z, '#efefeb'); }
  // 벽: 뒤(+z)·왼쪽(-x)은 붉은 벽돌, 오른쪽(+x)은 흰 벽. 왼쪽 벽에 검은 틀의 높은 창 (초록빛 유리, 담쟁이)
  const brick = self(redBrickTex(), 0.5);
  Wb.box(2 * XW, HN, 0.1, 0, HN / 2, ZE + 0.05, WALL);
  add(tiled(new THREE.PlaneGeometry(2 * XW, HN), 2 * XW, HN), brick, 0, HN / 2, ZE - 0.002, Math.PI);
  for (const s of [1, -1]) Wb.box(0.1, HN, ZE - ZS, s * (XW + 0.05), HN / 2, (ZE + ZS) / 2, WALL);
  add(tiled(new THREE.PlaneGeometry(ZE - ZS, HN), ZE - ZS, HN), brick, -XW + 0.002, HN / 2, (ZE + ZS) / 2, Math.PI / 2);
  const glass = new THREE.MeshBasicMaterial({ map: windowTex(g.hour, { w: 256, hh: 384, n: 7, top: 0.75, ivy: true, tint: 'rgba(60,130,110,.2)' }), toneMapped: false });
  for (const z of [-3.4, -1.0, 1.4, 3.8]) {
    add(new THREE.PlaneGeometry(1.1, 1.75), glass, -XW + 0.012, 1.72, z, Math.PI / 2);
    for (const dz of [-0.57, 0, 0.57]) Wb.box(0.06, 1.81, dz ? 0.06 : 0.04, -XW + 0.03, 1.72, z + dz, FRAME); // 양옆 틀과 가운데 살
    for (const [y, h] of [[0.83, 0.06], [2.2, 0.04], [2.61, 0.06]]) Wb.box(0.06, h, 1.2, -XW + 0.03, y, z, FRAME); // 아래·위 틀과 위쪽 가로 살
  }
  // 배식대 (-z): 짙은 나무결 몸통, 스테인리스 상판 (밥·국·주메뉴), 앞 식판 미끄럼대, 유리 가림막. 위 흰 벽에 파란 화면 둘.
  //   오른쪽 벽은 가로 나무 판에 흰 글씨 '빈그릇 놓는곳'과 퇴식구, 앞에 정수기
  const X0 = -7.0, X1 = 1.0, CW = X1 - X0, CM = (X0 + X1) / 2;
  const items = c.menu.filter((m) => !/;|국산|원산지/.test(m)), soup = items.find((m) => SOUP.test(m)), main = items.find((m) => m !== soup) || '';
  const sides = items.filter((m) => m !== soup && m !== main);
  const pan = (x, y, z, col) => { B.box(0.6, 0.012, 0.36, x, y, z, '#9aa0a6'); B.box(0.54, 0.012, 0.3, x, y + 0.007, z, col); };
  Wb.box(CW, 0.88, 0.7, CM, 0.44, ZS + 0.35, DARK);
  Wb.box(CW + 0.06, 0.03, 0.78, CM, 0.895, ZS + 0.35, '#d0d4d8');
  ['#f6f3ea', soup ? broth(soup) : '#e4d6b4', tone(main), tone(main)].forEach((col, i) => pan(X0 + 1.0 + i * 1.6, 0.913, ZS + 0.3, col)); // 밥, 국, 주메뉴 둘
  for (const y of [0.8, 0.86]) B.add(new THREE.CylinderGeometry(0.012, 0.012, CW, 8).rotateZ(Math.PI / 2).translate(CM, y, ZS + 0.86), '#c8cdd2');
  for (let x = X0 + 0.3; x < X1; x += 1.9) B.box(0.02, 0.1, 0.18, x, 0.83, ZS + 0.78, '#c8cdd2');
  for (let x = X0 + 0.2; x < X1; x += (CW - 0.4) / 4) B.box(0.025, 0.5, 0.025, x, 1.16, ZS + 0.55, '#c8cdd2');
  add(new THREE.PlaneGeometry(CW - 0.3, 0.42).rotateX(-0.3), glassM, CM, 1.27, ZS + 0.6);
  Wb.box(CW, HN - 1.85, 0.12, CM, (HN + 1.85) / 2, ZS + 0.06, WALL);
  Wb.box(XW + X0, HN, 0.12, (X0 - XW) / 2, HN / 2, ZS + 0.06, WALL);
  Wb.box(XW - X1, HN, 0.12, (X1 + XW) / 2, HN / 2, ZS + 0.06, WALL);
  add(tiled(new THREE.PlaneGeometry(XW - X1, HN), XW - X1, HN), self(plankTex(), 0.4), (X1 + XW) / 2, HN / 2, ZS + 0.123);
  const screen = new THREE.MeshBasicMaterial({ map: menuTex(c), toneMapped: false });
  for (const x of [-4.55, -3.45]) { B.box(1.04, 0.62, 0.05, x, 2.3, ZS + 0.145, '#1b1c1f'); add(new THREE.PlaneGeometry(0.96, 0.54), screen, x, 2.3, ZS + 0.172); }
  B.box(0.36, 1.05, 0.36, 2.0, 0.525, ZS + 0.32, '#f2f2f0'); B.box(0.37, 0.08, 0.37, 2.0, 1.09, ZS + 0.32, '#3d7bd6'); // 정수기
  B.add(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 12).translate(2.32, 1.15, ZS + 0.22), '#d9dde2');
  add(new THREE.PlaneGeometry(1.4, 0.85), new THREE.MeshBasicMaterial({ color: '#2a2c2f' }), 4.4, 1.35, ZS + 0.127); // 퇴식구: 벽에 뚫린 어두운 구멍, 스테인리스 테와 선반, 위 흰 글씨
  for (const [w, h, x, y] of [[1.5, 0.05, 4.4, 1.8], [0.05, 0.9, 3.68, 1.35], [0.05, 0.9, 5.12, 1.35]]) Wb.box(w, h, 0.03, x, y, ZS + 0.13, '#c8cdd2');
  Wb.box(1.5, 0.05, 0.5, 4.4, 0.9, ZS + 0.37, '#c8cdd2');
  add(new THREE.PlaneGeometry(1.7, 0.32), new THREE.MeshBasicMaterial({ map: signTex('빈그릇 놓는곳', null, '#ffffff', 512, 96), transparent: true, toneMapped: false }), 4.4, 2.2, ZS + 0.13);
  // 주방: 흰 타일 벽, 밥솥·국솥, 후드
  Wb.box(CW, HN, 0.1, CM, HN / 2, ZQ - 0.05, '#e9eae6');
  for (const x of [X0, X1]) Wb.box(0.1, HN, ZS - ZQ, x, HN / 2, (ZS + ZQ) / 2, '#c2c6ca');
  add(new THREE.PlaneGeometry(CW, 1.2), lam({ map: tileFloor('#f1f1ee', '#f1f1ee', '#cfd2d2', CW / 0.3, 1.2 / 0.3) }), CM, 1.25, ZQ + 0.01);
  for (const x of [-6.0, -3.8, -1.6]) { Wb.box(1.2, 0.85, 0.6, x, 0.425, ZQ + 0.35, '#aeb3b8'); Wb.add(new THREE.CylinderGeometry(0.28, 0.26, 0.42, 18).translate(x, 1.06, ZQ + 0.38), '#cfd3d7'); }
  Wb.box(CW, 0.28, 0.85, CM, 2.3, ZQ + 0.43, '#9ea3a8');
  // 반찬 배식대 (사진 가운데): 짙은 나무결 몸통, 스테인리스 상판에 오늘 반찬 칸 두 줄, 둥근 유리 덮개와 스테인리스 기둥
  const IX = -5.2, IZ = -2.6;
  Wb.box(2.5, 0.82, 0.9, IX, 0.41, IZ, DARK);
  Wb.box(2.6, 0.04, 1.0, IX, 0.84, IZ, '#c9ced3');
  for (let i = 0; i < 8; i++) pan(IX - 0.93 + (i % 4) * 0.62, 0.866, IZ + (i < 4 ? -0.22 : 0.22), tone(sides.length ? sides[i % sides.length] : main));
  add(new THREE.CylinderGeometry(0.5, 0.5, 2.5, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.4, 1), glassM, IX, 1.2, IZ);
  for (const dx of [-1.2, 0, 1.2]) B.add(new THREE.CylinderGeometry(dx ? 0.02 : 0.045, dx ? 0.02 : 0.045, 0.54, 10).translate(IX + dx, 1.13, IZ), '#c8cdd2');
  // 뒤 벽(+z) 짙은 나무 붙박이 선반: 아래 수납장, 칸 셋, 작은 화분, 둥근 시계 (지금 시각)
  const SX = -3.0;
  Wb.box(3.2, 0.62, 0.42, SX, 0.31, ZE - 0.21, SHELF);
  Wb.box(3.2, 1.9, 0.04, SX, 1.57, ZE - 0.02, SHELF);
  for (const y of [1.22, 1.86, 2.5]) Wb.box(3.2, 0.04, 0.34, SX, y, ZE - 0.17, SHELF);
  for (const dx of [-1.58, -0.53, 0.53, 1.58]) Wb.box(0.04, 1.9, 0.34, SX + dx, 1.57, ZE - 0.17, SHELF);
  for (const [dx, y] of [[-1.05, 0.62], [1.05, 0.62], [0, 1.24], [-1.05, 1.88]]) {
    B.add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 12).translate(SX + dx, y + 0.06, ZE - 0.17), '#e9e4da');
    B.add(new THREE.SphereGeometry(0.09, 10, 8).translate(SX + dx, y + 0.19, ZE - 0.17), '#5f8a4a');
  }
  add(new THREE.CircleGeometry(0.19, 28), lam({ map: clockTex(g.hour) }), SX, 2.18, ZE - 0.045, Math.PI);
  // 꿀색 나무 테이블 (1.2m 둘씩 붙임), 크림색 천 의자. 왼쪽 앞 줄 자리엔 반찬 배식대
  grid([-5.2, 0, 5.2], [-2.6, 0, 2.6, 4.9]).forEach(([x, z]) => {
    if (x === IX && z === IZ) return;
    for (const dx of [-0.6, 0.6]) table(B, x + dx, z, 1.2, '#d3aa72', '#a77a4b');
    for (const sx of [-0.88, -0.28, 0.32, 0.92]) for (const sz of [1, -1]) if (x || z || sx < 0.9) chair(B, x + sx, z + sz * 0.62, -sz, '#dccfb4', '#7a5638'); // 우리 테이블 끝 두 자리는 비워 둔다 (옆 장면 카메라 앞)
  });
  dinerTray(B, 5.2 - 0.88, 2.6 + 0.2, r, 'white');
  for (const x of [-5.2, -2.2]) stand(NAT_STAFF, x, ZS - 0.45);
  stand(randomLook(r), -5.5, IZ - 0.85, 0, -0.75); B.box(0.4, 0.016, 0.3, -5.5, 0.98, IZ - 0.4, '#f3f3ef'); // 반찬 뜨는 학생 (흰 식판)
  return [[-5.2, 0, 1, 0.32], [0, -2.6, 1, -0.88], [0, -2.6, -1, 0.32, { outer: 2, shirt: '#f4f4f1', hairStyle: 0, hair: '#1d1a19' }], [5.2, -2.6, -1, -0.28], [-5.2, 2.6, -1, -0.28], [5.2, 0, 1, 0.92]];
}

// 식당마다: 자막 이름, 세트, 식판 모양, 첫 학식 첫마디 (1장 '명석과 첫 학식'은 학생회관 식당에서만 끝난다), 명석이가 가끔 하는 그 식당 이야기
const ROOMS = {
  sc1: { title: '학생회관 1층 학생식당', room: roomSC1, tray: 'white', first: '와, 사람 진짜 많다. 그래도 자리 잡았네!', hi: [] },
  sc2: { title: '학생회관 2층 양식당 아느칸', room: roomAnkan, tray: 'plate', first: '와, 2층 아느칸 넓다. 창이 커서 시원하네!', hi: ['오늘은 양식 먹는 날!'] },
  irum: { title: '100주년 기념관 나동 4층 이룸라운지', room: roomIrum, tray: 'bowls', hi: ['창밖이 온통 나무라서 밥이 더 맛있는 것 같아.'] },
  nat: { title: '자연과학관 1층 식당', room: roomNat, tray: 'white', hi: ['여기는 메뉴가 하나라 고민할 필요가 없어서 좋다.'] },
};

function buildRoom(g, rest, c, people, L) {
  const grp = new THREE.Group();
  grp.name = `${L.title} (학식 세트)`;
  // B = 가구·사람 소품, Wb = 벽·기둥·배식대 (불빛을 받는 재질, 실내라 그늘이 너무 짙지 않게 조금씩 자체 밝기), C = 빛을 받지 않는 천장 등
  const B = Boxes(), Wb = Boxes(), C = Boxes(), add = (geo, mat, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; grp.add(o); return o; };
  let seed = 11 + ((g.day * 7 + Math.floor(g.hour)) % 89);
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const stand = (look, x, z, ry = 0, arm = -0.55) => { // 서 있는 사람 (줄 선 학생, 조리하시는 분)
    const ch = makeCharacter({ ...look, shadows: false });
    ch.root.position.set(x, 0, z); ch.root.rotation.y = ry; ch.armL.rotation.x = ch.armR.rotation.x = arm;
    grp.add(ch.root);
  };
  const diners = L.room({ g, c, today: g.dining.status(rest, g.day, g.hour).open, add, B, Wb, C, r, stand });

  // 사람: 나·명석, 다른 학생
  const heads = {}, chars = {}, eaters = [], mats = new Map(), tool = (L.tray === 'plate' ? forkMaker : spoonMaker)();
  const seated = (look, x, z, ry, e) => { // e = 숟가락질 하는 사람 (eaters 한 줄)
    const ch = makeCharacter({ ...look, bag: null, shadows: false });
    ch.root.position.set(x, SIT_DROP, z); ch.root.rotation.order = 'YXZ'; ch.root.rotation.y = ry; sit(ch);
    ch.armR.rotation.x = -1.0; ch.armR.rotation.z = -0.1; // 왼손은 식판 옆 테이블 위
    ch.root.add(ch.spoon = tool()); // 오른손 (앞이 +z 인 사람의 오른쪽 = -x 쪽 팔 armL) 에 든 숟가락 (아느칸은 포크)
    grp.add(ch.root);
    Object.assign(e, { ch, x, z, fx: Math.sin(ry), fz: Math.cos(ry), a: 0 });
    spoonAt(e, 0);
    eaters.push(e);
    return ch;
  };
  for (const p of people) {
    const [x, z, ry] = SEAT[p.id], T = mealTray(c, mats, L.tray);
    chars[p.id] = seated(p.look, x, z, ry, { id: p.id, food: T.food, f: 1, ph: p.id === 'me' ? 0 : 1.1, T: 2.4 });
    chars[p.id].spoon.visible = kind(c, 12) !== 'drink'; // 음료만 마실 땐 빈손
    heads[p.id] = V(x, 1.24, z);
    T.group.position.set(x, TOP, z * 0.32); T.group.rotation.y = ry ? 0 : Math.PI; // 식판 앞쪽이 먹는 사람 쪽
    grp.add(T.group);
  }
  diners.forEach(([tx, tz, side, dx, look], i) => {
    const lk = randomLook(r);
    seated(look ? { ...lk, ...look } : lk, tx + dx, tz + side * 0.62, side > 0 ? Math.PI : 0, { id: `d${i}`, ph: r() * 3, T: 2.2 + r() * 1.2, always: true });
    dinerTray(B, tx + dx, tz + side * 0.2, r, L.tray);
  });
  grp.add(C.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
  grp.add(B.mesh(lam({ vertexColors: true, emissive: '#2a2926' })), Wb.mesh(lam({ vertexColors: true, emissive: '#6a6862' })));
  return { group: grp, heads, chars, eaters };
}

// ------------------------------------------------------------ 장면
// r = 식당 (dining.byId), c = 배식구에서 받은 메뉴 (dining status 의 코너 한 줄: { c: 코너, p: 값, menu: [...], meal })
export async function runHaksik(g, P, r, c) {
  const L = ROOMS[r.id] || ROOMS.sc1, D = g.cine, st = g.story, s = g.s, cam = g.cam.camera;
  // 1장 '명석과 첫 학식' (그 단계의 장소 식당에서. 낱개 간식은 끼니가 아니라 단계가 안 끝난다)
  const first = st.active() && st.ch.id === 'freshman' && st.step?.id === 'meal' && st.step.on?.place === P.id && isMeal(c);
  const mate = first || s.quest > 0 || (s.bonds?.harin || 0) > 0; // 입학식(첫 주 퀘스트)에서 명석이를 만난 뒤면 같이 먹는다
  const k = kind(c, g.hour), hello = [...(k === 'am' && c.p > 1000 ? HELLO.am.slice(0, 1) : HELLO[k]), ...(isMeal(c) ? L.hi : [])];
  const mid = isMeal(c) ? `${(c.menu[0] || '').split(/[&·]/)[0]} 맛있다. 오늘 메뉴 잘 골랐다.` : null;
  const ff0 = st.ff;
  let skip = false, mode = 'wide', cut = true, focus = null, eating = false, tt = 0, wt = 0;
  // 건너뛰기: 기다림을 모두 깨우고, 지금 자막을 끝내고, 남은 대사는 빨리 감기(story.ff)로 지나간다
  const wake = [];
  const nap = (ms) => (skip || st.ff ? Promise.resolve() : new Promise((res) => { const t = setTimeout(res, ms); wake.push(() => { clearTimeout(t); res(); }); }));
  const doSkip = () => {
    if (skip) return;
    skip = true; st.ff = true;
    for (const f of wake.splice(0)) f();
    while (st.cine && !st.cine.choice) st.advance();
    $('cn-cap').classList.add('hidden');
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); doSkip(); } };
  const btn = document.createElement('button');
  btn.textContent = g.input.isTouch ? '⏭ 건너뛰기' : '⏭ 건너뛰기 (Esc)';
  btn.id = 'hs-skip'; // 모양은 story.css
  btn.onclick = (e) => { e.stopPropagation(); doSkip(); };
  // 대사: 말하는 사람을 비추고 (keep 이면 지금 카메라 그대로), 말하는 동안은 숟가락을 내려놓는다
  const say = async (lines, keep = false) => {
    if (skip) return;
    const m0 = mode;
    if (!keep) mode = 'talk';
    $('st-sub').classList.remove('hidden');
    for (const ln of lines) { focus = ln.who; await st.runLines([ln]); }
    focus = null; mode = m0;
    $('st-sub').classList.add('hidden');
  };
  const caption = (text, sub) => { if (!skip) D.caption(text, { sub, ms: 0 }); };

  D.begin({ hour: 12.5 });
  $('story').appendChild(btn);
  addEventListener('keydown', onKey, true);
  try {
    await D.fade(true, { ms: 300 });
    const [px, pz] = P.spot, O = V(px, g.world.groundAt(px, pz) + 400, pz);
    const R = buildRoom(g, r, c, [{ id: 'me', look: s.look }, ...(mate ? [{ id: 'harin', look: CAST.harin.look }] : [])], L);
    R.group.position.copy(O);
    D.setPiece(R.group, { hideWorld: true });
    g.player.obj.visible = false;
    // 카메라: 처음엔 식당을 넓게 천천히 다가가고, 대사는 말하는 사람을 테이블 건너편 어깨 너머로, 식판은 위에서 내려다보고 (학식 인증샷),
    //   먹을 땐 옆에서 둘을. 모두 테이블 +x 쪽에서 찍어 두 사람의 좌우가 바뀌지 않는다
    const cp = V(0, 0, 0), cl = V(0, 0, 0), tp = V(0, 0, 0), tl = V(0, 0, 0), W0 = V(5.4, 2.6, 5.4), W1 = V(2.6, 1.9, 2.6);
    D.shot((dt) => {
      const hd = focus && R.heads[focus];
      if (mode === 'talk' && hd) {
        const d = V(hd.x, 0, hd.z).normalize();
        tp.set(-d.x * 1.4 + Math.abs(d.z) * 0.3, 1.45, -d.z * 1.4).add(O); tl.copy(hd).add(O).y -= 0.06;
      } else if (mode === 'tray') { tp.set(-0.28, 1.14, 0.52).add(O); tl.set(-0.28, 0.72, 0.17).add(O); }
      else if (mode === 'side') { tp.set(1.85, 1.32, 0.3).add(O); tl.set(-0.3, 0.93, 0).add(O); }
      else { wt += dt; tp.lerpVectors(W0, W1, ss(0, 4.5, wt)).add(O); tl.set(-0.4, 0.85, -0.5).add(O); }
      R.chars.me.root.visible = mode !== 'tray'; // 식판을 볼 땐 내 눈 자리라 내 몸은 숨긴다
      const k = cut ? 1 : 1 - Math.exp(-dt * 2.6);
      cut = false;
      cp.lerp(tp, k); cl.lerp(tl, k);
      cam.position.copy(cp); cam.lookAt(cl);
    });
    // 숟가락질: 들어 올림 → 입 앞 → 내려놓음 → 쉼. 다른 학생은 늘, 우리는 먹는 동안만 (말할 땐 멈춤). 먹을수록 식판이 빈다
    const cyc = (t, T) => { const p = (t % T) / T; return p < 0.28 ? ss(0, 0.28, p) : p < 0.46 ? 1 : p < 0.72 ? 1 - ss(0.46, 0.72, p) : 0; };
    D.tick = (dt) => {
      tt += dt;
      for (const e of R.eaters) {
        const on = (e.always || eating) && focus !== e.id;
        e.a = on ? cyc(tt + e.ph, e.T) : Math.max(0, e.a - dt * 2.5);
        spoonAt(e, e.a);
        if (e.food) { if (on) e.f = Math.max(0.08, e.f - dt / 9); setFood(e.food, e.f); }
      }
    };

    await D.fade(false, { ms: 900 });
    caption(L.title, `${g.timeText()} · ${c.meal || '학식'}`);
    await nap(2300);
    await D.hideCaption(); // 다 사라진 뒤에 다음 자막 (안 기다리면 0.7초 뒤 숨기기가 바로 뜬 식판 자막을 지운다: 혼자 먹을 때)
    // 1장 첫 학식은 자리 잡는 말부터. 먹고 나서 '맛있다'는 이야기는 이야기 쪽 (story_freshman meal 의 after) 에서 이어진다
    if (mate) await say(first ? [{ who: 'harin', text: L.first }, { who: 'harin', text: '우리 첫 학식이네. 잘 먹겠습니다!' }] : [{ who: 'harin', text: pick(hello) }]);
    // 내 식판을 위에서: 메뉴 이름, 코너와 값
    mode = 'tray'; cut = true;
    caption(c.menu[0], `${c.c} · ${won(c.p)}`);
    await nap(2400);
    D.hideCaption();
    if (first) await say([{ who: 'me', text: '잘 먹겠습니다!' }], true);
    // 옆에서: 둘이 먹는 모습
    mode = 'side'; cut = true; eating = true;
    await nap(2600);
    const midLine = first ? pick(hello) : mid;
    if (mate && midLine) await say([{ who: 'harin', text: midLine }]);
    await nap(mate ? 2000 : 1400);
    eating = false;
    for (const e of R.eaters) if (e.food) { e.f = 0.03; setFood(e.food, e.f); } // 싹싹 비웠다
    await nap(400);
    if (!mate) await say([{ who: 'me', text: pick(['혼자 먹어도 학식은 든든하다.', '잘 먹었습니다!']) }]);
    else if (first) await say([{ who: 'me', text: '잘 먹었습니다!' }]);
    else await say([{ who: 'harin', text: BYE[k] }]);
    await D.fade(true, { ms: skip ? 250 : 700 });
  } finally {
    removeEventListener('keydown', onKey, true);
    btn.remove();
    $('cn-cap').classList.add('hidden');
    D.end();
    st.ff = ff0;
    D.fade(false, { ms: 700 });
  }
}
