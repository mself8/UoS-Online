// 회기역 파전골목 들머리 문 (회기로 → 회기로28길). 근거: 위키미디어 공용 "Hoegi Station Pajeon Alley.jpg" (2019-05, 공공누리 1유형).
// 회기로 쪽에서 골목(남쪽)을 보면 왼쪽(동쪽) 모퉁이에 GS25, 골목 들머리에 거꾸로 선 ㄷ자 문: 밝은 회백색 틀 기둥 둘과 위 보,
// 보 앞면에 초록빛 글씨 "회기역 파전골목", 기둥 앞뒤 면에 보라·초록·청록·흰 세모가 엇갈린 무늬.
// 크기는 사진에서 옆 승합차(폭 1.8m)와 GS25 1층 높이로 잼: 기둥 사이 6.6m 남짓, 높이 6.3m 남짓.
// 자리: 수치지형도 도로중심선 (…05155/05156, 도로폭 7m) 이 회기로 북쪽 건물 줄과 만나는 곳 (-297.05, -746.0). 기둥은 7m 길 양쪽 가 바로 바깥.
// V-World 항공사진에도 그 자리에 동서로 긴 밝은 막대(문 위 보)가 보인다
import * as THREE from 'three';

const C = [-297.05, -746.0];          // 문 가운데 (길 가운데선 위)
const U = [0.9992, -0.0397];          // 보 방향 (골목 방향 (0.04, 1) 에 직각, 서 → 동)
const SPAN = 7.0, LEG = 0.55, DEEP = 0.38, H = 6.3, BEAM = 0.8;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// 보 앞뒤 면: 회백색 바탕에 초록 글씨 (테두리 짙은 초록)
const beamTex = () => canvasTex(1024, 108, (x, w, h) => {
  x.fillStyle = '#e6e5e1'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#cfcec9'; x.fillRect(0, h - 8, w, 8);
  x.font = `900 70px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 7; x.strokeStyle = '#2f6b2a'; x.strokeText('회기역 파전골목', w / 2, h / 2 + 2);
  x.fillStyle = '#b5d64a'; x.fillText('회기역 파전골목', w / 2, h / 2 + 2);
});
// 기둥 앞뒤 면: 흰 틀 안에 세모 무늬 (위에서 아래로 보라·초록·청록 띠가 지그재그로)
const legTex = () => canvasTex(64, 640, (x, w, h) => {
  x.fillStyle = '#e8e7e3'; x.fillRect(0, 0, w, h);
  const cols = ['#7a5a9c', '#ffffff', '#3d9a5c', '#2d8c8a', '#ffffff', '#8a6ab0', '#46a066', '#ffffff', '#2f8f8c'];
  const m = 8, cw = w - 2 * m, n = 20, ch = (h - 2 * m) / n;
  for (let i = 0; i < n; i++) {
    const y0 = m + i * ch, c = cols[i % cols.length], c2 = cols[(i + 4) % cols.length];
    x.fillStyle = c; x.beginPath(); x.moveTo(m, y0); x.lineTo(m + cw, y0); x.lineTo(m, y0 + ch); x.closePath(); x.fill();
    x.fillStyle = c2; x.beginPath(); x.moveTo(m + cw, y0); x.lineTo(m + cw, y0 + ch); x.lineTo(m, y0 + ch); x.closePath(); x.fill();
  }
});

export function buildAlleyGates(terrain, opts = {}) {
  const group = new THREE.Group(), colliders = [];
  const N = [-U[1], U[0]]; // 골목 쪽 (남쪽)
  const P = (u, v) => [C[0] + U[0] * u + N[0] * v, C[1] + U[1] * u + N[1] * v];
  const lx = SPAN / 2 + LEG / 2;
  const g0 = terrain.heightAt(...P(-lx, 0)), g1 = terrain.heightAt(...P(lx, 0)), top = Math.max(g0, g1) + H;
  const local = new THREE.Group(); local.name = '회기역 파전골목 문';
  local.position.set(C[0], 0, C[1]); local.rotation.y = Math.atan2(-U[1], U[0]); // 모둠 x = 보 방향, z = 골목 쪽
  group.add(local);
  const frame = new THREE.MeshStandardMaterial({ color: '#e3e2de', roughness: 0.6, metalness: 0.15 });
  const legFace = new THREE.MeshStandardMaterial({ map: legTex(), roughness: 0.6 });
  const beamFace = new THREE.MeshStandardMaterial({ map: beamTex(), roughness: 0.6 });
  const shadow = (m) => { m.castShadow = !!opts.shadows; m.receiveShadow = !!opts.shadows; return m; };
  // BoxGeometry 면 순서: +x, -x, +y, -y, +z(골목 쪽), -z(회기로 쪽)
  for (const [s, g] of [[-1, g0], [1, g1]]) {
    const hh = top - BEAM - (g - 0.3);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(LEG, hh, DEEP), [frame, frame, frame, frame, legFace, legFace]);
    leg.position.set(s * lx, g - 0.3 + hh / 2, 0); local.add(shadow(leg));
    const [x0, z0] = P(s * lx - LEG / 2 - 0.05, -DEEP / 2 - 0.05), [x1, z1] = P(s * lx + LEG / 2 + 0.05, -DEEP / 2 - 0.05), [x2, z2] = P(s * lx + LEG / 2 + 0.05, DEEP / 2 + 0.05), [x3, z3] = P(s * lx - LEG / 2 - 0.05, DEEP / 2 + 0.05);
    const pts = [[x0, z0], [x1, z1], [x2, z2], [x3, z3]];
    colliders.push({ pts, minx: Math.min(x0, x1, x2, x3), maxx: Math.max(x0, x1, x2, x3), minz: Math.min(z0, z1, z2, z3), maxz: Math.max(z0, z1, z2, z3), top, name: '회기역 파전골목 문' });
  }
  const bw = SPAN + 2 * LEG;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(bw, BEAM, DEEP + 0.04), [frame, frame, frame, frame, beamFace, beamFace]);
  beam.position.set(0, top - BEAM / 2, 0); local.add(shadow(beam));
  return { group, colliders };
}
