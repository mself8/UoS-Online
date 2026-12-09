// 과잠 (사용자 2026-12-07 "트로이카는 다들 과잠 입는 거로 해줘. 과잠 디자인은 서칭해주고", "정송윤 선배는 과잠 입는 걸로").
//   모양은 서울시립대 과잠 시안(셀티 시안 자료실 '서울시립대 과잠 모음', 2020~2022 학과 주문서 그림)을 따랐다:
//   남색 몸판 + 흰 가죽 소매, 목·소매 끝·밑단은 남색과 흰 줄무늬 시보리, 가운데 흰 똑딱단추,
//   가슴 왼쪽에 큰 흰 'S', 등판은 아치형 'UNIVERSITY' · 'OF' · 큰 'SEOUL' 아래 필기체 학과 이름(없으면 'Since 1918').
//   다른 학교 과잠은 그 학교 색 몸판 + 흰 소매 + 시보리 + 등판 학교 이름 글씨 (상징·로고는 그리지 않는다. 트로이카 사진에서 세 학교가 보이게: 사용자 2026-12-09).
// makeCharacter(player.js)가 look.gwajam 이 있으면 부른다. look.gwajam = { dept: 학과 이름, uos: false(다른 학교), school: 'khu'|'hufs'(다른 학교 등판 글씨), lite: true(멀리 있는 군중: 글씨만) }
import * as THREE from 'three';

export const SLEEVE = '#f1eee6';
// 학과 영어 이름 (등판 필기체). 없는 학과는 'Since 1918'
export const DEPT_EN = {
  행정학과: 'Public Administration', 국제관계학과: 'International Relations', 경제학부: 'Economics', 사회복지학과: 'Social Welfare', 세무학과: 'Taxation',
  경영학부: 'Business Administration', 전자전기컴퓨터공학부: 'Electrical & Computer Eng.', 화학공학과: 'Chemical Engineering', 기계정보공학과: 'Mechanical Engineering',
  신소재공학과: 'Materials Science', 토목공학과: 'Civil Engineering', 영어영문학과: 'English Literature', 국어국문학과: 'Korean Literature', 국사학과: 'Korean History',
  철학과: 'Philosophy', 중국어문화학과: 'Chinese Culture', 수학과: 'Mathematics', 통계학과: 'Statistics', 물리학과: 'Physics', 생명과학과: 'Life Science',
  환경원예학과: 'Environmental Horticulture', 융합응용화학과: 'Applied Chemistry', '건축학부(건축공학)': 'Architectural Engineering', '건축학부(건축학)': 'Architecture',
  도시공학과: 'Urban Planning', 교통공학과: 'Transportation Engineering', 조경학과: 'Landscape Architecture', 도시행정학과: 'Urban Administration', 도시사회학과: 'Urban Sociology',
  공간정보공학과: 'Geoinformatics', 환경공학부: 'Environmental Engineering', 음악학과: 'Music', 디자인학과: 'Design', 조각학과: 'Sculpture', 스포츠과학과: 'Sport Science',
  자유전공학부: 'Liberal Studies', 컴퓨터과학부: 'Computer Science', 인공지능학과: 'Artificial Intelligence', 첨단융합학부: 'Convergence Studies',
};

const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const cache = new Map();
const once = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
// 세트를 치울 때(cine.js disposeAll) 같이 버리지 않게: 재질은 shared, 도형은 keep
const mat = (k, draw, w = 512, h = 512) => once(`m:${k}`, () => { const m = new THREE.MeshStandardMaterial({ map: tex(w, h, draw), transparent: true, alphaTest: 0.35, roughness: 0.85, side: THREE.DoubleSide }); m.userData.shared = true; return m; }); // 회전체 조각은 안쪽 면이 앞이라 양면

