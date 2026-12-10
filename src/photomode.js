// 사진기 (아이디어: "카메라 기능을 넣어서 카메라 시점(1인칭)으로 찍을 수 있게 하자. 이 사진은 앨범에 넣는 거고").
// C 또는 📷 단추: 내 눈높이 1인칭으로 바뀌고, 끌기·방향키로 둘러보고 휠·손가락 벌리기로 당겨 찍는다.
// 찍기는 스페이스·엔터·셔터 단추, 나가기는 C·Esc·✕. 사진 문구는 지금 있는 곳 이름 (photo.js 가 폴라로이드로 앨범에 넣는다)
import * as THREE from 'three';
import { takePhoto } from './photo.js';
import { sfx } from './sfx.js';
import { clubShot } from './story_club.js';

const $ = (id) => document.getElementById(id);
const FOV = [22, 75];

export class PhotoMode {
  constructor(game) {
    this.g = game;
    this.on = false;
    $('story').insertAdjacentHTML('beforeend', `
      <div id="cam-ui" class="hidden">
        <i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>
        <div class="cam-hint"></div>
        <button id="cam-x" type="button" aria-label="사진기 닫기">✕</button>
        <button id="cam-shot" type="button" aria-label="사진 찍기"></button>
      </div>`);
    $('cam-shot').addEventListener('click', (e) => { e.stopPropagation(); this.shoot(); });
    $('cam-x').addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
  }

  open() {
    const g = this.g, D = g.cine, p = g.player;
    if (this.on || D.playing) return;
    this.on = true; this.busy = false;
    this.dist = g.cam.dist;
    D.begin({ bars: false });
    const fp = D.firstPerson(new THREE.Vector3(p.pos.x, p.pos.y + 1.55, p.pos.z), { yaw: p.heading, pitch: 0, yawR: Math.PI, pitchR: [-1.1, 1.2] });
    // 휠·손가락 벌리기로 화각을 좁힌다 (firstPerson 의 장면 함수 뒤에 붙인다)
    const look = g.story.scene, cam = g.cam.camera;
    g.story.scene = (dt) => {
      if (g.input.zoom) { cam.fov = Math.min(FOV[1], Math.max(FOV[0], cam.fov + g.input.zoom * 3)); cam.updateProjectionMatrix(); }
      const z = (g.input.consume('=') || g.input.consume('+') ? -6 : 0) + (g.input.consume('-') ? 6 : 0);
      if (z) { cam.fov = Math.min(FOV[1], Math.max(FOV[0], cam.fov + z)); cam.updateProjectionMatrix(); }
      look(dt);
    };
    this.fp = fp;
    $('cam-ui').querySelector('.cam-hint').textContent = g.input.isTouch
      ? '끌어서 둘러보기 · 두 손가락으로 당기기'
      : '끌기·방향키로 둘러보기 · 휠·+−로 당기기 · Space 찍기 · C 나가기';
    $('cam-ui').classList.remove('hidden');
    document.body.classList.add('cam-on');
  }

  close() {
    if (!this.on || this.busy) return;
    const g = this.g;
    this.on = false;
    $('cam-ui').classList.add('hidden');
    document.body.classList.remove('cam-on');
    g.cine.end();
    g.cam.dist = this.dist; g.cam.cur = this.dist;
  }

  async shoot() {
    if (!this.on || this.busy) return;
    this.busy = true;
    const g = this.g, where = $('where')?.textContent.trim().replace(/ 근처$/, '');
    $('cam-ui').classList.add('snap');
    sfx.play('shutter');
    await takePhoto(g, where || '서울시립대학교');
    $('cam-ui').classList.remove('snap');
    this.busy = false;
    clubShot(); // 동아리 사진 과제를 하는 중이면 끝 (story_club.js)
  }

  // game.update 에서 (사진기가 열려 있을 때만): 찍기·나가기 키
  keys() {
    const k = (a, b) => this.g.input.consume(a) || (b && this.g.input.consume(b));
    if (k(' ') || k('enter')) this.shoot();
    else if (k('c', 'ㅊ') || k('escape')) this.close();
  }
}
