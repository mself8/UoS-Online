// 인물 얼굴 그림: 행인 프로필 카드 (아이디어 2026-12-08 "행인과 상호작용 F 하면 뜨는 창에 그 행인의 프로필 카드처럼 인물 사진이랑 정보들이 가독성 좋게").
//   그 사람의 3D 캐릭터(makeCharacter, 같은 옷·머리)를 옅은 바탕의 작은 무대에 세우고 어깨 위를 찍는다.
//   두 배 크기로 찍어 줄여 계단 현상을 없애고, 한 사람은 한 번만 찍어 기억한다 (최근 40명)
import * as THREE from 'three';
import { makeCharacter } from './player.js';

const W = 300, H = 360; // 찍는 크기 (보여 줄 때는 반)
const cache = new Map();
let stage = null;

export function portrait(renderer, look, key) {
  if (key != null && cache.has(key)) { const u = cache.get(key); cache.delete(key); cache.set(key, u); return u; }
  stage ||= makeStage();
  const ch = makeCharacter({ ...look, shadows: false });
  stage.scene.add(ch.root);
  const prev = renderer.getRenderTarget();
  const rt = new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.SRGBColorSpace }); // sRGB 로 받아 화면과 같은 색
  renderer.setRenderTarget(rt);
  renderer.render(stage.scene, stage.cam);
  const buf = new Uint8Array(W * H * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
  renderer.setRenderTarget(prev);
  rt.dispose();
  stage.scene.remove(ch.root);
  ch.root.traverse((m) => m.geometry?.dispose?.()); // 재질은 다 같이 쓰는 것이라 두고, 도형만 지운다
  const c1 = document.createElement('canvas'); c1.width = W; c1.height = H;
  const x1 = c1.getContext('2d'), img = x1.createImageData(W, H);
  for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); // GL 은 아래부터
  x1.putImageData(img, 0, 0);
  const c2 = document.createElement('canvas'); c2.width = W / 2; c2.height = H / 2;
  const x2 = c2.getContext('2d'); x2.imageSmoothingQuality = 'high'; x2.drawImage(c1, 0, 0, W / 2, H / 2);
  const url = c2.toDataURL('image/jpeg', 0.9);
  if (key != null) { cache.set(key, url); if (cache.size > 40) cache.delete(cache.keys().next().value); }
  return url;
}

function makeStage() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d6e0ea'); // 증명사진처럼 옅은 하늘색 바탕
  scene.add(new THREE.HemisphereLight('#ffffff', '#8d939b', 1.5));
  const sun = new THREE.DirectionalLight('#fff6ea', 2.0); sun.position.set(1.0, 2.2, 2.6); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 10);
  cam.position.set(0, 1.56, 1.75); cam.lookAt(0, 1.5, 0); // 캐릭터는 +z 를 본다: 앞에서 어깨 위 (머리 꼭대기까지)
  return { scene, cam };
}