// 흰 글씨에 짙은 테두리 (과잠 자수 글씨처럼)
function letters(x, text, px, cx, cy, { line = 7, edge = '#0d1730' } = {}) {
  x.font = `900 ${px}px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = line; x.strokeStyle = edge; x.strokeText(text, cx, cy);
  x.fillStyle = '#f7f5ef'; x.fillText(text, cx, cy);
}
// 등판: 아치형 UNIVERSITY, OF, SEOUL, 필기체 학과
function backMat(body, dept) {
  return mat(`back:${body}:${dept}`, (x, w) => {
    const word = 'UNIVERSITY', R = 340, cx = w / 2, cy = 410, span = 1.2;
    for (let i = 0; i < word.length; i++) {
      const a = -span / 2 + (span * i) / (word.length - 1);
      x.save(); x.translate(cx + Math.sin(a) * R, cy - Math.cos(a) * R); x.rotate(a); letters(x, word[i], 76, 0, 0, { line: 8 }); x.restore();
    }
    letters(x, 'OF', 54, cx, 186);
    letters(x, 'SEOUL', 130, cx, 292, { line: 10 });
    const t = DEPT_EN[dept] || 'Since 1918';
    let px = 64; x.font = `italic 700 ${px}px ${SERIF}`;
    while (x.measureText(t).width > 490 && px > 30) { px -= 2; x.font = `italic 700 ${px}px ${SERIF}`; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = '#0d1730'; x.strokeText(t, cx, 412);
    x.fillStyle = '#f7f5ef'; x.fillText(t, cx, 412);
  });
}
// 다른 학교 등판: 아치형 학교 이름 + 가운데 큰 글씨 (영어 이름만, 상징은 그리지 않는다)
const OTHER = { khu: ['KYUNG HEE', 'UNIVERSITY'], hufs: ['HANKUK UNIV.', 'HUFS'] };
function otherBackMat(body, school) {
  const [arch, big] = OTHER[school];
  return mat(`back:${body}:${school}`, (x, w) => {
    const R = 340, cx = w / 2, cy = 410, span = 1.2, n = arch.length, px = Math.min(76, Math.round((span * R) / (n - 1) * 1.6));
    for (let i = 0; i < n; i++) {
      if (arch[i] === ' ') continue;
      const a = -span / 2 + (span * i) / (n - 1);
      x.save(); x.translate(cx + Math.sin(a) * R, cy - Math.cos(a) * R); x.rotate(a); letters(x, arch[i], px, 0, 0, { line: 8 }); x.restore();
    }
    let bp = 150; x.font = `900 ${bp}px ${SERIF}`;
    while (x.measureText(big).width > 450 && bp > 40) { bp -= 4; x.font = `900 ${bp}px ${SERIF}`; }
    letters(x, big, bp, cx, 250, { line: 10 });
  });
}
// 앞판: 가운데 똑딱단추 줄, 왼가슴 큰 S
function frontMat() {
  return mat('front', (x, w, h) => {
    x.fillStyle = '#f2f0ea';
    for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(106, 40 + i * 98, 13, 0, Math.PI * 2); x.fill(); }
    letters(x, 'S', 205, 360, 190, { line: 12 });
  });
}
// 시보리: 몸판 색과 흰 줄 (아래에서 위로 몸판·흰·몸판·흰·몸판)
function ribMat(body) {
  return once(`rib:${body}`, () => {
    const m = new THREE.MeshStandardMaterial({ map: tex(8, 64, (x, w, h) => {
      [body, SLEEVE, body, SLEEVE, body].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, (i * h) / 5, w, h / 5 + 1); });
    }), roughness: 0.9 });
    m.userData.shared = true; return m;
  });
}

// 몸통 회전체(figure.js prof)를 따라가는 껍질 조각. y0~y1 사이를 고르게 나눠 글씨가 늘어나지 않게 한다
const PROF = [[0.152, 0.86], [0.158, 0.98], [0.171, 1.08], [0.187, 1.18], [0.197, 1.27], [0.195, 1.33], [0.172, 1.39], [0.125, 1.435]];
const rAt = (y) => { for (let i = 1; i < PROF.length; i++) if (y <= PROF[i][1]) { const [r0, y0] = PROF[i - 1], [r1, y1] = PROF[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); } return PROF.at(-1)[0]; };
function shell(y0, y1, phi0, phiL, grow = 1.03, sz = 0.78) {
  const pts = [];
  for (let k = 0; k <= 12; k++) { const y = y0 + ((y1 - y0) * k) / 12; pts.push(new THREE.Vector2(rAt(y) * grow, y)); }
  return new THREE.LatheGeometry(pts, 16, phi0, phiL).scale(1.2, 1, sz);
}
const GEO = {};
function geos() {
  if (GEO.back) return GEO;
  GEO.back = shell(0.98, 1.34, Math.PI - 0.8, 1.6, 1.035);
  GEO.front = shell(0.88, 1.38, -0.25, 1.2, 1.03);
  GEO.hem = new THREE.CylinderGeometry(0.166, 0.162, 0.075, 20, 1, true).scale(1.2, 1, 0.93).translate(0, 0.895, 0);
  GEO.collar = new THREE.TorusGeometry(0.09, 0.034, 8, 24).rotateX(Math.PI / 2).scale(1.05, 1, 0.92).translate(0, 1.44, 0);
  // 소매 끝: figure.js arm() 의 아래팔과 같은 자리 (어깨가 원점)
  const cuff = (side) => new THREE.CylinderGeometry(0.049, 0.047, 0.06, 12, 1, true).translate(0, -0.215, 0).rotateX(-0.3).translate(0, -0.31, 0).rotateZ(side * 0.07);
  GEO.cuffL = cuff(-1); GEO.cuffR = cuff(1);
  return GEO;
}
const add = (parent, geo, m) => { const o = new THREE.Mesh(geo, m); o.userData.keep = true; o.castShadow = false; parent.add(o); return o; };

// ch = makeCharacter 결과, body = 몸판 색
export function wearGwajam(ch, body, o = {}) {
  const G = geos(), uos = o.uos !== false;
  if (uos) { add(ch.body, G.back, backMat(body, o.dept)); add(ch.body, G.front, frontMat()); }
  else if (OTHER[o.school]) add(ch.body, G.back, otherBackMat(body, o.school));
  if (o.lite) return;
  const rib = ribMat(body);
  add(ch.body, G.hem, rib); add(ch.body, G.collar, rib);
  add(ch.armL, G.cuffL, rib); add(ch.armR, G.cuffR, rib);
}
